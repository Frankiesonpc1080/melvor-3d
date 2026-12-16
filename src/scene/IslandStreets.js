import * as T from 'three';
import { paving } from './Paving.js';

// One connected street plan. Routes end on the working side of each station.
// The narrower drives stop at the steps, independent of NPC walking routes.
const streets = [
  [1.66, [0, -18.08], [0, 16.7]],
  [1.52, [-7, -1.87], [-4, -1.35], [0, 0], [4, -1.35], [7, -1.87]],
  [1, [-3.12, -7.6], [3.12, -7.6]],
  [1, [-3.12, -12], [3.12, -12]],
  [1.04, [-3.18, -15.04], [3.58, -15.04]],
  // Timber trail and quarry entrance
  [1.28, [-7, -1.87], [-9.9, -4.94], [-12.96, -9.46], [-14.94, -10.86]],
  [1.28, [7, -1.87], [10.26, -4.53], [13.66, -4.95], [13.85, -7.21], [14.76, -9.45]],
  // Orchard, terrace gate and agility deck
  [1.31, [-7, -1.87], [-12.2, -0.14], [-17.68, 0.1]],
  [0.97, [-6.7, -1.8], [-6.7, 0.27]],
  [0.97, [-12.2, -0.14], [-12.2, 1.87]],
  [1.14, [-22, -2.95], [-22, -3.77], [-17.68, -3.77], [-17.68, 5.86]],
  [1, [-26.5, -0.41], [-26.07, 0.31], [-26.07, 6.1], [-25.64, 8.89], [-16.68, 8.89], [-13.8, 7.92]],
  [0.56, [-22, -3.42], [-22, -2.44]],
  [0.92, [-26.07, 1.3], [-26.65, 1.3]],
  [0.92, [-26.07, 6.1], [-26.65, 6.1]],
  // Apothecary and Mint Terrace
  [1.37, [7, -1.87], [11.63, -0.09], [16, 0.68], [18.56, 0.71]],
  [1.12, [16, 0.68], [17.81, -1.9], [19.42, -2.61], [21.3, -2.61]],
  [1.06, [18.56, 0.71], [18.67, 3.7], [22.8, 3.7], [25.18, 4.75], [25.76, 4.75]],
  [0.95, [25.18, 4.75], [25.18, 0.2], [25.76, 0.2]],
  // Crafts and cookhouses
  [
    1.45,
    [-17.68, 5.86],
    [-16, 6.15],
    [-13.8, 7.92],
    [-11, 8.04],
    [0, 8.04],
    [5, 8.04],
    [7.2, 8.03],
    [10.7, 7.65],
    [16.7, 7.65],
    [21.3, 8.27],
  ],
  [0.94, [-7.2, 8.04], [-7.2, 6.48]],
  [0.94, [-3.8, 8.04], [-3.8, 6.25]],
  [0.94, [3.7, 8.04], [3.7, 6.48]],
  [0.94, [7.47, 8.04], [7.47, 6.09]],
  [0.94, [5.53, 8.04], [5.53, 9.46]],
  [0.94, [21.3, 8.28], [21.3, 7.72]],
  // Pier and Driftwood Lane
  [1.34, [-11, 8.04], [-15.6, 12.88], [-17.73, 16.55]],
  [1, [-23.38, 12.78], [-15.6, 12.88]],
  // Market, arena and south cottages
  [1.29, [0, 10.08], [4.9, 11.5], [8.75, 12.86], [10.9, 14.94], [11.53, 16.05]],
  [1, [-2.52, 12.72], [2.54, 12.72]],
  [1.39, [-7.48, 16.7], [4.36, 16.7], [4.39, 18.84], [9.87, 18.48], [11.53, 16.05]],
  [1.01, [0, 16.7], [0.5, 20.72], [-3.91, 20.72], [-4.28, 19.5], [-5.44, 18.79], [-5.44, 16.7]],
  // Pass behind the hall, turn between the first building lots for the bridge.
  [0.88, [-17.22, 15.7], [-15.18, 16.6], [-15, 19.42], [-6.9, 19.42], [-5.44, 18.79]],
  [1.37, [-10, 19.42], [-10, 29.02]],
];
// Keep vegetation and garden borders off the same footprint used by the renderer.
const spans = streets.flatMap(([width, ...points]) =>
  points.slice(1).map(([x, z], i) => {
    const [a, b] = points[i],
      dx = x - a,
      dz = z - b;
    return { a, b, dx, dz, lengthSq: dx * dx + dz * dz, r: width * 0.5 };
  }),
);
export function onStreet(x, z, pad = 0) {
  if (x * x + z * z < (3.06 + pad) ** 2 || x * x + (z - 8.04) ** 2 < (1.37 + pad) ** 2) return true;
  for (const { a, b, dx, dz, lengthSq, r } of spans) {
    const u = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / lengthSq));
    if ((x - a - u * dx) ** 2 + (z - b - u * dz) ** 2 < (r + pad) ** 2) return true;
  }
  return false;
}
const px = 40;
function tiles(c) {
  const sheet = document.createElement('canvas');
  sheet.width = 510;
  sheet.height = 480;
  const ctx = sheet.getContext('2d');
  ctx.scale(px, px);
  const { rect, sett } = paving(ctx);
  rect('#997053', 6.375, 6, 12.75, 12);
  let seed = 883;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++)
    for (let j = -1; j <= 24; j++) sett((i + 0.5) * 0.425, (j + 0.5) * 0.5 + 0.08 * (i % 2), random);
  // Break the repeat with flecks of moss in the grout, chipped corners and
  // a handful of leaves caught on the stones. Drawing into the tile sheet
  // preserves the exact alpha mask used by the street network.
  ctx.lineCap = 'round';
  for (let i = 0; i < 146; i++) {
    const j = Math.floor(random() * 30);
    const x = (j + 0.5) * 0.425,
      z = Math.floor(random() * 24) * 0.5 + 0.08 * (j % 2);
    ctx.fillStyle = i % 3 ? '#74702eab' : '#718942b9';
    for (let n = 0; n < 7; n++) {
      ctx.beginPath();
      ctx.ellipse(
        x + 0.24 * random() - 0.12,
        z + 0.058 * random() - 0.025,
        0.025 + 0.03 * random(),
        0.019,
        random() - 0.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.moveTo(x, z);
      ctx.lineTo(x - 0.084, z + 0.087);
      ctx.lineTo(x - 0.068, z + 0.117);
      ctx.lineTo(x - 0.123, z + 0.171 + 0.12 * random());
      ctx.lineWidth = 0.016;
      ctx.strokeStyle = '#794831ab';
      ctx.stroke();
    }
    if (i % 4) continue;
    for (let j = 0; j < 3; j++) {
      ctx.save();
      ctx.translate(x + 0.32 * random(), z + 0.23 * random());
      ctx.rotate(random() * 6.28);
      ctx.fillStyle = ['#be5926', '#e89628', '#b07832'][j];
      ctx.beginPath();
      ctx.moveTo(0, -0.128);
      ctx.quadraticCurveTo(-0.129, 0.031, 0, 0.101);
      ctx.quadraticCurveTo(0.121, 0.031, 0, -0.128);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -0.061);
      ctx.lineTo(0, 0.129);
      ctx.strokeStyle = '#8a492e';
      ctx.stroke();
      ctx.restore();
    }
  }
  const pattern = c.createPattern(sheet, 'repeat');
  pattern.setTransform(new DOMMatrix().translate(-0.2125, 0).scale(1 / px));
  return pattern;
}

function streetMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 60 * px;
  const c = canvas.getContext('2d');
  c.scale(px, px);
  c.translate(30, 30);
  const { circle, junction } = paving(c);
  const pattern = tiles(c);
  c.lineJoin = 'round';
  // Paint all kerbs before the stone infill. The same courses continue
  // through a junction so there are no doubled edges or overlapping tiles.
  for (const [inset, colour] of [
    [0, '#916145'],
    [0.045, '#c39066'],
    [0.115, pattern],
  ]) {
    circle(colour, 0, 0, 3.06 - inset);
    for (const [width, start, ...points] of streets) {
      c.strokeStyle = inset === 0.045 && width >= 1.4 ? '#f3d092' : colour;
      c.lineWidth = width - 2 * inset;
      c.beginPath();
      // Recess the inner coats at both ends to finish even the short drives.
      function tip([x, z], [a, b]) {
        const t = inset / Math.hypot(a - x, b - z);
        return [x + t * (a - x), z + t * (b - z)];
      }
      c.moveTo(...tip(start, points[0]));
      for (let i = 0; i < points.length - 1; i++) {
        const [x, z] = points[i],
          [a, b] = points[i + 1];
        const [u, v] = points[i - 1] ?? start;
        const radius = Math.min(0.7, 0.26 * Math.hypot(a - x, b - z), 0.26 * Math.hypot(u - x, v - z));
        c.arcTo(x, z, a, b, radius);
      }
      c.lineTo(...tip(points.at(-1), points.at(-2) ?? start));
      c.stroke();
    }
  }
  // Small inlays echo the district squares. A single compass marks the market.
  junction(0, 8.04, true, true);
  for (const z of [-15.04, -12, -7.6, 12.72, 16.7]) junction(0, z, true);
  for (const [x, z] of [
    [-7, -1.87],
    [7, -1.87],
    [-17.68, 0.1],
    [-11, 8.04],
    [16, 0.68],
    [-10, 19.42],
  ])
    junction(x, z, false, false, x === -10 ? 0.59 : 0.78);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// The forest and quarry are tapered polygons. Match their actual sides as
// well as their tops so the trail never sinks into the slope.
function height(x, z) {
  const dx = Math.abs(x) - 18,
    dz = z + 14;
  const step = (2 * Math.PI) / (x > 0 ? 10 : 14);
  const angle = T.MathUtils.euclideanModulo(Math.atan2(dx, dz), step) - step / 2;
  const r = (Math.hypot(dx, dz) * Math.cos(angle)) / Math.cos(step / 2);
  const rise = (x > 0 ? 0.305 : 0.225) - Math.max(0, r - 11) * (x > 0 ? 0.1375 : 0.1125);
  return 0.076 + Math.max(0, rise);
}

export function islandStreets() {
  const map = streetMap();
  // A single draw with no transparent plane spanning the island. Only the
  // approaches to the two plateaus need a finer grid.
  const geometry = new T.BufferGeometry(),
    vertices = [],
    uv = [],
    indices = [];
  for (let x = -30; x < 30; x++)
    for (let z = -30; z < 30; z++) {
      if (!onStreet(x + 0.5, z + 0.5, 0.79)) continue;
      const n = z < 0 && Math.abs(x) > 6 ? 4 : 1;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const a = x + i / n,
            b = z + j / n,
            k = vertices.length / 3;
          vertices.push(a, height(a, b), b);
          uv.push(0.5 + a / 60, 0.5 - b / 60);
          if (i < n && j < n) indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
        }
    }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: 0.97, alphaTest: 0.46 }));
  mesh.name = 'Island streets';
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  return mesh;
}
