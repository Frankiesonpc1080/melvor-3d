// Run against the local game server with playwright-core and Chrome.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage();
    await p.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const errors = [];
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    console.log(
      await p.evaluate(async () => {
        const { SceneController } = await import('./src/scene/SceneController.js');
        const { sampleClimate, environment } = await import('./src/scene/Climate.js');
        const sc = new SceneController(document.querySelector('canvas'));
        const conditions = new Set(),
          sample = environment();
        let last;
        for (let s = 0; s < 2200; s++) {
          const e = sampleClimate(sample, s);
          conditions.add(e.condition);
          for (const k of ['daylight', 'night', 'dusk', 'cloud', 'rain', 'snow', 'mist', 'wind', 'storm']) {
            if (!(e[k] >= 0 && e[k] <= 1) || (last && Math.abs(e[k] - last[k]) > 0.05))
              throw Error(k + ' transition at ' + s);
          }
          last = { ...e };
        }
        if (conditions.size !== 7 || !conditions.has('Storm')) throw Error('Missing weather');
        const panes = sc.scene.getObjectByName('Lit windows and lamps');
        const key = sc.scene.children.find((m) => m.isDirectionalLight && m.castShadow);
        let baseline;
        for (const s of [0, 180, 194, 300, 360, 490, 540, 720]) {
          sc.world.syncTownshipBuildings({ buildings: { houses: s === 720 ? 10 : 2 } });
          const e = sc.updateClimate(s, sc.camera, s);
          sc.world.update(s, 0.016, e);
          if (s === 0) baseline = panes.count;
          if (s === 720 && panes.count !== baseline + 64) throw Error('Town upgrade');
          if (panes.visible !== e.night > 0.04) throw Error('Window state');
          if (sc.scene.getObjectByName('Rain').visible !== e.rain > 0.012) throw Error('Rain');
          if (sc.scene.getObjectByName('Light flurries').visible !== e.snow > 0.01) throw Error('Snow');
          if (!key || !Number.isFinite(key.intensity)) throw Error('Shadow light');
          sc.renderer.render(sc.scene, sc.camera);
        }
        return { conditions: [...conditions], townWindowsAdded: panes.count - baseline };
      }),
    );
    if (errors.length) throw Error(errors.join(' '));
  } finally {
    await browser.close();
  }
})();
