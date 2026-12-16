import * as T from 'three';
import { detail } from './Art.js';
import { siteWorker } from './Villagers.js';
import { workRoute } from './WorkRoutes.js';

const { sin, cos, PI } = Math,
  tau = 2 * PI;
export const at = (x, z, y = 0.08) => new T.Vector3(x, y, z);
export const colors = [0xffbdc6, 0xffb43b, 0xde5430, 0x78efdd];
const snow = 0xf1f5ff,
  ice = 0xa5dce2,
  gold = 0xffc455,
  pine = 0x134c45,
  oak = 0x713d2c,
  cherry = 0xb42640;
const group = (root, x = 0, z = 0, y = 0) => {
  const o = new T.Group();
  o.position.set(x, y, z);
  root.add(o);
  return o;
};
function mark(world, part, key, label, sub = 'Visit Frostfair') {
  part.traverse((o) => {
    if (o.isMesh) o.userData.interact = { fair: key, label, sub };
  });
  world.interactables.push(part);
}
export const sledHeight = (x) => 0.105 + 3.22 * T.MathUtils.smoothstep(x, 42.2, 55.8);
function land(world, root) {
  const base = detail(root, (add) => {
    for (let i = 0; i < 3; i++)
      add(
        'drum',
        [0x514359, 0x9ebace, snow][i],
        49.6,
        -1.62 + i * 0.68,
        1,
        23.2 + i * 0.3,
        i === 2 ? 0.6 : 1.34,
        23 + i * 0.3,
        0,
        0.27,
      );
    for (let i = 0; i < 57; i++) {
      const a = (i * tau) / 57,
        x = 49.6 + 11.16 * sin(a),
        z = 1 + 11.05 * cos(a);
      if (x < 40 && Math.abs(z - 1) < 2) continue;
      add('stone', i % 3 ? 0x728095 : 0x4b5160, x, -0.82, z, 2, 1.7, 1.82, 0.1, a);
      add('stone', i % 4 ? snow : ice, x, -0.27, z, 1.88, 1.04, 1.67, 0, a);
      if ((i % 4 === 0 || i % 7 === 0) && !(z < -2 && z > -7 && x < 43)) {
        const k = 0.81 + 0.34 * sin(i * 113);
        add('drum', oak, x, 0.57, z, 0.32, 1.58, 0.32);
        for (let j = 0; j < 3; j++)
          for (let b = 0; b < 2; b++) {
            const r = (2.65 - 0.56 * j - 0.42 * b) * k;
            add(
              'cone',
              b ? snow : j ? 0x1b685a : pine,
              x,
              (1.5 + j * 0.82 + b * 0.28) * k,
              z,
              r,
              (2.53 - b * 0.25) * k,
              r,
              0,
              i,
            );
          }
      }
    }
    for (let i = 0; i < 56; i++) {
      const a = (i * tau) / 56;
      add(
        'box',
        i % 3 ? 0xdfedf3 : 0xb5d3e1,
        54 + 2.12 * cos(a),
        0.034,
        2.38 + 2.12 * sin(a),
        0.21,
        0.062,
        0.49,
        0,
        -a,
      );
      if (i % 4 < 2) add('stone', snow, 54 + 2.43 * cos(a), 0.06, 2.38 + 2.43 * sin(a), 0.461, 0.156, 0.325);
    }
    for (let i = 0; i < 20; i++) {
      const x = 31.34 + i * 0.405;
      add('box', i % 2 ? 0xb46b41 : 0x965237, x, -0.01, 1, 0.389, 0.19, 3.32);
      for (const s of [-1, 1]) {
        add('drum', 0x563a36, x, 0.089, 1 + s * 1.27, 0.077, 0.04, 0.077);
        if (i % 4 && i !== 19) continue;
        if (i === 0 || i === 19) {
          add('box', oak, x, 1.62, 1 + s * 1.54, 0.148, 1.44, 0.148);
          add('box', pine, x, 2.14, 1 + s * 1.54, 0.38, 0.154, 0.38);
          add('box', 0xffc861, x, 2.47, 1 + s * 1.54, 0.311, 0.54, 0.311);
          add('roof', pine, x, 2.89, 1 + s * 1.54, 0.621, 0.33, 0.621);
          add('roof', snow, x, 3.025, 1 + s * 1.54, 0.464, 0.21, 0.464);
          add('gem', gold, x, 3.17, 1 + s * 1.54, 0.143, 0.271, 0.143);
        }
        add('box', oak, x, -0.53, 1 + s * 1.54, 0.24, 3, 0.24);
        add('box', gold, x, 0.85, 1 + s * 1.54, 0.29, 0.11, 0.29);
        add('stone', snow, x, 1, 1 + s * 1.54, 0.42, 0.25, 0.42);
      }
    }
    for (const s of [-1, 1]) add('box', oak, 35, 0.63, 1 + s * 1.54, 0.13, 0.12, 8, 0, PI / 2);
    for (let i = 0; i < 36; i++) {
      const a = i / 35;
      for (const s of [-1, 1]) {
        const y = 0.76 - 0.186 * Math.abs(sin(PI * 4.83 * a));
        add('stone', i % 2 ? pine : 0x277359, 31.34 + a * 7.68, y, 1 + s * 1.54, 0.36, 0.19, 0.176);
        if (i % 2)
          add('gem', i % 3 ? cherry : gold, 31.34 + a * 7.68, y - 0.086, 1 + s * 1.545, 0.159, 0.237, 0.175);
      }
    }
    // Snow bank below the downhill run and steps beside the track.
    for (let i = 0; i < 32; i++) {
      const x = 40.44 + i * 0.49,
        y = sledHeight(x),
        slope = Math.atan((sledHeight(x + 0.245) - sledHeight(x - 0.245)) / 0.49);
      add('box', 0xb8d9e8, x, y / 2 - 0.18, -4.92, 0.51, y + 0.05, 3.09);
      add('box', snow, x, y - 0.07, -4.92, 0.548, 0.14, 3.16, slope);
      for (const s of [-1, 1]) {
        add('box', 0xc3e4f5, x, y, -4.92 + s * 0.343, 0.54, 0.013, 0.068, slope);
        if (i % 4 === 1 && i < 29) {
          add('drum', cherry, x, y + 0.43, -4.92 + s * 1.32, 0.076, 0.86, 0.076);
          add('box', i % 8 === 1 ? gold : cherry, x - 0.2, y + 0.73, -4.92 + s * 1.32, 0.4, 0.245, 0.06);
        }
      }
    }
    for (let i = 0; i < 14; i++) {
      const y = (i + 1) * 0.237;
      add('box', i % 2 ? oak : 0x925637, 55.5, y / 2, -0.17 - i * 0.25, 1.65, y, 0.27);
      add('box', 0xe3bd8b, 55.5, y, -0.17 - i * 0.25, 1.74, 0.048, 0.27);
    }
    // A spruce garland and snow-capped fence on the hill, with low winter juniper.
    for (let j = 0; j < 12; j++) {
      const x = 43.55 + j * 0.92,
        y = sledHeight(x);
      if (j % 2 === 0) {
        add('box', oak, x, y * 0.4 + 0.122, -3.267, 0.147, y * 0.8 + 0.244, 0.143);
        add('stone', snow, x, y * 0.8 + 0.26, -3.267, 0.216, 0.153, 0.24);
      }
      for (let k = 0; k < 5; k++) {
        const u = x + k * 0.184,
          b = sledHeight(u);
        const h = b * 0.78 + 0.196 - 0.17 * sin(((j * 5 + k) * PI) / 10);
        add('stone', k % 2 ? pine : 0x207456, u, h, -3.15, 0.35, 0.267, 0.267);
        if (k % 2 === 0) add('stone', k ? gold : cherry, u, h - 0.043, -3.024, 0.132, 0.144, 0.124);
        add('stone', snow, u, h + 0.136, -3.147, 0.29, 0.11, 0.236);
      }
      if (j % 2) {
        add('stone', 0xb1c9de, x, 0.16, -3, 0.911, 0.51, 0.727);
        for (let k = 0; k < 5; k++) {
          add('gem', pine, x - 0.33 + 0.142 * k, 0.43, -2.9, 0.2, 0.6, 0.29, -0.6 + k * 0.27);
          add('stone', cherry, x - 0.33 + 0.142 * k, 0.59, -2.81, 0.126, 0.142, 0.124);
        }
      }
    }
    for (let i = 0; i < 20; i++) {
      const x = 40 + i * 0.64;
      for (let side = 0; side < 2; side++)
        add(
          'box',
          i % 2 ? 0xb9ccdf : 0xb6c9cb,
          x + 0.17 * side,
          0.024,
          4.66 + 0.66 * side + 0.1 * sin(i),
          0.606,
          0.084,
          0.622,
          0,
          0.054 * cos(i),
        );
    }
  });
  base.receiveShadow = true;
  const sign = detail(root, (add) => {
    for (const x of [42, 55.5])
      for (const s of [-1, 1]) {
        add('box', cherry, x, sledHeight(x) + 1.72, -4.92 + s * 1.38, 0.16, 3.44, 0.16);
        for (let i = 0; i < 5; i++)
          add('box', snow, x, sledHeight(x) + 0.38 + i * 0.64, -4.92 + s * 1.38, 0.177, 0.22, 0.177);
        add('gem', gold, x, sledHeight(x) + 3.58, -4.92 + s * 1.38, 0.43, 0.6, 0.43);
        add('box', pine, x, sledHeight(x) + 3.07, -4.92, 0.23, 0.45, 2.93);
      }
  });
  mark(world, sign, 'sled', 'Ribbon Run', 'Take the toboggan down the hill');
  const rink = detail(root, (add) => {
    add('drum', 0x4799bc, 44, 0.057, 1, 8.26, 0.096, 7.1);
    for (let i = 0; i < 44; i++) {
      const a = (i * tau) / 44;
      if (i % 5 > 1) add('box', ice, 44 + 2.6 * cos(a), 0.112, 1 + 2.19 * sin(a), 0.042, 0.015, 0.28, 0, -a);
      add('stone', i % 2 ? ice : snow, 44 + 3.93 * cos(a), 0.062, 1 + 3.46 * sin(a), 0.71, 0.24, 0.67, 0, a);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      add('box', snow, 44, 0.115, 1, 0.059, 0.017, 1.95, 0, a);
      for (const s of [-1, 1])
        add('box', snow, 44 + 0.6 * sin(a), 0.115, 1 + 0.6 * cos(a), 0.042, 0.016, 0.51, 0, a + s * 0.83);
    }
  });
  rink.material.roughness = 0.15;
  mark(world, rink, 'skate', 'Starfall rink', 'Skate a figure of eight');
}
function booths(world, root) {
  const workers = [];
  for (let i = 0; i < 3; i++) {
    const stall = group(root, 45.3 + 4.2 * i, 8),
      shade = [cherry, 0x166456, 0x643d87][i];
    detail(stall, (add) => {
      for (const side of [-1, 1]) {
        for (const s of [-1, 1]) {
          add('box', oak, side * 1.52, 1.47, s * 0.88, 0.145, 2.94, 0.148);
          add('box', gold, side * 1.52, 2.35, s * 0.88, 0.21, 0.14, 0.21);
        }
        for (let j = 0; j < 11; j++) {
          const x = (j - 5) * 0.33;
          add('box', j % 2 ? shade : 0xf7dca1, x, 2.97, side * 0.62, 0.333, 0.112, 1.51, 0, 0, side * 0.49);
          add('stone', j % 2 ? shade : 0xf7dca1, x, 2.56, side * 1.26, 0.42, 0.4, 0.18);
        }
        add('box', snow, 0, 3.26, side * 0.157, 3.69, 0.165, 0.49, 0, 0, side * 0.49);
      }
      add('box', oak, 0, 0.535, -0.86, 3.42, 1, 0.82);
      add('box', 0xb37040, 0, 1.06, -0.86, 3.66, 0.12, 0.92);
      for (let j = 0; j < 10; j++) {
        const x = (j - 4.5) * 0.314;
        add('box', shade, x, 0.525, -1.296, 0.301, 0.846, 0.08);
        add('gem', gold, x, 0.57 + 0.09 * cos(j * 2.1), -1.356, 0.19, 0.25, 0.075);
        add('stone', j % 2 ? gold : cherry, x, 2.43 - 0.15 * sin((PI * j) / 9), -1.29, 0.132, 0.164, 0.132);
        if (i === 0) {
          add('drum', j % 2 ? cherry : pine, x, 1.26, -0.97, 0.228, 0.269, 0.228);
          add('drum', 0x532911, x, 1.401, -0.97, 0.206, 0.009, 0.206);
          add('stone', snow, x, 1.43, -0.963, 0.136, 0.12, 0.186);
        } else if (i === 1) {
          add('cone', j % 2 ? gold : pine, x, 1.29, -0.98, 0.301, 0.43, 0.301);
          add('stone', cherry, x, 1.5, -0.985, 0.124, 0.124, 0.13);
        } else {
          add('box', j % 2 ? 0x149ca3 : cherry, x, 1.27, -0.976, 0.291, 0.294, 0.282);
          add('box', gold, x, 1.27, -0.976, 0.065, 0.307, 0.296);
          add('box', gold, x, 1.27, -0.976, 0.301, 0.308, 0.06);
        }
      }
    });
    const vendor = siteWorker(stall, ['cooking', 'shop', 'crafting'][i]);
    vendor.root.position.y = 0.18;
    vendor.root.rotation.y = PI;
    workers.push(vendor);
    mark(world, stall, 'market', 'Christmas market', ['Hearth kitchen', 'Fir & fern', 'Merry parcels'][i]);
  }
  return workers;
}
function hearth(world, root) {
  const camp = group(root, 54, 2.38);
  const stones = detail(camp, (add) => {
    add('drum', 0xa89090, 0, 0.043, 0, 4.15, 0.021, 4.15);
    for (let j = 0; j < 8; j++) {
      const a = PI + (j * PI) / 4;
      add('drum', j % 2 ? pine : cherry, 1.67 * sin(a), 0.065, 1.67 * cos(a), 0.935, 0.042, 0.935, 0, a);
      add('drum', gold, 1.67 * sin(a), 0.088, 1.67 * cos(a), 0.826, 0.015, 0.826, 0, a);
      add('drum', j % 2 ? pine : cherry, 1.67 * sin(a), 0.101, 1.67 * cos(a), 0.709, 0.014, 0.709, 0, a);
    }
    for (let i = 0; i < 13; i++) {
      const a = (i * tau) / 13;
      add('stone', i % 2 ? 0x61565d : 0x847772, 0.69 * sin(a), 0.22, 0.69 * cos(a), 0.436, 0.45, 0.43);
      if (i % 3 === 0) add('drum', oak, 0, 0.27, 0, 0.27, 1.32, 0.27, PI / 2, a);
    }
    for (const s of [-1, 1]) {
      add('box', oak, s * 2.61, 1.59, 0, 0.173, 3.18, 0.173);
      for (let j = 0; j < 8; j++) {
        const x = s * 2.61;
        add('stone', pine, x + 0.106 * cos(j * 2), 2.75 - j * 0.112, 0.104 * sin(j * 2), 0.263, 0.221, 0.25);
        if (j % 2) add('stone', cherry, x + 0.08 * cos(j * 2), 2.78 - j * 0.112, 0.166, 0.122, 0.145, 0.136);
      }
      for (let j = 0; j < 5; j++) {
        const x = s * (2.11 + 0.053 * cos(j)),
          z = 1.31 + 0.275 * j;
        add('drum', oak, x, 0.197, z, 0.264, 0.82, 0.264, PI / 2);
        add('drum', 0xd89053, x - s * 0.427, 0.197, z, 0.222, 0.045, 0.222, PI / 2);
      }
      add('cone', pine, s * 2.61, 3.27, 0, 0.632, 0.48, 0.63);
      add('box', gold, s * 2.61, 2.94, 0, 0.436, 0.47, 0.431);
    }
  });
  const flame = detail(camp, (add) => {
    for (let j = 0; j < 8; j++)
      add(
        'cone',
        j % 2 ? 0xffcc55 : 0xff5a26,
        0.251 * sin(j),
        0.62,
        0.28 * cos(j),
        0.432,
        1.33 - 0.44 * sin(j),
        0.57,
        0.17 * cos(j),
      );
  });
  flame.material.emissive.setHex(0xe74e06);
  const glow = new T.PointLight(0xff8831, 3, 5);
  glow.position.y = 1.22;
  camp.add(glow);
  mark(world, stones, 'camp', 'Longnight fire', 'Gather and share a hot meal');
  mark(world, flame, 'camp', 'Longnight fire', 'Gather and share a hot meal');
  return (t) => {
    flame.scale.y = 1 + 0.109 * sin(11 * t) + 0.063 * sin(27 * t);
    flame.rotation.y = t * 0.59;
    glow.intensity = 3.44 + 0.21 * sin(t * 17);
  };
}
function pavilion(world, root) {
  const stage = group(root, 49.6, 1);
  const trim = detail(stage, (add) => {
    add('drum', oak, 0, 0.059, 0, 3.65, 0.132, 3.65);
    add('drum', 0x9f5033, 0, 0.129, 0, 3.38, 0.071, 3.38);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * tau;
      add('gem', gold, 1.35 * sin(a), 0.169, 1.35 * cos(a), 0.29, 0.06, 0.48, 0, a);
    }
    for (const x of [-1.73, 1.73]) {
      add('box', oak, x, 1.89, -1.4, 0.171, 3.78, 0.177);
      add('cone', gold, x, 3.946, -1.4, 0.43, 0.57, 0.43);
    }
    for (let i = 0; i < 13; i++)
      add(
        'box',
        pine,
        (i - 6) * 0.29,
        3.334 + 0.017 * (i - 6) ** 2,
        -1.4,
        0.313,
        0.17,
        0.249,
        (i - 6) * 0.113,
      );
  });
  const bulbs = detail(stage, (add) => {
    for (let i = 0; i < 13; i++) {
      add('gem', 0xffffff, (i - 6) * 0.29, 3.06 + 0.017 * (i - 6) ** 2, -1.4, 0.143, 0.414, 0.143);
    }
  });
  mark(world, trim, 'dance', 'The four dances', 'Join a seasonal festival');
  const decor = colors.map((color, index) =>
    detail(stage, (add) => {
      // Spring blossoms, harvest lanterns, summer suns and winter snowflakes.
      for (const x of [-1.702, 1.702]) {
        for (let j = 0; j < 9; j++) {
          const y = 0.44 + 0.294 * j;
          add('stone', j % 2 ? pine : 0x25694c, x + 0.114 * sin(j * 2), y, -1.24, 0.276, 0.327, 0.271);
          if (j % 2 === 0) add('stone', color, x + 0.126 * sin(j * 2), y, -1.128, 0.178, 0.177, 0.164);
        }
      }
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 1.13,
          y = 2.91 - 0.243 * (j % 2);
        add('box', gold, x, y + 0.272, -1.345, 0.033, 0.56, 0.035);
        if (index === 2) {
          add('stone', 0xce4523, x, y, -1.29, 0.601, 0.654, 0.51);
          add('box', gold, x, y + 0.28, -1.29, 0.254, 0.094, 0.25);
          add('box', gold, x, y - 0.28, -1.29, 0.254, 0.094, 0.25);
          add('gem', gold, x, y - 0.44, -1.29, 0.117, 0.264, 0.135);
        } else {
          const n = [5, 12, 0, 6][index];
          for (let i = 0; i < n; i++) {
            const a = (i * tau) / n;
            add(
              index === 0 ? 'stone' : 'gem',
              color,
              x + 0.221 * sin(a),
              y + 0.221 * cos(a),
              -1.21,
              index === 0 ? 0.254 : 0.121,
              0.31,
              0.14,
              -a,
            );
          }
          add('stone', index === 3 ? snow : gold, x, y, -1.197, 0.321, 0.326, 0.19);
        }
      }
    }),
  );
  const guests = [siteWorker(stage, 'fletching'), siteWorker(stage, 'herblore')];
  const garland = new T.Group();
  stage.add(garland);
  const petals = detail(garland, (add) => {
    for (let i = 0; i < 36; i++)
      add(
        'gem',
        0xffffff,
        1.52 * sin(i * 1.58),
        0.14 * i - 1.25,
        1.62 * cos(i * 1.58),
        0.127,
        0.214,
        0.054,
        i,
        i * 3,
      );
  });
  return (t, season, on) => {
    decor.forEach((o, k) => (o.visible = k === season));
    for (const m of [bulbs, petals]) m.material.emissive.setHex(colors[season]);
    garland.visible = on;
    garland.rotation.y = t;
    garland.position.y = 0.61 * sin(t * 4);
    guests.forEach((g, i) => {
      const s = 2 * i - 1;
      g.root.position.set(s * 1.164, 0.16 + (on ? 0.165 * Math.abs(sin(6 * t)) : 0), -0.34);
      g.root.rotation.y = -s * 0.69 + 0.17 * sin(t * 3);
      g.head.rotation.x = 0.1 * sin(t * 3);
      g.hips.rotation.z = (on ? 0.19 : 0.04) * cos(6 * t);
      g.left.rotation.z = -0.52 - (on ? 0.78 : 0.4) * sin(t * 3);
      g.right.rotation.z = 0.53 + (on ? 0.74 : 0.33) * cos(t * 3);
    });
  };
}
export function fairground(world) {
  const root = group(world.scene);
  root.name = 'Frostfair';
  land(world, root);
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.042),
    new T.MeshBasicMaterial({ color: 0xffcc69 }),
    22,
  );
  sparks.frustumCulled = false;
  const tmp = new T.Object3D();
  root.add(sparks);
  const workers = booths(world, root),
    fire = hearth(world, root),
    dance = pavilion(world, root);
  return (t, season, on) => {
    fire(t);
    dance(t, season, on);
    for (let i = 0; i < 22; i++) {
      const p = (i * 0.293 + t * 0.52) % 1;
      tmp.position.set(54 + sin(i * 7 + t * 2) * (0.25 + 0.37 * p), 0.49 + p * 2.09, 2.38 + 0.37 * cos(i));
      tmp.scale.set(1 - p, 2.36 * (1 - p), 1 - p);
      tmp.updateMatrix();
      sparks.setMatrixAt(i, tmp.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
    workers.forEach((g, i) => {
      g.head.rotation.y = 0.18 * sin(t + i);
      g.right.rotation.x = -0.68 + 0.41 * cos(2 * t + i * 2);
      g.torso.rotation.z = 0.05 * cos(t * 1.46 + i);
    });
  };
}
const landing = at(31, 1),
  pier = at(39.8, 1);
function lane(p) {
  const points = [at(40, 1), at(41, -1.7)];
  if (p.x >= 54.4 && p.z < -0.05) {
    // Approach the stairs on the east side of the track.
    points.push(at(53.84, -1.68), at(53.84, 0.3), at(55.5, 0.3));
    for (let i = 0; i < 14; i++) points.push(at(55.5, -0.17 - i * 0.25, (i + 1) * 0.237 + 0.025));
  } else if (p.z < -3) {
    points.push(at(p.x, -1.75));
  } else if (p.z >= 4) {
    points.splice(1, 1, at(41.1, 4.81), at(p.x, 4.81));
  } else if (p.x > 47) {
    points.push(at(p.x, -1.7));
  }
  return points;
}
export function fairRoute(world, from, to, path) {
  const outside = (p) => p.x > 31 && p.z > -13 && p.z < 14;
  if (!outside(from) && !outside(to)) return path(world, from, to);
  const points = [];
  if (from.x >= 40 && to.x >= 40 && outside(from) && outside(to)) {
    // Turn at the shared junction instead of retracing the whole pier.
    const a = lane(from),
      b = lane(to);
    while (a.length > 1 && b.length > 1 && a[1].equals(b[1])) {
      a.shift();
      b.shift();
    }
    return [...a.reverse(), ...b.slice(1)];
  }
  if (outside(from)) {
    if (from.x >= 40) points.push(...lane(from).reverse());
    if (!outside(to)) points.push(landing);
  } else points.push(...workRoute(world, from, landing), landing);
  if (outside(to)) {
    if (to.x >= 40) points.push(pier, ...lane(to));
  } else points.push(...path(world, landing, to));
  return points;
}

export function onFairground(pos, next) {
  if (Math.max(pos.x, next.x) < 31.5 || pos.z > 13 || pos.z < -12) return false;
  function open(x, z) {
    if (Math.hypot(x, z) <= 33) return true;
    if (x < 40 && Math.abs(z - 1) < 1.3) return true;
    if (Math.hypot(x - 49.6, z - 1) > 10.37) return false;
    if (z > 6.42 && z < 9.27 && x >= 43.35 && x < 55.78) return false;
    if (Math.hypot(x - 54, z - 2.38) < 1.12) return false;
    return Math.abs(fairHeight(x, z) - pos.y) < 0.76;
  }
  if (!open(next.x, pos.z)) next.x = pos.x;
  if (!open(next.x, next.z)) next.z = pos.z;
  return true;
}
export function fairHeight(x, z) {
  if (z < -3.29 && z > -6.5 && x <= 56 && x >= 40.1) return sledHeight(x);
  if (Math.abs(x - 55.5) < 0.87 && z < 0 && z >= -3.5) return Math.ceil(-z * 4) * 0.237;
  if (Math.hypot(x - 49.6, z - 1) < 1.8) return 0.17;
  if (Math.hypot(x - 44, z - 1) < 4) return 0.11;
  return 0.085;
}
export function secrets(world) {
  const hiding = [
    [at(-14.4, 2.05), 'Windmill mushroom ring', 'Look behind the turning sails, where red caps grow.'],
    [at(-19.85, 16.23), 'Kingfisher hide', 'Find the little reed hide north of the fishing boats.'],
    [at(58.2, 4.93), 'Crystal grotto', 'Cross the east bridge. Blue crystals glitter beyond the campfire.'],
  ];
  const gems = [];
  hiding.forEach(([p, label], i) => {
    const grotto = group(world.scene, p.x, p.z, p.y);
    detail(grotto, (add) => {
      for (let j = 0; j < 9; j++) {
        const a = (j - 4) * 0.48,
          x = sin(a),
          z = -cos(a);
        if (i === 0) {
          add('drum', 0xffe4bd, x, 0.18, z, 0.147, 0.39, 0.137);
          add('stone', cherry, x, 0.39, z, 0.46, 0.28, 0.46);
          add('stone', snow, x + 0.064, 0.48, z, 0.078, 0.073, 0.08);
        } else if (i === 1) {
          add('drum', pine, x, 0.5, z, 0.062, 1, 0.062);
          add('drum', gold, x, 1, z, 0.157, 0.4, 0.151);
          add('gem', 0x438a49, x + 0.114, 0.313, z, 0.213, 0.78, 0.08, -0.41);
        } else {
          const h = 2.67 + 0.838 * cos(j * 7);
          add('stone', 0x405880, x * 1.42, 0.54, z * 1.48, 1.6, h, 1.8);
          add('gem', j % 2 ? 0x7e99fe : 0x47dfed, x, 1, z, 0.78, h, 0.62, 0.24 * x);
        }
      }
      add('box', oak, 0, 0.28, 0, 0.99, 0.545, 0.64);
      for (const x of [-0.392, 0.392]) add('box', gold, x, 0.31, 0, 0.069, 0.601, 0.672);
      add('box', gold, 0, 0.379, 0.35, 0.183, 0.224, 0.08);
    });
    const jewel = detail(grotto, (add) => add('gem', gold, 0, 0, 0, 0.528, 0.775, 0.528));
    jewel.material.emissive.setHex(0xe2731a);
    mark(world, grotto, 'find' + i, label, 'Collect the hidden star');
    gems.push({ grotto, jewel });
  });
  return {
    hiding,
    update(t, step, active) {
      gems.forEach(({ grotto, jewel }, i) => {
        grotto.visible = active && i === step;
        jewel.rotation.y = t * 1.67;
        jewel.position.y = 1.12 + 0.125 * sin(t * 3.7);
      });
    },
  };
}
