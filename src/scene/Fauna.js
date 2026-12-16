import * as T from 'three';
import { detail } from './Art.js';

const charcoal = 0x222338,
  bone = 0xffeac0,
  amber = 0xffab32;
const sides = [-1, 1];

// Paired, ridged membranes with scalloped trailing edges.
export function wings(parent, color, y, size) {
  for (const side of sides) {
    const pivot = parent.userData.bindPart(side, y, 0, 'wing');
    const origin = pivot.userData.origin;
    const vertices = [],
      colors = [];
    const shoulder = [0.26, 0.08, 0.29],
      wrist = [1.14, 1.01, 0.19];
    const edge = [
      [2.25, 0.64, -0.44],
      [1.76, 0.47, -0.36],
      [1.69, 0.26, -0.98],
      [1.31, 0.26, -0.69],
      [1.09, 0.05, -1.15],
      [0.77, 0.13, -0.82],
      [0.39, 0.05, -0.91],
      shoulder,
    ];
    for (let i = 1; i < edge.length; i++) {
      const tint = new T.Color(color).multiplyScalar(i % 2 ? 0.56 : 0.86);
      for (const [x, h, z] of [wrist, edge[i - 1], edge[i]]) {
        vertices.push(x * side * size - origin.x, h * size + y - origin.y, z * size - origin.z);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
    for (const [a, b] of [
      [shoulder, wrist],
      [wrist, edge[0]],
      [wrist, edge[2]],
      [wrist, edge[4]],
    ]) {
      const pts = [a, b].map(([x, h, z]) =>
        new T.Vector3(x * side * size, h * size + y, z * size).sub(origin),
      );
      const line = new T.LineCurve3(...pts);
      pivot.add(
        new T.Mesh(
          new T.TubeGeometry(line, 1, 0.038 * size, 5),
          new T.MeshStandardMaterial({ color: charcoal }),
        ),
      );
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    pivot.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })));
  }
}
// A category such as "magic" says little about a monster's silhouette.
// Bind unusual bodies to the closest existing set of animated joints.
const profiles = [
  [/^possessed barrel$/, 'barrel', 'plant'],
  [/^fake door$/, 'door', 'plant'],
  [/^magic mirror$/, 'mirror', 'eye'],
  [/^zombie hand$/, 'hand', 'snake'],
  [/willow|maple|oak|mahogany|teak|tree giant|tree spirit|illusive roots|treant/, 'tree', 'plant'],
  [/jellyfish/, 'jelly', 'kraken'],
  [/whispering manta/, 'manta', 'bird'],
  [/tortoise/, 'turtle', 'beast'],
  [/mantis|toxic swarm/, 'insect', 'bird'],
  [/scarecrow/, 'straw', 'plant'],
  [/^(wet|moist|sweaty) monster$/, 'droplet', 'slime'],
];

