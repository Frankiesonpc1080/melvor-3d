import { monsterVoices } from './MonsterVoices.js';
import { weaponSounds } from './WeaponSounds.js';
import { spellSounds } from './SpellSounds.js';

// Short, layered Foley built from resonators and a reusable noise bed.
export function effects(ctx, bus) {
  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = hiss.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const voices = new Set();
  const recent = new Map();
  let monsterVoice, weaponVoice, spellVoice;
  function creature(action, monster) {
    if (monster) (monsterVoice ??= monsterVoices(ctx, bus))(action, monster);
  }
  function gear(action, detail) {
    (weaponVoice ??= weaponSounds(ctx, bus))(action, detail.weapon || null);
    if (detail.spell && detail.combatType === 'magic')
      (spellVoice ??= spellSounds(ctx, bus))(action === 'swing' ? 'cast' : 'hit', detail.spell);
  }
  return function play(event, detail = {}) {
    const now = ctx.currentTime;
    const channel = detail.attacker ? event + detail.attacker : event;
    if (now - (recent.get(channel) ?? -1) < (event === 'step' ? 0.115 : event === 'click' ? 0.045 : 0.018))
      return;
    recent.set(channel, now);
    const jitter = 0.97 + Math.random() * 0.06;
    function voice(f, d, a, delay = 0, end = f, type = 'sine', attack = 0.004, q = 0.8) {
      if (voices.size >= 32) {
        const oldest = voices.values().next().value;
        voices.delete(oldest);
        oldest.stop(now + 0.005);
      }
      const t = now + delay;
      const noise = type === 'noise';
      const source = noise ? ctx.createBufferSource() : ctx.createOscillator();
      const env = ctx.createGain();
      let pitch;
      if (noise) {
        source.buffer = hiss;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = q;
        source.connect(filter);
        filter.connect(env);
        pitch = filter.frequency;
      } else {
        source.type = type;
        source.connect(env);
        pitch = source.frequency;
      }
      pitch.setValueAtTime(f * jitter, t);
      pitch.exponentialRampToValueAtTime(end * jitter, t + d);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(a, t + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t + d);
      env.connect(bus);
      voices.add(source);
      source.onended = () => {
        voices.delete(source);
        source.disconnect();
        env.disconnect();
      };
      source.start(t, noise ? Math.random() * 0.23 : 0);
      source.stop(t + d + 0.005);
    }
    const rustle = (f, d, a, delay = 0, end = f, rise = 0.005, q = 0.8) =>
      voice(f, d, a, delay, end, 'noise', rise, q);
    function knock(f, delay = 0) {
      rustle(1800, 0.082, 0.23, delay, 480);
      voice(f, 0.14, 0.21, delay, f * 0.57, 'triangle');
      voice(f * 2.71, 0.089, 0.074, delay, f * 2.19);
    }
    function ring(f, delay = 0, d = 0.42) {
      voice(f, d, 0.105, delay);
      voice(f * 2.67, d * 0.49, 0.036, delay);
      voice(f * 4.13, d * 0.31, 0.023, delay);
    }
    function drops(f) {
      rustle(3900, 0.41, 0.17, 0, 580, 0.019);
      for (let i = 0; i < 4; i++) {
        const pitch = f * (0.65 + Math.random());
        voice(pitch, 0.115, 0.093, 0.056 * i, pitch * 2.4);
      }
    }
    const notes = (list, s = 0.1) => list.forEach((f, i) => ring(f, i * s, 0.52));
    const enemy = ['enemy', 'monster'].includes(detail.attacker);
    const spell = detail.combatType === 'magic';
    const ranged = detail.combatType === 'ranged';
    switch (event) {
      case 'skill':
        switch (detail.mode) {
          case 'woodcutting':
            knock(191);
            rustle(1100, 0.36, 0.17, 0.048, 3500, 0.035);
            break;
          case 'mining':
            knock(149);
            ring(1273, 0.006, 0.29);
            rustle(760, 0.23, 0.18, 0.052, 250);
            break;
          case 'smithing':
            knock(292);
            ring(834);
            ring(1568, 0.018, 0.6);
            break;
          case 'fishing':
            drops(525);
            break;
          case 'herblore':
            drops(303);
            ring(1318, 0.22);
            break;
          case 'cooking':
            rustle(5700, 0.54, 0.19, 0, 2650, 0.048);
            for (let i = 0; i < 4; i++) rustle(7600, 0.045, 0.13, i * 0.084);
            break;
          case 'firemaking':
            rustle(435, 0.54, 0.28, 0, 1980, 0.069);
            for (let i = 0; i < 5; i++) knock(548 + i * 63, 0.053 * i);
            break;
          case 'farming':
            rustle(470, 0.23, 0.29, 0, 1770, 0.016);
            rustle(2630, 0.35, 0.14, 0.12, 660);
            break;
          case 'thieving':
            rustle(1180, 0.18, 0.15);
            ring(1648, 0.06, 0.18);
            ring(2093, 0.118, 0.24);
            break;
          case 'fletching':
            rustle(2880, 0.18, 0.19, 0, 5110, 0.037);
            knock(396, 0.134);
            break;
          case 'crafting':
            knock(604);
            ring(1245, 0.093, 0.21);
            break;
          case 'runecrafting':
            voice(230, 0.33, 0.095, 0, 940, 'triangle', 0.063);
            notes([659, 988]);
            break;
          case 'agility':
            knock(116);
            rustle(970, 0.18, 0.15, 0.085, 450);
            knock(149, 0.194);
            break;
          case 'prayer':
            notes([392, 587, 784], 0.117);
            break;
          case 'summoning':
            voice(123, 0.57, 0.17, 0, 246, 'triangle', 0.1);
            rustle(1300, 0.52, 0.18, 0, 230, 0.138);
            ring(740, 0.18);
            break;
          case 'astrology':
            notes([1175, 1760, 2349], 0.16);
            break;
          case 'township':
            knock(247);
            knock(185, 0.112);
            ring(988, 0.18, 0.23);
            break;
          case 'magic':
            notes([523, 784, 1047], 0.064);
            break;
          case 'ranged':
            voice(481, 0.18, 0.14, 0, 180, 'triangle');
            rustle(3300, 0.19, 0.14);
            break;
          case 'strength':
            knock(91);
            break;
          case 'defence':
            ring(558, 0, 0.23);
            break;
          case 'hitpoints':
            voice(104, 0.18, 0.18, 0, 56);
            voice(89, 0.19, 0.12, 0.15, 49);
            break;
          case 'slayer':
            knock(142);
            ring(740, 0.065);
            break;
          default:
            knock(168);
        }
        break;
      case 'monsterIdle':
        creature('idle', detail.monster);
        break;
      case 'monsterDeath':
        creature('death', detail.monster);
        break;
      case 'swing':
        if (!enemy) gear('swing', detail);
        else {
          creature('attack', detail.monster);
          if (spell) voice(270, 0.32, 0.064, 0, 1340, 'triangle', 0.075);
          else rustle(ranged ? 4700 : 1290, 0.19, 0.14, 0, 330, 0.035);
        }
        break;
      case 'hit': {
        if (detail.damage === 0) {
          rustle(1230, 0.14, 0.16, 0, 2210);
          break;
        }
        if (!enemy) {
          gear('hit', detail);
          if (!detail.lethal) creature('hurt', detail.monster);
          break;
        }
        const mass = Math.min(1, Math.log1p(Math.max(0, detail.damage || 0)) / 6);
        knock(138 - mass * 52);
        voice(107, 0.21, 0.14 + 0.08 * mass, 0, 44);
        if (spell) notes([988, 659], 0.047);
        else if (ranged) rustle(3140, 0.13, 0.21, 0, 990);
        else rustle(870, 0.21, 0.22, 0, 217);
        break;
      }
      case 'splash':
        rustle(910, 0.23, 0.075, 0, 320, 0.018);
        rustle(2300, 0.14, 0.058, 0.055, 4650);
        voice(290, 0.084, 0.029, 0.04, 648);
        break;
      case 'heal':
        notes([440, 554, 659], 0.042);
        break;
      case 'death':
        [330, 277, 220, 165].forEach((f, i) => voice(f, 0.63, 0.14, i * 0.141, f * 0.98, 'triangle', 0.024));
        break;
      case 'victory':
        [392, 494, 587, 784].forEach((f, i) => ring(f, 0.46 + i * 0.087, 0.52));
        break;
      case 'level':
        notes([523, 659, 784, 1047, 1318], 0.093);
        break;
      case 'click':
        voice(638, 0.056, 0.08, 0, 482);
        rustle(3280, 0.041, 0.075);
        break;
      case 'open':
        voice(440, 0.105, 0.069, 0, 554);
        voice(659, 0.134, 0.064, 0.055);
        break;
      case 'buy':
        notes([1568, 1976, 2349], 0.057);
        break;
      case 'equip':
        rustle(1720, 0.144, 0.17, 0, 540);
        ring(879, 0.043, 0.18);
        break;
      case 'step':
        rustle(687, 0.139, 0.18, 0, 287);
        voice(97, 0.092, 0.058, 0, 68);
        break;
      case 'error':
        voice(260, 0.158, 0.106, 0, 196, 'triangle');
        voice(193, 0.203, 0.087, 0.109, 147, 'triangle');
        break;
    }
  };
}
