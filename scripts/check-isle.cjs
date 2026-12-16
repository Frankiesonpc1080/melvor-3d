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
      const { impacts } = await import('./src/scene/SkillMotion.js');
      const { world, hero } = sc;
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
          // Clear the ore shell / tree roots, then check the tool itself at impact.
          const mine = type === 'mining';
          check(d > (mine ? 1.55 : 1), id + ' foot clearance ' + d);
          hero.manual = null;
          hero.root.position.copy(hero.targetPos);
          hero.skillPhase = impacts[type][0];
          hero.update(0, 0.1);
          hero.handItemGroup.updateWorldMatrix(true, true);
          const v = group.position.clone();
          let contact = false;
          hero.handItemGroup.traverse((mesh) => {
            if (!mesh.isMesh) return;
            const vertices = mesh.geometry.attributes.position;
            for (let i = 0; i < vertices.count && !contact; i++) {
              v.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).sub(group.position);
              contact = v.y > 0.3 && v.y < 0.96 && Math.hypot(v.x, v.z) < (mine ? 0.65 : 0.21);
            }
          });
          check(contact, id + ' tool misses at impact');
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
