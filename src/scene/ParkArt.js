import * as T from 'three';
import { detail } from './Art.js';

const oak = 0x733826,
  cedar = 0xa44f29,
  gold = 0xffbd41,
  cream = 0xffe7b6,
  spruce = 0x106860,
  dark = 0x243343,
  red = 0xc53736,
  blue = 0x2ca9b2,
  leaf = 0x528b47;
const sides = [-1, 1],
  { sin, cos, PI, hypot } = Math;
export const swingHeight = 3.14,
  rope = 2.54,
  seatWidth = 0.482,
  center = 8.53,
  seesawZ = 27.22,
  beamHeight = 0.608,
  seat = 1.19;
export const track = new T.CatmullRomCurve3(
  [
    [5.13, 1.857, 24.04],
    [5.13, 1.76, 24.43],
    [5.13, 0.38, 26.25],
    [5.13, 0.28, 26.66],
    [5.13, 0.28, 26.96],
  ].map((p) => new T.Vector3(...p)),
);

function lamp(a, x, y, z) {
  a('box', dark, x, y - 0.151, z, 0.302, 0.083, 0.303);
  a('roof', spruce, x, y + 0.252, z, 0.457, 0.221, 0.43);
  a('drum', gold, x, y + 0.355, z, 0.09, 0.084, 0.092);
  for (const s of sides)
    for (const k of sides) a('box', dark, x + s * 0.13, y, z + 0.131 * k, 0.033, 0.312, 0.037);
}
function flower(a, x, y, z, k) {
  for (let j = 0; j < 6; j++) {
    const angle = (j * PI) / 3;
    a(
      'gem',
      j % 2 ? 0x397649 : leaf,
      x + 0.152 * sin(angle),
      y + 0.179,
      z + 0.137 * cos(angle),
      0.239,
      0.467,
      0.174,
      0.686,
      -angle,
    );
  }
  for (let j = 0; j < 3; j++)
    a(
      'stone',
      [red, gold, cream][(j + k) % 3],
      x + 0.126 * sin(j * 2.1),
      y + 0.332 + 0.04 * j,
      z + 0.127 * cos(j * 2.1),
      0.167,
      0.145,
      0.173,
    );
}
export function garden(parent) {
  detail(parent, (a) => {
    // Staggered stepping stones between the two south cottages.
    for (let j = 0; j < 8; j++)
      a(
        'drum',
        j % 3 === 0 ? 0xe5c18b : 0xd19d68,
        7.76 - 0.02 * j - 0.014 * j * j,
        0.068,
        19.31 + 0.486 * j,
        0.838,
        0.031,
        0.424,
        0,
        0.07 * sin(j),
      );
    for (const s of sides)
      for (let j = 0; j < 3; j++) flower(a, 7.72 + s * 0.652 - 0.183 * j, 0.05, 19.47 + j * 1.508, j);
    // A mushroom playhouse doubles as a dry shelter in a downpour.
    const x = 3.19,
      z = 23.69;
    a('drum', cedar, x, 0.073, z, 2.175, 0.097, 2.103);
    a('drum', gold, x, 0.103, z, 2.112, 0.064, 2.051);
    for (const s of sides) {
      for (const k of sides) {
        const px = x + s * 0.74,
          pz = z + k * 0.627;
        a('drum', cream, px, 1.116, pz, 0.174, 2.02, 0.178);
        for (const y of [0.156, 1.998]) a('drum', spruce, px, y, pz, 0.253, 0.109, 0.252);
      }
      for (let j = 0; j < 5; j++)
        a('box', cedar, x + s * 0.754, 0.52, z + 0.246 * (j - 2), 0.057, 0.765, 0.237);
      flower(a, x + s * 0.846, 0.05, z + 0.977, 1);
    }
    for (let i = -3; i <= 3; i++) a('box', spruce, x + i * 0.186, 1.089, z - 0.69, 0.172, 1.94, 0.115);
    a('drum', cream, x, 2.069, z, 2.326, 0.227, 2.314);
    a('stone', red, x, 2.272, z, 2.453, 0.698, 2.452);
    a('stone', red, x, 2.534, z, 1.741, 0.643, 1.772);
    for (let j = 0; j < 11; j++) {
      const u = 0.571 * j;
      a('stone', cream, x + 0.955 * cos(u), 2.441, z + 0.942 * sin(u), 0.241, 0.156, 0.221);
    }
    for (let i = 0; i < 6; i++)
      a(
        'stone',
        cream,
        x + 0.548 * sin((i * PI) / 3),
        2.726,
        z + 0.548 * cos((i * PI) / 3),
        0.253,
        0.118,
        0.253,
      );
    a('cone', spruce, x, 2.962, z, 0.372, 0.469, 0.365);
    a('stone', gold, x, 3.203, z, 0.211, 0.211, 0.211);
    for (const k of [0, 1, 2, 3, 4]) {
      const x = 4.4 + 1.56 * k;
      a('drum', oak, x, 0.437, 28.104, 0.126, 0.797, 0.129);
      a('cone', gold, x, 0.91, 28.104, 0.181, 0.22, 0.187);
      if (k < 4) for (const y of [0.228, 0.521]) a('box', cedar, x + 0.78, y, 28.104, 1.601, 0.087, 0.097);
      if (k === 0 || k === 4) lamp(a, x, 1.038, 28.104);
      else flower(a, x, 0.05, 28.33, k);
    }
    for (const x of [4.15, 6.21, 10.517]) flower(a, x, 0.05, 22.882, 0);
    for (const x of [5.484, 8.42]) flower(a, x, 0.05, 28.282, 2);
  });
  const lights = detail(parent, (a) => {
    for (const x of [4.4, 10.64]) a('box', cream, x, 1.054, 28.104, 0.221, 0.249, 0.218);
    for (const x of [7.732, 10.002]) a('box', cream, x, 3.427, 24.23, 0.221, 0.249, 0.218);
    for (let j = -3; j <= 3; j++)
      a('stone', j % 2 ? gold : cream, 8.867 + 0.254 * j, 2.96 + 0.014 * j * j, 24.387, 0.089, 0.117, 0.089);
  });
  lights.material.emissive.setHex(0xffae45);
  return lights;
}
export function foxSlide(parent) {
  detail(parent, (a) => {
    const x = 5.13;
    for (let j = -1; j <= 1; j++) a('box', cedar, x, 1.792, 23.718 + 0.259 * j, 1.323, 0.129, 0.256);
    for (const s of sides) {
      for (const k of sides) {
        const px = x + s * 0.69,
          pz = 23.732 + k * 0.335;
        a('drum', oak, px, 1.334, pz, 0.126, 2.577, 0.129);
        a('drum', gold, px, 0.294, pz, 0.17, 0.137, 0.169);
        a('cone', spruce, px, 2.749, pz, 0.239, 0.324, 0.25);
      }
      a('box', red, x + s * 0.695, 2.378, 23.732, 0.141, 0.139, 0.79);
      a('box', gold, x + s * 0.695, 2.074, 23.73, 0.119, 0.114, 0.754);
      a('box', spruce, x + s * 0.489, 0.965, 23.195, 0.118, 1.879, 0.123, 0, 0, 0.255);
      a('box', gold, x + s * 0.49, 1.883, 23.451, 0.162, 0.088, 0.174);
      // Carved fox faces on the guard rails.
      a('stone', 0xe65f25, x + s * 0.736, 2.247, 23.711, 0.111, 0.493, 0.553);
      for (const d of sides) {
        a('cone', 0xef7226, x + s * 0.759, 2.49, 23.711 + d * 0.163, 0.137, 0.23, 0.192, 0, 0, 0.23 * d);
        a('stone', cream, x + s * 0.784, 2.194, 23.711 + d * 0.078, 0.067, 0.17, 0.247);
        a('stone', dark, x + s * 0.807, 2.291, 23.711 + d * 0.116, 0.047, 0.088, 0.073);
      }
      a('gem', dark, x + s * 0.824, 2.162, 23.711, 0.065, 0.081, 0.094);
    }
    for (let j = 0; j < 6; j++)
      a('box', j % 2 ? gold : cedar, x, 0.324 + j * 0.299, 23.036 + j * 0.077, 0.978, 0.088, 0.168);
    const points = track.getPoints(5);
    for (let i = 1; i < points.length; i++) {
      const p = points[i],
        q = points[i - 1];
      const dy = p.y - q.y,
        dz = p.z - q.z,
        y = (p.y + q.y) * 0.5,
        z = (p.z + q.z) * 0.5,
        theta = -Math.atan2(dy, dz),
        length = hypot(dz, dy);
      function segment(c, l, h, w, d) {
        a('box', c, x + l, y + cos(theta) * h, z + sin(theta) * h, w, d, length + 0.018, 0, 0, theta);
      }
      segment(spruce, 0, -0.086, 1.172, 0.121);
      segment(0x55c8bf, 0, -0.031, 1.011, 0.054);
      for (const s of sides) {
        segment(red, s * 0.542, 0.038, 0.113, 0.208);
        segment(gold, s * 0.54, 0.144, 0.157, 0.061);
      }
    }
    for (const s of sides) a('box', oak, x + s * 0.389, 0.115, 26.673, 0.163, 0.142, 0.283);
    a('drum', 0xd8ab62, x, 0.066, 26.921, 1.773, 0.03, 1.312);
  });
}

