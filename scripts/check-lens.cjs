const { chromium } = require('playwright-core');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.routeWebSocket(/.*/, () => {});
    await p.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{sc:sceneCtrl,game,ui,pause:true});',
      });
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    await p.evaluate(async () => {
      const check = (ok, m) => {
        if (!ok) throw Error(m);
      };
      document.querySelector('#auth-overlay').classList.add('hidden');
      sc.updateViewOffset();
      sc.update(0.016);
      const { direct } = await import('./src/scene/SkillCamera.js');
      const v = sc.hero.root.position.clone();
      const q = v.clone();
      q.z += 1.21;
      const setup = {
        handwork: sc.handwork,
        shot: { mode: 'idle' },
        hero: sc.hero,
        world: { residents: new Map(), occupied: [] },
        travel: sc.travel.clone(),
        nearbyTrees: [],
        remotePlayers: new Map(),
      };
      function pitch() {
        setup.travel.set(6, 1.22, 0);
        direct(setup, 0.09, 1, false);
        return setup.travel.phi;
      }
      check(pitch() === 1.22, 'empty lane');
      const actor = {
        home: { x: 22, z: 2 },
        root: { visible: true, position: q, parent: { position: q.clone().set(0, 0, -3) } },
      };
      setup.world.residents.set('npc', actor);
      check(pitch() === 1.22, 'parent transform');
      actor.root.parent.position.z = 0;
      check(pitch() < 0.9 && Math.abs(setup.travel.theta) > 0.03, 'camera did not dodge');
      q.x += 3.45;
      check(pitch() === 1.22, 'camera did not recover');
      actor.home = { x: v.x, z: v.z + 1.75 };
      check(pitch() < 0.56, 'roof');
      setup.world.residents.clear();
      setup.nearbyTrees = [[v.x, v.z + 2.45, 1]];
      check(pitch() < 0.68, 'trees');
    });
    for (const width of [1360, 390]) {
      await p.setViewportSize({ width, height: 820 });
      await p.click('#btn-fun');
      await p.click('[data-pick=film]');
      assert.equal(
        await p.evaluate(
          () =>
            sc.lens === 'film' &&
            !sc.camera.view.enabled &&
            getComputedStyle(document.querySelector('#sidebar')).visibility === 'hidden' &&
            getComputedStyle(document.querySelector('#top-hud-bar')).visibility === 'hidden',
        ),
        true,
      );
      await p.click('[data-lens=angle]');
      await p.click('[data-lens=photo]');
      await p.click('[data-lens=grid]');
      assert.equal(
        await p.evaluate(
          () => sc.lens === 'photo' && !sc.following && document.body.classList.contains('grid-lens'),
        ),
        true,
      );
      await p.locator('#lens-bar input').press('ArrowLeft');
      assert.equal(await p.evaluate(() => sc.camera.fov), 45);
      await p.evaluate(() => sc.update(0.06));
      const download = p.waitForEvent('download', { timeout: 10000 });
      await p.click('[data-lens=snap]');
      const file = await download;
      const raw = fs.readFileSync(await file.path());
      assert(
        file.suggestedFilename().endsWith('.png') && raw.readUInt32BE(16) === width && raw.length > 30000,
        'empty or wrong sized image',
      );
      await p.keyboard.press('Escape');
      assert.equal(
        await p.evaluate(
          () =>
            !sc.lens &&
            sc.camera.view.enabled &&
            sc.camera.fov === 46 &&
            getComputedStyle(document.querySelector('#top-hud-bar')).visibility !== 'hidden',
        ),
        true,
      );
    }
    assert.deepEqual(errors, []);
    console.log('Dodge, unobstructed cinema and full-size desktop and phone PNGs passed');
  } finally {
    await browser.close();
  }
})();
