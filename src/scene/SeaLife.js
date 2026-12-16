import * as T from 'three';
import { detail } from './Art.js';

const tau = Math.PI * 2;
const schools = [
  // centre, horizontal radii, water level, angular speed, number of fish
  [-24.55, 22.28, 1.44, 0.74, 0.19, 0.82, 5],
  [-20.34, 21.63, 0.82, 1.06, 0.19, -0.93, 3],
  [-22.48, 17.33, 1.09, 0.63, 0.19, -0.68, 4],
];
for (let i = 0; i < 6; i++) {
  const angle = 0.64 + (i * tau) / 6;
  schools.push([
    39.7 * Math.cos(angle),
    39.7 * Math.sin(angle),
    2.84,
    1.54,
    -1.4,
    (i % 2 ? 1 : -1) * 0.62,
    5,
  ]);
}

export function wave(x, z, t) {
  return Math.sin(x * 0.12 + t * 1.3) * 0.18 + Math.cos(z * 0.14 + t * 1.1) * 0.16;
}

function surface(x, z, t, level) {
  if (level > 0) return level;
  const ocean = -1.7 + wave(x, z, t);
  const shelf = T.MathUtils.smoothstep(Math.hypot(x, z), 38.7, 39.6);
  return Math.max(ocean, level - 0.7 * shelf);
}

