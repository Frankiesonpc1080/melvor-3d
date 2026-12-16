// Exercise winter activities with two isolated game clients. Only BroadcastChannel is connected.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.routeWebSocket(/.*/, () => {});
    await p.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{ui,game,sc:sceneCtrl,winter,mp,pause:true,syncNameplateAndBroadcast});',
      });
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await p.evaluate(async () => {
      const check = (ok, m) => {
        if (!ok) throw Error(m);
      };
      const d = await import('./src/data/gameData.js');
      const frame = document.createElement('iframe');
      frame.style = 'width:900px;height:640px;position:fixed;left:-1300px;top:0';
      await new Promise((resolve) => {
        frame.onload = resolve;
        frame.src = location.href;
        document.body.appendChild(frame);
      });
      const other = frame.contentWindow;
      const spectator = frame.cloneNode();
      await new Promise((resolve) => {
        spectator.onload = resolve;
        document.body.append(spectator);
      });
      const viewer = spectator.contentWindow;
      for (const w of [window, other, viewer]) {
        w.document.getElementById('auth-overlay').classList.add('hidden');
        w.sc.renderer.render = () => {};
        w.game.save = () => {};
        w.sc.chat = null;
        w.sc.update(0.05);
        w.mp.connectRoom('winter-local-test');
        w.syncNameplateAndBroadcast(true);
      }
      for (let i = 0; i < 50 && (!sc.remotePlayers.size || !other.sc.remotePlayers.size); i++)
        await new Promise((r) => setTimeout(r, 20));
      check(sc.remotePlayers.has(other.mp.peerId) && other.sc.remotePlayers.has(mp.peerId), 'clients');

      const wait = (ms = 100) => new Promise((r) => setTimeout(r, ms));
      const panel = (w) => w.document.querySelector('#village-green');
      const click = (w, str) => {
        const b = [...panel(w).querySelectorAll('button')].find((b) => b.textContent.startsWith(str));
        check(b, str);
        b.click();
      };
      const start = async () => {
        sc.green.open();
        click(window, 'Challenge ' + sc.remotePlayers.get(other.mp.peerId).name);
        click(window, 'Snowball arena');
        await wait();
      };
      other.game.startFishing(d.FISH_LIST[0].id);
      await start();
      click(other, 'Decline');
      await wait();
      check(panel(window).hidden && panel(other).hidden, 'declined');
      await start();
      const jump = (w, ms) => {
        const now = w.Date.now;
        w.Date.now = () => now() + ms;
        w.sc.green.update();
        w.Date.now = now;
      };
      jump(other, 5100);
      await wait();
      check(panel(window).hidden && panel(other).hidden, 'timeout');
      await start();
      click(other, 'Accept');
      await wait(200);
      check(panel(viewer).hidden, 'not involved');
      for (const w of [window, other]) jump(w, 1700);
      const focus = (w) =>
        [...panel(w).querySelectorAll('div button')].findIndex((b) => b.dataset.lit === '1');
      check(focus(window) === focus(other), 'different boards');
      const now = Date.now;
      Date.now = () => now() + 1700;
      for (let i = 0; i < 6; i++) panel(window).querySelectorAll('div button')[focus(window)].click();
      Date.now = now;
      jump(window, 2000);
      await wait();
      jump(other, 16000);
      await wait();
      jump(window, 16000);
      await wait();
      const score = (w) => panel(w).querySelector('strong').textContent;
      check(
        score(window).includes('You win!') && score(other).includes('wins!'),
        score(window) + ' / ' + score(other),
      );
      check(other.game.state.activeActivity.type === 'fishing', 'training changed');
      for (const w of [window, other]) jump(w, 31000);
      await start();
      click(other, 'Accept');
      await wait();
      click(window, 'Close');
      await wait();
      check(panel(other).hidden && panel(window).hidden, 'quit cleanup');
      frame.remove();
      spectator.remove();
      return 'Green duel consent, timeout, synchronized boards, win and cleanup passed.';
    });
    assert.deepEqual(errors, []);
    console.log(result);
  } finally {
    await b.close();
  }
})();
