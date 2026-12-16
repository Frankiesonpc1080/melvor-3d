// The lane faces north. Keep player movement on the local rig so the
// navigation target and multiplayer position remain at the start line.
import { detail } from './Art.js';
import { reach } from './SkillMotion.js';

const { sin, cos, PI, abs, min, max } = Math;
const clamp = (x) => min(1, max(0, x));
const oak = 0x744434,
  straw = 0xffcf71,
  brass = 0xe99a38,
  pine = 0x2d8268,
  snow = 0xfff2cf;

// The forest bank rises to .275 at the far landing. Lift the deck, not
// the station itself, since its attendant patrols on the grass beside it.
const riser = 0.24;
const pivot = 3.43, swingRadius = pivot - 0.849;
export const agilityFloor = 0.05 + riser + 0.124;
export function agilityHeight(x, z) {
  if (abs(x + 26.5) <= 1.28 && abs(z + 4) <= 3.285) return agilityFloor;
  if (abs(x + 26.5) <= 0.91 && z > -0.715 && z < -0.37) return 0.23;
}

function foundation(add) {
  add('box', 0x563632, 0, 0.109, 0, 2.53, 0.258, 6.49);
  add('box', oak, 0, 0.067, 3.452, 1.82, 0.174, 0.355);
  add('box', 0xe2a464, 0, 0.161, 3.452, 1.85, 0.038, 0.36);
  // The empty lane is a practice track until the player installs an obstacle.
  add('box', 0x996045, 0, riser + 0.036, 0, 2.32, 0.094, 3.73);
  for (let i = -3; i <= 3; i++)
    add('box', snow, 0, riser + 0.087, i * 0.49, 0.07, 0.008, 0.245);
  for (const s of [-1, 1]) {
    add('box', 0xb77a51, s * 1.26, 0.171, 0, 0.068, 0.124, 6.51);
    for (let i = -2; i <= 2; i++) {
      add('box', oak, s * 1.285, 0.126, i * 1.51, 0.08, 0.27, 0.151);
      add('box', brass, s * 1.327, 0.183, i * 1.51, 0.016, 0.054, 0.059);
    }
  }
}

function family(id) {
  if (/cargo_net|rope_climb/.test(id)) return 'net';
  if (/climb/.test(id)) return 'stairs';
  if (/rope_swing/.test(id)) return 'swing';
  if (/monkey|tree_hang/.test(id)) return 'bars';
  if (/balance|seesaw/.test(id)) return 'beam';
  if (/crawl/.test(id)) return 'crawl';
  if (/dive|swim/.test(id)) return 'swim';
  if (/jump|trap|dragon/.test(id)) return 'jump';
  if (/raft|drift/.test(id)) return 'raft';
  if (/maze|trail|jog|dodge|boulder_move/.test(id)) return 'weave';
  return 'steps';
}

