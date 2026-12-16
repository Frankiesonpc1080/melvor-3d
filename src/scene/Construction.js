import { Group, Vector3, MathUtils } from 'three';
import { detail } from './Art.js';
import { siteWorker } from './Villagers.js';
import { townLots, districts, districtSize, streetSize } from './TownPlan.js';
import { workRoute } from './WorkRoutes.js';
import { reach } from './SkillMotion.js';

const ease = MathUtils.smoothstep;
const oak = 0x83452b,
  beam = 0xc58245,
  pine = 0xf4be74,
  rope = 0xedd492,
  iron = 0x495164;

export function plotAddress(index) {
  const [x, z, k] = townLots[index];
  const focus = new Vector3(x, 0.05, z);
  const stand = focus.clone();
  if (index < streetSize) {
    // Work from the nearest open side of the compact High Street plots.
    stand.x = x < -13 ? x - 1.52 : x > -7 ? x + 1.52 : -9.91;
  } else {
    const centre = districts[Math.floor((index - streetSize) / districtSize)];
    stand.z += Math.sign(centre.z - z) * 2;
  }
  return { focus, stand, k };
}

// Streets run along the building grid. A return visit in the same district
// can use the next junction without travelling back to the main island.
export function siteRoute(world, from, to) {
  const bridge = new Vector3(-10, 0.08, 25.9);
  const points = [];
  if (from.z < 26) points.push(...workRoute(world, from, bridge), bridge);
  if (from.z < 40) {
    if (from.z >= 26 && Math.abs(from.x + 10) > 0.16) points.push(bridge);
    points.push(new Vector3(-10, 0.08, 40.5));
  } else {
    const x = Math.round((from.x + 10) / 4) * 4 - 10;
    const z = from.z < 41 ? 40.5 : Math.round(from.z / 4) * 4;
    if (Math.abs(from.x - x) < 0.62) points.push(new Vector3(x, 0.05, from.z));
    points.push(new Vector3(x, 0.05, z));
    if (Math.abs(z - to.z) < 0.1) return points;
    if (Math.abs(x - to.x) <= 6 && Math.abs(z - to.z) <= 8) {
      points.push(new Vector3(x, 0.05, to.z));
      return points;
    }
    points.push(new Vector3(-10, 0.05, z));
  }
  points.push(new Vector3(-10, 0.05, to.z));
  return points;
}

