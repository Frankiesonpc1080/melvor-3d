// Small instrument patches for the island's combat animation cues.
export function weaponSounds(ctx, bus) {
  const air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = air.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const voices = new Set();
  let lastSwing = -1,
    lastHit = -1;
  return function play(event, weapon) {
    if (event !== 'hit' && event !== 'swing') return;
    const now = ctx.currentTime,
      hit = event === 'hit';
    if (now - (hit ? lastHit : lastSwing) < 0.065) return;
    if (hit) lastHit = now;
    else lastSwing = now;
    const name = weapon?.name?.toLowerCase() || '';
    let hash = 2166136261;
    for (const c of weapon?.id || name) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0;
    const pitch = (0.83 + (hash & 255) / 685) * (0.97 + Math.random() * 0.06);
    const time = 0.86 + ((hash >>> 8) & 255) / 900;
    const colour = 0.74 + ((hash >>> 16) & 255) / 510;
    const delay = 0.013 + ((hash >>> 24) & 255) / 5200;
    const pan = (Math.random() - 0.5) * 0.42;
    function note(start, duration, from, to, amp, wave = 'sine', attack = 0.004) {
      if (voices.size >= 24) return;
      const t = now + start * time,
        end = t + duration * time;
      const env = ctx.createGain(),
        stereo = ctx.createStereoPanner();
      stereo.pan.value = pan;
      let src, freq;
      if (wave === 'air') {
        src = ctx.createBufferSource();
        src.buffer = air;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = colour * 1.2;
        freq = filter.frequency;
        src.connect(filter).connect(env);
      } else {
        src = ctx.createOscillator();
        src.type = wave;
        freq = src.frequency;
        src.connect(env);
      }
      freq.setValueAtTime(from * pitch, t);
      freq.exponentialRampToValueAtTime(to * pitch, end);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(amp, t + Math.min(attack, duration * 0.36));
      env.gain.exponentialRampToValueAtTime(0.00005, end);
      env.connect(stereo).connect(bus);
      voices.add(src);
      src.onended = () => {
        voices.delete(src);
        src.disconnect();
        env.disconnect();
        stereo.disconnect();
      };
      if (wave === 'air') src.start(t, Math.random() * 0.25);
      else src.start(t);
      src.stop(end);
    }
    if (!name || /swordfish/.test(name)) {
      note(0, 0.16, hit ? 960 : 640, hit ? 190 : 1580, 0.12, 'air', hit ? 0.004 : 0.05);
      if (hit) note(0.006, 0.16, 164, 49, 0.083, 'triangle');
      if (name) note(delay, 0.12, 370, 790, 0.029);
    } else if (/staff|wand/.test(name) || weapon.combatType === 'magic') {
      const root = /earth/.test(name)
        ? 245
        : /water/.test(name)
          ? 392
          : /fire/.test(name)
            ? 330
            : /air/.test(name)
              ? 523
              : 440;
      const bell = /wand/.test(name) ? 1.5 : 1;
      const chord = hit ? [2, 1.498, 1, 0.5] : [1, 1.25, 1.5, 2];
      note(0, 0.32, hit ? 3100 : 390, hit ? 280 : 4600, 0.092, 'air', 0.048);
      chord.forEach((ratio, i) => {
        const hz = root * ratio * bell;
        note(
          i * (delay + 0.014),
          0.42,
          hz * (hit ? 1.28 : 0.74),
          hz,
          0.032 / (1 + i * 0.4),
          i === 0 ? 'triangle' : 'sine',
          0.018,
        );
      });
      if (hit) note(0.01, 0.24, 158, 59, 0.06);
    } else if (/bow/.test(name) || weapon.combatType === 'ranged') {
      const cross = /crossbow/.test(name),
        base = cross ? 532 : /longbow/.test(name) ? 216 : 328;
      if (hit) {
        note(0, 0.104, 3500, 720, 0.18, 'air');
        note(0.003, 0.16, 192, 83, 0.074, 'triangle');
        note(delay, 0.18, base * 1.7, base, 0.025);
      } else {
        note(0, 0.21, base * 1.36, base * 0.89, 0.044, 'triangle');
        note(0.006, 0.19, base * 2.05, base * 1.96, 0.02);
        note(delay, 0.24, 2800 * colour, 570, 0.11, 'air', 0.027);
        if (cross) note(0.004, 0.054, 1120, 460, 0.039, 'triangle');
      }
    } else {
      const weight = /axe|2h|hammer/.test(name)
        ? 1.43
        : /dagger/.test(name)
          ? 0.65
          : /scimitar/.test(name)
            ? 0.88
            : 1;
      if (hit) {
        note(0, 0.097, 4350, 700, 0.16, 'air');
        note(0.002, 0.18 * weight, 224 / weight, 59, 0.073, 'triangle');
        const ring = 962 / weight;
        for (const ratio of [1, 1.56 * colour, 2.31])
          note(0.006, 0.29 / ratio, ring * ratio, ring * ratio * 0.961, 0.022 / ratio);
      } else {
        note(0, 0.22 * weight, 460 / weight, 3250 * colour, 0.145, 'air', 0.057);
        note(delay, 0.18 * weight, 1320, 170 / weight, 0.098, 'air', 0.043);
        note(0.04, 0.16, 370 / weight, 125 / weight, 0.018, 'triangle', 0.043);
        if (/scimitar|crystal/.test(name)) note(delay + 0.04, 0.19, 1840, 1120, 0.014);
      }
    }
  };
}
