// Six eighth notes per bar. Bass, three inner voices and a top extension.
const harmony = {
  D: [38, 54, 57, 62, 64],
  A: [45, 52, 57, 61, 64],
  Bm: [35, 54, 57, 62, 66],
  G: [43, 50, 55, 59, 62],
  Em: [40, 52, 55, 59, 62],
  Fm: [42, 52, 57, 61, 66],
  Asus: [45, 52, 57, 62, 64],
  G6: [43, 52, 55, 59, 62],
  Df: [42, 50, 57, 62, 66],
};
const day = ['D', 'G', 'Bm', 'A', 'Df', 'G6', 'Em', 'Asus', 'Bm', 'Fm', 'G', 'D', 'Em', 'G6', 'A', 'D'];
const night = ['Bm', 'G6', 'D', 'Asus', 'Em', 'G', 'Df', 'A', 'G6', 'D', 'Em', 'Bm', 'G', 'Em', 'Asus', 'A'];
const battle = ['Bm', 'Bm', 'G', 'A', 'Bm', 'G', 'Em', 'Fm', 'Bm', 'D', 'G', 'A', 'Em', 'G', 'Asus', 'A'];

// Independent call and answer phrases. Null rests leave room for the game sounds.
const phrases = [
  [
    [0, 76, 2],
    [2, 78, 1],
    [3, 81, 2],
    [5, 78, 1],
  ],
  [
    [0, 79, 3],
    [4, 74, 2],
  ],
  [
    [1, 71, 1],
    [2, 74, 1],
    [3, 78, 2],
  ],
  [
    [0, 76, 3],
    [3, 73, 2],
  ],
  [
    [0, 74, 2],
    [2, 76, 1],
    [3, 78, 3],
  ],
  [
    [0, 83, 2],
    [2, 81, 1],
    [3, 79, 2],
    [5, 78, 1],
  ],
  [[0, 76, 4]],
  null,
  [
    [0, 78, 1],
    [1, 81, 1],
    [2, 83, 3],
  ],
  [
    [0, 81, 3],
    [3, 76, 1],
    [4, 73, 2],
  ],
  [
    [1, 71, 1],
    [2, 74, 1],
    [3, 79, 2],
  ],
  [[0, 78, 4]],
  [
    [0, 79, 2],
    [2, 76, 2],
    [5, 74, 1],
  ],
  [
    [0, 71, 2],
    [3, 74, 1],
    [4, 76, 2],
  ],
  [
    [0, 73, 3],
    [3, 69, 2],
  ],
  [[0, 74, 5]],
];
const picks = [
  [1, 2, 4, 3, 2, 0],
  [1, 0, 3, 4, 2, 3],
  [2, 3, 0, 4, 3, 2],
  [1, 2, 3, 4, 0, 0],
];

