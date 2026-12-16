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
      const { THIEVING_NPCS, SUMMONING_FAMILIARS, RUNECRAFTING_RECIPES } =
        await import('./src/data/gameData.js');
      const { hero, handwork, world } = sc,
        { rituals } = world;
      const verify = (ok, message) => {
        if (!ok) throw Error(message);
      };
      document.getElementById('auth-overlay').classList.add('hidden');
      sc.renderer.render = () => {};
      sc.chat = null;
      let active;
      function start(type, id) {
        active = game.state.activeActivity = { type, npcId: id, recipeId: id, elapsed: 0, duration: 3 };
        sc.syncState(game, true);
        let frame = 0;
        while (!sc.readyFor(active) && frame++ < 140) sc.update(0.08);
        verify(sc.readyFor(active), type + ' route ' + id);
        // Let the previous tool return to its belt before sampling the new pose.
        for (let j = 0; j < 5; j++) sc.update(0.08);
      }
      function at(progress) {
        active.elapsed = active.duration * progress;
        sc.update(0.05);
        hero.root.updateMatrixWorld();
        verify(hero.rightWrist.matrixWorld.elements.every(Number.isFinite), active.type + ' pose');
      }
      function shape(group) {
        let h = 2166136261;
        group.traverse((m) => {
          if (!m.isMesh) return;
          for (const v of m.geometry.attributes.position.array)
            h = Math.imul(h ^ ((v * 10000) | 0), 16777619);
        });
        return h;
      }
      const visitors = new Set(),
        spirits = new Set(),
        routes = new Set();
      const hand = hero.targetPos.clone(),
        purse = hero.targetPos.clone();
      let distance = 0;
      for (const { id } of THIEVING_NPCS) {
        start('thieving', id);
        const actor = rituals.market.actor;
        visitors.add(shape(actor.root));
        routes.add(actor.route.stand.toArray().join(','));
        at(0.331);
        verify(actor.coin.visible, id + ' distraction');
        at(0.745);
        const gap = hero.rightWrist.getWorldPosition(hand).distanceTo(actor.purse.getWorldPosition(purse));
        distance = Math.max(distance, gap);
        verify(gap < 0.28, id + ' reach ' + gap);
        at(0.875);
        verify(handwork.product.visible && !actor.purse.visible, id + ' pickpocket');
        game.emit('theft_failed');
        at(0.016);
        verify(actor.alert.visible && !handwork.product.visible, id + ' caught');
        sc.onActionComplete({ skill: 'thieving', targetId: id, qty: 1, xp: 1 });
        at(0.021);
        verify(!actor.alert.visible && handwork.product.visible, id + ' success');
      }
      verify(visitors.size === THIEVING_NPCS.length && routes.size >= 6, 'reused targets or routes');
      for (const { id } of SUMMONING_FAMILIARS) {
        start('summoning', id);
        at(0.217);
        verify(rituals.seal.pointer.visible, id + ' trace');
        at(0.537);
        const { root } = rituals.familiar;
        verify(root.visible && root.name.endsWith(id) && !rituals.relics.summoning.visible, id + ' spirit');
        spirits.add(shape(root));
        at(0.926);
        verify(!root.visible && handwork.product.visible, id + ' tablet');
      }
      verify(spirits.size === SUMMONING_FAMILIARS.length, 'reused spirits');
      for (const { id } of RUNECRAFTING_RECIPES) {
        start('runecrafting', id);
        at(0.445);
        const sculpt = id.endsWith('_rune');
        verify(
          rituals.mark.pointer.visible && rituals.pen.visible === sculpt && rituals.orbit.visible !== sculpt,
          id + ' tools',
        );
        at(0.882);
        verify(handwork.product.visible && Number.isFinite(handwork.product.scale.x), id + ' result');
      }
      start('prayer');
      at(0.55);
      verify(hero.rightKnee.rotation.x > 1 && hero.step.position.y < -0.2, 'kneeling');
      at(0.74);
      verify(!rituals.relics.prayer.visible && rituals.shrine.bowl.visible, 'prayer');
      game.state.activeActivity = null;
      sc.syncState(game);
      sc.update(0.1);
      verify(
        rituals.relics.prayer.visible &&
          !rituals.rune.visible &&
          !rituals.summon.visible &&
          !rituals.market.actor,
        'reset',
      );
      return {
        targets: visitors.size,
        lanes: routes.size,
        spirits: spirits.size,
        recipes: RUNECRAFTING_RECIPES.length,
        reach: distance.toFixed(2),
      };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'encounters and altar rituals passed');
  } finally {
    await browser.close();
  }
})();
