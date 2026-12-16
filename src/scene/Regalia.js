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
    if (/pirate|first mate|sailor/.test(name)) {
      panel(0xaa3249, 0, 2.031, 0, 0.742, 0.115, 0.573);
      for (const s of sides) {
        panel(ink, s * 0.206, 2.259, 0.237, 0.515, 0.293, 0.175, -s * 0.342);
        panel(brass, s * 0.204, 2.387, 0.312, 0.531, 0.048, 0.052, -s * 0.342);
      }
      stone(bone, 0, 2.244, 0.353, 0.211, 0.218, 0.087);
      for (const s of sides) stone(ink, s * 0.032, 2.245, 0.396, 0.053, 0.058, 0.027);
    } else if (name.includes('plague doctor')) {
      for (const s of sides) {
        stone(brass, s * 0.113, 1.86, 0.281, 0.21, 0.21, 0.127);
        stone(ink, s * 0.113, 1.86, 0.331, 0.162, 0.166, 0.089);
        jewel(0x83c4af, s * 0.126, 1.883, 0.382, 0.072, 0.065, 0.026);
      }
      spike(bone, 0, 1.682, 0.504, 0.309, 0.573, 0.297, 0, 0, 1.91);
      add('drum', ink, 0, 2.23, 0, 0.657, 0.336, 0.654);
    } else if (/bard/.test(name)) {
      stone(hide, -0.489, 0.84, 0.31, 0.642, 0.726, 0.253);
      stone(brass, -0.489, 0.84, 0.436, 0.442, 0.53, 0.053);
      stone(ink, -0.489, 0.882, 0.469, 0.166, 0.161, 0.037);
      panel(hide, -0.59, 1.31, 0.368, 0.121, 0.73, 0.123, 0.2);
      for (const s of sides) panel(bone, -0.544 + s * 0.023, 1.096, 0.497, 0.014, 0.91, 0.016, 0.2);
    } else if (/vampire|banshee/.test(name)) {
      for (const s of sides) {
        spike(bone, s * 0.077, 1.672, 0.274, 0.066, 0.155, 0.055, Math.PI);
        jewel(0xa62348, s * 0.278, 1.628, -0.204, 0.308, 0.941, 0.231, -s * 0.311);
        panel(ink, s * 0.171, 1.032, -0.364, 0.351, 1.32, 0.092, 0, 0, -0.25);
      }
    } else if (/mummy/.test(name)) {
      for (let j = 0; j < 9; j++)
        panel(
          j % 2 ? bone : 0xdebc8e,
          0,
          0.991 + j * 0.091,
          0.278,
          j > 6 ? 0.472 : 0.706,
          0.111,
          0.083,
          j % 2 ? 0.132 : -0.145,
        );
    } else if (/merman|mermaid|siren|nagaia/.test(name)) {
      for (const s of sides) {
        for (let i = 0; i < 4; i++) {
          jewel(
            i % 2 ? 0x42c8ab : 0x95e5ed,
            s * 0.326,
            1.697 + i * 0.096,
            -0.083,
            0.164,
            0.49,
            0.168,
            -s * (1.615 - i * 0.336),
          );
          jewel(0x349b93, s * 0.161, 0.37 + 0.109 * i, 0.145, 0.22, 0.222, 0.134);
        }
      }
    } else if (/blind/.test(name)) {
      panel(0xa12e48, 0, 1.861, 0.303, 0.562, 0.136, 0.077, -0.032);
      for (const s of sides) panel(0xcc4860, s * 0.144, 1.725, -0.249, 0.117, 0.501, 0.094, s * 0.363);
    } else if (/crystal/.test(name)) {
      for (const s of sides)
        for (let j = 0; j < 4; j++)
          jewel(
            j % 2 ? 0x9778d4 : 0x8fe1ff,
            s * (0.48 + 0.091 * j),
            1.67 - 0.071 * j,
            -0.131,
            0.213,
            0.74 + 0.12 * j,
            0.164,
            -s * (0.087 + 0.304 * j),
          );
    } else if (/eldritch|void|xon|herald/.test(name)) {
      const rings = name.includes('phase 3') ? 3 : name.includes('phase 2') ? 2 : 1;
      for (let j = 0; j < rings; j++)
        for (let i = 0; i < 9; i++) {
          const a = ((i + 0.42 * j) * Math.PI * 2) / 9;
          const r = 0.67 + j * 0.19;
          jewel(
            i % 2 ? 0xb188f0 : trim,
            Math.sin(a) * r,
            1.924 + Math.cos(a) * r,
            -0.532,
            0.125,
            0.288,
            0.146,
            -a,
          );
        }
    }
  });
}
