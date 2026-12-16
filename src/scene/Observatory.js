import * as T from 'three';
import { detail } from './Art.js';
import { reach } from './SkillMotion.js';
import { observatoryHeight } from './WorkRoutes.js';

const { PI, sin, cos, abs, min, max } = Math;
const tau = 2 * PI,
  ease = T.MathUtils.smoothstep;
const brass = 0xc47c32,
  gold = 0xffca62,
  ivory = 0xffecae,
  wood = 0x723831;
const midnight = 0x202644,
  blue = 0x25567a,
  mint = 0x4eddd1,
  teal = 0x147977,
  ink = 0x352341;
const sides = [-1, 1];

function group(parent, x = 0, y = 0, z = 0) {
  const child = new T.Group();
  parent.add(child);
  child.position.set(x, y, z);
  return child;
}

// Keep the original stonework and warm lit windows. The old dome is part of
// the same baked mesh, so keep just the triangles below the roof cornice.
function platform(obs) {
  for (const { geometry } of obs.children) {
    const pos = geometry.attributes.position,
      keep = [];
    for (let i = 0; i < pos.count; i += 3) {
      if (max(pos.getY(i), pos.getY(i + 1), pos.getY(i + 2)) < 2.81) keep.push(i, i + 1, i + 2);
    }
    geometry.setIndex(keep);
  }
  const deck = group(obs, 0, 2.88);
  detail(deck, (add) => {
    for (const [r, y, c] of [
      [4.41, -0.32, wood],
      [4.73, -0.24, brass],
      [4.92, -0.16, midnight],
      [4.95, -0.08, gold],
      [4.83, -0.04, ink],
      [4.58, -0.036, blue],
    ]) {
      add('drum', c, 0, y, 0, r, 0.075, r);
    }
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48,
        x = sin(a),
        z = cos(a);
      for (const r of [1.75, 2.12, 2.39]) {
        add('box', r > 2.2 ? brass : gold, x * r, 0.01, z * r, 0.132 * r, 0.012, 0.028, 0, a);
      }
      add('box', i % 3 ? brass : ivory, x * 1.95, 0.013, z * 1.95, 0.024, 0.012, i % 3 ? 0.11 : 0.26, 0, a);
      if (i % 3 || z > 0.91) continue;
      add('box', midnight, 2.25 * x, -0.32, 2.25 * z, 0.22, 0.41, 0.28, 0, a);
      add('gem', gold, 2.4 * x, -0.26, 2.4 * z, 0.23, 0.32, 0.12, 0, a);
    }
    for (let i = 0; i < 14; i++) {
      const z = 2.35 + ((13.5 - i) * 3) / 14,
        y = -2.88 + ((i + 1) * 2.88) / 14;
      add('box', wood, 0, y - 0.151, z, 1.74, 0.23, 0.225);
      add('box', i % 2 ? 0xcd8a59 : 0xb6704b, 0, y - 0.034, z, 1.83, 0.063, 0.254);
      add('box', midnight, 0, y - 0.13, z + 0.121, 0.88, 0.254, 0.031);
      add('box', teal, 0, y, z, 0.88, 0.013, 0.234);
      for (const s of sides) {
        add('box', gold, s * 0.398, y + 0.006, z, 0.035, 0.014, 0.24);
        if (i % 3 !== 1) continue;
        add('drum', wood, s * 0.799, y + 0.16, z, 0.127, 1.03, 0.127);
        add('drum', brass, s * 0.799, y + 0.592, z, 0.172, 0.11, 0.172);
        add('gem', gold, s * 0.799, y + 0.715, z, 0.16, 0.234, 0.16);
      }
    }
    for (const s of sides) {
      add('box', wood, s * 0.799, -0.77, 3.85, 0.135, 0.145, 4.28, 0, 0, 0.765);
      add('box', brass, s * 0.799, -1.66, 3.85, 0.16, 0.22, 4.28, 0, 0, 0.765);
    }
  });
  return deck;
}

// Nested shutters turn on a common north-south axle. Each curved rib slides
// under its neighbour, clearing the whole zenith when someone climbs the steps.
function dome(deck) {
  const shutters = [];
  const count = 6,
    arc = PI / (2 * count);
  for (const s of sides) {
    for (let i = 0; i < count; i++) {
      const r = 2.46 + 0.025 * i;
      const part = group(deck, 0, 0.027);
      const geom = new T.SphereGeometry(r, 5, 18, 0, arc + 0.009, 0, PI);
      geom.rotateX(-PI / 2);
      geom.rotateY(PI);
      geom.scale(s, 1, 1);
      const hues = [0x24455c, 0x236373, 0x1e7779, 0x237779, 0x2b8984, 0x36968e];
      const skin = new T.Mesh(
        geom,
        new T.MeshStandardMaterial({ color: hues[i], side: T.DoubleSide, flatShading: true }),
      );
      skin.castShadow = skin.receiveShadow = true;
      part.add(skin);
      detail(part, (add) => {
        for (let j = 0; j < 18; j++) {
          const angle = ((j + 0.5) * PI) / 18;
          for (const edge of [0, arc]) {
            const rib = r + 0.01,
              w = edge === 0 ? 0.028 : 0.047;
            add(
              'box',
              edge === 0 ? midnight : gold,
              s * rib * sin(angle) * cos(edge),
              rib * sin(angle) * sin(edge),
              -rib * cos(angle),
              0.052,
              w,
              r * 0.177,
              s * edge,
              s * (PI / 2 - angle),
            );
          }
          if (j % 3 === 1) {
            add(
              'gem',
              ivory,
              s * (r + 0.02) * sin(angle) * cos(arc * 0.5),
              (r + 0.02) * sin(angle) * sin(arc * 0.5),
              -r * cos(angle),
              0.14,
              0.15,
              0.15,
            );
          }
        }
      });
      shutters.push({ s, i, part });
    }
  }
  return (openness) => {
    for (const { part, s, i } of shutters) part.rotation.z = s * arc * i * (1 - openness);
  };
}

