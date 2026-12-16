import * as T from 'three';
import { detail } from './Art.js';

const cedar = 0x935738,
  bark = 0x663a32,
  brass = 0xffbe46,
  milk = 0xffedce,
  pot = 0xc95138,
  green = 0x42794a,
  iron = 0x344257;
const { cos, sin, PI } = Math;
const sides = [-1, 1];

// The whole yard fits the existing house footprint. Leave the front drive and
// the strip between two facing rows clear for deliveries and guest visits.
export function yard(add, skill, roof, sign) {
  const index = Object.keys(plants).indexOf(skill);
  const [leaf, bloom] = plants[skill];
  const post = index % 3 === 0 ? milk : index % 3 === 1 ? cedar : iron;
  const box = (...p) => add('box', ...p);
  const ball = (...p) => add('stone', ...p);
  const side = sign * 1.54;
  for (const s of sides) {
    const x = s * 1.81;
    box(green, x * 0.862, 0.038, 0, 0.55, 0.085, 2.71);
    for (let j = 0; j < 6; j++) {
      const z = j * 0.47 - 1.18;
      const h = 0.45 + 0.062 * Math.sin(j + index);
      box(post, x, h / 2, z, 0.087, h, 0.118);
      add(
        index % 3 === 2 ? 'gem' : 'roof',
        index % 3 === 0 ? post : roof,
        x,
        h + 0.058,
        z,
        0.13,
        0.14,
        0.151,
      );
      if (s === sign && j >= 3) continue;
      ball(leaf, s * 1.56, 0.18, z, 0.39, 0.39, 0.48);
      const b = 0.34 + 0.12 * cos(index + j);
      add('gem', green, s * 1.532, b, z, 0.174, 0.42, 0.155, s * 0.52);
      const size = j % 2 ? 0.18 : 0.116;
      ball(bloom, s * 1.6, b + 0.135, z, size, size, size);
    }
    for (const y of [0.17, 0.328]) box(index % 3 === 2 ? brass : bark, x, y, 0, 0.064, 0.069, 2.58);
    box(cedar, x * 0.867, 0.15, 1.287, 0.6, 0.29, 0.071);
    box(milk, x * 0.867, 0.3, 1.287, 0.61, 0.05, 0.094);
  }
  const z = 0.767;
  const postOn = () => box(cedar, side, 0.54, z, 0.089, 1.06, 0.093);
  const jar = (x, y, z, c) => {
    add('drum', c, x, y, z, 0.29, 0.32, 0.29);
    add('drum', milk, x, y + 0.177, z, 0.316, 0.055, 0.316);
  };
  switch (skill) {
    case 'astrology':
      postOn();
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6;
        ball(brass, side, 1.143 + 0.27 * sin(a), z + 0.27 * cos(a), 0.078, 0.083, 0.08);
      }
      add('gem', 0x7efcff, side, 1.14, z, 0.24, 0.36, 0.27);
      break;
    case 'runecrafting':
      for (let j = 0; j < 3; j++) {
        add(
          'gem',
          j === 1 ? 0x66f1ff : 0x6d7ee0,
          side,
          0.475,
          z + 0.182 * (j - 1),
          0.23,
          j === 1 ? 1.14 : 0.74,
          0.279,
          0,
          0,
          j - 1,
        );
      }
      break;
    case 'prayer':
      add('drum', milk, side, 0.353, z, 0.156, 0.7, 0.16);
      add('drum', brass, side, 0.725, z, 0.527, 0.112, 0.527);
      add('drum', 0x7abada, side, 0.788, z, 0.414, 0.042, 0.414);
      ball(milk, side, 0.886, z + 0.12, 0.189, 0.17, 0.249);
      add('gem', brass, side, 0.886, z + 0.249, 0.103, 0.046, 0.109);
      break;
    case 'smithing':
      jar(side, 0.235, z, iron);
      for (let j = -1; j <= 1; j++)
        box(j ? 0xb7c1ca : brass, side, 0.672, z + j * 0.107, 0.08, 0.655, 0.104, 0, 0, j * 0.27);
      break;
    case 'fletching':
      postOn();
      box(milk, side, 0.991, z, 0.34, 0.397, 0.381);
      add('roof', roof, side, 1.314, z, 0.469, 0.31, 0.49);
      ball(bark, side, 1.012, z + 0.195, 0.129, 0.123, 0.063);
      box(bark, side, 0.888, z + 0.23, 0.04, 0.048, 0.189);
      break;
    case 'shop':
      postOn();
      box(roof, side, 0.896, z, 0.365, 0.41, 0.46);
      box(milk, side, 0.96, z + 0.235, 0.226, 0.066, 0.041);
      box(brass, side + 0.2, 1.117, z, 0.04, 0.359, 0.049);
      box(pot, side + 0.21, 1.23, z + 0.079, 0.053, 0.15, 0.177);
      break;
    case 'crafting':
      for (const i of [0, 1, 2]) {
        const y = i === 2 ? 0.612 : 0.259;
        ball([pot, milk, roof][i], side, y, z + (i < 2 ? i * 0.372 - 0.186 : 0), 0.407, 0.37, 0.373);
        box(cedar, side, y + 0.05, z, 0.03, 0.77, 0.034, 0.25 * (1 - i));
      }
      break;
    case 'firemaking':
      for (let j = 0; j < 3; j++) {
        const y = j === 2 ? 0.424 : 0.216;
        const x = side + (j === 2 ? 0 : j * 0.269 - 0.135);
        add('drum', bark, x, y, z, 0.275, 0.686, 0.275, 0, 0, PI / 2);
        add('drum', 0xe3b368, x, y, z + 0.351, 0.227, 0.024, 0.227, 0, 0, PI / 2);
      }
      break;
    case 'fishing':
      postOn();
      for (let j = 0; j < 4; j++)
        add('drum', j % 2 ? milk : pot, side, 0.534 + 0.114 * j, z, 0.36, 0.119, 0.36);
      add('cone', brass, side, 1.04, z, 0.343, 0.26, 0.343);
      break;
    case 'agility':
      postOn();
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * PI) / 5;
        add(
          'gem',
          j % 2 ? brass : roof,
          side,
          1.031 + 0.186 * cos(a),
          z + 0.186 * sin(a),
          0.089,
          0.357,
          0.18,
          0,
          0,
          a + 0.39,
        );
      }
      ball(milk, side + 0.041, 1.031, z, 0.141, 0.14, 0.14);
      break;
    case 'township':
      box(cedar, side, 0.35, z, 0.4, 0.58, 0.46);
      for (let i = 0; i < 3; i++) box(milk, side, 0.41, z + 0.116 * (i - 1), 0.44, 0.046, 0.038);
      add('roof', roof, side, 0.802, z, 0.564, 0.434, 0.61);
      break;
    case 'farming':
      for (let j = 0; j < 3; j++) {
        const u = z + 0.35 * (j - 1);
        ball(j ? 0xf88535 : 0xffc259, side, 0.246, u, 0.404, 0.33, 0.424);
        add('drum', green, side, 0.434, u, 0.065, 0.11, 0.064, 0.32);
      }
      break;
    case 'herblore':
      for (const s of sides) {
        jar(side, 0.237, z + s * 0.204, pot);
        for (let j = -1; j <= 1; j++)
          add(
            'gem',
            j === 0 ? 0xbd8fdf : leaf,
            side + 0.076 * j,
            0.656,
            z + s * 0.208,
            0.114,
            0.6,
            0.179,
            -j * 0.39,
          );
      }
      break;
    case 'combat':
      postOn();
      box(bark, side, 0.817, z, 0.46, 0.077, 0.098);
      for (const s of sides)
        box(s === 1 ? milk : roof, side + s * 0.09, 0.62, z + 0.071, 0.182, 0.574, 0.049);
      add('gem', brass, side, 0.61, z + 0.113, 0.18, 0.283, 0.096);
      break;
    case 'thieving':
      for (const s of sides) {
        ball(leaf, side, 0.54, z + s * 0.208, 0.437, 0.92, 0.478);
        add('cone', green, side, 0.935, z + s * 0.208, 0.45, 0.594, 0.544);
      }
      break;
    case 'cooking':
      for (let i = 0; i < 4; i++)
        add(
          'drum',
          i % 2 ? brass : 0xd38d35,
          side,
          0.232 + i * 0.154,
          z,
          0.5 - i * 0.05,
          0.179,
          0.499 - i * 0.05,
        );
      ball(bark, side, 0.303, z + 0.234, 0.164, 0.16, 0.062);
      break;
    case 'summoning':
      jar(side, 0.233, z, roof);
      ball(0xa0f3d9, side, 0.604, z, 0.424, 0.456, 0.437);
      add('gem', brass, side, 0.913, z, 0.23, 0.29, 0.222);
      break;
    case 'bank':
      postOn();
      ball(leaf, side, 0.739, z, 0.485, 0.714, 0.534);
      ball(leaf, side, 1.118, z, 0.411, 0.371, 0.408);
      for (const s of sides) ball(brass, side + s * 0.068, 0.894, z + s * 0.21, 0.16, 0.189, 0.17);
  }
}
const plants = {
  astrology: [0x386465, 0x7cf4ec],
  runecrafting: [0x4a7281, 0x8c8ddb],
  prayer: [0x489456, milk],
  smithing: [0x758442, 0xff7444],
  agility: [0x82a747, 0xffda49],
  farming: [0x669244, 0xff9757],
  fishing: [0x4b7967, 0x9edcfd],
  township: [0x42735e, milk],
  firemaking: [0x546b38, 0xf1724b],
  cooking: [0x75a039, 0xe35443],
  summoning: [0x577953, 0xff80b3],
  herblore: [0x689c55, 0xd3b4f7],
  fletching: [0x416c39, 0xffad55],
  crafting: [0x359476, 0xff7da5],
  thieving: [0x314c43, 0xd694f4],
  bank: [0x426745, brass],
  shop: [0x426743, 0xff7b6d],
  combat: [0x4d653e, 0xe7414d],
};

