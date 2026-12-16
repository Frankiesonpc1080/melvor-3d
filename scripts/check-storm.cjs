// Exercise weather choreography on the real village, including bedtimes.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await p.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await p.evaluate(async () => {
      const { SceneController } = await import('./src/scene/SceneController.js');
      const sc = new SceneController(document.querySelector('canvas'));
      const { world, camera, renderer, scene } = sc;
      const { storm } = world;
      const check = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const villagers = [...world.residents.values()];
      const pets = scene.children.filter((m) => m.name.startsWith('Meadow '));
      const birds = scene.getObjectByName('Birds');
      const crowd = scene.getObjectByName('Town residents');
      const seen = new Set(),
        actions = new Set();
      let t = 0,
        e;
      const step = (time = 360) => {
        t += 0.1;
        e = sc.updateClimate(t, camera, time);
        world.update(t, 0.1, e, camera);
        const a = storm.event;
        if (!a) return;
        check(a.target.distanceTo(a.focus) < 2, 'event camera');
        if (storm.lightning.bolt.visible) seen.add('strike');
        if (storm.lightning.fire.visible) seen.add('fire');
        if (storm.lightning.mark.visible) seen.add('scorch');
        if (storm.tools.bucket.visible) seen.add('bucket');
        if (storm.tools.broom.visible) seen.add('broom');
        if (storm.tools.water.visible) {
          check(storm.tools.water.instanceMatrix.array.every(Number.isFinite), 'spray');
          seen.add(a.kind + ' water');
        }
        if (a.action > 3.95) {
          actions.add(a.kind);
          if (a.kind === 'fire') check(!storm.lightning.fire.visible, 'burning after water');
          else check(a.site.water < 0.09, 'still flooded');
        }
        if (a.action > 0) check(world.residents.get(a.skill).root.visible, 'missing volunteer');
      };
      function play(kind, n, time = 360) {
        sc.updateClimate.force(kind);
        for (let i = 0; i < n; i++) step(time);
        renderer.render(scene, camera);
      }
      play('Rain', 20);
      check(
        villagers.every((r) => r.root.getObjectByName('Umbrella').visible),
        'umbrellas',
      );
      play('Rain', 123);
      check(seen.has('broom') && seen.has('flood water') && actions.has('flood'), 'sweeping');
      play('Storm', 25);
      check(e.thunder === 1 && seen.has('strike'), 'thunder');
      play('Storm', 47);
      check(!birds.visible && pets.length === 6 && pets.every((m) => !m.visible), 'wildlife outside');
      check(!crowd.userData.residents, 'town outside');
      play('Storm', 103);
      check(
        seen.has('fire') &&
          seen.has('scorch') &&
          seen.has('bucket') &&
          seen.has('fire water') &&
          actions.has('fire'),
        'fire response',
      );
      check(
        villagers.every((v) => !v.root.visible),
        'villager outside',
      );
      check(!storm.lightning.mark.visible && !storm.tools.bucket.visible, 'lingering damage');
      play('Clear', 154);
      check(
        villagers.every((r) => r.root.visible && r.daily.place === 'work'),
        'schedule failed to resume',
      );
      check(birds.visible && pets.every((m) => m.visible), 'animals failed to return');
      play('Storm', 177, 0);
      check(e.thunder === 2 && villagers.every((r) => !r.root.visible), 'night response');
      play('Snow', 30, 0);
      check(!storm.event && scene.getObjectByName('Light flurries').visible, 'snow');
      sc.updateClimate.force(null);
      step(0);
      check(e.condition === 'Clear', 'natural conditions');
      return { actions: [...seen], residents: villagers.length, animals: pets.length };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result);
  } finally {
    await browser.close();
  }
})();
