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
        const cast = [...world.residents];
        if (cast.length !== 18) throw Error('Missing residents');
        const failures = new Set(),
          previous = new Map(),
          visits = new Set();
        for (let i = 0; i < 14400; i++) {
          const hour = (i % 7200) / 300,
            day = Math.floor(i / 7200);
          world.animateVillagers(i / 10, {
            hour,
            day,
            rain: day,
            snow: 1 - day,
            wind: 0.6,
            night: hour < 6 ? 1 : 0,
          });
          const seen = [];
          for (const [key, { root, daily: d, home }] of cast) {
            const x = root.position.x + root.parent.position.x,
              z = root.position.z + root.parent.position.z;
            if (!Number.isFinite(x + z + root.rotation.y) || !world.interactables.includes(home.root))
              throw Error(key);
            if (hour < 5 && root.visible) failures.add(key + ' awake');
            if (d.place === 'visit' && d.guest) visits.add(key);
            const prev = previous.get(key);
            if (prev && Math.hypot(x - prev.x, z - prev.z) > 0.35) failures.add(key + ' jumped ' + d.place);
            previous.set(key, [x, z]);
            if (!root.visible) continue;
            for (const [other, a, b] of seen)
              if (Math.hypot(x - a, z - b) < 0.73) failures.add(key + ' meets ' + other + ' ' + d.place);
            seen.push([key, x, z]);
            for (const [other, { home: h }] of cast)
              if (other !== key && Math.abs(x - h.x) < 1.55 && Math.abs(z - h.z) < 1.55)
                failures.add(key + ' crosses ' + other);
          }
        }
        if (failures.size || visits.size !== 18) throw Error([...failures] + ' visits ' + visits.size);
        return { guests: visits.size, days: 2 };
      }),
    );
  } finally {
    await browser.close();
  }
})();
