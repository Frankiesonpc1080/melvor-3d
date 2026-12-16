import * as T from 'three';
import { ImpactMarks } from './ImpactMarks.js';
import { impacts } from './SkillMotion.js';

// Shape, material colours and ambient emission rate. Solid tools shed debris on contact only.
const skills = {
  woodcutting: ['chip', 0xf4b45e, 0xace567, 0],
  mining: ['chip', 0x96e6ff, 0xffcf50, 0],
  fishing: ['splash', 0xe6ffff, 0x46dfff, 4],
  smithing: ['spark', 0xff671b, 0xffdd60, 0],
  firemaking: ['ember', 0xff7625, 0xffdf59, 12],
  cooking: ['steam', 0xffedcb, 0xffffef, 6],
  thieving: ['coin', 0xffb320, 0xffec82, 0],
  fletching: ['chip', 0xffebca, 0xce8044, 0],
  crafting: ['spark', 0xffdf82, 0x5af7ff, 0],
  herblore: ['bubble', 0x82ffb6, 0xfcffc7, 8],
  runecrafting: ['rune', 0xb0a4ff, 0x63fbff, 12],
  summoning: ['rune', 0xff74b0, 0xffec8b, 12],
  astrology: ['star', 0xfacb61, 0xd9afff, 10],
  agility: ['trail', 0xc5ffcc, 0xffefcf, 8],
  farming: ['chip', 0x72e272, 0xeed578, 0],
  prayer: ['star', 0xffed97, 0xfffae3, 8],
  township: ['chip', 0xffdc90, 0xc08151, 0],
};

