// node scripts/check-isle.cjs [game URL] with Chrome and playwright-core.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('Shader Error')) errors.push(msg.text());
    });
    await page.route('**/src/main.js*', async (r) => {
      const res = await r.fetch();
      await r.fulfill({
        response: res,
        body:
          (await res.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{game,ui,sc:sceneCtrl,pause:true});',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await page.evaluate(async () => {
      const { TREES, MINING_ORES, FARMING_CROPS } = await import('./src/data/gameData.js');
      const { world } = sc;
      const check = (value, message) => {
        if (!value) throw Error(message);
      };
      for (const file of ['harbour', 'trades', 'guide']) {
        const img = new Image();
        img.src = './art/' + file + '.webp';
        await img.decode();
      }
      document.getElementById('auth-overlay').classList.add('hidden');
      check(document.querySelectorAll('.destination').length === 8, 'island guide');
      for (const name of ['observatory', 'sloop']) check(sc.scene.getObjectByName(name), name);
      const miss = [],
        outside = [];
      const { width, height } = sc.canvas.getBoundingClientRect();
      for (const [type, data, map] of [
        ['woodcutting', TREES, world.treeMeshes],
        ['mining', MINING_ORES, world.oreMeshes],
      ]) {
        ui.setView('overview', false);
        document.querySelector('.destination[data-id=' + type + ']').click();
        sc.camera.position.copy(sc.camFlight.pos);
        sc.controls.target.copy(sc.camFlight.target);
        sc.camFlight = null;
        sc.updateViewOffset();
        sc.update(0.04);
        check(new Set(map.values()).size === data.length, type);
        for (const { id } of data) {
          const group = map.get(id).group;
          const focus = group.position.clone();
          focus.y += type === 'mining' ? 0.88 : 1.9;
          focus.project(sc.camera);
          const clientX = (width * (1 + focus.x)) / 2,
            clientY = (height * (1 - focus.y)) / 2;
          if (
            clientX < sc.chatBounds.left ||
            clientX > sc.chatBounds.right ||
            clientY < 80 ||
            clientY > height - 30
          )
            outside.push(id);
          if (sc.pickInteractable({ clientX, clientY })?.id !== id) miss.push(id);
          game.state.activeActivity = type === 'mining' ? { type, oreId: id } : { type, trees: [{ id }] };
          sc.syncState(game);
          const d = sc.hero.targetPos.distanceTo(group.position);
          check(d > 0.74 && d < 1.4, id + ' reach ' + d);
          check(sc.hero.lookTarget.distanceTo(group.position) < 0.01, id + ' target');
        }
      }
      for (const { id } of MINING_ORES) {
        world.syncMiningRocks(Object.fromEntries(MINING_ORES.map((o) => [o.id, { depleted: o.id === id }])));
        check(
          [...world.oreMeshes.values()].filter((e) => !e.rockBody.visible).length === 1,
          'depletion ' + id,
        );
      }
      for (const { id } of FARMING_CROPS) {
        world.syncFarmingPlots([{ cropId: id, ready: true }]);
        const mesh = world.farmingPlotMeshes[0].cropGroup.children[0];
        check(
          mesh.userData.interact?.skill === 'farming' &&
            mesh.geometry.attributes.position.array.every(Number.isFinite),
          id,
        );
      }
      return { trees: TREES.length, ores: MINING_ORES.length, crops: FARMING_CROPS.length, miss, outside };
    });
    console.log(result);
    if (errors.length || result.miss.length || result.outside.length)
      throw Error(errors.join(',') || 'Resource camera');
  } finally {
    await browser.close();
  }
})();
