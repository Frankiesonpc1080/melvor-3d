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
        for (const [i, entry] of entries.entries()) {
          const group = new T.Group();
          if (mob) {
            const enemy = new EnemyBuilder(new T.Scene());
            enemy.setEnemy(entry.id);
            enemy.update(0.67, 0.016);
            group.add(enemy.root.children[0]);
          } else group.add(itemModel(entry));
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
        renderer.render(scene, camera);
        const target = document.createElement('canvas');
        target.width = target.height = size;
        const ctx = target.getContext('2d');
        ctx.drawImage(renderer.domElement, 0, 0);
        const pixels = ctx.getImageData(0, 0, size, size).data;
        for (let i = 0; i < entries.length; i++) {
          let count = 0;
          for (let y = 0; y < 64; y++)
            for (let x = 0; x < 64; x++) {
              if (pixels[4 * ((Math.floor(i / tiles) * 64 + y) * size + (i % tiles) * 64 + x) + 3] > 100) {
                count++;
                if (!x || !y || x === 63 || y === 63) throw Error('Clipped ' + entries[i].name);
              }
            }
          if (count < 120) throw Error('Empty ' + entries[i].name);
        }
        renderer.dispose();
        return { ids: entries.map((e) => e.id), tiles, data: target.toDataURL().split(',')[1] };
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
