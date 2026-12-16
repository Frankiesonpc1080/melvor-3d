import * as T from 'three';
import { detail, treeWind } from './Art.js';

const timber = 0x754332,
  linen = 0xffedbf,
  coral = 0xc9473b,
  honey = 0xffb532;
const tau = Math.PI * 2;

export function meadow(scene,interactables=[]) {
  const pets = meadowPets(scene,interactables);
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
  });
  const blossoms = detail(scene, (add) => {
    for (const [x, z, k] of [
      [-13.7, 5.9, 1],
      [-11, 14.7, 0.74],
      [7.2, 16, 0.92],
      [12, 4, 0.92],
      [14, -2.1, 0.73],
      [-7.5, -5.7, 0.7],
      [2, 26, 1.15],
      [-18, 25, 0.85],
      [12, 26, 0.83],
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
  });
  const sway = treeWind(blossoms);
  detail(scene, (add) => {
    for (const [x, z, r] of [
      [0, 0, 2.6],
      [-16, 4, 1.83],
      [-13.7, 5.9, 1.4],
      [12, 4, 1.7],
      [-7.5, -5.7, 1.55],
      [2, 26, 1.9],
      [-5, 12, 1],
      [7.2, 16, 1.8],
      [-24.9, 12.7, 1.7],
      [12, 26, 1.5],
      [-18, 25, 1.45],
      [-6, -19, 1.4],
      [14, -2.1, 1.5],
      [4, -5, .82],
      [-4, -5, .82],
      [-8.6, 10.5, 1],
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
  return (t,env) => {
    lights.material.emissiveIntensity = .28 + (env?.night ?? 0) * 1.65;
    sway(t);
    for (const animate of pets) animate(t);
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

// Open lawns between the shrine, market, forest and the southern flower beds.
function meadowPets(scene,interactables) {
  const routes = [
    ['sheep', -4.5, -3.6, 1.36, 1.09, 1.17, 0xfffbec],
    ['rabbit', 5.4, -4, 1.08, 0.89, 0.71, 0xffeed9],
    ['fox', -8.1, -8.8, 1.05, 0.86, 0.98, 0xdc6428],
    ['cat', -4.7, 25.6, 1.6, 0.83, 0.79, 0xf3a745],
    ['deer', 7.58, 24.65, 2.08, 1.48, 1.23, 0xa95f36],
    ['rabbit', -10.5, -4.6, 1.05, 0.85, 0.67, 0xb8a492],
  ];
  return routes.map(([kind, x, z, rx, rz, size, fur], index) => {
    const root = new T.Group(),
      legs = [];
    root.name = 'Meadow ' + kind;
    root.scale.setScalar(size);
    scene.add(root);
    const wool = kind === 'sheep',
      bunny = kind === 'rabbit',
      stag = kind === 'deer',
      cat = kind === 'cat';
    const dark = 0x372939,
      cream = 0xffefcc,
      pink = 0xff9a9a;
    const hip = stag ? 0.68 : bunny ? 0.32 : 0.43;
    const joint = (parent, x, y, z) => {
      const pivot = new T.Group();
      pivot.position.set(x, y, z);
      parent.add(pivot);
      return pivot;
    };
    const back = joint(root, 0, hip, 0);
    const head = joint(back, 0, 0.12, 0.41);
    const tail = joint(back, 0, 0.11, -0.48);
    detail(back, (add) => {
      add('stone', fur, 0, 0.11, 0, 0.76, 0.71, 1.18);
      if (wool) {
        for (let i = -1; i <= 1; i++)
          for (const s of [-1, 1]) add('stone', fur, s * 0.22, 0.2, i * 0.31, 0.71, 0.7, 0.65);
      } else if (stag) {
        for (let j = 0; j < 4; j++)
          for (const s of [-1, 1])
            add('stone', cream, s * 0.31, 0.22 + 0.06 * (j % 2), 0.17 - j * 0.17, 0.13, 0.11, 0.1);
      } else {
        add('stone', cream, 0, 0.08, 0.34, 0.57, 0.6, 0.68);
        if (cat) for (let j = 0; j < 3; j++) add('stone', timber, 0, 0.4, -0.36 + j * 0.22, 0.47, 0.17, 0.11);
      }
    });
    const neck = stag ? 0.44 : 0.22;
    detail(head, (add) => {
      add('stone', fur, 0, neck / 2, 0.07, 0.5, neck + 0.32, 0.48);
      add('stone', wool ? timber : fur, 0, neck, 0.22, 0.74, 0.67, 0.67);
      add('stone', cream, 0, neck - 0.09, 0.46, 0.45, 0.31, 0.35);
      add('stone', bunny || cat ? pink : dark, 0, neck - 0.01, 0.628, 0.16, 0.11, 0.11);
      if (wool) add('stone', fur, 0, neck + 0.26, 0.26, 0.74, 0.34, 0.59);
      if (cat) {
        add('drum', coral, 0, 0.02, 0.11, 0.66, 0.12, 0.58);
        add('stone', honey, 0, -0.09, 0.44, 0.15, 0.17, 0.14);
      }
      for (const s of [-1, 1]) {
        add('stone', dark, s * 0.216, neck + 0.044, 0.467, 0.114, 0.146, 0.11);
        add('stone', 0xffffff, s * 0.208, neck + 0.078, 0.506, 0.05, 0.05, 0.05);
        const ear = bunny ? 0.92 : 0.39,
          angle = wool ? 1.91 : bunny ? 0.23 : 0.52;
        const ex = wool ? 0.39 : 0.26,
          ey = neck + (wool ? 0.12 : bunny ? 0.57 : 0.32);
        add(bunny || wool ? 'stone' : 'cone', fur, s * ex, ey, 0.16, 0.24, ear, 0.22, -s * angle);
        add('stone', pink, s * ex, ey, 0.25, 0.1, ear * 0.66, 0.07, -s * angle);
        if (stag) {
          add('drum', timber, s * 0.22, neck + 0.55, 0.02, 0.094, 0.78, 0.11, -s * 0.28);
          add('drum', timber, s * 0.36, neck + 0.62, 0.02, 0.08, 0.36, 0.07, -s * 0.95);
        }
      }
    });
    detail(tail, (add) => {
      if (wool || bunny || stag) add('stone', cream, 0, 0.07, -0.12, 0.36, 0.33, 0.36);
      else {
        add('stone', fur, 0, 0.17, -0.28, cat ? 0.19 : 0.42, cat ? 0.24 : 0.43, 0.94, 0, 0, 0.51);
        add('stone', cream, 0, 0.43, -0.62, cat ? 0.16 : 0.34, cat ? 0.2 : 0.39, 0.48, 0, 0, 0.77);
      }
    });
    for (const s of [-1, 1])
      for (const end of [-1, 1]) {
        const leg = joint(root, 0.205 * s, hip, 0.31 * end);
        legs.push([leg, s, end]);
        detail(leg, (add) => {
          add('drum', wool ? timber : fur, 0, -hip * 0.39, 0, 0.18, hip, 0.14);
          add('stone', stag || wool ? dark : cream, 0, 0.08 - hip, 0.05, 0.2, 0.17, 0.28);
        });
      }
    const pet={root,kind,head,neck,hip};
    const meta={kind:'pet',label:'Stroke the '+kind,sub:'+10% XP for 30 minutes',pet};
    root.traverse(m=>{if(m.isMesh)m.userData.interact=meta;});
    interactables.push(root);
    let paused=0, last=0;
    return (t) => {
      if(pet.waiting)paused+=t-last;
      last=t;
      t-=paused;
      const u = t * (0.49 + 0.025 * index) + index * 1.74;
      // Integral of a smooth stop/start velocity. Pauses do not slide the paws.
      const q = u - Math.sin(u),
        moving = 0.5 - 0.5 * Math.cos(u);
      const speed = moving * moving * (3 - 2 * moving);
      const cycle = q * (bunny ? 12 : 9);
      const hop = bunny ? Math.max(0, Math.sin(cycle)) ** 2 * speed : 0;
      root.position.set(x + rx * Math.cos(q), 0.055 + 0.32 * hop, z + rz * Math.sin(q));
      root.rotation.y = Math.atan2(-rx * Math.sin(q), rz * Math.cos(q));
      back.position.y = hip + 0.048 * speed * Math.abs(Math.sin(cycle)) + 0.017 * Math.sin(t * 3 + index);
      const graze = (1 - speed) * (0.53 + 0.47 * Math.cos(t * 2.8 + index));
      head.rotation.set(
        (stag ? 1.47 : cat ? 0.41 : 1.13) * graze - 0.32 * hop,
        0.47 * Math.sin(u * 2) * (1 - speed),
        0.084 * Math.sin(t * 2),
      );
      tail.rotation.set(
        0.23 * Math.cos(t * 3 + index),
        Math.sin(t * (cat ? 4 : 2.6)) * (0.32 + 0.35 * speed),
        0,
      );
      for (const [leg, s, end] of legs) {
        leg.rotation.x = speed * Math.sin(cycle) * end * (bunny ? 0.73 : s * 0.51);
      }
      if(pet.waiting){
        const blend=pet.turn||0;
        root.position.y=.055;
        root.rotation.y+=Math.atan2(Math.sin(Math.PI-root.rotation.y),Math.cos(Math.PI-root.rotation.y))*blend;
        back.position.y=hip;
        head.rotation.set(-.16*blend,.09*Math.sin(pet.age*5),.16*Math.sin(pet.age*6)*blend);
        tail.rotation.y=.68*Math.sin(pet.age*10);
        for(const [leg] of legs)leg.rotation.x=0;
      }
    };
  });
}
