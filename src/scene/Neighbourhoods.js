import { detail } from './Art.js';
import { villagers } from '../data/VillageDialogue.js';
import { villageHomes } from './VillageHomes.js';
import { routes } from './VillageRoutes.js';

// Each lane runs between two front doors. Extra waypoints skirt gardens,
// counters and the tide pool before joining the station patrol.
const east = Math.PI / 2,
  west = -east,
  north = Math.PI;
const lanes = [
  [
    'Starlight Row',
    east,
    [
      'astrology',
      -4.6,
      -12,
      [
        [0, -12],
        [0, -19],
        [0, -22.4],
        [-2.7, -23.5],
      ],
    ],
    [
      'runecrafting',
      -4.6,
      -7.6,
      [
        [-2.45, -13.9],
        [-5.9, -14.6],
      ],
    ],
  ],
  [
    'Bell Lane',
    west,
    [
      'prayer',
      4.6,
      -12,
      [
        [2.6, -13.1],
        [5.9, -14.6],
      ],
    ],
    [
      'smithing',
      4.6,
      -7.6,
      [
        [2.4, -3],
        [3, 0],
        [6.9, 2.1],
      ],
    ],
  ],
  [
    'Orchard End',
    east,
    [
      'agility',
      -28.1,
      1.3,
      [
        [-26, -2],
        [-28.1, -2],
      ],
    ],
    ['farming', -28.1, 6.1, [[-25.5, 5.8]]],
  ],
  [
    'Driftwood Lane',
    0,
    [
      'fishing',
      -22.9,
      10.9,
      [
        [-19.7, 13.4],
        [-17.6, 16.4],
        [-19, 17.9],
      ],
    ],
    [
      'township',
      -18.6,
      10.6,
      [
        [-15.6, 14.4],
        [-15.2, 18.1],
      ],
    ],
  ],
  [
    'Cider Walk',
    north,
    [
      'firemaking',
      -12.2,
      3.3,
      [
        [-10.4, 1.6],
        [-9.95, 4.6],
      ],
    ],
    [
      'cooking',
      -6.7,
      1.7,
      [
        [-4.3, 0.65],
        [-2.55, 2.2],
      ],
    ],
  ],
  ['Mint Terrace', west, ['summoning', 27.2, 0.2, [[26, -1.45]]], ['herblore', 27.2, 4.75, [[23.3, 4]]]],
  [
    'Weavers Green',
    0,
    [
      'fletching',
      16.7,
      5.6,
      [
        [14, 7.6],
        [11, 7.3],
      ],
    ],
    [
      'crafting',
      21.3,
      6.3,
      [
        [17, 8.8],
        [13.5, 9.9],
        [10, 9.8],
      ],
    ],
  ],
  [
    'Chestnut Close',
    north,
    [
      'thieving',
      -3.9,
      22.7,
      [
        [-5.6, 18.7],
        [-5.7, 16.6],
      ],
    ],
    [
      'bank',
      0.5,
      22.4,
      [
        [-1.4, 17.2],
        [-3.8, 16.2],
      ],
    ],
  ],
  [
    'Laurel Court',
    north,
    [
      'shop',
      5.5,
      20.8,
      [
        [4, 18],
        [4.5, 16.4],
      ],
    ],
    ['combat', 10, 20.3, [[10.5, 17.8]]],
  ],
];

