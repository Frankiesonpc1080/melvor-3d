import * as T from 'three';
import { detail } from './Art.js';

const ink = 0x253049,
  plum = 0x51375e,
  gold = 0xfac064,
  bronze = 0xbf703b,
  ivory = 0xffefc4;
const violet = 0xa685fc,
  azure = 0x7ce4ff,
  rose = 0xf54e7c,
  teal = 0x166262;
const sides = [-1, 1];

function ring(n, draw) {
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    draw(Math.sin(a), Math.cos(a), a, i);
  }
}

// A segmented ring in a tilted plane. Its lower edge always clears the dais.
function hoop(add, r, angle, color) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  ring(32, (x, y, a, i) => {
    add('box', i % 4 ? color : ivory, r * x, r * y * c, r * y * s, 0.209 * r, 0.046, 0.051, -a, 0, angle);
    if (i % 8 === 0) add('gem', azure, r * x, r * y * c, r * y * s, 0.15, 0.224, 0.156, -a, 0, angle);
  });
}

function observatory(add) {
  hoop(add, 0.955, 0.47, gold);
  hoop(add, 0.774, 2.12, violet);
  add('gem', 0x5364d7, 0, 0, 0, 1.008, 1.568, 1.008);
  ring(6, (x, z, a, i) => {
    add('gem', i % 2 ? violet : azure, 0.332 * x, 0, 0.332 * z, 0.273, 1.116, 0.268, 0, a);
    for (const s of sides)
      add('gem', gold, x * 0.206, s * 0.537, z * 0.206, 0.117, 0.327, 0.143, 0, a, -s * 0.45);
    add('gem', ivory, 0.486 * x, 0, 0.486 * z, 0.116, 0.26, 0.108, 0, a);
  });
  for (const s of sides) add('gem', azure, 0, s * 0.832, 0, 0.24, 0.377, 0.24);
}

function sun(add) {
  // Two perpendicular sunbursts keep the winged star legible while turning.
  for (const a of [0, Math.PI / 2]) {
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const r = s * (0.431 + i * 0.115);
        add(
          'gem',
          i === 1 ? gold : ivory,
          r * Math.cos(a),
          0.033 + i * 0.091,
          -r * Math.sin(a),
          0.141,
          0.486 - 0.054 * i,
          0.118,
          -s * 0.761,
          a,
        );
      }
    }
  }
  add('stone', gold, 0, 0, 0, 0.688, 0.71, 0.688);
  ring(8, (x, z, a, i) => {
    add('gem', i % 2 ? ivory : 0xffd05c, x * 0.318, 0, z * 0.318, 0.143, 0.419, 0.094, 0, a);
  });
  for (const s of sides) add('gem', ivory, 0, s * 0.404, 0, 0.194, 0.435, 0.194);
}

function foxSpirit(add) {
  add('stone', 0xc2345a, 0, -0.212, -0.037, 0.867, 0.875, 0.904);
  add('stone', ivory, 0, -0.206, 0.214, 0.635, 0.678, 0.537);
  add('stone', rose, 0, 0.203, 0.117, 1.018, 0.857, 0.881);
  for (const s of sides) {
    add('cone', 0xb42553, s * 0.327, 0.631, 0.061, 0.424, 0.635, 0.42, -s * 0.313);
    add('gem', 0xffa978, s * 0.335, 0.623, 0.205, 0.216, 0.394, 0.148, -s * 0.305);
    add('stone', ivory, s * 0.243, 0.113, 0.377, 0.435, 0.263, 0.247, s * 0.186);
    add('stone', ink, s * 0.181, 0.238, 0.509, 0.108, 0.146, 0.063);
    add('stone', ivory, s * 0.181 + 0.014, 0.259, 0.538, 0.037, 0.043, 0.024);
    add('stone', 0xe44962, s * 0.182, -0.376, 0.368, 0.239, 0.318, 0.237, -s * 0.378);
    add('stone', 0xd93967, s * 0.572, -0.103, -0.276, 0.387, 0.838, 0.516, -s * 0.482);
    add('cone', ivory, s * 0.768, 0.227, -0.312, 0.384, 0.508, 0.448, -s * 0.672);
  }
  add('gem', gold, 0, 0.438, 0.503, 0.136, 0.211, 0.063);
  add('stone', ink, 0, 0.105, 0.516, 0.132, 0.089, 0.086);
  add('stone', gold, 0, -0.158, 0.496, 0.179, 0.183, 0.162);
  add('box', bronze, 0, -0.175, 0.581, 0.119, 0.032, 0.023);
  ring(9, (x, z, a, i) =>
    add('gem', i % 2 ? gold : 0xff9abb, 1.018 * x, 0.222 * z, 1.015 * z, 0.081, 0.182, 0.084, -x * 0.263),
  );
}

