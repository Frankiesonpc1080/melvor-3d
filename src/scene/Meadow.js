import { onStreet } from './IslandStreets.js';
import * as T from 'three';
import { detail, treeWind } from './Art.js';

const timber = 0x754332,
  linen = 0xffedbf,
  coral = 0xc9473b,
  honey = 0xffb532;
const tau = Math.PI * 2;
export const meadowTrees = [
  // Blossom cherries, honey maples and evergreen bay trees around open lawns.
  [-12.74, 5.88, .62, 1], [-11, 14.7, .74, 2], [7.2, 16, .82, 0],
  [13.6, 3, .87, 1], [14, -2.1, .73, 2], [-7.5, -5.7, .59, 0],
  [2, 26, 1.1, 0], [-18, 25, .85, 1], [12.3, 27.51, .83, 2],
  [8, -18, .88, 1], [-6, -19, .67, 0],
];
const boughs = [
  [0xb95f64, 0xdf7c76, 0xffa797, 0xffcfba],
  [0xb85429, 0xdc782d, 0xf5ac42, 0xffd477],
  [0x276151, 0x387e60, 0x5c9865, 0x8cb978],
];

// The picnic sits west of the approach to the south bridge.
function picnic(add) {
  const wicker = 0xad643d;
  const x = -13.28, z = 27.94;
  add('box', 0x993e3b, x, .073, z, 2.82, .043, 1.91);
  for (let i = -3; i <= 3; i++)
    add('box', 0xe79469, x + .398 * i, .1, z, .198, .012, 1.9);
  for (let i = -2; i <= 2; i++) {
    add('box', 0xe4795a, x, .108, z + .39 * i, 2.81, .013, .182);
    for (let j = -3; j <= 3; j++)
      add('box', linen, x + .398 * j, .117, z + .39 * i, .198, .009, .18);
  }
  add('box', wicker, x - .73, .342, z - .38, .82, .43, .58);
  for (let j = 0; j < 4; j++)
    add('box', j === 3 ? timber : 0xdb9653, x - .73, .186 + .119 * j, z - .38, .86, .045, .62);
  for (let j = 0; j < 8; j++) {
    const a = (j + .5) * Math.PI / 8;
    add('box', timber, x - .73 + .33 * Math.cos(a), .552 + .33 * Math.sin(a), z - .38, .06, .155, .068, a);
  }
  for (const side of [-1, 1]) {
    const px = x + side * .73, pz = z + .54;
    add('drum', 0x226658, px, .252, pz, .247, .257, .247);
    add('drum', linen, px, .372, pz, .266, .044, .266);
    add('drum', 0x623127, px, .395, pz, .216, .014, .216);
    add('box', 0x226658, px + .149 * side, .255, pz, .141, .085, .066);
    add('stone', side > 0 ? 0x37776b : 0xdeb756, x + side * 1.04, .185, z + .124, .63, .251, .59);
  }
  add('drum', linen, x + .167, .152, z, .72, .058, .72);
  for (let i = 0; i < 4; i++) {
    const a = i * tau / 4;
    add('stone', i % 2 ? coral : honey, x + .167 + .168 * Math.sin(a), .279, z + .168 * Math.cos(a), .23, .23, .22);
  }
  // The bench looks out towards the shoals, below the right half of the garland.
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1])
      add('box', timber, -7.56 + side * .89, .303, 27.33 + dir * .19, .154, .53, .155);
    add('box', 0x91543a, -7.56, .578, 27.33 + side * .145, 2.4, .114, .257);
    add('box', timber, -7.56 + side * .89, .81, 27.005, .124, .92, .115, 0, 0, -.12);
    add('box', 0xb06c43, -7.56, .962 + side * .122, 26.992 - side * .014, 2.38, .194, .085, 0, 0, -.12);
  }
}

