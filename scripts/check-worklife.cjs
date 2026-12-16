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
      const { onStreet } = await import('./src/scene/IslandStreets.js');
      const { ZONE_SPOTS } = await import('./src/scene/WorldBuilder.js');
      const old = {},
        previous = {};
      for (const [i, level] of milestones.entries()) {
        for (const id of Object.keys(professions)) state.skills[id] = d.xpForLevel(level);
        sc.syncState(game);
        for (const [id, rack] of growth.yards) {
          const count = rack.casing.geometry.attributes.position.count;
          check(count > (old[id] || 0) && rack.rank === i + 1, id + ' upgrade ' + level);
          check(Boolean(rack.pennant) === level >= 99, id + ' pennant ' + level);
          old[id] = count;
          const mesh = rack.upgrade;
          if (!i) check(!mesh, id + ' base station');
          else {
            check(mesh.parent === sc.scene && Number.isFinite(mesh.position.length()), id + ' anchor');
            check(!previous[id]?.parent, id + ' retained previous upgrade');
            check(
              mesh.geometry.attributes.position.count >
                (previous[id]?.geometry.attributes.position.count || 0),
              id + ' workshop ' + level,
            );
            previous[id] = mesh;
          }
          for (let n = 0; n < 6; n++) growth.fill(id, true);
          check(
            rack.stock.geometry.drawRange.count === rack.stock.geometry.attributes.position.count,
            id + ' shelf',
          );
        }
      }
      for (const [id, rig] of workLife.apprentices) {
        const pos = rig.root.position;
        check(!onStreet(pos.x, pos.z, 0.55), id + ' apprentice on road');
        const forest = id === 'woodcutting';
        const nodes = forest ? sc.world.treeMeshes : sc.world.oreMeshes;
        for (const node of nodes.values()) {
          const source = node.basePos ?? node.group.position;
          const spot = ZONE_SPOTS[id];
          const stand = source
            .clone()
            .lerp(spot, Math.min(1, (forest ? 1.27 : 1.81) / spot.distanceTo(source)));
          check(
            pos.distanceTo(source) > 1.25 && pos.distanceTo(stand) > 1.2,
            id + ' apprentice blocked stand',
          );
        }
      }
      const restored = new game.constructor();
      restored.save = () => {};
      restored.applyLoadedData(JSON.parse(game.exportSave()));
      growth.sync(restored);
      for (const [id, rack] of growth.yards)
        check(
          restored.state.stationStock[id] === 5 && rack.stock.geometry.drawRange.count === rack.perSlot * 6,
          id + ' save',
        );
      restored.applyLoadedData({});
      growth.sync(restored);
      for (const [id, rack] of growth.yards)
        check(
          !rack.upgrade && !previous[id].parent && rack.stock.geometry.drawRange.count === rack.perSlot,
          id + ' fresh account',
        );
      growth.sync(game);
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
      check(workLife.stars.visible && workLife.help && !workLife.help.assist, 'admiration and sparkles');
      check(
        workLife.reward.visible && workLife.reward.children[0]?.name === sc.handwork.product.name,
        'perfect bonus model',
      );
      state.mastery['fletching:' + id] = d.xpForLevel(99);
      workLife.completed.fletching = 5;
      workLife.complete({ skill: 'fletching', targetId: id });
      tick(3);
      check(workLife.flare?.rank === 99 && workLife.stars.visible, 'mastery halo');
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
      // Exercise the belt, both NPC responses, and wind-down variations at
      // every profession without waiting for each resident's work shift.
      const tools = new Set();
      const motions = new Set();
      const origin = h.root.position.clone();
      sc.following = false;
      const worldPoint = new Vector3();
      for (const [id, rig] of world.residents) rig.root.visible = id === 'fletching';
      rig.daily.place = 'work';
      rig.root.position.copy(rig.root.parent.worldToLocal(origin.clone().add(new Vector3(1.5, 0, 0))));
      for (const type of Object.keys(professions)) {
        const act = { type, recipeId: type === 'cooking' ? 'grilled_fish' : 'leather' };
        workLife.change(act);
        h.syncAppearance({}, act, { workTier: 6 });
        world.trades.sync(act);
        h.setTarget(origin, origin.clone().add(new Vector3(0, 0, 1)), type);
        h.isMoving = true;
        h.root.position.copy(origin).z += 7;
        workLife.update(h, 0.4, 1);
        workLife.update(h, 0.05, 1.05);
        check(workLife.carry?.visible && workLife.carry.position.equals(workLife.belt), type + ' belt');
        tools.add(workLife.carry.name);
        h.root.position.copy(origin).z += 0.2;
        workLife.update(h, 0.05, 1.1);
        const wrist = h.rightWrist.localToWorld(worldPoint.set(0, 0, 0.079));
        check(
          workLife.carry.getWorldPosition(new Vector3()).distanceTo(wrist) < 0.001,
          type + ' grip on approach',
        );
        h.root.position.copy(origin);
        h.isMoving = false;
        h.skillPhase = 0.13;
        h.update(1.1, 0.05);
        workLife.completed[type] = 5;
        workLife.nextHelp[type] = 0;
        workLife.complete({ skill: type });
        const right = h.rightWrist.getWorldPosition(new Vector3());
        const left = h.leftWrist.getWorldPosition(new Vector3());
        rig.left.rotation.set(0, 0, 0);
        workLife.update(h, 0.32, 1.42);
        check(workLife.help?.assist && rig.left.rotation.x < -0.3, type + ' assistance');
        check(!workLife.carry.visible && workLife.sweat.visible, type + ' wind-down');
        motions.add(h.headGroup.rotation.toArray().join(','));
        if (type === 'mining') {
          check(
            right.distanceTo(h.rightWrist.getWorldPosition(worldPoint)) < 0.0001 &&
              left.distanceTo(h.leftWrist.getWorldPosition(worldPoint)) < 0.0001,
            'pick grip',
          );
          const gem = Object.values(d.ITEMS).find((x) => x.name.includes('Topaz'));
          workLife.complete({ skill: type, rare: gem.id });
          workLife.update(h, 0.12, 1.54);
          check(
            workLife.reward.visible && workLife.flare?.kind === 'rare' && workLife.reward.children.length,
            'rare model',
          );
        }
        workLife.change(null);
        check(workLife.stow && !workLife.help && !workLife.reward.visible, type + ' return');
        h.mode = 'idle';
        workLife.update(h, 0.4, 2);
        check(!workLife.stow, type + ' belt return finished');
      }
      check(tools.size === 17 && motions.size === 17, 'tool and response coverage');
      return {
        upgraded: growth.yards.size,
        outfits: outfits.size,
        bridge,
        scaffold,
        plots: plans.length,
        tools: tools.size,
        motions: motions.size,
      };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'workwear, materials, helpers and construction passed');
  } finally {
    await browser.close();
  }
})();
