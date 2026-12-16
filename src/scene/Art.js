import { snowy } from './Winter.js';
import * as T from 'three';

const shapes = {
  box: new T.BoxGeometry(),
  stone: new T.DodecahedronGeometry(0.55),
  gem: new T.OctahedronGeometry(0.5),
  cone: new T.ConeGeometry(0.55, 1, 7),
  drum: new T.CylinderGeometry(0.5, 0.52, 1, 10),
  roof: new T.ConeGeometry(0.71, 1, 4).rotateY(Math.PI / 4),
};
const gold = 0xffbf58,
  oak = 0x673c32,
  ink = 0x273049,
  ivory = 0xffedc1,
  jade = 0x137870;
const sides = [-1, 1],
  tau = Math.PI * 2;

// Bake small pieces into one vertex-coloured mesh per moving or clickable parent.
export function detail(parent, draw) {
  const bind = parent.userData.bindPart;
  if (bind) {
    const batches = new Map();
    draw((shape, color, x, y, z, ...rest) => {
      const joint = bind(x, y, z, shape);
      const origin = joint.userData.origin || new T.Vector3();
      if (!batches.has(joint)) batches.set(joint, []);
      batches.get(joint).push([shape, color, x - origin.x, y - origin.y, z - origin.z, ...rest]);
    });
    for (const [joint, parts] of batches) bake(joint, (add) => parts.forEach((args) => add(...args)));
    return;
  }
  return bake(parent, draw);
}

