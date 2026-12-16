import * as T from 'three';
import { detail } from './Art.js';

const cream = 0xffefd0,
  ink = 0x302333,
  holly = 0x24565a,
  cocoa = 0x733f32;
const designs = [
  // Height, skin, hair, everyday, coat, wellies
  ['Pip', 0.645, 0xc88258, 0x3c2327, 0x248e87, 0xf9af22, 0xab3035],
  ['Clover', 0.706, 0xffc498, 0xbd5427, 0x8b4989, 0xd13758, 0xffc238],
  ['Ori', 0.61, 0x985232, 0x251923, 0xd76837, 0x2694b0, 0x93bb3a],
  ['Kit', 0.681, 0xf1ac78, 0x452634, 0x3974ac, 0x789836, 0xf38b2f],
];

function face(add, k, gear, skin, hair, coat, trim) {
  const bun = k === 1,
    curls = k === 2;
  add('face', skin, 0, 0.294, 0, 0.709, 0.669, 0.682);
  for (const s of [-1, 1]) {
    add('stone', skin, s * 0.339, 0.253, 0, 0.147, 0.207, 0.144);
    add('stone', ink, s * 0.151, 0.3, 0.332, 0.093, 0.134, 0.061);
    add('stone', cream, s * 0.151 + 0.012, 0.338, 0.362, 0.043, 0.046, 0.019);
    add('stone', 0xe16d5e, s * 0.219, 0.205, 0.302, 0.135, 0.065, 0.036);
    add('box', ink, s * 0.033, 0.148, 0.326, 0.078, 0.021, 0.017, s * 0.35);
    if (bun)
      for (let i = 0; i < 4; i++) {
        add(
          'stone',
          i === 2 ? trim : hair,
          s * (0.34 + i * 0.027),
          0.197 - i * 0.126,
          -0.161,
          0.147,
          0.187,
          0.162,
        );
      }
  }
  add('stone', hair, 0, 0.476, -0.071, 0.793, 0.605, 0.783);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.143,
      z = 0.308 - 0.035 * i * i;
    const h = curls ? 0.233 : 0.205 + Math.abs(i) * 0.028;
    add(
      'stone',
      hair,
      x,
      0.525 + 0.022 * Math.sin(k * 3 + i * 3),
      z,
      0.196,
      h,
      0.18,
      curls ? 0 : k === 0 ? 0.38 : -0.31,
    );
  }
  if (gear === 'rain') {
    // Different animal hoods with little brims and contrast linings.
    add('stone', coat, 0, 0.414, -0.153, 0.989, 1.074, 0.875);
    add('drum', coat, 0, 0.578, 0.007, 0.928, 0.261, 0.859);
    add('drum', trim, 0, 0.69, 0.087, 1.045, 0.063, 1.069);
    add('stone', coat, 0, 0.695, 0, 0.931, 0.527, 0.924);
    for (const s of [-1, 1]) {
      const kind = ['cone', 'stone', 'stone', 'gem'][k];
      const height = [0.291, 0.518, 0.248, 0.367][k];
      add(kind, coat, s * 0.235, 0.851 + height * 0.22, 0, 0.236, height, 0.203, -s * 0.31);
      add(kind, trim, s * 0.235, 0.851 + height * 0.22, 0.09, 0.117, height * 0.68, 0.097, -s * 0.31);
    }
  } else if (gear === 'snow') {
    add('stone', coat, 0, 0.73, 0, 0.884, 0.625, 0.843);
    add('drum', cream, 0, 0.581, 0, 0.893, 0.17, 0.88);
    for (let i = 0; i < 12; i++)
      add(
        'gem',
        trim,
        0.449 * Math.sin((i * Math.PI) / 6),
        0.582,
        0.443 * Math.cos((i * Math.PI) / 6),
        0.087,
        0.123,
        0.074,
      );
    add('stone', cream, 0.061, 1.073, 0, 0.294, 0.276, 0.28);
  } else if (k === 0) {
    add('drum', holly, 0, 0.649, 0, 0.84, 0.221, 0.847);
    add('drum', trim, 0, 0.576, 0.27, 0.638, 0.06, 0.655);
    add('gem', cream, 0, 0.681, 0.431, 0.151, 0.166, 0.06);
  } else if (bun) {
    for (const s of [-1, 1]) {
      add('stone', hair, s * 0.293, 0.694, -0.12, 0.334, 0.33, 0.334);
      add('gem', trim, s * 0.271, 0.614, 0.064, 0.36, 0.165, 0.157, s * 0.548);
    }
  } else if (curls) {
    for (let j = 0; j < 10; j++)
      add(
        'stone',
        hair,
        0.328 * Math.sin(j * 0.628),
        0.566 + 0.074 * Math.sin(j * 2.51),
        0.293 * Math.cos(j * 0.628),
        0.283,
        0.311,
        0.286,
      );
    add('stone', hair, 0, 0.733, -0.039, 0.645, 0.36, 0.638);
  } else {
    add('stone', hair, 0.12, 0.594, -0.371, 0.435, 0.522, 0.421);
    for (let j = 0; j < 5; j++)
      add(
        'gem',
        j % 2 ? cream : trim,
        -0.294 + 0.058 * Math.sin(1.257 * j),
        0.48 + 0.058 * Math.cos(1.257 * j),
        0.252,
        0.098,
        0.098,
        0.072,
      );
  }
}

