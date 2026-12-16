import * as T from 'three';
import { tradeNames } from './Trades.js';
import { itemModel } from './ItemModels.js';
import { detail } from './Art.js';
import { benchPose, reach } from './SkillMotion.js';
import { buildLot } from './Workshops.js';
import {
  ITEMS,
  TREES,
  MINING_ORES,
  FISH_LIST,
  FIREMAKING_LOGS,
  COOKING_RECIPES,
  SMITHING_RECIPES,
  CRAFTING_RECIPES,
  FLETCHING_RECIPES,
  RUNECRAFTING_RECIPES,
  HERBLORE_POTIONS,
  SUMMONING_FAMILIARS,
  TOWNSHIP_BUILDINGS,
} from '../data/gameData.js';

const tables = {
  woodcutting: TREES,
  mining: MINING_ORES,
  fishing: FISH_LIST,
  firemaking: FIREMAKING_LOGS,
  cooking: COOKING_RECIPES,
  smithing: SMITHING_RECIPES,
  crafting: CRAFTING_RECIPES,
  fletching: FLETCHING_RECIPES,
  runecrafting: RUNECRAFTING_RECIPES,
  herblore: HERBLORE_POTIONS,
  summoning: SUMMONING_FAMILIARS,
};
const ease = T.MathUtils.smoothstep;
const benches = new Set(['township', 'fletching']);
const emptyHands = new Set(['herblore', 'summoning', 'runecrafting', 'prayer', 'thieving']);
function token(mode) {
  const group = new T.Group();
  detail(group, (add) => {
    if (mode === 'township') {
      add('box', 0xffdf99, 0, 0, 0, 1, 0.74, 0.85);
      add('roof', 0xb44637, 0, 0.62, 0, 1.22, 0.68, 1.1);
      add('box', 0x764337, 0, -0.11, 0.44, 0.25, 0.52, 0.05);
      for (const s of [-1, 1]) add('box', 0x66bbcb, s * 0.32, 0.09, 0.44, 0.19, 0.22, 0.04);
      add('box', 0x914836, 0.32, 0.79, -0.15, 0.2, 0.49, 0.21);
      add('box', 0xffeacc, 0.32, 1.04, -0.15, 0.24, 0.09, 0.25);
      add('box', 0x624333, 0, -0.38, 0, 1.13, 0.1, 1);
    } else if (mode === 'thieving') {
      add('stone', 0x974527, 0, -0.17, 0, 0.82, 0.78, 0.69);
      add('drum', 0x622f24, 0, 0.16, 0, 0.45, 0.21, 0.43);
      add('drum', 0xfec44a, 0, 0.18, 0, 0.51, 0.085, 0.48);
      add('gem', 0xffd55c, 0, -0.14, 0.331, 0.23, 0.32, 0.08);
      for (const s of [-1, 1]) add('stone', 0xc26338, s * 0.12, 0.33, 0, 0.32, 0.24, 0.34, 0, 0, -s * 0.35);
    } else if (mode === 'prayer') {
      add('gem', 0xffdc6e, 0, 0, 0, 0.48, 0.93, 0.48);
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          add(
            'stone',
            i === 1 ? 0xeeae54 : 0xfff3cb,
            s * (0.32 + i * 0.11),
            0.17 - i * 0.099,
            0,
            0.18,
            0.65 - i * 0.12,
            0.16,
            0,
            0,
            -s * (0.35 + i * 0.35),
          );
    } else if (mode === 'astrology') {
      for (let i = 0; i < 4; i++)
        add('gem', i % 2 ? 0xffffbf : 0xffb834, 0, 0, 0, 0.23, i % 2 ? 0.93 : 1.35, 0.23, (i * Math.PI) / 4);
      add('gem', 0xfffad4, 0, 0, 0.09, 0.39, 0.39, 0.39);
    } else {
      for (let i = 0; i < 3; i++)
        add('drum', i % 2 ? 0xe69520 : 0xffcf38, (i - 1) * 0.19, i * 0.13, 0, 0.62, 0.12, 0.62);
    }
  });
  return group;
}
function prop(id, town = false) {
  const lot = town ? TOWNSHIP_BUILDINGS.findIndex((b) => b.id === id) : -1;
  const mesh =
    lot >= 0
      ? detail(new T.Group(), (add) => buildLot(add, id, lot))
      : ITEMS[id]
        ? itemModel(ITEMS[id])
        : token(id);
  const box = new T.Box3().setFromObject(mesh),
    size = box.getSize(new T.Vector3());
  mesh.position.copy(box.getCenter(new T.Vector3())).negate();
  const pivot = new T.Group();
  pivot.add(mesh);
  // Item models lead with the body colour (bark, potion dye, gemstone facet).
  const colours = (mesh.geometry ?? mesh.children[0]?.geometry)?.attributes.color;
  pivot.userData.tone = colours ? new T.Color().fromBufferAttribute(colours, 0) : new T.Color();
  pivot.userData.itemId = id;
  pivot.userData.unit = 1 / Math.max(size.x, size.y, size.z);
  pivot.name = 'In hand · ' + (TOWNSHIP_BUILDINGS[lot]?.name || ITEMS[id]?.name || id);
  return pivot;
}