export function specialFauna(parent, name, color) {
  const match = profiles.find(([pattern]) => pattern.test(name));
  if (!match) return false;
  const [, body, rig] = match;
  parent.userData.kind = rig;
  const darkWood = 0x63372b,
    wood = 0xa35d3c,
    honey = 0xe3954b,
    fern = 0x508150,
    glow = 0x85e9d9;
  detail(parent, (add) => {
    const oval = (...args) => add('stone', ...args);
    const box = (...args) => add('box', ...args);
    const gem = (...args) => add('gem', ...args);
    const eye = (x, y, z, w, tint = amber) => {
      oval(charcoal, x, y, z, w * 1.3, w * 1.34, w);
      oval(tint, x, y, z + w * 0.28, w, w * 1.08, w * 0.7);
      oval(charcoal, x, y, z + w * 0.61, w * 0.37, w * 0.69, w * 0.15);
      oval(bone, x + w * 0.101, y + w * 0.21, z + w * 0.69, w * 0.2, w * 0.2, w * 0.13);
    };
    const radial = (n, fn) => {
      for (let i = 0; i < n; i++) {
        const a = (i * Math.PI * 2) / n;
        fn(Math.sin(a), Math.cos(a), a, i);
      }
    };
    switch (body) {
      case 'barrel':
        radial(12, (x, z, a, i) => {
          box(i % 2 ? wood : honey, 0.574 * x, 1.056, 0.574 * z, 0.301, 1.777, 0.105, 0, a);
          for (const y of [0.458, 1.617]) oval(amber, 0.673 * x, y, 0.673 * z, 0.051, 0.061, 0.061);
        });
        for (const y of [0.23, 0.451, 1.617, 1.898]) add('drum', charcoal, 0, y, 0, 1.31, 0.115, 1.31);
        add('drum', darkWood, 0, 1.957, 0, 1.141, 0.081, 1.141);
        for (const s of sides) eye(s * 0.225, 1.31, 0.609, 0.219);
        box(charcoal, 0, 0.961, 0.629, 0.75, 0.23, 0.116);
        for (let i = -2; i <= 2; i++)
          add(
            'cone',
            bone,
            0.145 * i,
            i % 2 ? 0.912 : 1.026,
            0.686,
            0.146,
            0.169,
            0.122,
            i % 2 ? 0 : Math.PI,
          );
        break;
      case 'door':
        for (let j = -2; j <= 2; j++) {
          const y = 2.31 - 0.086 * j * j;
          box(j % 2 ? wood : darkWood, j * 0.286, y * 0.5, 0, 0.278, y, 0.227);
          box(honey, j * 0.286, y, 0.019, 0.29, 0.118, 0.27, -0.307 * j);
        }
        for (const y of [0.45, 1.71]) {
          box(charcoal, 0, y, 0.135, 1.526, 0.132, 0.09);
          for (const s of sides) oval(amber, s * 0.601, y, 0.196, 0.076, 0.075, 0.051);
        }
        box(amber, 0, 1.238, 0.16, 0.482, 0.646, 0.109);
        oval(charcoal, 0, 1.32, 0.24, 0.293, 0.297, 0.082);
        box(charcoal, 0, 1.133, 0.242, 0.141, 0.247, 0.053);
        eye(0, 1.332, 0.256, 0.16, glow);
        oval(amber, -0.506, 1.047, 0.234, 0.262, 0.262, 0.294);
        break;
      case 'mirror':
        oval(0x476c98, 0, 1.393, 0, 1.55, 2.09, 0.232);
        radial(20, (x, y, a, i) => {
          box(
            i % 2 ? amber : honey,
            0.769 * x,
            1.393 + 1.054 * y,
            0.022,
            0.407,
            0.152,
            0.25,
            -Math.atan2(1.054 * x, 0.769 * y),
          );
          if (i % 5 === 0) gem(glow, 0.769 * x, 1.393 + 1.054 * y, 0.189, 0.294, 0.408, 0.172, -a);
        });
        for (const s of sides) {
          box(honey, s * 0.527, 0.429, 0, 0.119, 0.814, 0.174, -s * 0.374);
          box(amber, s * 0.674, 0.072, 0, 0.224, 0.109, 0.561);
        }
        for (let j = 0; j < 3; j++) box(glow, -0.401 + 0.171 * j, 1.83, 0.124, 0.042, 0.493, 0.025, -0.663);
        oval(charcoal, 0, 1.354, 0.355, 0.77, 0.66, 0.605);
        eye(0, 1.354, 0.659, 0.493, glow);
        break;
      case 'hand':
        add('drum', 0x3b6953, 0, 0.46, 0, 0.706, 0.81, 0.528);
        for (let i = 0; i < 3; i++)
          add('drum', bone, 0, 0.379 + i * 0.128, 0, 0.756, 0.086, 0.587, -0.083 + i * 0.082);
        oval(fern, 0, 1.144, 0, 1.153, 1.213, 0.573);
        for (let i = -2; i <= 1; i++) {
          const x = (i + 0.5) * 0.254,
            y = 1.875 - 0.098 * Math.abs(i);
          oval(fern, x, y - 0.25, 0.084, 0.26, 0.723, 0.299, 0.03 - i * 0.09);
          oval(0x78a160, x, y + 0.127, 0.21, 0.242, 0.483, 0.256, 0, 0, 0.673);
          gem(bone, x, y + 0.238, 0.343, 0.157, 0.213, 0.099);
        }
        oval(fern, 0.588, 1.193, 0.125, 0.312, 0.78, 0.352, -0.699);
        eye(0, 1.171, 0.271, 0.258);
        break;
      case 'tree': {
        const willow = name.includes('willow'),
          roots = name.includes('roots');
        const leaf = name.includes('maple')
          ? 0xcb4937
          : name.includes('teak')
            ? 0xc78e38
            : name.includes('mahogany')
              ? 0x8f3940
              : name.includes('spirit')
                ? 0x6ab2a3
                : fern;
        const count = roots
          ? 4
          : willow
            ? 10
            : name.includes('giant')
              ? 9
              : name.includes('teak')
                ? 5
                : name.includes('maple')
                  ? 6
                  : name.includes('oak')
                    ? 7
                    : 8;
        add('drum', darkWood, 0, 1.043, 0, 1.025, 1.834, 0.947);
        radial(count, (x, z, a, i) => {
          oval(i % 2 ? darkWood : wood, x * 0.403, 1, z * 0.393, 0.295, 1.864, 0.281);
          oval(wood, 0.619 * x, 0.3, 0.619 * z, 0.33, 0.994, 0.304, 0, a, 1.168);
          oval(wood, 0.691 * x, 1.994, 0.691 * z, 0.341, 1.038, 0.307, 0, a, 0.79);
          if (roots) return;
          const y = 2.41 + 0.215 * Math.sin(i * 4);
          oval(i % 2 ? leaf : 0x6c883a, 0.722 * x, y, 0.722 * z, 1.078, 0.977, 1.172);
          if (willow) oval(leaf, 1.07 * x, 1.89, 1.07 * z, 0.268, 1.64, 0.268);
          else gem(i % 2 ? honey : leaf, x * 0.792, y + 0.422, z * 0.792, 0.356, 0.549, 0.418, -x * 0.457);
        });
        for (const s of sides) {
          eye(s * 0.213, 1.335, 0.474, 0.161, glow);
          oval(darkWood, s * 0.22, 1.486, 0.514, 0.476, 0.132, 0.181, s * 0.349);
        }
        oval(charcoal, 0, 1.024, 0.503, 0.381, 0.18, 0.142);
        if (name.includes('mahogany')) {
          for (const s of sides) {
            oval(honey, s * .531, 1.558, .192, .433, .223, .49);
            for (let j=0; j<3; j++)
              gem(honey, s * (.61 + .147*j), 1.986-.121*j, .478, .143,.529,.195, s*.273);
          }
        } else if (name.includes('treant')) {
          for (let j=0;j<6;j++) {
            const side = j%2 ? 1 : -1;
            const x = side*(.414+.053*Math.sin(j)), y=.78+.159*j;
            oval(0xd87a43,x,y,.315,.501,.144,.472);
            oval(bone,x,y-.05,.316,.476,.101,.467);
          }
        }
        break;
      }
      case 'jelly':
        oval(0x8f66c8, 0, 1.562, 0, 1.92, 1.225, 1.941);
        oval(0xd4a2dd, 0, 1.798, 0, 1.585, 0.771, 1.584);
        radial(8, (x, z, a, i) => {
          oval(glow, x * 0.73, 1.278, z * 0.73, 0.484, 0.319, 0.458);
          for (let j = 0; j < 6; j++) {
            const r = 0.454 + 0.054 * j;
            oval(j % 2 ? glow : 0xb277d4, r * x, 0.993 - 0.155 * j, r * z, 0.123, 0.298, 0.162);
          }
        });
        for (const s of sides) eye(s * 0.246, 1.602, 0.874, 0.185, glow);
        break;
      case 'manta':
        oval(0x376c95, 0, 1.081, 0, 1.135, 0.558, 1.568);
        for (const s of sides) {
          for (let j = 0; j < 6; j++) {
            oval(
              j % 2 ? 0x39799f : 0x548faf,
              s * (0.478 + j * 0.197),
              1.107 + j * j * 0.012,
              -0.033 * j * j,
              0.594,
              0.288,
              1.421 - j * 0.153,
              0,
              s * 0.284,
            );
            gem(glow, s * (0.478 + j * 0.197), 1.253 + j * j * 0.012, -0.033 * j * j, 0.171, 0.104, 0.224);
          }
          eye(s * 0.207, 1.221, 0.604, 0.118, glow);
          oval(bone, s * 0.317, 1.049, 0.667, 0.173, 0.21, 0.641, 0, -s * 0.316);
        }
        add('cone', charcoal, 0, 1.093, -1.401, 0.171, 1.73, 0.171, 0, 0, -Math.PI / 2);
        break;
      case 'turtle':
        oval(fern, 0, 0.709, 0, 1.851, 1.167, 2.111);
        add('drum', honey, 0, 0.585, 0, 1.923, 0.142, 2.061);
        radial(8, (x, z, a, i) =>
          oval(i % 2 ? 0x376650 : 0x62864c, x * 0.563, 1.023, z * 0.683, 0.61, 0.424, 0.688),
        );
        oval(0x80a25d, 0, 1, 1.057, 0.768, 0.671, 0.977);
        for (const s of sides) {
          eye(s * 0.237, 1.103, 1.379, 0.123);
          for (const t of sides) oval(fern, s * 0.681, 0.341, t * 0.638, 0.486, 0.634, 0.508, s * 0.424);
        }
        break;
      case 'insect':
        oval(0x48654e, 0, 0.988, 0, 0.748, 0.802, 1.984);
        oval(0x96b849, 0, 1.348, 0.641, 0.893, 0.694, 0.593);
        for (const s of sides) {
          eye(s * 0.209, 1.417, 0.867, 0.216, 0xeff036);
          add('drum', charcoal, s * 0.199, 1.893, 0.634, 0.042, 0.776, 0.052, -s * 0.469);
          oval(glow, s * 0.81, 1.189, -0.472, 0.766, 0.086, 1.581, 0, -s * 0.429);
          if (name.includes('mantis')) {
            oval(fern, s * 0.65, 0.976, 0.791, 0.21, 1.231, 0.26, -s * 0.311);
            gem(0xc1c937, s * 0.648, 0.655, 1.131, 0.25, 0.878, 0.266, 0, 0, -0.642);
          } else
            for (let j = 0; j < 3; j++) {
              oval(
                amber,
                s * (0.83 + 0.214 * j),
                1.543 + 0.23 * Math.sin(j * 4),
                -0.46 + j * 0.418,
                0.245,
                0.246,
                0.386,
              );
            }
        }
        break;
      case 'straw':
        add('drum', wood, 0, 1, 0, 0.219, 2.025, 0.219);
        box(wood, 0, 1.292, 0, 2.217, 0.167, 0.153);
        oval(color, 0, 1.073, 0, 0.862, 1.162, 0.802);
        oval(honey, 0, 1.908, 0, 0.934, 0.856, 0.904);
        add('drum', amber, 0, 2.178, 0, 1.373, 0.105, 1.373);
        add('cone', honey, 0, 2.465, 0, 0.872, 0.689, 0.88, 0.168);
        for (const s of sides) {
          eye(s * 0.187, 1.929, 0.396, 0.162);
          for (let j = -2; j <= 2; j++)
            box(amber, s * 1.169, 1.291 + 0.069 * j, 0, 0.421, 0.049, 0.068, s * j * 0.215);
          oval(color, s * 0.609, 1.279, 0, 0.811, 0.42, 0.391);
        }
        break;
      case 'droplet': {
        const strands = name.includes('sweat') ? 7 : name.includes('moist') ? 4 : 2;
        oval(0x3183a5, 0, 0.821, 0, 1.717, 1.566, 1.624);
        add('cone', 0x428cb1, 0, 1.655, 0, 1.364, 1.323, 1.31, -0.146);
        radial(strands, (x, z, a) =>
          oval(glow, x * 0.886, 0.649 + 0.307 * x, z * 0.902, 0.294, 0.477, 0.278),
        );
        for (const s of sides) eye(s * 0.245, 1.082, 0.698, 0.218, glow);
        break;
      }
    }
  });
  return true;
}

