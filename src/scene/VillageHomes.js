import { yard, hingedDoor, sleeper } from './CottageLife.js';
import * as T from 'three';
import { detail } from './Art.js';

const wood = 0x643933,
  cedar = 0x9b5938,
  slate = 0x4b4654,
  brass = 0xffbb48,
  frost = 0xe5f5ff,
  pearl = 0xffefcb;
const sides = [-1, 1];
const sage = 0x5a8b60,
  ochre = 0xd69752,
  plum = 0x613957;
// Roof pigment, limewash, roof style, rise, stack side.
const styles = {
  shop: [0xb43a48, 0xffddb0, 'gable', 0.92, 1],
  bank: [0x355074, 0xfbe6bf, 'hip', 1.12, -1],
  thieving: [0x5c456c, 0xbaa6b1, 'spire', 1.29, 1],
  fishing: [0x157c87, 0xd4e4d9, 'gable', 1.22, -1],
  cooking: [0xc16635, 0xffe5a3, 'hip', 0.86, 1],
  firemaking: [0x9a3130, 0xe2a875, 'gable', 1.13, 1],
  smithing: [0x3c4a59, 0xae8f83, 'hip', 1, -1],
  fletching: [0x3b795b, 0xedc085, 'gable', 1.02, -1],
  crafting: [0x187575, 0xffdbb6, 'hip', 1.35, 1],
  farming: [0xbc4339, 0xffebb5, 'gable', 1.35, 1],
  herblore: [sage, 0xe3e5b0, 'spire', 1.14, -1],
  summoning: [0x923965, 0xeec3b8, 'spire', 1.45, 1],
  prayer: [0x366591, 0xfff0d3, 'hip', 1.48, -1],
  runecrafting: [0x43408b, 0xadc9da, 'gable', 1.47, -1],
  astrology: [0x74478a, 0xe2ccea, 'spire', 1.65, -1],
  agility: [0x248d88, 0xfde6b8, 'gable', 0.85, -1],
  combat: [0x9d313f, 0xd8b599, 'hip', 0.81, 1],
  township: [0x2c6064, 0xffefd3, 'gable', 1.31, -1],
};

// Stagger the joints and kick up the lower lip of each shingle. Thin snow
// patches follow the slope, leaving the tile colours readable at a distance.
function shingles(add, roof, eaves, rise, s) {
  const angle = Math.atan2(rise, 1.46);
  const len = Math.hypot(rise, 1.46);
  const shades = [1, 1.22, 0.88, 1.09].map((k) => new T.Color(roof).multiplyScalar(k));
  for (let row = 0; row < 5; row++) {
    const u = (row + 0.5) / 5;
    const count = 6 + (row % 2);
    for (let j = 0; j < count; j++) {
      const n = (row * 7 + j * 3 + 2 * s + 8) % 11;
      const x = s * 1.46 * u;
      const y = eaves + rise * (1 - u) + 0.136 + n * 0.001;
      const z = 2.67 * ((j + 0.5) / count - 0.5);
      const pitch = -s * (angle - 0.082);
      add('box', shades[n % 4], x, y, z, len * 0.211, 0.073, 2.67 / count - 0.013, pitch);
      if (row === 0 || (row === 1 && n < 5))
        add('box', frost, x, y + 0.061, z, len * 0.208, 0.061, 2.67 / count, pitch);
    }
  }
}

function shutters(add, roof, s) {
  const box = (...args) => add('box', ...args);
  // Trim the side and back walls, which face the overview camera.
  box(wood, s * 1.3, 0.69, 0, 0.27, 0.09, 0.95);
  box(cedar, s * 1.3, 1.52, 0, 0.27, 0.1, 0.95);
  for (const j of sides) {
    box(roof, s * 1.304, 1.09, j * 0.558, 0.1, 0.71, 0.286);
    for (const k of sides) box(wood, s * 1.361, 1.09 + 0.222 * k, j * 0.55, 0.042, 0.063, 0.28);
    box(cedar, s * 1.27, 1.61, j * 0.81, 0.11, 0.52, 0.1, 0, 0, -0.73 * j);
    box(cedar, s * 1.22, 0.38, j * 1.04, 0.18, 0.12, 0.21);
    box(wood, s * 1.22, 1.81, j * 1.14, 0.21, 0.17, 0.26);
  }
  box(wood, s * 0.72, 1.07, -1.245, 0.55, 0.045, 0.05);
  box(cedar, s * 0.72, 0.677, -1.19, 0.71, 0.1, 0.32);
  box(roof, s * 0.72, 1.51, -1.19, 0.76, 0.08, 0.34, 0, 0, -0.37);
  box(wood, s * 0.25, 1.55, -1.115, 0.102, 0.71, 0.102, -s * 0.75);
}

