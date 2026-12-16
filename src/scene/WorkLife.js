import * as T from 'three';
import { siteWorker } from './Villagers.js';
import { villageWeather } from './VillageWeather.js';
import { villageMotion } from './VillageMotion.js';
import { villageProp } from './VillageProps.js';
import { itemModel } from './ItemModels.js';
import { ITEMS, xpForLevel } from '../data/gameData.js';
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

// The actual craft kits live on their benches. Use the same meshes when
// taking a tool from the belt, including the current recipe's implements.
function implement(sc, extras) {
  const { mode, handItemGroup } = sc.hero;
  const { kit, kind } = sc.world.trades;
  if (mode === 'cooking')
    return kit[{ oven: 'peel', grill: 'spatula', soup: 'spoon', sandwich: 'chopper' }[kind]];
  if (mode === 'crafting')
    return kit[{ sewing: 'needle', jewel: 'tongs', wheel: 'skiver', leather: 'awl' }[kind]];
  if (mode === 'firemaking') return kit.hatchet;
  if (mode === 'smithing') return kit.mallet;
  if (mode === 'herblore') return kit.pestle;
  return extras[mode] || handItemGroup.children.find((m) => m.isMesh);
}

// A chalk bag for the course, a coin purse for the market and a votive
// candle for the shrine. These activities leave both hands free at work.
function accessories() {
  const props = {};
  const parent = new T.Group();
  for (const mode of ['agility', 'thieving', 'prayer']) {
    props[mode] = detail(parent, (a) => {
      const trim = professions[mode][2];
      if (mode === 'prayer') {
        a('drum', 0xffecc3, 0, 0, 0.075, 0.136, 0.31, 0.136, 0, 0, PI / 2);
        a('drum', 0xe7ad47, 0, 0, -0.062, 0.203, 0.052, 0.203, 0, 0, PI / 2);
        a('box', 0x674333, 0, 0, 0.25, 0.022, 0.022, 0.053);
      } else {
        a('stone', professions[mode][1], 0, 0, 0.173, 0.292, 0.247, 0.29);
        a('drum', trim, 0, 0, 0.072, 0.198, 0.048, 0.198, 0, 0, PI / 2);
        a('gem', mode === 'agility' ? 0xfff5ee : 0xffcd42, 0, 0.112, 0.196, 0.104, 0.061, 0.115);
      }
    });
  }
  return props;
}

// A helper keeps their feet on their route and uses the unoccupied arm.
// The assistant's contribution depends on what the player is doing.
const availableToHelp = (r) => r.root.visible && ['work', 'porch', 'visit'].includes(r.daily.place);
const samples = {
  cooking: 'shop',
  mining: 'crafting',
  firemaking: 'firemaking',
  smithing: 'crafting',
  crafting: 'herblore',
  fletching: 'fletching',
  fishing: 'fishing',
  runecrafting: 'runecrafting',
  herblore: 'farming',
  astrology: 'astrology',
  farming: 'farming',
  summoning: 'summoning',
  agility: 'agility',
  township: 'township',
};
function assist(r, mode, w, u) {
  const pulse = sin(6 * PI * u);
  let raise = 1.34,
    side = 0.22,
    nod = 0.15;
  switch (mode) {
    case 'woodcutting':
      raise = 2.07;
      side = 0.46;
      break; // point to a branch
    case 'mining':
      raise = 1.18;
      side = 0.56 + 0.27 * pulse;
      nod = 0.39;
      break;
    case 'fishing':
      raise = 0.94;
      side = 0.4 + 0.23 * pulse;
      nod = 0.31;
      break;
    case 'firemaking':
      raise = 0.86 + 0.38 * pulse;
      side = 0.47;
      break; // fan coals
    case 'cooking':
      raise = 1.39 + 0.14 * pulse;
      side = -0.12;
      break;
    case 'smithing':
      raise = 0.99 + 0.42 * pulse;
      break;
    case 'crafting':
      side = 0.37 + 0.31 * pulse;
      nod = 0.31;
      break;
    case 'fletching':
      raise = 1.64;
      side = -0.27;
      nod = 0.06;
      break;
    case 'runecrafting':
      raise = 1.35 + 0.41 * pulse;
      side = 0.4 * cos(6 * PI * u);
      break;
    case 'herblore':
      raise = 0.94 + 0.13 * pulse;
      side = 0.28 * cos(6 * PI * u);
      break;
    case 'summoning':
      raise = 1.96 + 0.25 * pulse;
      side = 0.38;
      nod = -0.21;
      break;
    case 'astrology':
      raise = 2.48;
      side = 0.28;
      nod = -0.52;
      break;
    case 'thieving':
      raise = 1.62;
      side = -0.53;
      r.head.rotation.y += w * 0.58 * sin(PI * 2 * u);
      break; // keep watch
    case 'agility':
      raise = 2.43;
      side = 0.57 + 0.29 * pulse;
      break; // pace the runner
    case 'farming':
      raise = 0.76;
      side = 0.33 + 0.27 * pulse;
      nod = 0.42;
      break;
    case 'township':
      raise = 1.78 + 0.33 * pulse;
      side = 0.69;
      break;
    case 'prayer':
      raise = 0.98;
      side = -0.54;
      r.torso.rotation.x += 0.27 * w;
      nod = 0.31;
      break;
  }
  r.left.rotation.x = T.MathUtils.lerp(r.left.rotation.x, -raise, w);
  r.left.rotation.z = T.MathUtils.lerp(r.left.rotation.z, -side, w);
  r.head.rotation.x += w * (nod + 0.102 * pulse);
}

