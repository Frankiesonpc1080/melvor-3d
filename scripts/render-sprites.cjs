// Run with playwright-core and Chrome against the local game server.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    await page.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    for (const family of ['items', 'monsters']) {
      const { ids, tiles, data } = await page.evaluate(async (family) => {
        const T = await import('three');
        const { ITEMS, SHOP_UPGRADES, MONSTERS } = await import('./src/data/gameData.js');
        const { itemModel } = await import('./src/scene/ItemModels.js');
        const { EnemyBuilder } = await import('./src/scene/EnemyBuilder.js');
        const mob = family === 'monsters';
        const entries = mob
          ? MONSTERS
          : [
              ...Object.values(ITEMS),
              ...['axes', 'pickaxes', 'rods', 'fires'].flatMap((category) =>
                SHOP_UPGRADES[category].map((tool) => ({
                  ...tool,
                  category,
                  id: category + ':' + tool.tier,
                })),
              ),
            ];
        const tiles = Math.ceil(Math.sqrt(entries.length)),
          size = tiles * 64;
        const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setSize(size, size);
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(0, tiles, tiles, 0, 0.1, 100);
        camera.position.z = 20;
        const key = new T.DirectionalLight(0xfff0d7, 2.18);
        key.position.set(-4, 6, 5);
        const rim = new T.DirectionalLight(0xffe2b4, 2);
        rim.position.set(3, 4, -2);
        scene.add(new T.HemisphereLight(0xfffaff, 0xe9bbcc, 1.58), key, rim);
        // Compare unposed vertex clouds, ignoring material, vertex order, location and overall size.
        const geometry = new Map();
        const duplicates = [];
        function audit(model, entry) {
          model.updateMatrixWorld(true);
          const bounds = new T.Box3().setFromObject(model, true);
          const origin = bounds.getCenter(new T.Vector3());
          const k = 1000 / bounds.getSize(new T.Vector3()).length();
          const v = new T.Vector3(),
            points = new Set();
          model.traverse((part) => {
            if (!part.isMesh) return;
            const pos = part.geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) {
              v.fromBufferAttribute(pos, i)
                .applyMatrix4(part.matrixWorld)
                .sub(origin)
                .multiplyScalar(k)
                .round();
              const key = (v.x * 2048 + v.y) * 2048 + v.z;
              if (!Number.isFinite(key)) throw Error('Invalid mesh: ' + entry.name);
              points.add(key);
            }
          });
          const signature = Array.from(points)
            .sort((a, b) => a - b)
            .join(',');
          if (geometry.has(signature)) duplicates.push([geometry.get(signature), entry.name]);
          geometry.set(signature, entry.name);
        }
        for (const [i, entry] of entries.entries()) {
          const group = new T.Group();
          if (mob) {
            const enemy = new EnemyBuilder(new T.Scene());
            enemy.setEnemy(entry.id, entry);
            audit(enemy.root.children[0], entry);
            enemy.update(0.67, 0.016);
            group.add(enemy.root.children[0]);
          } else {
            const prop = itemModel(entry);
            audit(prop, entry);
            group.add(prop);
          }
          group.rotation.set(0.28, mob ? -0.59 : -0.26, 0.02);
          const bounds = new T.Box3().setFromObject(group, true);
          const span = bounds.getSize(new T.Vector3());
          const scale = 0.89 / Math.max(span.x, span.y);
          if (!Number.isFinite(scale)) throw Error(entry.name);
          group.scale.setScalar(scale);
          group.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale);
          group.position.x += (i % tiles) + 0.5;
          group.position.y += tiles - Math.floor(i / tiles) - 0.5;
          scene.add(group);
        }
        if (duplicates.length) throw Error(JSON.stringify(duplicates));
        renderer.render(scene, camera);
        const target = document.createElement('canvas');
        target.width = target.height = size;
        const ctx = target.getContext('2d');
        ctx.drawImage(renderer.domElement, 0, 0);
        const pixels = ctx.getImageData(0, 0, size, size).data;
        const silhouettes = new Map();
        for (let i = 0; i < entries.length; i++) {
          const mask = new Uint8Array(64 * 64);
          let count = 0;
          for (let y = 0; y < 64; y++)
            for (let x = 0; x < 64; x++) {
              const alpha = pixels[4 * ((Math.floor(i / tiles) * 64 + y) * size + (i % tiles) * 64 + x) + 3];
              mask[y * 64 + x] = alpha;
              if (alpha > 100) {
                count++;
                if (!x || !y || x === 63 || y === 63) throw Error('Clipped ' + entries[i].name);
              }
            }
          const key = String.fromCharCode(...mask);
          if (silhouettes.has(key))
            throw Error('Shared outline: ' + silhouettes.get(key) + ' / ' + entries[i].name);
          silhouettes.set(key, entries[i].name);
          if (count < 120) throw Error('Empty ' + entries[i].name);
        }
        renderer.dispose();
        return {
          ids: entries.map((e) => (mob ? e.id + ':' + e.level : e.id)),
          tiles,
          data: target.toDataURL().split(',')[1],
        };
      }, family);
      console.log(family, ids.length, tiles);
      fs.mkdirSync('sprites', { recursive: true });
      fs.writeFileSync('sprites/' + family + '.png', Buffer.from(data, 'base64'));
      fs.writeFileSync(
        'sprites/' + family + '.js',
        'export const tiles = ' + tiles + ';\nexport const ids = ' + JSON.stringify(ids, null, 2) + ';\n',
      );
    }
  } finally {
    await browser.close();
  }
})();
