// Hold noise and pitch jitter constant to measure the authored differences.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage();
    await p.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    console.log(
      await p.evaluate(async () => {
        const { ITEMS, MONSTERS, SPELLS } = await import('./src/data/gameData.js');
        const { monsterVoices } = await import('./src/audio/MonsterVoices.js');
        const { spellSounds } = await import('./src/audio/SpellSounds.js');
        const { weaponSounds } = await import('./src/audio/WeaponSounds.js');
        const stats = {},
          hashes = new Map();
        const random = Math.random;
        try {
          for (const [label, make, events, records] of [
            ['monster', monsterVoices, ['idle', 'attack', 'hurt', 'death'], MONSTERS],
            [
              'weapon',
              weaponSounds,
              ['swing', 'hit'],
              [null, ...Object.values(ITEMS).filter((i) => i.slot === 'weapon')],
            ],
            ['spell', spellSounds, ['cast', 'hit'], SPELLS],
          ]) {
            for (const event of events) {
              const group = label + ' ' + event;
              stats[group] = 0;
              for (const record of records) {
                let seed = 27;
                Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
                const ctx = new OfflineAudioContext(1, 24000, 16000);
                make(ctx, ctx.destination)(event, record);
                const samples = (await ctx.startRendering()).getChannelData(0);
                let hash = 2166136261,
                  peak = 0;
                for (const v of samples) {
                  hash = Math.imul(hash ^ Math.round(v * 32767), 16777619);
                  peak = Math.max(peak, Math.abs(v));
                }
                const name = group + ' ' + (record?.id || 'fists');
                if (!(peak > 0.001 && peak < 1)) throw Error(name + ' peak ' + peak);
                if (hashes.has(hash)) throw Error(name + ' duplicates ' + hashes.get(hash));
                hashes.set(hash, name);
                stats[group]++;
              }
            }
          }
        } finally {
          Math.random = random;
        }
        return stats;
      }),
    );
  } finally {
    await browser.close();
  }
})();