function sign(add, skill, y) {
  const piece = (shape, c, x, h, w, d, r = 0) => add(shape, c, x, y + h, 1.325, w, d, 0.077, r);
  const oval = (...args) => piece('stone', ...args);
  const beam = (...args) => piece('box', ...args);
  const gem = (...args) => piece('gem', ...args);
  add('box', wood, 0, y, 1.23, 0.74, 0.51, 0.085);
  add('box', 0x253543, 0, y, 1.28, 0.66, 0.44, 0.03);
  switch (skill) {
    case 'shop':
      oval(0xff5040, 0, -0.03, 0.33, 0.3);
      oval(0x84d557, 0.08, 0.12, 0.19, 0.1, 0.38);
      break;
    case 'bank':
      for (const s of sides) oval(brass, s * 0.11, s * 0.05, 0.22, 0.24);
      break;
    case 'thieving':
      oval(pearl, 0, 0.03, 0.54, 0.22);
      for (const s of sides) add('stone', slate, s * 0.11, y + 0.04, 1.36, 0.11, 0.09, 0.05);
      break;
    case 'fishing':
      oval(0x71e4f2, -0.07, 0, 0.37, 0.24);
      gem(pearl, 0.17, 0, 0.23, 0.32);
      break;
    case 'cooking':
      oval(0xffb447, 0, -0.05, 0.51, 0.23);
      for (const s of sides) beam(pearl, s * 0.074, 0.11, 0.035, 0.12, 0.24);
      break;
    case 'firemaking':
      for (const s of sides) gem(0xff6a2d, s * 0.065, 0, 0.21, 0.39, s * 0.38);
      break;
    case 'smithing':
      beam(cedar, 0, -0.065, 0.077, 0.32, -0.66);
      beam(pearl, 0.077, 0.09, 0.32, 0.15, -0.66);
      break;
    case 'fletching':
      for (const i of [-1, 0, 1]) oval(pearl, i * 0.114, 0, 0.094, 0.35, -0.54);
      break;
    case 'crafting':
      gem(0x52eee3, 0, 0, 0.43, 0.42);
      break;
    case 'farming':
      beam(brass, 0, -0.05, 0.04, 0.32);
      for (const s of sides)
        for (let i = 0; i < 2; i++) oval(brass, 0.07 * s, i * 0.13 - 0.016, 0.1, 0.18, -s * 0.71);
      break;
    case 'herblore':
      oval(0xb5ec4d, 0, -0.061, 0.31, 0.28);
      beam(pearl, 0, 0.115, 0.14, 0.14);
      break;
    case 'summoning':
      oval(0xf89fbb, 0, -0.084, 0.27, 0.19);
      for (const i of [-1, 0, 1]) oval(pearl, i * 0.14, 0.086, 0.1, 0.14);
      break;
    case 'prayer':
      piece('cone', brass, 0, 0.03, 0.41, 0.33);
      oval(pearl, 0, -0.15, 0.09, 0.09);
      break;
    case 'runecrafting':
      for (const s of sides) beam(0x97dfff, 0.07 * s, 0.015, 0.075, 0.36, s * 0.44);
      beam(pearl, 0, -0.06, 0.34, 0.043);
      break;
    case 'astrology':
      gem(brass, 0, 0, 0.18, 0.43);
      gem(brass, 0, 0, 0.5, 0.12);
      break;
    case 'agility':
      for (const s of sides) beam(0x70ffd7, 0.06, s * 0.075, 0.29, 0.084, -s * 0.54);
      break;
    case 'combat':
      piece('roof', brass, 0, -0.036, 0.4, 0.34, Math.PI);
      beam(brass, 0, 0.113, 0.39, 0.083);
      break;
    case 'township':
      beam(pearl, 0, -0.056, 0.29, 0.21);
      piece('roof', brass, 0, 0.111, 0.44, 0.19);
      break;
  }
}