// The quarry and grove have no resident shopkeeper. Their apprentices
// tend the supply racks during daylight, away from roads and gathering spots.
function apprentices(sc) {
  const crew = new Map();
  for (const [mode, role, x, z] of [
    ['woodcutting', 'fletching', -19.23, -8.89],
    ['mining', 'smithing', 18.18, -8.14],
  ]) {
    const rig = siteWorker(sc.scene, role);
    const rack = sc.growth.yards.get(mode).parent.position;
    rig.root.name = mode + ' apprentice';
    rig.root.scale.setScalar(0.79);
    rig.root.position.set(x, rack.y, z);
    rig.yaw = Math.atan2(rack.x - x, rack.z - z);
    rig.role = role;
    rig.dressWeather = villageWeather(rig, role);
    rig.daily = { place: 'work' };
    if (mode === 'woodcutting') {
      const load = rig.right.getObjectByName('fletching hand prop');
      load.visible = false;
      const logs = detail(rig.right, (add) => {
        for (let i = -1; i <= 1; i++) {
          const y = i === 0 ? 0.136 : 0;
          add('drum', 0x734726, i * 0.093, y, 0, 0.176, 0.543, 0.176, 0, 0, PI / 2);
          add('drum', 0xffd59a, i * 0.093, y, 0.273, 0.145, 0.012, 0.145, 0, 0, PI / 2);
        }
      });
      logs.position.copy(load.position);
    }
    crew.set(mode, rig);
  }
  return crew;
}

export class WorkLife {
  constructor(sc) {
    this.sc = sc;
    this.apprentices = apprentices(sc);
    this.colleaguesBySkill = new Map([...sc.world.residents, ...this.apprentices]);
    this.rest = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
    this.point = new T.Vector3();
    this.eye = new T.Vector3();
    this.aim = new T.Vector3();
    this.cycle = 0;
    this.age = 0;
    this.nextHelp = {};
    this.completed = {};
    this.samples = {};
    this.accessories = accessories();
    this.rot = new T.Quaternion();
    this.belt = new T.Vector3(0.448, 0.842, -0.035);
    this.sheathed = new T.Quaternion().setFromEuler(new T.Euler(-1.94, 0, -0.13));
    this.stars = new T.InstancedMesh(
      new T.OctahedronGeometry(0.09),
      new T.MeshBasicMaterial({ toneMapped: false }),
      18,
    );
    this.stars.name = 'Masterwork sparkles';
    this.stars.visible = this.stars.frustumCulled = false;
    sc.scene.add(this.stars);
    this.pivot = new T.Object3D();
    this.reward = new T.Group();
    this.reward.name = 'Bonus item';
    sc.scene.add(this.reward);
    this.sweat = detail(sc.hero.headGroup, (a) => a('gem', 0xaceaff, 0, 0, 0, 0.073, 0.139, 0.067));
    this.sweat.visible = false;
  }