// Attach the counter, clock and shutters to their original pickable stations.
function market(cast) {
  const cedar = 0x9f5935,
    oak = 0x663832,
    ink = 0x303044,
    blue = 0x355578,
    gold = 0xffbd4d;
  const sides = [-1, 1];
  function trim(skill, draw) {
    const station = cast.get(skill).root.parent;
    const meta = station.children.find((m) => m.userData.interact?.skill === skill).userData.interact;
    const mesh = detail(station, draw);
    mesh.userData.interact = meta;
    return mesh;
  }
  trim('shop', (add) => {
    for (let i = -4; i <= 4; i++) {
      add('box', i % 2 ? cedar : 0xb96d3c, i * 0.24, 0.44, 0.571, 0.23, 0.82, 0.06);
      add('gem', gold, i * 0.24, 0.723, 0.62, 0.065, 0.066, 0.04);
    }
    for (const s of sides) {
      add('box', oak, 0, 0.46 + s * 0.361, 0.612, 2.33, 0.12, 0.11);
      add('box', oak, s * 1.07, 0.5, 0.602, 0.14, 0.86, 0.095);
      add('box', cedar, s * 0.84, 1.855, 0, 0.1, 0.71, 0.135, -s * 0.71);
      for (let i = 0; i < 3; i++) add('box', gold, s * 1.03, 1.15 + i * 0.41, 0, 0.176, 0.056, 0.19);
      add('box', oak, s * 1.22, 2.206, 0.1, 0.139, 0.153, 1.91, 0, 0, 0.14);
    }
    add('box', ink, 0, 0.455, 0.638, 0.76, 0.43, 0.071);
    add('box', gold, 0, 0.455, 0.682, 0.227, 0.227, 0.045, Math.PI / 4);
    for (const s of sides) add('gem', gold, s * 0.25, 0.455, 0.675, 0.157, 0.051, 0.065);
  });
  trim('thieving', (add) => {
    for (const s of sides) {
      add('box', oak, s * 0.78, 0.9, 0.65, 0.142, 1.81, 0.178);
      add('box', 0x594062, s * 0.58, 0.83, 0.676, 0.25, 1.52, 0.126);
      add('gem', gold, s * 0.582, 1.23, 0.752, 0.132, 0.262, 0.052);
      add('box', ink, 0, 0.654 + s * 0.44, 0.724, 0.74, 0.082, 0.058);
    }
    add('box', oak, 0, 1.74, 0, 2.13, 0.165, 1.655);
    add('box', ink, 0, 1.478, 0.68, 0.74, 0.312, 0.144);
    for (let i = -1; i <= 1; i++) add('box', 0xffb950, i * 0.173, 1.474, 0.761, 0.125, 0.19, 0.031);
    add('roof', 0x7f4d90, 0, 2.47, 0, 1.38, 0.62, 1.15);
    add('gem', gold, 0, 2.812, 0, 0.191, 0.4, 0.191);
    add('stone', gold, 0.206, 0.65, 0.74, 0.106, 0.106, 0.11);
  });
  trim('bank', (add) => {
    add('box', oak, 0, 0.741, 0.579, 1.64, 0.065, 0.091);
    add('box', ink, 0, 0.536, 0.609, 0.355, 0.355, 0.06, Math.PI / 4);
    add('box', gold, 0, 0.536, 0.653, 0.252, 0.252, 0.041, Math.PI / 4);
    add('gem', ink, 0, 0.536, 0.679, 0.118, 0.17, 0.045);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) add('gem', oak, s * 0.6, 0.218 + i * 0.291, 0.604, 0.062, 0.071, 0.042);
      add('box', oak, 1.41 * s, 1, -0.92, 0.182, 1.98, 0.2);
      add('box', cedar, s * 1.21, 1.664, -0.883, 0.138, 0.79, 0.135, -s * 0.74);
      add('box', gold, s * 0.62, 3.97, -2.15, 0.094, 1.32, 1.225);
    }
    add('roof', 0x40648a, 0, 3.365, -2.15, 2.44, 1.354, 2.318);
    add('box', blue, 0, 3.94, -2.15, 1.19, 1.506, 1.189);
    add('box', oak, 0, 4.588, -2.15, 1.48, 0.135, 1.454);
    add('roof', blue, 0, 5.051, -2.15, 1.752, 0.903, 1.75);
    add('roof', 0xe9f6ff, 0, 5.359, -2.15, 0.766, 0.384, 0.755);
    add('gem', gold, 0, 5.648, -2.15, 0.26, 0.625, 0.266);
    add('drum', gold, 0, 3.97, -1.531, 1.138, 0.114, 1.138, 0, 0, Math.PI / 2);
    add('drum', 0xffefcf, 0, 3.97, -1.466, 0.997, 0.054, 0.997, 0, 0, Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 6;
      add(
        'box',
        ink,
        0.393 * Math.sin(a),
        3.97 + 0.393 * Math.cos(a),
        -1.424,
        0.044,
        i % 3 ? 0.063 : 0.122,
        0.035,
        -a,
      );
    }
    add('gem', gold, 0, 3.97, -1.352, 0.119, 0.119, 0.117);
  });
  function hand(length, z, colour) {
    const mesh = trim('bank', (add) => add('box', colour, 0, length / 2, 0, 0.05, length, 0.028));
    mesh.position.set(0, 3.97, z);
    return mesh;
  }
  const hours = hand(0.242, -1.395, ink),
    minutes = hand(0.352, -1.362, 0x973e3a);
  return (hour) => {
    hours.rotation.z = (-hour * Math.PI) / 6;
    minutes.rotation.z = -hour * Math.PI * 2;
  };
}

export function neighbourhoods(scene, cast, interactables) {
  const clock = market(cast);
  const homes = {};
  for (const [street, yaw, a, b] of lanes) {
    for (const entry of [a, b]) {
      const [skill, x, z, via] = entry;
      const porch = [x + 1.9 * Math.sin(yaw), z + 1.9 * Math.cos(yaw)];
      const station = cast.get(skill).root.parent.position;
      const [dx, dz] = routes[skill][0];
      homes[skill] = {
        street,
        x,
        z,
        yaw,
        porch,
        guest: entry === a,
        partner: (entry === a ? b : a)[0],
        work: [porch, ...via, [station.x + dx, station.z + dz]],
      };
    }
  }
  const animate = villageHomes(scene, homes);
  detail(scene, (add) => {
    function paving(a, b, width) {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        n = Math.ceil(Math.hypot(dx, dz) / 0.68);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        add(
          'drum',
          i % 2 ? 0xcda67b : 0xe4c49b,
          a[0] + dx * u,
          0.064 + (i % 3) * 0.004,
          a[1] + dz * u,
          width,
          0.069,
          0.86,
          0,
          Math.atan2(dx, dz),
        );
      }
    }
    for (const [skill, home] of Object.entries(homes)) {
      const { root, street, porch, work } = home;
      const meta = {
        kind: 'zone',
        skill,
        npc: skill,
        label: villagers[skill].name + '’s cottage',
        sub: street + ' • Knock on the door',
      };
      root.traverse((m) => {
        if (m.isMesh) m.userData.interact = meta;
      });
      interactables.push(root);
      home.visit = [porch, homes[home.partner].porch];
      if (home.guest) paving(...home.visit, 1.05);
      for (let i = 1; i < work.length; i++) {
        if ((skill === 'astrology' && i > 1) || (skill === 'fishing' && i > 2)) break;
        paving(work[i - 1], work[i], 0.69);
      }
    }
  });
  return {
    homes,
    animate(t, env) {
      clock(env?.hour ?? 10.16);
      animate(t, env);
    },
  };
}