export function sleeper(root, s, fur) {
  const bed = new T.Group();
  bed.position.set(s * 1.551, 0.775, 0);
  bed.rotation.y = (s * PI) / 2;
  root.add(bed);
  detail(root, (add) => {
    add('box', cedar, s * 1.536, 0.704, 0, 0.607, 0.112, 1.037);
    for (const j of sides) add('box', bark, s * 1.493, 0.519, j * 0.38, 0.443, 0.09, 0.108, s * 0.83);
  });
  const cat = detail(bed, (add) => {
    add('stone', fur, -0.109, 0.159, 0, 0.578, 0.387, 0.39);
    add('stone', milk, -0.019, 0.107, 0.129, 0.627, 0.172, 0.221);
    add('stone', fur, 0.196, 0.211, 0.066, 0.417, 0.344, 0.337);
    for (const j of sides) {
      add('cone', fur, 0.196 + j * 0.114, 0.362, 0.087, 0.129, 0.189, 0.099, -j * 0.267);
      add('box', iron, 0.196 + j * 0.076, 0.194, 0.222, 0.061, 0.014, 0.018, -0.17 * j);
      add('stone', milk, 0.204 + 0.048 * j, 0.145, 0.215, 0.118, 0.081, 0.053);
    }
    add('gem', 0xec9892, 0.196, 0.162, 0.24, 0.05, 0.04, 0.044);
  });
  cat.name = 'Sleeping cat';
  const tail = detail(bed, (add) => {
    add('stone', fur, 0.105, 0, 0, 0.341, 0.111, 0.125);
    add('stone', milk, 0.256, 0.016, 0, 0.145, 0.108, 0.115);
  });
  tail.position.set(-0.344, 0.084, 0.163);
  return (t) => {
    cat.scale.y = 1 + 0.069 * sin(2.48 * t + s);
    tail.rotation.z = 0.091 + 0.23 * Math.max(0, sin(t * 0.91)) ** 6;
  };
}

