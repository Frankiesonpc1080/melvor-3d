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
      const { FARMING_CROPS, xpForLevel } = await import('./src/data/gameData.js');
      const { hero, camera, world, canvas } = sc;
      const slots = world.farmingPlotMeshes,
        plots = game.state.farmingPlots;
      const plan = ['potatoes', 'pumpkin', 'garum_herb', 'moonwort_herb', 'apple', 'bananas'];
      const check = (ok, message) => {
        if (!ok) throw Error(message);
      };
      document.querySelector('#auth-overlay').classList.add('hidden');
      game.state.skills.farming = xpForLevel(120);
      for (const crop of FARMING_CROPS) game.state.bank[crop.seedId] = 3;
      sc.syncState(game);
      sc.update(0.01); // Finish the first render before focusing a plot card.
      ui.setView('farming');
      let impacts = 0;
      game.on('skill_cue', (mode) => {
        if (mode === 'farming') impacts++;
      });
      function checkPlots() {
        camera.position.set(-22, 13, 1.21);
        camera.lookAt(-22, 0, 1.2);
        camera.clearViewOffset();
        sc.renderer.render(sc.scene, camera);
        const rect = canvas.getBoundingClientRect();
        for (const [i, slot] of slots.entries()) {
          const v = slot.focus.clone().project(camera);
          const meta = sc.pickInteractable({
            clientX: rect.left + ((1 + v.x) * rect.width) / 2,
            clientY: rect.top + ((1 - v.y) * rect.height) / 2,
          });
          check(meta?.plotIdx === i, 'pick bed ' + i);
          sc.onWorldInteract(meta);
          check(document.activeElement.dataset.farmPlot === String(i), 'focus card ' + i);
        }
      }
      const plant = (i) =>
        document.querySelector(`[data-action=plant][data-slot="${i}"][data-id="${plan[i]}"]`).click();
      // Step only the simulation. Rendering each frame is unnecessary for checking contact.
      function play(expected) {
        const draw = sc.renderer.render;
        sc.renderer.render = () => {};
        const start = impacts;
        let frames = 0,
          contacts = 0;
        while (sc.cue && frames++ < 600) {
          const pose = sc.cue,
            i = pose.plotIdx,
            slot = slots[i];
          check(hero.targetPos.distanceTo(slot.stand) < 0.01, 'stand ' + i);
          check(hero.lookTarget.distanceTo(slot.focus) < 0.01, 'face ' + i);
          const wasApplied = pose.applied;
          sc.update(0.04);
          if (pose !== sc.cue) continue;
          if (!pose.applied) {
            check(pose.plant ? !slot.cropId : slot.ready, 'premature bed change ' + i);
          } else {
            check(!hero.isMoving && hero.root.position.distanceTo(slot.stand) < 0.17, 'arrival ' + i);
            check(Math.sin(hero.root.rotation.y) * Math.sign(slot.focus.x + 22) > 0.95, 'direction ' + i);
            if (!wasApplied) {
              const v = hero.root.position.clone();
              if (pose.plant) {
                const tip = hero.root.worldToLocal(hero.handItemGroup.localToWorld(v.set(0, 0, 0.63)));
                check(
                  tip.distanceTo(v.clone().set(0, 0.26, 0.86)) < 0.21,
                  'trowel contact ' + i + JSON.stringify(tip),
                );
              } else {
                const [a, b] = [hero.leftWrist, hero.rightWrist].map((w) =>
                  hero.root.worldToLocal(w.getWorldPosition(v.clone())),
                );
                const crop = v.set(0, 0.51 + 0.32 * Math.floor(i / 2), 0.86);
                check(
                  a.x < 0 && b.x > 0 && a.clone().lerp(b, 0.5).distanceTo(crop) < 0.25,
                  'harvest grip ' + i + JSON.stringify([a, b]),
                );
              }
              contacts++;
            }
            if (pose.elapsed / pose.duration > 0.82) {
              check(pose.plant ? slot.sprouts.visible : !slot.cropId, 'contact ' + i);
            }
          }
        }
        check(contacts === expected, 'all crop contacts');
        sc.renderer.render = draw;
        check(!sc.cue && !sc.pendingPoses.length && impacts - start === expected, 'pose queue');
      }
      checkPlots();
      plan.forEach((_, i) => plant(i));
      check(slots.every((s) => !s.cropId) && impacts === 0, 'nothing planted while travelling');
      play(6);
      plots.forEach((p) => (p.elapsed = p.duration * 0.65));
      sc.update(0.05);
      check(
        slots.every((s) => s.cropGroup.visible && s.cropGroup.scale.y > 0.4),
        'live growth',
      );
      plots.forEach((p) => {
        p.elapsed = p.duration;
        p.ready = true;
      });
      game.emit('state_changed');
      checkPlots();
      for (let i = 0; i < 6; i++) {
        document.querySelector(`[data-action=harvest][data-slot="${i}"]`).click();
        plant(i);
      }
      check(
        slots.every((s) => s.ready),
        'keep ripe crops until their harvest gesture',
      );
      const copy = new game.constructor();
      copy.applyLoadedData(JSON.parse(JSON.stringify(game.state)));
      check(
        copy.state.farmingPlots.every((p, i) => p.cropId === plan[i] && !p.ready),
        'save mid-queue',
      );
      copy.save = () => {};
      copy.applyLoadedData({ ...copy.state, lastSavedAt: Date.now() - 30000 });
      check(
        copy.state.farmingPlots.every((p) => p.elapsed >= 30 || p.ready),
        'offline growth between jobs',
      );
      play(12);
      check(
        slots.every((s) => s.sprouts.visible && !s.ready),
        'all six replanted',
      );
      return { plots: slots.length, impacts };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'farming sequence passed');
  } finally {
    await browser.close();
  }
})();
