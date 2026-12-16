// Exercise the game mix with a real browser gesture and capture each bus before mute.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/src/main.js*', async (r) => {
      const res = await r.fetch();
      await r.fulfill({
        response: res,
        body: (await res.text()) + '\nObject.assign(window,{sound,ui,game,sceneCtrl});',
      });
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    assert.equal(await page.evaluate(() => !!sound.ctx), false);
    await page.mouse.click(5, 5);
    await page.waitForFunction(() => sound.ctx?.state === 'running');
    await page.evaluate(() => {
      ui.openSettingsModal();
      const slider = document.querySelector('[data-volume="music"]');
      slider.value = 37;
      slider.dispatchEvent(new Event('input'));
      const outputs = { ...sound.buses, master: sound.master };
      const meters = Object.entries(outputs).map(([name, node]) => {
        const meter = sound.ctx.createAnalyser();
        meter.fftSize = 8192;
        node.connect(meter);
        return [name, meter];
      });
      window.peaks = {};
      const samples = new Float32Array(8192);
      window.checkLevels = setInterval(() => {
        for (const [name, meter] of meters) {
          meter.getFloatTimeDomainData(samples);
          let peak = peaks[name] || 0;
          for (const v of samples) peak = Math.max(peak, Math.abs(v));
          peaks[name] = peak;
        }
      }, 70);
      game.emit('combat_hit', { attacker: 'player', damage: 12, combatType: 'magic' });
    });
    await page.waitForTimeout(1200);
    const peaks = await page.evaluate(() => {
      clearInterval(checkLevels);
      return peaks;
    });
    for (const key of ['music', 'ambience', 'effects', 'master'])
      assert.ok(peaks[key] > 0 && peaks[key] < 1, JSON.stringify(peaks));
    await page.evaluate(() => document.querySelector('#audio-toggle').click());
    await page.waitForTimeout(350);
    assert.ok(await page.evaluate(() => sound.master.gain.value < 0.001));
    await page.reload();
    assert.ok(await page.evaluate(() => sound.muted && sound.levels.music === 37 && !sound.ctx));
    await page.evaluate(() => document.querySelector('#btn-sound').click());
    await page.waitForFunction(() => sound.ctx?.state === 'running');
    const weather = await page.evaluate(async () => {
      const { ambience } = await import('./src/audio/Ambience.js');
      const ctx = sound.ctx,
        meter = ctx.createAnalyser(),
        quiet = ctx.createGain();
      quiet.gain.value = 0;
      meter.connect(quiet).connect(ctx.destination);
      const play = ambience(ctx, meter);
      const env = { storm: 1, rain: 1, thunder: 0, strikeAge: 0 };
      play(env, 'overview');
      // Count one layered roll per strike, never one per audio tick.
      const source = ctx.createBufferSource.bind(ctx);
      let starts = 0;
      try {
        ctx.createBufferSource = () => {
          starts++;
          return source();
        };
        env.thunder = 1;
        play(env, 'overview');
        const voices = starts;
        play(env, 'overview');
        if (voices < 2 || starts !== voices) throw Error('Thunder replay');
        env.weatherAction = 'fire';
        env.weatherPhase = 1;
        play(env, 'overview');
        if (starts === voices) throw Error('Dry bucket');
      } finally {
        delete ctx.createBufferSource;
      }
      const samples = new Float32Array(meter.fftSize);
      let peak = 0;
      for (let i = 0; i < 12; i++) {
        await new Promise((resolve) => setTimeout(resolve, 42));
        meter.getFloatTimeDomainData(samples);
        for (const s of samples) peak = Math.max(peak, Math.abs(s));
      }
      play({ snow: 1 }, 'overview');
      quiet.disconnect();
      return peak;
    });
    assert.ok(weather > 0.001 && weather < 1, 'storm peak ' + weather);
    const cues = await page.evaluate(async () => {
      const { effects } = await import('./src/audio/Effects.js');
      const { SKILLS_META } = await import('./src/data/gameData.js');
      const tests = Object.keys(SKILLS_META).map((mode) => ['skill', { mode }]);
      for (const combatType of ['melee', 'ranged', 'magic']) {
        for (const attacker of ['player', 'enemy']) {
          for (const event of ['swing', 'hit']) tests.push([event, { combatType, attacker, damage: 17 }]);
        }
      }
      for (const event of [
        'victory',
        'death',
        'level',
        'click',
        'open',
        'buy',
        'equip',
        'step',
        'error',
        'splash',
        'heal',
      ])
        tests.push([event, {}]);
      for (const [event, detail] of tests) {
        const ctx = new OfflineAudioContext(1, 24000, 24000);
        effects(ctx, ctx.destination)(event, detail);
        const data = (await ctx.startRendering()).getChannelData(0);
        if (!data.every(Number.isFinite) || !data.some((v) => Math.abs(v) > 0.001))
          throw Error(event + JSON.stringify(detail));
      }
      return tests.length;
    });
    const encounter = await page.evaluate(async () => {
      const { MONSTERS, SPELLS, ITEMS } = await import('./src/data/gameData.js');
      const monster = MONSTERS.find((m) => m.name === 'Chicken');
      const spell = SPELLS.at(-1);
      const weapon = Object.values(ITEMS).find((i) => i.slot === 'weapon' && i.combatType === 'magic');
      game.state.equipment.weapon = weapon.id;
      game.state.activeSpell = spell.id;
      game.state.combatStyle = 'magic';
      game.startCombat(monster.id);
      const calls = [];
      sound.cue = (event, data) => calls.push([event, data]);
      const c = game.state.combat;
      sound.update(sceneCtrl, 'combat');
      sound.nextIdle = 0;
      sound.update(sceneCtrl, 'combat');
      c.playerTimer = sceneCtrl.combatStats.attackSpeed - 0.12;
      c.enemyTimer = monster.attackSpeed - 0.13;
      sound.update(sceneCtrl, 'combat');
      sound.update(sceneCtrl, 'combat');
      const swings = calls.filter(([e]) => e === 'swing');
      if (
        swings.length !== 2 ||
        swings[0][1].spell !== spell ||
        swings[0][1].weapon !== weapon ||
        swings[1][1].monster.id !== monster.id
      )
        throw Error('Combat windups');
      c.enemyHp = 1;
      const random = Math.random;
      try {
        Math.random = () => 0.1;
        game.tickCombat(0.15, false);
      } finally {
        Math.random = random;
      }
      if (!calls.some(([e, d]) => e === 'hit' && d.lethal && d.spell === spell)) throw Error('Lethal hit');
      if (!calls.some(([e, d]) => e === 'monsterDeath' && d.monster.id === monster.id))
        throw Error('Death cue');
      if (!calls.some(([e]) => e === 'monsterIdle')) throw Error('Idle cue');
      return calls.map(([e]) => e);
    });
    console.log(encounter);
    assert.deepEqual(errors, []);
    console.log({ cues, peaks, weather, muteAndRestore: true });
  } finally {
    await browser.close();
  }
})();
