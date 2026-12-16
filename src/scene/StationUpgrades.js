import { detail } from './Art.js';
import { professions } from '../data/workLevels.js';

// Most anchors are the live station. A few skills target a moving resource,
// a plot, or the anvil rather than the permanent building.
const anchors = {
  woodcutting: [-18, 0.05, 4],
  mining: [17.3, 0, -18.95],
  fishing: [-19, 0.3, 18, -Math.PI / 4],
  smithing: [5.2, 0.05, 4.5],
  farming: [-22, 0.05, 1.2],
  township: [-10, 0.05, 17.7],
};
const oak = 0x69362b,
  cedar = 0xaf5e3a,
  gold = 0xfbb955,
  copper = 0xda7942,
  cream = 0xffe1a1,
  iron = 0x363341,
  slate = 0x5b5c72,
  leaf = 0x559249,
  mint = 0x37afa0,
  sides = [-1, 1],
  pi = Math.PI;

export function upgradeStation(world, id, rank) {
  if (rank < 2) return;
  const [, cloth, trim] = professions[id];
  const mesh = detail(world.scene, (add) => {
    const box = (...args) => add('box', ...args);
    const drum = (c, x, y, z, d, h, roll = 0, pitch = 0) => add('drum', c, x, y, z, d, h, d, roll, 0, pitch);
    const jewel = (c, x, y, z, w, h = w, angle = 0) => add('gem', c, x, y, z, w, h, w, angle);
    function lamp(x, y, z) {
      drum(cream, x, y, z, 0.21, 0.31);
      for (const s of sides) drum(iron, x, y + s * 0.16, z, 0.275, 0.055);
      add('roof', cloth, x, y + 0.252, z, 0.329, 0.153, 0.322);
      jewel(gold, x, y + 0.354, z, 0.086, 0.152);
    }
    function dial(x, y, z, d) {
      drum(gold, x, y, z, d, 0.15, 0, pi / 2);
      drum(cream, x, y, z + 0.08, d * 0.785, 0.044, 0, pi / 2);
      for (const s of sides)
        box(
          iron,
          x + s * d * 0.093,
          y + d * 0.077,
          z + 0.11,
          0.041,
          d * (s > 0 ? 0.35 : 0.235),
          0.028,
          -s * 0.915,
        );
      jewel(copper, x, y, z + 0.133, 0.09);
    }
    function flag(x, y, z) {
      drum(gold, x, y + 0.45, z, 0.052, 1);
      jewel(gold, x, y + 0.983, z, 0.109, 0.165);
      for (let i = 0; i < 5; i++)
        box(
          i === 1 ? trim : cloth,
          x + 0.051 + i * 0.099,
          y + 0.71 + 0.04 * Math.sin(i),
          z,
          0.104,
          0.42 - i * 0.08,
          0.055,
        );
    }
    switch (id) {
      case 'woodcutting':
        // Sawbuck and a weatherproof shingled roof on the logging shed.
        for (const s of sides) {
          box(cedar, s * 0.65, 0.55, 0, 0.089, 0.138, 2.68);
          for (const t of sides) box(oak, s * 0.63, 0.58, t * 1.23, 0.085, 1.13, 0.14, -0.21 * s);
          if (rank >= 3)
            for (let i = -2; i <= 2; i++)
              box(i % 2 ? leaf : cloth, s * 0.393, 1.655, i * 0.62, 0.955, 0.101, 0.611, -s * 0.447);
          if (rank >= 4) box(copper, 0, 1.426, 1.53, 0.86, 0.319, 0.072, s * 0.47);
          if (rank >= 5) lamp(s * 0.57, 1.146, 1.362);
        }
        if (rank >= 6) {
          box(gold, 0, 1.892, 0, 0.156, 0.115, 3.187);
          flag(0, 1.91, 1.28);
        }
        break;
      case 'mining':
        for (const s of sides) {
          for (let k = 0; k < 3; k++) box(iron, s * 1.7, 0.88 + 0.98 * k, 0.26, 0.503, 0.146, 0.61);
          if (rank >= 3) {
            box(oak, s * 0.86, 3.47, 1.62, 0.134, 0.19, 2.65);
            box(cedar, s * 1.24, 3.1, 1.25, 0.2, 1.57, 0.18, -s * 0.52, 0, 0.9);
          }
          if (rank >= 4) drum(copper, s * 0.69, 3.45, 2.61, 0.54, 0.131, pi / 2);
          if (rank >= 5)
            for (let j = 0; j < 4; j++)
              box(
                j % 2 ? iron : slate,
                s,
                4.077 - j * 0.121,
                0.007 + j * 0.392,
                2.25,
                0.128,
                0.462,
                0,
                0,
                0.298,
              );
          if (rank >= 6) jewel(s === 1 ? mint : trim, s * 1.76, 3.978, 1.41, 0.437, 0.806);
        }
        if (rank >= 4) {
          drum(iron, 0, 3.45, 2.61, 0.226, 1.935, pi / 2);
          for (let i = -2; i <= 2; i++) drum(cream, i * 0.121, 3.45, 2.61, 0.418, 0.109, pi / 2);
          drum(cream, 0, 2.82, 2.81, 0.059, 1.27);
          box(copper, 0.046, 2.139, 2.81, 0.208, 0.093, 0.098);
        }
        if (rank >= 6) box(gold, 0, 4.149, 0, 4.616, 0.117, 0.195);
        break;
      case 'fishing':
        for (const z of [-2.52, -0.27, 1.98, 4.43]) {
          drum(oak, 1.334, 0.178, z, 0.174, 1.58);
          drum(cream, 1.334, 0.852, z, 0.196, 0.068);
          if (rank >= 3 && z < 4)
            for (const s of sides)
              box(cream, 1.334, 0.748, z + 1.125 + s * 0.552, 0.036, 0.043, 1.135, 0, 0, -s * 0.173);
        }
        if (rank >= 4)
          for (let i = 0; i < 7; i++)
            drum(i % 2 ? trim : 0xdd5242, 1.33, 0.674, -2.22 + i * 0.278, 0.174, 0.213);
        if (rank >= 5) lamp(1.334, 1.157, -2.52);
        if (rank >= 6) flag(1.2, 2.21, 4.6);
        break;
      case 'farming':
        for (const s of sides) {
          const x = 2.87 * s;
          box(copper, x, 0.287, 0, 0.153, 0.139, 8);
          for (const z of [-3.92, -1.39, 1.39, 3.92]) {
            drum(gold, x, 0.447, z, 0.166, 0.377);
            if (rank >= 3) box(cedar, x, 0.906, z, 0.112, 1.81, 0.112);
            if (rank >= 4) {
              drum(copper, x, 1.354, z, 0.416, 0.264);
              for (let i = -1; i <= 1; i++) {
                jewel(leaf, x + i * 0.14, 1.549, z, 0.224, 0.397, -i * 0.617);
                jewel(i === 0 ? cream : trim, x + i * 0.18, 1.726 - 0.086 * Math.abs(i), z, 0.143);
              }
            }
          }
          if (rank >= 5) {
            box(oak, x, 1.787, 0, 0.152, 0.124, 8.17);
            for (let i = -9; i <= 9; i++) jewel(i % 2 ? leaf : cloth, x, 1.84, i * 0.412, 0.313, 0.521, 0.61);
          }
          if (rank >= 6) for (const t of sides) lamp(x, 2.057, t * 3.92);
        }
        break;
      case 'smithing':
        for (const s of sides) {
          box(iron, s * 0.903, 0.853, 0.891, 0.132, 1.681, 0.076);
          for (const y of [0.417, 1.421]) jewel(gold, s * 0.903, y, 0.945, 0.083);
          if (rank >= 3) box(copper, 0, 2.464 + s * 0.429, -0.29, 1.101, 0.127, 1.035);
          if (rank >= 4)
            for (let i = -1; i <= 1; i++) box(iron, s * 0.965, 1.67, i * 0.617, 0.24, 0.201, 0.504);
          if (rank >= 5)
            for (const t of sides) box(gold, s * 0.36, 3.272, -0.29 + t * 0.308, 0.08, 0.501, 0.082);
        }
        if (rank >= 5) add('roof', iron, 0, 3.713, -0.29, 1.382, 0.571, 1.25);
        if (rank >= 6) {
          drum(copper, 0, 3.97, -0.29, 0.291, 0.132);
          jewel(trim, 0, 4.2, -0.29, 0.263, 0.426);
          for (let i = -3; i <= 3; i++) jewel(i % 2 ? copper : gold, i * 0.213, 1.519, 0.949, 0.179, 0.211);
        }
        break;
      case 'cooking':
        // Tiled range and hanging copper pans behind all four kitchen inserts.
        box(cedar, 0, 0.598, -0.937, 2.321, 1.196, 0.21);
        if (rank >= 3)
          for (let i = -4; i <= 4; i++)
            for (let j = 0; j < 2; j++)
              box((i + j) % 2 ? cream : trim, i * 0.248, 1.139 - j * 0.251, -0.821, 0.233, 0.235, 0.035);
        if (rank >= 4) {
          for (const s of sides) box(oak, s * 1.097, 1.658, -0.936, 0.102, 1.09, 0.11);
          box(gold, 0, 2.151, -0.936, 2.41, 0.081, 0.093);
        }
        if (rank >= 5)
          for (let i = -2; i <= 2; i++) {
            box(iron, i * 0.362, 1.958, -0.91, 0.054, 0.395, 0.049);
            drum(i % 2 ? copper : iron, i * 0.362, 1.706, -0.892, 0.315, 0.101, 0, pi / 2);
            drum(i % 2 ? gold : slate, i * 0.362, 1.706, -0.837, 0.238, 0.039, 0, pi / 2);
          }
        if (rank >= 6) for (const s of sides) lamp(s * 1.097, 2.343, -0.936);
        break;
      case 'firemaking':
        for (let i = -4; i <= 4; i++) {
          const a = i * 0.358,
            x = Math.sin(a) * 0.975,
            z = -Math.cos(a) * 0.975;
          box(slate, x, 0.21, z, 0.348, 0.416, 0.167, 0, -a);
          if (rank >= 3) box(iron, x, 0.47, z, 0.351, 0.107, 0.219, 0, -a);
          if (rank >= 4 && Math.abs(i) < 3) box(copper, x, 0.787, z, 0.081, 0.645, 0.081);
          if (rank >= 5 && Math.abs(i) < 3) box(iron, x, 1.104, z, 0.369, 0.067, 0.125, 0, -a);
          if (rank >= 6 && Math.abs(i) < 3) jewel(i % 2 ? gold : trim, x, 1.29, z, 0.196, 0.442);
        }
        break;
      case 'herblore':
        // Distillation column, condenser winding and glass receiver.
        drum(iron, 1.057, 0.291, -0.598, 0.627, 0.582);
        drum(copper, 1.057, 0.98, -0.598, 0.489, 0.81);
        if (rank >= 3) {
          drum(gold, 1.057, 1.691, -0.598, 0.103, 0.801);
          for (let i = 0; i < 8; i++)
            drum(i % 2 ? mint : copper, 1.057, 1.492 + i * 0.074, -0.598, 0.385, 0.058, 0.106);
        }
        if (rank >= 4) {
          drum(copper, 1.057, 2.105, -0.091, 0.096, 1.129, 0, pi / 2);
          drum(gold, 1.057, 1.814, 0.462, 0.071, 0.638);
        }
        if (rank >= 5) {
          box(oak, 1.057, 0.481, 0.462, 0.387, 0.962, 0.352);
          add('stone', mint, 1.057, 1.181, 0.462, 0.404, 0.464, 0.403);
          drum(cream, 1.057, 1.411, 0.462, 0.146, 0.176);
        }
        if (rank >= 6) {
          dial(1.057, 1.14, -0.318, 0.39);
          jewel(trim, 1.057, 2.301, -0.598, 0.31, 0.404);
        }
        break;
      case 'crafting':
      case 'fletching': {
        const loom = id === 'crafting',
          z = loom ? -0.906 : 0.906;
        box(cedar, 0, 0.936, z, 1.153, 0.116, 0.271);
        for (const s of sides) box(oak, s * 0.513, 1.29, z, 0.076, 0.824, 0.084);
        if (rank >= 3) {
          box(copper, 0, 1.559, z, 1.173, 0.08, 0.093);
          for (let i = -2; i <= 2; i++) {
            const c = [cloth, mint, trim, 0xb4454b, cream][i + 2];
            if (loom) {
              drum(c, i * 0.176, 1.291, z, 0.245, 0.132, pi / 2);
              for (const s of sides) drum(cream, i * 0.176 + s * 0.071, 1.291, z, 0.294, 0.027, pi / 2);
            } else {
              drum(iron, i * 0.174, 1.059, z, 0.159, 0.204);
              jewel(c, i * 0.174, 1.326, z, 0.116, 0.471, i * 0.062);
              jewel(cream, i * 0.174, 1.27, z, 0.03, 0.415, i * 0.062);
            }
          }
          if (loom) drum(iron, 0, 1.291, z, 0.047, 1.152, pi / 2);
        }
        if (rank >= 4) for (const s of sides) box(gold, s * 0.513, 1.376, z, 0.104, 0.078, 0.109);
        if (rank >= 5) for (const s of sides) box(cloth, s * 0.283, 1.783, z, 0.66, 0.103, 0.371, -s * 0.383);
        if (rank >= 6) lamp(0, 2.085, z);
        break;
      }
      case 'thieving':
        for (let i = -3; i <= 3; i++) {
          box(i % 2 ? cloth : trim, i * 0.287, 1.734, 0.817, 0.281, 0.218, 0.059);
          if (rank >= 3) jewel(gold, i * 0.287, 1.623, 0.82, 0.116, 0.189);
          if (rank >= 4 && i % 3 === 0) {
            box(iron, i * 0.192, 0.961, 0.427, 0.294, 0.222, 0.192);
            box(gold, i * 0.192, 0.955, 0.527, 0.089, 0.139, 0.039);
          }
        }
        if (rank >= 5) for (const s of sides) lamp(s * 1.023, 1.896, 0.738);
        if (rank >= 6)
          for (const s of sides)
            box(gold, s * 0.432, 2.444, 0.421, 1.072, 0.064, 0.085, -s * 0.82, 0, 0.721 * s);
        break;
      case 'township':
        for (const s of sides) {
          box(oak, s * 1.208, 0.936, 1.161, 0.163, 1.872, 0.231);
          if (rank >= 3) for (const y of [0.253, 1.603]) box(gold, s * 1.208, y, 1.165, 0.185, 0.094, 0.246);
          if (rank >= 4) lamp(s * 1.206, 1.342, 1.363);
          if (rank >= 5) for (const t of sides) box(cream, s * 0.265, 3.899, t * 0.245, 0.093, 0.876, 0.094);
        }
        if (rank >= 5) {
          add('roof', cloth, 0, 4.491, 0, 0.962, 0.593, 0.936);
          drum(gold, 0, 4.07, 0, 0.344, 0.35);
        }
        if (rank >= 6) {
          dial(0, 2.51, 1.263, 0.748);
          flag(0, 4.727, 0);
        }
        break;
      case 'agility':
        for (const s of sides) {
          box(cloth, s * 1.277, 0.443, 0, 0.077, 0.083, 6.51);
          if (rank >= 3) box(oak, s * 1.252, 1.83, -3.221, 0.121, 3.66, 0.134);
          if (rank >= 4)
            for (let i = 0; i < 9; i++)
              box(i % 2 ? trim : cream, s * (0.075 + i * 0.15), 3.451, -3.221, 0.15, 0.229, 0.136);
          if (rank >= 5) flag(s * 1.252, 3.63, -3.221);
        }
        if (rank >= 6) dial(0, 3.557, -3.154, 0.671);
        break;
      case 'prayer':
      case 'summoning':
      case 'runecrafting': {
        const shrine = id === 'prayer',
          spirits = id === 'summoning',
          stone = shrine ? cream : slate;
        const x = spirits ? -0.56 : 0.5,
          z = spirits ? -1.496 : -1.23;
        for (const s of sides) {
          const u = x + s * 0.746;
          drum(stone, u, 0.22, z, 0.496, 0.423);
          if (rank >= 3) {
            drum(stone, u, 1.167, z, 0.287, 1.766);
            for (const y of [0.644, 1.962]) drum(gold, u, y, z, 0.37, 0.122);
          }
          if (rank >= 4) {
            if (shrine) box(cream, x + s * 0.41, 2.302, z, 1.153, 0.139, 0.201, -s * 0.599);
            else jewel(trim, u, 2.358, z, 0.392, spirits ? 0.729 : 1.113);
          }
          if (rank >= 5)
            for (let i = 0; i < 3; i++) {
              const h = 1.142 + i * 0.231;
              if (spirits) box(gold, u - s * 0.1, h, z + 0.132, 0.421, 0.061, 0.061, -s * 0.503);
              else jewel(shrine ? gold : trim, u, h, z + 0.149, 0.133, 0.182);
            }
        }
        if (rank >= 6) {
          if (shrine) {
            drum(gold, x, 2.4, z, 0.61, 0.158, 0, pi / 2);
            for (let i = 0; i < 12; i++)
              jewel(
                cream,
                x + Math.sin((i * pi) / 6) * 0.39,
                2.4 + Math.cos((i * pi) / 6) * 0.39,
                z,
                0.108,
                0.26,
                (-i * pi) / 6,
              );
          } else
            for (let i = 0; i < 7; i++) {
              const a = (i - 3) * 0.429;
              jewel(
                i % 2 ? gold : trim,
                x + 0.733 * Math.sin(a),
                2.285 + Math.cos(a) * 0.714,
                z,
                spirits ? 0.149 : 0.216,
                spirits ? 0.226 : 0.417,
                -a,
              );
            }
        }
      }
    }
  });
  if (anchors[id]) {
    const [x, y, z, yaw = 0] = anchors[id];
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
  } else mesh.position.copy(world.stations.get(id));
  mesh.name = id + ' workshop tier ' + rank;
  return mesh;
}
