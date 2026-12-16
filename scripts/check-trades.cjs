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

      const { trades } = sc.world;
      const modes = {
        cooking: d.COOKING_RECIPES,
        crafting: d.CRAFTING_RECIPES,
        firemaking: d.FIREMAKING_LOGS,
        herblore: d.HERBLORE_POTIONS,
        smithing: d.SMITHING_RECIPES,
      };
      const kinds = new Set();
      let recipes = 0;
      for (const [type, rows] of Object.entries(modes)) {
        for (const row of rows) {
          const act = (s.activeActivity = {
            type,
            recipeId: row.id,
            logId: row.id,
            elapsed: 0,
            duration: row.interval,
          });
          if (row === rows[0]) {
            sc.syncState(game, true);
            for (let i = 0; i < 100 && !sc.readyFor(act); i++) sc.update(0.08);
            check(sc.readyFor(act), type + ' unreachable');
            for (let i = 0; i < 16; i++) sc.update(0.08);
            check(hero.workshopActive && sc.framed === type, type + ' frame');
          }
          trades.sync(act);
          kinds.add(trades.kind);
          const variants = trades.variants[type];
          if (variants)
            check(
              variants[trades.kind].visible && Object.values(variants).filter((g) => g.visible).length === 1,
              row.id + ' furniture',
            );
          for (const p of [0.04, 0.191, 0.227, 0.378, 0.5, 0.646, 0.81, 0.946]) {
            hero.skillPhase = p;
            hero.update(p, 0.04);
            handwork.update(act, p, 0.04);
            trades.update(hero, act, handwork, p);
            hero.root.updateMatrixWorld(true);
            for (const bone of [hero.leftWrist, hero.rightWrist, handwork.product]) {
              check(bone.matrixWorld.elements.every(Number.isFinite), row.id + ' bad pose');
            }
            if (type === 'smithing' && p === 0.191)
              check(trades.stream.visible && trades.crucible.rotation.z < -0.6, 'pour');
            if (type === 'smithing' && p === 0.81)
              check(trades.kit.tongs.visible && handwork.product.position.x > 0.69, 'quench');
            if (type === 'herblore' && p === 0.191) check(trades.kit.pestle.visible, 'grind');
            if (type === 'herblore' && p === 0.646) check(trades.kit.spoon.visible, 'stir');
            if (type === 'firemaking' && p === 0.227)
              check(trades.kit.hatchet.visible && trades.fx.count, 'split log');
            if (trades.kind === 'sewing' && p === 0.5) check(trades.stream.visible, 'stitch');
            if (p === (type === 'firemaking' ? 0.5 : 0.946)) {
              const prop = handwork.product;
              const center = prop.getWorldPosition(hero.targetPos.clone()).project(sc.camera);
              check(prop.visible && prop.name.includes(d.ITEMS[row.itemId].name), row.id + ' product');
              check(Math.abs(center.x) < 0.91 && Math.abs(center.y) < 0.91, row.id + ' off screen');
            }
          }
          if (row === rows[0]) {
            handwork.complete({ skill: type, targetId: row.id });
            let prepared = false;
            for (let f = 0; f <= 20; f++) {
              const time = (f * row.interval) / 50;
              hero.skillPhase = f / 50;
              hero.update(time, 0.04);
              handwork.update(act, time, 0.04);
              trades.update(hero, act, handwork, time);
              if (handwork.showResult == null && (handwork.material?.visible || trades.kit.hatchet.visible))
                prepared = true;
            }
            check(prepared, type + ' skipped preparation on repeat');
          }
          recipes++;
        }
      }
      s.activeActivity = null;
      sc.syncState(game);
      sc.update(0.08);
      check(!hero.workshopActive && !trades.group.visible, 'tools linger');
      check(kinds.size === 10, 'station coverage');
      return { recipes, stations: kinds.size };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'workshop motion passed');
  } finally {
    await browser.close();
  }
})();