function kettle(group, floaters) {
  const contour = [
    [0.57, 0.226],
    [0.768, 0.32],
    [0.908, 0.504],
    [0.946, 0.702],
    [0.916, 0.845],
    [0.856, 0.945],
    [0.891, 1.049],
    [0.952, 1.081],
    [0.964, 1.164],
    [0.881, 1.199],
    [0.823, 1.145],
    [0.803, 0.921],
  ];
  const shell = new T.LatheGeometry(
    contour.map(([r, y]) => new T.Vector2(r, y)),
    20,
  );
  const pot = new T.Mesh(
    shell,
    new T.MeshStandardMaterial({
      color: 0x284353,
      metalness: 0.38,
      roughness: 0.426,
      flatShading: true,
      side: T.DoubleSide,
    }),
  );
  pot.castShadow = pot.receiveShadow = true;
  group.add(pot);
  detail(group, (add) => {
    add('drum', 0x2fca90, 0, 1.064, 0, 1.672, 0.114, 1.672);
    ring(20, (x, z, a, i) => {
      add('box', i % 2 ? bronze : gold, 0.93 * x, 1.169, 0.93 * z, 0.291, 0.05, 0.061, 0, a);
      if (i % 2) add('gem', gold, 0.94 * x, 0.664, 0.94 * z, 0.137, 0.216, 0.088, 0, a);
      add('box', i % 2 ? gold : bronze, 0.938 * x, 0.829, 0.938 * z, 0.288, 0.076, 0.039, 0, a);
      const u = 0.142 + i * 0.026;
      add('stone', i % 2 ? 0x83f7b3 : 0x51e3a1, x * u, 1.124, z * u, 0.123, 0.026, 0.235, 0, a + 1.333);
    });
    for (const s of sides) {
      add('box', bronze, s * 0.64, 0.25, 0.38, 0.143, 0.376, 0.18, -s * 0.418);
      add('box', bronze, s * 0.64, 0.25, -0.38, 0.143, 0.376, 0.18, -s * 0.418);
      add('stone', gold, s * 1.093, 0.921, 0, 0.248, 0.196, 0.206);
    }
    add('drum', 0x783e2e, -0.496, 1.428, -0.29, 0.094, 1.364, 0.094, 0.522);
    add('stone', bronze, -0.824, 1.99, -0.29, 0.192, 0.224, 0.182);
  });
  const bubbles = detail(group, (add) => {
    ring(11, (x, z, a, i) => {
      const w = 0.062 + (0.09 * (i % 3)) / 2;
      add('stone', i % 2 ? 0x59ffc2 : 0xc5ffd5, x * 0.651, i * 0.069, z * 0.631, w, w, w);
      add('stone', ivory, x * 0.651 + 0.024, i * 0.069 + 0.035, z * 0.631 + 0.026, 0.029, 0.033, 0.03);
    });
  });
  floating(bubbles, 1.389, 3.24, floaters, 0x22c07d);
}

function floating(mesh, y, phase, floaters, light) {
  mesh.position.y = mesh.userData.baseY = y;
  mesh.userData.phase = phase;
  mesh.material.emissive.setHex(light);
  mesh.material.emissiveIntensity = 0.26;
  floaters.push(mesh);
}

export function relic(group, skill, floaters) {
  if (skill === 'herblore') return kettle(group, floaters);
  const altar = skill === 'prayer',
    rune = skill === 'runecrafting';
  detail(group, (add) => {
    if (altar) {
      add('box', 0xf6d399, 0, 0.634, 0, 2.028, 0.664, 1.18);
      for (const s of sides) {
        add('box', 0xecc08c, s * 0.541, 0.627, 0.583, 0.328, 0.566, 0.101);
        add('gem', teal, s * 0.541, 0.662, 0.659, 0.222, 0.39, 0.064);
        add('box', bronze, s * 0.756, 1.135, -0.614, 0.184, 1.946, 0.184);
        add('gem', gold, s * 0.756, 2.129, -0.614, 0.28, 0.404, 0.28);
        add('box', 0xebc385, s * 0.378, 2.405, -0.614, 0.976, 0.151, 0.195, -s * 0.643);
      }
      add('gem', gold, 0, 2.724, -0.614, 0.277, 0.468, 0.278);
    } else {
      const y = rune ? 0.209 : 0.028;
      add('drum', ink, 0, y, 0, rune ? 3.222 : 3.582, rune ? 0.404 : 0.103, rune ? 3.222 : 3.582);
      ring(24, (x, z, a, i) => {
        const r = rune ? 1.587 : 1.617;
        add(
          'box',
          i % 2 ? plum : ink,
          x * r,
          rune ? 0.225 : 0.071,
          z * r,
          0.412,
          rune ? 0.314 : 0.086,
          rune ? 0.137 : 0.359,
          0,
          a,
        );
        add(
          'gem',
          i % 3 ? gold : rune ? violet : rose,
          x * r,
          rune ? 0.397 : 0.127,
          z * r,
          0.221,
          0.094,
          0.208,
          0,
          a,
        );
        if (!rune) add('box', rose, 1.427 * x, 0.111, 1.427 * z, 0.377, 0.053, 0.064, 0, a);
      });
    }
  });
  const moving = detail(group, altar ? sun : rune ? observatory : foxSpirit);
  moving.name = skill + ' relic';
  floating(
    moving,
    altar ? 2.055 : rune ? 1.986 : 1.494,
    altar ? 1.8 : rune ? 0 : 2.5,
    floaters,
    altar ? 0xffbd32 : rune ? 0x686eff : 0xf55371,
  );
}
