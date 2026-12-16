import * as T from 'three';
import { nearbyStand } from '../scene/WorkRoutes.js';
import { detail } from '../scene/Art.js';
import { disposeArt } from './Turntable.js';

export const pets = [
  {
    name: 'Pip',
    kind: 'rabbit',
    cost: 0,
    color: 0xfff2dc,
    trim: 0xe2b28d,
    personality: 'Bouncy. Never sits still, even at bedtime.',
    greet: 'Pip kicks up both heels and nudges your hand.',
  },
  {
    name: 'Maple',
    kind: 'fox',
    cost: 85,
    color: 0xdb5722,
    trim: 0x4a3036,
    personality: 'Curious. Sniffs out every new scent on the trail.',
    greet: 'Maple bows, tail wagging. A game of chase?',
  },
  {
    name: 'Fig',
    kind: 'owl',
    cost: 160,
    color: 0x945244,
    trim: 0x4d394a,
    personality: 'Watchful. Circles overhead and tilts her head to listen.',
    greet: 'Fig hoots twice and flutters up to greet you.',
  },
  {
    name: 'Juniper',
    kind: 'fawn',
    cost: 240,
    color: 0xc58751,
    trim: 0x734637,
    personality: 'Shy. Takes tiny cautious steps, then bounds after you.',
    greet: 'Juniper takes a little leap, then rests his nose in your palm.',
  },
  {
    name: 'Clove',
    kind: 'red panda',
    cost: 390,
    color: 0xbb492e,
    trim: 0x472c38,
    personality: 'Sleepy. Lags behind and curls up when you stop.',
    greet: 'Clove yawns, stretches and asks for another scratch.',
  },
];
const cream = 0xffefcb,
  black = 0x221930,
  pink = 0xff99a0,
  sides = [-1, 1];