export function villageHomes(scene, homes) {
  const sleepers = [],
    windows = [],
    sources = [];
  for (const [skill, home] of Object.entries(homes)) {
    const [roof, wall, style, rise, side] = styles[skill];
    const root = (home.root = new T.Group());
    root.name = skill + ' cottage';
    root.position.set(home.x, 0.05, home.z);
    root.rotation.y = home.yaw;
    scene.add(root);
    const eaves = 1.99,
      peak = eaves + rise,
      stack = side * 0.85,
      stackY = eaves + rise * 0.63 + 0.42;
    const arch = style === 'spire';
    const panes = [];
    home.door = hingedDoor(root, roof);
    if (['fishing', 'smithing', 'cooking', 'shop'].includes(skill))
      sleepers.push(sleeper(root, -side, skill === 'cooking' || skill === 'fishing' ? 0xda7944 : 0x756776));
    detail(root, (add) => {
      const box = (...args) => add('box', ...args);
      const glass = (x, y, z, w, h, d) => {
        box(wood, x, y, z, w + 0.115, h + 0.12, d + 0.09);
        panes.push([x, y, z, w, h, d]);
      };
      yard(add, skill, roof, side);
      box(wood, 0, 0.916, -0.803, 2.5, 1.821, 0.556);
      box(0x341e28, 0, 0.9, -0.512, 1.098, 1.79, 0.078);
      for (const s of sides) {
        box(wall, 0.897 * s, 1, 0, 0.717, 1.98, 2.16);
        box(slate, 0.932 * s, 0.15, 0, 0.767, 0.3, 2.24);
        box(cedar, 0.947 * s, 0.31, 0, 0.776, 0.084, 2.27);
        box(wood, s * 0.551, 0.8, 1.121, 0.102, 1.601, 0.176);
        box(ochre, s * 0.556, 1.462, 1.223, 0.134, 0.078, 0.088);
      }
      box(wall, 0, 1.785, 0, 1.134, 0.396, 2.16);
      box(wood, 0, 1.63, 1.124, 1.221, 0.127, 0.171);
      for (let i = -2; i <= 2; i++) {
        box(i % 2 ? 0x837681 : 0x695c6a, 0.51 * i, 0.146, -1.12, 0.491, 0.239, 0.11);
        for (const s of sides)
          box((i + s) % 3 ? 0x786e72 : 0x8f8082, s * 1.32, 0.146, 0.433 * i, 0.083, 0.235, 0.402);
      }
      box(wood, 0, 1.9, 0, 2.78, 0.18, 2.44);
      box(ochre, 0, 1.954, 0, 2.83, 0.058, 2.48);
      for (const s of sides) {
        shutters(add, roof, s);
        for (const j of sides) box(wood, 1.22 * s, 0.96, j * 1.04, 0.13, 1.87, 0.16);
        box(cedar, 0.91 * s, 1.67, 1.1, 0.1, 0.57, 0.12, -s * 0.86);
        glass(0.825 * s, 1.09, 1.115, 0.45, 0.55, 0.15);
        box(wood, 0.825 * s, 1.09, 1.25, 0.049, 0.58, 0.04);
        box(wood, 0.825 * s, 1.14, 1.25, 0.47, 0.048, 0.04);
        glass(1.285 * s, 1.08, 0, 0.16, 0.65, 0.68);
        box(wood, 1.43 * s, 1.08, 0, 0.052, 0.67, 0.065);
        box(wood, 1.43 * s, 1.12, 0, 0.052, 0.06, 0.73);
        glass(0.72 * s, 1.07, -1.103, 0.51, 0.62, 0.16);
        box(wood, 0.72 * s, 1.06, -1.245, 0.06, 0.65, 0.05);
        box(cedar, 0.91 * s, 0.24, 1.22, 0.76, 0.45, 0.31);
        box(ochre, 0.91 * s, 0.425, 1.22, 0.81, 0.08, 0.35);
        box(wood, 0.91 * s, 0.13, 1.38, 0.76, 0.073, 0.032);
        const blooms = arch ? [0xba85e6, pearl, 0xeb7da4] : [brass, 0xff7467, pearl];
        for (let j = -1; j <= 1; j++) {
          const x = 0.9 * s + j * 0.238;
          const y = 0.66 - j * j * 0.07;
          add('stone', j ? sage : 0x347952, x, 0.48, 1.21, 0.32, 0.38, 0.29);
          add('gem', 0x83ae56, x, 0.475, 1.361, 0.15, 0.28, 0.14, s * 0.7, 0, -0.46);
          add('stone', blooms[j + 1], x, y, 1.258, 0.192, 0.17, 0.21);
          add('gem', j === -1 ? pearl : brass, x, y + 0.03, 1.35, 0.101, 0.09, 0.08);
        }
      }
      box(slate, 0, 0.061, 1.29, 0.94, 0.12, 0.22);
      sign(add, skill, 1.65);
      if (style === 'gable') {
        // Two pitched panels and recessed siding beneath the ridge.
        const slope = Math.atan2(rise, 1.46),
          len = Math.hypot(rise, 1.46);
        for (let i = 0; i < 10; i++)
          box(wall, 0, eaves + ((i + 0.5) * rise) / 10, 0, 2.68 * (1 - i / 10), rise * 0.106, 2.13);
        for (const s of sides) {
          box(roof, s * 0.73, eaves + rise * 0.5, 0, len, 0.16, 2.68, -s * slope);
          shingles(add, roof, eaves, rise, s);
          for (const j of sides) {
            box(wood, s * 0.73, eaves + rise * 0.5 + 0.041, 1.34 * j, len, 0.258, 0.099, -s * slope);
            box(ochre, s * 0.73, eaves + rise * 0.5 + 0.064, 1.398 * j, len, 0.052, 0.032, -s * slope);
            box(wood, s * 0.476, eaves + rise * 0.259, 1.076 * j, 0.083, rise * 0.62, 0.116, s * 0.35);
          }
        }
        box(wood, 0, peak + 0.079, 0, 0.195, 0.226, 2.96);
        box(frost, 0, peak + 0.216, 0, 0.246, 0.086, 2.81);
        add('drum', wood, 0, eaves + rise * 0.31, 1.133, 0.4, 0.14, 0.4, 0, 0, Math.PI / 2);
        add('gem', brass, 0, eaves + rise * 0.31, 1.23, 0.29, 0.31, 0.1);
      } else {
        const shape = arch ? 'cone' : 'roof';
        const width = arch ? 2.96 : 3,
          depth = arch ? 2.77 : 2.68;
        const bands = arch ? 5 : 4;
        for (let row = 0; row < bands; row++) {
          const k = 1 - row / bands;
          const tint = new T.Color(roof).multiplyScalar(row % 2 ? 1.28 : 1 + row * 0.04);
          const y = peak - rise * k * 0.5 + row * 0.053;
          add(shape, tint, 0, y, 0, width * k, rise * k, depth * k);
          add(shape, arch ? plum : wood, 0, y - 0.046, 0, width * k, rise * k, depth * k);
        }
        const top = peak + bands * 0.053;
        add(shape, frost, 0, top - rise * 0.13, 0, width * 0.26, rise * 0.26, depth * 0.26);
        add('drum', wood, 0, top + 0.041, 0, 0.099, 0.34, 0.099);
        add('gem', brass, 0, top + 0.23, 0, 0.23, 0.37, 0.23);
        if (arch) {
          add('gem', brass, 0, top + 0.23, 0, 0.5, 0.089, 0.12);
          add('gem', brass, 0, top + 0.23, 0, 0.12, 0.089, 0.5);
        }
      }
      box(0x905044, stack, stackY - 0.59, -0.45, 0.363, 1.23, 0.37);
      for (let i = 1; i <= 5; i++) {
        const z = i % 2 ? 0.088 : -0.088;
        box(i % 2 ? 0xb96146 : 0x773c35, stack + z, stackY - i * 0.13, -0.45, 0.173, 0.101, 0.38);
        box(i % 2 ? 0x784137 : 0xbc7457, stack, stackY - i * 0.13, -0.45 + z, 0.38, 0.101, 0.176);
      }
      box(wood, stack, stackY - 0.12, -0.45, 0.43, 0.1, 0.43);
      box(slate, stack, stackY, -0.45, 0.5, 0.15, 0.5);
      box(frost, stack, stackY + 0.095, -0.45, 0.47, 0.06, 0.47);
      box(wood, stack, stackY + 0.13, -0.45, 0.29, 0.05, 0.29);
    });
    const pane = detail(root, (add) => {
      for (const [x, y, z, w, h, d] of panes) {
        add('box', 0xffd28a, x + Math.sign(x) * (d > 0.3 ? 0.056 : 0), y, z + Math.sign(z) * 0.056, w, h, d);
      }
    });
    pane.castShadow = false;
    pane.material.emissive.setHex(0xff8936);
    windows.push(pane.material);
    sources.push(root.localToWorld(new T.Vector3(stack, stackY + 0.16, -0.45)));
  }
  const smoke = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xfadfd4, transparent: true, opacity: 0.19, depthWrite: false }),
    sources.length * 4,
  );
  smoke.frustumCulled = false;
  smoke.raycast = () => {};
  scene.add(smoke);
  const puff = new T.Object3D();
  return (t, env) => {
    for (const nap of sleepers) nap(t);
    const night = env?.night ?? 0;
    const wind = env?.wind ?? 0.12;
    for (const mat of windows) mat.emissiveIntensity = 0.09 + night * 1.89;
    const warmth = Math.max(night, env?.snow || 0, env?.rain || 0);
    smoke.visible = warmth > 0.025 || env?.hour > 6;
    if (!smoke.visible) return;
    smoke.material.opacity = 0.084 + 0.12 * warmth;
    for (let i = 0; i < smoke.count; i++) {
      const f = (t * 0.245 + i * 0.251) % 1;
      const start = sources[Math.floor(i / 4)];
      const sinus = Math.sin(t * 0.71 + 4 * f + start.z * 0.19);
      puff.position.set(
        start.x + f * f * (0.33 + wind * 2.92) + 0.1 * f * sinus,
        start.y + (2.07 - 0.72 * wind) * f,
        start.z + f * (0.17 + wind * 0.61) * sinus,
      );
      puff.scale.setScalar(0.26 * Math.sin(Math.PI * f) ** 0.48);
      puff.rotation.set(f, t * 0.28, i);
      puff.updateMatrix();
      smoke.setMatrixAt(i, puff.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
  };
}