  change(act) {
    this.flourish = null;
    this.cycle = this.completed[act?.type] || 0;
    this.finishVisit();
    this.clearReward();
    this.age = 0;
    this.disposeTool();
    if (!this.carry) return;
    this.stow = this.carry;
    this.carry = null;
    if (act?.type === 'combat' || act?.pet) this.disposeTool();
  }
  disposeTool(tool = this.stow) {
    if (!tool) return;
    tool.removeFromParent();
    tool.geometry.dispose();
    tool.material.dispose();
    if (tool === this.stow) this.stow = null;
  }

  tools(h) {
    // Keep a dedicated copy. Gear buffers are disposed on the next outfit
    // swap while the outgoing tool still needs to return to its belt.
    if (professions[h.mode]) {
      const mesh = implement(this.sc, this.accessories);
      if (mesh && (this.source !== mesh || !this.carry)) {
        if (this.carry) this.disposeTool(this.carry);
        this.source = mesh;
        this.carry = new T.Mesh(mesh.geometry.clone(), mesh.material.clone());
        this.carry.name = h.mode + ' travel tool';
        h.root.add(this.carry);
      }
    }
    if (this.carry) this.carry.visible = false;
    const tool = this.stow || this.carry;
    if (!tool) return;
    if (!this.stow && !h.isMoving) return;
    // Never take an arm away from a working pose, especially the two-handed pick.
    const available = h.isMoving || h.mode === 'idle';
    const d = h.root.position.distanceTo(h.targetPos);
    const u = this.stow ? 1 - ease(this.age, 0, 0.34) : 1 - ease(d, 0.24, 5.89);
    const grip = ease(u, 0, 0.39);
    if (available) {
      h.handItemGroup.visible = false;
      gesture(
        h,
        'right',
        ease(u, 0, 0.18),
        0.44,
        0.87 + 0.39 * u,
        0.015 + 0.49 * u,
        -1.94 + 1.51 * u,
        this.rest,
      );
    }
    const hand = h.rightWrist.localToWorld(this.point.set(0, 0, 0.079));
    h.root.worldToLocal(hand);
    h.rightWrist
      .getWorldQuaternion(this.rot)
      .premultiply(this.pivot.quaternion.copy(h.root.quaternion).invert());
    tool.visible = true;
    tool.position.copy(this.belt).lerp(hand, available ? grip : 0);
    tool.quaternion.copy(this.sheathed).slerp(this.rot, available ? grip : 0);
    tool.scale.setScalar(0.66 + 0.34 * grip);
    if (this.stow && u <= 0) this.disposeTool();
  }

  clearReward() {
    if (this.flare?.owned)
      this.reward.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
    this.reward.clear();
    this.reward.visible = this.stars.visible = false;
    this.flare = null;
  }

  celebrate(kind, id) {
    const sc = this.sc;
    const mastery = kind === 'mastery';
    const hue = mastery
      ? professions[sc.hero.mode][2]
      : kind === 'perfect'
        ? 0xffdc73
        : kind === 'mark'
          ? 0xf8a3ff
          : 0x7fffe7;
    const word = mastery
      ? 'Mastery ' + id
      : kind === 'perfect'
        ? 'Perfect!'
        : kind === 'mark'
          ? 'Mark discovered'
          : ITEMS[id]?.name || 'Rare find';
    this.clearReward();
    const rare = kind === 'rare' && ITEMS[id];
    // Perfect crafts display the extra copy produced by the real double roll.
    const item = rare ? itemModel(rare) : kind === 'perfect' ? sc.handwork.product?.clone() : null;
    this.flare = { age: 0, kind, owned: !!rare };
    if (item) {
      item.visible = true;
      item.rotation.set(0, 0, 0);
      item.scale.setScalar(1);
      item.position.set(0, 0, 0);
      const box = new T.Box3().setFromObject(item);
      box.getCenter(item.position).negate();
      const size = box.getSize(this.point);
      this.flare.unit = 0.61 / Math.max(0.001, size.x, size.y, size.z);
      this.reward.add(item);
    }
    for (let i = 0; i < this.stars.instanceMatrix.count; i++)
      this.stars.setColorAt(i, new T.Color(i % 3 ? hue : 0xffffdf));
    this.stars.instanceColor.needsUpdate = true;
    sc.effects.spawnText(sc.hero.root.position, word, '#fff0a2', 1.08, 1.82);
  }

