import { Group, MathUtils as M } from 'three';
import { detail } from './Art.js';
import { at, sledHeight } from './Fairground.js';

const { cos, sin, PI } = Math;
export const times = { skate: 13, sled: 8.5, dance: 14, camp: 75, market: 1.2 };
export const beats = {
  skate: [0.16, 0.37, 0.59, 0.82],
  sled: [0.14, 0.34, 0.53, 0.71],
  dance: [0.11, 0.27, 0.43, 0.59, 0.75, 0.91],
};
export function viewFor(id, seat) {
  let stand, look, target, offset;
  switch (id) {
    case 'skate':
      stand = at(44, 1, 0.149);
      look = at(45, 2.3);
      target = at(44, 1, 0.92);
      offset = at(-1.58, 9.32, 6.8);
      break;
    case 'sled':
      stand = at(55.5, -4.92, sledHeight(55.5));
      look = at(41, -4.92);
      target = stand.clone().add(at(-0.65, 0, 1));
      offset = at(-2.992, 6.09, 2.68);
      break;
    case 'dance':
      stand = at(49.6, 1.52, 0.173);
      look = at(49.6, 3);
      target = at(49.6, 1, 1.42);
      offset = at(-2.06, 6.43, 2.87);
      break;
    case 'camp': {
      const a = PI + (seat * PI) / 4;
      stand = at(54 + 1.67 * sin(a), 2.38 + 1.67 * cos(a));
      look = at(54, 2.38);
      target = at(54, 2.38, 0.87);
      offset = at(-1.43, 6.43, 4.35);
      break;
    }
    case 'market':
      stand = at(50.32, 5.32);
      look = at(49.5, 8);
      target = at(49.5, 6.6, 1.23);
      offset = at(-3.32, -8.52, 4.24);
      break;
  }
  return { stand, look, shot: { target, pos: target.clone().add(offset) } };
}
function equipment(hero) {
  const sled = new Group(),
    skates = [],
    bowl = new Group();
  hero.root.add(sled);
  hero.leftWrist.add(bowl);
  detail(sled, (add) => {
    for (const s of [-1, 1]) {
      add('box', 0x423846, s * 0.33, 0.079, 0.17, 0.083, 0.086, 1.89);
      add('box', 0xb62936, s * 0.33, 0.209, 1.197, 0.092, 0.086, 0.451, 0, 0, -0.69);
      add('stone', 0xffc85b, s * 0.33, 0.37, 1.345, 0.132, 0.134, 0.131);
      for (const z of [-0.53, 0.37, 0.8]) add('box', 0xaa222b, s * 0.33, 0.218, z, 0.112, 0.27, 0.18);
    }
    for (let j = 0; j < 6; j++)
      add('box', j % 2 ? 0xc06631 : 0xe39d58, 0, 0.334, -0.628 + j * 0.26, 0.93, 0.096, 0.24);
  });
  for (const h of [hero.leftKnee, hero.rightKnee])
    skates.push(
      detail(h, (add) => {
        add('box', 0x352e40, 0, -0.31, 0.056, 0.28, 0.132, 0.56);
        add('box', 0xc9dfea, 0, -0.398, 0.056, 0.045, 0.074, 0.52);
        add('box', 0x526286, 0, -0.35, 0.35, 0.043, 0.09, 0.17, 0, 0, -0.52);
      }),
    );
  detail(bowl, (add) => {
    add('drum', 0x1c7c7e, 0, 0.06, 0.086, 0.288, 0.144, 0.292);
    add('drum', 0xffd699, 0, 0.126, 0.086, 0.307, 0.03, 0.312);
    add('drum', 0xaf4124, 0, 0.146, 0.086, 0.24, 0.02, 0.244);
    add('stone', 0xffdb5c, 0.03, 0.16, 0.1, 0.079, 0.075, 0.116);
  });
  return { sled, skates, bowl };
}
export function stow(h) {
  const kit = h.fairKit;
  if (!kit) return;
  kit.sled.visible = kit.bowl.visible = false;
  for (const s of kit.skates) s.visible = false;
  h.step.position.set(0, 0, 0);
  h.step.rotation.set(0, 0, 0);
}
export function perform(h, id, u, flourish, season = 3) {
  const k = (h.fairKit ??= equipment(h));
  k.sled.visible = id === 'sled';
  k.bowl.visible = id === 'camp';
  for (const s of k.skates) s.visible = id === 'skate';
  h.handItemGroup.visible = h.shieldGroup.visible = false;
  const t = u * times[id],
    lift = Math.sin(Math.PI * flourish);
  const w = Math.min(1, t * 2, (times[id] - t) * 3);
  if (id === 'skate') {
    const a = u * PI * 4,
      r = sin(a * 4);
    h.root.position.set(44 + 2.8 * sin(a), 0.153, 1 + 2.012 * sin(2 * a));
    h.root.rotation.y =
      Math.atan2(2.8 * cos(a), 4.024 * cos(2 * a)) + 2 * PI * M.smootherstep(flourish, 0, 1);
    h.step.rotation.z = -0.254 * sin(2 * a);
    h.step.position.y = 0.052 + 0.53 * lift;
    h.torsoGroup.rotation.x = 0.253 + 0.074 * cos(t);
    for (const s of [-1, 1]) {
      const left = s < 0,
        arm = left ? h.leftArmPivot : h.rightArmPivot;
      arm.rotation.z = s * (1.1 + 0.217 * cos(a) + lift);
      arm.rotation.x = s * 0.42 * r;
      (left ? h.leftLeg : h.rightLeg).rotation.set(0.42 * Math.max(0, r * s), 0, 0.263 * r);
      (left ? h.leftKnee : h.rightKnee).rotation.x = 0.17 + 0.63 * Math.max(0, s * r);
    }
  } else if (id === 'sled') {
    const x = 55.5 - 14.49 * M.smootherstep(u, 0.06, 0.96);
    h.root.position.set(x, sledHeight(x), -4.92 + 0.43 * sin(5 * PI * u));
    h.root.rotation.y = -PI / 2;
    h.step.rotation.x = k.sled.rotation.x = Math.atan((sledHeight(x + 0.23) - sledHeight(x - 0.23)) / 0.46);
    h.step.position.y = -0.166 + 0.27 * lift;
    k.sled.position.y = 0.27 * lift;
    h.torsoGroup.rotation.z = 0.171 * sin(5 * PI * u);
    h.torsoGroup.rotation.x = -0.28 + 0.148 * cos(t * 4);
    h.leftLeg.rotation.x = h.rightLeg.rotation.x = -1.66;
    h.leftKnee.rotation.x = h.rightKnee.rotation.x = 0.533;
    h.leftArmPivot.rotation.x = h.rightArmPivot.rotation.x = -0.885 - lift;
    h.leftArmPivot.rotation.z = -0.47;
    h.rightArmPivot.rotation.z = 0.47;
  } else if (id === 'camp') {
    const bite = M.smoothstep(cos(t * 2.6), -0.324, 0.78);
    h.step.position.y = -0.49;
    h.torsoGroup.rotation.x = 0.128 + 0.155 * bite;
    h.headGroup.rotation.x = 0.07 + 0.17 * bite;
    h.leftLeg.rotation.set(-1.477, 0.53, -0.66);
    h.rightLeg.rotation.set(-1.477, -0.53, 0.66);
    h.leftKnee.rotation.x = h.rightKnee.rotation.x = 0.47;
    h.leftArmPivot.rotation.set(-0.73, 0.35, -0.19);
    h.leftElbow.rotation.x = -1.09;
    h.leftWrist.rotation.x = 1.82;
    h.rightArmPivot.rotation.set(-0.795 - 0.16 * bite, -0.556, 0.33);
    h.rightElbow.rotation.x = -1.186 - 0.92 * bite;
  } else if (id === 'dance') {
    const pace = [4.64, 5.33, 4.14, 6.03][season],
      a = t * pace;
    h.step.rotation.y = 0.45 * sin(a * 0.5) + 2 * PI * M.smootherstep(flourish, 0, 1);
    h.step.rotation.z = 0.151 * sin(a);
    h.step.position.set(w * 0.41 * sin(0.5 * a), w * (0.13 * Math.abs(cos(a)) + 0.45 * lift), 0);
    h.leftArmPivot.rotation.z = -1.31 + 0.95 * cos(a);
    h.rightArmPivot.rotation.z = 1.31 + 0.95 * cos(a);
    h.leftElbow.rotation.x = h.rightElbow.rotation.x = -0.53;
    h.leftLeg.rotation.x = -0.72 * Math.max(0, sin(a));
    h.rightLeg.rotation.x = -0.72 * Math.max(0, -sin(a));
    h.leftKnee.rotation.x = 0.57 * Math.max(0, sin(a));
    h.rightKnee.rotation.x = 0.57 * Math.max(0, -sin(a));
  }
}
