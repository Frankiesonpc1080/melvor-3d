import * as T from 'three';
import { detail } from './Art.js';

const tau = 2 * Math.PI,
  { cos, sin } = Math;
const red = 0xbf2341,
  ruby = 0xe33641,
  fir = 0x114637,
  gold = 0xf6af38,
  cream = 0xffecb6,
  ice = 0xbce8ee,
  brass = 0xcb7228;
const ornaments = [red, gold, 0x2ebbbe, ruby, cream, 0x963356];
const bands = [
  [1.62, 1.89],
  [2.35, 1.683],
  [3.04, 1.426],
  [3.69, 1.205],
  [4.28, 0.948],
  [4.82, 0.714],
  [5.27, 0.476],
];

// Layered boughs with individual upturned, snow-laden tips. One geometry
// carries all the needles, with alternating facets on the undersides.
function boughs(parent) {
  const vertices = [],
    colors = [],
    tint = new T.Color();
  function tri(a, b, c, col) {
    vertices.push(...a, ...b, ...c);
    tint.setHex(col);
    for (let n = 0; n < 3; n++) colors.push(tint.r, tint.g, tint.b);
  }
  bands.forEach(([y, r], k) => {
    const n = 18 - k,
      offset = 0.39 * k;
    const point = (a, h, d) => [sin(a) * d, y + h, cos(a) * d];
    for (let i = 0; i < n; i++) {
      const a = ((i + offset) * tau) / n,
        step = tau / n;
      const depth = r * (0.96 + 0.043 * sin(18 * a + 2 * k));
      const tip = point(a, -0.14 + 0.072 * cos(4 * a), depth),
        apex = point(a, 1.09, 0.022);
      const ridge = point(a, 0.39, depth * 0.697);
      for (const s of [-1, 1]) {
        const side = point(a + s * step * 0.5, 0.098, r * 0.81);
        const low = point(a + s * step * 0.32, -0.08, depth * 0.76);
        tri(apex, ridge, side, [0x1e8157, 0x276e57, 0x168067][(i + k) % 3]);
        tri(ridge, tip, side, s === 1 ? 0x12694e : 0x0c5142);
        tri(side, low, tip, 0x103d37);
        tri(low, tip, point(a, 0.03, 0.015), 0x092e2a);
        tri(side, low, point(a, 0.03, 0.015), fir);
        if ((i + 2 * k) % 5 !== 0) {
          const crest = point(a, 0.16 + 0.13 * cos(i * 5), depth * 0.884);
          const cap = point(a, tip[1] - y + 0.075, depth * 1.027);
          const lip = point(a + step * s * 0.213, 0.018, depth * 0.928);
          tri(crest, cap, lip, s === 1 ? 0xf5ffff : 0xc9e5f7);
          tri(tip, cap, lip, ice);
        }
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      flatShading: true,
      roughness: 0.93,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

function star(parent) {
  const vertices = [],
    colors = [];
  const rim = (i, z = 0) => {
    const a = (i * tau) / 10,
      r = i % 2 ? 0.247 : 0.597;
    return [sin(a) * r, cos(a) * r, z];
  };
  for (const s of [-1, 1])
    for (let i = 0; i < 10; i++) {
      vertices.push(0, 0, 0.22 * s, ...rim(i), ...rim(i + 1));
      for (const c of [cream, i % 2 ? 0xffbb23 : 0xfff4a2, i % 2 ? 0xff8316 : gold])
        colors.push(...new T.Color(c).toArray());
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false }),
  );
  mesh.position.y = 6.54;
  parent.add(mesh);
  return mesh;
}

function train(root) {
  const rail = new T.Group();
  root.add(rail);
  for (let j = 0; j < 4; j++) {
    const wagon = detail(rail, (add) => {
      const box = (...args) => add('box', ...args);
      box(0x382736, 0, 0.07, 0, 0.369, 0.063, 0.203);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          add('drum', 0x442d39, 0.125 * s, 0.041, 0.101 * t, 0.083, 0.042, 0.083, 0, 0, Math.PI / 2);
          add('gem', gold, 0.125 * s, 0.041, 0.124 * t, 0.044, 0.044, 0.018);
        }
      if (j === 0) {
        box(red, -0.089, 0.193, 0, 0.163, 0.202, 0.19);
        box(cream, -0.089, 0.206, 0, 0.088, 0.085, 0.192);
        box(0x233046, -0.089, 0.312, 0, 0.216, 0.046, 0.234);
        add('drum', fir, 0.093, 0.157, 0, 0.141, 0.233, 0.141, Math.PI / 2);
        add('drum', 0x30283a, 0.129, 0.265, 0, 0.061, 0.143, 0.061);
        add('drum', gold, 0.129, 0.332, 0, 0.091, 0.035, 0.091);
        add('gem', cream, 0.208, 0.163, 0, 0.069, 0.083, 0.084);
      } else {
        box([red, 0x1e9393, red, 0x35456b][j], 0, 0.135, 0, 0.343, 0.11, 0.198);
        for (const s of [-1, 1]) {
          box(j === 1 ? cream : ruby, s * 0.08, 0.228, 0, 0.134, 0.14, 0.146);
          box(gold, s * 0.08, 0.23, 0, 0.035, 0.155, 0.151);
        }
      }
    });
    wagon.position.set(1.51 * sin(-j * 0.298), 0.678, 1.51 * cos(-j * 0.298));
    wagon.rotation.y = -j * 0.298;
  }
  return rail;
}

export function solsticeTree(world) {
  const root = new T.Group();
  world.scene.add(root);
  root.name = 'The Wish Tree';
  const lamps = [];
  boughs(root);
  detail(root, (add) => {
    const box = (...args) => add('box', ...args);
    const bead = (c, x, y, z, r) => add('stone', c, x, y, z, r, r, r);
    add('drum', 0x75422d, 0, 1.337, 0, 0.561, 1.86, 0.561);
    add('drum', red, 0, 0.709, 0, 2.484, 0.117, 2.484);
    add('drum', gold, 0, 0.758, 0, 2.44, 0.061, 2.44);
    add('drum', 0x982038, 0, 0.79, 0, 2.358, 0.046, 2.358);
    for (let j = 0; j < 56; j++) {
      const a = (tau * j) / 56;
      for (const r of [1.435, 1.582]) box(brass, r * sin(a), 0.652, r * cos(a), 0.185, 0.04, 0.029, 0, a);
    }
    // Little wrapped parcels inside the train track.
    for (let i = 0; i < 13; i++) {
      const a = (i * tau) / 13,
        x = 0.879 * sin(a),
        z = 0.879 * cos(a),
        w = 0.34 + 0.081 * cos(i),
        h = 0.29 + 0.106 * sin(i * 5);
      const c = ornaments[i % 6],
        ribbon = i % 3 ? gold : cream;
      box(c, x, 0.805 + h / 2, z, w, h, 0.314, 0, a);
      box(ribbon, x, 0.811 + h / 2, z, 0.069, h + 0.018, 0.33, 0, a);
      box(ribbon, x, 0.814 + h / 2, z, w + 0.01, h + 0.022, 0.062, 0, a);
      for (const s of [-1, 1]) add('gem', ribbon, x + 0.06 * s, h + 0.87, z, 0.164, 0.092, 0.121, s * 0.471);
    }
    // Slung chains of pearls, bright baubles and folded velvet bows.
    bands.forEach(([y, r], k) => {
      const n = 12 - k,
        count = n * 10;
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count + 0.223 * k;
        const sag = sin((Math.PI * i) / 10) ** 2,
          b = y + 0.26 - (k > 4 ? 0.163 : 0.283) * sag;
        const radius = r * (0.955 + 0.049 * sag),
          x = radius * sin(a),
          z = radius * cos(a);
        if (i % 2 === 1) lamps.push([x, b, z, k]);
        else bead(gold, x, b, z, 0.044);
        if (i % 10 === 0) {
          const size = (0.197 + 0.04 * cos(i + k)) * (1 - k * 0.047);
          const u = x * 1.036,
            v = z * 1.036;
          const tint = ornaments[(i / 10 + k) % 6];
          add('drum', gold, u, b - 0.047, v, 0.048, 0.148, 0.048);
          bead(tint, u, b - 0.132 - size * 0.5, v, size);
          bead(
            cream,
            u + 0.32 * size * sin(a - 0.39),
            b - 0.132 - size * 0.182,
            v + 0.32 * size * cos(a - 0.39),
            size * 0.193,
          );
        }
      }
      for (let j = 0; j < (k < 4 ? 5 : 3); j++) {
        const a = (j * tau) / (k < 4 ? 5 : 3) + k * 1.28 + 0.18;
        const x = r * 0.873 * sin(a),
          z = r * 0.873 * cos(a);
        for (const s of [-1, 1]) {
          const at = (d) => [x + s * d * cos(a), z - s * d * sin(a)];
          const [u, v] = at(0.133),
            [px, pz] = at(0.092);
          add('gem', ruby, u, y + 0.39, v, 0.362, 0.291, 0.169, 0, a);
          box(red, px, y + 0.257, pz, 0.098, 0.294, 0.05, s * 0.5, a);
        }
        bead(gold, x, y + 0.389, z, 0.145);
      }
    });
    add('drum', gold, 0, 6.028, 0, 0.082, 0.491, 0.082);
  });
  const bulbs = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ toneMapped: false }),
    lamps.length,
  );
  const points = new T.BufferGeometry();
  points.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      lamps.flatMap(([x, y, z]) => [x, y, z]),
      3,
    ),
  );
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d'),
    glow = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  for (const [d, col] of [
    [0, '#fffbe7'],
    [0.14, '#ffe8aeb3'],
    [0.46, '#ffb14d48'],
    [1, '#ff782300'],
  ])
    glow.addColorStop(d, col);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(c);
  const aura = new T.Points(
    points,
    new T.PointsMaterial({
      map,
      transparent: true,
      blending: T.AdditiveBlending,
      size: 0.842,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const blaze = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  blaze.raycast = aura.raycast = () => {};
  const topper = star(root);
  blaze.position.set(0, 6.54, -0.05);
  root.add(bulbs, aura, blaze);
  const rail = train(root),
    pivot = new T.Object3D(),
    tint = new T.Color();
  const bulbColors = [0xffcc41, 0xfff3aa, 0xf9585a, 0xffe985, 0x7bfff0, 0xfff5cb];
  const flash = { until: 0, hue: 0 };
  const pulse = (time, hue) => {
    flash.until = time + 0.48;
    flash.hue = hue;
  };
  const interact = { play: 'tree', label: 'The Wish Tree', sub: 'Play the winter bells' };
  let opacity = 1;
  const solids = new Set();
  root.traverse((o) => {
    if (o.isMesh) {
      o.userData.interact = interact;
      solids.add(o.material);
    }
  });
  function clearView(cover, dt) {
    if (!cover && opacity === 1) return;
    opacity = T.MathUtils.damp(opacity, 1 - 0.986 * cover, cover > 0 ? 31 : 13, dt);
    if (opacity > 0.995) opacity = 1;
    for (const material of solids) {
      material.opacity = opacity;
      if (material.transparent !== opacity < 1) {
        material.transparent = opacity < 1;
        material.depthWrite = opacity === 1;
        material.needsUpdate = true;
      }
    }
    aura.material.opacity *= opacity;
    blaze.material.opacity *= opacity;
  }
  world.interactables.push(root);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    root,
    pulse,
    clearView,
    update(t, env, camera) {
      const night = env?.night || 0;
      topper.rotation.y = Math.atan2(camera.position.x, camera.position.z) + 0.12 * sin(t * 0.67);
      blaze.position
        .copy(topper.position)
        .addScaledVector(pivot.position.copy(camera.position).sub(topper.position).normalize(), 0.19);
      blaze.scale.setScalar(2.29 + night * 0.51 + 0.19 * sin(3 * t));
      blaze.material.opacity = 0.34 + night * 0.15;
      aura.material.opacity = 0.43 + 0.24 * night;
      if (!reduced) rail.rotation.y = t * 0.59;
      const lit = Math.max(0, (flash.until - t) / 0.48);
      for (let i = 0; i < lamps.length; i++) {
        const [x, y, z, k] = lamps[i];
        const w = reduced ? 0.73 : 0.72 + 0.28 * sin(3.17 * t + 13 * i + k);
        pivot.position.set(x, y, z);
        pivot.scale.setScalar(0.036 + 0.029 * w + 0.038 * lit);
        pivot.updateMatrix();
        bulbs.setMatrixAt(i, pivot.matrix);
        bulbs.setColorAt(
          i,
          tint.setHex(lit > 0 ? flash.hue : bulbColors[i % 6]).multiplyScalar(0.86 + w * 0.81 + lit),
        );
      }
      bulbs.instanceMatrix.needsUpdate = true;
      bulbs.instanceColor.needsUpdate = true;
    },
  };
}