  complete(result) {
    const sc = this.sc;
    const mode = result.skill;
    if (mode !== sc.hero.mode) return;
    this.cycle = this.completed[mode] = (this.completed[mode] || 0) + 1;
    if (result.rare) this.celebrate('rare', result.rare);
    else if (result.perfect) this.celebrate('perfect');
    else if (!result.burnt && result.targetId && professions[mode]) {
      const xp = sc.account?.mastery?.[mode + ':' + result.targetId] || 0;
      const rank = [99, 75, 50, 25].find((level) => xp >= xpForLevel(level));
      // Higher recipe mastery brings the flourish back more often.
      if (rank && this.cycle % (rank === 99 ? 5 : rank >= 75 ? 8 : 12) === 1) {
        this.celebrate('mastery', rank);
        this.flare.rank = rank;
      }
    }
    // One-off skills (planting, offerings, building) alternate across visits too.
    const variant = this.cycle % 9;
    if (!result.burnt && (variant % 3 === 0 || result.perfect || result.rare || result.goldenDust))
      this.flourish = { age: 0, variant: result.perfect || result.rare || result.goldenDust ? 3 : variant };
    if (result.burnt || sc.elapsedTime < (this.nextHelp[mode] || 0) || this.help) return;
    let closest = 5.65,
      helper;
    for (const [id, rig] of this.colleaguesBySkill) {
      if (!availableToHelp(rig)) continue;
      const d = rig.root.getWorldPosition(this.point).distanceTo(sc.hero.root.position);
      if (d > 1 && d < 5.65 && (id === mode || d < closest)) {
        closest = d;
        helper = rig;
        if (id === mode) break;
      }
    }
    if (!helper) return;
    const praise = sc.account?.skills?.[mode] >= xpForLevel(75);
    this.help = { helper, mode, age: 0, assist: !praise || this.cycle % 2 === 0 };
    if (this.help.assist && samples[mode]) {
      const prop = (this.samples[mode] ??= villageProp(samples[mode], helper.left));
      prop.name = mode + ' assistance';
      helper.left.add(prop);
      prop.visible = false;
      delete prop.userData.interact;
      this.help.prop = prop;
    }
    this.nextHelp[mode] = sc.elapsedTime + 12;
  }

  finishVisit() {
    this.help?.prop?.removeFromParent();
    this.help = null;
  }

