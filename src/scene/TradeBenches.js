import * as T from 'three';
import { detail } from './Art.js';

const oak = 0x754330,
  cherry = 0xa1543a,
  maple = 0xd79556,
  light = 0xffcd84,
  gold = 0xf0b84a;
const iron = 0x313345,
  steel = 0x8591a6,
  silver = 0xd5dfed,
  mint = 0x2a9481,
  red = 0xb83b44;
const sides = [-1, 1],
  pi = Math.PI;

function frame(parent, x, z, r = pi) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, -0.05, z);
  g.rotation.y = r;
  return g;
}

function board(a, x, y, z, width, depth) {
  a('box', oak, x, y * 0.5, z, width * 0.79, y - 0.08, depth * 0.8);
  for (let i = -2; i <= 2; i++)
    a('box', i % 2 ? maple : light, x + (i * width) / 5, y - 0.05, z, width * 0.196, 0.1, depth);
  for (const s of sides) {
    a('box', cherry, x + s * width * 0.47, y - 0.095, z, 0.09, 0.16, depth + 0.07);
    a('gem', gold, x + s * width * 0.47, y - 0.095, z - depth * 0.5 - 0.035, 0.07, 0.07, 0.04);
  }
}

// Furniture and handheld tools share the player's frame. +Z is forward, +X is the right hand.
export function kitchen(station) {
  const g = frame(station, 0, 1.32);
  detail(g, (a) => {
    board(a, 0.76, 0.86, 0.83, 0.74, 0.64);
    a('box', 0xedb476, 0.69, 0.892, 0.79, 0.58, 0.042, 0.46);
    for (const s of sides) {
      a('drum', s === 1 ? red : mint, 1.01, 1, 0.96 + s * 0.085, 0.13, 0.23, 0.13);
      a('drum', light, 1.01, 1.126, 0.96 + s * 0.085, 0.099, 0.056, 0.099);
      a('box', iron, s * 0.548, 0.54, 1.29, 0.093, 0.94, 0.122);
      a('box', gold, s * 0.548, 0.91, 1.29, 0.112, 0.072, 0.146);
    }
    for (let i = -2; i <= 2; i++) {
      a('drum', 0x8f5040, -0.83, 0.21 + i * 0.029, 1.01 + i * 0.094, 0.126, 0.729, 0.128, pi / 2);
      a('drum', light, -0.83, 0.21 + i * 0.029, 1.01 + i * 0.094, 0.108, 0.734, 0.108, pi / 2);
    }
  });
  const grill = detail(g, (a) => {
    for (const s of sides) a('box', iron, s * 0.527, 0.814, 1.269, 0.104, 0.123, 1.073);
    for (let i = -5; i <= 5; i++)
      a('drum', i % 2 ? steel : iron, 0, 0.896, 1.272 + i * 0.093, 0.05, 1.127, 0.05, pi / 2);
    for (const s of sides) a('box', gold, 0.519 * s, 0.84, 0.709, 0.105, 0.113, 0.038);
  });
  const soup = detail(g, (a) => {
    for (const s of sides) {
      a('box', oak, 0.62 * s, 1.021, 1.38, 0.116, 1.957, 0.15, 0.085 * s);
      a('box', gold, 0.54 * s, 1.908, 1.38, 0.158, 0.087, 0.177);
      a('box', iron, 0.237 * s, 1.58, 1.38, 0.048, 0.819, 0.047, 0.613 * s);
      a('box', gold, 0.5 * s, 1.262, 1.355, 0.214, 0.071, 0.149);
    }
    a('box', iron, 0, 1.946, 1.38, 1.405, 0.086, 0.13);
    a('stone', iron, 0, 0.995, 1.311, 0.989, 0.714, 0.989);
    a('drum', cherry, 0, 1.186, 1.311, 1.006, 0.277, 1.006);
    a('drum', gold, 0, 1.341, 1.311, 1.055, 0.076, 1.055);
    a('drum', 0xde682a, 0, 1.385, 1.311, 0.936, 0.047, 0.936);
    for (let i = 0; i < 13; i++)
      a(
        'stone',
        [0xfff1be, 0xe89a1d, 0x65a44c][i % 3],
        0.34 * Math.cos(i * 2.4),
        1.408,
        1.311 + 0.34 * Math.sin(i * 2.4),
        0.117,
        0.075,
        0.105,
      );
  });
  const oven = detail(g, (a) => {
    a('box', 0x613333, 0, 0.622, 1.518, 1.466, 0.425, 1.34);
    a('box', 0xb15f41, 0, 1.19, 1.631, 1.479, 0.936, 1.075);
    a('stone', 0xc77247, 0, 1.505, 1.628, 1.365, 0.853, 1.29);
    a('box', iron, 0, 1.118, 1.068, 1.173, 0.682, 0.085);
    a('box', 0x8e2f28, 0, 1.128, 1.015, 1.061, 0.521, 0.048);
    for (let i = 0; i < 9; i++) {
      const a0 = (pi * i) / 8;
      a(
        'box',
        i % 2 ? 0xffcf91 : 0xffb981,
        0.606 * Math.cos(a0),
        1.151 + 0.448 * Math.sin(a0),
        1.008,
        0.206,
        0.231,
        0.269,
        a0,
      );
      a(
        'cone',
        i % 2 ? 0xff8224 : 0xffce5c,
        (i - 4) * 0.112,
        0.927,
        0.985,
        0.127,
        0.178 + (i % 3) * 0.064,
        0.12,
      );
    }
    for (const s of sides) {
      a('box', 0xffce8a, 0.612 * s, 0.975, 1, 0.159, 0.258, 0.248);
      for (let i = 0; i < 4; i++)
        a('box', i % 2 ? cherry : maple, 0.699 * s, 0.724 + 0.24 * i, 1.487, 0.192, 0.222, 0.832);
    }
    a('box', 0xbb9b7b, 0, 0.823, 0.751, 1.208, 0.095, 0.547);
    a('box', cherry, -0.448, 1.84, 1.882, 0.443, 0.77, 0.428);
    a('box', iron, -0.448, 2.222, 1.882, 0.531, 0.124, 0.527);
    a('box', light, -0.448, 2.312, 1.882, 0.479, 0.075, 0.455);
  });
  oven.position.z = 0.188;
  const sandwich = detail(g, (a) => {
    board(a, 0, 0.915, 1.174, 1.25, 0.971);
    for (let j = -2; j <= 2; j++)
      a('box', j % 2 ? cherry : maple, 0, 0.943, 1.133 + 0.14 * j, 1.042, 0.057, 0.137);
    for (const s of sides) {
      a('drum', mint, s * 0.338, 1.006, 1.493, 0.244, 0.095, 0.244);
      a('drum', s > 0 ? red : light, s * 0.338, 1.057, 1.493, 0.201, 0.017, 0.201);
    }
  });
  return { grill, oven, soup, sandwich };
}

