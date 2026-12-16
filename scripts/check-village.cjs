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
        const villagers = [];
        scene.traverse((root) => {
          if (!root.name.endsWith(' attendant')) return;
          const skill = root.name.split(' ')[0];
          if (!root.getObjectByName(skill + ' hand prop')) throw Error(skill + ' missing prop');
          root.traverse((m) => {
            if (m.isMesh && m.userData.interact?.skill !== skill) throw Error(skill + ' click');
          });
          villagers.push({
            root,
            skill,
            prev: root.position.clone(),
            pos: new T.Vector3(),
            walk: 0,
            idle: 0,
          });
        });
        if (villagers.length !== 18) throw Error('Expected 18 attendants');
        const collisions = new Set();
        for (let i = 1; i <= 2400; i++) {
          world.animateVillagers(i / 20);
          for (const v of villagers) {
            const { root, skill, prev, pos } = v;
            const d = prev.distanceTo(root.position);
            if (d > 0.15) throw Error(skill + ' jumped ' + d);
            prev.copy(root.position);
            root.updateWorldMatrix(true, true);
            pos.setFromMatrixPosition(root.matrixWorld);
            if (i % 20 === 0)
              root.traverse((m) => {
                if (!m.matrixWorld.elements.every(Number.isFinite)) throw Error(skill + ' pose');
              });
            if (d > 0.01) v.walk++;
            else v.idle++;
          }
          villagers.forEach((a, j) => {
            for (let k = 0; k < j; k++) {
              const b = villagers[k];
              if (a.pos.distanceTo(b.pos) < 0.83) collisions.add(a.skill + ' ' + b.skill);
            }
          });
        }
        for (const v of villagers) if (!v.walk || !v.idle) throw Error(v.skill);
        if (collisions.size) throw Error([...collisions].join(','));
        return { attendants: villagers.length, seconds: 120 };
      }),
    );
  } finally {
    await browser.close();
  }
})();
