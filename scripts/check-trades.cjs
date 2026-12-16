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
      function inputs(row) {
        const ids = Object.keys(row.ingredients || {});
        const shown = [handwork.material, ...handwork.extras].filter((mesh) => mesh?.visible);
        check(
          ids.length === shown.length &&
            shown.every(
              (mesh, i) =>
                mesh.userData.itemId === ids[i] &&
                mesh.scale.x > 0 &&
                mesh.position.toArray().every(Number.isFinite),
            ),
          row.id + ' missing input',
        );
      }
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
          for (const p of [0.04, 0.191, 0.227, 0.378, 0.5, 0.646, 0.766, 0.81, 0.86, 0.946]) {
            hero.skillPhase = p;
            hero.update(p, 0.04);
            handwork.update(act, p, 0.04);
            trades.update(hero, act, handwork, p);
            hero.root.updateMatrixWorld(true);
            for (const bone of [hero.leftWrist, hero.rightWrist, handwork.product]) {
              check(bone.matrixWorld.elements.every(Number.isFinite), row.id + ' bad pose');
            }
            if (p === 0.04) inputs(row);
            if (type === 'crafting') {
              const { digits } = trades;
              check(
                digits.visible && digits.count === 20 && digits.instanceMatrix.array.every(Number.isFinite),
                row.id + ' finger pose',
              );
            } else check(!trades.digits.visible, 'lingering grip');
            if (type === 'smithing') {
              const cast = row.id.endsWith('_bar');
              if (p === 0.191)
                check(
                  cast
                    ? trades.stream.visible && trades.crucible.rotation.z < -0.6
                    : trades.kit.tongs.visible && !trades.stream.visible,
                  'pour or heat ' + row.id,
                );
              if (p === 0.5)
                check(cast ? trades.kit.tongs.visible : trades.kit.mallet.visible, 'forge ' + row.id);
            }
            if (type === 'smithing' && p === 0.81)
              check(trades.kit.tongs.visible && handwork.product.position.x > 0.69, 'quench');
            if (type === 'herblore' && p === 0.191) check(trades.kit.pestle.visible, 'grind');
            if (type === 'herblore' && p === 0.646) check(trades.kit.spoon.visible, 'stir');
            if (type === 'herblore' && p === 0.766)
              check(
                trades.stream.visible &&
                  trades.kit.vial.visible &&
                  trades.kit.draught.visible &&
                  trades.kit.draught.scale.y < 0.6 &&
                  trades.kit.draught.scale.y > 0.2,
                'partial vial',
              );
            if (type === 'herblore' && p === 0.86)
              check(trades.kit.cork.visible && trades.kit.draught.scale.y === 1, 'seal vial');
            if (type === 'firemaking' && p === 0.227)
              check(trades.kit.hatchet.visible && trades.fx.count, 'split log');
            if (type === 'firemaking' && p === 0.5)
              check(
                trades.kit.splinter.visible &&
                  trades.kit.kindling.material.color.equals(handwork.product.userData.tone),
                'split wood',
              );
            if (trades.kind === 'leather' && p === 0.191)
              check(trades.kit.skiver.visible && trades.kit.offcut.visible, 'cut');
            if ((trades.kind === 'sewing' || trades.kind === 'leather') && p === 0.5)
              check(trades.stream.visible, 'stitch');
            if (trades.kind === 'sandwich')
              check(!trades.camp.visible && !trades.kit.spatula.visible, 'sandwich assembly');
            if (p === (type === 'firemaking' ? 0.227 : 0.946)) {
              const prop = handwork.product;
              const center = prop.getWorldPosition(hero.targetPos.clone()).project(sc.camera);
              check(prop.visible && prop.name.includes(d.ITEMS[row.itemId].name), row.id + ' product');
              check(Math.abs(center.x) < 0.91 && Math.abs(center.y) < 0.91, row.id + ' off screen');
            }
          }
          if (type === 'cooking') {
            handwork.complete({ skill: type, targetId: row.id, burnt: true });
            hero.skillPhase = 0.01;
            handwork.update(act, 0, 0.04);
            trades.update(hero, act, handwork, 0);
            check(
              handwork.charred && handwork.product.userData.itemId === row.itemId && trades.fx.count > 0,
              row.id + ' charred',
            );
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
      let other = 0;
      for (const [type, rows] of Object.entries({
        fletching: d.FLETCHING_RECIPES,
        runecrafting: d.RUNECRAFTING_RECIPES,
        summoning: d.SUMMONING_FAMILIARS,
      })) {
        for (const row of rows) {
          const act = { type, recipeId: row.id, duration: row.interval };
          hero.mode = type;
          for (const p of [0.04, 0.91]) {
            hero.skillPhase = p;
            hero.update(p, 0.04);
            handwork.update(act, p, 0.04);
            sc.world.rituals.update(act, hero, handwork, p, 0.04);
            if (p === 0.04) inputs(row);
            else check(!handwork.extras.some((m) => m.visible), row.id + ' ingredients linger');
          }
          other++;
        }
      }
      s.activeActivity = null;
      sc.syncState(game);
      sc.update(0.08);
      check(!hero.workshopActive && !trades.group.visible, 'tools linger');
      check(kinds.size === 11, 'station coverage');
      const kitchen = new game.constructor();
      kitchen.save = () => {};
      kitchen.state.skills.cooking = d.xpForLevel(120);
      kitchen.getCookingBurnChance = () => 1;
      for (const [match, result] of [
        [/shrimp/, 'burnt_fish'],
        [/bread/, 'burnt_food'],
      ]) {
        const row = d.COOKING_RECIPES.find((r) => match.test(r.id));
        Object.assign(kitchen.state.bank, row.ingredients);
        kitchen.startCooking(row.id);
        kitchen.tick(kitchen.state.activeActivity.duration + 0.01, true);
        check(
          kitchen.state.bank[result] === 1 && !kitchen.state.stationStock.cooking,
          row.id + ' burnt result',
        );
      }
      kitchen.getCookingBurnChance = () => 0;
      const meal = kitchen.state.activeActivity;
      Object.assign(kitchen.state.bank, d.COOKING_RECIPES.find((r) => r.id === meal.recipeId).ingredients);
      kitchen.tick(meal.duration, true);
      check(kitchen.state.stationStock.cooking === 1, 'offline stock');
      return { recipes, stations: kinds.size, other };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'workshop motion passed');
  } finally {
    await browser.close();
  }
})();