function obstacle(add, id, kind) {
  const box = (...args) => add('box', ...args);
  const post = (c, x, y, z, w, h) => add('drum', c, x, y, z, w, h, w);
  const ice = /froz|freez|ice/.test(id),
    heat = /heat|coal|lava|burn|swelter/.test(id);
  const wood = /tree|forest|log/.test(id),
    water = /water|raft|lake|river|ocean|pools/.test(id);
  const ground = ice
    ? 0x81cdda
    : heat
      ? 0xa62f21
      : water
        ? 0x29799f
        : wood
          ? 0x658844
          : /mud/.test(id)
            ? 0x865440
            : 0x66504a;
  const trim = ice
    ? 0xe2ffff
    : heat
      ? 0xffcf3e
      : water
        ? 0x64ddf0
        : wood
          ? 0x92c95a
          : /rune/.test(id)
            ? 0xbf9bff
            : straw;
  const stone = ice ? 0xb0e8f2 : wood ? 0xb27948 : /rooftop/.test(id) ? 0xbe5944 : 0x83949f;
  const sides = [-1, 1];
  box(ground, 0, 0.049, 0, 2.34, 0.098, 3.73);
  for (let i = 0; i < 24; i++) {
    const x = sin(46 * i) * 0.95,
      z = 1.68 * cos(i * 5.7);
    box(
      i % 3 ? ground : trim,
      x,
      0.101 + (i % 3) * 0.002,
      z,
      0.156 + (i % 4) * 0.05,
      0.012,
      0.042,
      0,
      0.24 * sin(i),
    );
  }
  if (kind === 'net') {
    const ropes = id === 'rope_climb' ? 3 : 7;
    for (const s of sides) {
      for (let i = 0; i < ropes; i++)
        box(straw, (i / (ropes - 1) - 0.5) * 1.74, 0.895, s * 0.89, 0.045, 0.05, 2.42, 0, 0, s * 0.711);
      for (let i = 1; i < 8; i++)
        box(i % 2 ? oak : brass, 0, 1.66 - i * 0.208, s * 0.24 * i, 1.89, 0.083, 0.089);
      for (const t of sides) {
        box(oak, t * 0.93, 0.892, s * 0.89, 0.152, 0.138, 2.48, 0, 0, s * 0.711);
        post(brass, t * 0.93, 0.193, s * 1.749, 0.247, 0.181);
      }
    }
    box(pine, 0, 1.664, 0, 2.042, 0.148, 0.198);
  } else if (kind === 'stairs') {
    for (let i = -3; i <= 3; i++) {
      const h = 0.11 + 0.367 * (4 - abs(i));
      box(stone, 0, h / 2, i * 0.51, 1.84, h, 0.509);
      box(trim, 0, h - 0.02, i * 0.51, 1.86, 0.057, 0.512);
      for (const s of sides) add('stone', stone, s * 0.94, h * 0.42, i * 0.51, 0.486, h * 0.92, 0.604);
    }
  } else if (kind === 'bars' || kind === 'swing' || kind === 'crawl') {
    const low = kind === 'crawl',
      swing = kind === 'swing',
      h = low ? 2.12 : swing ? pivot : 2.84;
    if (!swing) box(0xb97e4e, 0, 0.09, 0, 2.268, 0.068, 3.722);
    for (const s of sides) {
      box(oak, s * 0.916, h, 0, 0.14, 0.161, 3.5);
      for (const t of sides) {
        post(oak, s * 0.916, h / 2, t * 1.64, 0.166, h);
        for (const y of [0.169, h - 0.19]) post(brass, s * 0.916, y, t * 1.64, 0.218, 0.084);
      }
    }
    for (let i = -3; i <= 3; i++) {
      if (swing && i !== 0) continue;
      box(i % 2 ? trim : pine, 0, h, i * 0.509, 1.93, 0.117, 0.112);
      // Hang the grips on either side of the runner's head.
      if (kind === 'bars') for (const s of sides) {
        post(brass, s * 0.815, h - 0.229, i * 0.509, 0.055, 0.473);
        box(oak, s * 0.635, 2.385, i * 0.509, 0.421, 0.068, 0.081);
      }
    }
  } else if (kind === 'beam') {
    for (const s of sides) {
      box(oak, 0, 0.314, s * 1.38, 0.79, 0.628, 0.198);
      box(trim, 0, 0.58, s * 1.38, 0.864, 0.093, 0.239);
    }
    box(wood ? oak : stone, 0, 0.674, 0, 0.451, 0.211, 3.772);
    for (let i = -3; i <= 3; i++) box(trim, 0, 0.784, i * 0.486, 0.445, 0.012, 0.061);
  } else if (kind === 'jump') {
    const pit = /pit|gap|water|ice|lava/.test(id);
    for (const s of sides) {
      box(0xb67e4a, 0, 0.083, s * 1.371, 2.296, 0.082, 0.985);
      box(trim, 0, 0.134, s * 0.89, 2.296, 0.025, 0.088);
      if (pit) continue;
      post(oak, s * 0.932, 0.446, 0, 0.179, 0.892);
      post(brass, s * 0.932, 0.815, 0, 0.234, 0.121);
    }
    if (!pit) {
      box(pine, 0, 0.589, 0, 1.92, 0.174, 0.141);
      for (let i = -3; i <= 3; i++) box(i % 2 ? snow : trim, i * 0.226, 0.589, 0, 0.122, 0.181, 0.162);
      if (/spike|dragon/.test(id))
        for (let i = -2; i <= 2; i++) add('cone', stone, i * 0.378, 0.354, 0, 0.298, 0.536, 0.298);
    }
  } else if (kind === 'steps') {
    for (let i = -2; i <= 2; i++) {
      const x = (i % 2 ? 1 : -1) * 0.212;
      post(stone, x, 0.182, i * 0.743, 0.791, 0.277);
      post(trim, x, 0.318, i * 0.743, 0.762, 0.052);
      post(stone, x, 0.351, i * 0.743, 0.595, 0.035);
    }
  } else if (kind === 'weave') {
    for (let i = -2; i <= 2; i++) {
      const x = i % 2 ? 0.812 : -0.812;
      if (/boulder|mountain|cave/.test(id)) add('stone', stone, x, 0.492, i * 0.78, 0.891, 1.041, 0.732);
      else {
        post(oak, x, 0.474, i * 0.78, 0.208, 0.868);
        post(trim, x, 0.757, i * 0.78, 0.248, 0.128);
        add(wood ? 'cone' : 'gem', wood ? pine : trim, x, 1.058, i * 0.78, 0.466, 0.538, 0.466);
      }
    }
  }
}

