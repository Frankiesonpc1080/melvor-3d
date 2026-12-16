const { sin, cos, PI } = Math;

// Circular bell keeps the follow-through continuous across an action boundary.
function beat(p, peak, width) {
  const d = Math.abs(p - peak);
  const u = Math.min(d, 1 - d) / width;
  return u < 1 ? 0.5 + 0.5 * cos(PI * u) : 0;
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
    case 'woodcutting':
      body(
        0.16 + 0.24 * hit - 0.1 * lift,
        0.48 * lift - 0.56 * hit,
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
        -0.32 * hit,
      );
      left(0.58 + 0.37 * lift, 0.54 - 0.34 * hit, -0.32);
      break;
    case 'mining':
      body(
        0.34 + 0.28 * hit - 0.38 * lift,
        0.23 * (lift - hit),
        0.38,
        0.28 + 0.34 * hit - 0.15 * lift,
        -0.07 * hit,
        0.13,
      );
      right(0.6 + 1.79 * lift - 0.21 * hit, 0.27 + 0.44 * lift, 0.86 + 0.41 * lift, 0.17 - 0.27 * hit);
      left(0.48 - 0.61 * hit, 0.44 + 0.39 * lift, 0.32 * hit);
      break;
    case 'smithing':
    case 'crafting': {
      const forge = mode === 'smithing',
        force = forge ? 1 : 0.55;
      const taps = (p * (forge ? 2 : 3)) % 1,
        upswing = beat(taps, 0.64, 0.34) * force,
        tap = beat(taps, 0, 0.18) * force;
      body(
        0.28 + 0.18 * tap - 0.12 * upswing,
        0.14 * wave,
        0.31 + 0.055 * tap,
        0.22 + 0.12 * tap,
        0.045 * wave,
      );
      right(
        0.72 + upswing - 0.29 * tap,
        0.49 + 0.46 * upswing - 0.36 * tap,
        0.83 + 0.3 * tap,
        -0.18 + 0.11 * upswing,
        0.14 * wave,
      );
      left(0.81 - 0.09 * tap, 0.32 + 0.18 * wave, -0.41);
      break;
    }
    case 'fishing': {
      const reel = beat(p, 0.89, 0.21);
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
      body(0.27 + 0.08 * rock, 0.19 * wave, 0.31, 0.18 + 0.1 * rock, 0.04 * wave);
      right(0.85 + 0.24 * rock, 0.51 - 0.18 * rock, 1.02, -0.27 + 0.28 * wave, 0.26 * wave);
      left(0.63, 0.46 + breath, -0.12);
      break;
    case 'herblore':
      body(0.24 - 0.2 * lift, 0.17 * wave, 0.21 - 0.34 * lift, 0.17, 0.04 * wave);
      right(0.5 + 0.42 * lift, 0.87 + 0.54 * lift, 0.9 - 0.71 * lift, -0.22, 0.43 * sin(3 * a) * lift);
      left(0.72, 0.59 + 0.18 * rock, -0.34);
      break;
    case 'fletching':
      body(0.19, 0.32 * wave, 0.24, 0.16, -0.08 * wave, 0.11);
      right(0.71 + 0.17 * rock, 0.54 + 0.47 * wave, 1.09, -0.38, 0.24 * rock);
      left(0.84 - 0.22 * wave, 0.45 - 0.18 * wave, -0.33);
      break;
    case 'thieving': {
      const reach = beat(p, 0.72, 0.27);
      body(0.29 + 0.23 * reach, -0.46 * reach, 0.08, 0.4 + 0.12 * reach, 0.11 * reach, 0.18 * reach);
      hero.headGroup.rotation.y += 0.52 * wave * (1 - reach);
      right(0.41 + 1.16 * reach, 1.01 - 0.93 * reach, 0.77, -0.3);
      left(0.18 - 0.66 * reach, 0.31, 0.24);
      break;
    }
    case 'astrology':
      body(-0.12, 0.41 * wave, -0.53 + 0.12 * rock, 0.13, 0.043 * wave);
      right(1.28 + 0.19 * rock, 0.88, 0.63, -0.59);
      left(1.31 + 0.19 * rock, 0.91, -0.52);
      break;
    case 'runecrafting':
      body(0.18 - 0.21 * lift, 0.16 * wave, 0.24 - 0.28 * lift, 0.26 - 0.19 * lift);
      right(0.98 + lift, 0.46 - 0.34 * hit, 0.66, 0.11 + 0.38 * wave);
      left(0.98 + lift, 0.46 - 0.34 * hit, 0.11 - 0.38 * wave);
      break;
    case 'summoning':
      body(.08+.17*rock,.21*wave,-.13+.18*rock,.22+.17*rock);
      right(1.48-.94*rock,.43+.28*wave,.73,.24-.54*rock);
      left(1.48-.94*rock,.43-.28*wave,.24-.54*rock);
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
    case 'farming':
      body(0.45 + 0.29 * rock, 0.28 * wave, 0.42, 0.61 + 0.24 * rock, 0.14 * wave);
      right(0.85 + 0.33 * rock, 0.44 - 0.21 * rock, 0.79, -0.26);
      left(0.45, 0.62, -0.18);
      break;
    case 'township':
      body(0.08, 0.36 * wave, 0.11, 0.15, 0.04 * rock);
      right(0.64 + 0.71 * lift, 0.38, 0.51, 0.49 * wave);
      left(0.53, 0.97, -0.24);
      break;
    default:
      return false;
  }
  return true;
}
