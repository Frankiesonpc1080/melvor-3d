const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1420, height: 820 } });
    await p.route('**/src/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    console.log(
      await p.evaluate(async () => {
        const { villagers, exchanges } = await import('./src/data/VillageDialogue.js');
        const { villageVoices } = await import('./src/audio/VillageVoices.js');
        const { SceneController } = await import('./src/scene/SceneController.js');
        const { VillageChat } = await import('./src/scene/VillageChat.js');

        const sc = new SceneController(document.querySelector('canvas'));
        const lines = [];
        const chat = new VillageChat(sc, { speak: (...a) => lines.push(a), stopSpeech() {} });
        document.getElementById('auth-overlay').classList.add('hidden');
        sc.environment = { rain: 0, night: 0 };
        const people = new Set(),
          voices = new Set(),
          pairs = new Set();
        const step = (time) => {
          sc.world.animateVillagers(time);
          chat.update(0.1);
        };
        for (let i = 0; i < 1800; i++) {
          step(i * 0.1);
          for (const [a, b] of exchanges) {
            const x = chat.cast.get(a),
              y = chat.cast.get(b);
            if (x.visible && y.visible && x.pos.distanceTo(y.pos) < 13) pairs.add(a + b);
          }
        }
        if (!exchanges.some(([a, b, c, d]) => lines.some((l, i) => l[1] === c && lines[i + 1]?.[1] === d)))
          throw Error('No reply');
        for (const [a, b] of exchanges) {
          people.add(a);
          people.add(b);
        }
        for (const [a, b] of exchanges) {
          const x = chat.cast.get(a),
            y = chat.cast.get(b);
          for (let i = 0; i < 600 && !pairs.has(a + b); i++) {
            const mid = x.pos.clone().lerp(y.pos, 0.5);
            sc.camera.position.copy(mid);
            sc.camera.position.y += 17;
            sc.camera.position.z += 23;
            sc.camera.lookAt(mid);
            step(i * 0.1);
            if (x.visible && y.visible && x.pos.distanceTo(y.pos) < 13) pairs.add(a + b);
          }
          if (!pairs.has(a + b)) throw Error('Unreachable exchange ' + a + ' ' + b);
        }
        const random = Math.random;
        for (const [skill, rig] of chat.cast) {
          if (!people.has(skill)) throw Error(skill + ' missing exchange');
          let seed = 17;
          Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
          const ctx = new OfflineAudioContext(1, 32000, 16000);
          villageVoices(ctx, ctx.destination)(skill, 'Hello there!', 0);
          const samples = (await ctx.startRendering()).getChannelData(0);
          Math.random = random;
          if (!samples.every(Number.isFinite) || !samples.some((v) => Math.abs(v) > 0.001))
            throw Error(skill);
          voices.add(samples.reduce((h, v) => Math.imul(h ^ Math.round(v * 32767), 16777619), 2166136261));
          chat.stop();
          chat.visitSkill = null;
          sc.flyToPreset(skill);
          sc.camera.position.copy(sc.camFlight.pos);
          sc.camera.lookAt(sc.camFlight.target);
          chat.visit(skill);
          step(1);
          if (
            !villagers[skill].greeting.includes(lines.at(-1)[1]) ||
            chat.speaker !== rig ||
            !chat.bubble.sprite.visible
          )
            throw Error('Greeting ' + skill);
          chat.stop();
          chat.reward = 0;
          chat.success(skill);
          step(1.1);
          if (!villagers[skill].success.includes(lines.at(-1)[1])) throw Error('Reaction ' + skill);
        }
        if (voices.size !== 18) throw Error('Missing voice');
        return {
          voices: voices.size,
          exchanges: exchanges.length,
          visiblePairs: pairs.size,
          lines: lines.length,
        };
      }),
    );
  } finally {
    await browser.close();
  }
})();