export function atelier(station) {
  const g = frame(station, -1.47, 0, pi / 2);
  detail(g, (a) => {
    a('box', oak, 0, 0.714, 1.345, 1.849, 0.391, 1.409);
    for (let i = -3; i <= 3; i++)
      a('box', i % 2 ? maple : light, i * 0.274, 0.936, 1.345, 0.27, 0.095, 1.514);
    for (const s of sides) {
      for (const t of sides) {
        a('box', cherry, s * 0.759, 0.336, 1.345 + 0.56 * t, 0.164, 0.689, 0.164);
        a('box', gold, s * 0.759, 0.098, 1.345 + 0.56 * t, 0.178, 0.082, 0.183);
      }
      a('box', cherry, s * 0.457, 0.702, 0.618, 0.827, 0.33, 0.109);
      a('stone', gold, s * 0.457, 0.702, 0.544, 0.118, 0.106, 0.08);
      a('box', oak, s * 0.925, 0.923, 1.345, 0.087, 0.146, 1.546);
    }
    a('box', 0x25565a, 0, 1, 1.057, 1.277, 0.034, 0.879);
    for (let j = -6; j <= 6; j++) a('box', gold, j * 0.092, 1.021, 0.674, 0.018, 0.008, j % 3 ? 0.047 : 0.08);
  });
  const leather = detail(g, (a) => {
    for (let i = 0; i < 5; i++) {
      const tint = [oak, 0x387869, cherry, 0xa64137, 0x36444d][i];
      a('drum', tint, (i - 2) * 0.289, 1.115, 1.782, 0.272, 0.548, 0.264, 0, 0, pi / 2);
      a('drum', light, (i - 2) * 0.289, 1.115, 1.782, 0.185, 0.563, 0.191, 0, 0, pi / 2);
      a('drum', tint, (i - 2) * 0.289, 1.115, 1.782, 0.095, 0.57, 0.102, 0, 0, pi / 2);
      a('drum', gold, (i - 2) * 0.289, 1.115, 1.782, 0.281, 0.054, 0.269, 0, 0, pi / 2);
    }
    for (let i = 0; i < 4; i++)
      a('drum', i % 2 ? iron : gold, 0.764, 1.03, 0.8 + i * 0.14, 0.107, 0.069, 0.09);
  });
  const sewing = detail(g, (a) => {
    a('box', oak, 0, 1.072, 1.834, 1.713, 0.157, 0.407);
    for (const s of sides) a('box', oak, s * 0.726, 1.339, 1.816, 0.108, 0.672, 0.128);
    a('drum', maple, 0, 1.562, 1.82, 0.093, 1.667, 0.093, pi / 2);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.259;
      const tint = [0x37727e, red, 0xe8a348, 0x86aa64, 0x835592][i + 2];
      for (const s of sides) a('drum', light, x + s * 0.092, 1.562, 1.82, 0.343, 0.036, 0.329, pi / 2);
      a('drum', tint, x, 1.562, 1.82, 0.298, 0.176, 0.298, pi / 2);
      a('box', tint, x, 1.339, 1.715, 0.172, 0.31, 0.063, 0, 0, -0.314);
    }
    a('stone', red, -0.753, 1.067, 1.062, 0.286, 0.204, 0.335);
    for (let i = 0; i < 4; i++)
      a('drum', silver, -0.807 + i * 0.045, 1.198, 0.97 + i * 0.061, 0.019, 0.21, 0.019, i * 0.212);
  });
  const jewel = detail(g, (a) => {
    a('drum', iron, 0, 1.031, 0.97, 0.678, 0.039, 0.658);
    a('drum', gold, 0, 1.055, 0.97, 0.64, 0.018, 0.614);
    a('drum', oak, 0, 1.068, 0.97, 0.593, 0.014, 0.565);
    for (const s of sides) {
      a('box', oak, s * 0.673, 1.174, 1.728, 0.145, 0.451, 0.13);
      a('box', gold, s * 0.673, 1.469, 1.728, 0.191, 0.123, 0.189);
    }
    a('box', cherry, 0, 1.37, 1.754, 1.325, 0.127, 0.272);
    for (let i = -2; i <= 2; i++) {
      const tint = [0xe65163, 0x8decac, 0x6991fa, 0xffd94c, 0xb674fc][i + 2];
      a('drum', gold, 0.26 * i, 1.45, 1.754, 0.203, 0.05, 0.194);
      a('gem', tint, 0.26 * i, 1.584, 1.754, 0.211, 0.283, 0.202);
    }
  });
  const wheel = detail(g, (a) => {
    a('drum', oak, 0, 1.061, 0.967, 0.714, 0.075, 0.696);
    a('drum', maple, 0, 1.124, 0.967, 0.746, 0.054, 0.724);
    for (const s of sides) {
      a('drum', cherry, s * 0.544, 1.192, 1.698, 0.362, 0.407, 0.36);
      a('drum', gold, s * 0.544, 1.349, 1.698, 0.407, 0.068, 0.396);
      a('drum', oak, s * 0.544, 1.404, 1.698, 0.324, 0.046, 0.317);
    }
  });
  return { leather, sewing, jewel, wheel };
}

