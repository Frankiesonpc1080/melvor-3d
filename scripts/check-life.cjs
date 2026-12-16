// Drive the real island clock, then render dry, snowy and reflected views in WebGL.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 690, height: 450 } });
    const errors = [];
    page.on('console', (m) => {
      if (m.type() === 'error' && /WebGL|shader/i.test(m.text())) errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await page.evaluate(async () => {
      const T = await import('three');
      const { WorldBuilder } = await import('./src/scene/WorldBuilder.js');
      const { Playground } = await import('./src/scene/Playground.js');
      const { climate } = await import('./src/scene/Climate.js');
      const check = (ok, why) => {
        if (!ok) throw Error(why);
      };
      const scene = new T.Scene(),
        w = new WorldBuilder(scene);
      const park = (w.playground = new Playground(w));
      const cats = [],
        dogs = [];
      scene.traverse((m) => {
        if (m.name === 'Sleeping cat') cats.push(m);
        if (m.name === 'Village dog') dogs.push(m);
      });
      check(cats.length === 4 && dogs.length === 2, 'companions');
      const first = cats[0].scale.y;
      const opened = new Set(),
        shut = new Set(),
        loads = new Set(),
        meals = new Set(),
        places = new Set();
      const p = new T.Vector3();
      let dogSteps = 0;
      const sky = { day: 0, wind: 0.12, rain: 0, snow: 0 };
      const { villageEvents } = await import('./src/scene/VillageLife.js');
      const { GameState } = await import('./src/state/gameState.js');
      const game = new GameState();
      const controller = {world:w,hero:{root:{position:new T.Vector3(0,0,-3.5)}},environment:sky};
      const events = villageEvents(controller,game,{showToast(){}});
      for (let tick = 1540; tick < 6980; tick++) {
        const t = tick * 0.1;
        sky.hour = t / 30;
        w.animateVillagers(t, sky);
        w.storm.update(t, 0.1, sky);
        w.animateLife(t, 0.1, sky);
        controller.elapsedTime=t;
        events.update(.1);
        for (const [key, rig] of w.residents) {
          const { home, root, daily } = rig;
          const open = home.door.rotation.y > 1.33;
          root.getWorldPosition(p);
          const distance = Math.hypot(p.x - home.x, p.z - home.z);
          if (daily.place === 'porch' && distance > 0.35 && distance < 1.23) {
            check(open, key + ' walked through shut door at ' + sky.hour);
            (t < 360 ? opened : shut).add(key);
          }
          if (daily.place === 'commute') {
            for (const prop of rig.right.children) if (prop.visible) loads.add(prop.name);
          }
          if (daily.place === 'supper') {
            for (const prop of rig.right.children) if (prop.visible) meals.add(key);
          }
          if (!root.visible && daily.place === 'home' && sky.hour > 23)
            check(home.door.rotation.y === 0, 'night door ' + key);
        }
        const owner = w.residents.get('shop').root;
        owner.getWorldPosition(p);
        if (
          owner.visible &&
          dogs[0].visible &&
          p.distanceTo(dogs[0].position) > 0.5 &&
          p.distanceTo(dogs[0].position) < 1.5
        )
          dogSteps++;
      }
      check(cats[0].scale.y !== first && dogSteps > 300, 'pet behaviour');
      check(opened.size === 18 && shut.size === 18, 'door count');
      check(
        ['Delivery', 'Market basket', 'smithing hand prop'].every((k) => loads.has(k)),
        'arm props',
      );
      check(meals.size === 8 && meals.has('smithing') && meals.has('herblore'), 'fire circle ' + [...meals]);
      let tags = 0,
        pursuit = 0;
      sky.hour = 10;
      for (let i = 0; i < 5 * 144; i++) {
        park.update(56 + i / 144, 1 / 144, sky);
        const kid = park.kids[2];
        if (kid.mode === 'butterflies') check(kid.root.position.y < 0.29, 'high refresh jump');
      }
      for (let i = 0; i < 78 * 30; i++) {
        park.update(i / 30, 1 / 30, sky);
        const [a, b] = park.kids.slice(2);
        if (
          a.mode === 'tag' &&
          b.mode === 'tag' &&
          a.rightArmPivot.rotation.x < -1.2 &&
          a.root.position.distanceTo(b.root.position) < 0.85
        )
          tags++;
        if (
          a.mode === 'butterflies' &&
          park.butterflies[0].root.visible &&
          a.root.position.distanceTo(park.butterflies[0].root.position) < 1.823
        )
          pursuit++;
      }
      check(tags > 0 && pursuit > 90, 'tag and pursuit ' + tags + ' ' + pursuit);
      scene.fog = new T.FogExp2(0x86acbd, 0.001);
      scene.background = new T.Color();
      const c = new T.PerspectiveCamera(44, 690 / 450, 0.07, 680),
        r = new T.WebGLRenderer({ antialias: true });
      r.setSize(690, 450);
      c.position.set(-1.24, 1.76, -2.83);
      c.lookAt(0.659, 0.68, -9.78);
      const env = climate(scene, w, r);
      const { u, tracks } = w.groundWeather;
      let i = 0;
      function test(climate, n, hero) {
        env.force(climate);
        while (n--) {
          i++;
          const t = i * 0.1;
          w.update(t, 0.1, env(t, c, 330), c, hero);
        }
      }
      test('Clear', 5);
      r.render(scene, c);
      check(u.snow.value === 0, 'dry snow');
      test('Snow', 40);
      const firstFlurry = u.snow.value;
      test('Snow', 135);
      check(u.snow.value > firstFlurry + 0.2 && u.snow.value > 0.75, 'snow settling');
      const hero = new T.Vector3(0, 0.05, -5.7);
      for (let n = 0; n < 9; n++) test('Snow', 1, hero.setZ(hero.z - 0.284));
      r.render(scene, c);
      check(
        tracks.entries.some((e) => e.kind === 'snow' && Math.abs(e.anchor.x) < 0.16 && e.anchor.z < -5.7),
        'snow tracks',
      );
      test('Rain', 68, hero);
      check(u.snow.value < 0.11, 'thaw');
      for (let n = 0; n < 15; n++) test('Rain', 1, hero.setX(hero.x + 0.31));
      for (const entry of tracks.entries) if (entry.born > 0) places.add(entry.kind);
      check(places.size === 3 && tracks.mesh.count > 0, 'wet, snow and mud tracks');
      const blades = scene.getObjectByName('Spring grass');
      check(
        blades.material.uniforms.foot.value.some((v) => v.z > 0),
        'grass flex',
      );
      r.render(scene, c);
      const mirror = scene.getObjectByName('Rain puddle').material.uniforms.mirror;
      check(mirror.value === u.mirror.value && u.wet.value > 0.8, 'puddle reflection');
      const prior = u.projection.value.clone();
      c.position.set(-8.41, 3.42, -30.12);
      c.lookAt(-8.41, 1.06, -25.3);
      const water = scene.getObjectByName('Spring runs and waterfalls');
      const spray = scene.getObjectByName('Waterfall foam');
      const before = water.material.uniforms.time.value,
        foam = spray.instanceMatrix.version;
      test('Rain', 2);
      r.render(scene, c);
      check(!prior.equals(u.projection.value), 'reflection tracking');
      check(
        water.material.uniforms.time.value > before && spray.instanceMatrix.version > foam,
        'stream and spray',
      );
      const origin = new T.Vector3(-6, 0.05, -26.41),
        bank = origin.clone().setX(-7.194);
      w.streams.avoid(origin, bank);
      check(bank.x > -7.194, 'river path clearance');
      check(!r.getContext().getError(), 'rendering error');
      return {
        entrances: opened.size,
        suppers: meals.size,
        modes: [...places],
        tags,
        pursuit,
        cats: cats.length,
        dogs: dogs.length,
      };
    });
    assert.deepEqual(errors, []);
    console.log(result);
  } finally {
    await browser.close();
  }
})();
