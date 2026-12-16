// Sample real ride rigs and weather changes on a paused page.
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
          '\nObject.assign(window,{sc:sceneCtrl,pause:true});',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await page.evaluate(async () => {
      const { Vector3 } = await import('three');
      const { rope, seatWidth, seat } = await import('./src/scene/ParkArt.js');
      const { workRoute } = await import('./src/scene/WorkRoutes.js');
      const { world, hero } = sc,
        park = world.playground,
        kids = park.kids;
      const check = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      let t = 0,
        splashes = 0;
      const tick = (count, weather = {}) => {
        for (let i = 0; i < count; i++) {
          t += 1 / 30;
          park.update(t, 1 / 30, weather);
          if (park.beads.visible) splashes++;
        }
      };
      const rides = world.interactables.filter(
        (group) => group.parent === park.root && group.userData.interact?.play,
      );
      check(rides.length === 4, 'playable rides');
      tick(39);
      const high = kids[0].root.position.y;
      tick(56);
      check(Math.abs(high - kids[0].root.position.y) > 0.31, 'free slide motion');
      tick(220, { rain: 0.8 });
      check(
        park.pool.mesh.visible && splashes && kids.every((h) => h.gear === 'rain' && h.mode === 'dance'),
        'rain play',
      );
      check(new Set(kids.map((k) => k.root.name)).size === 4, 'child variety');
      park.reserve('hopscotch');
      tick(45, { rain: 0.9 });
      const before = park.beads.count;
      hero.root.position.copy(park.stand('hopscotch'));
      park.ride(hero, 'hopscotch', 0.492, t);
      check(
        park.hopscotch.material.opacity < 0.01 &&
          park.beads.count === before + 8 &&
          hero.step.position.y > 0.31,
        'player puddle dance',
      );
      park.reserve(null);
      tick(260, { rain: 1, storm: 0.96 });
      for (const k of kids) {
        const p = k.root.position;
        check(k.mode === 'shelter' && Math.hypot(p.x - 3.19, p.z - 23.69) < 0.99, k.root.name + ' shelter');
      }
      tick(240, { snow: 0.6 });
      check(
        kids.every((k) => k.mode === 'play' && k.gear === 'snow'),
        'winter outfits',
      );
      tick(180);
      check(!park.pool.mesh.visible && kids.every((k) => k.gear === 'fair'), 'fair weather');
      const ids = Object.keys(park.titles);
      let poses = 0;
      for (const id of ids) {
        const stand = park.stand(id);
        const route = workRoute(world, new Vector3(0, 0.05, 8), stand);
        check(
          route.every((p) => p.x < 10.4),
          'detour through the arena',
        );
        park.reserve(id);
        tick(130);
        const watcher = kids[{ slide: 0, swing: 1, seesaw: 2, hopscotch: 0 }[id]];
        check(watcher.mode === 'watch', id + ' busy');
        hero.setTarget(stand, park.look(id), 'idle');
        hero.root.position.copy(stand);
        const point = new Vector3(),
          last = new Vector3();
        for (let frame = 0; frame <= 200; frame++) {
          tick(1);
          const p = frame / 200;
          hero.update(t, 1 / 30);
          park.ride(hero, id, p, t);
          const hip = hero.torsoGroup.getWorldPosition(point);
          check(
            Number.isFinite(hip.length()) && (!frame || hip.distanceTo(last) < 0.23),
            id + ' jump ' + frame,
          );
          last.copy(hip);
          check(hero.root.position.equals(stand), id + ' moved network anchor');
          if (p > 0.16 && p < 0.84 && (id === 'swing' || id === 'seesaw')) {
            const chair = id === 'swing';
            const fixture = chair ? park.swing : park.seesaw;
            fixture.worldToLocal(hip);
            if (chair) check(Math.hypot(hip.x, hip.y + rope, hip.z) < 0.23, 'swing seat');
            else check(Math.hypot(hip.x + seat, hip.y - 0.35, hip.z) < 0.074, 'seesaw seat');
            for (const hand of [hero.leftWrist, hero.rightWrist]) {
              const grip = fixture.worldToLocal(hand.getWorldPosition(point));
              const gap = chair
                ? Math.hypot(Math.abs(grip.x) - seatWidth, grip.z)
                : Math.hypot(grip.x + 0.81, grip.y - 0.736);
              check(gap < 0.051, id + ' grip ' + frame + ' ' + gap);
            }
          }
          poses++;
        }
        check(hero.step.position.length() < 0.001, id + ' exit');
        park.reserve(null);
        tick(120);
        check(watcher.mode === 'play', id + ' stuck');
      }
      const guest = { isRemote: true };
      const other = { isRemote: true };
      park.peers.set('guest', { char: guest, data: { play: { id: 'swing', p: 0.3 } } });
      park.peers.set('other', { char: other, data: { play: { id: 'swing', p: 0.4 } } });
      park.reserve('seesaw');
      tick(130);
      check(
        park.visitors.get('swing') === guest && kids[1].mode === 'watch' && kids[2].mode === 'watch',
        'separate seats',
      );
      park.ride(other, 'swing', 0.4);
      park.reserve('swing');
      tick(130);
      check(!park.visitors.has('swing') && kids[2].mode === 'play', 'local seat priority');
      park.ride(guest, 'swing', 0.4);
      park.reserve(null);
      park.peers.clear();
      tick(130);
      check(
        kids.every((k) => k.mode === 'play'),
        'all seats released',
      );
      return { rides: ids.length, children: kids.length, poses, splashes };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'playground and weather outfits passed');
  } finally {
    await browser.close();
  }
})();
