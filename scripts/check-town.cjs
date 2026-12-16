// Exercise the real shop, scene and mobile camera on an isolated, unsaved account.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 0.75 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text());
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
    const result = await page.evaluate(async () => {
      const { TOWNSHIP_BUILDINGS: catalog, xpForLevel } = await import('./src/data/gameData.js');
      const { townLots } = await import('./src/scene/TownPlan.js');
      const { world, town, camera, controls, hero } = sc;
      const click = (selector) => document.querySelector(selector).click();
      const check = (value, msg) => {
        if (!value) throw Error(msg);
      };
      document.getElementById('auth-overlay').classList.add('hidden');
      const sky = sc.updateClimate;
      sc.updateClimate = (t, c) => sky(t, c, 377);
      const show = () => {
        if (sc.camFlight) {
          camera.position.copy(sc.camFlight.pos);
          controls.target.copy(sc.camFlight.target);
          sc.camFlight = null;
        }
        sc.update(0.05);
      };
      const lots = world.townBuildingGroup;
      const old = game.state.township;
      old.buildings = { basic_shelter: 9, house: 1 };
      delete old.order;
      game.state.gp = 1e8;
      game.state.skills.township = xpForLevel(120);
      sc.syncState(game);
      ui.setView('township', true);
      sc.updateViewOffset();
      show();
      check(world.occupied.length === 10 && !world.districts.length, 'legacy plots');
      check(document.querySelectorAll('[data-action=town-build]').length === catalog.length, 'shop catalog');
      click('[data-action=town-build][data-id=basic_shelter]');
      check(world.occupied.length===10 && sc.cue?.type==='township','premature construction');
      const render=sc.renderer.render;
      sc.renderer.render=()=>{};
      for(let i=0;i<75&&sc.cue;i++)sc.update(.1);
      sc.renderer.render=render;
      show();
      check(
        world.occupied.length === 11 && world.districts.length === 1 && town.selected === 10,
        'first extension',
      );
      check(sc.scene.getObjectByName('High Street footbridge')?.parent.visible, 'bridge');
      const save = JSON.parse(JSON.stringify(game.state));
      const copy = new game.constructor();
      copy.applyLoadedData(save);
      check(
        copy.state.township.order[9] === 'house' && copy.state.township.order[10] === 'basic_shelter',
        'order after reload',
      );
      click('[data-action=town-locate][data-id=basic_shelter]');
      check(town.selected === 0, 'cycle first');
      click('[data-action=town-locate][data-id=basic_shelter]');
      check(town.selected === 1, 'cycle second');
      const list = document.getElementById('town-district');
      list.value = '0';
      list.dispatchEvent(new Event('change', { bubbles: true }));
      show();
      const coats = sc.scene.getObjectByName('Town coats');
      const before = coats.instanceMatrix.array.slice();
      for (let i = 0; i < 12; i++)
        world.animateCrowd(
          i * 0.1,
          0.1,
          sc.environment,
          camera,
          world.districts,
          world.occupied,
          hero.root.position,
        );
      check(
        coats.count > 2 && before.some((v, i) => Math.abs(v - coats.instanceMatrix.array[i]) > 0.1),
        'pedestrians',
      );
      const moving = coats.count;
      sc.roaming = false;
      hero.root.position.set(-10, 0.05, 28);
      camera.position.set(-10, 9, 38);
      controls.target.set(-10, 1, 28);
      controls.update();
      sc.keys.add('KeyS');
      for (let i = 0; i < 40; i++) {
        sc.walk(0.08);
        hero.update(i * 0.08, 0.08);
      }
      sc.keys.clear();
      check(hero.root.position.z > 46, 'walk across bridge ' + hero.root.position.z);
      sc.roaming = false;
      hero.targetPos.set(0, 0, 8.5);
      hero.root.position.set(-18, 0.05, 53);
      for (let i = 0; i < 45; i++) {
        sc.walk(0.08);
        hero.update(i * 0.08, 0.08);
        const { x, z } = hero.root.position;
        if (z > 31 && z < 40) check(Math.abs(x + 10) < 1.5, 'crossed water away from bridge');
      }
      check(hero.root.position.z < 19.6, 'return to island');
      const full = Object.fromEntries(catalog.map((b) => [b.id, b.maxBuilt]));
      const max = Object.values(full).reduce((a, b) => a + b, 0);
      old.buildings = full;
      sc.syncState(game);
      ui.setView('township', true);
      window.checkMap = () => {
        sc.updateViewOffset();
        town.overview();
        show();
        const total = lots.children.reduce((n, m) => n + m.count, 0);
        check(total === max, 'map draw ' + total + ' of ' + max);
        const { left, right, bottom } = sc.chatBounds;
        for (let i = 0; i < max; i++) {
          const [x, z, k] = townLots[i];
          const v = controls.target.clone().set(x, k, z).project(camera);
          const px = (sc.canvas.clientWidth * (1 + v.x)) / 2,
            py = (sc.canvas.clientHeight * (1 - v.y)) / 2;
          check(
            px >= left && px <= right && py > 58 && py < (bottom || sc.canvas.clientHeight) - 20,
            'outside plot ' + i + ' at ' + px + ',' + py,
          );
        }
      };
      checkMap();
      const districts = world.districts.length;
      town.locate(max - 1);
      show();
      const [x, z] = townLots[max - 1],
        v = controls.target.clone().set(x, 1, z).project(camera);
      const hit = sc.pickInteractable({
        clientX: (sc.canvas.clientWidth * (1 + v.x)) / 2,
        clientY: (sc.canvas.clientHeight * (1 - v.y)) / 2,
      });
      check(hit?.lotIndex === max - 1, 'last plot hit ' + hit?.lotIndex);
      check(lots.children.reduce((n, m) => n + m.count, 0) < max / 2, 'close view culling');
      return { max, districts, moving };
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => checkMap());
    if (errors.length) throw Error(errors.join(','));
    console.log(result, 'desktop and mobile town maps passed');
  } finally {
    await browser.close();
  }
})();
