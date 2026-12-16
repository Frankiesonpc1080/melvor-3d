// All layers feed the caller's mute/volume bus. The audio clock also pauses the
// wildlife timers while the context is suspended.
export function ambience(ctx, bus) {
  const random = (a, b) => a + Math.random() * (b - a);
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 5), ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1);
  function layer(rate, pan, q) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    const volume = ctx.createGain(),
      panner = ctx.createStereoPanner();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = rate;
    filter.type = 'bandpass';
    filter.Q.value = q;
    volume.gain.value = 0;
    panner.pan.value = pan;
    source.connect(filter).connect(volume).connect(panner).connect(bus);
    source.start(ctx.currentTime, random(0, 4));
    return (now, hz, level) => {
      filter.frequency.setTargetAtTime(hz, now, 0.38);
      volume.gain.setTargetAtTime(level, now, 0.46);
    };
  }
  const wind = layer(0.71, -0.18, 1.2),
    surf = layer(0.94, 0.33, 0.67);
  const shower = layer(1.15, -0.35, 0.72),
    roof = layer(0.82, 0.46, 1.05),
    flurry = layer(0.59, -0.48, 2.26),
    leaves = layer(1.03, 0.47, 0.82);

  function call(at, duration, low, peak, end, level, pan, wave = 'sine') {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    tone.type = wave;
    tone.frequency.setValueAtTime(low, at);
    tone.frequency.exponentialRampToValueAtTime(peak, at + duration * 0.4);
    tone.frequency.exponentialRampToValueAtTime(end, at + duration);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + duration * 0.18);
    gain.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    stereo.pan.value = pan;
    tone.connect(gain).connect(stereo).connect(bus);
    tone.start(at);
    tone.stop(at + duration + 0.01);
    tone.onended = () => {
      tone.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
  }

  // A short band of noise with its own attack, falling pitch and stereo drift.
  // Thunder, gutter splashes and broom bristles all use the shared noise buffer.
  function wash(at, length, high, low, peak, pan, attack = 0.018) {
    const src = ctx.createBufferSource(),
      eq = ctx.createBiquadFilter();
    const volume = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    src.buffer = noise;
    eq.type = 'bandpass';
    eq.Q.value = 0.72;
    eq.frequency.setValueAtTime(high, at);
    eq.frequency.exponentialRampToValueAtTime(low, at + length);
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(peak, at + attack);
    volume.gain.exponentialRampToValueAtTime(0.00001, at + length);
    stereo.pan.setValueAtTime(pan, at);
    stereo.pan.linearRampToValueAtTime(-pan, at + length);
    src.connect(eq).connect(volume).connect(stereo).connect(bus);
    src.start(at, random(0, 5 - length), length);
  }
  let lastBolt = 0,
    nextChime = 0,
    doused = false,
    lastStroke = -1;
  function weather(t, env, shelter) {
    const distance = env.weatherDistance || 0;
    const near = shelter / (1 + distance * 0.074);
    if (env.thunder && env.thunder !== lastBolt) {
      lastBolt = env.thunder;
      if (env.storm > 0.2 && (env.strikeAge ?? 0) < 0.66) {
        const at = t + Math.min(0.69, 0.13 + 0.018 * distance);
        const pan = random(-0.56, 0.56);
        const strength = 0.54 + 0.46 * near;
        // First crack, then overlapping low rolls receding in opposite directions.
        wash(at, 0.57, 1950, 148, 0.16 * strength, pan, 0.012);
        wash(at + 0.047, 2.95, 221, 54, 0.59 * strength, pan, 0.073);
        wash(at + 0.31, 3.84, 146, 42, 0.51 * strength, -pan, 0.21);
        wash(at + 0.84, 3.18, 193, 61, 0.27 * strength, pan, 0.13);
      }
    }
    const phase = env.weatherPhase || 0;
    if (!phase) {
      doused = false;
      lastStroke = -1;
    }
    if (env.weatherAction === 'fire' && phase > 0.84 && !doused) {
      doused = true;
      wash(t, 0.92, 1020, 526, 0.12 * near, 0.31, 0.16);
      wash(t + 0.51, 1.29, 4580, 1270, 0.064 * near, -0.34, 0.16);
    }
    if (env.weatherAction === 'flood' && phase > 0 && Math.floor(phase * 1.085) !== lastStroke) {
      lastStroke = Math.floor(phase * 1.085);
      wash(t, 0.59, 2740, 862, 0.064 * near, 0.44, 0.104);
      call(t + 0.22, 0.106, 356, 573, 899, 0.015 * near, -0.23);
    }
    if (env.snow > 0.23 && t >= nextChime) {
      nextChime = t + random(8, 17);
      const pan = random(-0.67, 0.67);
      const note = [784, 988, 1175, 1319][Math.floor(random(0, 4))];
      for (const k of [1, 2.005, 3.003])
        call(
          t + (k - 1) * 0.037,
          1.53 / k,
          note * k,
          note * k * 0.999,
          note * k,
          (0.005 * env.snow * shelter) / k,
          pan,
        );
    }
  }

  function animal(t, cat, level, pan) {
    const voice = ctx.createOscillator(),
      vowel = ctx.createBiquadFilter();
    const volume = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    const pitch = random(0.9, 1.09),
      length = cat ? 0.61 : 0.78;
    voice.type = 'sawtooth';
    vowel.type = 'bandpass';
    vowel.Q.value = cat ? 1.3 : 2.6;
    stereo.pan.value = pan;
    vowel.frequency.setValueAtTime(cat ? 1540 : 940, t);
    vowel.frequency.linearRampToValueAtTime(cat ? 720 : 1330, t + length);
    const notes = cat
      ? [398, 570, 689, 632, 498, 382, 298]
      : [162, 271, 248, 284, 253, 277, 245, 265, 229, 171];
    notes.forEach((note, i) => {
      const when = t + (length * i) / (notes.length - 1);
      voice.frequency.linearRampToValueAtTime(note * pitch, when);
      const gain = !i || i === notes.length - 1 ? 0 : !cat && i % 2 === 0 ? 0.53 : 1;
      volume.gain.linearRampToValueAtTime(level * gain, when);
    });
    voice.connect(vowel).connect(volume).connect(stereo).connect(bus);
    voice.start(t);
    voice.stop(t + length);
  }

  let nextPop = 0;
  let nextCall = ctx.currentTime + random(1, 4),
    nextCricket = 0,
    nextDrop = 0;
  return function update(env, mode) {
    if (!env || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const { rain = 0, night = 0, dusk = 0, snow = 0, wind: breeze = 0.2 } = env;
    const woods = mode === 'woodcutting' || mode === 'farming' || mode === 'herblore';
    const coast = mode === 'fishing';
    const shore = coast
      ? 1
      : mode === 'township'
        ? 0.54
        : mode === 'overview' || mode === 'idle'
          ? 0.24
          : 0.08;
    const gust = 0.58 + 0.26 * Math.sin(t * 0.81) + 0.16 * Math.sin(t * 1.86);
    const swell = 0.5 + 0.5 * Math.cos(t * 1.19 + 0.57 * Math.sin(0.54 * t));
    const shelter = mode === 'mining' || mode === 'bank' || mode === 'shop' ? 0.52 : 1;
    weather(t, env, shelter);
    roof(t, 610 + 204 * gust, rain * (0.025 + 0.038 * (env.storm || 0)));
    flurry(t, 670 + gust * 540, snow * (0.021 + 0.024 * gust) * shelter);
    wind(t, 195 + gust * breeze * 283, (0.027 + 0.13 * breeze * gust) * shelter);
    surf(t, 405 + 715 * swell, (0.03 + 0.074 * swell) * shore);
    shower(t, 2250 + gust * 740, 0.04 * rain * shelter);
    leaves(
      t,
      1330 + gust * 550,
      (0.019 * rain + (woods ? 0.025 : 0.008) * breeze * gust) * (1 - 0.58 * snow),
    );
    if (rain > 0.12 && t >= nextDrop) {
      nextDrop = t + random(0.12, 0.46) / rain;
      const note = random(490, 1200);
      call(t, 0.072, note, note * 1.52, note * 1.76, 0.007 * rain, random(-0.85, 0.85));
    }
    const wildlife = env.storm > 0.2 ? 0 : shelter * (1 - 0.85 * rain) * (1 - 0.75 * snow);
    if (t >= nextPop && ['cooking', 'firemaking', 'smithing'].includes(mode)) {
      nextPop = t + random(0.18, 0.85);
      const pop = ctx.createBufferSource(),
        level = ctx.createGain();
      pop.buffer = noise;
      level.gain.setValueAtTime(0.009, t);
      level.gain.exponentialRampToValueAtTime(0.00001, t + random(0.027, 0.096));
      pop.connect(level).connect(bus);
      pop.start(t, random(0, 4), 0.1);
    }
    if (!wildlife) return;
    if (night > 0.25 && t >= nextCricket) {
      nextCricket = t + random(1.1, 3.7);
      const note = random(3230, 3830),
        pan = random(-0.82, 0.82);
      for (let i = 0; i < 4; i++)
        call(t + i * 0.066, 0.054, note, note * 1.05, note, 0.0024 * night * wildlife, pan);
    }
    if (t < nextCall) return;
    nextCall = t + random(5, 12) * (woods ? 0.7 : 1) * (1 - 0.3 * dusk);
    const pan = random(-0.77, 0.77),
      pitch = random(0.88, 1.12);
    const phrase = (offset, duration, from, to, end, volume, wave) =>
      call(t + offset, duration, from * pitch, to * pitch, end * pitch, volume * wildlife, pan, wave);
    if (['overview', 'idle', 'farming', 'township'].includes(mode) && Math.random() < 0.32) {
      const cat = night > 0.55 || mode === 'township' || (mode !== 'farming' && Math.random() < 0.5);
      animal(t, cat, 0.018 * wildlife, pan);
    } else if (night > 0.55) {
      if (coast || mode === 'herblore') {
        // Two short, descending pond frog calls.
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 5; i++)
            phrase(j * 0.54 + i * 0.046, 0.07, 337 - i * 19, 402 - i * 20, 230, 0.009, 'triangle');
      } else {
        phrase(0, 0.47, 427, 485, 378, 0.014);
        phrase(0.56, 0.78, 387, 426, 351, 0.017);
      }
    } else if (coast) {
      phrase(0, 0.62, 968, 1460, 637, 0.009, 'triangle');
      phrase(0.69, 0.35, 885, 1190, 714, 0.007, 'triangle');
    } else if (mode === 'farming' && Math.random() < 0.55) {
      phrase(0, 0.19, 412, 633, 360, 0.013, 'triangle');
      phrase(0.24, 0.16, 468, 561, 312, 0.012, 'triangle');
      phrase(0.48, 0.46, 454, 823, 385, 0.012, 'triangle');
    } else {
      const count = Math.floor(random(2, 6));
      for (let i = 0; i < count; i++) {
        const root = random(1370, 1980);
        phrase(i * 0.17, random(0.12, 0.23), root, root * 1.39, root * (i % 2 ? 0.88 : 1.16), 0.0067);
      }
    }
  };
}
