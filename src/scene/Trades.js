import * as T from 'three';
import { reach } from './SkillMotion.js';
import { kitchen, atelier, smelter, firewood, apothecary, tools } from './TradeBenches.js';

const { cos, sin, PI, max } = Math;
const { smoothstep: ease, lerp } = T.MathUtils;
const up = new T.Vector3(0, 1, 0);
const pulse = (phase, peak, width) => 1 - ease(Math.abs(phase - peak), 0, width);
const apple = 0xbdf071,
  honey = 0xffb44b,
  steam = 0xffebd6;
const taps = (p, a, b) => max(pulse(p, a, 0.064), pulse(p, b, 0.064));
const camera = {
  cooking: new T.Vector3(-3.48, 2.72, -1.92),
  firemaking: new T.Vector3(-3.69, 2.86, -0.66),
  crafting: new T.Vector3(1.79, 3.01, 3.32),
  smithing: new T.Vector3(-3.35, 2.93, -2.24),
  herblore: new T.Vector3(-3.54, 1.94, -0.96),
};

export const tradeNames = new Set(Object.keys(camera));

function variant(mode, id) {
  if (mode === 'cooking') {
    if (/sandwich/.test(id)) return 'sandwich';
    if (/soup|stew|chilli/.test(id)) return 'soup';
    if (/cake|pizza|bread|pie/.test(id)) return 'oven';
    return 'grill';
  }
  if (mode === 'crafting') {
    if (/bag|pouch|sack/.test(id)) return 'sewing';
    if (/urn/.test(id)) return 'wheel';
    if (/ring|necklace|amulet|crystal|dust/.test(id)) return 'jewel';
    return 'leather';
  }
  return mode;
}

function display(piece, x, y, z, size, pitch = 0, yaw = 0, roll = 0) {
  if (!piece) return;
  piece.visible = size > 0.004;
  piece.position.set(x, y, z);
  piece.rotation.set(pitch, yaw, roll);
  piece.scale.setScalar(size * (piece.userData.unit || 1));
}

export class Trades {
  constructor() {
    this.camera = { ...camera, cooking: camera.cooking.clone() };
    this.variants = {};
    this.group = new T.Group();
    this.kit = tools(this.group);
    this.digits = new T.InstancedMesh(
      new T.DodecahedronGeometry(0.55),
      new T.MeshStandardMaterial({ color: 0xf1ad78, flatShading: true }),
      20,
    );
    this.digits.frustumCulled = false;
    this.group.add(this.digits);
    this.leftPalm = new T.Vector3();
    this.phalanx = new T.Vector3();
    this.knuckle = new T.Vector3();
    this.pad = new T.Vector3();
    this.axis = new T.Vector3();
    Object.assign(this.kit.glass.material, { transparent: true, opacity: 0.24, depthWrite: false });
    this.wrist = new T.Vector3();
    this.tip = new T.Vector3();
    this.centre = new T.Vector3();
    this.pivot = new T.Object3D();
    this.tint = new T.Color();
    // One pool for short-lived effects. Every particle is derived from action time,
    // so cancelling a job, travelling and loading mid-recipe leave no stale effects.
    this.fx = new T.InstancedMesh(
      new T.OctahedronGeometry(0.5),
      new T.MeshBasicMaterial({ toneMapped: false }),
      64,
    );
    this.fx.frustumCulled = false;
    this.group.add(this.fx);
    this.stream = new T.Mesh(
      new T.CylinderGeometry(1, 1, 1, 6),
      new T.MeshBasicMaterial({ toneMapped: false }),
    );
    this.group.add(this.stream);
  }
  kitchen(parent, flame) {
    this.camp = flame;
    this.variants.cooking = kitchen(parent);
    this.select('cooking', 'soup');
  }
  smithy(parent) {
    this.crucible = smelter(parent);
  }
  firewood(parent, flame) {
    this.flame = flame;
    firewood(parent);
  }
  atelier(parent) {
    this.variants.crafting = atelier(parent);
    this.select('crafting', 'leather');
  }
  kettle(parent) {
    this.brew = apothecary(parent);
  }
  select(mode, kind) {
    for (const [id, mesh] of Object.entries(this.variants[mode])) mesh.visible = id === kind;
  }
  sync(act) {
    if (this.activity !== act) this.start = 0;
    this.activity = act;
    this.mode = act?.type;
    this.kind = variant(this.mode, act?.recipeId);
    if (this.variants[this.mode]) this.select(this.mode, this.kind);
    if (this.mode === 'cooking') {
      this.camp.visible = this.kind !== 'sandwich';
      this.camp.userData.baseScale = this.kind === 'soup' ? 0.85 : this.kind === 'grill' ? 0.62 : 0.36;
      this.camera.cooking.set(...(this.kind === 'oven' ? [-3.59, 2.55, 0.22] : [-3.48, 2.72, -1.92]));
    }
    this.crucible.rotation.z = 0;
  }