export function agilityCourse(group) {
  for (const deck of group.children) deck.position.y += riser;
  detail(group, foundation).userData.interact = group.userData.interact;
  const pieces = new Map();
  let current;
  function sync(id = 'cargo_net') {
    if (current?.id === id) return;
    if (current) group.remove(...current.meshes);
    current = pieces.get(id);
    if (!id) return;
    if (!current) {
      const kind = family(id),
        meshes = [];
      function part(build) {
        const m = detail(group, build);
        m.position.y = riser;
        m.userData.interact = group.userData.interact;
        meshes.push(m);
        return m;
      }
      part((add) => obstacle(add, id, kind));
      let moving;
      if (kind === 'swing') {
        const length = swingRadius + 0.099;
        moving = part((add) => {
          for (const s of [-1, 1]) add('drum', straw, s * 0.395, -length / 2, 0, 0.049, length, 0.049);
          add('box', oak, 0, -length, 0, 1.016, 0.124, 0.442);
          add('box', pine, 0, 0.078 - length, 0, 0.954, 0.043, 0.405);
        });
        moving.position.y += pivot;
        moving.rotation.x = -Math.asin(1.64 / swingRadius);
      } else if (kind === 'raft') {
        moving = part((add) => {
          for (let i = -2; i <= 2; i++)
            add('drum', i % 2 ? oak : brass, i * 0.229, 0.086, 0, 0.232, 1.382, 0.232, 0, 0, PI / 2);
          for (const s of [-1, 1]) add('box', straw, 0, 0.209, s * 0.417, 1.164, 0.048, 0.089);
        });
      }
      current = { id, kind, meshes, moving };
      pieces.set(id, current);
    }
    for (const mesh of current.meshes) if (!mesh.parent) group.add(mesh);
  }

  function run(h, phase, act) {
    if (h.isMoving || h.mode !== 'agility') return;
    const floor = agilityFloor - h.root.position.y;
    if (act?.building) {
      // Kneel at the landing and drive two pegs before revealing the course.
      const tap = Math.max(0, 1 - (Math.min(abs(phase - 0.34), abs(phase - 0.62)) / 0.12) ** 2);
      const crouch = clamp(phase * 5) * clamp((1 - phase) * 4);
      h.step.position.y = floor - 0.21 * crouch;
      h.torsoGroup.rotation.set((0.8 + 0.18 * tap) * crouch, 0, 0);
      h.headGroup.rotation.set(-0.26 * crouch, 0, 0);
      h.leftLeg.rotation.x = h.rightLeg.rotation.x = -0.89 * crouch;
      h.leftKnee.rotation.x = h.rightKnee.rotation.x = 1.64 * crouch;
      reach(h, 'left', -0.19, floor + 0.256, 0.73);
      reach(h, 'right', 0.16, floor + 0.826 - 0.53 * tap, 0.62, -1.21 + 1.66 * tap);
      return;
    }
    if (!current || (act?.obsId && current.id !== act.obsId)) sync(act?.obsId);
    const { kind, moving } = current;
    const legs = 2 * max(1, Math.round((act?.duration || 4) / 6));
    const cycle = phase * legs,
      p = cycle % 1,
      dir = Math.floor(cycle) % 2 ? -1 : 1;
    const u = clamp((p - 0.04) / 0.92),
      turn = clamp((p - 0.96) / 0.08) + clamp(p / 0.08 + 0.5) - 1;
    const z = dir * (2.5 - 5 * u),
      d = abs(z);
    const work = kind === 'crawl' ? clamp((2.49 - d) * 2.75) : clamp((2.16 - d) * 2.25),
      stride = sin(u * PI * 8);
    let x = 0,
      height = floor,
      lift = 0,
      bend = 0.143,
      spread = 0.12;
    let arms = 0.33,
      legswing = 0.51,
      grasp = 0.68;
    if (kind === 'jump') {
      lift = max(0, 1 - (z / 1.482) ** 2);
      height += 1.12 * lift;
      bend += 0.24 * lift;
      spread += 0.59 * lift;
    } else if (kind === 'net' || kind === 'stairs') {
      const rise = max(0, 1.93 - d) / 0.51;
      const slope =
        kind === 'net' ? max(0, 1.57 - 0.86 * d) : 0.367 * (Math.floor(rise) + clamp((rise % 1) * 2));
      height += slope + work * (kind === 'net' ? 0.123 : 0.091);
      bend += work * (u < 0.5 ? 0.49 : 0.11);
      arms += work * 1.16;
      lift = 0.48 * work;
    } else if (kind === 'beam') {
      height += 0.671 * clamp((2.34 - d) * 2.54);
      spread += 1.324 * work;
      grasp *= 1 - work;
      legswing = 0.272;
    } else if (kind === 'steps') {
      const hop = clamp((2.26 - d) * 1.37);
      height += hop * (0.26 + 0.33 * abs(sin((z * PI) / 0.743)));
      x = -0.212 * cos((z * PI) / 0.743) * hop;
      spread += hop * 0.779;
    } else if (kind === 'bars') {
      height += work * 0.31;
      arms += work * 2.64;
      grasp *= 1 - work;
      lift = 0.59 * work;
    } else if (kind === 'crawl' || kind === 'swim') {
      bend += work * (kind === 'swim' ? 1.28 : 1.07);
      height += work * (kind === 'swim' ? -0.427 : 0.103);
      arms += work * 1.8;
      lift = 0.91 * work;
    } else if (kind === 'swing') {
      const angle = Math.asin(max(-1.64, min(1.64, z)) / swingRadius);
      moving.rotation.x = -angle;
      height += clamp((2.36 - d) * 1.366) * (pivot - 0.124 - swingRadius * cos(angle));
      bend = 0.56 * dir * Math.tan(angle) * work;
      spread += work * 0.43;
      arms += work * 0.886;
      legswing *= 1 - work;
    } else if (kind === 'raft') {
      moving.position.z = max(-1.42, min(1.42, z));
      height += 0.109 * work;
      spread += 0.93 * work;
      legswing *= 1 - work;
    } else if (kind === 'weave') {
      x = 0.46 * cos((z * PI) / 0.78) * work;
      height -= 0.05 * work;
    }
    h.root.rotation.y = (dir === 1 ? PI : 0) + PI * turn;
    const dx = group.position.x + x - h.root.position.x,
      dz = group.position.z + z - h.root.position.z;
    const a = h.root.rotation.y;
    h.step.position.set(
      dx * cos(a) - dz * sin(a),
      height - 0.115 * lift + 0.047 * abs(stride),
      dz * cos(a) + dx * sin(a),
    );
    h.torsoGroup.rotation.set(bend, 0.11 * stride, 0.059 * stride);
    h.headGroup.rotation.set(-0.36 * bend, 0, 0);
    const flex = 0.102 + 0.583 * lift;
    h.leftLeg.rotation.x = -flex - legswing * stride;
    h.rightLeg.rotation.x = -flex + legswing * stride;
    h.leftKnee.rotation.x = 2 * flex + 0.32 * max(0, stride);
    h.rightKnee.rotation.x = 2 * flex + 0.32 * max(0, -stride);
    h.leftArmPivot.rotation.set(-arms - legswing * stride, 0, -spread);
    h.rightArmPivot.rotation.set(-arms + legswing * stride, 0, spread);
    h.leftElbow.rotation.x = h.rightElbow.rotation.x = -grasp;
    if (kind === 'swing' && d < 1.74) {
      // Project each grip up its moving rope from the footboard.
      const foot = h.step.position,
        grip = foot.z - 0.98 * dir * Math.tan(moving.rotation.x);
      reach(h, 'left', foot.x - 0.395, foot.y + 1.034, grip);
      reach(h, 'right', foot.x + 0.395, foot.y + 1.034, grip);
    }
  }
  return { sync, run };
}
