const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1250, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/src/main.js*', async (r) => {
      const res = await r.fetch();
      await r.fulfill({
        response: res,
        body:
          (await res.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nwindow.sc=sceneCtrl;window.g=game;window.pause=true;',
      });
    });
    if (process.env.SHOTS) await page.addInitScript(() => (window.capture = true));
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await page.evaluate(async () => {
      const data = await import('./src/data/gameData.js');
      const assert = (a, msg) => {
        if (!a) throw Error(msg);
      };
      const h = sc.hero;
      document.querySelector('#auth-overlay').classList.add('hidden');
      const click = (s) => document.querySelector(s).click();
      click('[data-nav=quests]');
      assert(document.body.textContent.includes('No active quests'), 'empty');
      click('[data-village=close]');
      g.acceptQuest('fishing');
      click('[data-nav=quests]');
      assert(document.querySelectorAll('.vj-person').length === 1, 'quest list');
      click('[data-village=close]');
      const render = sc.renderer.render.bind(sc.renderer);
      sc.renderer.render = () => {};
      window.shots = {};
      const snap = (key) => {
        if (!window.capture) return;
        render(sc.scene, sc.camera);
        const c = document.createElement('canvas');
        c.width = 625;
        c.height = 400;
        c.getContext('2d').drawImage(sc.canvas, 0, 0, 625, 400);
        shots[key] = c.toDataURL();
      };
      function tick(n = 1) {
        while (n--) sc.update(0.1);
      }
      sc.updateClimate = (
        (update) => (t, c) =>
          update(t, c, 360)
      )(sc.updateClimate);
      click('#btn-camera-reset');
      tick(20);
      const initial = h.root.position.clone();
      document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      tick(7);
      assert(h.strideWeight > 0.8 && h.isMoving, 'stride engaged');
      tick(3);
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));
      tick(20);
      assert(h.strideWeight === 0 && !h.isMoving, 'stride settled');
      assert(
        h.root.position.distanceTo(initial) > 3 && sc.controls.target.distanceTo(h.root.position) < 1.4,
        'walk/follow',
      );
      sc.showPeerChat(
        'self',
        'A long message over the hero should stay readable, even when the panel opens.',
        true,
      );
      tick(3);
      assert(
        sc.messages.get(h).sprite.visible,
        'chat ' +
          JSON.stringify([
            sc.chatBounds,
            sc.messages.get(h).anchor,
            sc.camera.position,
            h.root.position,
            sc.controls.target,
          ]),
      );
      snap('chat');
      const tables = {
        woodcutting: 'TREES',
        mining: 'MINING_ORES',
        fishing: 'FISH_LIST',
        firemaking: 'FIREMAKING_LOGS',
        cooking: 'COOKING_RECIPES',
        smithing: 'SMITHING_RECIPES',
        crafting: 'CRAFTING_RECIPES',
        fletching: 'FLETCHING_RECIPES',
        runecrafting: 'RUNECRAFTING_RECIPES',
        herblore: 'HERBLORE_POTIONS',
        summoning: 'SUMMONING_FAMILIARS',
        agility: '',
        thieving: '',
        astrology: '',
      };
      for (const [type, table] of Object.entries(tables)) {
        const rec = data[table]?.[0];
        const a = (g.state.activeActivity = {
          type,
          duration: 2,
          elapsed: type === 'firemaking' ? 1 : 1.78,
          recipeId: rec?.id,
          fishId: rec?.id,
          oreId: rec?.id,
          logId: rec?.id,
        });
        if (type === 'woodcutting') a.trees = [{ id: rec.id, duration: 2, elapsed: 1.78 }];
        if (type === 'thieving') a.npcId = data.THIEVING_NPCS[0].id;
        sc.syncState(g);
        for (let count = 0; count < 90 && !sc.readyFor(a); count++) tick();
        assert(sc.readyFor(a), type + ' arrival');
        tick(5);
        if (type === 'fletching') {
          for (const p of [0.25, 0.58]) {
            a.elapsed = a.duration * p;
            tick();
            const tip = h.root.worldToLocal(
              h.handItemGroup.localToWorld(h.root.position.clone().set(0, 0, 0.65)),
            );
            const part = sc.handwork.product.position;
            assert(
              Math.abs(tip.x - part.x) < 0.3 && Math.hypot(tip.y - part.y, tip.z - part.z) < 0.15,
              'knife contact ' + p + JSON.stringify([tip, part]),
            );
          }
          a.elapsed = 1.78;
          tick();
        }
        if (type === 'thieving') {
          const { purse } = sc.world.rituals.market.actor;
          assert(purse.visible && !sc.handwork.product.visible, 'theft pending');
          a.elapsed = 0;
          sc.onActionComplete({ skill: type, targetId: a.npcId, qty: 1, xp: 1 });
          tick(2);
          assert(
            !purse.visible && sc.handwork.root.visible && sc.handwork.product.visible,
            'successful swipe',
          );
          continue;
        }
        assert(
          type === 'astrology'
            ? sc.scene.getObjectByName('Celestial map').visible
            : sc.handwork.root.visible && sc.handwork.product.visible,
          type,
        );
        if (rec) assert(sc.handwork.product.name.includes(data.ITEMS[rec.itemId].name), type + ' product');
        if (['crafting', 'fishing', 'fletching'].includes(type)) snap(type);
        sc.handwork.complete({ skill: type, targetId: rec?.id });
        tick(2);
      }
      g.state.activeActivity = null;
      sc.syncState(g);
      for (const type of ['farming', 'township', 'prayer']) {
        sc.preview({ type }, g);
        tick();
        for (let count = 1; count < 90 && h.isMoving; count++) tick();
        assert(!h.isMoving, type + ' arrival');
        tick(20);
        assert(!sc.cue, type);
      }
      click('#btn-camera-reset');
      assert(!sc.following, 'overview');
      tick(20);
      const pets = sc.world.interactables.filter((r) => r.name.startsWith('Meadow '));
      assert(pets.length === 6, 'pets ' + pets.length);
      for (const root of pets) {
        let meta;
        root.traverse((m) => {
          if (m.isMesh) meta = m.userData.interact;
        });
        g.state.animalBoostUntil = 0;
        sc.scene.updateMatrixWorld(true);
        sc.camera.updateMatrixWorld();
        const screen = meta.pet.head
          .localToWorld(root.position.clone().set(0, meta.pet.neck, 0.22))
          .project(sc.camera);
        const rect = sc.canvas.getBoundingClientRect();
        const clientX = rect.left + (rect.width * (screen.x + 1)) / 2,
          clientY = rect.top + (rect.height * (1 - screen.y)) / 2;
        sc.onWorldInteract(sc.pickInteractable({ clientX, clientY }));
        assert(
          sc.cue?.pet === meta.pet,
          root.name + ' click ' + sc.pickInteractable({ clientX, clientY })?.label + JSON.stringify(screen),
        );

        for (let count = 0; count < 85 && sc.cue.elapsed < 1.8; count++) tick();
        assert(g.state.animalBoostUntil > Date.now() + 1790000, root.name + ' bonus');
        snap(meta.pet.kind);
        tick(40);
        assert(!sc.cue && !meta.pet.waiting, 'release');
      }
      const saved = JSON.parse(JSON.stringify(g.state));
      const copy = new g.constructor();
      copy.applyLoadedData(saved);
      assert(copy.state.animalBoostUntil === saved.animalBoostUntil, 'saved boost');
      const boosted = copy.addXp('mining', 100, true);
      g.state.animalBoostUntil = Date.now() - 1;
      const base = g.addXp('mining', 100, true);
      assert(boosted === Math.round(base * 1.1), 'bonus');
      return { skills: Object.keys(tables).length + 3, pets: pets.length, base, boosted };
    });
    if (process.env.SHOTS) {
      const imgs = await page.evaluate(() => window.shots);
      for (const [k, v] of Object.entries(imgs))
        require('fs').writeFileSync(
          require('path').join(process.env.TEMP, k + '.png'),
          Buffer.from(v.split(',')[1], 'base64'),
        );
    }
    if (errors.length) throw Error(errors.join(','));
    console.log(result);
  } finally {
    await browser.close();
  }
})();