function bake(parent, draw) {
  const vertices = [],
    colors = [],
    pivot = new T.Object3D(),
    point = new T.Vector3(),
    tint = new T.Color();
  function add(shape, c, x, y, z, w, h, d, roll = 0, yaw = 0, pitch = 0) {
    pivot.position.set(x, y, z);
    pivot.scale.set(w, h, d);
    pivot.rotation.set(pitch, yaw, roll);
    pivot.updateMatrix();
    tint.set(c);
    const geo = shapes[shape],
      pos = geo.attributes.position;
    for (let i = 0; i < (geo.index?.count ?? pos.count); i++) {
      point.fromBufferAttribute(pos, geo.index ? geo.index.getX(i) : i).applyMatrix4(pivot.matrix);
      vertices.push(point.x, point.y, point.z);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  draw(add);
  if (!vertices.length) return;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function treeWind(grove) {
  const wind = { value: 0 };
  // Bend the batched pine tops and their snow caps without moving the roots.
  grove.material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase = windTime * 1.4 + position.x * .26 + position.z * .18;
      transformed.xz += vec2(sin(phase) + .34 * sin(phase * 2.2), .52 * cos(phase))
                        * max(0.,position.y - .4) * .031;
    `,
      );
  };
  return (t) => {
    wind.value = t;
  };
}

export function landscape(scene) {
  const pines = [];
  let seed = 319;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  detail(scene, (add) => {
    add = snowy(add);
    function pine(x, z, h) {
      pines.push([x, z, h]);
    }
    for (let i = 0; i < 155; i++) {
      const a = i * 2.4,
        r = 35 + rand() * 2,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      const h = z < -24 ? 3 + rand() * 7 : rand() * 2;
      add('stone', i % 2 ? 0x687485 : 0x51596c, x, -0.85, z, 2 + rand() * 3, h + 1, 3 + rand() * 2, a);
      if (z < -24 || (Math.abs(x) > 30 && z < 12)) pine(x * 0.89, z * 0.89, 3 + rand() * 5);
      add('stone', 0xb8f5e9, 39 * Math.cos(a), -1.38, 39 * Math.sin(a), 0.25, 0.065, 1 + rand() * 2, 0, -a);
    }
    for (let i = 0; i < 490; i++) {
      const a = rand() * tau,
        r = Math.sqrt(rand()) * 32,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      if (
        Math.hypot(x + 22, z - 19) < 7.5 ||
        Math.hypot(x - 18, z - 16) < 7 ||
        (Math.abs(x) < 11 && z > -19 && z < 17) ||
        (x < -5 && z > 16 && z < 26) ||
        (Math.abs(x) > 10 && z < -5 && r < 27) ||
        (Math.abs(x) > 18 && Math.abs(z) < 6)
      )
        continue;
      const edge = r > 28 || (z < -8 && Math.abs(x) > 7);
      const y = z < -8 && Math.abs(x) > 9 ? 0.25 : 0.05;
      if (edge && i % 3 === 0) pine(x, z, 2 + rand() * 3);
      else if (edge || i % 6 === 0) {
        for (let j = 0; j < 3; j++)
          add('stone', [0x24624c, 0x448e4c, 0x86b847][j], x + j * 0.47, y + 0.29, z, 1, 1 - j * 0.18, 1);
      } else {
        for (let j = -1; j <= 1; j++)
          add('cone', 0x568936, x + j * 0.1, y + 0.14, z, 0.12, 0.38, 0.13, -j * 0.47);
        add('stone', [ivory, gold, 0xff7965][i % 3], x, y + 0.38, z, 0.17, 0.16, 0.17);
      }
    }
    // Snow line above the quarry
    for (let i = 0; i < 9; i++) {
      const x = 9 + i * 2.28,
        z = -24 + Math.sin(i) * 1.32,
        h = 5 + 4 * Math.sin(i * 1.76) ** 2;
      add('cone', i % 2 ? 0x526078 : 0x697993, x, h * 0.47, z, 6, h, 6, 0, i);
      add('cone', 0xd9e8ee, x, h * 0.85, z, 1.53, h * 0.25, 1.53, 0, i);
    }
    // Raised tidal pool with a cobble bank.
    add('drum', 0x4bd1bc, -23, 0.09, 20, 11, 0.16, 10);
    add('drum', 0x178da6, -23, 0.16, 20, 9.7, 0.06, 8.7);
    for (let i = 0; i < 42; i++) {
      const a = (i * tau) / 42;
      add(
        'stone',
        i % 2 ? 0x84918b : 0xbfb196,
        -23 + 5.45 * Math.cos(a),
        0.12,
        20 + 5 * Math.sin(a),
        1.22,
        0.4 + rand() * 0.56,
        1,
      );
      add('box', 0x87eadb, -23 + rand() * 6 - 3, 0.2, 20 + rand() * 5 - 2.5, 0.2 + rand() * 0.6, 0.012, 0.05);
    }
    // Central wayfinder and garden.
    for (let i = 0; i < 3; i++)
      add('drum', [0x69768a, ivory, jade][i], 0, 0.16 + i * 0.18, 0, 4 - i * 0.49, 0.2, 4 - i * 0.49);

    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      add('cone', gold, 1.22 * Math.cos(a), 0.95, 1.22 * Math.sin(a), 0.32, 0.85, 0.32);
    }
  });
  const grove = detail(scene, (add) => {
    add = snowy(add);
    for (const [x, z, h] of pines) {
      add('drum', oak, x, h * 0.23, z, h * 0.12, h * 0.46, h * 0.12);
      [0x145454, 0x207360, 0x369568].forEach((c, i) => {
        const w = h * (0.58 - i * 0.1);
        add('cone', c, x, h * (0.48 + i * 0.19), z, w, h * 0.52, w);
      });
    }
  });
  const sway = treeWind(grove);
  const beacon = detail(scene, (add) => {
    add('gem', 0x57ece6, 0, 0, 0, 1.5, 2.7, 1.5);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      add('gem', gold, Math.cos(a) * 0.94, Math.sin(a * 2) * 0.24, Math.sin(a) * 0.94, 0.18, 0.42, 0.18);
    }
  });
  beacon.material.emissive.setHex(0x0b4849);
  return (t) => {
    sway(t);
    beacon.rotation.y = t * 0.52;
    beacon.position.y = 2.16 + 0.14 * Math.sin(t * 1.65);
  };
}

export function foliage(g, st, i) {
  detail(g, (add) => {
    const k = st.scale;
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5 + i,
        x = Math.cos(a) * k,
        z = Math.sin(a) * k;
      add('stone', st.trunk, x * 0.4, 0.19, z * 0.4, k * 1.33, 0.59, 0.33, 0, -a);
      add('drum', st.trunk, x * 0.51, 1.72 * k, z * 0.51, 0.25, 1.62 * k, 0.25, -0.83, -a);
      const c = new T.Color(st.canopy).offsetHSL(0, 0, j * 0.026 - 0.052);
      add('stone', c, x, (2.35 + j * 0.15) * k, z, 1.69 * k, 1.53 * k, 1.64 * k);
      add('stone', c.clone().offsetHSL(0, 0, 0.08), x * 0.52, 3.45 * k, z * 0.52, k, 1.35 * k, k);
    }
  });
}

export function dress(g, kind) {
  detail(g, (add) => {
    add = snowy(add);
    const box = (...args) => add('box', ...args);
    const disk = (c, x, y, z, w, h) => add('drum', c, x, y, z, w, h, w);
    function cottage(x, z, k, roof) {
      box(oak, x, 0.13 * k, z, 1.68 * k, 0.26 * k, 1.51 * k);
      box(oak, x, 1.11 * k, z, 1.8 * k, 0.13 * k, 1.63 * k);
      for (const side of sides) {
        box(oak, x + side * 0.79 * k, 0.6 * k, z - 0.69 * k, 0.12 * k, 1.17 * k, 0.13 * k);
        box(oak, x + side * 0.81 * k, 0.65 * k, z, 0.08 * k, 0.55 * k, 0.64 * k);
        for (const t of sides)
          box(gold, x + side * 0.85 * k, 0.65 * k, z + t * 0.13 * k, 0.045 * k, 0.38 * k, 0.2 * k);
        box(oak, x + side * 0.44 * k, 0.66 * k, z - 0.73 * k, 0.47 * k, 0.5 * k, 0.07 * k);
        box(gold, x + side * 0.44 * k, 0.66 * k, z - 0.78 * k, 0.33 * k, 0.36 * k, 0.04 * k);
      }
      box(ivory, x, k * 0.6, z, k * 1.6, k * 1.2, k * 1.45);
      add('roof', roof, x, k * 1.68, z, 2.1 * k, 1.12 * k, 1.99 * k);
      box(oak, x, k * 0.44, z + k * 0.74, 0.42 * k, 0.89 * k, 0.06 * k);
      box(ink, x + 0.54 * k, 1.86 * k, z - 0.18 * k, 0.29 * k, 0.95 * k, 0.32 * k);
      for (const s of sides) {
        box(oak, x + s * 0.74 * k, 0.59 * k, z + 0.72 * k, 0.11 * k, k * 1.2, 0.12 * k);
        box(gold, x + s * 0.46 * k, 0.68 * k, z + 0.74 * k, 0.28 * k, 0.33 * k, 0.08 * k);
        box(oak, x + s * 0.46 * k, 0.48 * k, z + 0.75 * k, 0.36 * k, 0.07 * k, 0.13 * k);
      }
    }
    switch (kind) {
      case 'township':
        cottage(0, -4.8, 1.7, jade);
        break;
      case 'house':
        cottage(0, 0, 1, 0xb44434);
        break;
      case 'shop':
        for (const s of sides) box(oak, s * 1.03, 1.09, 0, 0.12, 2.19, 0.13);
        for (let i = -3; i <= 3; i++) {
          const c = i % 2 ? ivory : 0xe33844;
          box(c, i * 0.36, 2.31, 0.12, 0.361, 0.11, 1.85, 0, 0, 0.14);
          add('stone', c, i * 0.36, 2.08, 1, 0.39, 0.35, 0.17);
        }
        break;
      case 'bank':
        cottage(0, -2.15, 1.75, 0x35537c);
        for (const s of sides) box(gold, s * 0.6, 0.49, 0, 0.12, 0.98, 1.17);
        box(ink, 0, 0.55, 0.61, 0.11, 0.17, 0.05);
        break;
      case 'thieving':
        add('roof', 0x653498, 0, 2.2, 0, 2.3, 1, 1.9);
        box(oak, 0, 0.65, 0.67, 0.72, 1.3, 0.09);
        break;
      case 'plot':
        for (const side of sides) {
          box(0x9e6237, side * 1.1, 0.18, 0, 0.1, 0.24, 2.18);
          box(0xb17547, 0, 0.18, side, 2.2, 0.24, 0.11);
        }
        for (let j = -2; j <= 2; j++) box(0x75442b, j * 0.421, 0.22, 0, 0.32, 0.08, 1.83);
        break;
      case 'farming':
        for (const s of sides) {
          for (let j = -4; j <= 4; j++) box(oak, s * 2.81, 0.43, j, 0.14, 0.87, 0.15);
          box(0xb88247, s * 2.81, 0.59, 0, 0.16, 0.13, 8.1);
        }
        cottage(0, 6, 1.43, 0xb84331);
        break;
      case 'crop':
        for (const x of [-0.62, 0, 0.62])
          for (const z of [-0.56, 0.56]) {
            disk(0x56993c, x, 0.36, z, 0.075, 0.72);
            add('stone', gold, x, 0.73, z, 0.24, 0.49, 0.27);
            for (const s of sides) add('stone', 0x85bb36, x + s * 0.13, 0.35, z, 0.18, 0.52, 0.23, -s * 0.75);
          }
        break;
      case 'boat':
        for (const s of sides) {
          box(oak, s * 0.72, 0.32, 0, 0.12, 0.25, 3.1);
          box(0xe8af62, 0, 0.34, s * 0.76, 1.4, 0.1, 0.34);
        }
        disk(oak, 0, 1.42, -0.65, 0.1, 2.41);
        add('roof', ivory, 0.62, 1.63, -0.65, 1.34, 1.59, 0.14, 0.56);
        box(0xd74734, 0.29, 2.61, -0.65, 0.61, 0.27, 0.06);
        break;
      case 'pier':
        for (const s of sides)
          for (let i = 0; i < 4; i++) {
            disk(oak, s * 1.28, 0.24, i * 2.16 - 2.45, 0.22, 1.09);
            disk(ivory, s * 1.28, 0.66, i * 2.16 - 2.45, 0.24, 0.095);
          }
        break;
      case 'cooking':
      case 'firemaking':
        for (const s of sides) box(oak, 0, 0.23, s * 0.27, 1.65, 0.27, 0.26, 0, s * 0.59);
        if (kind === 'cooking') {
          for (const s of sides) box(oak, s * 0.86, 1, 0, 0.11, 2.12, 0.11, s * 0.16);
          box(ink, 0, 1.94, 0, 1.86, 0.09, 0.11);
          disk(ink, 0, 1.65, 0, 0.05, 0.59);
        }
        break;
      case 'smithing':
        box(ink, 0, 2.15, -0.29, 1, 1.51, 0.98);
        box(0x957369, 0, 2.88, -0.29, 1.26, 0.27, 1.21);
        for (let i = 0; i < 7; i++) {
          const a = (Math.PI * i) / 6;
          box(0xb29680, 0.68 * Math.cos(a), 0.66 + 0.66 * Math.sin(a), 0.9, 0.29, 0.31, 0.28, a);
        }
        box(ink, -1.5, 0.71, 1.2, 1.34, 0.16, 0.62);
        break;
      case 'crafting':
        box(0xe49b53, 0, 0.9, 0, 2, 0.11, 1.2);
        for (const s of sides) {
          box(oak, 0.76 * s, 0.45, 0.49, 0.16, 0.9, 0.15);
          add('gem', s < 0 ? gold : jade, s * 0.63, 1.14, 0, 0.36, 0.39, 0.36);
        }
        break;
      case 'fletching':
        for (const s of sides) box(oak, s * 0.41, 0.6, -0.18, 0.13, 1.41, 0.13, s * 0.41);
        add('drum', gold, 0, 1.45, 0, 0.29, 0.26, 0.29, 0, 0, Math.PI / 2);
        break;
      case 'agility':
        for (let j = -1; j <= 1; j++)
          for (const s of sides) {
            disk(ivory, s * 0.9, 0.94, j * 2.4, 0.33, 0.13);
            box(0xe44438, s * 0.49, 0.75, j * 2.4, 0.27, 0.27, 0.27);
          }
        break;
      case 'herblore':
        disk(gold, 0, 1, 0, 1.98, 0.09);
        for (let i = 0; i < 7; i++)
          add('stone', 0x64fda9, 0.51 * Math.cos(i), 1.21 + i * 0.13, 0.4 * Math.sin(i), 0.21, 0.21, 0.21);
        break;
      case 'combat':
      case 'astrology':
      case 'prayer':
      case 'runecrafting':
      case 'summoning': {
        const arena = kind === 'combat',
          obs = kind === 'astrology';
        const r = arena ? 6 : obs ? 1.62 : 1.94,
          n = arena ? 12 : 8;
        if (arena) {
          for (let j = 0; j < 48; j++) {
            const a = (j * tau) / 48;
            for (const radius of [3.92, 5.42]) {
              box(
                j % 2 ? 0xab6841 : ivory,
                Math.cos(a) * radius,
                0.153,
                Math.sin(a) * radius,
                0.17,
                0.024,
                radius * 0.117,
                0,
                -a,
              );
            }
          }
          for (const side of sides) disk(ink, 4.5 + side * 1.3, 0.6, -3.5, 0.46, 1.25);
        }
        const color =
          { prayer: gold, summoning: 0xff537b, runecrafting: 0x9983ff, combat: 0xc32848 }[kind] || jade;
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n,
            x = r * Math.cos(a),
            z = r * Math.sin(a);
          if (arena && Math.cos(a) < -0.75) continue;
          const h = arena ? (z < -0.1 ? 3.6 : 1.3) : obs ? 2.36 : 1 + 0.56 * Math.cos(a * 2);
          const w = arena ? 1 : obs ? 0.24 : 0.41;
          disk(obs ? ivory : ink, x, h / 2, z, w * 0.83, h);
          for (const y of [0.16, h]) disk(gold, x, y, z, w * 1.09, 0.13);
          if (!arena && !obs) add('gem', color, x, h + 0.34, z, 0.37, 0.59, 0.37);
          if (arena && h > 2) box(color, x, 2.23, z + 0.52, 0.79, 1.95, 0.08);
        }
        if (obs) {
          for (let i = 0; i < 10; i++) {
            const a = (i * tau) / 10;
            box(ink, 1.65 * Math.sin(a), 1.32, 1.65 * Math.cos(a), 0.45, 1.06, 0.14, 0, a);
            box(gold, 1.73 * Math.sin(a), 1.32, 1.73 * Math.cos(a), 0.24, 0.81, 0.07, 0, a);
          }
          disk(gold, 0, 2.41, 0, 3.64, 0.18);
          add('cone', gold, 0, 4.17, 0, 0.58, 1, 0.58);
        }
      }
    }
  });
}

export function adventurer(hero) {
  detail(hero.torsoGroup, (add) => {
    add('box', oak, 0, 0.17, 0, 0.79, 0.14, 0.51);
    add('box', gold, 0, 0.17, 0.27, 0.19, 0.15, 0.04);
    add('drum', 0xbe3436, 0, 0.775, 0, 0.82, 0.16, 0.68);
    add('gem', gold, 0, 0.74, 0.35, 0.19, 0.25, 0.09);
    add('box', 0xbe3436, -0.21, 0.47, 0.26, 0.14, 0.59, 0.07, -0.22);
  });
  for (const leg of [hero.leftKnee, hero.rightKnee])
    detail(leg, (add) => {
      add('box', oak, 0, -0.21, 0.04, 0.32, 0.32, 0.39);
      add('box', 0xa96b3f, 0, -0.075, 0, 0.34, 0.08, 0.33);
    });
  for (const arm of [hero.leftArmPivot, hero.rightArmPivot])
    detail(arm, (add) => {
      add('stone', ink, 0, 0, 0, 0.43, 0.42, 0.46);
      add('drum', gold, 0, -0.09, 0, 0.39, 0.07, 0.42);
    });
  for (const elbow of [hero.leftElbow, hero.rightElbow])
    detail(elbow, (add) => {
      add('drum', oak, 0, -0.12, 0, 0.33, 0.23, 0.34);
      add('drum', gold, 0, -0.2, 0, 0.35, 0.05, 0.36);
    });
  for (const wrist of [hero.leftWrist, hero.rightWrist])
    detail(wrist, (add) => {
      add('stone', 0xf1ad78, 0, 0, 0, 0.29, 0.28, 0.3);
    });
  detail(hero.headGroup, (add) => {
    for (const s of sides) {
      add('stone', 0xe2a270, s * 0.25, 0.21, 0, 0.13, 0.19, 0.14);
      add('box', oak, s * 0.11, 0.353, 0.259, 0.12, 0.026, 0.032, s * 0.12);
    }
    add('box', oak, 0, 0.119, 0.256, 0.09, 0.019, 0.021);
  });
}

export function creature(g, type, c, name) {
  detail(g, (add) => {
    const dragon = type === 'dragon';
    for (const s of sides) {
      function eye(x, y, z, size = 0.09, color = ink) {
        add('stone', color, s * x, y, z, size, size * 1.25, size);
      }
      if (type === 'bird') {
        eye(0.15, 0.96, 0.468);
        add('stone', 0xe6dabe, s * 0.32, 0.58, -0.06, 0.29, 0.4, 0.67);
        add('drum', gold, s * 0.15, 0.15, 0, 0.085, 0.32, 0.085);
        add('stone', gold, s * 0.15, 0.06, 0.07, 0.17, 0.11, 0.28);
        add('cone', ivory, s * 0.1, 0.78, -0.41, 0.23, 0.62, 0.28, 0, 0, -0.75);
      } else if (type === 'spider') {
        add('gem', c, s * 0.29, 1.21, -0.58, 0.31, 0.19, 0.59);
        add('cone', ivory, s * 0.16, 0.49, 0.59, 0.14, 0.35, 0.14, Math.PI);
        if (s > 0) add('stone', ink, 0, 0.77, -0.59, 1.23, 1.13, 1.24);
        for (let i = 0; i < 4; i++) {
          const z = i * 0.38 - 0.62;
          add('drum', ink, s * 0.84, 0.72, z, 0.14, 0.93, 0.14, s * 0.39);
          add('cone', ink, s * 1.23, 0.52, z, 0.21, 1.23, 0.22, Math.PI + s * 0.38);
        }
      } else if (type === 'beast' || dragon) {
        const y = dragon ? 2.32 : 1.05,
          z = dragon ? 1.2 : 0.75;
        eye(dragon ? 0.32 : 0.26, y + 0.06, z + (dragon ? 0.38 : 0.24), 0.13, gold);
        add('cone', ink, s * 0.22, y + 0.36, z, 0.21, 0.49, 0.24, -s * 0.29, 0, -0.4);
        if (s > 0) add('stone', ink, 0, y - 0.09, z + (dragon ? 0.48 : 0.32), 0.46, 0.32, 0.42);
        if (name.includes('cow')) {
          add('stone', ink, s * 0.45, 0.94, -0.15, 0.24, 0.51, 0.57);
          add('stone', 0xffac98, s * 0.09, 0.96, 1.12, 0.38, 0.29, 0.26);
          add('cone', ivory, s * 0.31, 1.33, 0.76, 0.15, 0.42, 0.17, -s * 0.79);
        }
        if (dragon) {
          for (let j = 0; j < 4; j++)
            add('gem', j % 2 ? ivory : gold, s * 0.55, 1.21, 0.66 - j * 0.38, 0.21, 0.41, 0.37);
          add('stone', c, s * 0.32, 2.49, 1.46, 0.19, 0.18, 0.41, s * 0.31);
          add('cone', c, s * 0.41, 2.34, 0.96, 0.31, 0.73, 0.32, -s * 0.7, 0, -0.74);
          for (const t of sides) add('stone', c, s * 0.43, 0.55, t * 0.6, 0.52, 1.28, 0.59);
          add('stone', c, s * 0.44, 1.31, 0.32, 0.55, 0.78, 0.75);
          add('cone', ivory, s * 0.22, 2.19, 1.74, 0.09, 0.24, 0.09, Math.PI);
          add('cone', ink, s * 0.26, 2.71, 1.13, 0.18, 0.68, 0.21, -s * 0.24, 0, -0.75);
        }
      } else if (type === 'golem') {
        add('stone', ink, s * 0.46, 0.49, 0, 0.77, 1.15, 0.9);
        add('stone', 0x637587, s * 1.03, 1.78, 0, 0.95, 0.85, 0.97);
        add('gem', c, s * 1.1, 2.26, 0, 0.36, 1, 0.4, -s * 0.45);
        eye(0.21, 1.97, 0.59, 0.17, gold);
      } else {
        eye(0.11, 1.86, 0.256, 0.085, type === 'undead' ? ink : gold);
        add('stone', ink, s * 0.49, 1.44, 0, 0.44, 0.41, 0.52);
        add('box', oak, s * 0.18, 0.16, 0.04, 0.3, 0.32, 0.37);
        add('drum', gold, s * 0.48, 0.91, 0, 0.34, 0.09, 0.34);
        if (type === 'goblin') add('cone', 0x519d43, s * 0.34, 1.89, 0, 0.25, 0.41, 0.19, -s * 1.2);
      }
    }
    if (dragon) {
      for (let i = 0; i < 7; i++)
        add('cone', gold, 0, 1.76 - i * 0.083, 0.61 - i * 0.36, 0.24, 0.46 - i * 0.03, 0.26, 0, 0, -0.54);
    }
    if (dragon || type === 'beast') {
      for (let i = 0; i < 5; i++) {
        const w = (dragon ? 0.65 : 0.34) * (1 - i * 0.16);
        add(
          'stone',
          c,
          0,
          (dragon ? 1.14 : 0.81) + i * 0.065,
          -(dragon ? 0.85 : 0.61) - (dragon ? 0.44 : 0.21) * (i - 0.077 * i * i),
          w,
          w,
          w * 1.8,
        );
      }
    } else if (!['bird', 'spider', 'golem'].includes(type)) {
      add('box', oak, 0, 0.85, 0, 0.78, 0.16, 0.47);
      add('box', gold, 0, 0.85, 0.25, 0.19, 0.18, 0.05);
      add(
        'drum',
        type === 'wizard' ? 0x562b96 : ink,
        0,
        2.07,
        0,
        type === 'wizard' ? 0.98 : 0.73,
        0.11,
        0.72,
      );
      const trim = new T.Color(c).lerp(new T.Color(ivory), 0.38);
      const dark = new T.Color(c).multiplyScalar(0.34);
      if (/king|queen|lord|monarch|leader/.test(name)) {
        add('drum', gold, 0, 2.18, 0, 0.76, 0.16, 0.74);
        for (let i = 0; i < 6; i++)
          add(
            'cone',
            gold,
            0.3 * Math.sin((i * tau) / 6),
            2.34,
            0.3 * Math.cos((i * tau) / 6),
            0.17,
            0.32,
            0.17,
          );
      } else if (/pirate|mate|bandit|thief/.test(name)) {
        add('stone', 0x993145, 0, 2.16, 0, 0.74, 0.32, 0.71);
        add('box', ink, -0.11, 1.87, 0.29, 0.19, 0.16, 0.05);
        add('box', ink, 0, 1.94, 0.29, 0.56, 0.045, 0.04, 0.49);
      } else if (/farmer|bard/.test(name)) {
        add('drum', 0xeeba65, 0, 2.11, 0, 1.17, 0.09, 1.17);
        add('stone', 0xeeba65, 0, 2.2, 0, 0.72, 0.41, 0.72);
      } else if (type === 'knight') {
        add('stone', c, 0, 2.06, -0.03, 0.74, 0.54, 0.77);
        add('stone', 0xc32c39, 0, 2.35, -0.1, 0.16, 0.42, 0.72);
      } else if (type === 'undead') {
        add('stone', dark, 0, 1.98, -0.14, 0.83, 0.86, 0.65);
        for (let i = 0; i < 3; i++) add('box', ivory, 0, 1.1 + i * 0.12, 0.23, 0.47 + i * 0.06, 0.06, 0.06);
      } else if (type === 'humanoid') {
        add('stone', dark, 0, 2.08, -0.06, 0.72, 0.49, 0.66);
        add('drum', trim, 0, 1.53, 0, 0.85, 0.18, 0.66);
      }
      for (const s of sides) {
        add('box', gold, s * 0.17, 1.31, 0.237, 0.39, 0.055, 0.08, s * 0.59);
        add('stone', trim, s * 0.49, 1.51, 0, 0.39, 0.24, 0.48);
        if (type === 'demon') add('cone', dark, s * 0.61, 1.35, -0.27, 0.66, 1.3, 0.32, -s * 0.54);
      }
      add('gem', trim, 0, 1.21, 0.29, 0.22, 0.31, 0.12);
      if (type === 'wizard') add('gem', 0x50eee4, 0.5, 2.04, 0.35, 0.34, 0.46, 0.34);
      if (type === 'knight') add('box', ink, 0, 1.88, 0.25, 0.54, 0.17, 0.06);
    }
  });
}