function gear(parent, x, y, z, radius, teeth) {
  const m = detail(parent, (add) => {
    add('drum', brass, 0, 0, 0, radius * 1.71, 0.086, radius * 1.71, 0, 0, PI / 2);
    add('drum', midnight, 0, 0, 0.035, radius * 1.24, 0.054, radius * 1.24, 0, 0, PI / 2);
    for (let i = 0; i < teeth; i++) {
      const a = (i * tau) / teeth;
      add(
        'box',
        gold,
        radius * 0.85 * sin(a),
        radius * 0.85 * cos(a),
        0,
        (radius * 2.68) / teeth,
        radius * 0.3,
        0.105,
        -a,
      );
      if (i % 2 === 0) add('box', brass, 0, 0, 0.074, 0.035, radius * 1.44, 0.023, -a);
    }
    add('drum', gold, 0, 0, 0.11, radius * 0.37, 0.134, radius * 0.37, 0, 0, PI / 2);
  });
  m.position.set(x, y, z);
  return m;
}

function telescope(deck) {
  detail(deck, (add) => {
    add('drum', midnight, 0, 0.084, -0.29, 1.45, 0.17, 1.45);
    add('drum', brass, 0, 0.193, -0.29, 1.29, 0.09, 1.29);
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3 + PI;
      add('drum', wood, 0.38 * sin(a), 0.876, -0.29 + 0.38 * cos(a), 0.183, 1.55, 0.183, 0, a, -0.333);
      add('drum', gold, 0.567 * sin(a), 0.39, -0.29 + 0.567 * cos(a), 0.216, 0.175, 0.216, 0, a, -0.333);
    }
    add('drum', brass, 0, 1.474, -0.29, 0.815, 0.169, 0.815);
    for (const s of sides) {
      add('box', brass, s * 0.368, 1.863, -0.29, 0.104, 0.755, 0.299);
      add('drum', gold, s * 0.432, 2.157, -0.29, 0.35, 0.195, 0.35, PI / 2);
      add('gem', blue, s * 0.547, 2.157, -0.29, 0.142, 0.237, 0.237);
    }
  });
  const pivot = group(deck, 0, 2.157, -0.29);
  pivot.name = 'Brass telescope';
  detail(pivot, (add) => {
    for (const [c, z, r, len] of [
      [midnight, -0.86, 0.71, 1.12],
      [teal, -0.85, 0.72, 0.9],
      [brass, -1.49, 0.827, 0.195],
      [gold, -1.59, 0.86, 0.059],
      [mint, -1.623, 0.71, 0.04],
      [brass, -0.288, 0.675, 0.17],
      [blue, 0.085, 0.526, 0.597],
      [gold, 0.412, 0.569, 0.117],
      [brass, 0.633, 0.345, 0.375],
      [midnight, 0.878, 0.242, 0.205],
      [gold, 1, 0.231, 0.063],
      [ink, 1.091, 0.161, 0.175],
    ]) {
      add('drum', c, 0, 0, z, r, len, r, 0, 0, PI / 2);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10;
      add('box', gold, 0.358 * sin(a), 0.358 * cos(a), -0.811, 0.044, 0.045, 1.035, -a);
      add('gem', ivory, 0.365 * sin(a), 0.365 * cos(a), -0.8, 0.12, 0.099, 0.212, -a);
    }
    add('drum', midnight, 0, 0.388, -0.46, 0.162, 0.867, 0.162, 0, 0, PI / 2);
    add('drum', gold, 0, 0.388, -0.871, 0.192, 0.081, 0.192, 0, 0, PI / 2);
  });
  const large = gear(deck, -0.445, 1.496, -0.057, 0.31, 16);
  const small = gear(deck, -0.414, 1.059, -0.058, 0.18, 10);
  const wheel = gear(deck, 0.295, 1.546, 0.435, 0.219, 12);
  detail(deck, (add) => {
    add('box', brass, 0.295, 1.582, 0.178, 0.126, 0.139, 0.587);
  });
  return (phase, t, reading, opening) => {
    const adjust = sin(phase * tau);
    const extend = ease(opening, 0.3, 0.87);
    pivot.visible = opening > 0.12;
    pivot.scale.z = 0.46 + 0.54 * extend;
    pivot.rotation.x = extend * (reading ? 0.365 + 0.048 * adjust : 0.29 + 0.081 * sin(t * 0.43));
    pivot.rotation.y = reading ? -0.022 + 0.046 * adjust : 0.21 * sin(t * 0.23);
    large.rotation.z = reading ? -adjust * 0.611 : t * 0.247;
    small.rotation.z = 0.166 - large.rotation.z * 1.6;
    wheel.rotation.z = reading ? adjust : 0;
  };
}

