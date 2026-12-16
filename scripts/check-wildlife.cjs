// Run against the local game server with playwright-core and Chrome.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage();
    await p.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    console.log(
      await p.evaluate(async () => {
        const { WorldBuilder } = await import('./src/scene/WorldBuilder.js');
        const T = await import('three');
        const scene = new T.Scene(),
          world = new WorldBuilder(scene);
        const pets = scene.children.filter((m) => m.name.startsWith('Meadow '));
        const birds = scene.getObjectByName('Birds'),
          fish = scene.getObjectByName('Fish'),
          foam = scene.getObjectByName('Landing ripples');
        if (pets.length !== 6 || birds.count !== 18 || fish.count !== 42) throw Error('Missing wildlife');
        const starts = pets.map((m) => m.position.clone()),
          moved = new Set();
        const matrix = new T.Matrix4();
        let jump = false,
          splash = false;
        for (let i = 0; i < 600; i++) {
          const t = i / 10;
          world.animateMeadow(t);
          world.animateSea(t);
          world.animateSky(t);
          world.animateLandscape(t);
          world.animateGarden(t);
          pets.forEach((m, j) => {
            if (m.position.distanceTo(starts[j]) > 0.5) moved.add(m);
          });
          for (const m of scene.children) {
            if (!m.isInstancedMesh) continue;
            if (m.count > m.instanceMatrix.count || !m.instanceMatrix.array.every(Number.isFinite))
              throw Error(m.name + ' transform');
          }
          fish.getMatrixAt(0, matrix);
          if (matrix.elements[13] > 1) jump = true;
          if (foam.count) splash = true;
        }
        if (!jump || !splash || moved.size !== pets.length) throw Error('Missing movement');
        return { animals: moved.size, birds: birds.count, fish: fish.count, jump, splash };
      }),
    );
  } finally {
    await browser.close();
  }
})();
