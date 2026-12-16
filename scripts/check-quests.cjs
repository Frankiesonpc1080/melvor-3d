const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 800 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/src/main.js*', async (r) => {
      const res = await r.fetch();
      await r.fulfill({
        response: res,
        body: (await res.text()) + '\nObject.assign(window,{game,ui,sceneCtrl});',
      });
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    console.log(
      await p.evaluate(async () => {
        const { quests } = await import('./src/data/VillageQuests.js');
        const { stories } = await import('./src/data/VillageStories.js');
        const { GameState } = await import('./src/state/gameState.js');
        const { ITEMS, TREES, MONSTERS, SHOP_UPGRADES, PRAYERS, FARMING_CROPS } =
          await import('./src/data/gameData.js');
        const ok = (v, msg) => {
          if (!v) throw Error(msg);
        };
        document.querySelector('#auth-overlay').classList.add('hidden');
        window.press = (selector) => {
          const el = document.querySelector(selector);
          ok(el, selector);
          el.click();
        };
        sceneCtrl.onWorldInteract(sceneCtrl.world.residents.get('cooking').head.userData.interact);
        ok(
          document.querySelector('.vj-quest strong').textContent === quests.cooking.title,
          'NPC interaction',
        );
        press('[data-village=close]');
        press('[data-nav=village]');
        ok(document.querySelectorAll('[data-visit]').length === 18, 'roster');
        const rewards = new Set();
        game.state.gp = 1000000;
        for (const [skill, q] of Object.entries(quests)) {
          ok(ITEMS[q.item] && !rewards.has(q.item), q.item);
          rewards.add(q.item);
          press('[data-visit=' + skill + ']');
          press('[data-answer="0"]');
          press('[data-topic="1"]');
          press('[data-answer="1"]');
          ok(!game.answerFriend(skill, 0) && game.friend(skill).points === 40, skill + ' lock');
          press('[data-village=accept]');
          ok(!game.acceptQuest(skill) && !game.claimQuest(skill), skill + ' early');
          if (skill === 'cooking') game.completeAction({ skill, burnt: true }, false);
          ok(game.friend(skill).progress === 0, 'invalid progress');
          for (let i = 0; i < q.count; i++) {
            switch (q.task) {
              case 'plant':
                game.plantCrop(0, FARMING_CROPS.find((c) => game.state.bank[c.seedId]).id);
                break;
              case 'buy':
                game.buyMaterialPack(SHOP_UPGRADES.materials[0].itemId);
                break;
              case 'sell':
                game.sellItem('shrimp');
                break;
              case 'prayer':
                game.togglePrayer(PRAYERS[0].id);
                break;
              case 'kill':
                game.startCombat(MONSTERS[0].id);
                game.handleMonsterDefeated(MONSTERS[0], false);
                game.stopActivity();
                break;
              default:
                game.completeAction({ skill: q.task, xp: 1, qty: 1 }, false);
            }
          }
          ok(game.friend(skill).status === 'ready', skill + ' progress');
          const gp = game.state.gp,
            qty = game.state.bank[q.item] || 0;
          if (!qty) {
            const slots = game.state.maxBankSlots;
            game.state.maxBankSlots = game.getBankUsedSlots();
            ok(
              !game.claimQuest(skill) && game.state.gp === gp && game.friend(skill).status === 'ready',
              'full',
            );
            game.state.maxBankSlots = slots;
          }
          press('[data-village=claim]');
          ok(
            !game.claimQuest(skill) && game.state.gp === gp + q.gp && game.state.bank[q.item] === qty + q.qty,
            skill + ' payout',
          );
          press('[data-answer="0"]');
          ok(game.friend(skill).points === 100 && !game.answerFriend(skill, 1), skill + ' final');
          press('[data-village=journal]');
        }
        const fresh = new GameState();
        fresh.importSave(game.exportSave());
        for (const skill of Object.keys(quests))
          ok(fresh.friend(skill).points === 100 && !fresh.claimQuest(skill), skill + ' restore');
        const old = new GameState();
        delete old.state.friendships;
        fresh.importSave(old.exportSave());
        ok(fresh.friend('township').points === 0, 'old save');
        fresh.acceptQuest('township');
        fresh.startWoodcutting(TREES[0].id);
        fresh.applyLoadedData({ ...fresh.state, lastSavedAt: Date.now() - 120000 });
        ok(fresh.friend('township').status === 'ready', 'offline');
        return { quests: rewards.size, topics: Object.values(stories).flat().length };
      }),
    );
    if (errors.length) throw Error(errors.slice(0, 3).join(';'));
  } finally {
    await b.close();
  }
})();