// Each polyline uses the same ten-unit paper grid. The bound journal receives
// the very same drawing that is projected above the instrument.
const circle = (r, n = 12, x = 0, y = 0) =>
  Array.from({ length: n + 1 }, (_, i) => [x + r * cos((i * tau) / n), y + r * sin((i * tau) / n)]).flat();
const spiral = (sign) =>
  Array.from({ length: 21 }, (_, i) => [
    sign * i * 0.5 * cos(i * 0.271),
    sign * i * 0.37 * sin(i * 0.271),
  ]).flat();
const charts = {
  deedree: [
    [0, -8, 0, 5],
    [-5, -8, -2, -7, 0, -5, 2, -7, 5, -8],
    [-2, -4, -3, 0, -8, 1, -10, 4, -7, 6, -5, 6, -3, 9, 0, 10, 3, 9, 5, 6, 7, 6, 10, 4, 8, 1, 3, 0, 2, -4],
    [-5, 4, 0, -1, 5, 4],
    ...[-1, 1].flatMap((s) =>
      [2, 6].map((r) => [
        s * r,
        r - 1,
        s * (r + 2),
        r - 1,
        s * (r + 3),
        r + 2,
        s * (r + 1),
        r + 1,
        s * r,
        r - 1,
      ]),
    ),
  ],
  iridan: [
    [-10, -1, 10, -1, 7, -4, 3, -4, 2, -7, 5, -9, -5, -9, -2, -7, -3, -4, -8, -3, -10, -1],
    [-6, 4, -3, 9, 6, 6, 4, 1, -6, 4],
    [1, 3, -1, -1],
    [-10, 6, -8, 4],
    [9, 5, 7, 3],
  ],
  ameria: [
    [-11, 0, -7, 4, -2, 5, 3, 3, 6, 0, 11, 5, 10, 1, 11, -5, 6, 0, 3, -3, -2, -5, -7, -4, -11, 0],
    [-4, 4, -1, 8, 2, 4],
    [-4, -4, 0, -8, 2, -4],
    [-7, 1, -6, 1],
    [-1, 2, 2, 0, -2, -2],
  ],
  terra: [
    [-12, -6, -6, 4, -3, 0, 1, 9, 6, 1, 8, 4, 13, -6, -12, -6],
    [-6, -6, -3, 0],
    [-1, 4, 1, 3, 3, 5],
    [6, 1, 10, -6],
    [-1, -6, 0, -1, 3, 1, 5, -2, 3, -6],
    [0, -1, 3, -6],
    ...[-8, 7].map((x) => [x, 11, x - 1.4, 8, x, 6, x + 1.4, 8, x, 11]),
  ],
  vale: [
    [0, -9, -10, 1, -10, 5, -7, 8, -3, 8, 0, 5, 3, 8, 7, 8, 10, 5, 10, 1, 0, -9],
    [-8, 0, -4, 0, -2, 3, 0, -4, 2, 2, 4, 0, 8, 0],
  ],
  nysa: [
    [-10, 6, -3, 9, 4, 6, 10, 9, 10, -6, 4, -9, -3, -6, -10, -9, -10, 6],
    [-3, 9, -3, -6],
    [4, 6, 4, -9],
    [-8, -4, -6, 0, 1, 3, 7, -2],
    [5, -4, 9, 0],
    [5, 0, 9, -4],
  ],
  syllia: [
    [-4, 10, 2, 8, 5, 4, 6, 0, 5, -4, 2, -8, -4, -10, -9, 0, -4, 10],
    [-11, 0, 12, 0, 8, 3, 8, -3, 12, 0],
    [-11, -2, -8, 0, -11, 2],
  ],
  arachi: [circle(9, 16), [0, 9, 5, -7, -9, 3, 9, 3, -5, -7, 0, 9], circle(3, 6)],
  ko: [
    [-10, -6, -8, 1, -4, 6, 0, 9, 4, 6, 8, 1, 10, -6, 4, -8, 0, -6, -4, -8, -10, -6],
    [-8, 1, -4, 2, 0, 0, 4, 2, 8, 1],
    [-6, 0, -4, -3, -1, -2],
    [6, 0, 4, -3, 1, -2],
  ],
  tellus: [
    [0, 9, 4, 6, 9, 5, 8, -2, 5, -6, 0, -10, -5, -6, -8, -2, -9, 5, -4, 6, 0, 9],
    [0, 9, 0, -10],
    [-8, 1, 8, 1],
    [-5, 5, 0, 3, 5, 5],
  ],
  hyden: [
    [
      -11, 7, -7, 6, -4, 3, 0, -5, 4, 3, 7, 6, 11, 7, 9, 1, 5, -3, 1, -7, 0, -5, -1, -7, -5, -3, -9, 1, -11,
      7,
    ],
    [-10, 3, -6, 1, -3, -3],
    [10, 3, 6, 1, 3, -3],
    circle(2.4, 7, 0, 6),
  ],
  qimican: [
    [-9, 9, -3, 6, 0, 7, 3, 6, 9, 9, 8, 1, 6, -6, 0, -10, -6, -6, -8, 1, -9, 9],
    [-8, 1, -5, 3, 0, 1, 5, 3, 8, 1],
    circle(1.6, 5, -4, 0),
    circle(1.6, 5, 4, 0),
    [-2, -3, 2, -3, 0, -5, -2, -3],
  ],
  variel: [spiral(1), spiral(-1), circle(2.1, 6)],
  haemir: [
    [-11, -7, -11, -1, -7, 3, -3, -1, -3, -7, -11, -7],
    [-3, -7, -3, 5, 0, 10, 3, 5, 3, -7, -3, -7],
    [-3, 5, 3, 5],
    [-1, -7, -1, -3, 1, -3, 1, -7],
    [3, -7, 3, 0, 7, 4, 11, 0, 11, -7, 3, -7],
    [-7, 0, -7, -3],
    [7, 0, 7, -3],
    ...[-7, 0, 7].map((x) => [x - 0.7, -0.7, x + 0.7, -0.7, x + 0.7, -2, x - 0.7, -2, x - 0.7, -0.7]),
  ],
  rosaniya: [
    circle(3, 8),
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i * PI) / 4;
      return [
        3 * cos(a - 0.39),
        3 * sin(a - 0.39),
        9 * cos(a),
        9 * sin(a),
        3 * cos(a + 0.39),
        3 * sin(a + 0.39),
      ];
    }),
  ],
  ashtar: [
    [-9, -7, -4, -1, -1, 5, 1, 7, 10, 9, 7, 3, 2, 1, -7, -9, -9, -7],
    [-9, -3, -3, -9],
    [9, -7, 4, -1, 1, 5, -1, 7, -10, 9, -7, 3, -2, 1, 7, -9, 9, -7],
    [9, -3, 3, -9],
  ],
};

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// Deform each stroke in place, keeping repeated endpoints together.
function animateStar(point, id, k, x, y, phase, t) {
  const breath = sin(t * 2.3);
  let angle = 0;
  switch (id) {
    case 'deedree':
      y = ease(phase, 0.01, min(0.64, 0.32 + 0.044 * k)) * (y + 1) - 1;
      x += 0.059 * (1 + y) * breath;
      break;
    case 'iridan': {
      const strike = 0.5 - 0.5 * cos(2 * tau * phase);
      if (k === 1 || k === 2) {
        const lift = 0.57 * strike;
        y += lift * (k === 1 ? 1 : ease(y, -0.137, 0.41));
        x += lift * 0.63;
      } else if (k >= 3) y += (1 - strike) * 0.41;
      break;
    }
    case 'ameria':
      x += 0.27 * breath;
      y += (0.1 + 0.09 * max(0, x)) * sin(2.4 * x + t * 3.3);
      break;
    case 'terra':
      y += k < 6 ? 0.112 * sin(1.61 * t) : 0.181 * sin(2.7 * t + k * PI);
      break;
    case 'vale': {
      const beat = 1 + 0.12 * max(0, sin(5 * t)) ** 5 + 0.053 * max(0, sin(5 * t - 1.22)) ** 7;
      x *= beat;
      y *= k ? 1 + 0.55 * sin(x * 3 - 5 * t) : beat;
      break;
    }
    case 'nysa':
      x *= 0.875 + 0.125 * breath;
      y += 0.11 * sin(x * 2 + t * 2.3);
      break;
    case 'syllia':
      if (k > 0) x += 0.571 * ease(phase, 0.61, 0.86) - 0.194;
      else x += 0.15 * sin(phase * 5 * PI) * (1 - abs(y / 1.37));
      break;
    case 'arachi':
      angle = t * (k % 2 ? -0.239 : 0.24);
      break;
    case 'ko':
      if (k > 1) x += 0.103 * sin(2 * t);
      y += 0.084 * cos(t * 2 + x * 0.49);
      break;
    case 'tellus':
      x *= 0.87 + 0.13 * cos(3.1 * t);
      angle = -0.167 * breath;
      break;
    case 'hyden':
      if (k < 3) y += 0.31 * abs(x) * sin(3.2 * t);
      else y += 0.087 * cos(3.2 * t);
      break;
    case 'qimican':
      if (k === 2 || k === 3) y *= 1 - 0.93 * ease(sin(5 * t), 0.88, 0.999);
      y += 0.098 * breath;
      angle = 0.088 * cos(2.7 * t);
      break;
    case 'variel':
      angle = t * 0.51;
      break;
    case 'haemir':
      y = (y + 1) * ease(phase, 0.015, min(0.59, 0.26 + k * 0.051)) - 1;
      if (k >= 7) y += 0.027 * sin(6 * t + k);
      break;
    case 'rosaniya':
      if (k) {
        const bloom = 1 + 0.113 * sin(3 * t + k);
        x *= bloom;
        y *= bloom;
      }
      angle = t * 0.134;
      break;
    case 'ashtar':
      angle = (k < 2 ? 1 : -1) * (0.31 * cos(tau * phase) - 0.061);
      break;
  }
  point.set(x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle), 0.01);
}

