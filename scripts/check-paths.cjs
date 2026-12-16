// Check the actual road texture and click-through geometry on a fresh island.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (!r.ok() && r.request().resourceType() === 'script') errors.push(r.status() + ' ' + r.url());
    });
    await page.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{game,ui,sc:sceneCtrl,pause:true});',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    if (errors.length) throw Error(errors.join(', '));
    const result = await page.evaluate(async () => {
      const { Raycaster, Vector3 } = await import('three');
      const { streetSize, townLots } = await import('./src/scene/TownPlan.js');
      const { world, scene } = sc;
      const street = scene.getObjectByName('Island streets');
      const canvas = street?.material?.map?.image;
      if (!street?.visible || canvas?.width !== 2400 || canvas.height !== 2400)
        throw Error('Expected Island streets with a 2400 × 2400 canvas');
      const size = canvas.width;
      const pixels = canvas.getContext('2d').getImageData(0, 0, size, size).data;
      const index = (v) => Math.round((v + 30) * 40);
      const failures = [];
      const road = new Uint8Array(size * size);
      let paved = 0;
      for (let i = 0; i < road.length; i++)
        if (pixels[i * 4 + 3] >= 128) {
          road[i] = 1;
          paved++;
        }
      const expectRoad = (label, x, z) => {
        if (!road[index(x) + index(z) * size]) failures.push(label + ' missing at ' + x + ', ' + z);
      };
      function expectClear(label, x, z, halfX, halfZ = halfX) {
        for (let j = index(z - halfZ); j <= index(z + halfZ); j++) {
          for (let i = index(x - halfX); i <= index(x + halfX); i++) {
            if (road[i + j * size]) {
              failures.push(
                label + ' paved at ' + (i / 40 - 30).toFixed(2) + ', ' + (j / 40 - 30).toFixed(2),
              );
              return;
            }
          }
        }
      }
      expectRoad('Observatory steps', 0, -17.85);
      expectRoad('Town bridge', -10, 28.5);
      for (const s of [-1, 1]) {
        expectRoad('Plaza', 0, s * 3);
        expectRoad('Plaza arm', s * 7, -2);
      }
      if (world.residents.size !== 18 || world.farmingPlotMeshes.length !== 6)
        failures.push('incomplete town');
      for (const [id, { home }] of world.residents) {
        expectRoad(id + ' porch', ...home.porch);
        expectClear(id + ' cottage', home.x, home.z, 0.94);
      }
      for (const [i, { focus }] of world.farmingPlotMeshes.entries())
        expectClear('Farm bed ' + (i + 1), focus.x, focus.z, 0.95, 0.85);
      expectClear('Town hall', -10, 17.7, 1.2);
      for (const [i, [x, z, k]] of townLots.slice(0, streetSize).entries())
        expectClear('High street lot ' + (i + 1), x, z, 0.55 * k);

      // Flood the original mask, keeping diagonal-only contact and row wrap
      // from concealing breaks between separate pieces of the street network.
      const queue = new Uint32Array(paved);
      const components = [];
      let tail;
      function visit(i) {
        if (road[i]) {
          road[i] = 0;
          queue[tail++] = i;
        }
      }
      for (let first = 0; first < road.length; first++) {
        if (!road[first]) continue;
        tail = 0;
        visit(first);
        for (let j = 0; j < tail; j++) {
          const i = queue[j];
          if (i % size) visit(i - 1);
          if (i % size !== size - 1) visit(i + 1);
          if (i >= size) visit(i - size);
          if (i < road.length - size) visit(i + size);
        }
        components.push([tail, (first % size) / 40 - 30, Math.floor(first / size) / 40 - 30]);
      }
      if (components.length !== 1) {
        components.sort((a, b) => b[0] - a[0]);
        failures.push(
          components.length + ' road components (pixels, x, z) ' + JSON.stringify(components.slice(0, 6)),
        );
      }
      street.updateWorldMatrix(true, true);
      const ray = new Raycaster(new Vector3(0, 20, -17.85), new Vector3(0, -1, 0));
      if (ray.intersectObject(street, true).length || world.interactables.includes(street))
        failures.push('Streets intercept raycasts');
      if (failures.length) throw Error(failures.join('; '));
      return {
        paved,
        components: components.length,
        porches: world.residents.size,
        plots: world.farmingPlotMeshes.length,
      };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'connected streets and clear plots passed');
  } finally {
    await browser.close();
  }
})();
