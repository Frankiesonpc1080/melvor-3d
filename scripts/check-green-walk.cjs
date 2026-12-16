const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1260, height: 840 } }),
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.routeWebSocket(/.*/, () => {});
    await p.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace(
            'requestAnimationFrame(animate);',
            'if(!window.pause)requestAnimationFrame(animate);',
          ) + '\nObject.assign(window,{ui,game,sc:sceneCtrl,mp})',
      });
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    await p.waitForFunction(() => window.sc);
    const res = await p.evaluate(() => {
      window.pause = true;
      document.getElementById('auth-overlay').classList.add('hidden');
      sc.showTitle(false);
      sc.updateViewOffset();
      const h = sc.hero;
      const old = sc.controls.getAzimuthalAngle;
      sc.controls.getAzimuthalAngle = () => 0;
      h.root.position.set(-26, 0.1, -15);
      h.targetPos.copy(h.root.position);
      function walk(key, n) {
        sc.keys.add(key);
        for (let i = 0; i < n; i++) {
          sc.walk(0.05);
          h.update(i * 0.05, 0.05);
        }
        sc.keys.clear();
        return h.root.position.x;
      }
      const west = walk('KeyA', 64),
        east = walk('KeyD', 64);
      sc.controls.getAzimuthalAngle = old;
      ui.setView('overview');
      const button = document.querySelector('[data-action=green]');
      if (!button) throw Error("Missing Green button");
      {
        button.click();
        if (document.querySelector('#village-green').hidden) throw Error('Green button failed');
      }
      const games = [];
      for (let i = 0; i < 7; i++) {
        sc.green.open();
        document.querySelectorAll('#village-green button')[i].click();
        sc.green.update(0.05);
        games.push(sc.green.snapshot().kind);
      }
      sc.green.open();
      [...document.querySelectorAll('#village-green button')]
        .find((b) => b.textContent === 'View the green')
        .click();
      const draw = sc.renderer.render;
      sc.renderer.render = () => {};
      for (let i = 0; i < 85; i++) sc.update(0.05);
      sc.renderer.render = draw;
      sc.update(0.05);
      return { west, east, games, x: sc.controls.target.x };
    });
    if (process.env.GREEN_CAPTURE) await p.screenshot({ path: process.env.GREEN_CAPTURE });
    assert.deepEqual(errors, []);
    assert.ok(res.west < -43 && res.east > -28 && Math.abs(res.x + 45) < 0.5, JSON.stringify(res));
    assert.equal(new Set(res.games).size, 7);
    console.log(res);
  } finally {
    await browser.close();
  }
})();
