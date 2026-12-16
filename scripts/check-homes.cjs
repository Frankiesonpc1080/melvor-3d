// Verify account-local furnishing and adoptions, animated inventory, awards and paper journal.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const context = await browser.newContext({
      viewport: { width: 1380, height: 840 },
      reducedMotion: 'no-preference',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.routeWebSocket(/.*/, () => {});
    await page.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{ui,game,sc:sceneCtrl,mp,host:estates,syncNameplateAndBroadcast})',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    await page.fill('#reg-username', 'Mistletoe');
    await page.fill('#reg-password', 'local-cottage');
    await page.fill('#reg-password2', 'local-cottage');
    await page.check('#local-only');
    await page.click('#btn-auth-register');
    await page.waitForSelector('#auth-overlay', { state: 'hidden' });
    await page.evaluate(async () => {
      window.pause = true;
      game.state.gp = 2000;
      game.state.bank.normal_logs = 10;
      game.state.stats.totalKills = 35;
      mp.connectRoom('home-smoke');
      syncNameplateAndBroadcast(true);
      ui.openCabin();
      document.querySelector('[data-do=estate]').click();
      const button = (name) =>
        [...document.querySelectorAll('.cabin-dialog[open] button')]
          .find((b) => b.textContent.includes(name))
          .click();
      button('Buy Garden');
      button('Upgrade');
      button('Upgrade');
      button('Plant');
      button('Craft');
      button('Hang lights');
      button('Sow');
      if (!game.state.holidays.house.crop) throw Error('Missing crop');
      const real = Date.now;
      Date.now = () => real() + 50000;
      button('Harvest');
      Date.now = real;
      if (game.state.bank.potatoes !== 3) throw Error('Harvest');
      const select = document.querySelector('select[aria-label="Display an item"]');
      select.selectedIndex = 1;
      select.dispatchEvent(new Event('change'));
      if (host.snapshot()) throw Error('Public before hosting');
      button('Host an open house');
      const { room } = host.snapshot();
      if (
        !room.display ||
        room.level !== 3 ||
        room.bloom !== 1 ||
        game.state.bank.normal_logs ||
        game.state.gp !== 250
      )
        throw Error('Upgrade failure');
      syncNameplateAndBroadcast(true);
      localStorage.removeItem('melvor3d_session_v1');
    });
    if (process.env.HOME_PREVIEW)
      await page.locator('.cabin-dialog').screenshot({ path: process.env.HOME_PREVIEW });
    const visitor = await page.context().newPage();
    visitor.on('pageerror', (e) => errors.push(e.message));
    await visitor.routeWebSocket(/.*/, () => {});
    await visitor.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()) +
          '\nObject.assign(window,{ui,game,sc:sceneCtrl,mp,host:estates,syncNameplateAndBroadcast})',
      });
    });
    await visitor.goto(page.url());
    await visitor.locator('#reg-username').evaluate((el) => {
      if (el.getClientRects().length === 0) document.querySelector('#auth-tab-register')?.click();
    });
    await visitor.fill('#reg-username', 'Rowan');
    await visitor.fill('#reg-password', 'test-guest');
    await visitor.fill('#reg-password2', 'test-guest');
    await visitor.check('#local-only');
    await visitor.click('#btn-auth-register');
    await visitor.waitForSelector('#auth-overlay', { state: 'hidden' });
    await visitor.evaluate(() => {
      mp.connectRoom('home-smoke');
      syncNameplateAndBroadcast(true);
    });
    await page.waitForFunction(() => sc.remotePlayers.size);
    await page.evaluate(() => {
      syncNameplateAndBroadcast(true);
      host.update();
    });
    await visitor.waitForFunction(() => [...sc.remotePlayers.values()].some((e) => e.data.home?.room));
    await page.getByRole('button', { name: 'Invite Rowan' }).click();
    await visitor.getByRole('button', { name: 'Visit', exact: true }).click();
    await visitor.waitForFunction(() => !!host.snapshot()?.visiting);
    await visitor.evaluate(() => syncNameplateAndBroadcast(true));
    await page.waitForFunction(() => [...sc.remotePlayers.values()].some((e) => e.data.home?.visiting));
    await page.evaluate(() => host.update());
    await page.getByRole('button', { name: 'Pack away gifts' }).click();
    await page.evaluate(() => syncNameplateAndBroadcast(true));
    await visitor.waitForFunction(() =>
      [...sc.remotePlayers.values()].some((e) => e.data.home?.room?.festive === false),
    );
    await visitor.getByRole('button', { name: 'Send a compliment' }).click();
    await page.waitForFunction(() =>
      document.querySelector('.cabin-dialog output').textContent.includes('Rowan'),
    );
    await page.getByRole('button', { name: 'End open house' }).click();
    await page.evaluate(() => {
      syncNameplateAndBroadcast(true);
      if (host.snapshot()) throw Error('Public after closing');
      document.querySelector('.cabin-dialog[open]').close();
    });
    await visitor.waitForFunction(() => !host.snapshot());
    await visitor.close();
    await page.click('#btn-settings');
    await page
      .locator('.save-tools')
      .filter({ has: page.locator('#save-backups') })
      .locator('summary')
      .click();
    assert.ok(await page.locator('#save-backups button').count());
    assert.deepEqual(errors, []);
    console.log('Housing, harvest, two-client visits, privacy and recovery tools passed');
  } finally {
    await browser.close();
  }
})();