export function swing(parent) {
  const x = 8.867,
    z = 24.23;
  detail(parent, (a) => {
    a('drum', 0xc68c57, x, 0.069, z, 2.381, 0.038, 3.063);
    for (const s of sides) {
      const px = x + s * 1.135;
      for (const k of sides) {
        a('box', oak, px, 1.583, z + k * 0.514, 0.166, 3.278, 0.184, 0, 0, -k * 0.327);
        a('box', spruce, px, 0.408, z + k * 0.914, 0.217, 0.674, 0.227, 0, 0, -k * 0.327);
        a('box', gold, px, 0.693, z + k * 0.817, 0.244, 0.079, 0.246, 0, 0, -k * 0.327);
        a('gem', gold, px + s * 0.105, 1.427, z + k * 0.569, 0.085, 0.102, 0.111);
      }
      a('box', cedar, px, 1.488, z, 0.106, 0.109, 1.203);
      a('box', gold, px, 3.178, z, 0.262, 0.204, 0.267);
      a('drum', dark, x + s * seatWidth, swingHeight, z, 0.16, 0.191, 0.17, 0, 0, PI / 2);
      lamp(a, px, 3.427, z);
    }
    a('box', spruce, x, swingHeight, z, 2.903, 0.173, 0.209);
    for (let j = -3; j <= 3; j++)
      a('gem', j % 3 === 0 ? red : gold, x + 0.25 * j, 3.157 + 0.009 * j * j, z + 0.125, 0.247, 0.357, 0.128);
  });
  const chair = new T.Group();
  chair.position.set(x, swingHeight, z);
  parent.add(chair);
  detail(chair, (a) => {
    for (const s of sides) {
      a('drum', cream, s * seatWidth, -rope / 2, 0, 0.047, rope, 0.047);
      for (const y of [-0.024, 1.184, 1.407, 2.411])
        a('drum', gold, s * seatWidth, y - rope, 0, 0.082, 0.104, 0.082);
      a('box', cedar, 0, -rope - 0.061, s * 0.111, 1.063, 0.115, 0.214);
      a('box', red, 0, -rope - 0.045, s * 0.219, 1.083, 0.082, 0.042);
      a('gem', gold, s * 0.41, -rope - 0.044, 0.236, 0.068, 0.071, 0.06);
    }
  });
  return chair;
}