export class Handwork {
  constructor(hero) {
    this.hero = hero;
    this.root = new T.Group();
    this.extras = [];
    hero.root.add(this.root);
    this.tip = new T.Vector3();
    this.palm = new T.Vector3();
    this.end = new T.Vector3();
    this.inverse = new T.Matrix4();
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(27), 3));
    this.line = new T.Line(
      geometry,
      new T.LineBasicMaterial({ color: 0xffffde, transparent: true, opacity: 0.85 }),
    );
    this.line.frustumCulled = false;
    this.float = new T.Group();
    detail(this.float, (add) => {
      add('stone', 0xf13837, 0, 0, 0, 0.15, 0.21, 0.15);
      add('drum', 0xfff5da, 0, 0, 0, 0.16, 0.054, 0.16);
    });
    this.root.add(this.line, this.float);
  }
  prepare(mode, id) {
    const key = mode + ':' + id;
    if (this.key === key) return;
    this.key = key;
    this.charred = false;
    for (const mesh of [this.product, this.material, ...this.extras]) {
      if (!mesh) continue;
      mesh.removeFromParent();
      mesh.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
    }
    const recipe = tables[mode]?.find((r) => r.id === id);
    this.extras.length = 0;
    const [source, ...others] = Object.keys(recipe?.ingredients || {});
    const output = recipe?.itemId ?? id ?? mode;
    if ((tables[mode] || mode === 'farming') && !ITEMS[output]) {
      this.product = this.material = null;
      return;
    }
    this.product = prop(output, mode === 'township');
    this.material = source ? prop(source) : null;
    this.root.add(this.product);
    if (this.material) this.root.add(this.material);
    for (const ingredient of others) {
      const mesh = prop(ingredient);
      mesh.visible = false;
      this.extras.push(mesh);
      this.root.add(mesh);
    }
  }
  // Bring every secondary ingredient into the workpiece in recipe order.
  feed(p, start, end, x, y, z, X, Y, Z, width = 0.27) {
    const n = this.extras.length;
    for (let i = 0; i < n; i++) {
      const mesh = this.extras[i];
      const delay = (end - start) * 0.41 / n;
      const u = ease(p, start + delay * i, end - delay * (n - 1 - i));
      mesh.visible = u < 1;
      if (!mesh.visible) continue;
      const dx = (i - (n - 1) / 2) * width * 1.14;
      mesh.position.set(
        T.MathUtils.lerp(x + dx, X, u),
        T.MathUtils.lerp(y, Y, u) + 0.26 * Math.sin(Math.PI * u),
        T.MathUtils.lerp(z + 0.05 * Math.abs(dx), Z, u),
      );
      mesh.rotation.set(0.13 + 0.37 * u, 0.22 + 1.06 * u, -0.23 * dx);
      mesh.scale.setScalar(width * mesh.userData.unit * (1 - ease(u, 0.6, 1)));
    }
  }
  offer(p, start, end) {
    if (!this.material?.visible || !this.extras.length) return;
    const { x, y, z } = this.material.position;
    this.feed(p, start, end, x, y + 0.367, z, x, y, z, 0.255);
  }
  complete(payload) {
    this.finish = { ...payload, age: 0 };
  }
  update(act, t, dt) {
    const h = this.hero,
      mode = h.mode;
    this.root.visible = false;
    h.workpiece = null;
    h.shieldGroup.visible = mode === 'idle' || mode === 'combat';
    h.handItemGroup.visible = !emptyHands.has(mode) && !(mode === 'farming' && !act?.plant);
    h.skillImpact = act?.impact;
    if (!act || mode === 'idle' || mode === 'combat' || this.finish?.skill !== mode) this.finish = null;
    if (!act || mode === 'idle' || mode === 'combat' || mode === 'pet' || h.isMoving) return;
    const p = h.skillPhase;
    const selected =
      act.trees?.[0]?.id ??
      act.recipeId ??
      act.fishId ??
      act.logId ??
      act.oreId ??
      act.propId ??
      act.buildingId;
    const completed = this.finish?.targetId;
    if (
      completed &&
      tables[mode] &&
      completed !== selected &&
      !act.trees?.some((tree) => tree.id === completed)
    )
      this.finish = null;
    const done = this.finish;
    const id = (tables[mode] ? done?.targetId : null) ?? selected;
    this.prepare(mode, id);
    if (!this.product) return;
    for (const mesh of this.extras) mesh.visible = false;
    if (mode === 'cooking' && this.charred !== !!done?.burnt) {
      this.charred = !!done?.burnt;
      this.product.traverse((mesh) => {
        if (mesh.isMesh) mesh.material.color.setHex(this.charred ? 0x5f3b30 : 0xffffff);
      });
    }
    const age = done?.age ?? 0;
    // Short recipes need both hands back for the first stroke of the next cycle.
    const inspection = tradeNames.has(mode) ? 0.155 : 0.26;
    const progress = done ? Math.max(age / 0.7, p < 0.5 ? p / inspection : 0) : 0;
    const show = done ? 1 - ease(progress, 0.56, 1) : 0;
    if (done) {
      done.age += dt;
      if (progress >= 1) this.finish = null;
    }
    this.root.visible = true;
    const catching = mode === 'fishing';
    this.line.visible = this.float.visible = catching;
    // The workshop resolves both hands and uses these same recipe meshes.
    if (tradeNames.has(mode)) {
      this.showResult = done ? show : null;
      return;
    }
    const lift = done
      ? show
      : act.instant && mode !== 'township'
        ? 0
        : ease(p, 0.75, 0.99);
    if (benches.has(mode)) {
      if (done) benchPose(h, mode, p, show);
    } else if (mode !== 'summoning' && mode !== 'runecrafting' && mode !== 'agility' && mode !== 'thieving') {
      h.leftArmPivot.rotation.x -= 0.61 * lift;
      h.leftElbow.rotation.x -= 0.3 * lift;
      h.leftArmPivot.rotation.z += 0.2 * lift;
    }
    if (mode !== 'agility') h.headGroup.rotation.x -= 0.1 * lift;
    if (catching) h.rightArmPivot.rotation.x -= 0.55 * lift;
    if (mode === 'farming' && !act.plant && act.plotIdx >= 2) {
      const bush = act.plotIdx < 4;
      const pick = Math.sin(Math.PI * ease(p, 0.16, 0.84));
      const bend = bush ? 0.68 : 0.42;
      h.torsoGroup.rotation.x = 0.18 + (bend - 0.18) * pick;
      const flex = 0.16 + (bush ? 0.45 : 0.12) * pick;
      h.leftLeg.rotation.x = h.rightLeg.rotation.x = -flex;
      h.leftKnee.rotation.x = h.rightKnee.rotation.x = 2 * flex;
      h.step.position.y = 0.72 * (Math.cos(flex) - 1);
      reach(h, 'left', -0.18, 1.24 - (bush ? 0.51 : 0.16) * pick, 0.45 + 0.2 * pick);
      reach(h, 'right', 0.27, 1.01 + 0.19 * pick, 0.37 + 0.23 * pick);
    }
    h.root.updateWorldMatrix(true, false);
    this.inverse.copy(h.root.matrixWorld).invert();
    const palm = h.leftWrist.localToWorld(this.palm.set(0, -0.05, 0.09)).applyMatrix4(this.inverse);
    palm.y += 0.12;
    palm.z += 0.11;
    const item = this.product;
    let size = 0.72;
    item.position.copy(palm);
    item.rotation.set(0.12, 0.34 * Math.sin(t * 3), 0.08 * Math.sin(t * 6));
    const transform = done ? 1 : ease(p, 0.32, 0.69);
    if (this.material) {
      this.material.visible = !done && transform < 1;
      this.material.position.copy(palm);
      this.material.rotation.copy(item.rotation);
      this.material.scale.setScalar(this.material.userData.unit * 0.55 * (1 - transform));
      size *= done ? show : transform;
    }
    if (catching) {
      const pull = done ? 1 - ease(progress, 0.7, 1) : ease(p, 0.71, 0.99);
      const tip = h.handItemGroup.localToWorld(this.tip.set(0, 0.58, 1.69)).applyMatrix4(this.inverse);
      const end = this.end.copy(h.lookTarget);
      end.y = 0.14 + 0.043 * Math.sin(t * 5);
      end.applyMatrix4(this.inverse).lerp(palm, pull);
      end.y += Math.sin(Math.PI * pull) * 1.27;
      item.position.copy(end);
      item.rotation.z = 0.58 * Math.sin(21 * t) + 0.8 * (1 - pull);
      item.rotation.y = -0.92 + 0.25 * Math.sin(t * 13);
      size = 1.05 * (done ? 1 - ease(progress, 0.55, 0.73) : ease(p, 0.72, 0.8));
      this.float.position.copy(end);
      this.float.visible = pull < 0.98;
      const attr = this.line.geometry.attributes.position;
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        attr.setXYZ(
          i,
          tip.x + (end.x - tip.x) * u,
          tip.y + (end.y - tip.y) * u - 0.18 * (1 - pull) * Math.sin(Math.PI * u),
          tip.z + (end.z - tip.z) * u,
        );
      }
      attr.needsUpdate = true;
    } else if (mode === 'mining' || mode === 'woodcutting') {
      const reach = done ? 1 : ease(p, 0.74, 0.98);
      item.position.copy(h.lookTarget).applyMatrix4(this.inverse);
      item.position.y = mode === 'mining' ? 0.53 : 0.77;
      item.position.lerp(palm, reach);
      item.position.y += 0.62 * Math.sin(reach * Math.PI);
      item.rotation.z += Math.PI * (1 - reach);
      size *= done ? show : ease(p, 0.74, 0.81);
    } else if (mode === 'farming') {
      const ground = this.end.set(
        0,
        act.plant ? 0.26 : act.plotIdx >= 4 ? 1.15 : act.plotIdx >= 2 ? 0.82 : 0.51,
        0.86,
      );
      const impact = act.impact ?? (act.plant ? 0.58 : 0.5);
      const transfer = act.plant ? ease(p, impact - 0.26, impact) : 1 - ease(p, impact, impact + 0.22);
      item.position.lerp(ground, transfer);
      item.position.y += 0.12 * Math.sin(transfer * Math.PI);
      item.rotation.z += transfer * (act.plant ? 0.83 : -0.31);
      size = act.plant ? 0.41 * (1 - ease(transfer, 0.6, 1)) : 0.7 * ease(p, impact - 0.035, impact + 0.08);
    } else if (mode === 'prayer' && act.propId) {
      const impact = act.impact ?? 0.57;
      const drop = done ? 1 : ease(p, impact - 0.32, impact);
      const target = this.end.set(0, 0.02, 0.86);
      item.position.lerp(target, drop);
      item.position.y += Math.sin(drop * Math.PI) * 0.13;
      item.rotation.z += drop * 0.75;
      size *= 1 - ease(p, impact - 0.05, impact + 0.15);
      if (done) size = 0;
    } else if (mode === 'thieving') {
      h.rightWrist.getWorldPosition(item.position).applyMatrix4(this.inverse);
      item.position.y += 0.14;
      item.position.z += 0.08;
      item.rotation.z = 0.33 * Math.sin(6.28 * p);
      size = 0.42 * (done ? show : ease(p, 0.64, 0.73));
    } else if (mode === 'agility') {
      size = act.building ? 0 : 0.44 * (done ? show : ease(p, 0.81, 0.95));
      item.position.y += 0.25 * Math.sin(lift * Math.PI);
    } else if (mode === 'summoning' || mode === 'runecrafting') {
      const right = h.rightWrist.getWorldPosition(this.tip).applyMatrix4(this.inverse);
      item.position.lerp(right, 0.5);
      item.position.z = Math.max(item.position.z + 0.16, 0.64);
      item.position.y += 0.19 + 0.06 * Math.sin(5 * t);
      item.rotation.y = t * 2.6;
      if (this.material) {
        this.material.position.copy(item.position);
        this.material.rotation.y = -t * 2.6;
      }
    } else if (mode === 'astrology' || mode === 'prayer') {
      item.position.y += 0.22 + 0.1 * Math.sin(5 * t);
      item.rotation.y = t * 2.6;
      size *= (done ? show : ease(p, 0.19, 0.66)) * 0.75;
    } else if (mode === 'fletching') {
      const recipe = id ?? '';
      const bow = /longbow|shortbow/.test(recipe);
      const length = bow
        ? recipe.includes('longbow')
          ? 1.52
          : 1.26
        : recipe.includes('crossbow')
          ? 1.04
          : recipe.includes('javelin')
            ? 1.25
            : recipe.includes('bolt')
              ? 0.74
              : 0.96;
      const form = done ? 1 : ease(p, 0.14, 0.48);
      const stroke = Math.sin(6 * Math.PI * p) * (1 - lift);
      // Lay the model along the mat, cancelling the inventory icon's diagonal.
      // The off-hand turns the finished piece towards the player for inspection.
      item.rotation.set(
        1.41 + lift * 0.97,
        0.065 * stroke + 0.12 * lift,
        -Math.PI / 2 - item.children[0].rotation.z + lift * 0.21,
      );
      item.position.x += 0.192 - 0.18 * lift;
      item.position.y += (bow ? 0.035 - 0.15 * lift : -0.025 - 0.036 * lift) + 0.012 * stroke;
      item.position.z += bow ? 0.15 - 0.05 * lift : 0.035;
      this.feed(done ? 1 : p, 0.15, 0.51, 0.35, 1.08, 0.94, item.position.x, item.position.y, item.position.z);
      size = length * (done ? show : form);
      const raw = this.material;
      if (raw) {
        const strung = bow && !recipe.endsWith('_u');
        raw.visible = form < 1;
        raw.position.copy(item.position);
        raw.rotation.copy(item.rotation);
        raw.rotation.z += item.children[0].rotation.z - raw.children[0].rotation.z;
        const span = (strung ? length : 0.64) * (1 - form) * raw.userData.unit;
        raw.scale.setScalar(span);
        if (/bow_u$|crossbow|javelin|shafts/.test(recipe)) {
          raw.rotation.set(0, Math.PI / 2 - raw.children[0].rotation.y, 0);
          raw.children[0].scale.set(0.43, 0.54, 1.76);
          raw.position.z -= 0.096;
        }
      }
    } else if (benches.has(mode)) {
      // The off-hand holds the near edge while the hammer strikes the centre.
      const flat = 1 - lift;
      item.position.x += 0.265 * flat;
      item.position.y -= 0.069 * flat;
      item.position.z += 0.065 * flat;
      item.rotation.x *= lift;
      item.rotation.y *= lift;
      if (this.material) {
        this.material.position.copy(item.position);
        this.material.scale.y *= 0.48;
      }
      if (mode === 'township') size *= ease(p, 0.08, 0.72);
    }
    if (act.instant) size *= 1 - ease(p, 0.87, 1);
    item.visible = size > 0.005;
    h.workpiece = item.visible ? item : this.material?.visible ? this.material : null;
    item.scale.setScalar(size * item.userData.unit);
    if (mode === 'township') item.scale.y *= 0.3 + 0.7 * transform;
  }
}
