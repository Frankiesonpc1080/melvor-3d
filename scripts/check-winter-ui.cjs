// Exercise the actual auth forms in a disposable Chrome context, with multiplayer disconnected.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.routeWebSocket(/.*/, () => {});
    let release;
    const beforeModules = new Promise((resolve) => (release = resolve));
    await p.route('**/src/main.js*', async (r) => {
      await beforeModules;
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{ui,game,sc:sceneCtrl});',
      });
    });
    const loaded = p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    await p.waitForSelector('#boot-screen', { state: 'visible' });
    assert.equal(await p.locator('#sidebar').isVisible(), false);
    assert.equal(await p.locator('#top-hud-bar').isVisible(), false);
    release();
    await loaded;
    await p.waitForSelector('#boot-screen', { state: 'hidden' });
    assert.equal(await p.locator('#auth-overlay').isVisible(), true);
    assert.equal(await p.locator('#sidebar').isVisible(), false);
    const user = 'Frosty',
      password = 'snowfall';
    await p.fill('#reg-username', user);
    await p.fill('#reg-password', password);
    await p.fill('#reg-password2', password);
    await p.click('[data-diff=easy]');
    await p.check('#local-only');
    await p.click('#btn-auth-register');
    await p.waitForSelector('#auth-overlay', { state: 'hidden' });
    assert.equal(await p.evaluate(() => game.state.difficulty), 'easy');
    await p.click('#btn-settings');
    await p.click('.save-tools summary');
    assert.equal(await p.locator('#save-json-area').isVisible(), true);
    await p.click('#modal-close-btn');
    await p.click('#btn-logout');
    await p.check('#local-only');
    await p.fill('#login-username', user);
    await p.fill('#login-password', password);
    await p.click('#btn-auth-login');
    await p.waitForSelector('#auth-overlay', { state: 'hidden' });
    await p.evaluate(() => {
      window.pause = true;
      sc.renderer.render = () => {};
    });
    await p.fill('#nav-filter', 'fletch');
    assert.equal(await p.locator('[data-nav]:visible').count(), 1);
    await p.press('#nav-filter', 'Enter');
    assert.equal(await p.evaluate(() => ui.currentView), 'fletching');
    await p.fill('#panel-search-input', '"oak"');
    assert.equal(await p.inputValue('#panel-search-input'), '"oak"');
    const views = await p.evaluate(() =>
      Array.from(document.querySelectorAll('[data-nav]'), (e) => e.dataset.nav),
    );
    for (const width of [1360, 1024, 800, 375, 320]) {
      await p.setViewportSize({ width, height: width === 320 ? 640 : 810 });
      const failures = await p.evaluate((views) => {
        const bad = [];
        const panel = document.getElementById('action-panel');
        const delta = (e) => e.scrollWidth - e.clientWidth;
        const winter = document.getElementById('btn-fun');
        for (const id of views) {
          document.querySelector('[data-nav="' + id + '"]').click();
          if (id === 'multiplayer') {
            const list = document.getElementById('mp-peers-list');
            for (let i = 0; i < 100; i++) sc.islandSocial.update(.3);
            if (!list || document.querySelectorAll('#island-connections').length !== 1 ||
                list.parentElement.innerText.split('Friends here:').length !== 2)
              bad.push('duplicate or missing multiplayer status');
            for (const input of document.querySelectorAll('.mp-row input'))
              if (input.clientWidth < 100) bad.push([input.id,'narrow input',input.clientWidth]);
          }
          const popup = ui.modalCardEl;
          if (!ui.modalOverlayEl.classList.contains('hidden')) {
            if (delta(popup) > 2) bad.push([id, 'modal', delta(popup)]);
            ui.closeModal();
          }
          for (const node of [ui.panelHeaderEl, ui.panelBodyEl, ui.navEl, panel])
            if (delta(node) > 2) bad.push([id, node.id, delta(node)]);
        }
        const r = winter.getBoundingClientRect();
        if (!r.width || r.right > innerWidth || !winter.contains(document.elementFromPoint(r.x + 5, r.y + 5)))
          bad.push('winter button');
        return bad;
      }, views);
      if (failures.length) errors.push([width, failures]);
    }
    assert.deepEqual(errors, []);
    console.log({ boot: true, login: true, views: views.length, layouts: 5, search: true });
  } finally {
    await b.close();
  }
})();
