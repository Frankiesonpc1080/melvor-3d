import * as T from 'three';

const { sin, cos, PI } = Math;
const axis = new T.Vector3(),
  up = new T.Vector3(),
  forward = new T.Vector3();
const basis = new T.Matrix4(),
  inverse = new T.Quaternion(),
  angle = new T.Euler();

// Solve in spine space, leaving the feet and spine free to shift weight.
// The pole keeps the elbow below and outside the wrist while the grip turns.
export function reach(h, side, x, y, z, pitch = 0, yaw = 0, roll = 0) {
  const shoulder = h[side + 'ArmPivot'],
    elbow = h[side + 'Elbow'],
    wrist = h[side + 'Wrist'];
  const spine = h.torsoGroup;
  inverse.copy(spine.quaternion).invert();
  up.set(x, y, z).sub(h.step.position).sub(spine.position).applyQuaternion(inverse).sub(shoulder.position);
  const a = -elbow.position.y,
    b = -wrist.position.y;
  const d = T.MathUtils.clamp(up.length(), Math.abs(a - b) + 0.001, a + b - 0.0001);
  axis.crossVectors(up, forward.set(side === 'left' ? -0.65 : 0.65, -1, -0.28)).normalize();
  up.normalize().negate();
  forward.crossVectors(axis, up);
  shoulder.quaternion.setFromRotationMatrix(basis.makeBasis(axis, up, forward));
  shoulder.rotateX(Math.acos((a * a + d * d - b * b) / (2 * a * d)));
  elbow.rotation.x = -Math.acos((d * d - a * a - b * b) / (2 * a * b));
  inverse.copy(spine.quaternion).multiply(shoulder.quaternion).multiply(elbow.quaternion).invert();
  wrist.quaternion.setFromEuler(angle.set(pitch, yaw, roll, 'YXZ')).premultiply(inverse);
}

// Circular bell keeps the follow-through continuous across an action boundary.
function beat(p, peak, width) {
  const d = Math.abs(p - peak);
  const u = Math.min(d, 1 - d) / width;
  return u < 1 ? 0.5 + 0.5 * cos(PI * u) : 0;
}

// The same contact frames drive the body, tool and debris.
export const impacts = {
  woodcutting: [0.68],
  mining: [0.68],
  fishing: [0.74],
  smithing: [0.37, 0.68],
  crafting: [0.28, 0.48, 0.68],
  township: [0.34, 0.62],
  fletching: [0.25, 0.58],
  firemaking: [0.64],
  cooking: [0.37, 0.66],
  herblore: [0.44, 0.69],
  runecrafting: [0.56],
  summoning: [0.56],
  prayer: [0.61],
  thieving: [0.79],
};

function swing(mode, p) {
  const spacing = mode === 'crafting' ? 0.2 : 0.28;
  let rise = 0,
    tap = 0;
  for (const peak of impacts[mode]) {
    rise += beat(p, peak - 0.48 * spacing, spacing * 0.46);
    tap += beat(p, peak, 0.24 * spacing);
  }
  return { rise, tap };
}

// Position a rigid grip between both shoulders. Constrain the whole shaft
// to the intersection of both arm spans so neither palm can slide off it.
const pickBase = new T.Vector3(),
  pickSpan = new T.Vector3();
const shoulderR = new T.Vector3(),
  shoulderL = new T.Vector3(),
  correction = new T.Vector3();
