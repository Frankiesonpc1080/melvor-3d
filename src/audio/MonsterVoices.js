// Fundamental, vowel resonance, vibrato rate, rasp, breath, syllables, duration.
const calls = [
  [/chick|bird|seagull|penguin|eagle|griffin|phoenix|swooper/, 610, 2380, 13, 0.09, 0.12, 3, 0.44],
  [/dragon|wyvern|drake|malcs|hydra/, 73, 540, 7, 0.61, 0.45, 1, 0.79],
  [/spider|crawler|beetle|scorpion|mantis|crab|swarm|weaver/, 325, 3010, 26, 0.6, 0.87, 4, 0.38],
  [/golem|rock|stone|colossus|granite|statue/, 91, 750, 11, 0.44, 0.39, 2, 0.57],
  [/snake|serpent|basilisk|leech|wurm|viper/, 207, 3300, 6, 0.15, 1.43, 1, 0.63],
  [/slime|goo|octopus|tentacle|kraken|manta|jelly|squid|toad/, 186, 830, 10, 0.21, 0.18, 3, 0.48],
  [/eye|gazer|void|eldritch|echo|nightmare|whisper/, 254, 1530, 5, 0.36, 0.34, 2, 0.74],
  [
    /skeleton|ghost|zombie|mummy|lich|ghoul|wraith|spirit|vampire|shade|phantom|spect/,
    168,
    1190,
    5,
    0.26,
    0.72,
    1,
    0.71,
  ],
  [/demon|imp|devil|fiend|bane|herald|infernal/, 88, 660, 9, 0.74, 0.33, 1, 0.62],
  [/wolf|hound|cerberus|fox|fang/, 211, 1060, 7, 0.27, 0.37, 2, 0.51],
  [/cow|bear|behemoth|beast|mammoth|giant|titan|croc/, 104, 428, 4, 0.42, 0.26, 1, 0.69],
  [/bat\b|\bmoth|shadewing|dreadwing/, 790, 2810, 19, 0.13, 0.24, 3, 0.32],
  [/golbin|goblin|orc|troll|thief|jester/, 233, 1340, 15, 0.49, 0.31, 2, 0.34],
  [/plant|treant|bloom|thorn|sprig|vine|tree/, 154, 1850, 12, 0.31, 0.81, 2, 0.59],
  [/mage|wizard|witch|priest|druid|shaman|siren|angel/, 247, 1140, 5, 0.09, 0.22, 1, 0.6],
  [/knight|guard|king|paladin|warrior|archer|pirate/, 129, 712, 8, 0.32, 0.29, 1, 0.39],
];
const common = [null, 164, 904, 7, 0.24, 0.27, 1, 0.41];
// Duration, attack, bus level and pitch contour (onset, accent, release).
const events = {
  idle: [1.13, 0.16, 0.041, 0.88, 1.1, 0.91],
  attack: [0.94, 0.039, 0.17, 0.69, 1.29, 0.76],
  hurt: [0.69, 0.014, 0.14, 1.36, 1.64, 0.81],
  death: [1.65, 0.041, 0.158, 1.12, 0.93, 0.46],
};

function synth(ctx, monster, event, key) {
  const name = monster.name.toLowerCase();
  const [, base, resonance, rate, rasp, breath, syllables, length] =
    calls.find(([rule]) => rule.test(name)) || common;
  const [duration, onset, , start, peak, end] = events[event];
  // Separate identity from event noise so one creature retains its voice.
  let seed = 2166136261;
  for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0;
  const trait = (shift) => ((seed >>> shift) & 31) / 31;
  const pitch = base * (0.82 + 0.39 * trait(0));
  const formant = resonance * (0.78 + 0.43 * trait(5));
  const wobble = rate * (0.77 + 0.47 * trait(10));
  const nasal = 0.18 + 0.38 * trait(15);
  const accent = onset + 0.067 + 0.21 * trait(20);
  const seconds = length * duration * (0.84 + 0.31 * trait(25));
  const pulses = event === 'hurt' ? 1 : syllables;
  const sr = ctx.sampleRate,
    count = Math.ceil(sr * seconds);
  const clip = ctx.createBuffer(1, count, sr);
  const data = clip.getChannelData(0);
  const tau = Math.PI * 2;
  const interval = monster.attackStyle === 'magic' ? 1.498 : monster.attackStyle === 'ranged' ? 2.017 : 0.502;
  // Damped resonator combines breath turbulence with glottal pulses.
  const decay = Math.exp((-Math.PI * formant * 0.24) / sr);
  const coefficient = 2 * decay * Math.cos((tau * formant) / sr);
  let phase = 0,
    prev = 0,
    older = 0;
  for (let i = 0; i < count; i++) {
    const p = i / count,
      t = i / sr;
    const contour =
      p < accent
        ? start + ((peak - start) * p) / accent
        : peak + ((end - peak) * (p - accent)) / (1 - accent);
    const vibrato = Math.sin(tau * wobble * t);
    const syllable = (p * pulses) % 1;
    const trill = pulses > 1 ? Math.sin(Math.PI * syllable) : 1;
    phase += (tau * pitch * contour * (0.94 + 0.06 * trill + 0.047 * vibrato)) / sr;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const air = seed / 2147483648 - 1;
    const rough = rasp * Math.sin(0.47 * phase) * Math.sin(1.71 * phase);
    const voice =
      Math.sin(phase + rough) + nasal * Math.sin(phase * 2 + rough) + 0.27 * Math.sin(phase * interval);
    const input = air * breath + 0.31 * Math.sin(phase * 3 + rough) + 0.17 * Math.sin(phase * 5);
    const throat = coefficient * prev - decay * decay * older + (1 - decay) * input;
    older = prev;
    prev = throat;
    const attack = Math.min(1, p / onset);
    const fade = Math.min(1, (1 - p) / (event === 'death' ? 0.74 : 0.36));
    const envelope = attack * fade * fade * (0.21 + 0.79 * trill) * (0.91 + 0.09 * vibrato);
    const mix = (0.47 * voice) / (1 + breath) + ((throat * formant) / sr) * 4;
    data[i] = envelope * Math.tanh(mix);
  }
  return clip;
}

export function monsterVoices(ctx, bus) {
  const clips = new Map(),
    voices = new Set();
  return function play(event, monster) {
    if (!monster?.name || !Object.hasOwn(events, event)) return;
    if (event === 'idle' && voices.size >= 2) return;
    const identity = [monster.id, monster.name, monster.level, monster.maxHp].join('|');
    const key = identity + ':' + event;
    if (!clips.has(key)) {
      if (clips.size >= 32) clips.delete(clips.keys().next().value);
      clips.set(key, synth(ctx, monster, event, identity));
    }
    const now = ctx.currentTime;
    if (voices.size >= 6) {
      const first = voices.values().next().value;
      first.gain.gain.setTargetAtTime(0, now, 0.004);
      first.source.stop(now + 0.019);
      voices.delete(first);
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    const voice = { source, gain };
    source.buffer = clips.get(key);
    gain.gain.value = events[event][2];
    source.connect(gain).connect(bus);
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      gain.disconnect();
    };
    source.start(now);
  };
}