export function smelter(station) {
  const g = frame(station, -1.5, 2.2);
  detail(g, (a) => {
    // Crucible stand alongside the furnace, recessed ingot mould and quenching tub.
    a('box', iron, -0.632, 0.608, 1.028, 0.376, 0.951, 0.33);
    a('box', steel, -0.632, 0.978, 1.028, 0.408, 0.077, 0.421);
    a('box', iron, -0.241, 0.89, 0.98, 0.442, 0.071, 0.25);
    a('box', 0x141822, -0.241, 0.929, 0.98, 0.382, 0.018, 0.189);
    for (const s of sides) a('box', gold, -0.241 + s * 0.198, 0.941, 0.98, 0.036, 0.038, 0.242);
    a('drum', oak, 0.86, 0.343, 0.746, 0.622, 0.66, 0.61);
    for (let i = 0; i < 10; i++) {
      const angle = pi * i * 0.2;
      a(
        'box',
        i % 2 ? cherry : maple,
        0.86 + 0.309 * Math.sin(angle),
        0.337,
        0.746 + 0.309 * Math.cos(angle),
        0.17,
        0.682,
        0.039,
        0,
        angle,
      );
    }
    for (const s of sides) a('drum', iron, 0.86, 0.349 + s * 0.218, 0.746, 0.682, 0.089, 0.682);
    a('drum', 0x71cfed, 0.86, 0.651, 0.746, 0.585, 0.046, 0.585);
  });
  const crucible = detail(g, (a) => {
    a('drum', iron, 0, 0, 0, 0.394, 0.292, 0.385);
    for (const s of sides) a('box', steel, s * 0.21, 0.037, 0, 0.127, 0.067, 0.097);
    a('drum', steel, 0, 0.138, 0, 0.427, 0.064, 0.418);
    a('drum', 0xff9f22, 0, 0.17, 0, 0.365, 0.026, 0.365);
  });
  crucible.position.set(-0.632, 1.19, 1.028);
  return crucible;
}

