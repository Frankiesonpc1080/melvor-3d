// Accent patterns describe the spacing and contour of the individual spell pulses.
const phrases = {
  strike: [
    [0, 1],
    [0.067, 1.5],
  ],
  bolt: [
    [0, 1],
    [0.035, 2],
    [0.105, 1.25],
  ],
  blast: [
    [0, 1],
    [0.013, 0.75],
    [0.124, 0.5],
  ],
  wave: [
    [0, 1],
    [0.091, 1.25],
    [0.182, 1.5],
    [0.273, 1.25],
  ],
  surge: [
    [0, 1],
    [0.05, 1.5],
    [0.091, 2],
    [0.15, 2.5],
    [0.245, 3],
  ],
  nature_s_call: [
    [0, 1],
    [0.135, 1.5],
    [0.215, 1.25],
    [0.355, 2],
  ],
  nature_s_wrath: [
    [0, 2],
    [0.047, 1.5],
    [0.127, 1.25],
    [0.19, 1],
    [0.29, 0.5],
  ],
  slicing_winds: [
    [0, 1],
    [0.032, 2],
    [0.132, 1.5],
    [0.164, 3],
  ],
  icicle_volley: [
    [0, 2],
    [0.057, 1.5],
    [0.104, 2.5],
    [0.15, 1.75],
    [0.19, 3],
    [0.263, 1],
  ],
  crushing_waves: [
    [0, 1],
    [0.042, 0.5],
    [0.22, 0.75],
    [0.254, 0.375],
  ],
  ignite: [
    [0, 0.6],
    [0.025, 1],
    [0.062, 2],
    [0.139, 3],
  ],
  gust: [
    [0, 1],
    [0.172, 2],
    [0.227, 1.5],
  ],
  frostbite: [
    [0, 2],
    [0.126, 1.875],
    [0.21, 1.25],
    [0.37, 0.75],
  ],
  quake: [
    [0, 0.75],
    [0.135, 1],
    [0.191, 0.78],
    [0.261, 0.65],
    [0.42, 0.5],
  ],
  whirlpool: [
    [0, 2],
    [0.102, 1.5],
    [0.185, 1],
    [0.257, 0.75],
    [0.313, 0.5],
    [0.358, 0.375],
  ],
  incinerate: [
    [0, 0.5],
    [0.06, 2],
    [0.123, 0.625],
    [0.216, 1.5],
    [0.307, 0.75],
    [0.381, 0.5],
  ],
};

function element(id) {
  if (/ice|icicle|frost/.test(id)) return 'ice';
  if (/wave[s]$|water|whirl/.test(id)) return 'water';
  if (/quake|earth/.test(id)) return 'earth';
  if (/ignite|incinerate|fire/.test(id)) return 'fire';
  if (/nature/.test(id)) return 'nature';
  return 'wind';
}

export function spellSounds(ctx, bus) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const voices = new Set();
  const last = { cast: -1, hit: -1 };
  return function play(event, spell) {
    if (!spell?.id || !Object.hasOwn(last, event)) return;
    const now = ctx.currentTime;
    if (now - last[event] < 0.04) return;
    last[event] = now;
    const id = spell.id;
    const notes = phrases[id] ?? phrases[id.split('_').pop()] ?? phrases.strike;
    const family = element(id);
    const hit = event === 'hit';
    const weight = Math.min(1, (spell.level || 1) / 100);
    const pitch = (hit ? 0.75 : 1) * (1 + weight * 0.21);
    const duration = (hit ? 0.28 : 0.36) + 0.19 * weight;
    function sound(type, from, to, delay, length, level, rise = 0.005) {
      if (voices.size >= 28) {
        const oldest = voices.values().next().value;
        voices.delete(oldest);
        oldest.stop(now);
      }
      const env = ctx.createGain();
      const air = type === 'noise';
      const src = air ? ctx.createBufferSource() : ctx.createOscillator();
      const node = air ? ctx.createBiquadFilter() : src;
      if (air) {
        src.buffer = noise;
        src.connect(node);
        node.type = 'bandpass';
        node.Q.value = 0.93;
      } else src.type = type;
      const start = now + delay;
      node.frequency.setValueAtTime(from, start);
      node.frequency.exponentialRampToValueAtTime(to, start + length);
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(level, start + rise);
      env.gain.exponentialRampToValueAtTime(0.0001, start + length);
      node.connect(env);
      env.connect(bus);
      voices.add(src);
      src.onended = () => {
        voices.delete(src);
        src.disconnect();
        node.disconnect();
        env.disconnect();
      };
      src.start(start, air ? Math.random() * 0.31 : 0);
      src.stop(start + length + 0.006);
    }
    const band = { wind: 1800, water: 980, earth: 275, fire: 1290, ice: 3720, nature: 2270 }[family];
    const base = { wind: 698, water: 397, earth: 131, fire: 236, ice: 1175, nature: 523 }[family] * pitch;
    sound(
      'noise',
      band * (hit ? 2.1 : 0.36),
      band * (hit ? 0.32 : 2.25),
      0,
      duration,
      0.21 + weight * 0.13,
      hit ? 0.004 : 0.102,
    );
    if (hit) sound('sine', family === 'earth' ? 153 : 226, 51, 0, 0.19 + weight * 0.1, 0.145);
    else sound('sine', base * 0.51, base * 1.51, 0, duration, 0.082, 0.075);
    for (const [offset, ratio] of notes) {
      const t = offset * (hit ? 0.59 : 1),
        f = base * ratio;
      switch (family) {
        case 'wind':
          sound('sine', f, f * (hit ? 0.61 : 1.73), t, 0.21, 0.054, 0.033);
          sound('noise', f * 3, f, t, 0.129, 0.105, 0.014);
          break;
        case 'water':
          sound('sine', f * 0.69, f * 2.8, t, 0.105, 0.099);
          sound('noise', 3150, 1200, t + 0.016, 0.099, 0.085);
          break;
        case 'earth':
          sound('triangle', f, f * 0.51, t, 0.231, 0.119);
          sound('noise', f * 7, 143, t, 0.139, 0.239);
          break;
        case 'fire':
          sound('noise', f * 8, f * 1.2, t, 0.16, 0.224);
          sound('noise', 6300, 1780, t + 0.022, 0.049, 0.128);
          break;
        case 'ice':
          sound('sine', f, f * 0.993, t, 0.365, 0.071);
          sound('sine', f * 2.39, f * 2.37, t, 0.129, 0.032);
          break;
        case 'nature':
          sound('triangle', f * 0.97, f, t, 0.294, 0.087, 0.022);
          sound('sine', f * 1.51, f * 1.49, t + 0.032, 0.34, 0.047, 0.04);
          break;
      }
    }
  };
}