function starscape(deck, quill) {
  const sky = group(deck, 1.42, 3.78, -2.15);
  sky.name = 'Celestial map';
  sky.rotation.y = -0.61;
  sky.rotation.x = -0.101;
  const veil = paint(1024, 768, (c) => {
    let seed = 1243;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.save();
    c.translate(512, 384);
    c.scale(1.33, 1);
    const g = c.createRadialGradient(0, 0, 82, 0, 0, 378);
    g.addColorStop(0, '#0d1943');
    g.addColorStop(0.55, '#1f2b62');
    g.addColorStop(0.77, '#38448cca');
    g.addColorStop(1, '#67358b00');
    c.fillStyle = g;
    c.fillRect(-384, -384, 768, 768);
    c.restore();
    for (let i = 0; i < 77; i++) {
      const x = rand() * 746 + 139;
      glow(c, x, 502 - x * 0.23 + rand() * 96 - 48, 24 + rand() * 95, i % 2 ? '#24cee422' : '#df73ff21');
    }
    for (let i = 0; i < 884; i++) {
      const a = rand() * tau,
        r = rand() ** 0.5 * 337,
        x = 512 + cos(a) * r * 1.31,
        y = 384 + sin(a) * r;
      c.fillStyle = i % 4 ? '#b4faff98' : '#ffe5a68a';
      const k = rand() * 2.34 + 0.61;
      c.fillRect(x, y, k, k);
      if (i % 21 === 0) glow(c, x, y, 9, '#63dfffcc');
    }
  });
  const skyMaterial = new T.MeshBasicMaterial({
    map: veil,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: T.DoubleSide,
  });
  const canopy = new T.Mesh(new T.PlaneGeometry(8.5, 6.37), skyMaterial);
  canopy.position.z = -0.46;
  canopy.renderOrder = 1;
  sky.add(canopy);
  const flare = paint(96, 96, (c) => {
    glow(c, 48, 48, 48, '#fec137b8');
    c.fillStyle = '#fffdd5';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        r = i % 2 ? 5.1 : 31;
      c.lineTo(48 + cos(a) * r, 48 + sin(a) * r);
    }
    c.fill();
  });
  const starMaterial = new T.MeshBasicMaterial({
    map: flare,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: T.DoubleSide,
  });
  const stars = new T.InstancedMesh(new T.PlaneGeometry(), starMaterial, 64);
  stars.renderOrder = 3;
  stars.frustumCulled = false;
  sky.add(stars);
  const geo = new T.BufferGeometry();
  const coords = new T.BufferAttribute(new Float32Array(64 * 6), 3);
  geo.setAttribute('position', coords);
  const lines = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({ color: 0xffe393, transparent: true, depthWrite: false, toneMapped: false }),
  );
  lines.frustumCulled = false;
  lines.renderOrder = 2;
  sky.add(lines);
  // Ink traces the resting illustration, independently of the moving sky.
  const page = geo.clone();
  const ink = page.attributes.position;
  const journal = new T.LineSegments(page, new T.LineBasicMaterial({ color: 0x404779 }));
  journal.name = 'Enchanted sketch';
  const nib = new T.Sprite(
    new T.SpriteMaterial({ map: flare, color: 0x43feff, depthWrite: false, toneMapped: false }),
  );
  nib.name = 'Ink spark';
  nib.raycast = () => {};
  deck.add(nib);
  journal.frustumCulled = false;
  journal.position.set(-0.552, 1.064, 0.777);
  journal.scale.setScalar(0.095);
  journal.rotation.x = -PI / 2 + 0.22;
  deck.add(journal);
  const point = new T.Object3D();
  return {
    show(id, t, phase, opacity, night) {
      const paths = Object.hasOwn(charts, id) ? charts[id] : charts.deedree;
      sky.visible = opacity > 0.01;
      journal.visible = sky.visible && phase > 0.454;
      nib.visible = journal.visible && phase < 0.895;
      if (!sky.visible) return;
      skyMaterial.opacity = opacity * (1 - 0.144 * night);
      const intensity = opacity * (1 - 0.61 * ease(phase, 0.895, 1));
      starMaterial.opacity = lines.material.opacity = intensity;
      const honey = id === 'ameria' || id === 'haemir';
      lines.material.color.setHex(honey ? 0xffb932 : 0xffe393);
      starMaterial.color.setHex(honey ? 0xffce61 : 0xffffff);
      let count = 0,
        segments = 0;
      for (let k = 0; k < paths.length; k++) {
        const path = paths[k];
        for (let j = 0; j < path.length; j += 2) {
          const x = path[j] * 0.137,
            y = path[j + 1] * 0.137;
          if (j > 0) {
            coords.setXYZ(segments, point.position.x, point.position.y, 0.005);
            ink.setXYZ(segments++, path[j - 2] * 0.137, path[j - 1] * 0.137, 0.005);
          }
          animateStar(point.position, id, k, x, y, phase, t);
          if (j > 0) {
            coords.setXYZ(segments, point.position.x, point.position.y, 0.005);
            ink.setXYZ(segments++, x, y, 0.005);
          }
          const windowLight = id === 'haemir' && k >= 7;
          point.scale.setScalar((windowLight ? 0.425 : j % 6 ? 0.18 : 0.295) + 0.051 * sin(t * 4 + count));
          point.updateMatrix();
          stars.setMatrixAt(count++, point.matrix);
        }
      }
      const draw = 0.08 + 0.92 * ease(phase, 0, 0.65);
      stars.count = Math.ceil(count * draw);
      stars.instanceMatrix.needsUpdate = coords.needsUpdate = true;
      geo.setDrawRange(0, 2 * Math.floor((segments * draw) / 2));
      const written = (ease(phase, 0.451, 0.863) * segments) / 2;
      const i = 2 * min(segments / 2 - 1, Math.floor(written));
      page.setDrawRange(0, 2 * Math.floor(written));
      ink.needsUpdate = true;
      point.position.fromBufferAttribute(ink, i);
      nib.position.fromBufferAttribute(ink, i + 1).lerp(point.position, 1 - (written - i / 2));
      nib.position.multiplyScalar(journal.scale.x).applyQuaternion(journal.quaternion).add(journal.position);
      nib.position.y += 0.01;
      nib.scale.setScalar(0.17 + 0.045 * sin(t * 25));
      quill.position.copy(nib.position);
    },
  };
}

