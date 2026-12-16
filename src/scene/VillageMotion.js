const { sin, cos, max } = Math;
// Stride length, knee lift, arm swing, forward lean, weight shift, idle glance.
const gait = {
  firemaking: [0.49, 0.64, 0.35, 0.18, 0.092, 0.18],
  fletching: [0.56, 0.49, 0.31, 0.07, 0.06, 0.35],
  runecrafting: [0.43, 0.36, 0.33, -0.02, 0.052, 0.3],
  summoning: [0.46, 0.58, 0.26, 0.03, 0.087, 0.47],
  combat: [0.63, 0.58, 0.54, 0.08, 0.063, 0.52],
  shop: [0.53, 0.54, 0.5, 0.06, 0.075, 0.44],
  bank: [0.39, 0.33, 0.21, 0.02, 0.034, 0.21],
  thieving: [0.47, 0.72, 0.27, 0.28, 0.036, 0.69],
  fishing: [0.49, 0.51, 0.3, 0.11, 0.115, 0.34],
  cooking: [0.48, 0.62, 0.24, 0.1, 0.067, 0.29],
  smithing: [0.59, 0.45, 0.48, 0.14, 0.12, 0.19],
  crafting: [0.42, 0.42, 0.23, 0.08, 0.06, 0.32],
  farming: [0.54, 0.72, 0.38, 0.13, 0.082, 0.26],
  herblore: [0.43, 0.51, 0.24, 0.05, 0.051, 0.28],
  astrology: [0.38, 0.46, 0.34, -0.04, 0.08, 0.37],
  prayer: [0.32, 0.31, 0.13, 0, 0.034, 0.16],
  township: [0.57, 0.54, 0.49, 0.04, 0.052, 0.57],
  agility: [0.68, 0.98, 0.7, 0.18, 0.058, 0.41],
};

