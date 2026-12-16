import { detail } from './Art.js';

const brass = 0xf4b947,
  bone = 0xffebc5,
  ink = 0x232137,
  steel = 0x8490a9,
  hide = 0x814532;
const sides = [-1, 1];

// Sculpt in bind space. Art.detail assigns each piece to its animated attachment.
export function regalia(group, type, monster) {
  if (!['humanoid', 'demon', 'wizard', 'goblin', 'knight', 'golem', 'undead'].includes(type)) return;
  const name = monster.name.toLowerCase();
  let seed = 2166136261;
  for (const letter of monster.id + ':' + monster.level)
    seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619) >>> 0;
  const crest = seed % 7,
    layers = 1 + ((seed >>> 4) % 3),
    style = (seed >>> 9) % 6;
  const breadth = 0.36 + ((seed >>> 13) % 9) * 0.037;
  const height = 0.35 + ((seed >>> 18) % 10) * 0.051;
  const royal = /king|queen|lord|elder|master|monarch|phase|leader/.test(name);
  const frosty = /ice|frost|frozen|water/.test(name);
  const wild = /tree|moss|earth|toxic|plague|druid|jungle/.test(name);
  const radiant = /holy|angel|lightning|air|valkyrie|paladin/.test(name) && !name.includes('unholy');
  const trim =
    royal || radiant ? brass : frosty ? 0x9ceaff : wild ? 0x91ba41 : type === 'undead' ? bone : steel;
  const accent = frosty
    ? 0x47d8ff
    : wild
      ? 0x6eb143
      : /void|shadow|abyss|dark/.test(name)
        ? 0xb468ff
        : [0xd44250, 0x32b8aa, 0xe08334, 0x8961cf, 0x316fc9, 0xb22b61][style];
  detail(group, (add) => {
    const stone = (...p) => add('stone', ...p);
    const spike = (...p) => add('cone', ...p);
    const panel = (...p) => add('box', ...p);
    const jewel = (...p) => add('gem', ...p);
    if (type === 'golem') {
      // Broken stone crest, crystalline knuckles and orbiting collar.
      for (let j = -layers; j <= layers; j++) {
        const x = j * 0.26;
        jewel(
          j % 2 ? accent : trim,
          x,
          2.19 - Math.abs(x) * 0.3,
          0,
          0.42,
          height + 0.48 - Math.abs(x) * 0.46,
          0.48,
          -x * 0.69,
        );
      }
      for (const s of sides) {
        stone(ink, s * 1.12, 0.87, 0.03, breadth + 0.32, 0.77, 0.93);
        for (let j = -1; j <= 1; j++)
          jewel(trim, s * 1.12 + j * 0.18, 0.74, 0.43, 0.2, 0.31 + 0.06 * style, 0.22);
        for (let j = 0; j < crest + 3; j++) {
          const a = ((j + 1) * Math.PI) / (crest + 4);
          stone(
            j % 2 ? trim : accent,
            s * 0.59 * Math.sin(a),
            1.43 + 0.56 * Math.cos(a),
            0.79,
            0.18,
            0.22,
            0.2,
          );
        }
      }
      return;
    }
    for (const s of sides) {
      // Overlapping scales, tasseled cuffs and shoulder clasps.
      for (let j = 0; j < layers; j++) {
        const w = breadth - 0.055 * j;
        stone(j % 2 ? ink : trim, s * (0.49 + 0.026 * j), 1.48 - 0.116 * j, 0, w, 0.31, w + 0.08, s * 0.18);
      }
      jewel(accent, s * 0.53, 1.45, breadth * 0.48, 0.16, 0.23, 0.13);
      stone(hide, s * 0.49, 0.75, 0.025, 0.29, 0.27, 0.32);
      panel(trim, s * 0.18, 0.37, 0.15, 0.22, 0.1 + 0.027 * style, 0.09);
      if (type === 'demon' || /horned|fiend|devourer/.test(name)) {
        spike(ink, s * 0.34, 2.21, -0.06, 0.28, height + 0.3, 0.3, -s * 0.44, 0, -0.39);
        for (let i = 0; i < layers; i++)
          spike(accent, s * (0.64 + 0.11 * i), 1.6 - 0.1 * i, 0, 0.18, 0.54, 0.24, -s * (0.72 + i * 0.25));
      } else if (type === 'goblin') {
        spike(bone, s * 0.14, 1.73, 0.29, 0.09, 0.2 + height * 0.12, 0.1, -s * 0.25);
        stone(hide, s * 0.29, 1.81, 0.04, 0.14, 0.37, 0.46);
      } else if (type === 'undead') {
        for (let j = 0; j < layers; j++)
          jewel(accent, s * (0.12 + j * 0.102), 0.79, -0.2, 0.21, height, 0.19, s * 0.18);
        for (let j = 0; j < 2; j++) panel(bone, s * (0.04 + j * 0.075), 1.69, 0.265, 0.054, 0.1, 0.045);
      } else if (type === 'knight') {
        panel(trim, s * 0.22, 1.79, 0.29, 0.11, 0.35, 0.11, -s * 0.31);
        spike(brass, s * 0.29, 2.12, -0.06, 0.17, height * 0.7, 0.16, -s * 0.7);
      } else if (type === 'wizard') {
        jewel(trim, s * 0.33, 1.95, -0.01, 0.12, 0.23 + height * 0.27, 0.12);
        panel(ink, s * 0.19, 1.18, 0.24, 0.09, 0.71, 0.09, -s * 0.31);
      } else if (/pirate|captain|mate/.test(name)) {
        stone(ink, s * 0.23, 2.16, 0, 0.64, 0.43, 0.73, -s * 0.4);
        add('drum', brass, s * 0.3, 1.73, 0.03, 0.11, 0.18, 0.11);
      } else if (/thief|bandit|assassin|rogue/.test(name)) {
        panel(ink, 0, 1.73, 0.25, 0.53, 0.2, 0.12);
        stone(accent, s * 0.25, 2.04, -0.17, 0.29, 0.27, 0.64);
      } else {
        stone(style % 2 ? hide : ink, s * 0.24, 1.99, -0.07, 0.22, 0.27 + height * 0.3, 0.51);
      }
    }
    if (radiant || /angel|fairy/.test(name)) {
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5;
        panel(brass, 0.39 * Math.cos(a), 2.76, 0.39 * Math.sin(a), 0.27, 0.067, 0.063, 0, -a + Math.PI / 2);
      }
      for (const s of sides)
        for (let j = 0; j < 4; j++)
          stone(bone, s * (0.61 + j * 0.14), 1.26 + j * 0.18, -0.41, 0.36, 0.87, 0.18, -s * 0.72);
    }
    if (type === 'wizard' || type === 'demon' || wild || frosty) {
      for (let j = 0; j <= crest; j++) {
        const a = (j - crest / 2) * 0.36;
        jewel(
          j % 2 ? accent : trim,
          0.39 * Math.sin(a),
          2.06 + 0.41 * Math.cos(a),
          -0.12,
          0.13,
          height * 0.59,
          0.16,
          -a,
        );
      }
    } else if (!royal) {
      for (let j = 0; j <= crest; j++) {
        const a = (j - crest / 2) * 0.36;
        stone(
          j % 2 ? ink : accent,
          0,
          2.14 + height * 0.47 * Math.cos(a),
          -0.16 + 0.46 * Math.sin(a),
          0.21,
          0.22 + 0.18 * height,
          0.28,
          a,
          0,
          a,
        );
      }
    }
    if (/shade|phantom|specter|wraith/.test(name)) {
      for (const side of sides) {
        jewel(accent, side * 0.25, 1.95, -0.32, 0.24, 0.76, 0.33, -side * 0.41);
        jewel(ink, side * 0.36, 1.69, -0.33, 0.17, 0.67, 0.24, -side * 0.55);
      }
    }
    if (/bloater|plague/.test(name)) {
      for (const side of sides) stone(0xaccf44, side * 0.32, 1.07, 0.18, 0.43, 0.56, 0.46);
    }
    const count = 3 + style;
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count;
      jewel(trim, 0.154 * Math.sin(a), 1.21 + 0.17 * Math.cos(a), 0.306, 0.083, 0.13, 0.082, -a);
    }
    if (type === 'wizard') {
      for (const s of sides)
        spike(trim, 0.5 + s * 0.13, 1.92, 0.35, 0.1, 0.25 + height * 0.27, 0.12, -s * 0.42);
    }
    if (/farmer|bard|pirate|bandit|thief/.test(name)) {
      stone(hide, 0.28, 0.85, 0.24, 0.35, 0.3, 0.23);
      panel(brass, 0.28, 0.88, 0.36, 0.08, 0.08, 0.04);
    }
  });
}
