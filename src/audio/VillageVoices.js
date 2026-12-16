// Pitch, syllable length, vocal tract scale, pitch excursion and harmonic rolloff.
const cast = {
  firemaking: [188, 0.14, 1.02, 0.18, 1.01],
  fletching: [263, 0.118, 1.15, 0.27, 1.25],
  runecrafting: [225, 0.17, 1.11, 0.16, 1.34],
  summoning: [161, 0.164, 0.88, 0.33, 1.06],
  combat: [137, 0.137, 0.87, 0.13, 0.87],
  shop: [292, 0.123, 1.18, 0.36, 1.05],
  bank: [178, 0.153, 0.96, 0.12, 1.21],
  thieving: [231, 0.107, 0.93, 0.21, 1.53],
  fishing: [151, 0.193, 0.91, 0.18, 1.24],
  cooking: [248, 0.139, 1.09, 0.31, 1.16],
  smithing: [120, 0.175, 0.79, 0.14, 0.83],
  crafting: [274, 0.128, 1.05, 0.21, 1.33],
  farming: [212, 0.16, 1.06, 0.24, 1.27],
  herblore: [256, 0.158, 0.98, 0.29, 1.47],
  astrology: [312, 0.184, 1.22, 0.25, 1.41],
  prayer: [196, 0.207, 0.99, 0.16, 1.52],
  township: [164, 0.142, 0.94, 0.22, 0.96],
  agility: [285, 0.102, 1.12, 0.32, 0.92],
};
const vowels = {
  a: [780, 1210, 2590],
  e: [540, 1830, 2540],
  i: [340, 2200, 2920],
  o: [490, 860, 2380],
  u: [350, 810, 2050],
  y: [430, 1790, 2710],
};

export function villageVoices(ctx, bus) {
  const waves = new Map();
  const breath = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.15), ctx.sampleRate);
  const noise = breath.getChannelData(0);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
  let active = 0,
    next = 0;
  return function speak(skill, text, pan = 0) {
    const t = ctx.currentTime;
    if (active >= 2 || t < next || !text) return;
    const [base, pace, scale, range, slope] = cast[skill] || cast.township;
    const line = String(text).toLowerCase();
    const sounds = line.match(/[bcdfghjklmnpqrstvwxz]*[aeiouy]+/g) || ['hm', 'um'];
    const count = Math.max(3, Math.min(7, sounds.length));
    const question = line.includes('?'),
      excited = line.includes('!');
    const root = base * (0.96 + Math.random() * 0.08) * (excited ? 1.07 : 1);
    if (!waves.has(skill)) {
      const partials = new Float32Array(34);
      for (let h = 1; h < partials.length; h++) partials[h] = 1 / h ** slope;
      waves.set(skill, ctx.createPeriodicWave(new Float32Array(34), partials));
    }
    const voice = ctx.createOscillator(),
      volume = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    voice.setPeriodicWave(waves.get(skill));
    volume.gain.value = 0;
    stereo.pan.value = Math.min(1, Math.max(-1, pan));
    volume.connect(stereo).connect(bus);
    const filters = [1, 0.74, 0.4].map((level, j) => {
      const f = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      f.type = 'bandpass';
      f.Q.value = 3 + j;
      gain.gain.value = level;
      voice.connect(f).connect(gain).connect(volume);
      return f;
    });
    // A little direct tone keeps softer vowels audible at low volume.
    const direct = ctx.createGain();
    direct.gain.value = 0.29;
    voice.connect(direct).connect(volume);
    let at = t + 0.005;
    for (let i = 0; i < count; i++) {
      const chunk = sounds[Math.round((i * (sounds.length - 1)) / (count - 1))];
      const vowel = vowels[chunk.at(-1)] || vowels.u;
      const final = i === count - 1;
      const stress = i === 0 || i === Math.floor(count / 2);
      const d = pace * (final ? 1.34 : stress ? 1.04 : 0.87);
      const pitch =
        root * (1 + range * (0.52 * Math.sin(i * 2.52 + chunk.charCodeAt(0)) + (stress ? 0.35 : 0)));
      const finish = final
        ? root * (question ? 1 + range * 1.28 : excited ? 1.04 : 0.82)
        : pitch * (i % 2 ? 0.95 : 1.09);
      voice.frequency.setValueAtTime(pitch * 0.9, at);
      voice.frequency.exponentialRampToValueAtTime(pitch, at + d * 0.31);
      voice.frequency.exponentialRampToValueAtTime(finish, at + d * 0.91);
      for (let j = 0; j < 3; j++) {
        const resonant = vowel[j] * scale;
        filters[j].frequency.setValueAtTime(resonant * (/^[mn]/.test(chunk) ? 0.69 : 0.89), at);
        filters[j].frequency.exponentialRampToValueAtTime(resonant, at + d * 0.29);
        filters[j].frequency.exponentialRampToValueAtTime(resonant * 0.96, at + d * 0.91);
      }
      const peak = (stress ? 0.054 : 0.042) * (final ? 0.88 : 1);
      const envelope = volume.gain;
      envelope.setValueAtTime(0, at);
      envelope.linearRampToValueAtTime(peak, at + d * 0.23);
      envelope.linearRampToValueAtTime(peak * 0.72, at + d * 0.56);
      envelope.linearRampToValueAtTime(0, at + d * 0.94);
      if (/^[fshktp]/.test(chunk)) {
        const source = ctx.createBufferSource(),
          gain = ctx.createGain();
        source.buffer = breath;
        gain.gain.setValueAtTime(0.0038, at);
        gain.gain.exponentialRampToValueAtTime(0.00001, at + 0.044);
        source.connect(gain).connect(stereo);
        source.start(at, Math.random() * 0.08, 0.047);
      }
      at += d;
      if (i === 2 && count > 4) at += 0.058;
    }
    next = t + 0.39;
    active++;
    voice.onended = () => {
      active--;
      voice.disconnect();
      volume.disconnect();
      stereo.disconnect();
    };
    voice.start(t);
    voice.stop(at);
  };
}

// Only use installed English voices. The synthesized chatter works offline everywhere.
export function localSpeech(skill, text, level) {
  const voices = window.speechSynthesis
    ?.getVoices()
    .filter((v) => v.localService && /^en(-|_|$)/i.test(v.lang));
  if (!voices?.length) return null;
  const line = new SpeechSynthesisUtterance(text);
  const [base, pace] = cast[skill];
  line.voice = voices[Object.keys(cast).indexOf(skill) % voices.length];
  line.lang = line.voice.lang;
  line.pitch = 0.72 + (base - 120) / 320;
  line.rate = 1.22 - pace * 1.5;
  line.volume = level / 100;
  return line;
}