// Opening in the wall goes all the way through the stone foundation.
export function hingedDoor(root, roof) {
  const door = detail(root, (add) => {
    for (let i = 0; i < 7; i++) add('box', roof, 0.075 + 0.143 * i, 0.798, 0, 0.14, 1.556, 0.095);
    for (const y of [0.318, 1.253]) {
      add('box', iron, 0.224, y, 0.051, 0.45, 0.065, 0.053);
      add('gem', brass, 0.398, y, 0.084, 0.068, 0.066, 0.03);
    }
    add('box', bark, 0.516, 1.076, 0.056, 0.302, 0.302, 0.079, PI / 4);
    add('box', brass, 0.516, 1.076, 0.093, 0.191, 0.191, 0.049, PI / 4);
    add('stone', brass, 0.865, 0.751, 0.069, 0.115, 0.115, 0.115);
  });
  door.name = 'Hinged front door';
  door.position.set(-0.5, 0, 1.175);
  return door;
}

export function threshold(rig) {
  const { home, root, hips } = rig;
  const x = root.position.x + root.parent.position.x - home.x,
    z = root.position.z + root.parent.position.z - home.z;
  const depth = x * sin(home.yaw) + z * cos(home.yaw);
  const cross = x * cos(home.yaw) - z * sin(home.yaw);
  const open = root.visible && Math.abs(cross) < 0.54 && depth < 1.894;
  home.door.rotation.y = open
    ? 1.51 * (1 - T.MathUtils.smoothstep(depth, 1.532, 1.894))
    : rig.daily.place === 'home'
      ? 1.51 * rig.daily.door
      : 0;
  if (!open) return;
  const bend = 1 - T.MathUtils.smoothstep(depth, 1.135, 1.888);
  rig.torso.rotation.x += 0.56 * bend;
  rig.head.rotation.x += 0.24 * bend;
  hips.position.y -= 0.299 * bend;
  rig.right.rotation.x -= 0.611 * bend;
  rig.leftLeg.rotation.x -= 0.73 * bend;
  rig.rightLeg.rotation.x -= 0.73 * bend;
  rig.leftKnee.rotation.x += 1.46 * bend;
  rig.rightKnee.rotation.x += 1.46 * bend;
  rig.dressWeather(0, {}, 'home');
}