export function firewood(station) {
  const g = frame(station, 0, 1.387);
  detail(g, (a) => {
    a('drum', oak, 0.58, 0.242, 0.531, 0.454, 0.466, 0.473);
    a('drum', maple, 0.58, 0.488, 0.531, 0.477, 0.051, 0.489);
    for (let i = 0; i < 6; i++) {
      const x = 0.58 + 0.209 * Math.cos(i * 1.047),
        z = 0.531 + 0.209 * Math.sin(i * 1.047);
      a('drum', cherry, x, 0.269, z, 0.076, 0.436, 0.084);
    }
    for (let i = 0; i < 5; i++) {
      const x = -0.93 + (i % 2) * 0.192,
        y = 0.178 + 0.099 * i;
      a('drum', i % 2 ? cherry : oak, x, y, 1.28, 0.19, 0.905, 0.189, 0, 0, pi / 2);
      a('drum', light, x, y, 1.28, 0.139, 0.912, 0.139, 0, 0, pi / 2);
    }
  });
}

export function apothecary(station) {
  const g = frame(station, 0, 1.469);
  detail(g, (a) => {
    board(a, 0.629, 0.807, 0.541, 0.524, 0.46);
    a('stone', 0x76848b, 0.629, 0.922, 0.541, 0.404, 0.321, 0.396);
    a('drum', silver, 0.629, 1.024, 0.541, 0.408, 0.051, 0.409);
    a('drum', 0x608d43, 0.629, 1.05, 0.541, 0.317, 0.014, 0.312);
    for (const s of sides)
      a('gem', 0x77ba45, 0.629 + s * 0.095, 1.103, 0.541, 0.128, 0.199, 0.077, -s * 0.721);
  });
  const brew = detail(g, (a) => a('drum', 0xffffff, 0, 1.184, 1.469, 1.581, 0.015, 1.581));
  brew.material.color.setHex(0x38eda7);
  return brew;
}