function mine(h, raise, impact) {
  const spine = h.torsoGroup;
  function joint(out, arm) {
    return out.copy(arm.position).applyQuaternion(spine.quaternion).add(spine.position).add(h.step.position);
  }
  joint(shoulderR, h.rightArmPivot);
  joint(shoulderL, h.leftArmPivot);
  const pitch = -0.46 - 0.328 * raise + 0.43 * impact;
  const yaw = -0.32 + 0.082 * impact - 0.075 * raise;
  pickSpan.set(0, 0, 0.302 + 0.059 * raise).applyEuler(angle.set(pitch, yaw, 0, 'XYZ'));
  // Each arm describes a sphere of reachable points for the rear grip.
  shoulderL.sub(pickSpan);
  pickBase.lerpVectors(shoulderR, shoulderL, 0.5);
  pickBase.x += 0.026;
  pickBase.y += -0.059 + 0.142 * raise - 0.045 * impact;
  pickBase.z += 0.318 + 0.11 * raise - 0.041 * impact;
  for (let i = 0; i < 3; i++) {
    for (const origin of [shoulderR, shoulderL]) {
      correction.subVectors(pickBase, origin);
      if (correction.lengthSq() > 0.607 ** 2) pickBase.copy(origin).add(correction.setLength(0.607));
    }
  }
  for (const side of ['right', 'left']) {
    if (side === 'left') pickBase.add(pickSpan);
    reach(h, side, pickBase.x, pickBase.y, pickBase.z);
    h[side + 'Wrist'].quaternion.multiply(inverse.setFromEuler(angle.set(pitch, yaw, 0, 'XYZ')));
  }
}

