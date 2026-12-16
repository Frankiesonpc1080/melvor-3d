// Drive the real panel and scene on an isolated, unsaved account.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{game,ui,sc:sceneCtrl,pause:true});',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await page.evaluate(async () => {
      const d = await import('./src/data/gameData.js');
      const { hero, handwork } = sc;
      const s = game.state;
      const check = (ok, why) => {
        if (!ok) throw Error(why);
      };
      document.querySelector('#auth-overlay').classList.add('hidden');
      sc.renderer.render = () => {};
      game.save = () => {};
      game.getPreservationChance = () => 0;
      for (const id of Object.keys(s.skills)) s.skills[id] = d.xpForLevel(100);
      for (const id of Object.keys(d.ITEMS)) s.bank[id] = 25;
      s.agilityCourse[0] = d.AGILITY_OBSTACLES[0].id;
      const old = new game.constructor();
      old.applyLoadedData({ agilityCourse: s.agilityCourse.slice(0, 10) });
      check(
        old.state.agilityCourse.length === 15 && old.state.agilityCourse[0] === s.agilityCourse[0],
        'legacy course',
      );
      s.skills.agility = d.xpForLevel(120);
      s.gp = 1e9;
      const tick = () => {
        game.tick(0.06);
        sc.update(0.06);
      };
      function until(predicate, reason) {
        for (let frame = 0; frame < 320; frame++) {
          if (predicate()) return;
          tick();
        }
        throw Error(reason);
      }
      function arrive(skill) {
        const act = s.activeActivity;
        check(act?.type === skill && sc.following, skill + ' start');
        const clock = act.trees?.[0] || act;
        until(() => {
          check((clock.elapsed ?? s.combat.playerTimer) === 0, skill + ' early progress');
          return sc.readyFor(act);
        }, skill + ' route');
        check(
          hero.mode === skill && hero.root.position.distanceTo(hero.targetPos) < 0.19,
          skill + ' destination',
        );
        return clock;
      }
      // Switch mid-walk, then consume the last log from the real Fletching panel.
      game.startFishing(d.FISH_LIST[0].id);
      tick();
      check(hero.isMoving, 'travel');
      const bow = d.FLETCHING_RECIPES[0];
      Object.assign(s.bank, bow.ingredients);
      ui.setView('fletching');
      check(sc.following && !sc.camFlight, 'opening a recipe list pulled the camera off the player');
      document.querySelector('[data-action=artisan][data-id="' + bow.id + '"]').click();
      check(
        document.querySelectorAll('[data-action=artisan]').length === d.FLETCHING_RECIPES.length,
        'hidden fletching recipes',
      );
      const bowCount = s.bank[bow.itemId];
      const first = arrive('fletching');
      until(() => first.elapsed > first.duration * 0.36, 'shaping');
      check(handwork.root.visible && handwork.material.visible, 'no log');
      const hand = hero.rightWrist.getWorldPosition(hero.targetPos.clone());
      until(() => first.elapsed > first.duration * 0.8, 'inspecting');
      check(hand.distanceTo(hero.rightWrist.getWorldPosition(hand.clone())) > 0.025, 'wrist');
      check(handwork.product.visible && handwork.product.name.includes(d.ITEMS[bow.itemId].name), 'bow');
      const button = document.querySelector('#btn-camera-reset');
      button.click();
      until(() => s.bank[bow.itemId] > bowCount, 'bow reward');
      tick();
      check(!sc.following && handwork.finish?.skill === 'fletching', 'overview or last item');
      until(() => !s.activeActivity, 'ran out of logs');
      ui.setView('overview');
      s.bank.normal_logs = 100;
      const modes = {
        woodcutting: () => game.startWoodcutting(d.TREES[0].id),
        mining: () => game.startMining(d.MINING_ORES[0].id),
        fishing: () => game.startFishing(d.FISH_LIST[0].id),
        cooking: () => game.startCooking(d.COOKING_RECIPES[0].id),
        firemaking: () => game.startFiremaking(d.FIREMAKING_LOGS[0].id),
        thieving: () => game.startThieving(d.THIEVING_NPCS[0].id),
        astrology: () => game.startAstrology(d.ASTROLOGY_CONSTELLATIONS[0].id),
        agility: () => game.startAgilityCourse(),
      };
      for (const [id, table] of Object.entries({
        smithing: d.SMITHING_RECIPES,
        crafting: d.CRAFTING_RECIPES,
        herblore: d.HERBLORE_POTIONS,
        runecrafting: d.RUNECRAFTING_RECIPES,
        summoning: d.SUMMONING_FAMILIARS,
      })) {
        modes[id] = () => game.startArtisan(id, table[0].id);
      }
      for (const [mode, start] of Object.entries(modes)) {
        ui.setView(mode);
        if (mode === 'agility') {
          const last = d.AGILITY_OBSTACLES.at(-1);
          document.querySelector('[data-action=agi-slot][data-slot="14"]').click();
          document.querySelector('[data-action=agi-build][data-id="' + last.id + '"]').click();
          check(sc.cue?.building && s.agilityCourse[14] === last.id, 'last course slot');
          until(() => sc.cue.applied, 'building contact');
          check(!hero.isMoving && hero.step.position.length() < 0.5, 'build at start line');
          until(() => !sc.cue, 'finish obstacle');
        }
        start();
        const clock = arrive(mode);
        until(() => clock.elapsed > clock.duration * 0.5, mode + ' work');
        check(sc.framed === mode && (mode === 'astrology' ? sc.scene.getObjectByName('Celestial map').visible : handwork.root.visible), mode + ' hands');
        if (mode === 'agility') check(hero.step.position.length() > 3, 'course traversal');
        const bar = ui.panelBodyEl.querySelector('.active [data-bar-id]');
        check(bar && parseFloat(bar.style.width) >= 50, mode + ' progress');
        const prev = clock.elapsed;
        until(() => clock.elapsed < prev, mode + ' repeat');
      }
      // A one-off Prayer animation must run to completion before switching jobs.
      game.buryBones('bones');
      game.startFishing(d.FISH_LIST[0].id);
      check(sc.cue?.type === 'prayer', 'queued prayer');
      until(() => !sc.cue, 'finish prayer');
      arrive('fishing');
      game.startCombat(d.MONSTERS[0].id);
      arrive('combat');
      tick();
      check(s.combat.playerTimer > 0 && sc.framed === 'combat', 'arena');
      return { skills: Object.keys(modes).length + 2, combat: true };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'arrival, work, repeat and handoff passed');
  } finally {
    await browser.close();
  }
})();