function archives(deck) {
  const tiers = [];
  const levels = [25, 50, 75, 99, 120];
  // Each milestone adds a permanent part to the student astronomer's studio.
  tiers.push(
    detail(deck, (add) => {
      for (let i = 0; i < 4; i++) {
        add(
          'box',
          [teal, midnight, wood, blue][i],
          1.56,
          0.155 + i * 0.19,
          0.33,
          0.73,
          0.182,
          0.532,
          0,
          sin(i) * 0.25,
        );
        add('box', ivory, 1.56, 0.151 + i * 0.19, 0.355, 0.723, 0.102, 0.55, 0, sin(i) * 0.25);
      }
      add('drum', gold, 1.55, 0.84, 0.33, 0.39, 0.102, 0.39);
      add('gem', mint, 1.55, 1.059, 0.33, 0.338, 0.437, 0.338);
    }),
  );
  tiers.push(
    detail(deck, (add) => {
      for (const s of sides) {
        const x = 1.739 * s;
        add('drum', brass, x, 0.512, -0.938, 0.125, 1.012, 0.125);
        add('drum', midnight, x, 1.059, -0.938, 0.436, 0.097, 0.436);
        add('roof', teal, x, 1.652, -0.938, 0.523, 0.326, 0.523);
        add('gem', brass, x, 1.876, -0.938, 0.145, 0.201, 0.145);
      }
    }),
  );
  tiers.push(
    detail(deck, (add) => {
      for (let i = 0; i < 36; i++) {
        const a = (i * tau) / 36;
        add('box', gold, 2.17 * sin(a), 0.073, 2.17 * cos(a), 0.388, 0.043, 0.042, 0, a);
        if (i % 3 === 0)
          add('gem', i % 2 ? mint : ivory, 2.17 * sin(a), 0.091, 2.17 * cos(a), 0.174, 0.174, 0.174);
      }
    }),
  );
  for (const s of sides)
    tiers.push(
      detail(deck, (add) => {
        const x = s * 1.331;
        for (let i = 0; i < 3; i++)
          add(
            'drum',
            i % 2 ? blue : brass,
            x,
            0.18 + i * 0.36,
            -1.295,
            0.312 - i * 0.084,
            0.381,
            0.312 - i * 0.084,
          );
        add('gem', s === 1 ? gold : mint, x, 1.274, -1.295, 0.372, 0.504, 0.372);
        for (let i = 0; i < 12; i++) {
          const a = (i * tau) / 12;
          add('box', gold, x + 0.338 * sin(a), 1.274 + 0.338 * cos(a), -1.295, 0.187, 0.047, 0.046, -a);
        }
      }),
    );
  const lamps = detail(tiers[1], (add) => {
    for (const s of sides) add('drum', ivory, s * 1.739, 1.302, -0.938, 0.32, 0.44, 0.32);
  });
  lamps.material.emissive.setHex(0xff932c);
  const halo = new T.SpriteMaterial({
    map: paint(64, 64, (c) => glow(c, 32, 32, 32, '#ffae46ac')),
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (const s of sides) {
    const light = new T.Sprite(halo);
    light.raycast = () => {}; // A halo never occludes the camera or intercepts clicks.
    light.position.set(s * 1.739, 1.302, -0.938);
    light.scale.setScalar(1.62);
    tiers[1].add(light);
  }
  return {
    setLevel: (level) => tiers.forEach((tier, i) => (tier.visible = level >= levels[i])),
    illuminate(night) {
      lamps.material.emissiveIntensity = 0.12 + 1.84 * night;
      halo.opacity = night;
    },
  };
}

function writingDesk(deck) {
  detail(deck, (add) => {
    for (const x of [-0.963, -0.238]) add('box', wood, x, 0.48, 0.675, 0.099, 0.93, 0.099);
    add('box', wood, -0.674, 0.899, 0.71, 1.209, 0.132, 0.612);
    add('box', brass, -0.674, 0.867, 0.71, 1.222, 0.031, 0.623);
    add('box', ink, -0.509, 0.984, 0.779, 0.81, 0.065, 0.46, 0, 0, 0.22);
    for (const s of sides) {
      add('box', ivory, -0.509 + s * 0.19, 1.021, 0.779, 0.377, 0.06, 0.431, -s * 0.04, 0, 0.22);
      add('box', 0xfff3d6, -0.509 + s * 0.19, 1.049, 0.779, 0.377, 0.006, 0.431, -s * 0.04, 0, 0.22);
    }
    add('box', 0x984140, -0.547, 1.008, 1.017, 0.053, 0.023, 0.105, 0, 0, 0.22);
    // Inkwell, brass-footed glass collector and etched volume marks.
    add('drum', midnight, -0.962, 1.019, 0.88, 0.105, 0.122, 0.105);
    add('drum', gold, -0.962, 1.088, 0.88, 0.11, 0.029, 0.11);
    add('drum', brass, -1.08, 1.009, 0.576, 0.373, 0.083, 0.373);
    add('drum', gold, -1.08, 1.521, 0.576, 0.318, 0.063, 0.318);
    for (let i = 0; i < 5; i++) {
      add('box', ivory, -1.207, 1.12 + 0.071 * i, 0.668, 0.063, 0.016, 0.032, 0, -0.63);
    }
  });
  const jar = new T.Mesh(
    new T.CylinderGeometry(0.143, 0.182, 0.452, 10),
    new T.MeshStandardMaterial({ color: 0x91fff7, transparent: true, opacity: 0.47, depthWrite: false }),
  );
  jar.position.set(-1.08, 1.274, 0.576);
  deck.add(jar);
  const fill = detail(deck, (add) => add('drum', ivory, 0, 0.5, 0, 0.287, 1, 0.287));
  fill.position.set(-1.08, 1.055, 0.576);
  fill.name = 'Stored stardust';
  fill.material.emissive.setHex(0x76dfff);
  const gilt = fill.clone();
  gilt.name = 'Stored golden stardust';
  gilt.material = fill.material.clone();
  gilt.material.emissive.setHex(0xffab26);
  deck.add(gilt);
  const quill = detail(deck, (add) => {
    add('drum', wood, 0, 0.185, 0, 0.036, 0.384, 0.036);
    add('gem', ivory, 0, 0.468, 0, 0.083, 0.392, 0.137);
    add('gem', mint, 0, 0.528, 0, 0.132, 0.379, 0.177);
    add('gem', ink, 0, 0.022, 0, 0.045, 0.102, 0.044);
  });
  quill.rotation.z = 0.87;
  quill.name = 'Star chart quill';
  return { quill, fill, gilt };
}

function planets(deck) {
  const planets = [];
  for (const [i, c] of [mint, 0xfa9e5c, 0x7e84ea].entries()) {
    const p = detail(deck, (add) => {
      add('stone', c, 0, 0, 0, 0.29, 0.29, 0.29);
      if (i === 1) {
        for (let j = 0; j < 14; j++) {
          const a = (j * tau) / 14;
          add('box', ivory, 0.248 * sin(a), 0, 0.248 * cos(a), 0.122, 0.036, 0.037, 0, a);
        }
      } else add('stone', ivory, 0.203, 0.072, 0.088, 0.079, 0.079, 0.079);
    });
    p.material.emissive.setHex(0x512533);
    p.rotation.z = 0.43;
    planets.push(p);
  }
  return (t, openness) => {
    planets.forEach((planet, i) => {
      const a = t * (0.42 - i * 0.045) + (i * tau) / 3;
      planet.visible = openness > 0.41;
      planet.position.set(1.42 + 2.14 * cos(a), 3.78 + 1.48 * sin(a), -2.15 + 1.415 * cos(a) + 0.12 * sin(a));
      planet.rotation.y = t;
      planet.scale.setScalar(ease(openness, 0.41, 0.93));
    });
  };
}

function rewards(deck, fill, gilt) {
  let age = Infinity,
    golden = false;
  const dust = new T.InstancedMesh(
    new T.OctahedronGeometry(0.064),
    new T.MeshBasicMaterial({ color: ivory, toneMapped: false }),
    22,
  );
  dust.frustumCulled = false;
  deck.add(dust);
  const comet = detail(deck, (add) => {
    add('stone', ivory, 0, 0, 0, 0.236, 0.236, 0.236);
    for (let i = 0; i < 8; i++) {
      const h = 0.12 - i * 0.014;
      add('gem', i % 2 ? ivory : gold, i * 0.157, i * 0.08, i * 0.067, 0.369, h, h, 0.431, -0.41);
    }
  });
  comet.name = 'Golden shooting star';
  comet.material.emissive.setHex(0xffb321);
  comet.renderOrder = 4;
  const star = new T.Object3D();
  return {
    reward({ dust: count, goldenDust }) {
      if (!(count || goldenDust)) return;
      age = 0;
      golden = !!goldenDust;
      dust.material.color.setHex(golden ? gold : 0xaffffd);
    },
    update(dt, active, account) {
      age = active ? age + dt : Infinity;
      const hot = age < 1.34;
      comet.visible = hot && golden && age < 0.57;
      if (comet.visible) comet.position.set(2.83 - 7.4 * age, 5.04 - 2.79 * age, -0.84 - age * 2.67);
      dust.visible = hot;
      // Both bands show current stock, including imported and spent dust.
      // Compress large reserves so the jar never spills past its rim.
      const white = Math.log1p(account?.stardust || 0);
      const yellow = Math.log1p(account?.goldenStardust || 0);
      const unit = 0.428 / (4 + white + yellow);
      fill.visible = white > 0;
      gilt.visible = yellow > 0;
      fill.scale.y = unit * white;
      gilt.scale.y = unit * yellow;
      gilt.position.y = fill.position.y + fill.scale.y;
      fill.material.emissiveIntensity = gilt.material.emissiveIntensity = hot ? 1.77 : 0.58;
      if (!hot) return;
      for (let i = 0; i < dust.count; i++) {
        const f = ease(age, 0.012 * i, 0.775 + 0.021 * i),
          a = i * 2.4 + f * tau;
        star.position.set(
          -1.08 + (1 - f) * (1.3 + cos(a) * 0.58),
          1.274 + 2.71 * (1 - f),
          0.576 + (1 - f) * (-2.11 + sin(a) * 0.651),
        );
        star.scale.setScalar(sin(f * PI) * 1.35);
        star.updateMatrix();
        dust.setMatrixAt(i, star.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;
    },
  };
}

export function observatory(obs) {
  const deck = platform(obs);
  deck.name = 'Observatory terrace';
  const adjust = telescope(deck),
    open = dome(deck),
    orbit = planets(deck);
  const desk = writingDesk(deck),
    atlas = starscape(deck, desk.quill),
    drops = rewards(deck, desk.fill, desk.gilt);
  const { setLevel, illuminate } = archives(deck);
  setLevel(1);
  let aperture = 0,
    age = 0;
  return {
    setLevel,
    reward: drops.reward,
    rise: 0,
    update(h, act, t, dt, env, handwork, account) {
      const pos = h.root.position;
      illuminate(env?.night ?? 0);
      const y = observatoryHeight(pos.x, pos.z);
      if (y != null && h.isMoving) pos.y = y;
      const studying = act?.type === 'astrology';
      const active = studying && !h.isMoving;
      const near = abs(pos.x) < 1.3 && pos.z < -18.51 && pos.z > -28;
      const opening = (near && studying) || y != null;
      aperture = T.MathUtils.clamp(aperture + dt * (opening ? 2.04 : -1.08), 0, 1);
      const phase = active ? h.skillPhase : 0;
      age = active ? age + dt : 0;
      this.rise = ease(age, 0.44, 1.75) * ease(phase, 0.3, 0.655) * (1 - ease(phase, 0.86, 1));
      open(ease(aperture, 0, 1));
      adjust(phase, t, active, aperture);
      orbit(t, aperture);
      atlas.show(act?.constId, t, phase, ease(age, 0.055, 0.536), env?.night || 0);
      drops.update(dt, active, account);
      const write = ease(phase, 0.402, 0.613) * (1 - ease(phase, 0.847, 0.99));
      desk.quill.visible = active && write > 0.09;
      if (!active) return;
      h.handItemGroup.visible = handwork.root.visible = false;
      h.workpiece = null;
      const a = phase * tau;
      h.torsoGroup.rotation.set(0.071 + 0.34 * write, -0.108 * sin(a) + 0.238 * write, 0);
      h.headGroup.rotation.set(-0.318 + 0.79 * write - 0.102 * sin(a), 0.231 * write, 0);
      const qx = -desk.quill.position.x,
        qz = 1.38 - desk.quill.position.z;
      reach(
        h,
        'right',
        0.212 + (qx - 0.265) * write,
        1.534 - 0.37 * write,
        0.562 + (qz - 0.58) * write,
        -0.22,
      );
      reach(h, 'left', -0.301 - 0.084 * sin(a), 1.472 + 0.073 * cos(a) - 0.309 * write, 0.64 - 0.112 * write);
    },
  };
}
