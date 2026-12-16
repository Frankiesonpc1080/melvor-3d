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
  woodcutting: [0.58],
  mining: [0.68, 0.285],
  fishing: [0.27, 0.74],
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
function twoHandSwing(h, raise, impact, release, axe) {
  const spine = h.torsoGroup;
  function joint(out, arm) {
    return out.copy(arm.position).applyQuaternion(spine.quaternion).add(spine.position).add(h.step.position);
  }
  joint(shoulderR, h.rightArmPivot);
  joint(shoulderL, h.leftArmPivot);
  const pitch = axe
    ? -0.22 - 0.83 * raise + 0.486 * impact + 0.113 * release
    : -0.46 - 0.776 * raise + 0.43 * impact + 0.062 * release;
  const yaw = axe
    ? -0.085 + 0.466 * raise + 0.21 * impact - 0.176 * release
    : -0.32 + 0.082 * impact - 0.164 * raise;
  pickSpan
    .set(0, 0, axe ? 0.265 + 0.148 * raise : 0.295 + 0.111 * raise)
    .applyEuler(angle.set(pitch, yaw, 0, 'XYZ'));
  // Each arm describes a sphere of reachable points for the rear grip.
  shoulderL.sub(pickSpan);
  pickBase.lerpVectors(shoulderR, shoulderL, 0.5);
  pickBase.x += axe ? 0.036 + 0.091 * raise : 0.026;
  pickBase.y += axe ? -0.118 + 0.235 * raise - 0.04 * impact : -0.059 + 0.55 * raise ** 2 - 0.045 * impact;
  pickBase.z += 0.318 + (axe ? 0.117 : 0.193) * raise - 0.041 * impact;
  for (let i = 0; i < 6; i++) {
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
  const lift = beat(p, 0.73, 0.29),
    hit = beat(p, 0.99, 0.12);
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
    case 'woodcutting': {
      const smooth = T.MathUtils.smoothstep;
      const wind = smooth(p, 0.04, 0.42) * (1 - smooth(p, 0.44, 0.56));
      const strike = smooth(p, 0.44, 0.58) * (1 - smooth(p, 0.62, 0.90));
      const recoil = beat(p, 0.66, 0.14);
      const bend = 0.12 - 0.30 * wind + 0.34 * strike + 0.05 * recoil;
      const twist = 0.58 * wind - 0.34 * strike - 0.10 * recoil;
      const crouch = 0.16 + 0.24 * strike - 0.08 * wind + 0.06 * recoil;
      const shift = 0.09 * wind - 0.06 * strike;
      body(bend, twist, 0.14 - 0.16 * wind + 0.08 * strike, crouch, shift, 0.16);
      hero.headGroup.rotation.y -= 0.45 * twist;

      hero.rightArmPivot.rotation.set(
        -0.95 - 1.40 * wind + 0.42 * strike - 0.12 * recoil,
        0.18 * wind - 0.22 * strike,
        0.34 * wind - 0.26 * strike,
      );
      hero.rightElbow.rotation.x = -0.45 - 0.50 * wind + 0.32 * strike;
      hero.rightWrist.rotation.set(
        0.18 - 0.48 * wind + 0.62 * strike,
        0.12 * wind - 0.16 * strike,
        -0.18 * wind + 0.14 * strike,
      );

      hero.leftArmPivot.rotation.set(
        -0.88 - 1.25 * wind + 0.38 * strike - 0.10 * recoil,
        -0.28 - 0.16 * wind + 0.24 * strike,
        0.42 - 0.14 * wind + 0.12 * strike,
      );
      hero.leftElbow.rotation.x = -0.58 - 0.42 * wind + 0.28 * strike;
      hero.leftWrist.rotation.x = 0.25 + 0.20 * strike;
      break;
    }
    case 'mining': {
      // Open the notch, draw back and drive the full stroke. Let the knees
      // absorb the blow before the shoulders pull the tool out of the cut.
      const axe = false;
      const first = p < 0.39;
      const q = first ? p / 0.39 : (p - 0.39) / 0.61;
      const strike = ((first ? 0.285 : 0.68) - (first ? 0 : 0.39)) / (first ? 0.39 : 0.61);
      const smooth = T.MathUtils.smoothstep;
      const drop = smooth(q, strike - 0.218, strike);
      const contact = drop * (1 - smooth(q, strike + 0.033, first ? 1 : 0.84));
      const spring = beat(q, strike + 0.142, 0.077);
      const wind = smooth(q, 0, strike - 0.17) * (1 - drop) * (first ? 0.68 : 1) + 0.16 * spring;
      // Hips lead the shoulders. Transfer weight through the front foot,
      // then let the hips settle before the tool comes free of the cut.
      const release = beat(q, strike + 0.089, 0.089);
      const drive = smooth(q, strike - 0.31, strike) * (1 - smooth(q, strike + 0.05, first ? 1 : 0.79));
      const hips = (axe ? 0.42 : 0.22) * wind - 0.19 * drive - 0.112 * release;
      const twist =
        (axe ? 0.56 : 0.21) * wind - (axe ? 0.17 : -0.015) * contact - (axe ? 0.157 : 0.059) * release;
      const bend =
        (axe ? 0.15 : 0.235) -
        (axe ? 0.27 : 0.44) * wind +
        (axe ? 0.22 : 0.325) * contact +
        (axe ? 0.041 : 0.092) * release;
      const crouch = 0.22 + (axe ? 0.21 : 0.28) * contact - 0.11 * wind + 0.086 * release + 0.044 * spring;
      body(
        bend,
        twist,
        0.17 - 0.165 * wind,
        crouch,
        (axe ? 0.082 : 0.054) * wind - (axe ? 0.041 : 0.026) * contact,
        0.18,
      );
      hero.headGroup.rotation.y -= 0.16 * twist;
      hero.headGroup.rotation.x += 0.058 * beat(q, strike + 0.065, 0.054);
      if (!axe) hero.headGroup.rotation.y += 0.265 * wind;
      hero.step.position.z += 0.044 * contact - 0.101 * wind + 0.053 * release;
      for (const side of [-1, 1]) {
        const shoulder = side > 0 ? hero.rightArmPivot : hero.leftArmPivot;
        shoulder.position.y = 0.68 + (axe ? 0.064 : 0.124) * wind;
        shoulder.position.z = (axe ? 0.029 : 0.115) * wind;
        const leg = side > 0 ? hero.rightLeg : hero.leftLeg;
        leg.position.set(side * 0.18 * cos(hips), 0.72, -side * 0.18 * sin(hips));
        leg.rotation.y = hips;
        leg.rotation.x += side * 0.21 * hips;
      }
      twoHandSwing(hero, wind, contact, release, axe);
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
      const cast = beat(p, 0.114, 0.111),
        release = beat(p, 0.216, 0.083);
      const reel = T.MathUtils.smoothstep(p, 0.69, 0.81) * (1 - T.MathUtils.smoothstep(p, 0.9, 1));
      const tug = beat(p, 0.622, 0.056) + 0.71 * beat(p, 0.701, 0.052) + 0.52 * beat(p, 0.797, 0.046);
      body(
        0.144 - 0.23 * cast + 0.163 * release - 0.258 * reel + 0.087 * tug,
        0.195 * cast - 0.121 * release + 0.063 * wave,
        0.202 - 0.18 * reel,
        0.209 + 0.125 * (release + reel),
        0.046 * (cast - reel),
        0.13,
      );
      reach(
        hero,
        'right',
        0.29 + 0.14 * cast,
        1.12 + 0.278 * cast + 0.29 * reel + 0.04 * wave,
        0.52 - 0.24 * cast + 0.121 * release,
        -0.082 - 0.76 * cast + 0.27 * release + 0.174 * tug - 0.433 * reel,
        -0.136 - 0.161 * cast,
      );
      const spin = sin(12 * a) * reel;
      reach(
        hero,
        'left',
        0.01 - 0.24 * reel,
        1.095 + 0.11 * spin + 0.21 * cast + 0.18 * reel,
        0.53 + 0.08 * cos(12 * a) * reel,
        0.395,
      );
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
      const inspect = T.MathUtils.smoothstep(p, 0.735, 0.969);
      const cut = beat(p, 0.25, 0.144) + beat(p, 0.58, 0.155);
      const draw = sin(6 * PI * p) * (1 - inspect);
      body(
        0.192 + 0.171 * cut - 0.164 * inspect,
        0.151 * draw + 0.164 * inspect,
        0.168 + 0.083 * cut - 0.144 * inspect,
        0.159 + 0.162 * cut,
        0.064 * draw - 0.061 * inspect,
        0.129 - 0.09 * inspect,
      );
      hero.headGroup.rotation.y += 0.113 * draw - 0.274 * inspect;
      hero.headGroup.rotation.z -= 0.202 * inspect;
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
      const plant = hero.farm?.plant ?? true;
      const height = plant ? 0 : Math.floor((hero.farm.plotIdx ?? 0) / 2);
      const { smoothstep: ease } = T.MathUtils;
      const impact = hero.skillImpact ?? (plant ? 0.58 : 0.5);
      const load = ease(p, 0.076, impact - 0.078) - ease(p, impact + 0.058, 0.926);
      const take = ease(p, impact - 0.217, impact) - ease(p, impact + 0.058, 0.834);
      const press = beat(p, impact, 0.094);
      const tug = beat(p, impact + 0.156, 0.149);
      const dip = load * (plant ? 0.812 : 0.737 - 0.237 * height);
      body(
        0.093 + dip * 0.474 + 0.029 * press - 0.128 * tug,
        0.178 * wave + 0.16 * take,
        0.067 + 0.153 * load - 0.147 * tug,
        0.139 + 1.165 * dip + 0.05 * press,
        0.06 * wave + 0.076 * take,
        0.135 * load,
      );
      hero.headGroup.rotation.y += 0.213 * wave;
      hero.headGroup.rotation.x -= 0.142 * load;
      hero.headGroup.rotation.z -= 0.166 * tug;
      // The trowel parts the soil, turns it over, then pats the seed down.
      // On harvest, the hands close around the crop at the height of the bed.
      const offer = plant ? take : ease(p, impact - 0.095, impact + 0.165);
      if (plant) {
        reach(
          hero,
          'right',
          0.347 - 0.112 * take + 0.109 * tug,
          1.139 - 0.343 * load - 0.184 * press + 0.196 * tug,
          0.34 + 0.045 * take,
          0.094 + 0.342 * load + 0.162 * press - 0.13 * tug,
          -0.23 - 0.094 * take,
          0.589 * tug,
        );
      } else {
        reach(
          hero,
          'right',
          0.437 - 0.272 * take - 0.156 * offer * (1 - take),
          1.062 + (0.295 * height - 0.563) * take + 0.156 * tug,
          0.331 + 0.361 * take + 0.146 * offer * (1 - take),
          0.349 * take,
          -0.398 * take,
        );
      }
      reach(
        hero,
        'left',
        -0.211 + 0.091 * take - 0.048 * offer * (1 - take),
        1.112 - 0.168 * load + (0.314 * height - 0.518) * take + 0.142 * tug + 0.119 * offer * (1 - take),
        0.438 + 0.286 * take + 0.103 * tug,
        -0.173 * take,
        0.313 * take,
      );
      break;
    }
    default:
      return false;
  }
  return true;
}

export function benchPose(h, mode, p, lift) {
  if (mode === 'fletching') {
    const { smoothstep: ease } = T.MathUtils;
    const contact = (beat(p, 0.25, 0.137) + beat(p, 0.58, 0.147)) * (1 - lift);
    const draw = (ease(p, 0.138, 0.299) - ease(p, 0.311, 0.456) + ease(p, 0.473, 0.645)) * (1 - lift);
    reach(
      h,
      'left',
      -0.23 + 0.036 * contact,
      0.961 + 0.516 * lift,
      0.502 - 0.057 * lift,
      -0.177 * lift,
      0.26 * lift,
      -0.17 * lift,
    );
    reach(
      h,
      'right',
      0.283 + 0.213 * draw + 0.246 * lift,
      1.387 - 0.191 * contact - 0.234 * lift,
      0.26 + 0.045 * contact + 0.027 * lift,
      0.149 + 0.103 * contact - 0.455 * lift,
      -0.467 + 0.031 * draw + 0.751 * lift,
      -0.127 - 0.221 * contact + 0.092 * draw,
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