export function seaLife(scene) {
  const count = schools.reduce((n, s) => n + s[6], 0);
  const pivot = new T.Object3D(),
    tail = new T.Object3D();
  const make = (geometry, material, n) => {
    const mesh = new T.InstancedMesh(geometry, material, n);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  function shoal(build) {
    const part = detail(new T.Group(), build);
    return make(part.geometry, part.material, count);
  }
  // Fish face local +Z. Keep the tail separate to pivot at the narrow peduncle.
  const bodies = shoal((add) => {
    add('stone', 0xfdfbfb, 0, 0, 0, 0.45, 0.56, 1.32);
    add('stone', 0xffeec9, 0, -0.1, 0.04, 0.41, 0.43, 1.07);
    add('gem', 0xbd813e, 0, .183, -.076, .379, .287, 1.03);
    add('gem', 0x472d34, 0, -.046, .641, .184, .042, .12);
    for (let j = 0; j < 3; j++)
      add('gem', j % 2 ? 0xe3865c : 0xeab879, 0, .285 - .045 * j, .031 - .15 * j, .102, .35, .236, 0, 0, -.6);
    for (const side of [-1, 1]) {
      add('stone', 0xffffff, side * 0.154, 0.06, 0.37, 0.166, 0.17, 0.18);
      add('stone', 0x202039, side * 0.219, 0.067, 0.39, 0.079, 0.12, 0.099);
      add('gem', 0xffffff, side * .255, .087, .4, .038, .036, .044);
      add('gem', 0xd58262, side * .206, .047, .236, .068, .306, .107, 0, 0, .26);
      add('stone', 0xffdd9a, side * 0.238, -0.065, 0.08, 0.12, 0.25, 0.44, -side * 0.89, 0, 0.6);
      for (let j = 0; j < 4; j++) {
        add('gem', 0xac5947, side * (.222 - j * .019), .096, -.135 * j, .067, .202, .1, 0, 0, .36);
        add('gem', 0xfffbca, side * (.235 - j * .019), -.008, -.135 * j, .047, .087, .105);
      }
    }
  });
  const tails = shoal((add) => {
    for (const side of [-1, 1]) {
      add('stone', 0xffdfaa, 0, side * 0.126, -0.153, 0.128, 0.19, 0.56, 0, 0, side * 0.69);
      add('gem', 0xad573c, 0, side * .283, -.34, .078, .152, .23, 0, 0, side * .72);
    }
  });
  const drops = make(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xceffff }),
    schools.length * 9,
  );
  const ring = new T.RingGeometry(0.93, 1, 28).rotateX(-Math.PI / 2);
  const foam = make(
    ring,
    new T.MeshBasicMaterial({ color: 0xb2fffb, transparent: true, opacity: 0.66, depthWrite: false }),
    schools.length * 2,
  );
  const colors = [0xff853b, 0xffde6b, 0x65dbe3, 0xffb7a0, 0xd1f7ff].map((c) => new T.Color(c));
  for (let i = 0; i < count; i++) {
    bodies.setColorAt(i, colors[i % colors.length]);
    tails.setColorAt(i, colors[i % colors.length]);
  }
  bodies.name = 'Fish';
  foam.name = 'Landing ripples';
  function update(t, dt = 0, env) {
    const diving=env?.storm>.2;
    let landed = false;
    let index = 0;
    drops.count = foam.count = 0;
    for (let i = 0; i < schools.length; i++) {
      const [x, z, rx, rz, y, speed, n] = schools[i];
      const cycle = 5.7 + i * 0.32,
        clock = t + i * 2.36;
      const leader = Math.floor(clock / cycle) % n;
      const age = clock % cycle;
      const scale = i < 3 ? 0.47 : 0.84;
      const jump = 0.84;
      for (let j = 0; j < n; j++, index++) {
        const a = speed * t - j * 0.48,
          wave = Math.sin(t * 11 + j * 4);
        const r = 1 - 0.24 * (j % 2);
        const u = !diving && j === leader ? Math.min(1, age / jump) : 1;
        const size = scale * (1 - 0.08 * (j % 3));
        const dx = -rx * speed * Math.sin(a),
          dz = rz * speed * Math.cos(a);
        const height = size * 2.75;
        const pitch = u < 1 ? -Math.atan2((4 * height * (1 - 2 * u)) / jump, Math.hypot(dx, dz) * r) : 0;
        const fx = x + rx * r * Math.cos(a),
          fz = z + rz * r * Math.sin(a);
        const depth = (diving ? 1.2 : 0) + size * (.104 + .069 * Math.sin(2 * t + index));
        pivot.position.set(fx, surface(fx, fz, t, y) - depth + 4 * height * u * (1 - u), fz);
        pivot.rotation.set(pitch, Math.atan2(dx, dz) + wave * 0.108, 0.09 * wave, 'YXZ');
        pivot.scale.setScalar(size);
        pivot.updateMatrix();
        bodies.setMatrixAt(index, pivot.matrix);
        tail.position.set(0, 0, -0.54);
        tail.rotation.y = wave * 0.51;
        tail.updateMatrix();
        tail.matrix.premultiply(pivot.matrix);
        tails.setMatrixAt(index, tail.matrix);
      }
      // Resolve the landing point once in world space so foam never follows a swimming fish.
      const elapsed = age - jump;
      if (diving || elapsed < 0 || elapsed > 1.17) continue;
      if (i < 3 && elapsed < dt) landed = true;
      const a = speed * (t - elapsed) - leader * 0.48,
        r = 1 - 0.24 * (leader % 2);
      const lx = x + rx * r * Math.cos(a),
        lz = z + rz * r * Math.sin(a);
      const water = surface(lx, lz, t, y);
      pivot.rotation.set(0, 0, 0);
      for (const delay of [0, 0.22]) {
        const u = elapsed - delay;
        if (u < 0 || u > 0.95) continue;
        pivot.position.set(lx, water + 0.021, lz);
        pivot.scale.setScalar((0.21 + u * 1.34) * scale);
        pivot.updateMatrix();
        foam.setMatrixAt(foam.count++, pivot.matrix);
      }
      for (let j = 0; j < 9; j++) {
        const f = elapsed / (0.38 + (j % 3) * 0.083);
        if (f >= 1) continue;
        const a = (tau * j) / 9;
        pivot.position.set(
          lx + Math.cos(a) * scale * f,
          water + 3.8 * scale * f * (1 - f),
          lz + Math.sin(a) * scale * f,
        );
        pivot.scale.set(0.09, 0.16, 0.09).multiplyScalar(scale * (1 - f));
        pivot.updateMatrix();
        drops.setMatrixAt(drops.count++, pivot.matrix);
      }
    }
    bodies.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
    drops.instanceMatrix.needsUpdate = foam.instanceMatrix.needsUpdate = true;
    return landed;
  }
  update(0);
  return update;
}