  colleagues(h, dt, t) {
    const { environment, camera, controls, following } = this.sc;
    for (const r of this.apprentices.values()) {
      r.root.visible = (environment?.night || 0) < 0.69 && !(environment?.storm > 0.2);
      if (!r.root.visible) continue;
      r.root.rotation.y = r.yaw;
      villageMotion(r, r.role, t, 0, 0, 0.57 + 0.33 * sin(t * 1.44));
      r.dressWeather(t, environment || {}, 'work');
    }
    // Keep passing residents from filling the close-up. The daily schedule
    // restores visibility next frame and controls people who are indoors.
    if (following && !h.isMoving && professions[h.mode]) {
      const ray = this.aim.subVectors(controls.target, camera.position);
      const length = ray.length();
      ray.normalize();
      for (const rig of this.colleaguesBySkill.values()) {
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
    const u = (visit.age += dt) / (this.sc.cue ? 0.63 : 1.68);
    if (u >= 1 || !availableToHelp(r) || visit.mode !== h.mode || h.isMoving) {
      this.finishVisit();
      return;
    }
    const w = ease(u, 0, 0.2) * (1 - ease(u, 0.73, 1));
    const pos = r.root.getWorldPosition(this.point);
    const angle = Math.atan2(h.root.position.x - pos.x, h.root.position.z - pos.z) - r.root.rotation.y;
    r.root.rotation.y += Math.atan2(sin(angle), cos(angle)) * w;
    if (visit.assist) {
      assist(r, visit.mode, w, u);
      if (visit.prop) {
        visit.prop.visible = true;
        visit.prop.scale.setScalar(0.88 * w);
      }
    } else {
      // Quiet acknowledgement in the shrine and market. An open-handed
      // cheer elsewhere leaves the villager's own right-hand tool at rest.
      const quiet = h.mode === 'prayer' || h.mode === 'thieving';
      r.head.rotation.x += w * (0.18 + 0.17 * sin(6 * PI * u));
      r.torso.rotation.x += w * (quiet ? 0.28 : 0.09);
      r.left.rotation.x = T.MathUtils.lerp(r.left.rotation.x, quiet ? -1.1 : -2.49, w);
      r.left.rotation.z = T.MathUtils.lerp(
        r.left.rotation.z,
        quiet ? 0.46 : -0.45 + 0.32 * sin(6 * PI * u),
        w,
      );
    }
  }

  variation(h, dt) {
    const mode = h.mode;
    const { variant } = this.flourish;
    // First put the log or fish away. A second action can already have started.
    if (variant !== 3 && this.sc.handwork.finish && (mode === 'woodcutting' || mode === 'fishing')) return;
    const u = Math.min(1, (this.flourish.age += dt) / 0.64);
    if (u >= 1) this.flourish = null;
    const w = sin(PI * u) ** 2;
    // The inspection follows the workpiece. Preserve tool contact during the
    // early strokes of a fast recipe and the entire mining swing.
    const handsFree =
      !h.workpiece &&
      !h.workshopActive &&
      mode !== 'mining' &&
      mode !== 'woodcutting' &&
      mode !== 'astrology';
    if (variant === 6) {
      h.headGroup.rotation.x += 0.22 * w;
      this.sweat.visible = true;
      this.sweat.position.set(-0.321, 0.398 - 0.28 * u, 0.351);
      this.sweat.scale.setScalar(w);
      if (handsFree && (h.skillPhase < 0.49 || this.sc.cue?.applied))
        gesture(h, 'left', w, -0.35 + 0.48 * u, 1.77, 0.36, -0.84, this.rest);
    } else if (variant === 0) {
      h.headGroup.rotation.x -= 0.29 * w;
      h.headGroup.rotation.z += 0.2 * w * sin(2 * PI * u);
      if (handsFree) {
        h.torsoGroup.rotation.x -= 0.14 * w;
        h.leftArmPivot.rotation.z -= 0.44 * w;
      }
    } else {
      const target = h.workpiece || this.sc.handwork.product;
      if (target?.visible) h.root.worldToLocal(target.getWorldPosition(this.point));
      else this.point.set(-0.3, 1.23, 0.51);
      h.headGroup.rotation.y += w * T.MathUtils.clamp(Math.atan2(this.point.x, this.point.z), -0.48, 0.48);
      h.headGroup.rotation.x += w * T.MathUtils.clamp(1.53 - this.point.y, -0.35, 0.33);
      h.headGroup.rotation.z += 0.119 * w;
    }
    // Trade-specific accents, timed to the wind-down, never the contact.
    const nod = w * sin(2 * PI * u);
    switch (mode) {
      case 'woodcutting':
        h.headGroup.rotation.y += 0.32 * nod;
        break;
      case 'mining':
        h.headGroup.rotation.z += 0.23 * nod;
        break;
      case 'fishing':
        h.headGroup.rotation.y -= 0.26 * w;
        break;
      case 'firemaking':
        h.headGroup.rotation.x += 0.19 * nod;
        break;
      case 'cooking':
        h.headGroup.rotation.x -= 0.23 * w;
        break;
      case 'smithing':
        h.headGroup.rotation.y += 0.28 * w;
        break;
      case 'crafting':
        h.headGroup.rotation.z -= 0.24 * w;
        break;
      case 'fletching':
        h.headGroup.rotation.y += w * 0.33 * sin(PI * (u - 0.5));
        break;
      case 'runecrafting':
        h.headGroup.rotation.z += 0.16 * w * cos(4 * PI * u);
        break;
      case 'herblore':
        h.headGroup.rotation.x += 0.12 * w * cos(4 * PI * u);
        break;
      case 'summoning':
        h.headGroup.rotation.x -= 0.32 * w;
        break;
      case 'astrology':
        h.headGroup.rotation.x -= 0.24 * w;
        h.headGroup.rotation.y += 0.2 * nod;
        break;
      case 'thieving':
        h.headGroup.rotation.y += 0.61 * nod;
        break;
      case 'agility':
        h.headGroup.rotation.x += 0.17 * w;
        break;
      case 'farming':
        h.headGroup.rotation.y -= 0.33 * nod;
        break;
      case 'township':
        h.headGroup.rotation.x -= 0.37 * w;
        h.headGroup.rotation.y += 0.21 * nod;
        break;
      case 'prayer':
        h.headGroup.rotation.x += 0.37 * w;
        break;
    }
  }

  update(h, dt, t) {
    this.age += dt;
    if (this.sc.account !== this.account) {
      this.account = this.sc.account;
      this.nextHelp = {};
      this.completed = {};
      this.cycle = 0;
    }
    this.sweat.visible = this.stars.visible = this.reward.visible = false;
    this.colleagues(h, dt, t);
    this.tools(h);
    if (!professions[h.mode] || h.isMoving) return;
    const p = h.skillPhase;
    h.headGroup.rotation.z += 0.034 * sin(2 * PI * p + this.cycle * 1.79);
    h.headGroup.rotation.y += 0.067 * sin(PI * p) * sin(this.cycle * 2.14 + t * 0.38);
    if (this.flourish) this.variation(h, dt);
    if (!this.flare) return;
    const u = (this.flare.age += dt) / 1.19;
    if (u >= 1) {
      this.clearReward();
      return;
    }
    const { kind, unit } = this.flare;
    const perfect = kind === 'perfect';
    const show = ease(u, 0, 0.28) * (1 - ease(u, 0.68, 1));
    const center = h.root.localToWorld(this.point.set(-0.41, 0.93, 0.48));
    // A find arcs out of the rock or purse. The extra craft rises above the
    // supporting hand. Both settle into the pack before the sparkle fades.
    if (unit) {
      if (perfect) h.leftWrist.getWorldPosition(center);
      else center.lerp(h.lookTarget, 0.63 * (1 - ease(u, 0, 0.32)));
      center.y += (perfect ? 0.74 : 1.04) * sin(PI * ease(u, 0, 1));
      center.lerp(h.root.localToWorld(this.aim.set(-0.4, 0.86, -0.26)), ease(u, 0.65, 1));
      this.reward.visible = true;
      this.reward.position.copy(center);
      this.reward.scale.setScalar(unit * show);
      this.reward.rotation.set(-0.21, (perfect ? 1 : 2) * PI * u, 0.12 * sin(6 * PI * u));
      h.headGroup.rotation.x -= show * 0.19;
      h.headGroup.rotation.y -= show * 0.21;
    }
    const star = this.pivot;
    const bright = sin(Math.PI * u) ** 0.55;
    for (let i = 0; i < this.stars.instanceMatrix.count; i++) {
      const a = i * 2.4 + u * 3.1;
      const radius = perfect ? 0.48 + 0.21 * sin(PI * u) : (0.37 + 0.46 * u) * (i % 2 ? 0.81 : 1);
      star.position.copy(center);
      star.position.x += radius * sin(a);
      star.position.z += radius * cos(a);
      star.position.y += perfect ? 0.18 * sin(a * 2) : u * (1.29 + (i % 4) * 0.12) - 0.31 + 0.25 * sin(a * 2);
      if (kind === 'mastery') {
        const theta = (i / this.stars.instanceMatrix.count) * 2 * PI + 2.6 * u;
        const spread = 0.31 + 0.19 * sin(PI * u);
        star.position.copy(h.root.position);
        star.position.x += spread * cos(theta);
        star.position.z += spread * sin(theta);
        star.position.y += 2.51 + 0.26 * u + 0.086 * cos(theta * (this.flare.rank === 99 ? 6 : 4));
      }
      star.scale.set(0.68, 1.61, 0.68).multiplyScalar(bright * (0.79 + 0.24 * sin(i + u * 23)));
      star.rotation.set(0, a, 0.22 * cos(a));
      star.updateMatrix();
      this.stars.setMatrixAt(i, star.matrix);
    }
    this.stars.instanceMatrix.needsUpdate = true;
    this.stars.visible = true;
  }
}
