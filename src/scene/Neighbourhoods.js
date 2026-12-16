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

export function neighbourhoods(scene, cast, interactables) {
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
  return { homes, animate };
}
