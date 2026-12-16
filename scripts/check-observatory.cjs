// node scripts/check-observatory.cjs [game URL] with Chrome and playwright-core.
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
      const { ASTROLOGY_CONSTELLATIONS, xpForLevel } = await import('./src/data/gameData.js');
      const { observatory } = sc.world;
      const find = (name) => sc.scene.getObjectByName(name);
      const sky = find('Celestial map');
      const scope = find('Brass telescope');
      const quill = find('Star chart quill');
      const comet = find('Golden shooting star');
      const sketch = find('Enchanted sketch');
      const spark = find('Ink spark');
      const white = find('Stored stardust');
      const gilt = find('Stored golden stardust');
      const deck = find('Observatory terrace');
      const lines = sky.children.find((x) => x.isLineSegments);
      const check = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      document.getElementById('auth-overlay').classList.add('hidden');
      sc.renderer.render = () => {};
      game.save = () => {};
      const step = (n = 1) => {
        while (n--) sc.update(0.06);
      };
      step();
      check(!scope.visible && !sky.visible, 'roof should start closed');
      const tiers = new Set();
      for (const level of [1, 25, 50, 75, 99, 120]) {
        observatory.setLevel(level);
        tiers.add(deck.children.filter((c) => c.visible).length);
      }
      check(tiers.size === 6, 'workstation upgrades');
      game.state.skills.astrology = xpForLevel(120);
      ui.setView('astrology');
      const drawings = new Set();
      let stairs = 0;
      for (const chart of ASTROLOGY_CONSTELLATIONS) {
        game.startAstrology(chart.id);
        const act = game.state.activeActivity;
        check(act.constId === chart.id, chart.id + ' locked');
        for (let i = 0; i < 220 && !sc.readyFor(act); i++) {
          step();
          const pos = sc.hero.root.position;
          if (pos.z >= -23.1 && pos.z < -20.35 && Math.abs(pos.x) < 0.7) {
            check(pos.y >= 1.1, 'stairs');
            stairs++;
          }
        }
        check(sc.readyFor(act) && sc.hero.root.position.y > 3.9, 'rooftop');
        act.elapsed = 0.18 * act.duration;
        step(32);
        const early = lines.geometry.drawRange.count;
        const angle = scope.rotation.x;
        check(
          sky.visible && scope.visible && !quill.visible && !sketch.visible && !spark.visible,
          chart.id + ' observation',
        );
        act.elapsed = 0.75 * act.duration;
        step(3);
        check(quill.visible && angle !== scope.rotation.x, chart.id + ' sketching');
        const count = lines.geometry.drawRange.count;
        check(count > early, chart.id + ' reveal');
        const coords = lines.geometry.getAttribute('position').array.slice(0, 3 * count);
        check(coords.every(Number.isFinite), chart.id + ' geometry');
        drawings.add(coords.join(','));
        check(sketch.visible && spark.visible && spark.position.equals(quill.position), chart.id + ' nib');
        const written = sketch.geometry.drawRange.count;
        check(written > 0 && written < count, chart.id + ' independent ink trace');
        check(observatory.rise > 0.98, chart.id + ' rise');
        act.elapsed = 0.96 * act.duration;
        step(5);
        check(
          coords.some((v, i) => Math.abs(lines.geometry.attributes.position.array[i] - v) > 0.0001),
          chart.id + ' motion',
        );
        check(
          sketch.geometry.drawRange.count === count && !spark.visible && observatory.rise < 0.5,
          chart.id + ' ink finish',
        );
      }
      check(
        stairs > 2 && drawings.size === ASTROLOGY_CONSTELLATIONS.length,
        'unique charts and stair access',
      );
      check(!white.visible && !gilt.visible, 'empty jar');
      game.state.stardust = 2;
      observatory.reward({ dust: 2 });
      step();
      check(!comet.visible && white.visible && !gilt.visible, 'false golden reward');
      const before = white.scale.y;
      game.state.stardust = 500;
      game.state.goldenStardust = 2;
      observatory.reward({ goldenDust: 1 });
      step();
      check(
        comet.visible && gilt.visible && white.scale.y > before && white.scale.y + gilt.scale.y < 0.43,
        'golden stardust',
      );
      game.state.goldenStardust = 0;
      game.state.stardust = 0;
      step();
      check(!white.visible && !gilt.visible, 'spent dust');
      game.startMining('copper');
      step(80);
      check(!comet.visible && !scope.visible && !sky.visible && !quill.visible, 'close after exit');
      return { charts: drawings.size, tiers: tiers.size, stairs };
    });
    if (errors.length) throw Error(errors.join(', '));
    console.log(result, 'rooftop study passed');
  } finally {
    await browser.close();
  }
})();