function part(root, x, y, z, draw) {
  const group = new T.Group();
  group.position.set(x, y, z);
  root.add(group);
  detail(group, draw);
  return group;
}
export function companion(index) {
  const { color, trim } = pets[index],
    rabbit = index === 0,
    fox = index === 1,
    owl = index === 2,
    fawn = index === 3,
    panda = index === 4;
  const root = new T.Group();
  const hips = part(root, 0, 0, 0, (p) => {
    p('stone', color, 0, 0, 0, 0.52, owl ? 0.76 : 0.5, owl ? 0.49 : 0.77);
    p('stone', cream, 0, -0.024, 0.135, 0.46, owl ? 0.54 : 0.408, 0.41);
    if (fawn) {
      p('drum', color, 0, 0.19, 0.25, 0.284, 0.52, 0.26, 0, 0, 0.26);
      for (const s of sides)
        for (let i = 0; i < 3; i++)
          p('stone', cream, s * 0.19, 0.12 - 0.05 * (i % 2), i * 0.13 - 0.18, 0.054, 0.054, 0.055);
    }
    if (owl) for (let i = -1; i < 2; i++) p('gem', color, i * 0.099, -0.01, 0.284, 0.057, 0.085, 0.038);
    else {
      p(
        'drum',
        index % 2 ? 0x279690 : 0xb12338,
        0,
        fawn ? 0.27 : 0.12,
        0.251,
        fawn ? 0.35 : 0.53,
        0.095,
        0.457,
      );
      p('stone', 0xffbc28, 0, fawn ? 0.236 : 0.1, 0.478, 0.12, 0.12, 0.12);
    }
  });
  const neck = owl ? 0.28 : fawn ? 0.43 : 0.26;
  const head = part(hips, 0, neck, owl ? 0.05 : 0.338, (p) => {
    p('stone', color, 0, 0, 0, 0.681, 0.566, 0.546);
    for (const s of sides) {
      if (owl) {
        p('cone', trim, s * 0.22, 0.21, -0.011, 0.184, 0.34, 0.194, -0.57 * s);
        p('stone', cream, s * 0.137, 0.05, 0.167, 0.36, 0.36, 0.218);
        p('drum', 0xffb653, s * 0.138, 0.064, 0.274, 0.193, 0.067, 0.196, 0, 0, Math.PI / 2);
      } else if (rabbit) {
        p('stone', color, s * 0.133, 0.423, -0.054, 0.143, 0.7, 0.175, -0.24 * s);
        p('stone', pink, s * 0.138, 0.449, 0.001, 0.085, 0.529, 0.107, -0.24 * s);
      } else if (fawn) {
        p('stone', trim, s * 0.338, 0.164, 0, 0.344, 0.165, 0.161, 0.55 * s);
        p('drum', trim, s * 0.123, 0.287, -0.07, 0.058, 0.38, 0.057, -0.25 * s);
        p('drum', trim, s * 0.183, 0.343, -0.075, 0.057, 0.14, 0.053, -1.11 * s);
      } else {
        p(
          panda ? 'stone' : 'cone',
          panda ? cream : trim,
          s * 0.209,
          0.232,
          -0.028,
          0.251,
          panda ? 0.32 : 0.409,
          0.247,
          -0.31 * s,
        );
        p(
          panda ? 'stone' : 'cone',
          pink,
          s * 0.216,
          0.234,
          0.02,
          0.16,
          panda ? 0.238 : 0.289,
          0.199,
          -0.31 * s,
        );
        p('stone', cream, s * 0.159, -0.075, 0.14, 0.336, 0.23, 0.225, 0.095 * s);
        if (panda) p('stone', cream, s * 0.132, 0.147, 0.21, 0.126, 0.065, 0.056, -0.32 * s);
      }
      const eye = owl ? 0.128 : 0.085;
      p('stone', black, s * 0.139, 0.054, owl ? 0.308 : 0.242, eye, 0.119, 0.071);
      p('stone', 0xffffff, s * 0.14 + 0.012, 0.082, owl ? 0.336 : 0.274, 0.025, 0.027, 0.026);
    }
    if (owl) p('gem', 0xf79026, 0, -0.036, 0.283, 0.129, 0.206, 0.146);
    else {
      p('stone', cream, 0, -0.059, 0.223, 0.293, 0.19, 0.206);
      p('stone', rabbit ? pink : black, 0, -0.022, 0.332, 0.102, 0.071, 0.089);
    }
  });
  const tail = part(hips, 0, 0, -0.307, (p) => {
    if (rabbit || fawn || owl) p('stone', owl ? trim : cream, 0, 0.03, -0.013, 0.281, 0.268, 0.29);
    if (fox) {
      p('stone', color, 0, 0.051, -0.238, 0.33, 0.334, 0.788, 0, 0, 0.174);
      p('cone', cream, 0, 0.139, -0.648, 0.256, 0.33, 0.266, 0, 0, -1.37);
    }
    if (panda)
      for (let j = 0; j < 6; j++)
        p('drum', j % 2 ? trim : color, 0, 0.055 * Math.sin(j), -0.14 * j, 0.25, 0.177, 0.26, 0, 0, 1.57);
  });
  const limbs = [];
  for (const s of sides) {
    if (owl)
      limbs.push(
        part(hips, 0.227 * s, 0.164, 0, (p) => {
          p('stone', trim, 0.046 * s, -0.177, 0, 0.179, 0.585, 0.397);
          p('gem', color, 0.124 * s, -0.169, 0.017, 0.071, 0.354, 0.258);
        }),
      );
    else
      for (const d of sides)
        limbs.push(
          part(hips, s * 0.138, -0.101, d * 0.195, (p) => {
            p('drum', panda ? trim : color, 0, fawn ? -0.121 : -0.053, 0, 0.136, fawn ? 0.396 : 0.24, 0.169);
            p('stone', rabbit ? cream : trim, 0, fawn ? -0.326 : -0.19, 0.047, 0.16, 0.146, 0.229);
          }),
        );
  }
  const heart = part(root, 0, 1.17, 0, (p) => {
    for (const s of sides) p('box', 0xda2f50, s * 0.064, 0, 0, 0.152, 0.229, 0.079, -s * 0.65);
  });
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.407, 24),
    new T.MeshBasicMaterial({ color: 0x281731, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  root.add(shadow);
  function animate(t, moving, joy = 0) {
    const time = t * (moving ? 14 : 3.5);
    const jump = Math.abs(Math.sin(time * 0.55));
    const bounce = joy * Math.abs(Math.sin(joy * 8));
    hips.position.y =
      (owl ? 0.88 + 0.072 * Math.sin(t * 2.83) : fawn ? 0.49 : 0.357) +
      (moving ? (rabbit ? 0.22 : fawn ? 0.12 : 0.056) * jump : 0.01 * Math.sin(time));
    if (rabbit && !moving) hips.position.y += 0.155 * Math.max(0, Math.sin(t * 2.16)) ** 5;
    hips.rotation.x = fox && (!moving || joy > 0) ? 0.35 * (1 + Math.sin(t * 2.5)) * 0.5 : 0;
    if (panda && !moving) hips.position.y -= 0.115;
    hips.position.y += bounce * 0.38;
    head.rotation.z = (owl ? 0.44 : 0.13) * Math.sin(t * (owl ? 1.38 : 1.82));
    head.rotation.x = (panda && !moving ? 0.251 : 0) + 0.09 * Math.sin(time * 0.61) - joy * 0.34;
    tail.rotation.y = (fox ? 0.77 : 0.36) * Math.sin(time * (moving ? 0.62 : 1.03));
    for (const [i, leg] of limbs.entries()) {
      if (owl) leg.rotation.z = (i ? 1 : -1) * (0.58 + 0.54 * Math.sin(time * 1.6) + joy * 0.69);
      else leg.rotation.x = moving ? (i === 1 || i === 2 ? 1 : -1) * Math.sin(time) * 0.55 : panda ? 0.79 : 0;
    }
    heart.visible = joy > 0.02;
    heart.position.y = hips.position.y + (rabbit ? 1.17 : 0.9) + (1 - joy) * 0.31;
    heart.scale.setScalar(Math.min(1, joy * 3));
    heart.rotation.y = t * 2.5;
  }
  animate(0, false);
  return { index, root, animate };
}

const point = new T.Vector3();
export function updateCompanion(ui, dt) {
  const sc = ui.sceneCtrl;
  const { pets: owned, companion: id } = ui.game.state.holidays || {};
  const index =
    !sc.login && Number.isInteger(id) && pets[id] && Array.isArray(owned) && owned.includes(id) ? id : null;
  let pet = ui.follower;
  if (pet && pet.index !== index) {
    sc.scene.remove(pet.root);
    const i = sc.world.interactables.indexOf(pet.root);
    if (i !== -1) sc.world.interactables.splice(i, 1);
    disposeArt(pet.root);
    ui.follower = pet = null;
  }
  if (index == null) return;
  const t = sc.elapsedTime,
    h = sc.hero,
    hero = h.root,
    yaw = hero.rotation.y;
  const offset = [1.21, 1.55, 1.4, 1.66, 1.43][index];
  const away = h.isMoving ? 1.42 : 0.68;
  point.set(-offset, 0, -away).applyQuaternion(hero.quaternion).add(hero.position);
  if (!pet) {
    pet = ui.follower = companion(index);
    sc.scene.add(pet.root);
    const meta = { companion: true, label: pets[index].name, sub: 'Visit your companion' };
    pet.root.traverse((o) => {
      if (o.isMesh) o.userData.interact = meta;
    });
    sc.world.interactables.push(pet.root);
    pet.root.position.copy(point);
    pet.trail = [];
    pet.rest = point.clone();
    pet.restAt = hero.position.clone();
    pet.stationary = false;
  }
  pet.root.visible =
    hero.visible &&
    (h.isMoving || (!sc.cue && !sc.combat && !['agility', 'fishing', 'farming'].includes(h.mode)));
  const pos = pet.root.position;
  const trail = pet.trail;
  if (!pet.root.visible) {
    pos.copy(point);
    trail.length = 0;
    pet.stationary = false;
    return;
  }
  if (h.isMoving) {
    // Trace the route through narrow doors and around street corners.
    pet.stationary = false;
    if (!trail.length || trail.at(-1).distanceTo(hero.position) > 0.24) trail.push(hero.position.clone());
    while (trail.length > 1 && trail[1].distanceTo(hero.position) > 1.16) trail.shift();
    if (trail.length > 9) trail.shift();
    if (trail[0].distanceTo(hero.position) > 0.55) point.copy(trail[0]);
  } else {
    if (!pet.stationary || pet.restAt.distanceTo(hero.position) > 0.16) {
      pet.restAt.copy(hero.position);
      const onIsland = Math.hypot(point.x, point.z) < 32;
      pet.rest.copy(onIsland ? nearbyStand(sc.world, point) : point);
      if (pet.rest.distanceTo(hero.position) < 0.87 && trail.length) pet.rest.copy(trail[0]);
      pet.stationary = true;
      trail.length = 0;
    }
    point.copy(pet.rest);
  }
  if (index === 2) {
    point.x += 0.62 * Math.sin(t);
    point.z += 0.61 * Math.cos(t);
  }
  const gap = point.distanceTo(pos);
  if (gap > 16) pos.copy(point);
  const moving = gap > 0.18;
  const heading = moving ? Math.atan2(point.x - pos.x, point.z - pos.z) : yaw + 0.74;
  const delta = heading - pet.root.rotation.y;
  pet.root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 9);
  const speed = [10, 11, 8, 7, 5][index];
  pos.lerp(point, Math.min(1, dt * (speed + gap * 0.46)));
  pet.animate(t, moving);
}