export function villageMotion(rig, skill, t, walk, stride, work) {
  const [step, knee, swing, lean, sway, look] = gait[skill] || gait.shop;
  const foot = sin(stride) * walk,
    pass = cos(stride) * walk;
  const breath = sin(t * (1.4 + knee)),
    slow = sin(0.81 * t),
    w = work * (1 - walk),
    rest = 1 - walk;
  const scan = look * slow * rest;
  let bend = 0.035 * breath,
    turn = 0,
    tilt = 0,
    nod = 0.053 * breath,
    glance = scan;
  let left = 0.04 * breath,
    right = 0.03 * slow,
    openL = 0,
    openR = 0,
    squat = 0;
  switch (skill) {
    case 'shop': // beckon and present the counter
      right += 2.03 * w;
      openR = 0.48 * w + 0.35 * w * sin(t * 6);
      left += 0.47 * rest;
      openL = 0.28 * w;
      turn = -0.22 * w;
      tilt = 0.057 * slow;
      break;
    case 'bank':
      nod += 0.12 * rest + 0.22 * w;
      left += 0.54 * rest;
      right += w * (0.57 + 0.22 * sin(t * 5));
      openR = -0.36 * w;
      openL = -0.26 * rest;
      turn = 0.13 * w * slow;
      break;
    case 'thieving':
      squat = 0.32 * rest + 0.14 * w;
      bend += 0.21 * rest;
      glance += 0.25 * sin(t * 3) * w;
      right += w * (0.81 + 0.32 * slow);
      left -= 0.31 * w;
      turn = -0.42 * w;
      break;
    case 'fishing': {
      const pull = max(0, sin(2 * t)) ** 3 * w;
      bend += 0.12 * rest - 0.31 * pull;
      tilt = 0.05 * slow;
      nod += 0.2 * rest;
      right += 0.46 * rest + 0.78 * pull;
      left += w * 0.77;
      openL = -0.48 * w;
      squat = 0.17 * pull;
      break;
    }
    case 'cooking':
      right += w * (0.72 + 0.24 * sin(3 * t));
      openR = -0.18 * w + 0.32 * w * cos(3 * t);
      left += 0.68 * rest;
      openL = -0.27 * rest;
      nod += 0.3 * w;
      turn = 0.14 * sin(3 * t) * w;
      break;
    case 'smithing': {
      const hammer = (0.5 + 0.5 * cos(4 * t)) ** 2 * w;
      right += 0.36 * w + 1.61 * hammer;
      left += 0.71 * w;
      openL = -0.22 * w;
      bend += 0.32 * w - 0.35 * hammer;
      turn = 0.26 * hammer - 0.14 * w;
      nod += 0.21 * rest;
      squat = 0.25 * (w - hammer);
      break;
    }
    case 'crafting':
      left += 0.88 * rest;
      openL = -0.38 * rest;
      right += 0.62 * w + 0.12 * w * sin(8 * t);
      openR = -0.46 * w;
      nod += 0.22 * rest;
      tilt = -0.09 * slow;
      break;
    case 'farming':
      squat = 0.52 * w * (1 + 0.37 * slow);
      bend += 0.54 * w;
      nod += 0.23 * rest;
      left += 0.19 * w;
      right += 0.29 * w * cos(2 * t);
      turn = 0.32 * w * slow;
      break;
    case 'herblore':
      nod += 0.13 * rest - 0.32 * w;
      glance += 0.21 * w;
      right += 1.14 * w;
      openR = w * (-0.31 + 0.19 * sin(5 * t));
      left += 0.66 * w;
      openL = -0.18 * w;
      break;
    case 'astrology':
      nod -= 0.32 * rest + 0.21 * w;
      turn = 0.38 * w * slow;
      right += 1.75 * w;
      openR = 0.27 * w * slow;
      left += 0.29 * rest;
      break;
    case 'prayer':
      bend += 0.32 * w * (0.6 + 0.4 * slow);
      nod += 0.15 * rest;
      left += 0.87 * rest;
      right += 0.58 * rest;
      openL = openR = -0.56 * rest;
      break;
    case 'township':
      left += 1.32 * w;
      openL = w * (0.64 + 0.52 * slow);
      turn = -0.41 * w;
      glance -= 0.24 * w;
      right += 0.26 * rest;
      nod += 0.12 * w * sin(4 * t);
      break;
    case 'firemaking':
      squat = 0.44 * w;
      bend += 0.38 * w;
      nod += 0.26 * rest;
      left += w * (0.54 + 0.29 * sin(4 * t));
      right += w * (0.28 - 0.29 * sin(4 * t));
      openL = openR = -0.29 * w;
      break;
    case 'fletching':
      turn = 0.41 * w;
      nod += 0.13 * rest;
      left += 0.8 * rest;
      right += w * (0.37 + 0.4 * slow);
      openL = -0.36 * rest;
      openR = -0.25 * w;
      glance -= 0.3 * w;
      break;
    case 'runecrafting':
      right += 1.24 * w;
      openR = 0.44 * w * sin(2 * t);
      left += 0.75 * w;
      nod -= 0.21 * rest * cos(2 * t);
      turn = 0.18 * rest * slow;
      break;
    case 'summoning':
      right += w * (1.26 - 0.68 * slow);
      left += w * (1.53 - 0.68 * slow);
      openL = openR = 0.41 * w;
      nod -= 0.16 * rest;
      tilt = 0.07 * sin(2 * t);
      break;
    case 'combat':
      turn = -0.27 * rest;
      glance += 0.23 * rest;
      right += 1.79 * w;
      openR = 0.73 * w;
      left += 0.45 * rest;
      openL = -0.41 * rest;
      nod += 0.19 * w * max(0, sin(3 * t));
      break;
    case 'agility':
      right += w * (1.24 + sin(3 * t));
      left += w * (1.24 - sin(3 * t));
      openL = openR = 0.48 * w;
      squat = 0.23 * w * (1 + cos(3 * t));
      tilt = 0.11 * slow * w;
      break;
  }
  const flex = 0.045 + squat + walk * lean * 0.41;
  rig.hips.position.y = 0.62 + 0.62 * (cos(flex) - 1) + 0.052 * foot * foot;
  rig.hips.rotation.set(0, 0.12 * foot, sway * pass);
  rig.leftLeg.rotation.set(-flex + step * foot, 0, -0.055);
  rig.rightLeg.rotation.set(-flex - step * foot, 0, 0.055);
  rig.leftKnee.rotation.set(2 * flex + knee * max(0, -pass), 0, 0);
  rig.rightKnee.rotation.set(2 * flex + knee * max(0, pass), 0, 0);
  rig.torso.rotation.set(bend + lean * walk, turn - 0.27 * foot, tilt * rest - sway * pass * 0.7);
  rig.head.rotation.set(nod - bend * 0.32 - lean * walk * 0.3, glance + 0.13 * foot, -tilt * 0.64 * rest);
  rig.left.rotation.set(-left - swing * foot, 0, -openL - 0.06 * walk);
  rig.right.rotation.set(-right + swing * foot + 0.31 * walk, 0, openR + 0.06 * walk);
}