export function seesaw(parent) {
  detail(parent, (a) => {
    a('drum', 0xd6a563, center, 0.071, seesawZ, 3.551, 0.042, 1.156);
    for (const s of sides) {
      a('roof', spruce, center, 0.433, seesawZ + s * 0.228, 0.849, 0.71, 0.271);
      a('drum', gold, center, beamHeight, seesawZ + s * 0.337, 0.317, 0.159, 0.311, 0, 0, PI / 2);
      a('gem', dark, center, beamHeight, seesawZ + s * 0.413, 0.133, 0.142, 0.079);
    }
  });
  const beam = new T.Group();
  beam.position.set(center, beamHeight, seesawZ);
  parent.add(beam);
  detail(beam, (a) => {
    a('box', oak, 0, 0, 0, 3.073, 0.147, 0.388);
    for (const s of sides) {
      const c = s < 0 ? blue : red;
      a('box', gold, 0, 0.023, s * 0.197, 3.084, 0.048, 0.024);
      a('box', c, s * seat, 0.124, 0, 0.631, 0.116, 0.594);
      a('box', gold, s * 1.444, 0.184, 0, 0.058, 0.034, 0.544);
      a('drum', cedar, s * 0.81, 0.399, 0, 0.107, 0.718, 0.108);
      a('drum', dark, s * 0.81, 0.736, 0, 0.078, 0.907, 0.078, 0, 0, PI / 2);
      for (const k of sides) a('drum', c, s * 0.81, 0.736, k * 0.32, 0.119, 0.266, 0.119, 0, 0, PI / 2);
      // Ducks peeking over each end of the beam.
      a('stone', gold, s * 0.762, 0.734, 0, 0.32, 0.298, 0.297);
      a('box', 0xe55e26, s * 0.602, 0.716, 0, 0.185, 0.065, 0.204);
      for (const k of sides) a('stone', dark, s * 0.71, 0.767, k * 0.141, 0.038, 0.051, 0.035);
    }
  });
  return beam;
}