function clothes(h, gear) {
  const k = h.index,
    [, , skin, hair, base, coat, trim] = designs[k];
  const cold = gear === 'snow',
    wet = gear === 'rain',
    outer = cold || wet;
  const cloth = outer ? coat : base,
    boot = wet ? trim : cold ? cocoa : base;
  // The rig uses one baked mesh per joint. Only swap costumes on a
  // weather change and retain the old set for the next shower.
  function part(parent, draw) {
    h.outfits[gear].push(detail(parent, draw));
  }
  part(h.headGroup, (add) => face(add, k, gear, skin, hair, cloth, trim));
  part(h.torsoGroup, (add) => {
    const width = cold ? 0.849 : 0.757;
    add('tunic', cloth, 0, 0.316, 0, width, 0.861, 0.581);
    if (outer) {
      add('tunic', cloth, 0, -0.013, 0, width + 0.07, 0.256, 0.61);
      add('tunic', trim, 0, -0.084, 0, width + 0.086, 0.055, 0.628);
      add('box', cream, 0, 0.309, 0.293, 0.037, 0.712, 0.032);
      for (let i = 0; i < 4; i++)
        add('drum', trim, 0.052, 0.119 + i * 0.144, 0.312, 0.06, 0.038, 0.061, 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) add('box', trim, s * 0.233, 0.156, 0.271, 0.154, 0.046, 0.033, s * 0.241);
      if (cold) {
        add('drum', base, 0, 0.756, 0, 0.857, 0.209, 0.771);
        add('box', base, -0.184, 0.569, 0.336, 0.171, 0.477, 0.09, -0.159);
        for (let j = 0; j < 3; j++)
          add('box', cream, -0.22, 0.354 + j * 0.065, 0.389, 0.157, 0.032, 0.02, -0.159);
      }
    } else if (k === 0 || k === 3) {
      add('tunic', holly, 0, 0.112, 0, 0.814, 0.326, 0.624);
      add('box', holly, 0, 0.32, 0.301, 0.483, 0.298, 0.046);
      for (const s of [-1, 1]) {
        add('box', holly, s * 0.18, 0.531, 0.274, 0.11, 0.393, 0.075, -s * 0.21);
        add('gem', trim, s * 0.158, 0.409, 0.343, 0.091, 0.084, 0.069);
      }
    } else {
      for (let i = 0; i < 3; i++) add('tunic', cream, 0, 0.144 + i * 0.173, 0, 0.791, 0.061, 0.612);
      add('drum', trim, 0, 0.728, 0, 0.759, 0.103, 0.671);
    }
  });
  for (const side of ['left', 'right']) {
    part(h[side + 'ArmPivot'], (a) => {
      a('stone', cloth, 0, -0.127, 0, 0.394, 0.487, 0.431);
      a('drum', outer ? cloth : cream, 0, -0.236, 0, 0.363, 0.096, 0.346);
    });
    part(h[side + 'Elbow'], (a) => {
      a('drum', outer ? cloth : skin, 0, -0.131, 0, 0.284, 0.345, 0.287);
      if (outer) a('drum', trim, 0, -0.211, 0, 0.314, 0.072, 0.325);
      a('stone', cold ? trim : skin, 0, -0.314, 0, 0.312, 0.292, 0.331);
    });
    part(h[side + 'Knee'], (a) => {
      a('drum', outer ? boot : cream, 0, -0.131, 0, 0.331, 0.299, 0.324);
      a('drum', outer ? cream : base, 0, -0.043, 0, 0.357, 0.075, 0.365);
      a('stone', boot, 0, -0.236, 0.081, 0.344, 0.206, 0.474);
      a('drum', ink, 0, -0.316, 0.061, 0.352, 0.088, 0.482);
      if (wet) a('gem', coat, 0, -0.137, 0.174, 0.101, 0.097, 0.041);
    });
  }
}

export function child(parent, index) {
  const [name, size] = designs[index];
  function joint(parent, x = 0, y = 0) {
    const pivot = new T.Group();
    parent.add(pivot);
    pivot.position.set(x, y, 0);
    return pivot;
  }
  const root = joint(parent);
  root.name = name;
  root.scale.setScalar(size);
  const step = joint(root),
    torsoGroup = joint(step, 0, 0.72),
    headGroup = joint(torsoGroup, 0, 0.82);
  const h = { root, step, torsoGroup, headGroup, index, outfits: {}, joints: [torsoGroup, headGroup] };
  for (const side of ['left', 'right']) {
    const s = side === 'left' ? -1 : 1;
    const leg = joint(step, s * 0.18, 0.72);
    detail(leg, (a) => a('drum', kneeColour(index), 0, -0.175, 0, 0.34, 0.438, 0.321));
    h[side + 'Leg'] = leg;
    h[side + 'Knee'] = joint(leg, 0, -0.36);
    h[side + 'ArmPivot'] = joint(torsoGroup, s * 0.46, 0.68);
    h[side + 'Elbow'] = joint(h[side + 'ArmPivot'], 0, -0.3);
    h[side + 'Wrist'] = joint(h[side + 'Elbow'], 0, -0.31);
    for (const key of ['Leg', 'Knee', 'ArmPivot', 'Elbow', 'Wrist']) h.joints.push(h[side + key]);
  }
  return h;
}
function kneeColour(k) {
  return [0x483853, 0x2b4259, 0x3b5248, 0x493447][k];
}

export function dress(h, gear) {
  if (h.gear === gear) return;
  if (h.gear) for (const mesh of h.outfits[h.gear]) mesh.visible = false;
  if (!h.outfits[gear]) {
    h.outfits[gear] = [];
    clothes(h, gear);
  }
  for (const mesh of h.outfits[gear]) mesh.visible = true;
  h.gear = gear;
}
