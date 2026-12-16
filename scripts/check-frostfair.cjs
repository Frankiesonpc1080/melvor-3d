// Exercise the east island with two isolated game clients. Only BroadcastChannel is connected.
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
      for (const w of [window, other]) {
        w.document.getElementById('auth-overlay').classList.add('hidden');
        w.sc.renderer.render = () => {};
        w.game.save = () => {};
        w.sc.chat = null;
        w.sc.update(0.05);
        w.mp.connectRoom('fair-local-test');
        w.syncNameplateAndBroadcast(true);
      }
      for (let i = 0; i < 50 && (!sc.remotePlayers.size || !other.sc.remotePlayers.size); i++)
        await new Promise((r) => setTimeout(r, 20));
      check(sc.remotePlayers.has(other.mp.peerId) && other.sc.remotePlayers.has(mp.peerId), 'clients');
      function step(n = 1) {
        while (n--) sc.update(0.05);
      }
      function click(selector) {
        const btn = document.querySelector(selector);
        check(btn && !btn.disabled, 'button ' + selector);
        btn.click();
      }
      const fair = sc.fair;
      // The east bridge crosses the old boulder bank. Sweep the walking lane.
      const T = await import('three');
      const ray = new T.Raycaster();
      ray.camera = sc.camera;
      ray.far = 2.1;
      sc.scene.updateMatrixWorld();
      for (let x = 31.25; x <= 39.5; x += 0.415)
        for (const z of [0.16, 1, 1.84]) {
          ray.set(new T.Vector3(x, 2.29, z), new T.Vector3(0, -1, 0));
          const block = ray
            .intersectObjects(sc.scene.children, true)
            .find((h) => h.object.isMesh && h.object.material.opacity > 0.7 && h.object.visible);
          check(!block, 'east bridge blocked at ' + x + ',' + z);
        }
      click('#btn-fun');
      click('[data-pick=fair]');
      check(fair.panel.open, 'menu');
      const { beats } = await import('./src/scene/WinterSports.js');
      const pick = (id) => click('[data-fair="' + id + '"]');
      let crossed = 0;
      function arrive(w) {
        const c = w.sc.cue;
        for (let i = 0; i < 490 && !c.started; i++) {
          w.sc.update(0.05);
          const { x, z } = w.sc.hero.root.position;
          if (x > 33 && x < 38 && Math.abs(z) < 12) {
            check(Math.abs(z - 1) < 1.4, 'missed bridge');
            crossed++;
          }
        }
        check(c.started, 'start ' + c.play);
        return c;
      }
      for (const id of ['skate', 'sled', 'season0', 'season1', 'season2', 'season3']) {
        fair.open(id);
        const c = arrive(window);
        const start = sc.hero.root.position.clone();
        let distance = 0;
        while (sc.cue === c) {
          step();
          if (!sc.cue) break;
          distance = Math.max(distance, start.distanceTo(sc.hero.root.position));
          if (fair.strip.querySelector('.ready')) pick('hit');
          check(sc.hero.fairKit.sled.visible === (id === 'sled'), 'sled');
          check(sc.hero.fairKit.skates[0].visible === (id === 'skate'), 'skates');
        }
        check(c.points === beats[c.play].length, 'timing ' + id);
        if (c.play !== 'dance') check(distance > 2.9, 'no movement');
        check(!sc.hero.fairKit.sled.visible, 'gear cleanup');
      }
      check(fair.data.dances === 15, 'festival ribbons');
      const before = fair.balance;
      fair.open('visit');
      arrive(window);
      step(32);
      check(fair.panel.open, 'stalls');
      pick('pet');
      pick('furniture');
      check(before - fair.balance === 6, 'market balance');
      check(fair.data.house.owned.length > 0 && fair.data.pets.length > 0, 'gifts missing');
      for (let i = 0; i < 3; i++) {
        fair.open('hunt');
        pick('hint');
        step(68);
        const star = sc.world.interactables.find((o) =>
          o.children?.some((m) => m.userData.interact?.fair === 'find' + i),
        );
        check(star.visible, 'treasure ' + i);
        sc.camera.updateMatrixWorld();
        sc.scene.updateMatrixWorld();
        const point = star.children.at(-1).getWorldPosition(star.position.clone()).project(sc.camera);
        const rect = sc.canvas.getBoundingClientRect();
        const event = {
          clientX: rect.left + ((point.x + 1) * rect.width) / 2,
          clientY: rect.top + ((1 - point.y) * rect.height) / 2,
        };
        const hit = sc.pickInteractable(event);
        check(
          hit?.fair === 'find' + i,
          'cannot pick star ' + i + ' ' + JSON.stringify([point.x, point.y, hit?.label]),
        );
        sc.onWorldInteract(hit);
      }
      check(fair.data.hunts === 1 && !fair.data.hunting, 'hunt');
      fair.open('dish2');
      pick('camp');
      arrive(window);
      const sync = async () => {
        syncNameplateAndBroadcast(true);
        other.syncNameplateAndBroadcast(true);
        await new Promise((resolve) => setTimeout(resolve, 80));
      };
      // Arrive at the same moment. The clients must resolve the seat tie.
      other.sc.fair.open('camp');
      arrive(other);
      await sync();
      for (let i = 0; i < 120; i++) {
        step();
        other.sc.update(0.05);
      }
      await sync();
      check(other.sc.cue.seat !== sc.cue.seat, 'shared seat');
      check(other.sc.hero.fairKit.bowl.visible && sc.hero.fairKit.bowl.visible, 'camp props');
      pick('share');
      await sync();
      check(
        other.sc.cue.gift === 2 && other.game.state.holidays.meals === 1,
        'missing shared food ' +
          JSON.stringify([
            fair.data.dish,
            sc.fair.nearby.length,
            other.sc.cue.gift,
            other.sc.remotePlayers.get(mp.peerId).char.root.position,
            other.game.state.holidays.meals,
            sc.cue.sharedBy.size,
          ]),
      );
      pick('leave');
      other.sc.fair.open('leave');
      other.sc.update(0.05);
      step();
      fair.open('derby');
      for (let i = 0; i < 500 && !fair.race.end; i++) step();
      check(fair.race.end, 'pier start');
      await sync();
      other.sc.fair.open('derby');
      for (let i = 0; i < 500 && !other.sc.fair.race.end; i++) other.sc.update(0.05);
      check(other.sc.fair.race.end === fair.race.end, 'room join');
      const race = fair.race;
      race.end += 17;
      await sync();
      step();
      check(race.end === other.sc.fair.race.end, 'simultaneous derby starts converge');
      for (let i = 0; i < 290; i++) {
        game.tick(0.05);
        step();
        other.game.tick(0.05);
        other.sc.update(0.05);
      }
      await sync();
      step();
      check(race.count > 0 && race.best >= 15 && race.rivals.get(other.mp.peerId)?.cm > 0, 'catch score');
      race.end = Date.now() - 1;
      step();
      check(
        fair.panel.open && fair.panel.querySelectorAll('li').length === 4 && fair.data.record === race.best,
        'leaderboard',
      );
      check(crossed >= 9, 'no bridge');
      frame.remove();
      return { sports: 2, seasons: 4, markets: true, treasures: 3, meal: true, derby: race.count, crossed };
    });
    await p.setViewportSize({ width: 375, height: 667 });
    await p.evaluate(() => {
      const { fair, hero: h } = sc;
      fair.panel.close();
      sc.updateViewOffset();
      fair.open('skate');
      const cue = sc.cue;
      let count = 0;
      for (let i = 0; i < 700 && sc.cue === cue; i++) {
        sc.update(0.05);
        if (!sc.cue?.started || cue.elapsed < 0.52) continue;
        sc.camera.updateMatrixWorld();
        const box = fair.strip.getBoundingClientRect();
        for (const joint of [h.headGroup, h.leftWrist, h.rightWrist, h.root]) {
          const pt = joint.getWorldPosition(h.root.position.clone()).project(sc.camera);
          const y = (innerHeight * (1 - pt.y)) / 2;
          if (Math.abs(pt.x) > 0.985 || y < 50 || y > box.top)
            throw Error('skater obscured ' + [pt.x, y, box.top]);
        }
        count++;
      }
      if (count < 200) throw Error('phone ride');
      sc.update(0.05);
      if (document.body.classList.contains('at-fair')) throw Error('phone HUD restore');
    });
    assert.deepEqual(errors, []);
    console.log(result);
  } finally {
    await b.close();
  }
})();