export function meadow(scene,interactables=[]) {
  const pets = meadowPets(scene,interactables);
  const sails = new T.Group();
  sails.position.set(-16, 4.6, 5.61);
  scene.add(sails);
  detail(sails, (add) => {
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2,
        x = Math.cos(angle),
        y = Math.sin(angle);
      add('box', timber, x * 1.53, y * 1.53, 0, 3.1, 0.14, 0.16, angle);
      add('box', linen, x * 2 - y * 0.34, y * 2 + x * 0.34, 0, 1.92, 0.56, 0.075, angle);
      add('box', coral, x * 2.8 - y * .34, y * 2.8 + x * .34, .044, .24, .57, .019, angle);
      add('box', timber, x * 2 - y * .65, y * 2 + x * .65, 0, 1.98, .055, .071, angle);
      for (let j = 0; j < 5; j++) {
        const r = 1.05 + j * 0.47;
        add('box', timber, x * r - y * 0.34, y * r + x * 0.34, 0.06, 0.055, 0.63, 0.06, angle);
      }
    }
    add('drum', timber, 0, 0, -.15, .7, .59, .7, 0, 0, Math.PI / 2);
    add('stone', honey, 0, 0, .2, .49, .49, .31);
    add('gem', 0x1f786f, 0, 0, .32, .27, .27, .23);
  });
  let seed = 1707;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lamps = [];
  detail(scene, (add) => {
    picnic(add);
    add('drum', linen, -16, 2.41, 4, 2.3, 4.8, 2.3);
    add('cone', coral, -16, 5.62, 4, 3.3, 2.2, 3.3);
    add('drum', timber, -16, 4.52, 4, 2.93, 0.24, 2.93);
    add('drum', 0x986147, -16, 1.94, 4, 2.52, .14, 2.52);
    add('drum', linen, -16, 4.67, 4, 2.94, .072, 2.94);
    add('cone', 0x952f39, -16, 5.73, 4, 2.83, 1.49, 2.83);
    add('cone', 0xe37648, -16, 6.19, 4, 1.89, 1.25, 1.89);
    add('drum', timber, -16, 7.09, 4, .09, 1.21, .09);
    add('stone', honey, -16, 6.84, 4, .3, .31, .3);
    add('gem', 0x1d806c, -15.58, 7.35, 4, 1.08, .48, .087);
    for (let j = 0; j < 16; j++) {
      const a = tau * j / 16, dx = Math.cos(a), dz = Math.sin(a);
      if (dz < .86)
        add('box', j % 2 ? 0xb17f60 : 0xcd9974, -16 + dx * 1.14, .27, 4 + dz * 1.14, .25, .48, .44, 0, -a);
      add('box', timber, -16 + dx * 1.14, 4.18, 4 + dz * 1.14, .44, .21, .14, .56, -a);
    }
    add('box', timber, -16, 0.83, 5.1, 0.95, 1.63, 0.25);
    for (let j = -2; j <= 2; j++)
      add('box', j % 2 ? 0x316f67 : 0x3f8174, -16 + .157 * j, .8, 5.23, .148, 1.41, .063);
    add('stone', honey, -15.76, .84, 5.31, .127, .127, .128);
    for (const sign of [-1, 1]) {
      add('box', timber, -16.24, .83 + sign * .43, 5.28, .31, .062, .052);
      add('box', timber, -16 + sign * 0.64, 2.85, 4.95, 0.5, 0.87, 0.16);
      add('box', honey, -16 + sign * 0.64, 2.85, 5.04, 0.32, 0.64, 0.11);
      add('box', timber, -16 + sign * .64, 2.45, 5.04, .64, .087, .31);
      add('box', timber, -16 + sign * .64, 2.89, 5.12, .4, .043, .04);
      add('box', timber, -16 + sign * .64, 2.85, 5.12, .041, .69, .04);
    }
    // Drooping festoon lights around the market square.
    for (const [x, z, width] of [
      [-4.5, 15.7, 9],
      [2.7, 3.13, 7.6],
      [-16.48, 27.23, 5.1],
    ]) {
      for (let i = 0; i <= 2; i++) {
        if (i===1 && (z>15 || onStreet(x+width*.5,z,.15))) continue;
        add('drum', timber, x + (width * i) / 2, 1.82, z, 0.135, 3.64, 0.135);
        add('cone', coral, x + (width * i) / 2, 3.73, z, 0.31, 0.38, 0.31);
      }
      const count = 18;
      const height = (i) => 3.55 - 0.73 * Math.abs(Math.sin(((z>15?Math.PI:tau) * i) / count));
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
    for (const [x, z, k, kind] of meadowTrees) {
      const palette = boughs[kind];
      function limb(shape, tint, px, py, pz, w, h, d, roll = 0, yaw = 0) {
        add(shape, tint, x + k * px, k * py, z + k * pz, k * w, k * h, k * d, roll, yaw);
      }
      limb('drum', timber, .07, 1.22, 0, .47, 2.44, .48, -.077);
      limb('cone', 0x5d3e37, 0, .77, 0, .85, 1.52, .82);
      for (let i = 0; i < 6; i++) {
        const a = i * tau / 6 + x, dx = Math.cos(a), dz = Math.sin(a);
        const r = .94 + random() * .44, y = 2.77 + random() * .62;
        limb('gem', timber, .34 * dx, .26, .34 * dz, .29, 1.13, .31, .98, -a);
        limb('drum', timber, .1 + .51 * dx, 2.06, .51 * dz, .195, 1.65, .19, -.78, -a);
        limb('stone', palette[i % 2], dx * r, y, dz * r, 1.84, 1.45, 1.76, .08, -a);
        limb('stone', palette[2], dx * r, y + .38, dz * r, 1.72, 1.07, 1.72, -.12, -a);
        limb('stone', palette[3], dx * (r + .22), y + .74, dz * (r + .22), 1.08, .61, 1.08);
        for (let j = -1; j <= 1; j++) {
          const ex = (r + .81) * dx - j * dz * .28, ez = (r + .81) * dz + j * dx * .28;
          limb('gem', j ? palette[1] : palette[2], ex, y - random() * .34, ez, .49, .91, .48, .61, -a);
          limb('stone', kind === 2 ? 0xd74443 : palette[3], ex, y + .26, ez, .26, .23, .26);
        }
      }
      limb('stone', palette[2], .18, 3.96, 0, 2.82, 1.51, 2.55);
      limb('stone', palette[3], .3, 4.34, .08, 2.09, .96, 2.12);
    }
  });
  const sway = treeWind(blossoms);
  detail(scene, (add) => {
    for (const [x, z, r] of [
      [0, 0, 3.79],
      [-16, 4, 1.83],
      [-12.74, 5.88, 1.03],
      [13.6, 3, 1.4],
      [-7.5, -5.7, 1.55],
      [2, 26, 1.9],
      [-5, 12, 1],
      [7.2, 16, 1.8],
      [-24.9, 12.7, 1.7],
      [12.3, 27.51, 1.5],
      [-18, 25, 1.45],
      [-6, -19, 1.4],
      [14, -2.1, 1.5],
      [4, -5, .82],
      [-4, -5, .82],
      [-8.6, 10.5, 1],
      [11, 9, 1],
    ]) {
      const n = Math.round(r * 11), colour = [0xffbd51, 0xfff1c4, 0xe96252][Math.floor(random() * 3)];
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n;
        if (Math.abs(Math.cos(a)) < .41 || j % 7 === 3) continue;
        const span = r - random() * .18;
        const px = x + Math.cos(a) * span, pz = z + Math.sin(a) * span, h = .42 + random() * .24;
        if (onStreet(px,pz,.47) || px>10.24 && px<13.28 && pz>22.03 && pz<26.48) continue;
        add('stone', j % 2 ? 0x397254 : 0x528453, px, h * .54, pz, .95, h, .85);
        for (let i = 0; i < 5; i++) {
          const b = i * tau / 5 + a;
          const dx = Math.cos(b), dz = Math.sin(b);
          add('gem', i % 2 ? 0x639453 : 0x91ad52, px + .34 * dx, h * .75, pz + .34 * dz, .22, .59, .28, -.94, -b);
          add('gem', colour, px + .125 * dx, h + .04, pz + .125 * dz, .16, .25, .18, -1.21, -b);
        }
        add('stone', honey, px, h + .09, pz, .15, .14, .15);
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
    for (const animate of pets) animate(t, env);
    sails.rotation.z = t * 0.42;
    for (let i = 0; i < smoke.count; i++) {
      const [x, y, z] = sources[i % 4],
        f = (t * 0.29 + i / 24) % 1;
      const wind = env?.wind || 0;
      pivot.position.set(x + f*f*(.47+wind*3.5), y+f*(2.86-wind), z+(.14+.51*wind)*f*Math.sin(t+f*5));
      pivot.scale.setScalar(0.32 * Math.sin(f * Math.PI) ** 0.55);
      pivot.rotation.set(f, t * 0.23, f * 3);
      pivot.updateMatrix();
      smoke.setMatrixAt(i, pivot.matrix);
    }
    petals.visible = (env?.rain ?? 0) < .42 && (env?.snow ?? 0) < .32;
    for (let i = 0; petals.visible && i < petals.count; i++) {
      const [x, z, k] = meadowTrees[i % meadowTrees.length];
      const f = (i * 0.618 + t * 0.14) % 1;
      pivot.position.set(
        x + 1.55 * k * Math.sin(i * 4.71) + f * (1 + (env?.wind ?? 0) * 2) + .58 * Math.sin(i + t),
        .14 + (1 - f) * 3.73 * k,
        z + 1.46 * k * Math.cos(i * 2.17) + Math.cos(t * 0.76 + i),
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
    ['deer', 15.12, 24.8, 1.37, 1.28, 1.23, 0xa95f36],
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
    const face = detail(head, (add) => {
      add('stone', fur, 0, neck / 2, 0.07, 0.5, neck + 0.32, 0.48);
      add('stone', wool ? timber : fur, 0, neck, 0.22, 0.74, 0.67, 0.67);
      add('stone', cream, 0, neck - 0.09, 0.46, 0.45, 0.31, 0.35);
      add('stone', bunny || cat ? pink : dark, 0, neck - 0.01, 0.628, 0.16, 0.11, 0.11);
      if (wool) {
        for (let i = -1; i <= 1; i++)
          add('stone', fur, .21 * i, neck + .28 - .065 * Math.abs(i), .32, .38, .34, .4);
        add('drum', 0x27756e, 0, .044, .16, .63, .13, .54);
        add('cone', honey, 0, -.065, .45, .22, .24, .21);
      }
      if (cat) {
        add('drum', coral, 0, 0.02, 0.11, 0.66, 0.12, 0.58);
        add('stone', honey, 0, -0.09, 0.44, 0.15, 0.17, 0.14);
        for (let j = -1; j <= 1; j++)
          add('gem', 0x994320, .108 * j, neck + .228, .47 - .016 * Math.abs(j), .08, .2, .065, -.16 * j);
      }
      for (const s of [-1, 1]) {
        add('stone', dark, s * .215, neck + .05, .48, .137, .166, .131);
        add('stone', 0xffffff, s * .201, neck + .079, .533, .053, .05, .051);
        add('gem', wool ? 0xd9906c : 0xed9072, s * .248, neck - .06, .457, .105, .045, .046);
        add('stone', cream, s * .084, neck - .084, .57, .218, .166, .109);
        if (cat || bunny) {
          for (const j of [-1, 1])
            add('box', linen, s * .262, neck - .072 + j * .053, .578, .28, .015, .012, s * j * .14);
        } else if (!wool) {
          add('gem', cream, s * .204, neck + .179, .433, .141, .047, .055, s * .25);
          if (!stag) add('gem', cream, s * .303, neck - .106, .36, .17, .338, .19, s * .9);
        }
        const ear = bunny ? 0.92 : 0.39,
          angle = wool ? 1.91 : bunny ? 0.23 : 0.52;
        const ex = wool ? 0.39 : 0.26,
          ey = neck + (wool ? 0.12 : bunny ? 0.57 : 0.32);
        add(bunny || wool ? 'stone' : 'cone', fur, s * ex, ey, 0.16, 0.24, ear, 0.22, -s * angle);
        add('stone', pink, s * ex, ey, 0.25, 0.1, ear * 0.66, 0.07, -s * angle);
        if (stag) {
          add('drum', timber, s * 0.22, neck + 0.55, 0.02, 0.094, 0.78, 0.11, -s * 0.28);
          add('drum', timber, s * 0.36, neck + 0.62, 0.02, 0.08, 0.36, 0.07, -s * 0.95);
          add('cone', 0xd4a77c, s * .345, neck + .966, .02, .108, .36, .11, -s * .18);
          add('cone', 0xd4a77c, s * .516, neck + .785, .02, .105, .27, .11, -s * .36);
        }
      }
    });
    // Keep eyelids in the face batch. Compress just the two pupils and catchlights about their centre.
    const { position, color } = face.geometry.attributes;
    const blink = position.clone();
    const ink = new T.Color(dark);
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) < .4 || Math.abs(position.getX(i)) < .14) continue;
      if (Math.abs(color.getX(i) - ink.r) < .0001 || color.getY(i) === 1)
        blink.setY(i, neck + .05 + (position.getY(i) - neck - .05) * .13);
    }
    face.geometry.morphAttributes.position = [blink];
    face.updateMorphTargets();
    detail(tail, (add) => {
      if (wool || bunny || stag) add('stone', cream, 0, 0.07, -0.12, 0.36, 0.33, 0.36);
      else {
        add('stone', fur, 0, 0.17, -0.28, cat ? 0.19 : 0.42, cat ? 0.24 : 0.43, 0.94, 0, 0, 0.51);
        add('stone', cream, 0, 0.43, -0.62, cat ? 0.16 : 0.34, cat ? 0.2 : 0.39, 0.48, 0, 0, 0.77);
        if (cat) {
          for (let i = 0; i < 3; i++)
            add('drum', 0x984429, 0, .13 + .08 * i, -.21 - .14 * i, .211, .067, .206, 0, 0, -.99);
        }
      }
    });
    for (const s of [-1, 1])
      for (const end of [-1, 1]) {
        const leg = joint(root, 0.205 * s, hip, 0.31 * end);
        legs.push([leg, s, end]);
        detail(leg, (add) => {
          add('drum', wool ? timber : fur, 0, -hip * 0.39, 0, 0.18, hip, 0.14);
          add('drum', stag ? timber : cream, 0, .171 - hip, 0, .193, .135, .163);
          add('stone', stag || wool ? dark : cream, 0, 0.08 - hip, 0.05, 0.2, 0.17, 0.28);
        });
      }
    const pet={root,kind,head,neck,hip};
    const meta={kind:'pet',label:'Stroke the '+kind,sub:'+10% XP for 30 minutes',pet};
    root.traverse(m=>{if(m.isMesh)m.userData.interact=meta;});
    interactables.push(root);
    // A cottage doorway or the evergreen canopy serves as the nearest refuge.
    const [denX,denZ] = [[-4.6,-6.67],[4.6,-6.67],[-11.6,-11.6],[-3.93,23.34],[12.3,27.51],[-14.4,-6.6]][index];
    const den = new T.Vector3(denX,.055,denZ);
    const trail = new T.Vector3();
    let paused=0, last=0, refuge=0;
    return (t, env) => {
      const dt = Math.min(.15,Math.max(0,t-last));
      const shelter = env?.storm>.2 && !pet.waiting;
      if(pet.waiting || shelter || refuge) paused+=t-last;
      last=t;
      t-=paused;
      const u = t * (0.49 + 0.025 * index) + index * 1.74;
      // Integral of a smooth stop/start velocity. Pauses do not slide the paws.
      const q = u - Math.sin(u),
        moving = 0.5 - 0.5 * Math.cos(u);
      const speed = moving * moving * (3 - 2 * moving);
      const cycle = q * (bunny ? 12 : 9);
      const hop = bunny ? Math.max(0, Math.sin(cycle)) ** 2 * speed : 0;
      const blinkTime = (t + index * .97) % 4.1;
      face.morphTargetInfluences[0] = pet.waiting
        ? T.MathUtils.smoothstep(pet.age, .7, 1.06) * (1 - T.MathUtils.smoothstep(pet.age, 2.8, 3.2))
        : Math.max(0, 1 - Math.abs(blinkTime - .15) / .12);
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
      if(shelter || refuge>0) {
        if (!refuge) trail.copy(root.position).setY(.055);
        const length=Math.max(.2,trail.distanceTo(den));
        refuge=T.MathUtils.clamp(refuge+(shelter?1:-1)*dt*3.4/length,0,1);
        root.visible=refuge<1;
        root.position.lerpVectors(trail,den,refuge);
        root.rotation.y=Math.atan2(denX-trail.x,denZ-trail.z)+(shelter?0:Math.PI);
        const step=length*refuge*6;
        head.rotation.set(-.23,0,0);
        back.position.y=hip+.047*Math.abs(Math.sin(step));
        if(bunny) root.position.y+=.202*Math.max(0,Math.sin(step));
        for(const [leg,s,end] of legs)leg.rotation.x=Math.sin(step)*end*(bunny?.71:.51*s);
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