export function skillMotion(hero, t, phase, mode) {
  const p = phase % 1,
    a = 2 * PI * p;
  const wave = sin(a),
    rock = cos(a),
    breath = 0.022 * sin(2.4 * t);
  const gather = mode === 'woodcutting' || mode === 'mining';
  const lift = beat(p, gather ? 0.48 : 0.73, gather ? 0.2 : 0.29),
    hit = beat(p, gather ? 0.68 : 0.99, 0.12);
  // Positive bend and elbow flexion point forward along local +Z.
  function body(bend, yaw, look, flex, shift = 0, stride = 0) {
    hero.torsoGroup.rotation.set(bend + breath, yaw, -shift * 0.56);
    hero.headGroup.rotation.set(look - bend * 0.42, -yaw * 0.63 + breath, shift * 0.3);
    hero.leftLeg.rotation.set(-flex - stride, 0, -0.09);
    hero.rightLeg.rotation.set(-flex + stride, 0, 0.09);
    hero.leftKnee.rotation.x = 2 * flex;
    hero.rightKnee.rotation.x = 2 * flex;
    hero.step.position.set(shift, 0.72 * (cos(flex) - 1), stride * 0.27);
  }
  function right(raise, flex, wrist, open = 0, roll = 0) {
    hero.rightArmPivot.rotation.set(-raise, 0, open);
    hero.rightElbow.rotation.x = -flex;
    hero.rightWrist.rotation.set(wrist, roll, 0);
  }
  function left(raise, flex, open = 0) {
    hero.leftArmPivot.rotation.set(-raise, 0, -open);
    hero.leftElbow.rotation.x = -flex;
    hero.leftWrist.rotation.x = 0.35 * flex;
  }
  switch (mode) {
    case 'woodcutting':
      body(
        0.16 + 0.24 * hit - 0.1 * lift,
        0.48 * lift - 0.28 * hit,
        0.1,
        0.21 + 0.19 * hit,
        0.1 * (lift - hit),
        0.18,
      );
      right(
        0.82 + 0.92 * lift - 0.29 * hit,
        0.49 + 0.32 * lift - 0.39 * hit,
        0.95 + 0.25 * lift - 0.42 * hit,
        -0.14 + 0.39 * lift,
        -0.11 * hit,
      );
      left(0.58 + 0.37 * lift, 0.54 - 0.34 * hit, -0.32);
      break;
    case 'mining': {
      const raise = T.MathUtils.smoothstep(p, 0.19, 0.48) * (1 - T.MathUtils.smoothstep(p, 0.48, 0.68));
      const impact = T.MathUtils.smoothstep(p, 0.48, 0.68) * (1 - T.MathUtils.smoothstep(p, 0.69, 0.96));
      body(
        0.235 - 0.36 * raise + 0.325 * impact,
        0.07 * (raise - impact),
        0.18 - 0.12 * raise,
        0.22 + 0.28 * impact - 0.08 * raise,
        0.026 * (raise - impact),
        0.17,
      );
      mine(hero, raise, impact);
      break;
    }
    case 'smithing':
    case 'crafting':
    case 'township': {
      const { rise: upswing, tap } = swing(mode, p);
      body(
        (mode === 'smithing' ? 0.4 : 0.29) + 0.08 * tap - 0.06 * upswing,
        0.055 * wave,
        0.31 + 0.055 * tap,
        0.2 + 0.1 * tap,
        0.045 * wave,
      );
      benchPose(hero, mode, p, T.MathUtils.smoothstep(p, 0.75, 0.99));
      break;
    }
    case 'fishing': {
      const reel = beat(p, 0.86, 0.17);
      body(0.2 - 0.34 * reel, 0.13 * wave, 0.18 - 0.18 * reel, 0.18 + 0.11 * reel, -0.05 * reel, 0.12);
      right(0.47 + 0.45 * reel, 0.69 + 0.24 * reel + breath, 0.93 - 0.13 * reel, -0.21);
      left(0.31 + 0.25 * reel, 0.96 + 0.25 * sin(a * 4) * reel, -0.42);
      break;
    }
    case 'firemaking':
      body(0.46 + 0.22 * rock, 0.15 * wave, 0.45, 0.54 + 0.21 * rock, 0.08 * wave);
      right(0.62 + 0.32 * wave, 0.45 - 0.29 * wave, 0.82, -0.46);
      left(0.62 - 0.32 * wave, 0.45 + 0.29 * wave, -0.46);
      break;
    case 'cooking':
      body(0.34 + 0.06 * rock, -0.08 + 0.06 * wave, 0.21, 0.16 + 0.07 * rock, 0.04 * wave);
      reach(
        hero,
        'right',
        0.23 + 0.08 * sin(2 * a),
        1.51 + 0.06 * cos(2 * a),
        0.67 + 0.07 * cos(2 * a),
        -0.1 + 0.13 * cos(2 * a),
        -0.41 + 0.24 * sin(2 * a),
      );
      reach(hero, 'left', -0.34, 1.16 + 0.13 * wave, 0.57);
      break;
    case 'herblore':
      body(0.24 - 0.2 * lift, 0.17 * wave, 0.21 - 0.34 * lift, 0.17, 0.04 * wave);
      right(0.5 + 0.42 * lift, 0.87 + 0.54 * lift, 0.9 - 0.71 * lift, -0.22, 0.43 * sin(3 * a) * lift);
      left(0.72, 0.59 + 0.18 * rock, -0.34);
      break;
    case 'fletching': {
      const carve = sin(a * 3);
      body(0.4 - 0.18 * lift, -0.08 * carve, 0.31, 0.24, 0.038 * carve);
      benchPose(hero, mode, p, T.MathUtils.smoothstep(p, 0.75, 0.99));
      break;
    }
    case 'thieving': {
      const reach = beat(p, 0.72, 0.27);
      body(0.29 + 0.23 * reach, -0.46 * reach, 0.08, 0.4 + 0.12 * reach, 0.11 * reach, 0.18 * reach);
      hero.headGroup.rotation.y += 0.52 * wave * (1 - reach);
      right(0.53 + 1.45 * reach, 0.89 - 0.81 * reach, 0.77, -0.29);
      left(0.18 - 0.66 * reach, 0.31, 0.24);
      break;
    }
    case 'astrology':
      body(-0.04, 0.15 * wave, -0.35 + 0.11 * rock, 0.13, 0.032 * wave);
      hero.headGroup.rotation.y = 0.11 * wave;
      reach(hero, 'right', 0.21 + 0.12 * wave, 1.82 - 0.035 * rock, 0.28, -0.42 + 0.13 * rock, 0.22 * wave);
      reach(hero, 'left', -0.37, 1.21 + 0.07 * rock, 0.44);
      break;
    case 'runecrafting':
      body(0.18 - 0.21 * lift, 0.16 * wave, 0.24 - 0.28 * lift, 0.26 - 0.19 * lift);
      right(0.98 + lift, 0.46 - 0.34 * hit, 0.66, 0.11 + 0.38 * wave);
      left(0.98 + lift, 0.46 - 0.34 * hit, 0.11 - 0.38 * wave);
      break;
    case 'summoning':
      body(0.08 + 0.17 * rock, 0.21 * wave, -0.13 + 0.18 * rock, 0.22 + 0.17 * rock);
      right(1.48 - 0.94 * rock, 0.43 + 0.28 * wave, 0.73, 0.24 - 0.54 * rock);
      left(1.48 - 0.94 * rock, 0.43 - 0.28 * wave, 0.24 - 0.54 * rock);
      break;
    case 'prayer':
      body(0.29 * rock, 0.09 * wave, -0.12 + 0.27 * rock, 0.28 + 0.19 * rock);
      right(1.22 - 0.78 * rock, 0.57 + 0.31 * rock, 0.63, -0.13 - 0.53 * rock);
      left(1.22 - 0.78 * rock, 0.57 + 0.31 * rock, -0.13 - 0.53 * rock);
      break;
    case 'agility': {
      const jump = Math.max(0, 1 - ((p - 0.51) / 0.38) ** 2);
      const stride = 0.43 * sin(4 * a);
      body(0.14 + 0.17 * jump, 0.14 * wave, 0.08, 0.12 + 0.36 * jump, stride * 0.09, stride);
      hero.step.position.y += 0.76 * jump;
      hero.leftKnee.rotation.x += 0.45 * Math.max(0, stride);
      hero.rightKnee.rotation.x += 0.45 * Math.max(0, -stride);
      left(0.37 + stride, 0.91, 0.17 * jump);
      right(0.37 - stride, 0.91, 0.68, 0.17 * jump);
      break;
    }
    case 'farming': {
      const bend = beat(p, 0.53, 0.35);
      body(0.18 + 0.73 * bend, 0.17 * wave, 0.17 + 0.26 * bend, 0.16 + 0.86 * bend, 0.08 * wave);
      reach(
        hero,
        'right',
        0.34,
        1.1 - 0.55 * bend,
        0.39 + 0.13 * bend,
        0.33 + 0.31 * bend,
        -0.24 + 0.19 * wave,
      );
      reach(hero, 'left', -0.2, 1.16 - 0.75 * bend, 0.43 + 0.21 * bend);
      break;
    }
    default:
      return false;
  }
  return true;
}

