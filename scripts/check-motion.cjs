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
        const { MONSTERS } = await import('./src/data/gameData.js');
        const { EnemyBuilder } = await import('./src/scene/EnemyBuilder.js');
        const T = await import('three');
        const enemy = new EnemyBuilder(new T.Scene());
        const idle = new Map(),
          attacks = new Map(),
          duplicates = [];
        function record(set, monster, values) {
          if (!values.every(Number.isFinite) || !values.some((x) => Math.abs(x) > 0.01))
            throw Error(monster.name);
          const key = values.map((x) => Math.round(x * 1000)).join(',');
          if (set.has(key)) duplicates.push([set === idle ? 'idle' : 'attack', set.get(key), monster.name]);
          set.set(key, monster.name);
        }
        for (const monster of MONSTERS) {
          enemy.setEnemy(monster.id, monster);
          const bones = [];
          enemy.root.traverse((m) => {
            if (m.isBone) bones.push(m);
          });
          const pose = (t, phase) => {
            enemy.rig.pose(t, phase, 0);
            return bones.flatMap((b) => [...b.position, ...b.quaternion, ...b.scale]);
          };
          const base = pose(0, -1),
            loop = [],
            hit = [];
          for (const phase of [0.09, 0.18, 0.27, 0.38, 0.51, 0.65, 0.8, 0.94]) {
            const t = phase * 3;
            const rest = pose(t, -1);
            loop.push(...rest.map((x, j) => x - base[j]));
            hit.push(...pose(t, phase).map((x, j) => x - rest[j]));
          }
          record(idle, monster, loop);
          record(attacks, monster, hit);
        }
        if (duplicates.length) throw Error(JSON.stringify(duplicates));
        return { idle: idle.size, attacks: attacks.size };
      }),
    );
  } finally {
    await browser.close();
  }
})();
