// Drive the real panel and scene on an isolated, unsaved account.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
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
    const result = await page.evaluate(async () => {
      const d = await import('./src/data/gameData.js');
      const { professions, milestones } = await import('./src/data/workLevels.js');
      const { townLots } = await import('./src/scene/TownPlan.js');
      const { plotAddress, siteRoute } = await import('./src/scene/Construction.js');
      const { hero: h, growth, workLife } = sc;
      const check = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const state = game.state;
      document.querySelector('#auth-overlay').classList.add('hidden');
      sc.renderer.render = () => {};
      game.save = () => {};
      sc.chat = null;
      const sky = sc.updateClimate;
      sc.updateClimate = (t, c) => sky(t, c, 360);
      const tick = (n = 1) => {
        while (n--) sc.update(0.05);
      };
      const old = {};
      for (const [i, level] of milestones.entries()) {
        for (const id of Object.keys(professions)) state.skills[id] = d.xpForLevel(level);
        sc.syncState(game);
        for (const [id, rack] of growth.yards) {
          const count = rack.casing.geometry.attributes.position.count;
          check(count > (old[id] || 0) && rack.rank === i + 1, id + ' upgrade ' + level);
          old[id] = count;
          for (let n = 0; n < 6; n++) growth.fill(id, true);
          check(
            rack.stock.geometry.drawRange.count === rack.stock.geometry.attributes.position.count,
            id + ' shelf',
          );
        }
      }
      const outfits = new Set();
      for (const type of Object.keys(professions)) {
        h.syncAppearance({}, { type }, { workTier: 6 });
        const hat = h.gearMeshes.find((m) => m.parent === h.headGroup);
        const coat = h.gearMeshes.find((m) => m.parent === h.torsoGroup);
        check(hat && coat, type + ' workwear');
        outfits.add(
          hat.geometry.attributes.position.count +
            ':' +
            coat.geometry.attributes.position.count +
            ':' +
            coat.geometry.attributes.color.array[0],
        );
      }
      check(outfits.size === Object.keys(professions).length, 'repeated outfit');
      const id = d.FLETCHING_RECIPES[0].id;
      state.bank.normal_logs = 30;
      game.startArtisan('fletching', id);
      tick(60);
      const rig = sc.world.residents.get('fletching');
      const animate = sc.world.animateVillagers;
      sc.world.animateVillagers = () => {};
      rig.root.visible = true;
      rig.daily.place = 'work';
      rig.root.position.set(0, 0, 1.45);
      game.getDoubleChance = () => 1;
      state.activeActivity.elapsed = state.activeActivity.duration = game.getActionDuration('fletching', id);
      game.tick(0.01);
      check(workLife.flare?.kind === 'perfect', 'double yield');
      tick(8);
      check(workLife.stars.visible && workLife.help, 'helper and sparkles');
      sc.world.animateVillagers = animate;
      game.stopActivity();
      tick(2);
      check(workLife.stow && !workLife.stars.visible, 'stow');
      tick(6);
      check(!workLife.stow, 'unequipped');
      // Build in purchase order, including different façades and a repeated house.
      state.gp = 3e9;
      state.township.buildings = {};
      state.township.order = [];
      sc.syncState(game);
      const plans = [
        'house',
        'manor',
        'carpenters_workshop',
        'large_cottage',
        'wooden_hut',
        'estate',
        'cottage',
        'basic_shelter',
        'mill',
        'woodcutters_camp',
        'house',
      ];
      const { site, world } = sc;
      const { Matrix4, Vector3 } = await import('three');
      const matrix = new Matrix4(),
        actual = new Vector3();
      let bridge = false,
        scaffold = false;
      for (const [index, building] of plans.entries()) {
        const { stand, focus } = plotAddress(index);
        const msg = (part) => part + ' at lot ' + index;
        game.buildTownBuilding(building);
        const cue = sc.cue;
        check(cue?.lot === index && site.root.visible && site.root.position.equals(focus), msg('site'));
        check(h.targetPos.equals(stand) && h.lookTarget.equals(focus), msg('destination'));
        let footing = false,
          framing = false,
          roof = false,
          reveal = false;
        for (let i = 0; i < 250 && sc.cue; i++) {
          tick();
          const p = h.root.position;
          const phase = cue.elapsed / cue.duration;
          if (p.z > 31 && p.z < 40) {
            bridge = true;
            check(index === 10 && Math.abs(p.x + 10) < 1, msg('bridge departure'));
          }
          if (h.isMoving)
            check(!phase && !site.frame.visible && !site.base.visible, msg('premature construction'));
          if (phase > 0 && phase < cue.impact) {
            check(!h.isMoving && p.distanceTo(stand) < 0.02, msg('arrival'));
            check(p.distanceTo(focus) < 2.06 && p.distanceTo(focus) > 1.4, msg('work distance'));
            check(site.root.visible && !sc.handwork.root.visible && sc.following, msg('site view'));
            check(site.crew.length === 2 && site.crew.every((c) => c.root.visible), msg('carpenters'));
            footing ||= site.base.visible && !site.frame.visible;
            framing ||= site.frame.visible && !site.truss.visible;
            roof ||= site.truss.visible && site.frame.visible;
          }
          if (phase < cue.impact)
            check(!cue.applied && world.occupied.length === index, msg('premature lot'));
          else {
            check(sc.following && sc.town.selected === index, msg('keep following on reveal'));
            check(cue.applied && !site.root.visible && world.occupied.length === index + 1, msg('reveal'));
            const mesh = world.townBuildingGroup.children.find((m) => m.userData.building === building);
            const n = mesh?.userData.lotIndices.indexOf(index);
            check(n >= 0 && world.townBuildingGroup.userData.ids[index] === building, msg('finished model'));
            mesh.getMatrixAt(n, matrix);
            mesh.localToWorld(actual.setFromMatrixPosition(matrix));
            check(actual.distanceTo(focus) < 0.001, msg('building shifted'));
            reveal = true;
          }
        }
        check(!sc.cue && footing && framing && roof && reveal, msg('build sequence'));
        scaffold = true;
      }
      check(bridge && world.occupied.length === 11, 'site lifecycle');
      for (let i = 11; i < townLots.length; i++) {
        const start = plotAddress(i - 1).stand,
          end = plotAddress(i).stand;
        let last = start;
        for (const v of [...siteRoute(sc.world, start, end), end]) {
          check(Math.abs(v.x - last.x) < 0.001 || Math.abs(v.z - last.z) < 0.001, 'cut through lot ' + i);
          last = v;
        }
      }
      return { upgraded: growth.yards.size, outfits: outfits.size, bridge, scaffold, plots: plans.length };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'workwear, materials, helpers and construction passed');
  } finally {
    await browser.close();
  }
})();
