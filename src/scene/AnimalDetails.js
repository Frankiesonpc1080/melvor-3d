import { detail } from './Art.js';

const bone = 0xffe8bd,
  ink = 0x242237,
  amber = 0xffba41,
  coral = 0xe84945,
  frost = 0x9ae7ff;
const sides = [-1, 1];

export function animalDetails(g, type, monster) {
  const name = monster.name.toLowerCase();
  const has = (re) => re.test(name);
  const seed = Array.from(name).reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 0);
  const accent = has(/ice|frozen|spectral|blue|sea/)
    ? frost
    : has(/poison|toxic|green|tangled/)
      ? 0x8edf50
      : has(/fire|red|crimson|burn|evil/)
        ? coral
        : has(/king|queen|elder|malcs|guardian/)
          ? amber
          : has(/abyss|void|shadow|purple/)
            ? 0xc586ff
            : bone;
  const spread = 0.26 + (seed % 17) * 0.045;
  const length = 0.54 + ((seed >>> 5) % 13) * 0.06;
  const count = 3 + ((seed >>> 10) % 5);
  detail(g, (add) => {
    const oval = (...p) => add('stone', ...p);
    const spike = (...p) => add('cone', ...p);
    const scale = (...p) => add('gem', ...p);
    function eye(x, y, z, w) {
      oval(bone, x, y, z, w, w, w);
      oval(ink, x, y, z + w * 0.42, w * 0.41, w * 0.65, w * 0.3);
    }
    function crown(y, z, r) {
      add('drum', amber, 0, y, z, r * 2, 0.11, r * 2);
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * Math.PI) / count;
        scale(amber, r * Math.cos(a), y + 0.12, z + r * Math.sin(a), 0.18, 0.46 * length, 0.21);
      }
    }
    switch (type) {
      case 'dragon':
        for (const s of sides) {
          // Cheek fans, swept horns and ribbed belly plates.
          for (let i = 0; i < count; i++) {
            const t = i / (count - 1);
            scale(
              accent,
              s * (0.35 + spread * 0.16),
              2.24 + t * 0.39,
              1.23 - t * 0.25,
              0.22,
              0.69 * length,
              0.16,
              -s * (1.94 - t * 1.6),
              0,
              -0.3,
            );
          }
          spike(
            has(/skeletal/) ? bone : ink,
            s * 0.28,
            2.73,
            1.03,
            0.23,
            0.93 * length,
            0.24,
            -s * spread,
            0,
            -0.45,
          );
          if (has(/greater|elder|malcs/)) oval(amber, s * 0.47, 1.51, 0.58, 0.55, 0.43, 0.62);
          if (has(/skeletal/))
            for (let i = 0; i < 5; i++) oval(bone, s * 0.58, 1.14, 0.47 - i * 0.26, 0.13, 0.87, 0.13);
        }
        for (let i = 0; i < 4; i++) scale(accent, 0, 1.01 + i * 0.19, 0.94, 0.69 - i * 0.06, 0.44, 0.11);
        if (has(/malcs/)) crown(2.64, 1.25, 0.24);
        break;
      case 'bird':
        for (const s of sides) {
          for (let i = 0; i < count; i++)
            oval(
              i % 2 ? accent : has(/phoenix/) ? coral : 0xd2aa81,
              s * (0.34 + 0.032 * i),
              0.55 + i * 0.036,
              -i * 0.083,
              0.13,
              0.29,
              0.63 * length,
              0,
              -s * spread * 0.45,
              0.36,
            );
          if (has(/griffin|phoenix|mutating/)) spike(amber, s * 0.13, 1.21, 0.3, 0.16, 0.61, 0.21, -s * 0.48);
        }
        if (has(/mumma/)) crown(1.18, 0.32, 0.18);
        if (has(/seagull/)) spike(amber, 0, 0.87, 0.67, 0.18, 0.48, 0.18, 0, 0, Math.PI / 2);
        if (has(/cockatrice|kongamato|razortalon|swooper/)) {
          for (const s of sides)
            for (let j = 0; j < 5; j++)
              scale(
                j % 2 ? ink : accent,
                s * (0.583 + j * 0.172),
                0.757 + j * 0.051,
                -0.186 - j * 0.122,
                0.417,
                0.127,
                1.114 - j * 0.092,
                0,
                -s * 0.536,
                0.093,
              );
          for (let j = 0; j < 5; j++)
            scale(
              accent,
              0,
              1.184 + j * 0.047,
              0.302 - j * 0.098,
              0.115,
              0.446 - j * 0.032,
              0.163,
              0,
              0,
              -0.434,
            );
        }
        if (name === 'chick') oval(amber, 0, 0.96, 0.29, 0.48, 0.53, 0.44);
        break;
      case 'beast':
        if (has(/croc/)) {
          for (let j = 0; j < 2; j++)
            oval(j ? 0x4f814d : 0xa0b983, 0, 0.885 + j * 0.166, 1.268, 0.73, 0.221, 0.968);
          for (const s of sides) {
            oval(ink, s * 0.129, 1.132, 1.566, 0.068, 0.066, 0.109);
            for (let j = 0; j < 5; j++) {
              spike(bone, s * 0.296, 0.977, 1.069 + j * 0.111, 0.079, 0.146, 0.071, j % 2 ? Math.PI : 0);
              scale(0x9bbe59, s * 0.202, 1.283, 0.374 - 0.213 * j, 0.223, 0.373, 0.227);
            }
          }
        }
        if (has(/monkey/)) {
          oval(0xe1a053, 0, 1.035, 1.027, 0.588, 0.479, 0.317);
          for (const s of sides) {
            oval(amber, s * 0.358, 1.136, 0.728, 0.235, 0.337, 0.151);
            oval(ink, s * 0.347, 1.138, 0.786, 0.144, 0.205, 0.114);
            for (let j = 0; j < 3; j++)
              scale(
                amber,
                s * (0.117 + 0.092 * j),
                1.434 - 0.102 * j,
                0.816,
                0.128,
                0.451,
                0.153,
                -s * 0.497,
              );
          }
        }
        if (has(/toad/))
          for (const s of sides) {
            oval(accent, s * 0.51, 0.51, -0.42, 0.66, 0.76, 0.69);
            oval(amber, s * 0.21, 1.38, 0.86, 0.27, 0.31, 0.33);
          }
        for (const s of sides) {
          if (has(/mammoth/)) {
            spike(bone, s * 0.37, 0.88, 1.33, 0.23, 0.89, 0.21, -s * 0.27, 0, 0.76);
            oval(0x79685d, s * 0.42, 1.15, 0.69, 0.47, 0.64, 0.34);
          } else if (has(/bear|cow|toad/)) {
            oval(accent, s * 0.32, 1.3, 0.8, 0.43, 0.29, 0.2, -s * spread);
            for (let i = 0; i < count; i++)
              oval(ink, s * 0.48, 0.89 + 0.14 * Math.sin(i), 0.39 - i * 0.14, 0.13, 0.29, 0.22);
          } else if (has(/cerberus/)) {
            oval(ink, s * 0.57, 1.12, 0.8, 0.64, 0.66, 0.71);
            eye(s * 0.62, 1.23, 1.09, 0.17);
            spike(coral, s * 0.64, 1.5, 0.71, 0.27, 0.52, 0.22, -s * 0.32);
          } else {
            for (let i = 0; i < count; i++)
              spike(
                i % 2 ? ink : accent,
                s * (0.28 + spread * 0.17),
                1.28 - i * 0.04,
                0.48 - i * 0.16,
                0.23,
                length * (0.73 - i * 0.052),
                0.28,
                -s * spread,
                0,
                -0.54,
              );
            spike(bone, s * 0.18, 0.85, 1.14, 0.12, 0.36, 0.13, Math.PI);
          }
          if (has(/pegasus|manticore/))
            for (let j = 0; j < 5; j++)
              oval(
                accent,
                s * (0.71 + j * 0.13),
                1.42 - j * 0.08,
                0.22 - j * 0.17,
                0.36,
                1.49,
                0.52,
                -s * 0.84,
              );
        }
        if (has(/mammoth/))
          for (let i = 0; i < 6; i++)
            oval(0x806257, 0, 1.14 - i * 0.133, 1.22 + i * i * 0.012, 0.35 - i * 0.023, 0.3, 0.31);
        if (has(/cow/)) add('drum', amber, 0, 0.66, 0.72, 0.26, 0.27, 0.23);
        break;
      case 'spider':
        if (has(/queen|king/)) crown(1.37, -0.57, 0.44);
        for (const s of sides) {
          for (let j = 0; j < count; j++) {
            const a = -1.1 + (2.2 * j) / (count - 1);
            spike(
              accent,
              s * 0.47 * Math.cos(a),
              1.08 + 0.16 * Math.cos(a),
              -0.57 + 0.51 * Math.sin(a),
              0.22,
              length * 0.54,
              0.24,
              -s * spread,
              0,
              a,
            );
          }
          for (let i = 0; i < 3; i++)
            oval(
              has(/scouter/) ? frost : coral,
              s * (0.14 + i * 0.109),
              0.94 - i * 0.06,
              0.5,
              0.13,
              0.12,
              0.13,
            );
          if (has(/basher|enforcer/)) oval(amber, s * 1.13, 0.88, 0.48, 0.51, 0.53, 0.51);
        }
        break;
      case 'bat':
        for (const s of sides) {
          if (has(/moth/)) {
            oval(accent, s * 0.68, 1, 0.08, 0.95, 1.24, 0.19, -s * 0.64);
            oval(ink, s * 0.74, 1, 0.16, 0.41, 0.54, 0.17);
          }
          for (let j = 0; j < count; j++)
            scale(
              accent,
              s * (0.34 + j * 0.052),
              1.28 - j * 0.081,
              0.11,
              0.13,
              0.48 * length,
              0.15,
              -s * spread,
            );
          spike(accent, s * 0.19, 1.75, 0.21, 0.14, 0.66 * length, 0.13, -s * spread);
        }
        break;
      case 'eye':
        for (let j = 0; j < count; j++) {
          const a = (j * Math.PI * 2) / count + spread,
            r = 0.86 + 0.17 * length;
          const x = Math.sin(a) * r,
            y = 1.35 + Math.cos(a) * r;
          if (has(/many|lots|eyes|superior/)) eye(x, y, 0.38, 0.41 * length);
          else scale(accent, x, y, 0.19, 0.36, 0.77 * length, 0.39, -a);
        }
        break;
      case 'slime':
        for (let j = 0; j < count; j++) {
          const a = (j * 2 * Math.PI) / count;
          const r = 0.46 + 0.25 * spread;
          oval(accent, r * Math.cos(a), 0.89 + 0.17 * Math.sin(a), r * Math.sin(a), 0.32, 0.7 * length, 0.32);
        }
        if (has(/shooter/)) oval(ink, 0, 0.48, 0.89, 0.48, 0.35, 0.51);
        break;
      case 'kraken':
      case 'crab':
        for (const s of sides)
          for (let j = 0; j < count; j++) {
            const a = j * 0.24;
            spike(
              accent,
              s * (0.24 + spread * 0.21),
              type === 'kraken' ? 2.11 - 0.14 * j : 0.96 - 0.045 * j,
              -a * 0.44,
              0.23,
              length * 0.64,
              0.23,
              -s * spread,
              0,
              -a,
            );
          }
        break;
      case 'snake':
        for (const s of sides) {
          for (let j = 0; j < count; j++)
            scale(
              accent,
              -0.16 + s * (0.38 + spread * 0.12),
              1.99 - j * 0.13,
              0.18,
              0.21,
              0.59 * length,
              0.22,
              -s * (1.21 + j * 0.19),
            );
          if (has(/hydra/)) {
            oval(frost, -0.16 + s * 0.67, 1.52, 0.06, 0.64, 1.14, 0.58, -s * 0.48);
            oval(frost, -0.16 + s * 0.88, 1.95, 0.21, 0.64, 0.51, 0.82);
            eye(-0.16 + s * 0.94, 2.06, 0.54, 0.17);
          }
        }
        break;
      case 'plant':
        for (let j = 0; j < count; j++) {
          const a = (j * 2 * Math.PI) / count + spread;
          oval(accent, 0.75 * Math.sin(a), 1.68 + 0.75 * Math.cos(a), -0.12, 0.39, 0.99 * length, 0.21, -a);
        }
        for (const s of sides) spike(bone, s * 0.15, 1.45, 0.58, 0.09, 0.24, 0.08, Math.PI);
        break;
    }
  });
}
