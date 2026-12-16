import * as T from 'three';
import { ITEMS } from '../data/gameData.js';
import { professions } from '../data/workLevels.js';
import { detail } from './Art.js';
import { reach } from './SkillMotion.js';

const ease = T.MathUtils.smoothstep;
const { PI, sin, cos } = Math;

// Use the existing shoulder/elbow solver so a gesture can briefly take over
// one hand without interrupting the tool, legs or the underlying recipe.
function gesture(h, side, mix, x, y, z, pitch, rest) {
  const joints = [h[side + 'ArmPivot'], h[side + 'Elbow'], h[side + 'Wrist']];
  for (let i = 0; i < 3; i++) rest[i].copy(joints[i].quaternion);
  reach(h, side, x, y, z, pitch);
  for (let i = 0; i < 3; i++) joints[i].quaternion.slerp(rest[i], 1 - mix);
}

export class WorkLife {
  constructor(sc) {
    this.sc = sc;
    this.rest = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
    this.point = new T.Vector3();
    this.eye = new T.Vector3();
    this.aim = new T.Vector3();
    this.cycle = 0;
    this.age = 0;
    this.nextHelp = 0;
    this.stars = new T.InstancedMesh(
      new T.OctahedronGeometry(0.09),
      new T.MeshBasicMaterial({ toneMapped: false }),
      18,
    );
    this.stars.name = 'Masterwork sparkles';
    this.stars.visible = this.stars.frustumCulled = false;
    sc.scene.add(this.stars);
    this.pivot = new T.Object3D();
    this.bundle = detail(sc.scene, (a) => {
      a('box', 0xc69253, 0, 0, 0, 0.32, 0.232, 0.232);
      a('box', 0xffecb9, 0, 0, 0, 0.05, 0.248, 0.241);
      a('box', 0xffecb9, 0, 0, 0, 0.338, 0.247, 0.051);
      a('gem', 0xae3943, 0, 0.159, 0, 0.167, 0.137, 0.107);
    });
    this.bundle.name = 'Apprentice delivery';
    this.bundle.visible = false;
  }

  change(act) {
    const h = this.sc.hero;
    this.flourish = this.help = this.flare = null;
    this.age = 0;
    this.cycle = 0;
    this.disposeTool();
    if (!professions[h.mode] || act?.type === 'combat' || act?.pet) return;
    // The outfit is about to be replaced. Keep just the outgoing tool
    // through the final belt motion, independent of the new gear buffer.
    const tool = h.handItemGroup.children.find((m) => m.isMesh);
    if (!tool) return;
    const copy = new T.Mesh(tool.geometry.clone(), tool.material.clone());
    copy.position.copy(h.handItemGroup.position);
    h.rightWrist.add(copy);
    this.stow = copy;
  }
  disposeTool() {
    if (!this.stow) return;
    this.stow.removeFromParent();
    this.stow.geometry.dispose();
    this.stow.material.dispose();
    this.stow = null;
  }

  celebrate(kind, id) {
    const sc = this.sc;
    const hue = kind === 'perfect' ? 0xffdc73 : kind === 'mark' ? 0xf8a3ff : 0x7fffe7;
    const word =
      kind === 'perfect' ? 'Perfect!' : kind === 'mark' ? 'Mark discovered' : ITEMS[id]?.name || 'Rare find';
    this.flare = { age: 0, kind };
    for (let i = 0; i < this.stars.instanceMatrix.count; i++)
      this.stars.setColorAt(i, new T.Color(i % 3 ? hue : 0xffffdf));
    this.stars.instanceColor.needsUpdate = true;
    sc.effects.spawnText(sc.hero.root.position, word, '#fff0a2', 1.08, 1.82);
  }

  complete(result) {
    const sc = this.sc;
    const mode = result.skill;
    if (mode !== sc.hero.mode) return;
    this.cycle++;
    if (result.rare) this.celebrate('rare', result.rare);
    else if (result.perfect) this.celebrate('perfect');
    // Vary the wind-down. Reserve full arm motions for the free hand,
    // while other trades inspect their result or roll their shoulders.
    if (!result.burnt) {
      const variant = this.cycle % 9;
      if (variant === 3 || variant === 6 || variant === 0 || result.perfect)
        this.flourish = { age: 0, variant: result.perfect ? 3 : variant };
    }
    if (sc.elapsedTime < this.nextHelp || mode === 'thieving' || mode === 'agility') return;
    let closest = 5.4,
      helper;
    for (const [id, rig] of sc.world.residents) {
      if (!rig.root.visible || rig.daily.place !== 'work') continue;
      const d = rig.root.getWorldPosition(this.point).distanceTo(sc.hero.root.position);
      if (d < closest && d > 1) {
        closest = d;
        helper = rig;
      }
      if (helper === rig && id === mode) break;
    }
    if (!helper) return;
    const praise = sc.account && sc.growth.yards.get(mode)?.rank >= 4;
    this.help = { helper, age: 0, assist: !praise || this.cycle % 2 === 0 };
    this.nextHelp = sc.elapsedTime + 12;
  }