export class Construction {
  constructor(scene) {
    this.root = new Group();
    scene.add(this.root);
    this.root.visible = false;
    this.root.name = 'Town building site';
    this.stack = detail(this.root, (add) => {
      for (let j = 0; j < 5; j++) {
        add('box', j % 2 ? oak : beam, -0.53, 0.076 + j * 0.099, 0.53, 0.71, 0.088, 0.21, 0.01, j * 0.07);
        add('box', pine, -0.171, 0.076 + j * 0.099, 0.53, 0.025, 0.072, 0.19);
      }
      for (let j = 0; j < 4; j++)
        add(
          'stone',
          0x686578,
          0.45 + 0.19 * Math.cos(j * 2),
          0.13,
          0.5 + 0.12 * Math.sin(j * 2),
          0.32,
          0.252,
          0.31,
        );
    });
    this.base = detail(this.root, (add) => {
      add('box', iron, 0, 0.1, 0, 1.74, 0.2, 1.63);
      for (let i = 0; i < 7; i++)
        add('box', i % 2 ? beam : pine, -0.72 + i * 0.24, 0.231, 0, 0.227, 0.062, 1.58);
    });
    this.frame = detail(this.root, (add) => {
      for (const s of [-1, 1]) {
        for (const r of [-1, 1]) {
          add('box', oak, s * 0.78, 0.83, r * 0.72, 0.11, 1.54, 0.11);
          add('box', beam, s * 0.78, 1.23, r * 0.4, 0.066, 0.99, 0.08, 0, 0, r * 0.65);
          for (const y of [0.33, 1.38, 1.47]) add('drum', rope, s * 0.78, y, r * 0.72, 0.186, 0.061, 0.185);
        }
        add('box', beam, s * 0.77, 1.45, 0, 0.16, 0.115, 1.8);
        add('box', oak, 0, 1.56, s * 0.72, 1.84, 0.141, 0.12);
        for (let j = 0; j < 4; j++) add('box', pine, s * 0.845, 0.39 + 0.207 * j, 0, 0.057, 0.048, 0.514);
        for (const r of [-1, 1]) add('box', beam, s * 0.84, 0.663, r * 0.248, 0.067, 0.829, 0.054);
      }
    });
    this.truss = detail(this.root, (add) => {
      for (const s of [-1, 1])
        for (const r of [-1, 1]) add('box', beam, r * 0.432, 0.317, s * 0.711, 1.16, 0.111, 0.112, r * -0.67);
      add('box', oak, 0, 0.653, 0, 0.149, 0.17, 1.86);
      for (const side of [-1, 1])
        for (let j = 0; j < 4; j++)
          add(
            'box',
            side === 1 ? 0xa84c37 : 0xc4593a,
            side * 0.49,
            0.32,
            (j - 1.5) * 0.44,
            1.18,
            0.071,
            0.42,
            side * -0.67,
          );
    });
    // Lift each carpenter outside the braces, with a moving plank below both feet.
    this.lifts = detail(this.root, (add) => {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          add('box', j === 1 ? beam : pine, s * 1.112, -0.042, (j - 1) * 0.411, 0.535, 0.08, 0.398);
        for (const r of [-1, 1]) {
          add('box', oak, s * 1.108, -0.108, r * 0.478, 0.511, 0.085, 0.077);
          add('drum', rope, s * 1.272, 0.28, r * 0.48, 0.035, 0.701, 0.046);
        }
      }
    });
    this.crew = ['township', 'smithing'].map((id, i) => {
      const rig = siteWorker(this.root, id);
      rig.root.scale.setScalar(0.62);
      rig.hips.position.y = 0.62;
      rig.root.position.set(i ? 1.124 : -1.124, 0, i ? 0.107 : -0.144);
      rig.root.rotation.y = i ? -1.57 : 1.57;
      return rig;
    });
  }
  shot(h, target, act) {
    const side = h.targetPos.clone().sub(h.lookTarget).setY(0).normalize();
    // Look past the town hall at the entrance and beneath the beach garland.
    const avenue = [4, 5, 7, 8].includes(act.lot);
    const district = act.lot >= streetSize;
    const cross = [1, 3, 6].includes(act.lot) ? 3.9 : -3.9;
    const near = district || avenue ? 1.8 : 0.57;
    return target
      .clone()
      .add(
        new Vector3(near * side.x + cross * side.z, district ? 4.3 : 3.25, near * side.z - cross * side.x),
      );
  }
  sync(act) {
    this.root.visible = !!act?.buildingId && !act.applied;
    if (!this.root.visible) return;
    const { focus, stand, k } = plotAddress(act.lot);
    this.root.position.copy(focus);
    this.root.scale.setScalar(k);
    this.root.rotation.y = Math.atan2(stand.x - focus.x, stand.z - focus.z);
    return { focus, stand };
  }
  update(h, act, handwork, t, fx) {
    if (!act?.buildingId) return;
    const p = h.isMoving ? 0 : h.skillPhase;
    this.root.visible = !act.applied;
    this.stack.visible = p < 0.35;
    this.base.visible = p > 0.065;
    this.frame.visible = p > 0.15;
    this.frame.scale.y = 0.1 + 0.9 * ease(p, 0.15, 0.43);
    this.truss.visible = p > 0.48;
    this.truss.position.y = 2.11 - 0.54 * ease(p, 0.48, 0.67);
    this.truss.scale.x = 0.2 + 0.8 * ease(p, 0.48, 0.59);
    this.lifts.position.y = 0.098 + 0.806 * ease(p, 0.286, 0.531);
    this.crew.forEach((r, i) => {
      const swing = 0.5 + 0.5 * Math.cos(12 * t + i * 2);
      r.root.position.y = this.lifts.position.y;
      r.torso.rotation.x = 0.26 + 0.23 * swing;
      r.head.rotation.x = 0.13 - 0.08 * swing;
      r.left.rotation.x = -0.78 - 0.37 * swing;
      r.right.rotation.x = i ? -2.34 + 1.42 * swing : -0.7 - 0.5 * swing;
      r.right.rotation.z = 0.14;
    });
    if (h.isMoving) return;
    // Work on the sill, then raise the hammer as the roof settles.
    handwork.root.visible = false;
    h.workpiece = null;
    const swing = Math.sin((Math.PI * p) / 0.17) ** 2;
    const stand = ease(p, 0.64, 0.83);
    h.torsoGroup.rotation.x = (0.57 - 0.28 * swing) * (1 - stand);
    h.headGroup.rotation.x = 0.31 - 0.4 * stand;
    reach(
      h,
      'right',
      0.32 + 0.16 * swing,
      0.78 + 0.84 * swing + 0.22 * stand,
      0.59 + 0.14 * swing,
      -1.35 * swing + 0.17,
    );
    reach(h, 'left', -0.24, 0.84 + 0.3 * stand, 0.58 - 0.39 * stand);
    if (p > 0.66 && !act.topped) {
      act.topped = true;
      fx.spawnBurst(this.root.position.clone().setY(1.8), 0xffcd69, 24, 2.8);
    }
  }
}