export function benchPose(h, mode, p, lift) {
  if (mode === 'fletching') {
    const stroke = 6 * PI * p,
      carve = sin(stroke) * (1 - lift);
    const reset = Math.max(0, -cos(stroke)) * (1 - lift);
    reach(h, 'left', -0.23, 0.98 + 0.48 * lift, 0.49);
    reach(
      h,
      'right',
      0.336 + 0.092 * carve + 0.19 * lift,
      1.19 + 0.075 * reset,
      0.38 - 0.08 * lift,
      0.29 - 0.21 * reset - 0.56 * lift,
      -0.84 + 0.18 * carve + 1.17 * lift,
      -0.3,
    );
  } else if (mode === 'smithing' || mode === 'crafting' || mode === 'township') {
    const { rise, tap } = swing(mode, p);
    const forge = mode === 'smithing',
      y = forge ? 0.84 : 1.15;
    const raise = (1 - tap) * 0.17 + rise * (forge ? 0.87 : 0.48) + lift * 0.32;
    reach(h, 'left', -0.31, y + (1.5 - y) * lift, (forge ? 0.56 : 0.59) - 0.12 * lift);
    reach(
      h,
      'right',
      0.37 + 0.15 * raise,
      y + 0.21 + 0.3 * raise,
      0.39 - 0.18 * raise,
      -raise,
      -0.73 + 0.26 * raise + lift * 0.76,
    );
  }
}
