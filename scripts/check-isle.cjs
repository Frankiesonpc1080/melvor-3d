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
      const { Triangle } = await import('three');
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
      const tool = hero.handItemGroup,
        v = hero.targetPos.clone();
      let widest = 0,
        narrowest = 1;
      function checkGrip(i, lower, upper) {
        for (const wrist of [hero.leftWrist, hero.rightWrist]) {
          tool.worldToLocal(wrist.getWorldPosition(v));
          if (wrist === hero.leftWrist) {
            widest = Math.max(widest, v.z);
            narrowest = Math.min(narrowest, v.z);
          }
          const grip = wrist === hero.leftWrist ? v.z > lower && v.z < upper : Math.abs(v.z + 0.08) < 0.01;
          check(grip && Math.hypot(v.x, v.y) < 0.01, hero.mode + ' ' + wrist.name + ' lost grip at ' + i);
        }
      }
      function checkSwing() {
        // Both the face and workwear (brim, crown and lamp) are baked in head space.
        const head = [],
          nearest = v.clone();
        for (const mesh of hero.headGroup.children) {
          if (!mesh.isMesh) continue;
          const vertices = mesh.geometry.attributes.position;
          for (let j = 0; j < vertices.count; j += 3)
            head.push(new Triangle().setFromAttributeAndIndices(vertices, j, j + 1, j + 2));
        }
        check(
          head.some((f) => f.a.z > 0.52 && f.a.y > 0.45),
          'missing lamp',
        );
        for (let i = 0; i <= 100; i++) {
          hero.skillPhase = i / 100;
          hero.update(i / 40, 0.025);
          checkGrip(i, 0.2, 0.331);
          if (i === 56) {
            const apex = tool.localToWorld(v.set(0, 0, 0.918)).y;
            check(apex > hero.headGroup.localToWorld(v.set(0, 0.71, 0)).y + 0.117, 'overhead wind-up');
          }
          // Sweep the shaft and tapered steel against the actual helmet.
          function clear(y, z, radius) {
            hero.headGroup.worldToLocal(tool.localToWorld(v.set(0, y, z)));
            for (const face of head)
              if (face.closestPointToPoint(v, nearest).distanceTo(v) < radius + 0.01)
                throw Error('mining head clearance at ' + i + '%');
          }
          for (let j = -6; j <= 25; j++) clear(0, 0.04 * j, 0.056);
          for (let j = -10; j <= 10; j++)
            clear(0.049 * j, 0.92 - 0.0015 * j * j, 0.021 * Math.min(4, 10 - Math.abs(j)));
        }
      }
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
        widest = 0;
        narrowest = 1;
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
          let contact = false;
          const marks = sc.skillFx.marks;
          marks.update(hero, null, false, null, 0);
          for (let strike = 0; strike < 3; strike++) {
            const at = tool.localToWorld(v.set(0, mine ? -0.49 : -0.273, mine ? 0.77 : 0.72));
            marks.update(hero, type, true, at, 0.017);
            const { mesh, ends } = marks.mark;
            check(
              mesh.parent === group.children[0] && mesh.geometry.drawRange.count > (ends[strike - 1] || 0),
              id + ' growing mark',
            );
            if (mine) check(marks.chunks.count > 0, id + ' missing fragments');
          }
          if (mine) {
            // Use the lower cone apex rather than any part of the tool.
            const vertices = tool.children[0].geometry.attributes.position;
            let tip = 0;
            for (let j = 1; j < vertices.count; j++) if (vertices.getY(j) < vertices.getY(tip)) tip = j;
            v.fromBufferAttribute(vertices, tip);
            check(Math.hypot(v.x, v.y + 0.49, v.z - 0.77) < 0.005, id + ' pick tip');
            tool.localToWorld(v).sub(group.position);
            contact = v.y > 0.3 && v.y < 0.96 && Math.hypot(v.x, v.z) < 0.65;
            if (id === data[0].id) checkSwing();
          } else {
            // Check the cutting edge itself at both strikes and keep both
            // hands closed on the shaft until the log is lifted.
            check(impacts[type].length === 2, 'woodcutting strike count');
            for (const phase of impacts[type]) {
              hero.skillPhase = phase;
              hero.update(phase * 3, 0.1);
              tool.localToWorld(v.set(0, -0.273, 0.72)).sub(group.position);
              check(
                v.y > 0.55 && v.y < 1.05 && Math.hypot(v.x, v.z) < 0.23,
                id + ' edge at ' + phase + ' ' + v.toArray(),
              );
            }
            if (id === data[0].id)
              for (let i = 0; i <= 75; i++) {
                hero.skillPhase = i / 100;
                hero.update(i / 40, 0.025);
                sc.handwork.update(game.state.activeActivity, i / 40, 0.025);
                checkGrip(i, 0.18, 0.334);
              }
            hero.skillPhase = impacts[type][0];
            hero.update(0, 0.1);
            tool.updateWorldMatrix(true, true);
            tool.traverse((mesh) => {
              if (!mesh.isMesh) return;
              const vertices = mesh.geometry.attributes.position;
              for (let i = 0; i < vertices.count && !contact; i++) {
                v.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).sub(group.position);
                contact = v.y > 0.3 && v.y < 0.96 && Math.hypot(v.x, v.z) < 0.21;
              }
            });
          }
          check(contact, id + ' tool misses at impact');
          check(sc.hero.lookTarget.distanceTo(group.position) < 0.01, id + ' target');
        }
        check(
          widest - narrowest > (type === 'mining' ? 0.1 : 0.14),
          type + ' sliding grip ' + (widest - narrowest),
        );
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