export function fauna(parent, name, c) {
  const kind = [
    [/bat\b|\bmoth\b|shadewing|dreadwing/, 'bat'],
    [/eye|gazer/, 'eye'],
    [/goo|slime/, 'slime'],
    [/kraken|octopus|tentacle|tendril/, 'kraken'],
    [/crab|red claw/, 'crab'],
    [/snake|serpent|leech|viper|wurm|basilisk|hydra/, 'snake'],
    [/plant|bloom|thorns|sprig|treant/, 'plant'],
  ].find(([pattern]) => pattern.test(name))?.[1];
  if (!kind) return false;
  parent.userData.kind = kind;
  if (kind === 'bat') wings(parent, c, 1.05, 0.67);
  detail(parent, (add) => {
    const oval = (...p) => add('stone', ...p);
    function eyes(y, z, x, r) {
      for (const s of sides) {
        oval(bone, s * x, y, z, r, r * 1.17, r);
        oval(charcoal, s * x, y, z + 0.39 * r, r * 0.55, r * 0.72, r * 0.43);
      }
    }
    switch (kind) {
      case 'bat':
        oval(charcoal, 0, 0.98, 0, 0.68, 1, 0.61);
        oval(c, 0, 1.4, 0.13, 0.75, 0.59, 0.68);
        eyes(1.44, 0.4, 0.17, 0.18);
        for (const s of sides) {
          add('cone', c, s * 0.23, 1.76, 0.1, 0.28, 0.49, 0.22, -s * 0.32);
          add('cone', bone, s * 0.09, 1.19, 0.4, 0.07, 0.21, 0.07, Math.PI);
        }
        break;
      case 'eye':
        oval(c, 0, 1.35, 0, 1.94, 1.91, 1.92);
        oval(bone, 0, 1.35, 0.48, 1.66, 1.6, 1.16);
        oval(amber, 0, 1.35, 0.93, 0.98, 1, 0.39);
        oval(charcoal, 0, 1.35, 1.09, 0.29, 0.8, 0.2);
        oval(bone, 0.18, 1.57, 1.16, 0.16, 0.16, 0.15);
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5;
          add('cone', charcoal, Math.sin(a), 1.35 + Math.cos(a), 0, 0.28, 0.61, 0.27, -a);
        }
        break;
      case 'slime':
        oval(c, 0, 0.58, 0, 1.72, 1.38, 1.57);
        for (let i = 0; i < 7; i++) oval(c, 0.67 * Math.sin(i), 0.21, 0.67 * Math.cos(i), 0.66, 0.49, 0.6);
        eyes(0.68, 0.69, 0.28, 0.24);
        oval(bone, 0.33, 1.1, 0.31, 0.28, 0.1, 0.16);
        break;
      case 'kraken':
        oval(c, 0, 1.36, 0, 1.7, 2, 1.61);
        eyes(1.46, 0.71, 0.32, 0.39);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          for (let j = 0; j < 6; j++) {
            const r = 0.41 + j * 0.22,
              w = 0.57 - j * 0.067;
            oval(
              c,
              r * Math.sin(a + j * 0.08),
              0.24 + 0.077 * (j - 2.6) ** 2,
              r * Math.cos(a + j * 0.08),
              w,
              w,
              w,
            );
          }
        }
        break;
      case 'crab':
        oval(c, 0, 0.59, 0, 1.71, 0.89, 1.26);
        eyes(1, 0.39, 0.31, 0.26);
        for (const s of sides) {
          for (let i = 0; i < 4; i++)
            add('drum', c, s * 0.88, 0.31, i * 0.32 - 0.48, 0.15, 0.99, 0.14, s * 0.98);
          oval(c, s * 0.96, 0.79, 0.65, 0.66, 0.62, 0.54);
          for (const t of sides) add('cone', c, s * 0.96 + t * 0.18, 1.09, 0.65, 0.25, 0.55, 0.3, -t * 0.21);
        }
        break;
      case 'snake':
        for (let i = 0; i < 19; i++) {
          const a = i * 0.52,
            r = Math.max(0.17, 0.95 - i * 0.052);
          oval(
            i % 4 ? c : amber,
            Math.cos(a) * r,
            0.25 + i * 0.041 + Math.max(0, i - 12) * 0.147,
            Math.sin(a) * r,
            0.62,
            0.56,
            0.66,
          );
        }
        oval(c, -0.16, 1.9, 0.23, 0.92, 0.63, 1);
        for (const s of sides) {
          oval(amber, -0.16 + s * 0.34, 2, 0.48, 0.17, 0.19, 0.17);
          add('cone', bone, -0.16 + s * 0.21, 1.66, 0.56, 0.1, 0.32, 0.1, Math.PI);
        }
        break;
      case 'plant':
        add('drum', 0x31884a, 0, 0.78, 0, 0.24, 1.56, 0.26);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          oval(c, 0.58 * Math.sin(a), 1.68 + 0.58 * Math.cos(a), 0, 0.44, 0.74, 0.29, -a);
          oval(0x68ab3e, 0.38 * Math.sin(a), 0.36, 0.38 * Math.cos(a), 0.42, 1.18, 0.42, -1.18, -a);
        }
        oval(amber, 0, 1.68, 0.16, 1, 1, 0.76);
        eyes(1.72, 0.48, 0.18, 0.2);
    }
  });
  return true;
}
