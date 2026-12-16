// Run with Chrome and playwright-core. Drive real XP events, advancing time by hand.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('Shader Error')) errors.push(msg.text());
    });
    await page.route('**/src/main.js*', async (r) => {
      const res = await r.fetch();
      await r.fulfill({
        response: res,
        body:
          (await res.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{game,ui,sc:sceneCtrl,pause:true});',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await page.evaluate(async () => {
      const { xpForLevel, MAX_LEVEL } = await import('./src/data/gameData.js');
      const f = sc.festival;
      const check = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const award = (id, to, silent = false) =>
        game.addXp(id, xpForLevel(to) - game.state.skills[id], silent);
      document.getElementById('auth-overlay').classList.add('hidden');
      ui.setView('overview', false);
      sc.updateViewOffset();
      award('mining', 4, true);
      check(!f.queue.length && !f.hud, 'offline XP animated');
      award('woodcutting', 3);
      award('woodcutting', 9);
      award('mining', MAX_LEVEL);
      check(f.queue.length === 2, 'rapid gains');
      sc.update(0.15);
      const spin = f.medal.rotation.y;
      sc.update(0.83);
      check(f.current.previous === 1 && f.value === 9, 'level count');
      check(spin !== f.medal.rotation.y && f.medal.getObjectByName('compass'), 'medal turn');
      check(f.aura.visible && f.aura.position.equals(sc.hero.root.position), 'follow');
      check(
        document.querySelector('#level-status').textContent.includes('Woodcutting reached Level 9'),
        'announcement',
      );
      check(f.ribbon.position.x === (sc.chatBounds.left + sc.chatBounds.right) / 2, 'hud');
      const hud = f.hud,
        count = f.sparks.count;
      f.update(2.25);
      sc.update(0.05);
      check(
        f.hud === hud && f.sparks.count > count && f.current.milestone && f.value === MAX_LEVEL,
        'milestone',
      );
      f.update(3);
      check(!f.current && !f.aura.visible && sc.renderer.autoClear, 'cleanup');
      return { from: 1, to: 9, max: MAX_LEVEL };
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => {
      sc.updateViewOffset();
      game.addXp('fishing', 100);
      sc.update(0.05);
      const f = sc.festival;
      if (!f.current || f.aura.visible || f.value !== 2 || f.medal.rotation.y !== 0)
        throw Error('reduced motion');
      if (
        f.ribbon.scale.x * 408 > sc.canvas.clientWidth + 1 ||
        sc.canvas.clientHeight - f.ribbon.position.y + 60 > sc.chatBounds.bottom
      )
        throw Error('phone bounds');
    });
    if (errors.length) throw Error(errors.join(','));
    console.log(result, 'mobile reduced motion passed');
  } finally {
    await browser.close();
  }
})();