  colleagues(h, dt) {
    const { world, camera, controls, following } = this.sc;
    this.bundle.visible = false;
    // Keep passing residents from filling the close-up. The daily schedule
    // restores visibility next frame and controls people who are indoors.
    if (following && !h.isMoving && professions[h.mode]) {
      const ray = this.aim.subVectors(controls.target, camera.position);
      const length = ray.length();
      ray.normalize();
      for (const rig of world.residents.values()) {
        if (!rig.root.visible) continue;
        const eye = rig.root.getWorldPosition(this.eye);
        eye.y += 1.22;
        eye.sub(camera.position);
        const along = eye.dot(ray);
        if (along <= 0 || along > length - 0.43) continue;
        if (eye.addScaledVector(ray, -along).lengthSq() < 1.13) rig.root.visible = false;
      }
    }
    const visit = this.help;
    if (!visit) return;
    const r = visit.helper;
    const u = (visit.age += dt) / 1.9;
    if (u >= 1 || r.daily.place !== 'work' || !r.root.visible) {
      this.help = null;
      return;
    }
    const w = ease(u, 0, 0.2) * (1 - ease(u, 0.73, 1));
    const pos = r.root.getWorldPosition(this.point);
    const angle = Math.atan2(h.root.position.x - pos.x, h.root.position.z - pos.z) - r.root.rotation.y;
    r.root.rotation.y += Math.atan2(sin(angle), cos(angle)) * w;
    r.head.rotation.x += 0.179 * w * sin(PI * 6 * u);
    if (visit.assist) {
      r.left.rotation.x -= w * (1.46 + 0.39 * sin(PI * u * 3));
      const hand = r.left.localToWorld(this.point.set(0, -0.46, 0.21));
      const amount = ease(u, 0.29, 0.84);
      const goal = h.leftWrist.getWorldPosition(this.aim);
      this.bundle.visible = u < 0.84;
      this.bundle.position.copy(hand).lerp(goal, amount);
      this.bundle.position.y += 0.74 * sin(PI * amount);
      this.bundle.rotation.y = u * PI * 2;
      this.bundle.scale.setScalar(ease(u, 0, 0.16) * (1 - ease(u, 0.77, 0.84)));
    } else {
      for (const side of ['left', 'right']) {
        r[side].rotation.x -= w * (1.83 + 0.18 * sin(6 * PI * u));
        r[side].rotation.z += (side === 'left' ? -1 : 1) * 0.33 * w;
      }
    }
  }

  update(h, dt, t) {
    this.age += dt;
    this.stars.visible = false;
    this.colleagues(h, dt);
    if (this.stow) {
      const a = ease(this.age, 0, 0.32);
      h.handItemGroup.visible = false;
      this.stow.scale.setScalar(1 - ease(a, 0.61, 1));
      gesture(
        h,
        'right',
        1 - ease(a, 0.8, 1),
        0.39,
        1.19 - 0.32 * a,
        0.55 - 0.51 * a,
        -0.39 + a * 1.86,
        this.rest,
      );
      if (a >= 1) this.disposeTool();
    }
    if (!professions[h.mode]) return;
    if (h.isMoving) {
      // Draw a carried tool from the belt over the last few steps.
      const d = h.root.position.distanceTo(h.targetPos);
      if (!this.stow && h.handItemGroup.children.length) {
        const u = 1 - ease(d, 0.2, 5.5);
        h.handItemGroup.visible = u > 0.18;
        if (u > 0.01)
          gesture(
            h,
            'right',
            ease(u, 0, 0.21),
            0.39,
            0.86 + 0.39 * u,
            0.08 + 0.41 * u,
            1.42 - 1.85 * u,
            this.rest,
          );
      }
      return;
    }
    const p = h.skillPhase;
    h.headGroup.rotation.z += 0.034 * sin(2 * PI * p + this.cycle * 1.79);
    h.headGroup.rotation.y += 0.067 * sin(PI * p) * sin(this.cycle * 2.14 + t * 0.38);
    if (this.flourish) {
      const { variant } = this.flourish;
      const u = (this.flourish.age += dt) / 0.66;
      const w = sin(PI * Math.min(u, 1)) ** 2;
      if (u >= 1) this.flourish = null;
      // Preserve the grips during the next stroke of a fast recipe.
      if (
        variant === 6 &&
        p < 0.38 &&
        ['woodcutting', 'mining', 'firemaking', 'agility', 'fishing'].includes(h.mode)
      ) {
        gesture(h, 'left', w, -0.17 + 0.16 * sin(PI * u), 1.74, 0.32, -0.84, this.rest);
        h.headGroup.rotation.x += 0.31 * w;
      } else if (variant === 0) {
        h.torsoGroup.rotation.x -= 0.17 * w;
        h.leftArmPivot.rotation.z -= 0.37 * w;
        h.rightArmPivot.rotation.z += 0.32 * w;
        h.headGroup.rotation.x -= 0.22 * w;
      } else {
        h.headGroup.rotation.x += 0.21 * w;
        h.headGroup.rotation.y -= 0.19 * w;
        h.headGroup.rotation.z += 0.095 * w;
      }
    }
    if (!this.flare) return;
    const u = (this.flare.age += dt) / 1.19;
    if (u >= 1) {
      this.flare = null;
      return;
    }
    const center = h.root.localToWorld(this.point.set(0, 1.36, 0.49));
    const star = this.pivot;
    const bright = sin(Math.PI * u) ** 0.55;
    for (let i = 0; i < this.stars.instanceMatrix.count; i++) {
      const a = i * 2.4 + u * 3.1;
      const radius = (0.37 + 0.46 * u) * (i % 2 ? 0.81 : 1);
      star.position.copy(center);
      star.position.x += radius * sin(a);
      star.position.z += radius * cos(a);
      star.position.y += u * (1.29 + (i % 4) * 0.12) - 0.31 + 0.25 * sin(a * 2);
      star.scale.set(0.68, 1.61, 0.68).multiplyScalar(bright * (0.79 + 0.24 * sin(i + u * 23)));
      star.rotation.set(0, a, 0.22 * cos(a));
      star.updateMatrix();
      this.stars.setMatrixAt(i, star.matrix);
    }
    this.stars.instanceMatrix.needsUpdate = true;
    this.stars.visible = true;
  }
}
