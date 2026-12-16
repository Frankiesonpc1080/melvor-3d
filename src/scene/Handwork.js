import * as T from 'three';
import { itemModel } from './ItemModels.js';
import { detail } from './Art.js';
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
function token(mode) {
  const group = new T.Group();
  detail(group, (add) => {
    if (mode === 'township') {
      add('box', 0xffdf99, 0, 0, 0, 1, 0.74, 0.85);
      add('roof', 0xb44637, 0, 0.62, 0, 1.22, 0.68, 1.1);
      add('box', 0x764337, 0, -0.11, 0.44, 0.25, 0.52, 0.05);
      for (const s of [-1, 1]) add('box', 0x66bbcb, s * 0.32, 0.09, 0.44, 0.19, 0.22, 0.04);
    } else if (mode === 'prayer' || mode === 'astrology') {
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
function prop(id) {
  const mesh = ITEMS[id] ? itemModel(ITEMS[id]) : token(id);
  const box = new T.Box3().setFromObject(mesh),
    size = box.getSize(new T.Vector3());
  mesh.position.copy(box.getCenter(new T.Vector3())).negate();
  const pivot = new T.Group();
  pivot.add(mesh);
  pivot.userData.unit = 1 / Math.max(size.x, size.y, size.z);
  pivot.name = 'In hand · ' + (ITEMS[id]?.name || id);
  return pivot;
}

export class Handwork {
  constructor(hero) {
    this.hero = hero;
    this.root = new T.Group();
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
    for (const mesh of [this.product, this.material]) {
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
    const source = Object.keys(recipe?.ingredients || {})[0];
    this.product = prop(recipe?.itemId || id || mode);
    this.material = source ? prop(source) : null;
    this.root.add(this.product);
    if (this.material) this.root.add(this.material);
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
    h.handItemGroup.visible = true;
    if (!act || mode === 'idle' || mode === 'combat' || this.finish?.skill !== mode) this.finish = null;
    if (!act || mode === 'idle' || mode === 'combat' || mode === 'pet' || h.isMoving) return;
    const p = h.skillPhase,
      done = this.finish;
    const id =
      (tables[mode] ? done?.targetId : null) ??
      act.trees?.[0]?.id ??
      act.recipeId ??
      act.fishId ??
      act.logId ??
      act.oreId ??
      act.propId;
    this.prepare(mode, done?.burnt ? 'burnt_fish' : id);
    const age = done?.age ?? 0;
    const show = done ? 1 - ease(age, 0.48, 0.78) : 0;
    if (done && (done.age += dt) > 0.78) this.finish = null;
    this.root.visible = true;
    const catching = mode === 'fishing';
    this.line.visible = this.float.visible = catching;
    const lift = done ? show : mode === 'firemaking' || act.instant ? 0 : ease(p, 0.75, 0.99);
    h.leftArmPivot.rotation.x -= 0.61 * lift;
    h.leftElbow.rotation.x -= 0.3 * lift;
    h.leftArmPivot.rotation.z += 0.2 * lift;
    h.headGroup.rotation.x += 0.12 * lift;
    if (catching) h.rightArmPivot.rotation.x -= 0.55 * show;
    h.root.updateWorldMatrix(true, false);
    this.inverse.copy(h.root.matrixWorld).invert();
    const palm = h.leftWrist.localToWorld(this.palm.set(0, -0.05, 0.09)).applyMatrix4(this.inverse);
    palm.y += 0.12;
    palm.z += 0.11;
    const item = this.product;
    let size = 0.8;
    item.position.copy(palm);
    item.rotation.set(0.12, 0.34 * Math.sin(t * 3), 0.08 * Math.sin(t * 6));
    const transform = ease(p, 0.32, 0.69);
    if (this.material) {
      this.material.visible = !done && transform < 1;
      this.material.position.copy(palm);
      this.material.rotation.copy(item.rotation);
      this.material.scale.setScalar(this.material.userData.unit * 0.55 * (1 - transform));
      size *= done ? show : transform;
    }
    if (catching) {
      const pull = done ? 1 - ease(age, 0.54, 0.78) : ease(p, 0.71, 0.99);
      const tip = h.handItemGroup.localToWorld(this.tip.set(0, 0.58, 1.69)).applyMatrix4(this.inverse);
      const end = this.end.copy(h.lookTarget);
      end.y = 0.14 + 0.043 * Math.sin(t * 5);
      end.applyMatrix4(this.inverse).lerp(palm, pull);
      end.y += Math.sin(Math.PI * pull) * 1.27;
      item.position.copy(end);
      item.rotation.z = 0.58 * Math.sin(21 * t) + 0.8 * (1 - pull);
      item.rotation.y = -0.92 + 0.25 * Math.sin(t * 13);
      size = 1.05 * (done ? 1 - ease(age, 0.4, 0.56) : ease(p, 0.72, 0.8));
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
      item.position.y = 0.65;
      item.position.lerp(palm, reach);
      item.position.y += 0.62 * Math.sin(reach * Math.PI);
      item.rotation.z += Math.PI * (1 - reach);
      size *= done ? show : ease(p, 0.74, 0.81);
    } else if (mode === 'firemaking' || (mode === 'prayer' && act.propId) || act.plant) {
      const drop = done ? 1 : ease(p, 0.38, 0.91);
      item.position.lerp(this.end.set(0, 0.1, 0.92), drop);
      item.rotation.z += drop * 0.75;
      size *= 1 - ease(drop, 0.73, 1);
    } else if (mode === 'thieving' || mode === 'agility') {
      size = 0.44 * (done ? show : ease(p, 0.77, 0.93));
      item.position.y += 0.25 * Math.sin(lift * Math.PI);
    } else if (mode === 'cooking') {
      item.rotation.x += 1.1 * (1 - lift);
      item.position.y += Math.max(0, Math.sin(4 * Math.PI * p)) * 0.23 * (1 - lift);
    } else if (mode === 'summoning' || mode === 'runecrafting' || mode === 'astrology' || mode === 'prayer') {
      item.position.y += 0.22 + 0.1 * Math.sin(5 * t);
      item.rotation.y = t * 2.6;
    } else if (mode === 'fletching') {
      item.rotation.z += 0.5 * Math.sin(p * 6.28);
      size *= 1.35;
    } else if (mode === 'herblore') {
      item.rotation.z += 0.24 * Math.sin(t * 8) * (1 - lift);
    } else if (mode === 'township') {
      size *= ease(p, 0.08, 0.72);
    }
    if (act.instant) size *= 1 - ease(p, 0.87, 1);
    item.visible = size > 0.005;
    h.workpiece = item.visible ? item : this.material?.visible ? this.material : null;
    item.scale.setScalar(size * item.userData.unit);
    if (mode === 'smithing' || mode === 'township' || mode === 'fletching')
      item.scale.y *= done ? 1 : 0.45 + 0.55 * transform;
  }
}
