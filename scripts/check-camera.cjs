// Follow real routes inside a paused scene. No account writes or screenshot baselines.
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
    const follow = async () => {
      const d = await import('./src/data/gameData.js');
      const { hero: h, controls, camera } = sc;
      const { state } = game;
      document.getElementById('auth-overlay').classList.add('hidden');
      sc.renderer.render = () => {};
      sc.chat = null;
      game.save = () => {};
      const check = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      ui.setView('fletching');
      document.body.classList.remove('panel-collapsed');
      sc.updateViewOffset();
      const eye = () => camera.position.clone().sub(controls.target);
      function onScreen(point, message, margin = 0) {
        camera.updateMatrixWorld();
        const { left, right, bottom = innerHeight } = sc.chatBounds;
        const v = point.project(camera);
        const x = (innerWidth * (1 + v.x)) / 2,
          y = (innerHeight * (1 - v.y)) / 2;
        check(
          x > left + margin && x < right - margin && y > 58 + margin && y < bottom - margin && v.z < 1,
          h.mode +
            ' ' +
            message +
            ' hidden at ' +
            innerWidth +
            'x' +
            innerHeight +
            ' ' +
            [x, y, left, right, bottom],
        );
      }
      let frames = 0,
        shoulder = false;
      const tick = (dt = 0.05) => {
        const before = controls.getAzimuthalAngle();
        sc.update(dt);
        const turn = controls.getAzimuthalAngle() - before;
        check(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < dt * 5.01, h.mode + ' yaw jump');
        check(eye().length() >= 4.499, h.mode + ' orbit cut through player');
        if (
          h.isMoving &&
          sc.shot?.length > 18 &&
          sc.shot.age > 0.6 &&
          h.root.position.distanceTo(h.targetPos) > 11
        ) {
          const polar = controls.getPolarAngle();
          if (polar > 0.77 && polar < 1.04 && eye().length() > 8 && eye().length() < 11) shoulder = true;
        }
        frames++;
      };
      function visit(type, details = {}, dt = 0.05) {
        const act = (state.activeActivity = { type, duration: 2, elapsed: 0, ...details });
        sc.syncState(game, true);
        let time = 0;
        do {
          tick(dt);
          time += dt;
          if (time > 0.6) onScreen(h.root.position.clone().setY(h.root.position.y + 1.2), 'travel');
          check(time < 10, type + ' route');
        } while (!sc.readyFor(act));
        check(sc.framed === type && sc.following, type + ' arrival');
        // Even the shortest recipes should be framed by the first contact.
        for (let t = 0; t < 0.4; t += dt) tick(dt);
        check(
          controls.target.distanceTo(h.root.position.clone().add(sc.focusOffset)) < 0.05,
          type + ' focus',
        );
        for (const obj of [h.headGroup, h.rightWrist, h.root])
          onScreen(obj.getWorldPosition(h.root.position.clone()), 'pose');
        return eye();
      }
      function alternate(type) {
        const previous = eye();
        sc.photography.action('angle');
        for (let i = 0; i < 20; i++) tick();
        check(previous.distanceTo(eye()) > 0.38, type + ' alternate shot');
        for (const obj of [h.headGroup, h.rightWrist, h.root])
          onScreen(obj.getWorldPosition(h.root.position.clone()), 'alternate ' + type);
        if (type === 'fishing') {
          const { float, product } = sc.handwork;
          for (let i = 0; i < 100; i++) {
            state.activeActivity.elapsed = (state.activeActivity.duration * i) / 100;
            tick(0.02);
            if (float.visible)
              onScreen(float.getWorldPosition(h.root.position.clone()), 'alternate float ' + i, 4);
            if (product.visible)
              onScreen(product.getWorldPosition(h.root.position.clone()), 'alternate catch ' + i, 4);
          }
          state.activeActivity.elapsed = 0;
        }
        sc.photography.action('angle');
        for (let i = 0; i < 20; i++) tick();
      }
      const variants = [
        ['woodcutting', { trees: [{ id: d.TREES[0].id, elapsed: 0, duration: 2 }] }],
        ['mining', { oreId: d.MINING_ORES[0].id }],
        ['fishing', { fishId: d.FISH_LIST[0].id }],
        ['firemaking', { logId: d.FIREMAKING_LOGS[0].id }],
        ['smithing', { recipeId: d.SMITHING_RECIPES[0].id }],
        ['fletching', { recipeId: d.FLETCHING_RECIPES[0].id }],
        ['crafting', { recipeId: d.CRAFTING_RECIPES[0].id }],
        ['herblore', { recipeId: d.HERBLORE_POTIONS[0].id }],
        ['runecrafting', { recipeId: d.RUNECRAFTING_RECIPES[0].id }],
        ['summoning', { recipeId: d.SUMMONING_FAMILIARS[0].id }],
        ['agility', { obsId: d.AGILITY_OBSTACLES[0].id }],
        ['astrology', { constId: d.ASTROLOGY_CONSTELLATIONS[0].id }],
        ['thieving', { npcId: d.THIEVING_NPCS[0].id }],
        ['township'],
        ['prayer'],
      ];
      for (const [type, details] of variants) {
        visit(type, details);
        alternate(type);
        if (type === 'fishing') {
          const { line, float, product } = sc.handwork;
          const v = h.root.position.clone();
          const rod = h.handItemGroup.children[0].geometry.attributes.position;
          let rest;
          let tip = 0,
            shown = 0;
          for (let i = 1; i < rod.count; i++) if (rod.getZ(i) > rod.getZ(tip)) tip = i;
          for (let i = 0; i < 100; i++) {
            state.activeActivity.elapsed = (state.activeActivity.duration * i) / 100;
            tick(0.02);
            const actual = h.handItemGroup.localToWorld(v.fromBufferAttribute(rod, tip));
            if (i === 44) rest = rod.getY(tip);
            if (i === 66)
              check(rod.getY(tip) < rest - 0.121 && line.userData.tension > 0.96, 'rod not under tension');
            if (i === 79)
              check(
                sc.skillFx.ripple.visible && sc.skillFx.landing && sc.skillFx.mesh.count > 6,
                'landing splash',
              );
            const tie = line.localToWorld(
              v.clone().fromBufferAttribute(line.geometry.attributes.position, 0),
            );
            check(actual.distanceTo(tie) < 0.03, 'fishing line detached at ' + i);
            onScreen(actual, 'rod tip ' + i, 3);
            if (float.visible) {
              shown++;
              onScreen(float.getWorldPosition(v), 'float ' + i, 5);
              onScreen(float.localToWorld(v.set(0, 0.28, 0)), 'float cap ' + i, 3);
            }
            if (i >= 80) {
              check(product.visible, 'missing catch ' + i);
              onScreen(product.getWorldPosition(v), 'catch ' + i);
            }
          }
          check(shown > 90 && !float.visible, 'missing cast or catch');
        }
        if (type === 'woodcutting') {
          const current = sc.world.treeMeshes.get(sc.tree);
          const other = sc.world.forest.find((tree) => tree !== current);
          const eye = camera.position.clone();
          const original = other.basePos.clone();
          other.basePos.copy(h.root.position).lerp(eye, 0.52);
          sc.clearCanopy(0.18);
          check(
            other.group.children[0].material.opacity < 0.1 &&
              current.group.children[0].material.opacity === 1,
            'foreground tree',
          );
          other.basePos.copy(original);
          sc.clearCanopy(0.5);
        }
      }
      const base = eye();
      sc.shot.still = 18;
      if (!sc.reducedMotion) {
        for (let i = 0; i < 22; i++) tick();
        check(eye().distanceTo(base) > 0.43, 'long training camera');
      }
      const grill = visit('cooking', { recipeId: d.COOKING_RECIPES[0].id });
      const oven = visit(
        'cooking',
        { recipeId: d.COOKING_RECIPES.find((r) => /bread|pie/.test(r.id)).id },
        1 / 60,
      );
      check(
        oven.distanceTo(grill) > 0.1 && oven.distanceTo(sc.world.trades.camera.cooking) < 0.18,
        'same station new recipe',
      );
      alternate('cooking');
      for (const plotIdx of [0, 5, 1, 4, 2, 3]) {
        visit('farming', { plotIdx });
        alternate('farming');
      }
      check(shoulder, 'missing low follow shot');
      controls.dispatchEvent({ type: 'start' });
      camera.position.copy(controls.target).add(eye().set(4, 6, 4));
      controls.update();
      const manual = eye();
      for (let i = 0; i < 12; i++) tick();
      check(eye().distanceTo(manual) < 0.001, 'manual camera overwritten');
      game.startCombat(d.MONSTERS[0].id);
      for (let i = 0; i < 160 && !sc.readyFor(state.activeActivity); i++) tick();
      check(sc.framed === 'combat', 'arena');
      for (let i = 0; i < 12; i++) tick();
      onScreen(h.root.position.clone(), 'hero');
      onScreen(h.lookTarget.clone(), 'opponent');
      alternate('combat');
      onScreen(h.lookTarget.clone(), 'alternate opponent');
      const button = document.getElementById('btn-camera-reset');
      button.click();
      for (let i = 0; i < 55; i++) tick();
      check(!sc.following && !sc.camFlight && eye().length() > 60, 'island overview');
      button.click();
      for (let i = 0; i < 24; i++) tick();
      check(sc.following && sc.framed === 'combat' && eye().length() < 16, 'resume follow');
      return { skills: variants.length + 2, combat: true, frames };
    };
    for (const [width, height] of [
      [1280, 800],
      [375, 667],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
      const result = await page.evaluate(follow);
      if (errors.length) throw Error(errors.join(', '));
      console.log(width, result, 'camera transitions passed');
    }
  } finally {
    await browser.close();
  }
})();
