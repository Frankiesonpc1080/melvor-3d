// Advance the real title loop deterministically in an isolated browser context.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'no-preference',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.routeWebSocket('**/*', (socket) => socket.close());
    await page.route('**/src/main.js*', async (route) => {
      const response = await route.fetch();
      const body =
        (await response.text()).replaceAll('requestAnimationFrame(animate);', '') +
        '\nObject.assign(window,{game,sound,sc:sceneCtrl,step:()=>animate(lastTime+100)});';
      await route.fulfill({ response, body });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const shown = await page.evaluate(async () => {
      const { professions } = await import('./src/data/workLevels.js');
      const { tour, hero: h, renderer, camera } = sc;
      const initial = JSON.stringify(game.state);
      const button = document.getElementById('tour-pause');
      function check(ok, reason) {
        if (!ok) throw Error(reason);
      }
      const draw = renderer.render.bind(renderer);
      renderer.render = () => {};
      step();
      const start = camera.position.clone();
      check(tour.shot && !h.root.visible, 'missing tree shot');
      button.click();
      for (let i = 0; i < 16; i++) step();
      check(
        start.distanceTo(camera.position) < 0.001 && button.getAttribute('aria-pressed') === 'true',
        'pause',
      );
      button.click();
      for (let i = 0; i < 29; i++) step();
      check(start.distanceTo(camera.position) > 0.05, 'pan');
      const seen = new Set(),
        cast = new Set();
      const last = camera.position.clone();
      let overhead = 0,
        tailMoving = false;
      const initialRoute = tour.route[1].type;
      let previous = null,
        moved = false;
      for (let i = 0; i < 2250; i++) {
        step();
        const id = sc.activity?.type;
        check(
          camera.position.distanceTo(last) < 4.12,
          'abrupt travel at ' + id + ' ' + camera.position.distanceTo(last),
        );
        check(sc.canvas.style.opacity !== '0', 'black frame');
        if (camera.position.y > 12) overhead++;
        last.copy(camera.position);
        check(sound.titleScene === (id || 'tree'), 'music scene ' + id);
        check(sc.account === tour.demo.state && sc.account !== game.state, 'account changed during tour');
        if (!id) {
          if (seen.size) break;
          continue;
        }
        if (id === 'fishing' && sc.handwork.product?.visible) {
          const mesh = sc.handwork.product.children[0].children[0];
          const rest = mesh.userData.tail;
          tailMoving ||= rest?.some(
            (v, j) => Math.abs(v - mesh.geometry.attributes.position.array[j]) > 0.15,
          );
        }
        check(Number.isFinite((sc.activity.trees?.[0] ?? sc.activity).elapsed), 'action time ' + id);
        const joint = h.rightArmPivot.rotation.x;
        if (!seen.has(id)) {
          if (previous) check(moved, 'static pose ' + previous.id);
          seen.add(id);
          check(tour.costume.parent === h.headGroup && !tour.actor.root.visible, 'duplicate attendant ' + id);
          cast.add(tour.costume.geometry);
          moved = false;
          previous = { id, joint };
          check(h.mode === id && h.root.visible && !h.isMoving, 'wrong occupation ' + id);
          check(!h.nameSprite.visible && !sc.cue, 'player HUD ' + id);
        }
        moved ||= Math.abs(joint - previous.joint) > 0.005;
        if (Math.abs(tour.time - 2) < 0.05) {
          const focus = tour.shot.target.clone().project(camera);
          check(Math.abs(focus.x + 0.436) < 0.025 && Math.abs(focus.y + 0.054) < 0.025, 'off screen ' + id);
          draw(sc.scene, camera);
        }
      }
      for (const key of [...Object.keys(professions), 'combat']) check(seen.has(key), 'missing ' + key);
      check(!sc.activity && !h.root.visible, 'loop');
      check(
        JSON.stringify(game.state) === initial && !game.saveKey && !tour.demo.saveKey,
        'tour changed guest state',
      );
      check(
        !Object.keys(localStorage).some((k) => k.startsWith('melvor3d_save_acct_')),
        'unexpected account save',
      );
      check(tailMoving, 'fish tail held rigid');
      check(overhead > 117 && cast.size === 18, 'rooftop flights / cast count');
      return { count: seen.size, initialRoute };
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      sc.onResize();
      for (let i = 0; i < 120; i++) step();
      const at = sc.tour.shot.target.clone().project(sc.camera);
      if (Math.abs(at.x) > 0.02 || Math.abs(at.y - 0.61) > 0.02 || !sc.activity) throw Error('phone framing');
    });
    await page.fill('#reg-username', 'Draft');
    await page.click('#tour-watch');
    await page.evaluate(() => {
      step();
      const focus = sc.tour.shot.target.clone().project(sc.camera);
      if (
        Math.abs(focus.x) > 0.02 ||
        Math.abs(focus.y) > 0.02 ||
        document.querySelector('.welcome-card').offsetWidth
      )
        throw Error('Watch did not clear the view');
    });
    await page.keyboard.press('Escape');
    if ((await page.inputValue('#reg-username')) !== 'Draft' || !(await page.isVisible('.welcome-card')))
      throw Error('login draft');
    await page.reload();
    await page.evaluate((first) => {
      sc.renderer.render = () => {};
      step();
      if (sc.tour.route[1].type === first) throw Error('same opening route');
      for (let i = 0; i < 140; i++) step();
    }, shown.initialRoute);
    await page.fill('#reg-username', 'TourTester');
    await page.fill('#reg-password', 'local-test');
    await page.fill('#reg-password2', 'local-test');
    await page.check('#local-only');
    await page.click('#btn-auth-register');
    await page.waitForFunction(() => game.saveKey && !sc.login);
    await page.evaluate(() => {
      step();
      if (
        sc.tour.demo ||
        sc.tour.shot ||
        sound.titleScene ||
        sc.activity ||
        sc.cue ||
        sc.site.root.visible ||
        !sc.hero.root.visible ||
        sc.account !== game.state ||
        game.getSkillLevel('astrology') !== 1
      )
        throw Error('demo leaked into account');
      game.startWoodcutting('normal_tree');
      for (let i = 0; i < 150; i++) step();
      if (sc.hero.mode !== 'woodcutting' || game.state.skills.woodcutting <= 0)
        throw Error('training after tour');
    });
    if (errors.length) throw Error(errors.join('\n'));
    console.log(
      shown.count,
      'title jobs, residents, continuous travel, music, Watch, new route and training OK',
    );
  } finally {
    await browser.close();
  }
})();
