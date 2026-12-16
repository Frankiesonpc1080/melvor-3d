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
        const { tastes } = await import('./src/data/VillageGifts.js');
        const { perks } = await import('./src/data/VillagePerks.js');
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
        const gifts = new GameState();
        const perkNames = new Set();
        for (const [skill, t] of Object.entries(tastes)) {
          const neutral = Object.keys(ITEMS).find((id) => gifts.giftTaste(skill, id) === 'neutral');
          for (const [id, amount, taste] of [
            [t.loves[0], 10, 'loved'],
            [t.likes[0], 5, 'liked'],
            [t.dislikes[0], 0, 'disliked'],
            [neutral, 2, 'neutral'],
          ]) {
            gifts.state.bank[id] = 1;
            const before = gifts.friend(skill).points;
            ok(
              gifts.giveGift(skill, id).message === t[taste] &&
                gifts.friend(skill).points === before + amount,
              skill + ' ' + taste,
            );
            ok(!gifts.giveGift(skill, id).ok && !gifts.state.bank[id], skill + ' missing');
          }
          const id = t.loves[0];
          gifts.state.bank[id] = 10;
          for (const perk of perks[skill]) {
            perkNames.add(perk.name);
            ok(!gifts.perk(skill, perk.effect), skill + ' premature');
            while (gifts.friend(skill).points < perk.points)
              ok(gifts.giveGift(skill, id).ok, skill + ' unlock');
            ok(gifts.perk(skill, perk.effect) === perk.value, skill + ' perk');
          }
        }
        ok(perkNames.size === 36, 'unique perks');
        const pack = SHOP_UPGRADES.materials[0];
        ok(gifts.packQuantity(pack) === pack.qty + 1 && gifts.packCost(pack) < pack.cost, 'shop perk');
        ok(gifts.getCombatStats().accuracyRating > game.getCombatStats().accuracyRating, 'arena perk');
        ok(
          gifts.getActionDuration('woodcutting', TREES[0].id) <
            game.getActionDuration('woodcutting', TREES[0].id),
          'town perk',
        );
        ok(
          gifts.getDoubleChance('fishing', 'test') > game.getDoubleChance('fishing', 'test'),
          'fishing perk',
        );
        ok(gifts.getPreservationChance('smithing') > game.getPreservationChance('smithing'), 'smithing perk');
        const legacy = new GameState();
        legacy.applyLoadedData({ friendships: { shop: { status: 'claimed', choices: [1, 0, 1] } } });
        ok(
          legacy.friend('shop').questIndex === 1 &&
            legacy.friend('shop').points === 100 &&
            !legacy.claimQuest('shop'),
          'legacy claim',
        );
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
          for (let stage = 1; stage < 3; stage++) {
            const next = game.quest(skill);
            ok(
              game.friend(skill).questIndex === stage && ITEMS[next.item] && !rewards.has(next.item),
              skill + ' reward ' + stage,
            );
            rewards.add(next.item);
            press('[data-village=accept]');
            game.advanceQuest(next.task, next.count);
            const before = game.state.gp;
            press('[data-village=claim]');
            ok(game.state.gp === before + next.gp && !game.claimQuest(skill), skill + ' claim ' + stage);
          }
          ok(
            game.friend(skill).status === 'claimed' && game.friend(skill).points === 100,
            skill + ' complete',
          );
          press('[data-village=journal]');
        }
        press('[data-visit=cooking]');
        const id = tastes.cooking.loves[0];
        game.state.bank[id] = 1;
        ui.openVillage('cooking');
        press('[data-fold=gifts] summary');
        const select = document.querySelector('[data-village=gift-item]');
        select.value = id;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        press('[data-village=give]');
        ok(
          !game.state.bank[id] &&
            document.querySelector('.vj-reaction').textContent.includes(tastes.cooking.loved),
          'gift panel',
        );
        const fresh = new GameState();
        fresh.importSave(game.exportSave());
        for (const skill of Object.keys(quests))
          ok(fresh.friend(skill).points === 100 && !fresh.claimQuest(skill), skill + ' restore');
        ok(
          fresh.friend('cooking').gifts === 1 && fresh.friend('cooking').status === 'claimed',
          'gift restore',
        );
        const old = new GameState();
        delete old.state.friendships;
        fresh.importSave(old.exportSave());
        ok(fresh.friend('township').points === 0, 'old save');
        fresh.acceptQuest('township');
        fresh.startWoodcutting(TREES[0].id);
        fresh.applyLoadedData({ ...fresh.state, lastSavedAt: Date.now() - 120000 });
        ok(fresh.friend('township').status === 'ready', 'offline');
        return {
          perks: perkNames.size,
          tastes: Object.keys(tastes).length * 4,
          quests: rewards.size,
          topics: Object.values(stories).flat().length,
        };
      }),
    );
    if (errors.length) throw Error(errors.slice(0, 3).join(';'));
  } finally {
    await b.close();
  }
})();
