// Run against the local game server with playwright-core and Chrome.
const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage();
    await p.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    console.log(
      await p.evaluate(async () => {
        const { ITEMS } = await import('./src/data/gameData.js');
        const { CharacterBuilder } = await import('./src/scene/CharacterBuilder.js');
        const { SkillEffects } = await import('./src/scene/SkillEffects.js');
        const T = await import('three');
        const scene = new T.Scene(),
          h = new CharacterBuilder(scene),
          fx = new SkillEffects(scene);
        function pose() {
          h.update(1, 0);
          const values = [...h.step.position, ...h.joints.flatMap((j) => j.quaternion.toArray())];
          if (!values.every(Number.isFinite)) throw Error(h.mode);
          return values;
        }
        const attacks = new Set(),
          skills = new Set();
        h.mode = 'combat';
        for (const weapon of [null, ...Object.values(ITEMS).filter((i) => i.slot === 'weapon')]) {
          for (const style of ['attack', 'strength', 'defence', 'ranged', 'magic']) {
            h.syncAppearance({ weapon: weapon?.id }, { type: h.mode }, {}, style);
            h.windup = h.swingImpulse = 0;
            const base = pose();
            h.windup = 0.6;
            const wind = pose();
            h.triggerSwing();
            const hit = pose();
            const key = hit.map((x, i) => Math.round((x - base[i]) * 1000)).join();
            if (attacks.has(key) || !hit.some((x, i) => Math.abs(x - wind[i]) > 0.1))
              throw Error(weapon?.id + ' ' + style);
            attacks.add(key);
          }
        }
        for (const mode of 'woodcutting mining fishing firemaking cooking smithing crafting thieving herblore fletching agility runecrafting summoning astrology farming township prayer'.split(
          ' ',
        )) {
          h.mode = mode;
          h.syncAppearance({}, { type: mode }, {});
          let particles = 0;
          const samples = [];
          for (let i = 0; i <= 60; i++) {
            h.skillPhase = (i % 60) / 60;
            samples.push(pose());
            fx.update(h, i / 60, 1 / 60, h.skillPhase, mode);
            particles = Math.max(particles, fx.mesh.count);
          }
          const key = samples
            .flat()
            .map((x) => Math.round(x * 1000))
            .join();
          if (!particles || skills.has(key) || samples[0].join() !== samples[60].join()) throw Error(mode);
          skills.add(key);
        }
        return { attacks: attacks.size, skills: skills.size };
      }),
    );
  } finally {
    await browser.close();
  }
})();