export function tools(g) {
  const make = (draw) => detail(g, draw);
  const grip = (a, length = 0.44) => {
    a('drum', oak, 0, 0, length * 0.34, 0.071, length, 0.071, 0, 0, pi / 2);
    for (const s of sides) a('drum', gold, 0, 0, s * 0.132, 0.084, 0.055, 0.084, 0, 0, pi / 2);
  };
  return {
    spatula: make((a) => {
      grip(a);
      a('box', steel, 0, 0, 0.49, 0.244, 0.037, 0.301);
      for (const s of sides) a('box', iron, s * 0.051, 0.02, 0.514, 0.032, 0.013, 0.169);
    }),
    peel: make((a) => {
      grip(a);
      a('box', maple, 0, 0, 0.572, 0.69, 0.06, 0.607);
      a('box', light, 0, 0, 0.868, 0.69, 0.035, 0.071);
    }),
    spoon: make((a) => {
      grip(a, 0.696);
      a('stone', maple, 0, 0.023, 0.629, 0.176, 0.087, 0.215);
    }),
    chopper: make((a) => {
      grip(a, 0.277);
      a('box', silver, 0, -0.046, 0.378, 0.041, 0.147, 0.352);
      a('box', iron, 0, 0.026, 0.377, 0.048, 0.029, 0.36);
    }),
    roller: make((a) => {
      a('drum', cherry, 0, 0, 0, 0.06, 0.924, 0.06, pi / 2);
      a('drum', maple, 0, 0, 0, 0.181, 0.638, 0.181, pi / 2);
      for (const s of sides) a('drum', gold, s * 0.28, 0, 0, 0.186, 0.025, 0.186, pi / 2);
    }),
    dough: make((a) => a('stone', 0xffdc97, 0, 0, 0, 0.566, 0.146, 0.479)),
    mallet: make((a) => {
      grip(a);
      a('box', steel, 0, 0, 0.401, 0.151, 0.281, 0.137);
      for (const s of sides) a('box', iron, 0, s * 0.139, 0.403, 0.172, 0.067, 0.159);
    }),
    tongs: make((a) => {
      for (const s of sides) {
        a('box', steel, s * 0.04, 0, 0.169, 0.042, 0.038, 0.551, 0, s * 0.296);
        a('box', iron, s * 0.112, 0, 0.472, 0.046, 0.048, 0.119, 0, -s * 0.407);
      }
      a('drum', gold, 0, 0, 0.077, 0.079, 0.069, 0.085);
    }),
    pestle: make((a) => {
      a('drum', silver, 0, 0, 0.073, 0.092, 0.404, 0.096, 0, 0, pi / 2);
      a('stone', steel, 0, 0, 0.249, 0.195, 0.173, 0.172);
    }),
    needle: make((a) => {
      a('drum', silver, 0, 0, 0.047, 0.024, 0.379, 0.024, 0, 0, pi / 2);
      a('stone', gold, 0, 0, -0.115, 0.043, 0.065, 0.047);
    }),
    skiver: make((a) => {
      grip(a, 0.227);
      a('box', silver, 0, -0.039, 0.246, 0.167, 0.072, 0.206, 0, -0.141, -0.32);
      a('box', iron, 0, -0.017, 0.202, 0.177, 0.042, 0.038);
    }),
    offcut: make((a) => {
      a('box', 0xffffff, 0, 0, 0, 0.428, 0.031, 0.067);
      a('box', 0xffffff, 0.242, 0.043, 0, 0.104, 0.03, 0.068, 0.91);
    }),
    awl: make((a) => {
      grip(a, 0.278);
      a('cone', silver, 0, 0, 0.32, 0.051, 0.286, 0.062, 0, 0, pi / 2);
    }),
    hatchet: make((a) => {
      grip(a, 0.5);
      a('box', iron, 0, -0.036, 0.433, 0.091, 0.229, 0.159);
      a('box', silver, 0, -0.139, 0.433, 0.068, 0.066, 0.194);
    }),
    stick: make((a) => {
      grip(a, 0.73);
      a('cone', iron, 0, 0, 0.68, 0.059, 0.191, 0.064, 0, 0, pi / 2);
    }),
    flint: make((a) => {
      a('stone', steel, 0, 0.048, 0.087, 0.163, 0.108, 0.206);
      a('box', silver, 0, 0, 0.146, 0.187, 0.047, 0.128);
    }),
    striker: make((a) => {
      a('box', iron, 0, 0, 0.104, 0.133, 0.071, 0.247);
      a('box', gold, 0, 0.027, 0.033, 0.149, 0.04, 0.083);
    }),
    glass: make((a) => {
      a('drum', 0x9deaf2, 0, -0.037, 0, 0.249, 0.212, 0.249);
      a('cone', 0xdffaff, 0, 0.135, 0, 0.226, 0.132, 0.226);
    }),
    vial: make((a) => {
      a('drum', silver, 0, -0.143, 0, 0.233, 0.026, 0.233);
      a('drum', gold, 0, 0.159, 0, 0.138, 0.028, 0.138);
      a('drum', iron, 0, 0.176, 0, 0.093, 0.01, 0.093);
      for (const s of sides) {
        a('box', 0xc8fbff, s * 0.119, -0.041, 0, 0.016, 0.204, 0.025);
        a('box', 0xc8fbff, s * 0.085, 0.098, 0, 0.018, 0.12, 0.025, 0.68 * s);
      }
    }),
    draught: make((a) => a('drum', 0xffffff, 0, 0.1, 0, 0.231, 0.2, 0.231)),
    cork: make((a) => {
      a('drum', cherry, 0, 0, 0, 0.09, 0.097, 0.09);
      a('drum', light, 0, 0.041, 0, 0.106, 0.031, 0.106);
    }),
    kindling: make((a) => {
      a('drum', 0xffffff, 0, 0.03, 0, 0.128, 0.592, 0.129, pi / 2);
      a('box', 0xffffff, 0, 0.078, 0, 0.588, 0.062, 0.117);
    }),
    splinter: make((a) => {
      a('box', 0xffffff, 0, 0.052, 0, 0.562, 0.086, 0.102);
      a('drum', 0xffffff, -0.105, 0.081, 0.034, 0.039, 0.127, 0.038, 0.39, 0, -0.717);
    }),
  };
}