export function hopscotch(parent) {
  // A chalk drawing on seven slate pavers. The water shader covers the same stones.
  const sheet = document.createElement('canvas');
  sheet.width = 288;
  sheet.height = 560;
  const ctx = sheet.getContext('2d');
  ctx.scale(200, 200);
  ctx.translate(0.72, 1.4);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 0.019;
  ctx.font = 'bold .265px Georgia,serif';
  detail(parent, (a) => {
    let number = 1;
    for (let j = -2; j <= 2; j++)
      for (const x of j % 2 ? [-0.309, 0.309] : [0]) {
        const z = j * 0.547;
        const c = [0x407571, 0x81545d, 0x475777][(number - 1) % 3];
        a('box', 0x624137, 6.648 + x, 0.066, 24.653 + z, 0.623, 0.03, 0.548);
        a('box', c, 6.648 + x, 0.083, 24.653 + z, 0.605, 0.014, 0.533);
        ctx.save();
        ctx.translate(x, z);
        ctx.rotate(0.056 * sin(number * 4));
        ctx.strokeStyle = ctx.fillStyle = number % 2 ? '#fff5c9' : '#ffd260';
        ctx.strokeRect(-0.256, -0.222, 0.512, 0.444);
        ctx.fillText(number++, 0, 0.027);
        for (const side of sides) ctx.fillRect(0.178 * side - 0.021, -0.016, 0.042, 0.042);
        ctx.restore();
      }
  });
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  const drawing = new T.Mesh(
    new T.PlaneGeometry(1.44, 2.8),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  drawing.rotation.x = -PI / 2;
  drawing.position.set(6.648, 0.096, 24.653);
  parent.add(drawing);
  return drawing;
}