export function music(ctx, bus) {
  // Rounded plucks, reed and bowed tones, each played by a single oscillator.
  const wave = (...partials) =>
    ctx.createPeriodicWave(new Float32Array(partials.length + 1), new Float32Array([0, ...partials]));
  const harp = wave(1, 0.39, 0.16, 0.095, 0.044, 0.017);
  // Bell and dulcimer parts share the score's harmonic clock, so a new
  // profession can answer the last phrase without restarting the music.
  const bell = wave(1, 0.085, 0.016, 0.29, 0.01, 0.143, 0.01, 0.038);
  const dulcimer = wave(1, 0.58, 0.29, 0.14, 0.094);
  const reed = wave(1, 0.15, 0.065, 0.016);
  const strings = wave(1, 0.28, 0.13, 0.056);
  const room = ctx.createDelay(1),
    echo = ctx.createGain(),
    tone = ctx.createBiquadFilter();
  room.delayTime.value = 0.349;
  echo.gain.value = 0.18;
  tone.frequency.value = 1650;
  room.connect(tone).connect(echo).connect(bus);
  const voices = new Set();
  function play(time, midi, shape, volume, attack, hold, release) {
    if (voices.size >= 32 || volume < 0.0003) return;
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    voices.add(osc);
    osc.setPeriodicWave(shape);
    osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    const end = time + attack + hold;
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + attack);
    env.gain.exponentialRampToValueAtTime(volume * 0.73, end);
    env.gain.exponentialRampToValueAtTime(0.00001, end + release);
    osc.connect(env);
    env.connect(bus);
    env.connect(room);
    osc.onended = () => {
      voices.delete(osc);
      osc.disconnect();
      env.disconnect();
    };
    osc.start(time);
    osc.stop(end + release + 0.01);
  }
  let next = 0,
    step = 0,
    shade = 0,
    urgency = 0,
    last = 0,
    progression = day;
  return (env, mode, scene) => {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const elapsed = Math.max(0, now - last);
    last = now;
    const darkness = env?.night ?? 0;
    if (!step) shade = darkness;
    shade += (darkness - shade) * (1 - Math.exp(-elapsed * 0.68));
    urgency += ((mode === 'combat' ? 1 : 0) - urgency) * (1 - Math.exp(-elapsed * 1.3));
    // Drop stale timing after a background tab pause instead of replaying a burst.
    next = Math.max(next, now + 0.018);
    while (next < now + 0.29) {
      const bar = Math.floor(step / 6) % 16,
        beat = step % 6,
        verse = Math.floor(step / 96);
      const eighth = 0.31 + 0.058 * shade - 0.089 * urgency;
      if (!beat) progression = urgency > 0.49 ? battle : shade > 0.48 ? night : day;
      const chord = harmony[progression[bar]];
      if (!beat) {
        play(next, chord[0], strings, 0.069, 0.058, eighth * 3, eighth * 3.3);
        for (let i = 1; i < 4; i++)
          play(next, chord[i], strings, 0.018 + 0.006 * shade, 0.34, eighth * 3.7, 1.25);
      }
      const pick = picks[(bar + verse) % 4][beat];
      if (pick) {
        const pitch = chord[pick] + (verse % 3 === 1 && beat > 2 ? 12 : 0);
        play(next, pitch, harp, (0.054 - 0.017 * shade) * (beat % 3 === 0 ? 1 : 0.72), 0.008, 0.034, 0.92);
      }
      if (shade > 0.05 && (beat === 2 || (beat === 5 && bar % 2))) {
        play(next, chord[beat === 2 ? 4 : 3] + 12, reed, 0.029 * shade, 0.018, 0.06, 1.4);
      }
      if (urgency > 0.02) {
        const accent = beat % 3 === 0;
        play(next, chord[0] + (accent ? 0 : 12), harp, urgency * (accent ? 0.076 : 0.036), 0.006, 0.04, 0.32);
        if (beat === 3) play(next, chord[2], strings, 0.058 * urgency, 0.023, 0.09, 0.39);
      }
      if (scene) {
        const bells = ['tree', 'astrology', 'prayer', 'summoning', 'runecrafting'].includes(scene);
        const gentle = ['fishing', 'farming', 'herblore', 'cooking'].includes(scene);
        const accent = ['smithing', 'mining', 'firemaking', 'woodcutting', 'combat'].includes(scene);
        const pattern = bells
          ? [4, 0, 2, 3, 0, 4]
          : gentle
            ? [1, 0, 0, 3, 0, 2]
            : accent
              ? [2, 1, 0, 3, 2, 0]
              : [2, 0, 1, 3, 4, 0];
        const tone = pattern[beat];
        if (tone) {
          const pitch = chord[tone] + (accent ? 0 : 12);
          const shape = bells ? bell : gentle ? reed : dulcimer;
          play(
            next,
            pitch,
            shape,
            bells ? 0.051 : 0.042,
            gentle ? 0.079 : 0.007,
            gentle ? 0.23 : 0.045,
            bells ? 1.57 : 0.74,
          );
          if (bells && beat === 0) play(next + 0.106, pitch + 12, bell, 0.016, 0.002, 0.019, 0.96);
          if (accent && beat % 3 === 0) play(next + 0.073, pitch + 12, bell, 0.023, 0.005, 0.045, 0.52);
        }
        if (beat === 3 && !gentle) play(next, chord[1] + 24, bell, 0.02, 0.006, 0.08, 0.91);
      }
      const motif = phrases[(bar + (verse % 2) * 8) % 16];
      if (!scene && motif && !(verse % 4 === 3 && bar < 8)) {
        for (const [offset, pitch, duration] of motif) {
          if (beat !== offset) continue;
          const note = progression === day ? pitch : chord[1 + (pitch % 4)] + 12;
          const quiet = progression === night;
          play(
            next,
            note,
            quiet ? harp : reed,
            0.043 - 0.014 * shade,
            quiet ? 0.013 : 0.066,
            duration * eighth * 0.65,
            quiet ? 1.14 : 0.39,
          );
        }
      }
      step++;
      next += eighth;
    }
  };
}
