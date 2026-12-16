import * as T from 'three';
import { detail } from './Art.js';

const timber = 0x754332,
  linen = 0xffedbf,
  coral = 0xc9473b,
  honey = 0xffb532;
const tau = Math.PI * 2;

export function meadow(scene) {
  const sails = new T.Group();
  sails.position.set(-16, 4.6, 5.28);
  scene.add(sails);
  detail(sails, (add) => {
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2,
        x = Math.cos(angle),
        y = Math.sin(angle);
      add('box', timber, x * 1.53, y * 1.53, 0, 3.1, 0.14, 0.16, angle);
      add('box', linen, x * 2 - y * 0.34, y * 2 + x * 0.34, 0, 1.92, 0.56, 0.075, angle);
      for (let j = 0; j < 5; j++) {
        const r = 1.05 + j * 0.47;
        add('box', timber, x * r - y * 0.34, y * r + x * 0.34, 0.06, 0.055, 0.63, 0.06, angle);
      }
    }
    add('stone', honey, 0, 0, 0.07, 0.63, 0.63, 0.48);
  });
  let seed = 1707;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lamps = [];
  detail(scene, (add) => {
    add('drum', linen, -16, 2.41, 4, 2.3, 4.8, 2.3);
    add('cone', coral, -16, 5.62, 4, 3.3, 2.2, 3.3);
    add('drum', timber, -16, 4.52, 4, 2.93, 0.24, 2.93);
    add('box', timber, -16, 0.83, 5.1, 0.95, 1.63, 0.25);
    for (const sign of [-1, 1]) {
      add('box', timber, -16 + sign * 0.64, 2.85, 4.95, 0.5, 0.87, 0.16);
      add('box', honey, -16 + sign * 0.64, 2.85, 5.04, 0.32, 0.64, 0.11);
    }
    // Drooping festoon lights around the market square.
    for (const [x, z, width] of [
      [-4.5, 15.7, 9],
      [2.7, 3.13, 7.6],
      [-13.9, 26.6, 9.4],
    ]) {
      for (let i = 0; i <= 2; i++) {
        add('drum', timber, x + (width * i) / 2, 1.82, z, 0.135, 3.64, 0.135);
        add('cone', coral, x + (width * i) / 2, 3.73, z, 0.31, 0.38, 0.31);
      }
      const count = 18;
      const height = (i) => 3.55 - 0.73 * Math.abs(Math.sin((tau * i) / count));
      for (let i = 0; i < count; i++) {
        const dx = width / count,
          dy = height(i + 1) - height(i);
        add(
          'box',
          timber,
          x + (i + 0.5) * dx,
          height(i) + dy / 2,
          z,
          Math.hypot(dx, dy) + 0.016,
          0.038,
          0.038,
          Math.atan2(dy, dx),
        );
        lamps.push([x + i * dx, height(i) - 0.13, z]);
      }
    }
    for (const [x, z, k] of [
      [-12, 8, 1],
      [-10, 17, 0.74],
      [6, 17, 0.92],
      [12, 4, 0.92],
      [15, -1, 0.73],
      [-9, -3, 0.7],
      [2, 24, 1.15],
      [-18, 25, 0.85],
      [12, 24, 0.83],
      [8, -18, 0.88],
      [-6, -19, 0.67],
    ]) {
      add('drum', timber, x, 1.34 * k, z, 0.47 * k, 2.7 * k, 0.47 * k);
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 7;
        const r = k * (1.01 + random() * 0.42);
        add(
          'drum',
          timber,
          x + 0.49 * k * Math.cos(a),
          2.18 * k,
          z + 0.49 * k * Math.sin(a),
          0.19 * k,
          1.63 * k,
          0.19 * k,
          -0.78,
          -a,
        );
        add(
          'stone',
          [0xf0878c, 0xffabab, 0xffc7b0][i % 3],
          x + r * Math.cos(a),
          (2.82 + random() * 0.61) * k,
          z + r * Math.sin(a),
          2.1 * k,
          1.63 * k,
          1.88 * k,
        );
      }
      add('stone', 0xffc4b6, x, 3.91 * k, z, 2.85 * k, 1.93 * k, 2.63 * k);
    }
    for (const [x, z, r] of [
      [0, 0, 2.6],
      [-16, 4, 1.83],
      [-12, 8, 1.4],
      [12, 4, 1.7],
      [-9, -3, 1.55],
      [2, 24, 1.9],
      [-5, 12, 1],
      [6, 17, 1.8],
      [-17, 14, 1.7],
      [12, 24, 1.5],
      [-18, 25, 1.45],
      [-6, -19, 1.4],
      [15, -1, 1.5],
      [4, -8, 1],
      [-4, -8, 1],
      [-9, 10, 1],
      [11, 9, 1],
    ]) {
      for (let j = 0; j < 22; j++) {
        const a = (j * tau) / 22;
        if (Math.abs(Math.cos(a)) < 0.29) continue;
        const px = x + Math.cos(a) * r,
          pz = z + Math.sin(a) * r;
        add('stone', j % 2 ? 0x49844b : 0x69a040, px, 0.28, pz, 0.94, 0.67, 0.87);
        for (let i = 0; i < 3; i++) {
          const b = random() * tau;
          add(
            'stone',
            [0xffcc53, 0xfff9dc, 0xff7051, 0xc99bff][(j + i) % 4],
            px + 0.26 * Math.cos(b),
            0.57 + random() * 0.12,
            pz + 0.26 * Math.sin(b),
            0.21,
            0.2,
            0.22,
          );
        }
      }
    }
  });
  const lights = detail(scene, (add) => {
    for (const [x, y, z] of lamps) add('stone', 0xffcb67, x, y, z, 0.18, 0.26, 0.18);
  });
  lights.material.emissive.setHex(0xff9c29);
  lights.material.emissiveIntensity = 1.85;
  lights.castShadow = false;
  const smoke = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xfff0db, transparent: true, opacity: 0.29, depthWrite: false }),
    24,
  );
  const sources = [
    [5.2, 3, 4.21],
    [-1.455, 4.09, 12.135],
    [-9.082, 4, 17.39],
    [-21.23, 3.34, 6.94],
  ];
  const petals = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffdbb2 }),
    125,
  );
  const pivot = new T.Object3D();
  scene.add(smoke, petals);
  smoke.frustumCulled = petals.frustumCulled = false;
  return (t) => {
    sails.rotation.z = t * 0.42;
    for (let i = 0; i < smoke.count; i++) {
      const [x, y, z] = sources[i % 4],
        f = (t * 0.29 + i / 24) % 1;
      pivot.position.set(x + f * f * 1.68, y + f * 2.86, z + 0.18 * Math.sin(t + f * 5));
      pivot.scale.setScalar(0.32 * Math.sin(f * Math.PI) ** 0.55);
      pivot.rotation.set(f, t * 0.23, f * 3);
      pivot.updateMatrix();
      smoke.setMatrixAt(i, pivot.matrix);
    }
    for (let i = 0; i < petals.count; i++) {
      const f = (i * 0.618 + t * 0.14) % 1;
      pivot.position.set(
        19 * Math.sin(i * 4.71) + f * 3 + Math.sin(i + t),
        0.13 + (1 - f) * 3.9,
        3 + 18 * Math.cos(i * 2.17) + Math.cos(t * 0.76 + i),
      );
      pivot.rotation.set(t + i, i * 3, t * 0.81);
      pivot.scale.set(0.087, 0.019, 0.048).multiplyScalar(Math.sin(f * Math.PI));
      pivot.updateMatrix();
      petals.setMatrixAt(i, pivot.matrix);
    }
    petals.instanceMatrix.needsUpdate = smoke.instanceMatrix.needsUpdate = true;
  };
}
