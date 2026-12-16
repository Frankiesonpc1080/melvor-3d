import { detail } from '../scene/Art.js';
import * as T from 'three';

const oak = 0x965639,
  bark = 0x512e30,
  honey = 0xd48848,
  cream = 0xffdfaf,
  ink = 0x382239,
  pine = 0x17605a,
  light = 0xfdf1d2,
  red = 0xac2543,
  gold = 0xffc146,
  rose = 0xeba8a3;
const sides = [-1, 1];
const tau = Math.PI * 2;
const bookColors = [pine, red, 0x693952, 0x327c92, 0xd4823c];
export const furniture = [
  {
    name: 'Hearth chair',
    cost: 0,
    make(p) {
      supports(p, 0.544, 0.392, 0.343);
      p('box', red, 0, 0.43, 0, 1.21, 0.28, 1.04);
      p('box', 0x8e263e, 0, 0.844, -0.45, 1.25, 1.045, 0.25);
      for (const s of sides) {
        p('box', 0xb6374a, s * 0.553, 0.625, 0, 0.225, 0.381, 1.045);
        p('stone', gold, s * 0.55, 0.743, 0.532, 0.11, 0.111, 0.073);
      }
      p('box', cream, -0.11, 0.793, -0.17, 0.625, 0.42, 0.221, 0.14, 0, -0.18);
      p('box', pine, -0.11, 0.793, -0.04, 0.21, 0.21, 0.055, 0.91);
    },
  },
  {
    name: 'Tea table',
    cost: 0,
    make(p) {
      supports(p, 0.56, 0.37, 0.68);
      p('box', oak, 0, 0.68, 0, 1.51, 0.149, 1.18);
      p('box', red, 0.02, 0.769, 0, 0.61, 0.037, 1.192);
      p('stone', pine, 0, 0.94, -0.139, 0.46, 0.39, 0.381);
      p('drum', gold, 0, 1.104, -0.14, 0.258, 0.065, 0.248);
      p('cone', pine, 0.242, 0.98, -0.141, 0.156, 0.398, 0.158, -0.974);
      for (const s of sides) {
        p('drum', cream, 0.455 * s, 0.785, 0.224, 0.291, 0.039, 0.291);
        p('drum', light, 0.455 * s, 0.87, 0.224, 0.199, 0.159, 0.199);
        p('drum', oak, 0.455 * s, 0.95, 0.224, 0.162, 0.012, 0.157);
      }
    },
  },
  {
    name: 'Spruce bed',
    cost: 0,
    make(p) {
      supports(p, 0.602, 0.687, 0.31);
      p('box', bark, 0, 0.293, 0, 1.389, 0.245, 1.68);
      p('box', honey, 0, 0.485, -0.79, 1.43, 0.865, 0.14);
      p('box', cream, 0, 0.482, 0, 1.337, 0.192, 1.56);
      p('box', pine, 0, 0.517, 0.251, 1.368, 0.205, 1.107);
      p('box', light, 0, 0.634, -0.523, 1.025, 0.154, 0.391);
      for (const s of sides) {
        p('box', gold, 0, 0.627, 0.245 + 0.409 * s, 1.388, 0.02, 0.057);
        p('box', 0xd99b4d, s * 0.405, 0.631, 0.239, 0.197, 0.022, 0.201, 0.0, 0.785);
      }
      p('box', light, 0, 0.631, 0.245, 0.4, 0.026, 0.4, 0, 0.785);
      p('box', red, 0, 0.646, 0.245, 0.235, 0.026, 0.235, 0, 0.785);
    },
  },
  {
    name: 'Christmas fir',
    cost: 0,
    make(p) {
      p('drum', oak, 0, 0.21, 0, 0.623, 0.427, 0.623);
      for (let i = 0; i < 3; i++) {
        p(
          'cone',
          [pine, 0x137655, 0x248755][i],
          0,
          0.809 + i * 0.418,
          0,
          1.38 - 0.324 * i,
          1.18 - 0.078 * i,
          1.38 - 0.324 * i,
        );
        for (let j = 0; j < 8; j++) {
          const a = (tau * j) / 8 + 0.643 * i,
            r = 0.654 - i * 0.156;
          p(
            'stone',
            j % 2 ? red : gold,
            r * Math.sin(a),
            0.402 + i * 0.448 + 0.066 * Math.sin(4 * a),
            r * Math.cos(a),
            0.135,
            0.139,
            0.135,
          );
        }
      }
      p('gem', gold, 0, 2.217, 0, 0.246, 0.54, 0.246);
      p('gem', gold, 0, 2.217, 0, 0.554, 0.21, 0.246);
    },
  },
  {
    name: 'Bookshelf',
    cost: 0,
    make(p) {
      p('box', bark, 0, 0.871, -0.25, 1.4, 1.75, 0.093);
      for (const s of sides) p('box', oak, s * 0.667, 0.873, 0, 0.104, 1.75, 0.562);
      for (let i = 0; i < 4; i++) {
        const y = 0.108 + 0.539 * i;
        p('box', honey, 0, y, 0, 1.458, 0.116, 0.604);
        if (i === 3) break;
        for (let j = 0; j < 7; j++) {
          const x = -0.505 + j * 0.168;
          const h = 0.265 + 0.135 * Math.abs(Math.sin(i * 3 + j * 8));
          p('box', bookColors[(j + i * 3) % 5], x, y + h / 2 + 0.055, 0.018, 0.148, h, 0.358);
          p('box', cream, x, y + 0.122, 0.203, 0.124, 0.025, 0.036);
        }
      }
    },
  },
  {
    name: 'Woodland rug',
    cost: 0,
    make(p) {
      for (const [i, c] of [bark, red, cream, red, pine, cream].entries()) {
        const d = 1.75 - [0, 0.068, 0.238, 0.346, 0.836, 1.38][i];
        p('drum', c, 0, 0.029 + 0.009 * i, 0, d, 0.024, d);
      }
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10;
        p('gem', gold, 0.577 * Math.sin(a), 0.081, 0.577 * Math.cos(a), 0.156, 0.081, 0.224, 0, a);
      }
    },
  },
  {
    name: 'Grand clock',
    cost: 55,
    make(p) {
      for (const y of [0.083, 1.246, 2.014]) p('box', oak, 0, y, 0, 0.952, 0.155, 0.64);
      p('box', bark, 0, 1, 0, 0.765, 2, 0.531);
      p('roof', honey, 0, 2.207, 0, 1.055, 0.279, 0.742);
      p('drum', cream, 0, 1.641, 0.294, 0.578, 0.08, 0.579, 0, 0, Math.PI / 2);
      p('box', ink, 0, 1.749, 0.348, 0.045, 0.204, 0.042);
      p('box', ink, 0.062, 1.607, 0.35, 0.158, 0.042, 0.044, -0.446);
      p('box', ink, 0, 0.682, 0.272, 0.529, 0.933, 0.048);
      p('box', honey, 0, 0.839, 0.317, 0.058, 0.746, 0.058, -0.135);
      p('drum', gold, -0.039, 0.483, 0.316, 0.317, 0.088, 0.317, 0, 0, Math.PI / 2);
    },
  },
  {
    name: 'Calico basket',
    cost: 85,
    make(p) {
      p('drum', oak, 0, 0.164, 0, 0.974, 0.329, 0.974);
      p('drum', cream, 0, 0.344, 0, 1.07, 0.086, 1.07);
      p('stone', rose, 0, 0.385, 0, 1.017, 0.163, 0.976);
      p('stone', red, 0.268, 0.556, 0.153, 0.34, 0.306, 0.34);
      for (let i = 0; i < 2; i++)
        p('drum', honey, 0.16 + 0.08 * i, 0.82, 0.138, 0.033, 0.587, 0.033, -0.133 + i * 0.582);
      p('stone', pine, -0.177, 0.608, -0.134, 0.437, 0.413, 0.435);
    },
  },
  {
    name: 'Lantern stand',
    cost: 130,
    make(p) {
      p('drum', bark, 0, 0.09, 0, 0.771, 0.153, 0.775);
      p('drum', honey, 0, 0.754, 0, 0.12, 1.44, 0.12);
      p('drum', gold, 0, 1.141, 0, 0.313, 0.111, 0.313);
      p('drum', 0xffed93, 0, 1.453, 0, 0.718, 0.582, 0.716);
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        p('drum', honey, 0.35 * Math.sin(a), 1.454, 0.35 * Math.cos(a), 0.055, 0.593, 0.055);
      }
      p('cone', pine, 0, 1.88, 0, 0.993, 0.381, 0.993);
      p('stone', gold, 0, 2.042, 0, 0.202, 0.267, 0.203);
    },
  },
  {
    name: 'Star globe',
    cost: 195,
    make(p) {
      p('drum', oak, 0, 0.348, 0, 0.77, 0.689, 0.77);
      p('drum', gold, 0, 0.701, 0, 0.87, 0.107, 0.87);
      p('stone', 0x214681, 0, 1.21, 0, 1.124, 1.066, 1.074);
      for (let i = 0; i < 22; i++) {
        const a = (tau * i) / 22;
        p('box', gold, 0.634 * Math.sin(a), 1.216 + 0.64 * Math.cos(a), 0, 0.195, 0.051, 0.088, -a);
        p(
          'gem',
          light,
          0.494 * Math.sin(a * 5),
          1.247 + 0.174 * Math.cos(3 * a),
          0.498 * Math.cos(a * 5),
          0.084,
          0.163,
          0.071,
        );
      }
    },
  },
  {
    name: 'Piano',
    cost: 280,
    make(p) {
      supports(p, 0.71, 0.335, 0.744);
      p('box', ink, 0, 0.758, -0.169, 1.62, 1.299, 0.558);
      p('box', bark, 0, 0.722, 0.287, 1.686, 0.163, 0.59);
      p('box', gold, 0, 1.043, 0.145, 1.485, 0.038, 0.045);
      for (let i = 0; i < 14; i++) {
        const x = -0.662 + 0.101 * i;
        p('box', cream, x, 0.817, 0.372, 0.092, 0.058, 0.381);
        if (i % 7 !== 2 && i % 7 !== 6) p('box', black, x + 0.05, 0.874, 0.275, 0.069, 0.066, 0.227);
      }
      p('box', light, 0, 1.083, 0.221, 0.724, 0.36, 0.041, 0.0, 0, -0.223);
      for (let i = 0; i < 4; i++) p('box', ink, 0, 0.978 + 0.049 * i, 0.28 - 0.012 * i, 0.534, 0.016, 0.015);
    },
  },
];
const black = 0x181323;
function supports(p, w, d, h) {
  for (const x of sides) for (const z of sides) p('box', bark, x * w, h * 0.5, z * d, 0.126, h, 0.136);
}
export function wallArt(root) {
  detail(root, (p) => {
    // Honey-oak floor, inlaid doorway, timber and plaster walls.
    p('box', bark, 0, -0.21, 0, 7.38, 0.388, 7.38);
    for (let i = 0; i < 18; i++) {
      const z = i * 0.4 - 3.4;
      const shift = 0.361 * Math.cos(i * 5.1);
      for (const s of sides) {
        p(
          'box',
          [0xb66f45, 0xc77a4a, 0xd08b54, 0xc38255][(i + (s + 1) / 2) % 4],
          1.8 * s + shift,
          0.004,
          z,
          3.581 - 2 * s * shift,
          0.048,
          0.382,
        );
      }
    }
    for (const s of sides) {
      p('box', gold, s * 3.411, 0.035, 0, 0.047, 0.019, 6.854);
      p('box', gold, 0, 0.035, s * 3.406, 6.86, 0.017, 0.047);
    }
    p('box', 0xf5d39a, 0, 1.718, -3.53, 7.199, 3.446, 0.179);
    p('box', 0xf1c78b, -3.531, 1.718, 0, 0.176, 3.446, 7.189);
    for (const [y, h] of [
      [0.14, 0.272],
      [0.94, 0.11],
      [3.39, 0.238],
    ]) {
      p('box', bark, 0, y, -3.475, 7.32, h, 0.255);
      p('box', bark, -3.475, y, 0, 0.25, h, 7.32);
    }
    for (let i = 0; i < 18; i++) {
      p('box', oak, i * 0.402 - 3.411, 0.5, -3.428, 0.391, 0.81, 0.124);
      p('box', oak, -3.43, 0.5, i * 0.402 - 3.411, 0.121, 0.816, 0.384);
    }
    for (const q of [-3.504, 0, 3.504]) {
      p('box', bark, q, 1.726, -3.482, 0.212, 3.464, 0.271);
      p('box', bark, -3.492, 1.726, q, 0.273, 3.464, 0.21);
    }
    // Two frosted, curtained windows on the west wall.
    for (const s of sides) {
      const middle = s * 1.77;
      p('box', bark, -3.382, 2.062, middle, 0.19, 1.878, 2.226);
      p('box', 0x47899c, -3.249, 2.07, middle, 0.088, 1.607, 2.009);
      for (let j = 0; j < 3; j++) {
        p('cone', pine, -3.203, 1.722, middle - 0.466 + j * 0.498, 0.051, 0.767 + j * 0.16, 0.598);
        p(
          'cone',
          light,
          -3.191,
          1.924 + j * 0.064,
          middle - 0.466 + j * 0.498,
          0.056,
          0.348 + j * 0.088,
          0.278,
        );
      }
      for (const y of [1.266, 2.12]) {
        p('box', y < 2 ? light : oak, -3.121, y, middle, 0.112, 0.11, 2.052);
      }
      p('box', oak, -3.122, 2.061, middle, 0.109, 1.664, 0.131);
      for (const d of sides) {
        p('box', red, -3.078, 2.585, middle + 0.944 * d, 0.194, 1, 0.344, 0, 0, 0.152 * d);
        p('box', red, -3.079, 1.628, middle + 0.96 * d, 0.22, 0.912, 0.317, 0, 0, -0.121 * d);
        p('box', gold, -3.079, 2.069, middle + 1.018 * d, 0.258, 0.109, 0.292);
      }
      p('box', honey, -3.113, 3.061, middle, 0.255, 0.113, 2.613);
    }
    // Fireplace with brick surround, stockings, brass and fir wreath.
    p('box', bark, 0, 1.063, -3.188, 2.343, 2.121, 0.586);
    p('box', ink, 0, 0.632, -2.876, 1.471, 1.251, 0.064);
    p('box', 0x744246, 0, 0.11, -2.924, 2.624, 0.203, 1.032);
    for (let i = 0; i < 6; i++)
      for (const s of sides)
        p('box', i % 2 ? 0xac5845 : 0xa64a36, s * 0.942, 0.344 + i * 0.218, -2.84, 0.469, 0.201, 0.241);
    for (let i = 0; i < 4; i++) p('box', 0xb85042, -0.92 + i * 0.607, 1.633, -2.849, 0.586, 0.33, 0.24);
    p('box', honey, 0, 1.843, -2.986, 2.709, 0.159, 0.869);
    for (const s of sides) {
      p('drum', oak, 0, 0.334, -2.669, 0.205, 1.316, 0.208, 1.411 * s);
      p('box', red, s * 0.863, 1.525, -2.539, 0.24, 0.543, 0.113, 0.137 * s);
      p('box', cream, s * 0.817, 1.738, -2.539, 0.299, 0.154, 0.13);
      p('box', red, s * 0.954, 1.263, -2.538, 0.387, 0.15, 0.115);
    }
    for (let i = 0; i < 20; i++) {
      const a = (tau * i) / 20;
      p(
        'stone',
        i % 2 ? pine : 0x207456,
        0.425 * Math.cos(a),
        2.565 + 0.424 * Math.sin(a),
        -3.296,
        0.281,
        0.316,
        0.221,
      );
      if (i % 3 === 0)
        p('stone', red, 0.427 * Math.cos(a), 2.56 + 0.421 * Math.sin(a), -3.161, 0.133, 0.132, 0.138);
    }
    for (let i = 0; i < 28; i++) {
      const x = 0.237 * i - 3.2,
        y = 3.22 - 0.328 * Math.abs(Math.sin(x * 0.967));
      p('stone', pine, x, y, -3.188, 0.338, 0.182, 0.207);
      if (i % 2 === 0) p('gem', i % 4 ? 0xffffa6 : gold, x, y - 0.139, -3.094, 0.162, 0.225, 0.145);
    }
    // Apron stringers and sconces.
    for (const x of [-2.447, 2.45]) {
      p('box', bark, x, 2.014, -3.283, 0.316, 0.761, 0.232);
      p('box', gold, x, 1.943, -3.104, 0.187, 0.322, 0.244);
      p('drum', cream, x, 2.202, -3.043, 0.194, 0.411, 0.196);
      p('gem', 0xffb63d, x, 2.49, -3.043, 0.19, 0.268, 0.186);
    }
  });
  const fire = new T.Group();
  fire.position.set(0, 0.32, -2.677);
  root.add(fire);
  detail(fire, (p) => {
    for (let i = -2; i <= 2; i++)
      p(
        'cone',
        i % 2 ? 0xff8322 : 0xffcb42,
        0.174 * i,
        0.257,
        0.043 * (i % 2),
        0.363,
        0.73 - 0.109 * Math.abs(i),
        0.363,
        0.211 * i,
      );
  });
  const glow = new T.PointLight(0xff8e29, 6, 4);
  glow.position.set(0, 0.771, -2.307);
  root.add(glow);
  return (t) => {
    const flicker = 1 + 0.144 * Math.sin(8 * t) + 0.082 * Math.sin(14 * t);
    fire.scale.y = flicker;
    glow.intensity = 5 * flicker;
  };
}
