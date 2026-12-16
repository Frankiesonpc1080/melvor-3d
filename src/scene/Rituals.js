import * as T from 'three';
import { RUNECRAFTING_RECIPES, SUMMONING_FAMILIARS } from '../data/gameData.js';
import { detail } from './Art.js';
import { reach } from './SkillMotion.js';
import { familiar } from './FamiliarSpirits.js';
import { MarketTargets, laneFor } from './MarketTargets.js';

const { sin, cos, PI, max, min } = Math,
  tau = 2 * PI,
  ease = T.MathUtils.smoothstep;
const gold = 0xffbd54,
  pearl = 0xfff9dd,
  bronze = 0x8d502d,
  jade = 0x2be4ca,
  cobalt = 0x413575;
const wrist = new T.Vector3(),
  tip = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0);
const circles = ['summoning', 'runecrafting', 'prayer'];
// Traces use a 5 × 5 lattice, row-major a..y. An element has one
// recognisable motif. Charged equipment adds its outline and rank stitches.
function trace(mark, pitch = 0.31) {
  return [...mark].map((key) => {
    const i = key.charCodeAt(0) - 97;
    return [((i % 5) - 2) * pitch, (Math.floor(i / 5) - 2) * pitch];
  });
}

// Trace each mark in drawing order. Shared line and pen buffers stay allocated across recipes.
function inscription() {
  const group = new T.Group();
  const count = 216;
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  geo.setAttribute('position', pos);
  const stroke = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ color: gold, side: T.DoubleSide, toneMapped: false }),
  );
  stroke.frustumCulled = false;
  group.add(stroke);
  const pointer = detail(group, (a) => {
    a('gem', pearl, 0, 0, 0, 0.141, 0.197, 0.141);
    a('gem', gold, 0, 0, 0, 0.231, 0.062, 0.053);
  });
  pointer.material.emissive.setHex(gold);
  const ring = detail(group, (a) => {
    for (let i = 0; i < 36; i++) {
      const angle = (tau * i) / 36;
      a(
        'box',
        i % 3 ? pearl : gold,
        0.962 * sin(angle),
        0,
        0.962 * cos(angle),
        0.152,
        0.022,
        0.032,
        0,
        angle,
      );
      if (i % 6 === 0)
        a('gem', pearl, 0.865 * sin(angle), 0, 0.865 * cos(angle), 0.132, 0.096, 0.167, 0, angle);
    }
  });
  let selected;
  function draw(nodes, color, p) {
    if (selected !== nodes) {
      selected = nodes;
      group.userData.nodes = nodes;
      stroke.material.color.setHex(color);
      ring.material.emissive.setHex(color);
      ring.material.emissiveIntensity = 0.412;
    }
    let j = 0;
    const points = group.userData.nodes;
    if (!p) pointer.position.set(points[0][0], 0.012, points[0][1]);
    const amount = (points.length - 1) * p;
    for (let i = 0; i < amount; i++) {
      const [x, z] = points[i],
        [x2, z2] = points[i + 1];
      const dx = x2 - x,
        dz = z2 - z,
        u = min(1, amount - i);
      const tx = x + dx * u,
        tz = z + dz * u,
        k = 0.034 / max(0.0001, Math.hypot(dx, dz));
      const a = k * dz,
        b = -k * dx;
      pos.setXYZ(j++, x - a, 0, z - b);
      pos.setXYZ(j++, x + a, 0, z + b);
      pos.setXYZ(j++, tx + a, 0, tz + b);
      pos.setXYZ(j++, tx + a, 0, tz + b);
      pos.setXYZ(j++, tx - a, 0, tz - b);
      pos.setXYZ(j++, x - a, 0, z - b);
      pointer.position.set(tx, 0.012, tz);
    }
    geo.setDrawRange(0, j);
    pos.needsUpdate = true;
    pointer.visible = p > 0 && p < 1;
    ring.rotation.y = -0.69 * p;
  }
  return { group, draw, pointer };
}
function light(mesh, color, level = 0.5) {
  mesh.material.emissive.setHex(color);
  mesh.material.emissiveIntensity = level;
  mesh.castShadow = false;
  return mesh;
}
function rod(parent) {
  const m = detail(parent, (a) => {
    a('drum', bronze, 0, 0, 0, 0.046, 1, 0.046);
    a('drum', gold, 0, 0.344, 0, 0.074, 0.164, 0.074);
    a('gem', jade, 0, 0.492, 0, 0.071, 0.141, 0.086);
    a('gem', gold, 0, -0.464, 0, 0.084, 0.164, 0.085);
  });
  return (from, to) => {
    m.position.lerpVectors(from, to, 0.5);
    m.scale.y = to.distanceTo(from);
    m.quaternion.setFromUnitVectors(axis, tip.subVectors(to, from).normalize());
  };
}
function shrine(scene, center) {
  const altar = new T.Group();
  altar.position.copy(center);
  scene.add(altar);
  const bowl = detail(altar, (a) => {
    for (let i = 0; i < 5; i++) {
      const w = [0.47, 0.287, 0.237, 0.397, 0.481][i];
      a('drum', i % 2 ? bronze : gold, 0, 0.05 + i * 0.102, 0, w, 0.119, w);
    }
    a('drum', 0x432d35, 0, 0.529, 0, 0.429, 0.056, 0.429);
    for (let i = 0; i < 10; i++) {
      const t = (i * tau) / 10;
      a('gem', gold, 0.225 * sin(t), 0.549, 0.225 * cos(t), 0.123, 0.192, 0.089, 0, t);
    }
  });
  bowl.position.set(-0.087, 0, 1.234);
  const flames = [];
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? 1 : -1;
    const x = s * (0.563 + (i % 3) * 0.197),
      z = 0.469 + 0.051 * sin(i);
    const h = 1.298 + (i % 3) * 0.082;
    detail(altar, (a) => {
      a('drum', gold, x, 1.158, z, 0.205, 0.068, 0.205);
      a('drum', pearl, x, (h + 1.166) / 2, z, 0.144, h - 1.166, 0.144);
    });
    const flame = light(
      detail(altar, (a) => {
        a('gem', 0xff9135, 0, 0.068, 0, 0.094, 0.182, 0.097);
        a('gem', pearl, 0, 0.039, 0.028, 0.055, 0.127, 0.058);
      }),
      0xff9032,
    );
    flame.position.set(x, h, z);
    flames.push(flame);
  }
  const glow = new T.Group();
  altar.add(glow);
  const column = new T.Mesh(
    new T.CylinderGeometry(0.644, 0.182, 4.71, 16, 1, true),
    new T.MeshBasicMaterial({
      color: 0xffea8e,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  glow.add(column);
  column.position.set(-0.087, 2.913, 1.234);
  const spirits = [];
  for (let i = 0; i < 3; i++) {
    const spirit = light(
      detail(glow, (a) => {
        a('stone', pearl, 0, 0, 0, 0.184, 0.201, 0.176);
        a('cone', 0xffd563, 0, -0.107, 0, 0.116, 0.201, 0.115, PI);
        for (const s of [-1, 1]) {
          a('gem', pearl, s * 0.136, 0, 0, 0.101, 0.217, 0.067, -0.891 * s);
          a('stone', bronze, s * 0.031, 0.012, 0.086, 0.025, 0.038, 0.023);
        }
        a('drum', gold, 0, 0.137, 0, 0.112, 0.018, 0.111);
      }),
      0xffd887,
      0.22,
    );
    spirits.push(spirit);
  }
  glow.visible = false;
  function update(t, phase, amount) {
    for (let i = 0; i < flames.length; i++) {
      flames[i].scale.y = 1 + 0.212 * sin(i + t * 11) + 0.841 * amount;
      flames[i].rotation.z = 0.19 * sin(i + t * 5.36);
    }
    glow.visible = amount > 0.01;
    if (!glow.visible) return;
    column.material.opacity = 0.194 * amount;
    spirits.forEach((m, i) => {
      const u = ease(phase, 0.462 + 0.073 * i, 0.964 + 0.027 * i);
      const a = i * 2.094 + u * 3.07;
      m.position.set(
        -0.087 + (0.244 + 0.651 * u) * sin(a),
        0.649 + u * (1.72 + i * 0.288),
        1.234 + (0.116 + 0.34 * u) * cos(a),
      );
      m.rotation.y = -0.58 + 0.52 * sin(a);
      m.scale.setScalar(1.49 * sin(PI * u));
    });
  }
  return { bowl, update };
}

function prayer(h, work, act, shrine, p) {
  const kneel = ease(p, 0, 0.299) - ease(p, 0.759, 1);
  const gift = ease(p, 0.18, 0.505) - ease(p, 0.587, 0.778);
  const fold = ease(p, 0.52, 0.765) - ease(p, 0.876, 0.995);
  h.leftLeg.rotation.x = -1.57 * kneel;
  h.leftKnee.rotation.x = 1.738 * kneel;
  h.rightLeg.rotation.x = 0.127 * kneel;
  h.rightKnee.rotation.x = 1.443 * kneel;
  h.step.position.y = -0.326 * kneel;
  h.torsoGroup.rotation.set(0.082 * kneel + 0.293 * gift + 0.18 * fold, 0, 0);
  h.headGroup.rotation.set(0.23 * kneel + 0.341 * fold, 0, 0);
  for (const s of [-1, 1])
    reach(
      h,
      s < 0 ? 'left' : 'right',
      s * (0.353 - 0.244 * gift - 0.291 * fold),
      1.08 - 0.313 * gift + 0.143 * fold,
      0.401 + 0.419 * gift,
    );
  const product = work.product;
  if (!product) return;
  const u = ease(p, 0.199, act.impact ?? 0.5);
  h.root.worldToLocal(shrine.bowl.getWorldPosition(tip));
  tip.y += 0.68;
  h.root.worldToLocal(h.leftWrist.getWorldPosition(wrist));
  product.position.lerpVectors(wrist, tip, u);
  product.position.y += 0.09 * sin(u * PI);
  product.rotation.set(0.236, u * PI, 0.022);
  const k = ease(p, 0.041, 0.208) * (1 - ease(p, 0.47, 0.583));
  product.scale.setScalar(0.318 * k * product.userData.unit);
  product.visible = k > 0.015;
  h.workpiece = product.visible ? product : shrine.bowl;
}

const tones = {
  air: 0xbef6ff,
  water: 0x4ad7ff,
  earth: 0x96ff9c,
  fire: 0xff9346,
  lightning: 0xfffb83,
  poison: 0xa4ff62,
  infernal: 0xf54968,
  blood: 0xfc4776,
};
const elementalMarks = {
  air: 'krnihgfkoj',
  mind: 'mwkbcjtsqlghn',
  water: 'ckqwsoc',
  earth: 'cuymkfjo',
  fire: 'wkgmlcdjotw',
  light: 'cwknfhsc',
  body: 'cwkchjo',
  chaos: 'aubdivyko',
  nature: 'uejrmkgbce',
  havoc: 'vbnyahk',
  death: 'aysfek',
  blood: 'cistwqgcms',
  spirit: 'umydkginm',
  ancient: 'auyefjm',
  poison: 'mkhclotmb',
  decay: 'cbgqysmh',
  infernal: 'uagwceysl',
  despair: 'akhqcsnje',
  soul: 'whgqtojcbk',
  lightning: 'dkmvoh',
  archaic: 'wmokfbin',
  calamity: 'aeuwgcys',
  mist: 'fkghjtsrqp',
  dust: 'chgevnspm',
  mud: 'gcolqnyp',
  smoke: 'wplhinbc',
  steam: 'uplhgrjty',
  lava: 'ukchdymkv',
  crystal: 'cmwqkcosw',
  meteorite: 'ekpwsnlvdi',
  unholy: 'agieowkacw',
};
const outlines = {
  staff: 'wmcigc',
  battlestaff: 'wcokc',
  mystic: 'wmfcjm',
  wand: 'uicem',
  hat: 'ukcoy',
  boots: 'bhquwdnys',
  bottoms: 'aewuomy',
  robes: 'fbdjtryup',
};
const outfitKinds = new Set(['hat', 'boots', 'bottoms', 'robes']);
const tiers = ['acolyte', 'adept', 'expert', 'master', 'legendary', 'mythical'];
function runePlan(id) {
  const words = id.split('_');
  const element = words.find((key) => elementalMarks[key]);
  const kind = words.find((key) => outlines[key]) ?? 'rune';
  const rank = tiers.findIndex((key) => words.includes(key)) + 1;
  const nodes = trace(elementalMarks[element], kind === 'rune' ? 0.313 : 0.174);
  if (kind !== 'rune') nodes.push(...trace(outlines[kind]));
  for (let j = 0; j < rank; j++) {
    const a = (PI * j) / 3;
    nodes.push([0.811 * sin(a), 0.811 * cos(a)]);
  }
  const tone =
    tones[element] ?? [jade, 0xffd279, 0xff75a4, 0xb095ff][Object.keys(elementalMarks).indexOf(element) % 4];
  return { kind, nodes, rank, tone };
}
const plans = new Map(RUNECRAFTING_RECIPES.map((r) => [r.id, runePlan(r.id)]));
const familiarIds = SUMMONING_FAMILIARS.map((r) => r.id);
const lens = {
  prayer: [-4.552, 1.273, -0.46],
  summoning: [2.869, 2.641, 4.789],
  runecrafting: [-3.22, 2.44, -2.136],
};

export class Rituals {
  constructor(world) {
    this.world = world;
    this.market = new MarketTargets(world.scene);
    this.spirits = new Map();
    this.shrine = shrine(world.scene, world.stations.get('prayer'));
    this.summonCenter = world.stations.get('summoning');
    // A smaller lapidary block on the near rim supports the carving hand.
    const block = detail(world.scene, (a) => {
      for (const [color, y, w, h] of [
        [gold, 0.49, 0.67, 0.076],
        [cobalt, 0.68, 0.439, 0.354],
        [gold, 0.846, 0.591, 0.083],
        [cobalt, 0.913, 0.72, 0.078],
      ]) {
        a('drum', color, 0, y, 0, w, h, w);
      }
      for (let i = 0; i < 8; i++)
        a('gem', jade, sin((i * PI) / 4) * 0.214, 0.69, cos((i * PI) / 4) * 0.214, 0.08, 0.23, 0.08);
    });
    block.position.copy(world.stations.get('runecrafting')).add(new T.Vector3(0.49, 0, 1.141));
    this.relics = Object.fromEntries(
      circles.map((mode) => [mode, world.scene.getObjectByName(mode + ' relic')]),
    );
    this.summon = new T.Group();
    world.scene.add(this.summon);
    this.summon.visible = false;
    this.summon.position.copy(this.summonCenter);
    this.seal = inscription();
    this.summon.add(this.seal.group);
    this.seal.group.position.y = 0.327;
    this.seal.group.scale.setScalar(1.374);
    this.rune = new T.Group();
    this.rune.visible = false;
    this.mark = inscription();
    this.rune.add(this.mark.group);
    this.pen = new T.Group();
    this.rune.add(this.pen);
    this.point = rod(this.pen);
    this.orbit = light(
      detail(this.rune, (a) => {
        for (let i = 0; i < 12; i++) {
          const angle = (tau * i) / 12;
          a(
            'gem',
            i % 2 ? pearl : gold,
            0.456 * sin(angle),
            0,
            0.447 * cos(angle),
            0.084,
            i % 2 ? 0.164 : 0.244,
            0.091,
            0,
            angle,
          );
        }
      }),
      jade,
    );
  }
  stand(act) {
    return laneFor(act.npcId).stand;
  }
  focus(act) {
    return laneFor(act.npcId).focus;
  }
  shot(mode, target) {
    if (mode === 'thieving') {
      const dir = this.market.actor?.route.d ?? 1;
      return target.clone().add(new T.Vector3(0.559 * dir, 1.631, -4.475 * dir));
    }
    return lens[mode] ? target.clone().add(new T.Vector3(...lens[mode])) : null;
  }
  theft(ok) {
    this.market.theft(ok);
  }

  update(act, h, work, t, dt) {
    const mode = act?.type;
    const ready = !h.isMoving && mode === h.mode;
    const p = h.skillPhase;
    const summon = mode === 'summoning' && ready,
      rune = mode === 'runecrafting' && ready;
    const praying = mode === 'prayer' && ready;
    this.summon.visible = summon;
    this.rune.visible = rune;
    if (this.relics.prayer) this.relics.prayer.visible = !praying;
    if (this.relics.summoning) this.relics.summoning.visible = !summon;
    if (this.relics.runecrafting) this.relics.runecrafting.visible = !rune;
    this.shrine.update(t, p, praying ? ease(p, 0.397, 0.647) - ease(p, 0.839, 0.995) : 0);
    if (this.act !== act) {
      this.act = act;
      if (mode === 'thieving') this.market.begin(act.npcId);
      else this.market.stop();
    }
    if (mode === 'thieving') this.market.update(h, work, t, dt);
    else if (praying) prayer(h, work, act, this.shrine, p);
    else if (summon) this.invoke(act.recipeId, h, work, t, p);
    else if (rune) this.enchant(act.recipeId, h, work, t, p);
  }
  invoke(id, h, work, t, p) {
    const i = familiarIds.indexOf(id);
    if (i < 0) return;
    if (!this.spirits.has(id)) this.spirits.set(id, familiar(id));
    if (this.familiar !== this.spirits.get(id)) {
      this.familiar?.root.removeFromParent();
      this.familiar = this.spirits.get(id);
      this.summon.add(this.familiar.root);
    }
    const draw = ease(p, 0.069, 0.391),
      rise = ease(p, 0.294, 0.501),
      gather = ease(p, 0.686, 0.886);
    this.familiar.nodes ??= trace(this.familiar.mark);
    this.seal.draw(this.familiar.nodes, this.familiar.color, draw);
    this.seal.group.rotation.y = 0.177 * sin(t);
    this.seal.group.scale.setScalar(1.352 * (1 - ease(p, 0.664, 0.847)));
    const tracePoint = this.seal.pointer.position;
    reach(
      h,
      'right',
      0.312 + tracePoint.x * 0.43,
      1.316 - tracePoint.z * 0.34 + 0.232 * rise - 0.39 * gather,
      0.626,
    );
    reach(h, 'left', -0.289 - 0.348 * rise * (1 - gather), 1.26 + 0.286 * rise - 0.387 * gather, 0.623);
    const spirit = this.familiar.root;
    this.familiar.animate(t, p, rise, gather);
    const tablet = work.product;
    if (!tablet) return;
    h.root.worldToLocal(h.leftWrist.getWorldPosition(wrist));
    wrist.y += 0.177;
    if (work.material?.visible) {
      const material = work.material;
      h.root.worldToLocal(this.seal.pointer.getWorldPosition(tip));
      material.position.lerpVectors(wrist, tip, draw);
      material.position.y += sin(draw * PI) * 0.41;
      material.scale.setScalar(0.411 * (1 - rise) * material.userData.unit);
      work.offer(p, 0.1, 0.42);
    }
    if (work.finish) return;
    h.root.worldToLocal(spirit.getWorldPosition(tip));
    tablet.position.lerpVectors(tip, wrist, gather);
    tablet.rotation.set(0.13, 4 * t, 0.034);
    tablet.visible = gather > 0.018;
    tablet.scale.setScalar(tablet.userData.unit * 0.72 * ease(gather, 0.034, 0.381));
    h.workpiece = tablet.visible ? tablet : spirit.visible ? spirit : this.seal.pointer;
  }
  enchant(id, h, work, t, p) {
    const plan = plans.get(id);
    const product = work.product;
    if (!plan || !product) return;
    if (this.rune.parent !== h.root) h.root.add(this.rune);
    const { kind, nodes, rank, tone } = plan;
    const carving = kind === 'rune',
      staff = !carving && !outfitKinds.has(kind);
    const draw = ease(p, 0.141, 0.654),
      finish = ease(p, 0.687, 0.931);
    const forming = ease(p, 0.194, 0.47) * (1 - finish);
    const stamp = this.mark.group;
    stamp.position.set(0, carving ? 1.09 : 1.397, 0.735);
    stamp.rotation.set(carving ? 0.228 : PI * 0.5, 0, carving ? 0 : 0.23 * sin(PI * draw));
    stamp.scale.setScalar((carving ? 0.319 : 0.711) * ease(p, 0.06, 0.176) * (1 - finish));
    this.mark.draw(nodes, tone, draw);
    this.pen.visible = carving && forming > 0.014;
    this.orbit.visible = !carving && forming > 0.014;
    this.orbit.material.emissive.setHex(tone);
    // The animated pen drives the actual hand. Apparel is sewn along its
    // edges, while a staff draws the charge up the shaft into the setting.
    h.root.worldToLocal(this.mark.pointer.getWorldPosition(tip));
    const dx = tip.x,
      dy = tip.y - stamp.position.y;
    const swing = sin(draw * tau),
      stitch = sin(draw * PI * (rank + 2));
    const lift = 0.192 * finish;
    let x = 0,
      y = carving ? 1.106 : 1.413,
      roll = 0,
      radius = 1;
    let span = 0.43,
      height = 1.23;
    switch (kind) {
      case 'wand':
        roll = -0.53 + 0.54 * swing;
        height = 1.47 + 0.29 * draw;
        radius = 0.42;
        break;
      case 'staff':
        roll = -0.22;
        height = 1.04 + 0.9 * draw;
        radius = 0.65;
        break;
      case 'battlestaff':
        roll = -0.41 + 0.2 * swing;
        height = 1.42 - 0.46 * cos(PI * draw * 3);
        radius = 0.89;
        break;
      case 'mystic':
        x = 0.211 * swing;
        roll = -0.36 - 0.34 * swing;
        height = 1.54 + 0.36 * sin(PI * draw);
        radius = 1.12 - 0.68 * draw;
        break;
      case 'hat':
        span = 0.33 + 0.131 * cos(tau * draw);
        height = 1.26 + 0.49 * draw;
        radius = 1.11 - 0.6 * draw;
        y += 0.19 * sin(PI * draw);
        break;
      case 'boots':
        x = 0.19 * swing;
        roll = 0.48 * swing;
        span = 0.285;
        height = 1.08 + 0.16 * stitch;
        radius = 0.73;
        break;
      case 'bottoms':
        height = 1.65 - 0.64 * draw;
        span = 0.25 + 0.21 * draw;
        radius = 0.82;
        break;
      case 'robes':
        span = 0.25 + 0.31 * sin(PI * draw);
        height = 1.18 + 0.32 * sin(PI * draw);
        roll = 0.24 * stitch;
        radius = 1.1;
        break;
    }
    if (!carving) {
      x += dx * 0.146;
      y += dy * 0.125;
      roll += dx * 0.28;
    }
    this.orbit.position.set(x + dx * 0.27 - (height - y) * sin(roll), height + dy * 0.31, 0.677);
    this.orbit.rotation.set(staff ? 0.226 : 0.19 * stitch, t * 5 + tau * draw, roll);
    this.orbit.scale.setScalar(radius * forming);
    if (carving) {
      reach(h, 'left', -0.211, 1.057 + lift, 0.668);
      reach(h, 'right', tip.x + 0.186, tip.y + 0.302, tip.z - 0.142);
      h.root.worldToLocal(h.rightWrist.getWorldPosition(wrist));
      this.point(wrist, tip);
    } else if (staff) {
      reach(h, 'left', x + 0.34 * sin(roll), 1.058 + lift, 0.639);
      reach(h, 'right', 0.34 + x + dx * 0.43, height + 0.4 * dy, 0.599);
    } else {
      for (const s of [-1, 1])
        reach(
          h,
          s < 0 ? 'left' : 'right',
          x + s * (span + 0.23 * dx),
          height + 0.31 * dy + 0.102 * s * stitch,
          0.595 + 0.084 * s * swing,
        );
    }
    if (work.finish) return;
    h.root.worldToLocal(h.leftWrist.getWorldPosition(wrist));
    wrist.y += 0.197;
    product.position.set(x, y, 0.732);
    product.position.lerp(wrist, finish * 0.83);
    product.rotation.set(
      carving ? 1.384 * (1 - finish) : 0.108,
      carving ? 0.194 : 0.344 * sin(t * 3.11),
      roll,
    );
    if (work.material) {
      work.material.position.set(0, carving ? 0.944 : 1.24, 0.63);
      work.material.rotation.set(0.166, draw * tau, 0.077);
      work.offer(p, 0.15, 0.53);
    }
    product.scale.setScalar(
      product.userData.unit *
        (carving ? 0.575 : staff && kind !== 'wand' ? 1.614 : 1.042) *
        ease(p, 0.341, 0.622),
    );
    product.visible = p > 0.347;
    h.workpiece = product.visible ? product : this.mark.pointer;
  }
}