const count = 40;
export class SkillEffects {
  constructor(scene, world) {
    if (world) this.marks = new ImpactMarks(world);
    this.ripple = new T.Mesh(
      new T.RingGeometry(0.81, 1, 34),
      new T.MeshBasicMaterial({ color: 0xa8fbff, transparent: true, depthWrite: false, side: T.DoubleSide }),
    );
    this.ripple.rotation.x = -Math.PI / 2;
    this.ripple.visible = false;
    this.age = 1;
    scene.add(this.ripple);
    this.mesh = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({ toneMapped: false }),
      count,
    );
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.pivot = new T.Object3D();
    this.origin = new T.Vector3();
    this.pool = Array.from({ length: count }, () => ({
      pos: new T.Vector3(),
      vel: new T.Vector3(),
      color: new T.Color(),
      life: 0,
    }));
    this.index = 0;
    this.seed = 7231;
  }
  random() {
    return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647;
  }
  update(hero, t, dt, phase, mode) {
    const spec = Object.hasOwn(skills, mode) ? skills[mode] : null;
    const active = spec && !hero.isMoving && !hero.workshopActive ? mode : null;
    if (active !== this.mode) {
      this.mode = active;
      this.phase = phase;
      this.credit = 0;
      this.age = 1;
      this.pool.forEach((p) => (p.life = 0));
    }
    const mesh = this.mesh;
    mesh.count = 0;
    this.ripple.visible = false;
    if (!active) {
      this.marks?.update(hero, null, false, null, dt);
      return;
    }
    const [kind, a, b, rate] = spec;
    const previous = this.phase;
    const crossed = (at) => previous < at && phase >= at;
    const strike =
      mode === 'farming'
        ? crossed(hero.skillImpact ?? 0.5)
        : mode === 'firemaking' && hero.skillImpact
          ? crossed(hero.skillImpact)
          : impacts[mode]?.some(crossed);
    this.phase = phase;
    const step = Math.min(dt, 0.1);
    const ambient = mode === 'fishing' && (phase > 0.74 || phase < 0.27) ? 0 : rate;
    this.credit += ambient * step + (strike ? (kind === 'spark' || kind === 'splash' ? 12 : 7) : 0);
    const pos = this.origin;
    hero.rightWrist.getWorldPosition(pos);
    if (kind === 'splash') {
      pos.set(hero.lookTarget.x, 0.233, hero.lookTarget.z);
      if (strike) {
        this.age = 0;
        this.ripple.position.copy(pos).setY(0.143);
        this.landing = phase > 0.7;
        if (this.landing) this.credit += 16;
      }
      this.age += dt;
      if (this.age < 0.64) {
        this.ripple.visible = true;
        this.ripple.scale.setScalar(0.1 + this.age * (this.landing ? 1.53 : 0.91));
        this.ripple.material.opacity = 0.87 * (1 - this.age / 0.64);
      }
    }
    if (kind === 'trail') hero.step.getWorldPosition(pos);
    if (mode === 'mining') hero.handItemGroup.localToWorld(pos.set(0, -0.49, 0.77));
    if (mode === 'woodcutting') hero.handItemGroup.localToWorld(pos.set(0, -0.273, 0.72));
    if (mode === 'farming') {
      hero.root.localToWorld(pos.set(0, 0.3, 0.86));
    } else if (mode === 'firemaking' || mode === 'herblore' || mode === 'cooking') {
      pos.copy(hero.lookTarget);
      pos.y = hero.root.position.y + (mode === 'firemaking' ? 0.83 : mode === 'herblore' ? 1.26 : 1.56);
    } else if (
      hero.workpiece &&
      [
        'runecrafting',
        'summoning',
        'crafting',
        'smithing',
        'fletching',
        'township',
        'prayer',
        'astrology',
        'thieving',
      ].includes(mode)
    ) {
      hero.workpiece.getWorldPosition(pos);
      pos.y += 0.1;
    }
    this.marks?.update(hero, active, strike, pos, step);
    while (this.credit >= 1) {
      this.credit--;
      const p = this.pool[this.index];
      this.index = (this.index + 1) % count;
      const angle = this.random() * Math.PI * 2;
      const speed = (0.55 + this.random()) * (strike && kind === 'spark' ? 1.5 : 1);
      p.pos.copy(pos);
      p.color.set(this.random() < 0.5 ? a : b);
      p.age = 0;
      p.life = 0.38 + this.random() * 0.31;
      p.spin = this.random() * 6.28;
      p.size = 0.045 + 0.033 * this.random();
      p.gravity = 7;
      p.vel.set(Math.cos(angle) * speed, 1.28 + this.random() * 1.56, Math.sin(angle) * speed);
      if (kind === 'coin') {
        p.vel.multiplyScalar(0.53);
        p.gravity = 3;
        p.size *= 1.32;
      } else if (kind === 'ember' || kind === 'bubble' || kind === 'steam') {
        p.gravity = -0.38;
        p.life += 0.43;
        p.vel.multiplyScalar(0.35);
        if (kind === 'steam') p.size *= 1.6;
      } else if (kind === 'star' || kind === 'rune') {
        p.gravity = 0;
        p.life = 1.1;
        p.vel.set(0, 1.25, 0);
        p.pos.lerp(hero.root.position, 0.55);
        p.pos.y += 0.34;
      } else if (kind === 'trail') {
        p.gravity = 0;
        p.life = 0.37;
        p.vel.y = 0.53;
        p.pos.y += 0.19;
      }
    }
    const obj = this.pivot;
    for (const p of this.pool) {
      if (p.age >= p.life || !p.life) continue;
      p.age += step;
      p.vel.y -= p.gravity * step;
      p.pos.addScaledVector(p.vel, step);
      if (p.pos.y < 0.16 || p.age >= p.life) {
        p.life = 0;
        continue;
      }
      obj.position.copy(p.pos);
      const u = p.age / p.life;
      const r = p.size * Math.sin(Math.PI * u) ** 0.52;
      obj.scale.setScalar(r);
      obj.rotation.set(0, p.spin + t * 6, p.spin + u * 4);
      if (kind === 'star' || kind === 'rune') {
        const radius = (kind === 'star' ? 1.1 : 0.73) * Math.sin(u * Math.PI);
        obj.position.x += radius * Math.sin(p.spin + u * 4);
        obj.position.z += radius * Math.cos(p.spin + u * 4);
        obj.rotation.z = 0;
        obj.scale.y *= 1.94;
      } else if (kind === 'spark' || kind === 'splash' || kind === 'ember') {
        obj.scale.set(r * 0.52, r * 1.78, r * 0.52);
        obj.rotation.z = -Math.atan2(p.vel.x, p.vel.y);
      } else if (kind === 'chip' || kind === 'coin') {
        obj.scale.z *= 0.34;
        obj.scale.x *= kind === 'chip' ? 1.77 : 1;
      }
      obj.updateMatrix();
      mesh.setMatrixAt(mesh.count, obj.matrix);
      mesh.setColorAt(mesh.count++, p.color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}
