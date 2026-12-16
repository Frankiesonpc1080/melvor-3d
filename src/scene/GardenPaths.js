import * as T from 'three';
import { detail } from './Art.js';

// Junctions are shared between routes. Stop short of station entrances.
const lanes = [
  [
    [0, 2],
    [0, 6],
    [0, 10],
    [0, 14],
    [0, 17],
  ],
  [
    [0, -2],
    [0, -7],
    [0, -14],
    [0, -18],
    [0, -19],
  ],
  [
    [-1.6, -1],
    [-7, -2],
    [-10, -5],
    [-13, -9],
    [-15, -11],
  ],
  [
    [1.6, -1],
    [7, -2],
    [10, -4.8],
    [12.3, -5.2],
    [14.4, -7.7],
    [16, -11],
  ],
  [
    [-7, -2],
    [-12, 0],
    [-16, 0.5],
    [-20, 1],
  ],
  [
    [7, -2],
    [12, 0],
    [16, 1],
    [19.5, 1.5],
  ],
  [
    [0, 8],
    [-5, 7.6],
    [-10, 8],
    [-14, 11],
    [-18.5, 16],
  ],
  [
    [0, 10],
    [5, 11.5],
    [9, 13],
    [11, 16],
  ],
  [
    [0, 17],
    [-5, 18],
    [-9.5, 20.7],
  ],
  [
    [-10, 8],
    [-13, 7.6],
    [-16, 6.3],
  ],
  [
    [-5, 18],
    [-9, 17.3],
    [-14, 17],
    [-18.5, 16],
  ],
  [
    [16, 1],
    [18, -2],
    [20.8, -3.5],
  ],
  [
    [-9.5, 20.7],
    [-9.8, 22.4],
    [-9.9, 24.8],
    [-10.12, 26.8],
    [-10, 28.94],
  ],
];
export const lamps = [
  [-1.7, -7],
  [1.7, -7],
  [-1.6, -14],
  [1.6, -14],
  [-2, 2],
  [2, 2],
  [-2, 10],
  [2, 10],
  [-11.6, -1.35],
  [11, 1.4],
  [-12, 12.4],
  [9.2, 11.4],
  [-4, 19.3],
  [2.3, 17.5],
];
export function gardenPaths(scene) {
  const paving = detail(scene, (add) => {
    lanes.forEach((points, k) => {
      const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
      const count = Math.ceil(curve.getLength() / 0.84);
      const w = k === 0 ? .84 : k < 3 ? .69 : k === lanes.length-1 ? .41 : .55;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const { x, z } = curve.getPointAt(u),
          dir = curve.getTangentAt(u);
        const angle = Math.atan2(dir.x, dir.z);
        // Earth under each run of setts leaves a fine mortar line between courses.
        if (i && i < count - 1)
          add('box', 0xad825e, x, .04 + .00025 * k, z, 2.78 * w, .059, .93, 0, angle);
        for (let j = -1; j <= 1; j++) {
          const n = i * 3 + j + 1 + k;
          const offset = w * j + .023 * Math.sin(n * 3);
          const shift = (j ? -.081 : .098) + .024 * Math.sin(n * .78);
          const px = x + dir.z * offset + dir.x * shift;
          const pz = z - dir.x * offset + dir.z * shift;
          add(
            'drum',
            [0xe0b988, 0xd5ad81, 0xe5c393, 0xd6ae76, 0xcca17a][Math.abs(Math.round(Math.sin(n * .64) * 127)) % 5],
            px,
            .038 + .006 * Math.sin(n * 8) + k * .0006,
            pz,
            w * 1.07,
            .12,
            .864,
            0,
            angle + .15 * Math.sin(n),
          );
        }
        for (const s of [-1, 1]) {
          const edge = s * w * 1.61;
          const px = x + dir.z * edge,
            pz = z - dir.x * edge;
          if (k === 0 && (Math.abs(z-8)<1.03 && s<0 || Math.abs(z-10)<1.05 && s>0)) continue;
          if (k < 2 || (i + s + 1) % 3 === 0)
            add('box', (i + s) % 2 ? 0xb28765 : 0xbb9379, px, 0.08, pz, 0.19, 0.103, 0.717, 0, angle);
          if ((i + s + k) % 5 === 0) {
            const dx = s * dir.z,
              dz = -s * dir.x;
            add('stone', 0xc6aa8b, px + dx * 0.24, 0.09, pz + dz * 0.24, 0.238, 0.14, 0.264);
            for (let j = -1; j <= 1; j++)
              add(
                'gem',
                j ? 0x608944 : 0x9eb755,
                px + dx * 0.38 + 0.074 * j,
                0.174,
                pz + dz * 0.38,
                0.091,
                0.293,
                0.08,
                -0.602 * j,
              );
          }
        }
      }
    });
  });
  // Conform individual paving vertices to the sloping facets of the two plateaus.
  const {position} = paving.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    if (Math.abs(x) < 6 || z > -1) continue;
    const dx = Math.abs(x) - 18, dz = z + 14;
    const step = 2 * Math.PI / (x > 0 ? 10 : 14);
    const angle = T.MathUtils.euclideanModulo(Math.atan2(dx, dz), step) - step / 2;
    const r = Math.hypot(dx, dz) * Math.cos(angle) / Math.cos(step / 2);
    const rise = (x > 0 ? .305 : .225) - Math.max(0, r - 11) * (x > 0 ? .275 : .225);
    if (rise > 0) position.setY(i, position.getY(i) + rise);
  }
  paving.geometry.computeVertexNormals();
  detail(scene, (add) => {
    // A stone compass marks the bend between the bakery awning and the bank.
    add('drum', 0x8a604e, 0, 0.064, 12.64, 2.58, 0.094, 2.58);
    add('drum', 0xecc791, 0, 0.105, 12.64, 2.311, 0.028, 2.311);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        r = i % 2 ? 0.47 : 0.598;
      add(
        'gem',
        i % 2 ? 0xb0654a : 0x496766,
        r * Math.sin(a),
        0.122,
        12.64 + r * Math.cos(a),
        0.378,
        0.029,
        i % 2 ? 0.644 : 0.942,
        0,
        a,
      );
    }
    add('drum', 0xffbf53, 0, 0.12, 12.64, 0.548, 0.043, 0.548);
    for (let i = 0; i < 7; i++)
      add('box', i % 2 ? 0x928895 : 0xb6abb0, 0, 0.131 + i * 0.155, -18.21 - i * 0.327, 2.45, 0.225, 0.45);
    // Ferns and little red caps at the woodland edge, quartz on the quarry rim.
    for (let i = 0; i < 36; i++) {
      const a = i * 2.4,
        r = 8.4 + 1.6 * Math.sin(i * 3.7);
      const x = -18 + r * Math.cos(a),
        z = -14 + r * Math.sin(a);
      if (x > -15 && z > -11) continue;
      for (let j = -1; j <= 1; j++) {
        add('cone', j === 0 ? 0x9fbd3f : 0x67a337, x + j * 0.19, 0.52, z, 0.19, 0.63, 0.15, -j * 0.68);
        add('stone', j === 0 ? 0x85949e : 0xa8ada9, -x + j * 0.28, 0.41, z, 0.55, 0.47, 0.62);
      }
      if (i % 3 === 0) {
        add('drum', 0xffedcf, x + 0.39, 0.44, z + 0.18, 0.13, 0.32, 0.13);
        add('stone', 0xe84c2d, x + 0.39, 0.61, z + 0.18, 0.44, 0.23, 0.43);
        add('gem', 0xbdb6ab, -x, 0.58, z, 0.36, 0.41, 0.38, 0.23);
      }
    }
    for (const [x, z] of lamps) {
      const iron = 0x283747, copper = 0xba733c, brass = 0xf1b752, patina = 0x376561;
      add('drum', 0x694031, x, 0.72, z, 0.14, 1.46, 0.14);
      add('drum', iron, x, 0.19, z, 0.39, 0.34, 0.39);
      add('cone', patina, x, 0.435, z, 0.358, 0.246, 0.358);
      for (const y of [0.501, 1.081]) add('drum', brass, x, y, z, 0.196, 0.064, 0.196);
      add('roof', iron, x, 1.184, z, 0.435, 0.254, 0.435, Math.PI);
      add('box', copper, x, 1.295, z, 0.46, 0.067, 0.46);
      add('box', iron, x, 1.335, z, 0.517, 0.057, 0.517);
      // The warm glass stays inside NightLights' emissive cube. Recessed
      // bevels and the ironwork outside the cube remain visible after dusk.
      add('box', 0xffdc92, x, 1.56, z, 0.34, 0.406, 0.34);
      for (const a of [-1, 1]) {
        for (const b of [-1, 1]) {
          const px = x + 0.176 * a, pz = z + 0.176 * b;
          add('box', iron, px, 1.56, pz, 0.055, 0.433, 0.055);
          add('box', copper, px, 1.56, pz, 0.082, 0.056, 0.082);
          const y = 1.56 + b * 0.155;
          add('box', 0xcf903f, x, y, z + a * 0.173, 0.309, 0.049, 0.045, 0, 0, -a * b * 0.66);
          add('box', 0xcf903f, x + a * 0.173, y, z, 0.045, 0.049, 0.309, a * b * 0.66);
        }
        add('gem', 0xffebab, x, 1.56, z + a * 0.17, 0.219, 0.288, 0.036);
        add('gem', 0xffebab, x + a * 0.17, 1.56, z, 0.036, 0.288, 0.219);
      }
      add('box', iron, x, 1.771, z, 0.516, 0.079, 0.516);
      add('box', brass, x, 1.815, z, 0.596, 0.035, 0.596);
      add('roof', iron, x, 1.953, z, 0.696, 0.28, 0.696);
      add('roof', patina, x, 2.052, z, 0.512, 0.272, 0.512);
      add('roof', 0xdcf1ef, x, 2.139, z, 0.279, 0.151, 0.279);
      add('drum', copper, x, 2.2, z, 0.137, 0.115, 0.137);
      add('gem', brass, x, 2.313, z, 0.171, 0.217, 0.171);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          dx = x + Math.cos(a) * 0.39,
          dz = z + Math.sin(a) * 0.39;
        add('stone', i % 2 ? 0x427748 : 0x669539, dx, 0.18, dz, 0.48, 0.39, 0.45);
        add('stone', [0xffdf87, 0xf77264, 0xfff3d6][i % 3], dx, 0.39, dz, 0.14, 0.15, 0.14);
      }
    }
  });
  // One batch for the forest's wind-borne leaves.
  const leaves = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({ flatShading: true }),
    46,
  );
  const pivot = new T.Object3D();
  const tint = new T.Color();
  for (let i = 0; i < leaves.count; i++)
    leaves.setColorAt(i, tint.setHex([0xe88b30, 0xa4cf51, 0xffcc56, 0x6bb247][i % 4]));
  leaves.frustumCulled = false;
  scene.add(leaves);
  return (t) => {
    for (let i = 0; i < leaves.count; i++) {
      const a = i * 2.4,
        f = (t * (0.12 + 0.018 * (i % 5)) + i * 0.618) % 1;
      const r = 2 + (i % 8);
      pivot.position.set(
        -18 + r * Math.cos(a) + 2 * f + 0.46 * Math.sin(a + t * 2),
        0.32 + 4.5 * (1 - f),
        -14 + r * Math.sin(a) + 0.48 * Math.cos(t * 1.7 + a),
      );
      pivot.rotation.set(t * 2 + a, t + a, Math.sin(t * 3 + a));
      pivot.scale.set(0.14, 0.025, 0.064).multiplyScalar(Math.min(1, 9 * f, 9 * (1 - f)));
      pivot.updateMatrix();
      leaves.setMatrixAt(i, pivot.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
  };
}