  pose(h, phase) {
    this.hero = h;
    const bow = 1 - ease(phase, 0.69, 0.94);
    const low = this.mode === 'firemaking';
    const flex = (low ? 0.72 : 0.22) * (0.34 + 0.66 * bow);
    h.leftLeg.rotation.x = h.rightLeg.rotation.x = -flex;
    h.leftKnee.rotation.x = h.rightKnee.rotation.x = 2 * flex;
    h.step.position.set(0, 0.72 * (cos(flex) - 1), 0);
    h.torsoGroup.rotation.set((low ? 0.62 : 0.31) * bow + 0.065, 0.085 * sin(phase * 2 * PI), 0);
    h.headGroup.rotation.set(0.16 + 0.079 * bow, -0.07 * sin(phase * 4 * PI), 0);
  }

  // The arm solver clamps unreachable targets. Attach the tool at the actual wrist.
  grip(side, key, x, y, z, pitch = 0, yaw = 0, roll = 0) {
    const h = this.hero;
    reach(h, side, x, y, z, pitch, yaw, roll);
    const w = h[side + 'Wrist'].getWorldPosition(this.wrist);
    h.root.worldToLocal(w);
    if (key) display(this.kit[key], w.x, w.y, w.z, 1, pitch, yaw, roll);
    return w;
  }
  right(...args) {
    return this.grip('right', ...args);
  }
  left(...args) {
    return this.grip('left', ...args);
  }
  tipOf(tool, length) {
    const mesh = this.kit[tool];
    mesh.updateMatrix();
    return this.tip.set(0, 0, length).applyMatrix4(mesh.matrix);
  }
  line(tint, width, x, y, z, X, Y, Z) {
    const s = this.stream,
      axis = this.centre.set(X - x, Y - y, Z - z);
    s.visible = width > 0.001 && axis.lengthSq() > 0.0001;
    if (!s.visible) return;
    s.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2);
    s.scale.set(width, axis.length(), width);
    s.quaternion.setFromUnitVectors(up, axis.normalize());
    s.material.color.setHex(tint);
  }
  fleck(x, y, z, colour, s, height = s) {
    const fx = this.fx;
    if (fx.count >= fx.instanceMatrix.count) return;
    const p = this.pivot;
    p.position.set(x, y, z);
    p.scale.set(s, height, s);
    p.updateMatrix();
    fx.setMatrixAt(fx.count, p.matrix);
    fx.setColorAt(fx.count++, this.tint.setHex(colour));
  }
  burst(q, x, y, z, tint, n = 12) {
    if (q < 0 || q >= 1) return;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = q * (0.23 + 0.43 * sin(i) ** 2);
      const size = (0.053 + 0.055 * cos(i) ** 2) * (1 - q);
      this.fleck(
        x + r * cos(a),
        y + q * (0.74 + 0.55 * cos(i) ** 2) - 0.91 * q * q,
        z + r * sin(a),
        i % 4 ? tint : 0xffffcf,
        size,
        size * 1.72,
      );
    }
  }
  mist(t, x, y, z, tint, strength) {
    if (strength < 0.01) return;
    for (let i = 0; i < 12; i++) {
      const u = (t * 0.91 + i / 12) % 1,
        a = i * 2.4,
        r = 0.23 + 0.1 * u;
      this.fleck(
        x + r * cos(a + u),
        y + 0.65 * u,
        z + r * sin(a + u),
        tint,
        (0.03 + 0.095 * sin(u * PI)) * strength,
      );
    }
  }
  // Blend from work surface to the supporting palm as the player lifts the finished item.
  present(hw, q, x, y, z, size, flat = 0, spin = 0) {
    const hand = this.left(
      null,
      lerp(this.supportX ?? -0.26, -0.172, q),
      lerp(y + 0.02, 1.277, q),
      lerp(this.mode === 'crafting' ? 0.748 : 0.625, 0.64, q),
      -0.06,
    );
    this.leftPalm.copy(hand);
    display(
      hw.product,
      lerp(x, hand.x, q),
      lerp(y, hand.y + 0.134, q),
      lerp(z, hand.z + 0.071, q),
      size,
      flat * (1 - q),
      spin * (1 - q) + 0.21 * q,
      0.14 * q,
    );
    if (hw.product.visible) this.hero.workpiece = hw.product;
  }
  update(h, act, hw, t) {
    const active =
      act &&
      !h.isMoving &&
      this.mode === h.mode &&
      tradeNames.has(this.mode) &&
      hw.root.visible &&
      hw.product;
    this.group.visible = h.workshopActive = !!active;
    if (!active) return;
    if (this.group.parent !== h.root) h.root.add(this.group);
    h.handItemGroup.visible = false;
    for (const tool of Object.values(this.kit)) tool.visible = false;
    this.stream.visible = false;
    this.digits.visible = false;
    this.supportX = null;
    this.fx.count = 0;
    // A finished item is held up briefly at the beginning of a repeat.
    // Fit the next full sequence into the time left, keeping its early prep steps.
    if (hw.showResult != null) this.start = Math.min(0.3, h.skillPhase);
    const p = hw.showResult == null ? max(0, h.skillPhase - this.start) / (1 - this.start) : 1;
    this.scale = hw.showResult ?? 1;
    this.pose(h, p);
    if (hw.material) hw.material.visible = false;
    this[this.mode](hw, p, t, act);
    this.fx.instanceMatrix.needsUpdate = true;
    if (this.fx.instanceColor) this.fx.instanceColor.needsUpdate = true;
  }

  cooking(hw, p, t, act) {
    const soup = this.kind === 'soup',
      oven = this.kind === 'oven',
      sandwich = this.kind === 'sandwich',
      grill = this.kind === 'grill';
    const chop = taps(p, 0.122, 0.253),
      slide = ease(p, 0.28, 0.44),
      cook = ease(p, 0.43, 0.69);
    const flip = grill ? pulse(p, 0.571, 0.14) : 0;
    const lift = ease(p, 0.709, 0.961);
    const pastry = oven && /bread|pizza|pie/.test(act.recipeId);
    const x = lerp(pastry ? 0.033 : 0.676, 0, slide),
      z = lerp(0.772, soup ? 1.106 : oven ? 1.013 : 1.093, slide);
    const y =
      lerp(1.056, soup ? 1.381 : oven ? 0.981 : sandwich ? 1.105 : 1.027, slide) +
      0.225 * sin(slide * PI) +
      0.37 * flip;
    const angle = PI * 2 * ease(p, 0.39, 0.717);
    const turn = grill ? PI * ease(p, 0.441, 0.697) : 0;
    hw.feed(p, 0.148, sandwich ? 0.684 : 0.447, pastry ? 0.612 : 0.42, 1.082, 0.963, x, y + 0.037, z, 0.235);
    if (pastry && p < 0.337) {
      const roll = sin(12 * PI * p);
      display(this.kit.roller, x, 1.073, 0.776 + 0.099 * roll, 1, roll);
      this.right(null, x + 0.392, 1.073, this.kit.roller.position.z);
    } else if (p < 0.337 && !grill) {
      this.right('chopper', 0.596, 1.423 - 0.244 * chop, 0.434, 0.026 + 0.101 * chop, 0.102);
      for (const at of [0.122, 0.253]) this.burst((p - at) / 0.1, 0.681, 1.05, 0.773, apple, 4);
    } else if (sandwich) {
      this.right(null, 0.159, 1.302 - 0.122 * pulse(p, 0.656, 0.109), 0.789);
    } else if (soup) {
      this.right(
        'spoon',
        0.186 + 0.136 * Math.cos(angle),
        1.588,
        0.672 + 0.122 * Math.sin(angle),
        0.52,
        -0.31,
      );
    } else {
      this.right(
        oven ? 'peel' : 'spatula',
        0.279 + 0.16 * lift,
        (oven ? 0.963 : 1.004) + 0.241 * flip + 0.11 * lift,
        0.514 - 0.238 * lift,
        0.08 - 0.255 * flip,
        -0.469 + 0.31 * lift,
      );
    }
    display(hw.material, x, y, z, 0.518 * (1 - ease(cook, 0.39, 1)), 1.28, 0.48, turn);
    if (pastry && hw.material) {
      const knead = ease(p, 0, 0.133);
      hw.material.scale.multiplyScalar(1 - knead);
      hw.material.visible = knead < 1;
      display(this.kit.dough, x, y - 0.103, z, knead * (1 - cook));
    }
    const cooked = 0.642 * ease(cook, 0, 0.65) * this.scale;
    this.present(hw, lift, x, y + 0.04, z, cooked, 0, 0.63);
    if (this.kit.roller.visible) this.left(null, x - 0.392, 1.073, this.kit.roller.position.z);
    if (flip > 0) hw.product.rotation.z = turn;
    if (!hw.product.visible)
      this.hero.workpiece = hw.material?.visible
        ? hw.material
        : this.kit.dough.visible
          ? this.kit.dough
          : null;
    if (hw.charred) {
      const food = hw.product.position;
      this.mist(t, food.x, food.y + 0.103, food.z, 0x544347, this.scale);
    } else if (!sandwich) this.mist(t, 0, soup ? 1.43 : 1.12, z, steam, ease(p, 0.357, 0.531) * (1 - lift));
  }

  // Fold each fingertip from the wrist towards either a tool handle or a
  // contact point on the material. The thumb opposes the four fingers.
  curl(wrist, target, spread, curl, right) {
    const segment = (a, b, w) => {
      const m = this.pivot;
      m.position.lerpVectors(a, b, 0.5);
      const axis = this.axis.subVectors(b, a);
      m.scale.set(w, axis.length() + 0.028, w);
      m.quaternion.setFromUnitVectors(up, axis.normalize());
      m.updateMatrix();
      this.digits.setMatrixAt(this.digits.count++, m.matrix);
    };
    for (let i = 0; i < 5; i++) {
      const thumb = i === 4,
        side = right ? -1 : 1;
      const offset = thumb ? 0 : (i - 1.5) * 0.053;
      const root = this.phalanx
        .set(side * (thumb ? 0.089 : -0.046), thumb ? 0.054 : -0.046, 0.077 + offset)
        .add(wrist);
      const pad = this.pad.copy(target).addScaledVector(this.axis.set(side, 0, 0), thumb ? -0.048 : 0.014);
      pad.y += thumb ? 0.046 : -0.012;
      pad.z += offset * spread;
      pad.sub(wrist).clampLength(0.091, 0.248).add(wrist);
      const joint = this.knuckle.lerpVectors(root, pad, 0.45);
      joint.y += (thumb ? 1 : -1) * (0.044 + curl * 0.029);
      joint.x += side * (thumb ? 0.018 : -0.051);
      segment(root, joint, thumb ? 0.079 : 0.059);
      segment(joint, pad, thumb ? 0.077 : 0.057);
    }
  }

  crafting(hw, p, t) {
    const jewel = this.kind === 'jewel',
      sew = this.kind === 'sewing',
      clay = this.kind === 'wheel';
    const progress = ease(p, 0.24, 0.721),
      lift = ease(p, 0.755, 0.967);
    const tap = max(taps(p, 0.28, 0.48), pulse(p, 0.68, 0.066));
    const x = clay ? 0 : 0.062 * sin(p * 4 * PI),
      y = clay ? 1.337 : jewel ? 1.192 : 1.126,
      z = 0.884;
    const extent = hw.product.userData.extent;
    const span = lerp(0.185, Math.max(0.084, (jewel ? 0.24 : 0.29) * extent.x), progress);
    this.supportX = x - span - 0.087;
    display(hw.material, x, y, z, 0.565 * (1 - ease(progress, 0.42, 1)), 0, clay ? 5 * t : 0.27);
    if (hw.material) hw.material.scale.y *= 0.364;
    this.present(
      hw,
      lift,
      x,
      y,
      z,
      (jewel ? 0.52 : 0.622) * ease(progress, 0, 0.729) * this.scale,
      clay ? 0 : 0.86,
      clay ? 5 * t : 0.334,
    );
    if (!clay) hw.product.scale.y *= 0.42 + lift * 0.58;
    if (!hw.product.visible) this.hero.workpiece = hw.material?.visible ? hw.material : null;
    if (!jewel) hw.feed(p, 0.128, 0.47, -0.44, 1.129, 1.091, x, y, z);
    if (clay) {
      const smooth = 0.078 * sin(5 * PI * p);
      this.right(null, span + 0.063 + smooth, 1.228 + 0.19 * sin(PI * p), 0.758);
      this.mist(t, 0, 1.176, 0.966, 0xffb38d, 0.273 * (1 - lift));
    } else if (jewel) {
      const stone = hw.extras.at(-1) || hw.material;
      const tint = stone.userData.tone;
      this.right('tongs', 0.366, 1.538 - 0.221 * tap, 0.536, 0.41, -0.688);
      const tip = this.tipOf('tongs', 0.468);
      hw.feed(p, 0.349, 0.511, tip.x, tip.y, tip.z, x, y, z, 0.219);
      this.burst((p - 0.48) / 0.189, x, y, z, tint);
      this.burst((p - 0.68) / 0.24, x, y, z, honey);
    } else if (!sew && p < 0.354) {
      const cut = ease(p, 0.027, 0.244);
      const peel = ease(p, 0.161, 0.334);
      if (p <= 0.25) this.right('skiver', 0.331 - cut * 0.443, 1.269, 0.542, 0.483, -0.095);
      this.kit.offcut.material.color.copy(hw.material.userData.tone);
      display(this.kit.offcut, x - 0.136 * peel, y + 0.035 * sin(PI * peel), 0.823 - peel * 0.141, cut);
      this.burst((p - 0.238) / 0.144, x, y, z, 0xe2924b, 5);
      if (p > 0.25) this.right('awl', 0.21, 1.563 - tap * 0.18, 0.652, 0.756, -0.173);
    } else {
      const u = ease(p, sew ? 0.187 : 0.354, 0.752);
      const stitch = lerp(0.191, -0.12, u);
      this.right('needle', stitch + 0.128, 1.573 - 0.315 * tap, 0.658, 1.004, -0.253);
      const thread = sew ? 0xffdb91 : 0xffeda4;
      const eye = this.tipOf('needle', -0.115);
      this.line(thread, 0.013 * (1 - lift), eye.x, eye.y, eye.z, stitch, 1.158, 0.797);
      if (lift < 0.35)
        for (let i = 0; i < 8 * u; i++) this.fleck(0.191 - 0.044 * i, 1.155, 0.79, thread, 0.029, 0.056);
    }
    this.digits.visible = true;
    this.digits.count = 0;
    const hold = this.centre.set(
      lerp(x - span, hw.product.position.x - span * 0.42, lift),
      lerp(y, hw.product.position.y - 0.044, lift),
      lerp(z - 0.048, hw.product.position.z + 0.068, lift),
    );
    this.curl(this.leftPalm, hold, jewel ? 0.64 : 1.083, tap + 0.45 * lift, false);
    const key = clay
      ? null
      : jewel
        ? 'tongs'
        : this.kit.skiver.visible
          ? 'skiver'
          : this.kit.awl.visible
            ? 'awl'
            : 'needle';
    const grip = key
      ? this.tipOf(key, key === 'needle' ? 0.119 : 0.145)
      : this.centre.set(x + span, this.wrist.y, z);
    this.curl(this.wrist, grip, key === 'needle' ? 0.52 : 1, tap, true);
    this.digits.instanceMatrix.needsUpdate = true;
  }

  smithing(hw, p, t, act) {
    const cast = act.recipeId?.endsWith('_bar');
    const heat = ease(p, 0.02, 0.209),
      pour = ease(p, 0.089, 0.198) * (1 - ease(p, 0.277, 0.355));
    const strike = max(taps(p, 0.38, 0.669), pulse(p, 0.518, 0.055)),
      quench = pulse(p, 0.81, 0.123);
    const shape = cast ? ease(p, 0.227, 0.474) : ease(p, 0.341, 0.669),
      cool = ease(p, 0.747, 0.878),
      lift = ease(p, 0.829, 0.979);
    const release = ease(p, 0.498, 0.661);
    const metal = 0.044 + quench * 0.738 - (cast ? 0.28 * (1 - release) : 0),
      height = 1.021 - 0.316 * quench + (cast ? 0.153 * sin(PI * release) : 0);
    if (cast) {
      // Cast ore in a mould and lift out the solid bar.
      display(
        hw.material,
        lerp(-0.281, -0.63, heat),
        1.362 + 0.225 * sin(PI * heat),
        lerp(0.528, 1.018, heat),
        0.458 * (1 - heat),
      );
      hw.feed(p, 0.021, 0.202, 0.15, 1.212, 0.596, -0.63, 1.359, 1.018);
      this.crucible.rotation.z = -1.201 * pour;
      const spout = this.crucible.localToWorld(this.wrist.set(0.179, 0.169, 0));
      this.hero.root.worldToLocal(spout);
      this.line(0xffac3e, 0.046 * pour, spout.x, spout.y, spout.z, -0.224, 0.959, 0.978);
      for (let i = 0; i < 6; i++) {
        if (p > 0.186 + i * 0.012 && p < 0.433)
          this.fleck(-0.382 + i * 0.056, 0.971, 0.981, 0xffaf31, 0.126, 0.045);
      }
      if (p < 0.393) this.right(null, 0.187, 1.177, 0.57);
      else
        this.right('tongs', 0.177 + 0.149 * release, height + 0.198, 0.604, 0.389, -0.843 + 0.253 * release);
    } else {
      // Gear starts as a hot billet. Move it onto the anvil and shape it in three blows.
      const draw = ease(p, 0.112, 0.342);
      display(
        hw.material,
        lerp(-0.589, 0.045, draw),
        lerp(1.442, 1.026, draw) + 0.155 * sin(PI * draw),
        0.986,
        0.521 * (1 - shape),
        0,
        0.311,
      );
      hw.feed(p, 0.178, 0.404, 0.284, 1.142, 0.835, 0.05, 1.043, 0.959);
      if (p < 0.303) this.right('tongs', -0.122 + 0.426 * draw, 1.41 - 0.198 * draw, 0.62, 0.09, -0.81);
      else this.right('mallet', 0.338, 1.606 - 0.319 * strike, 0.446, -0.451 + 0.821 * strike, -0.56);
      for (const at of [0.38, 0.518, 0.669]) this.burst((p - at) / 0.137, 0.069, 0.977, 0.965, honey);
      if (hw.material.visible) {
        const point = hw.material.position;
        for (let i = -2; i <= 2; i++)
          this.fleck(point.x + i * 0.074, point.y, point.z, honey, 0.139 * (1 - shape));
      }
    }
    if (p >= 0.718) {
      this.kit.mallet.visible = false;
      this.right('tongs', 0.39 + 0.219 * quench, 1.011 - 0.174 * quench, 0.48, 0.396, -0.52 + 0.94 * quench);
    }
    this.present(
      hw,
      lift,
      metal,
      height,
      0.955 - 0.196 * quench,
      (cast ? 0.58 : 0.718) * shape * this.scale,
      0,
      0.314,
    );
    if (!hw.product.visible) this.hero.workpiece = hw.material?.visible ? hw.material : null;
    if (p < 0.31) this.left(null, -0.517, 1.182, 0.641);
    if (quench > 0.12) this.left(null, -0.179, 1.166, 0.528);
    hw.product.scale.y *= 0.42 + 0.58 * lift;
    if (shape > 0 && cool < 1) {
      const glow = 0.142 * (1 - cool);
      for (let i = 0; i < 5; i++)
        this.fleck(metal + (i - 2) * 0.074, height + 0.049, 0.964, 0xff982f, glow, 0.099);
    }
    this.mist(t, 0.862, 0.682, 0.735, steam, pulse(p, 0.86, 0.141));
  }

  herblore(hw, p, t) {
    // Straighten before measuring so the brim stays behind the vial.
    const stand = ease(p, 0.465, 0.681);
    this.hero.torsoGroup.rotation.x *= 1 - stand;
    this.hero.headGroup.rotation.x = lerp(this.hero.headGroup.rotation.x, -0.105, stand);
    const grind = 2 * PI * ease(p, 0, 0.269) * 2;
    const add = ease(p, 0.224, 0.421),
      pour = ease(p, 0.351, 0.43) * (1 - ease(p, 0.467, 0.541));
    const stir = 2 * PI * ease(p, 0.461, 0.767) * 1.3;
    const scoop = ease(p, 0.649, 0.731),
      fill = ease(p, 0.719, 0.833),
      seal = ease(p, 0.836, 0.899),
      lift = ease(p, 0.872, 0.971);
    if (p < 0.299) {
      this.right(
        'pestle',
        0.613 + 0.045 * cos(grind),
        1.392 + 0.075 * cos(grind),
        0.492 + 0.044 * sin(grind),
        1.406,
        0.03,
      );
    } else if (p < 0.48) {
      this.right('spoon', 0.537 - 0.236 * add, 1.354 + 0.317 * add, 0.434, 0.204, -0.586, 0.641);
    } else if (p < 0.838) {
      this.right(
        'spoon',
        lerp(0.248 + 0.174 * cos(stir), 0.287, scoop),
        lerp(1.527, 1.722, scoop),
        lerp(0.651 + 0.11 * sin(stir), 0.407, scoop),
        lerp(0.79, -0.329, scoop),
        lerp(-0.494, -0.801, scoop),
        0.44 * fill,
      );
    }
    display(
      hw.material,
      0.63 - 0.514 * add,
      1.159 + 0.274 * add + 0.31 * sin(add * PI),
      0.542 + 0.647 * add,
      0.359 * (1 - ease(p, 0.386, 0.493)),
      0,
      0.622,
    );
    hw.feed(p, 0.267, 0.493, -0.252, 1.56, 0.784, 0.062, 1.221, 1.184, 0.321);
    this.line(0xb8ec6c, 0.036 * pour, 0.133, 1.598, 1.083, 0.062, 1.198, 1.184);
    for (let i = 0; i < 6; i++) {
      const age = (p - 0.335 - i * 0.016) / 0.14;
      if (age >= 0 && age < 1)
        this.fleck(0.234 - 0.206 * age, 1.72 - 0.514 * age, 1.084 + 0.156 * sin(age * PI), apple, 0.076);
    }
    this.brew.material.color.setHex(0x40df99).lerp(hw.product.userData.tone, ease(p, 0.397, 0.605));
    const tint = this.brew.material.color.getHex();
    this.mist(t, 0, 1.228, 1.224, tint, 0.311 + 0.736 * pulse(p, 0.627, 0.279));
    const hand = this.left(null, -0.221, 1.245 + 0.119 * lift, 0.654, -0.237);
    const x = hand.x + 0.073,
      y = hand.y + 0.159,
      z = hand.z + 0.225;
    const vial = ease(p, 0.538, 0.638) * (1 - ease(p, 0.889, 0.916));
    display(this.kit.vial, x, y, z, vial);
    display(this.kit.glass, x, y, z, vial);
    display(this.kit.draught, x, y - 0.127, z, vial);
    this.kit.draught.scale.y *= fill;
    this.kit.draught.visible = vial > 0.01 && fill > 0.001;
    this.kit.draught.material.color.copy(this.brew.material.color).lerp(this.tint.setHex(0xb1edff), 0.16);
    if (p > 0.69 && p < 0.838) {
      const tip = this.tipOf('spoon', 0.629);
      this.line(tint, 0.034 * sin(PI * fill), tip.x, tip.y, tip.z, x, y + 0.167, z);
      this.fleck(tip.x, tip.y + 0.041, tip.z, tint, 0.139 * (1 - fill));
    } else if (p >= 0.838) {
      const cap = y + 0.189 + 0.207 * (1 - seal);
      this.right(null, x + 0.106 + 0.312 * lift, cap + 0.029, z - 0.117);
      display(this.kit.cork, x, cap, z, vial);
    }
    display(hw.product, x, y, z, 0.586 * ease(p, 0.88, 0.919) * this.scale, 0, 0.172);
    this.hero.workpiece = hw.product.visible
      ? hw.product
      : this.kit.vial.visible
        ? this.kit.vial
        : hw.material.visible
          ? hw.material
          : null;
  }

  firemaking(hw, p, t, act) {
    const chop = pulse(p, 0.218, 0.106),
      split = ease(p, 0.216, 0.308),
      stack = ease(p, 0.286, 0.541);
    const contact = act.impact || 0.64,
      hit = pulse(p, contact, 0.081);
    const blow = pulse(p, 0.794, 0.131),
      tend = ease(p, 0.855, 0.946);
    const log = hw.product;
    // Split the selected log into sticks on the block, carry them to the pit,
    // then light the tinder and coax the embers back up.
    display(
      log,
      0.58 - 0.691 * stack,
      0.713 - 0.092 * split - 0.069 * stack + 0.32 * sin(PI * stack),
      0.53 + 0.619 * stack,
      0.549 * (1 - 0.55 * split) * (1 - ease(p, 0.465, 0.591)),
      0.21 * (1 - split),
      0.11,
      1.39 * (1 - split),
    );
    const { kindling, splinter } = this.kit;
    const spread = 0.094 * split + 0.063 * sin(split * PI);
    const x = 0.58 - 0.642 * stack,
      y = 0.552 - 0.069 * stack + 0.341 * sin(stack * PI);
    const z = 0.512 + 0.682 * stack;
    display(kindling, x, y, z - spread, split, 0.012, 0.55 * stack);
    display(splinter, x, y + 0.12 * stack, z + spread, split, 0.039, -0.86 * stack);
    kindling.material.color.copy(log.userData.tone);
    splinter.material.color.copy(log.userData.tone).lerp(this.tint.setHex(0xffd899), 0.36);
    kindling.scale.x *= 1.73 * log.userData.unit;
    splinter.scale.z *= 0.44 + log.userData.unit;
    this.flame.scale.multiplyScalar(0.191 + 0.41 * ease(p, contact, 0.733) + 0.19 * blow + 0.45 * tend);
    this.burst((p - 0.218) / 0.179, 0.579, 0.643, 0.509, 0xd69b68, 9);
    if (p < 0.292) {
      this.right('hatchet', 0.52, 1.53 - 0.559 * chop, 0.295, -0.534 + 0.822 * chop, 0.017);
      this.left(null, -0.181, 0.64, 0.534);
    } else if (p < 0.557) {
      this.right(null, 0.594 - 0.371 * stack, 0.63 + 0.32 * sin(PI * stack), 0.517 + 0.301 * stack);
      this.left(null, -0.276, 0.751, 0.717);
    } else if (p < 0.877) {
      this.hero.torsoGroup.rotation.x = 0.343 + 0.31 * blow;
      this.hero.headGroup.rotation.x = 0.068;
      this.right('striker', 0.358 - 0.294 * hit, 1.042 - 0.251 * hit, 0.524, 0.497, -0.314);
      this.left('flint', -0.098, 0.759, 0.673, 0.16);
      this.burst((p - contact) / 0.179, 0.01, 0.735, 0.801, honey, 18);
      if (blow > 0.06) {
        for (let i = 0; i < 9; i++) {
          const u = (i / 9 + t * 2.6) % 1;
          this.fleck(0.046 * sin(i), 1.349 - 0.56 * u, 0.853 + 0.447 * u, steam, 0.047 * blow);
        }
      }
    } else {
      this.right('stick', 0.379, 0.814, 0.56, 0.358, -0.54);
      this.left(null, -0.369, 1.019, 0.355);
    }
    if (!log.visible) this.hero.workpiece = this.kit.kindling;
  }
}
