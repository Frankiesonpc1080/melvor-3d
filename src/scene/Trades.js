import * as T from 'three';
import { reach } from './SkillMotion.js';
import { kitchen, atelier, smelter, firewood, apothecary, tools } from './TradeBenches.js';

const { cos, sin, PI, max } = Math;
const { smoothstep: ease, lerp } = T.MathUtils;
const up = new T.Vector3(0, 1, 0);
const pulse = (phase, peak, width) => 1 - ease(Math.abs(phase - peak), 0, width);
const apple = 0xbdf071,
  honey = 0xffb44b,
  ice = 0x9bdffe,
  steam = 0xffebd6;
const taps = (p, a, b) => max(pulse(p, a, 0.064), pulse(p, b, 0.064));
const camera = {
  cooking: new T.Vector3(-3.48, 2.72, -1.92),
  firemaking: new T.Vector3(-3.69, 2.86, -0.66),
  crafting: new T.Vector3(1.79, 3.01, 3.32),
  smithing: new T.Vector3(-3.35, 2.93, -2.24),
  herblore: new T.Vector3(-3.76, 2.76, -1.6),
};

export const tradeNames = new Set(Object.keys(camera));

function variant(mode, id) {
  if (mode === 'cooking') {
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
    this.wrist = new T.Vector3();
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
      this.camp.userData.baseScale = this.kind === 'soup' ? 0.85 : this.kind === 'grill' ? 0.62 : 0.36;
      this.camera.cooking.set(...(this.kind === 'oven' ? [-3.41, 2.99, 1.92] : [-3.48, 2.72, -1.92]));
    }
    if (this.mode === 'herblore') {
      let hue = 0;
      for (const char of act.recipeId || '') hue = (hue * 31 + char.charCodeAt(0)) % 360;
      this.brewHue = hue / 360;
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
      lerp(-0.26, -0.172, q),
      lerp(y + 0.02, 1.277, q),
      lerp(0.625, 0.64, q),
      -0.06,
    );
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

  cooking(hw, p, t) {
    const soup = this.kind === 'soup',
      oven = this.kind === 'oven';
    const chop = taps(p, 0.122, 0.253),
      slide = ease(p, 0.28, 0.44),
      cook = ease(p, 0.43, 0.69);
    const flip = !soup && !oven ? pulse(p, 0.571, 0.14) : 0;
    const lift = ease(p, 0.709, 0.961);
    const x = lerp(0.676, 0, slide),
      z = lerp(0.772, soup ? 1.106 : oven ? 1.013 : 1.093, slide);
    const y = lerp(1.056, soup ? 1.381 : oven ? 0.981 : 1.027, slide) + 0.225 * sin(slide * PI) + 0.37 * flip;
    const angle = PI * 2 * ease(p, 0.39, 0.717);
    const turn = soup || oven ? 0 : PI * ease(p, 0.441, 0.697);
    if (p < 0.337) {
      this.right('chopper', 0.596, 1.423 - 0.244 * chop, 0.434, 0.026 + 0.101 * chop, 0.102);
      for (const at of [0.122, 0.253]) this.burst((p - at) / 0.1, 0.681, 1.05, 0.773, apple, 4);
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
    const cooked = 0.642 * ease(cook, 0, 0.65) * this.scale;
    this.present(hw, lift, x, y + 0.04, z, cooked, 0, 0.63);
    if (flip > 0) hw.product.rotation.z = turn;
    if (!hw.product.visible) this.hero.workpiece = hw.material?.visible ? hw.material : null;
    this.mist(
      t,
      0,
      soup ? 1.43 : 1.12,
      z,
      hw.finish?.burnt ? 0x704d4c : steam,
      ease(p, 0.357, 0.531) * (1 - lift),
    );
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
    if (clay) {
      const smooth = 0.078 * sin(5 * PI * p);
      this.right(null, 0.26 + smooth, 1.228 + 0.19 * sin(PI * p), 0.758);
      this.mist(t, 0, 1.176, 0.966, 0xffb38d, 0.273 * (1 - lift));
    } else if (jewel) {
      const hand = this.right('tongs', 0.366, 1.538 - 0.221 * tap, 0.536, 0.41, -0.688);
      if (p < 0.471) this.fleck(hand.x - 0.302, hand.y - 0.177, hand.z + 0.329, 0x8cecff, 0.137);
      this.burst((p - 0.48) / 0.189, x, y, z, ice);
      this.burst((p - 0.68) / 0.24, x, y, z, honey);
    } else {
      const u = ease(p, 0.187, 0.752);
      const stitch = lerp(0.191, -0.12, u);
      const hand = this.right(
        sew ? 'needle' : 'awl',
        stitch + 0.128,
        1.573 - (sew ? 0.315 : 0.193) * tap,
        0.658,
        sew ? 1.004 : 0.773,
        -0.253,
      );
      if (sew) {
        this.line(0xffdb91, 0.013 * (1 - lift), hand.x, hand.y, hand.z, stitch, 1.158, 0.797);
        for (let i = 0; i < 8 * u; i++) this.fleck(0.191 - 0.044 * i, 1.155, 0.79, 0xffdb91, 0.029, 0.056);
      } else {
        for (const at of [0.28, 0.48, 0.68]) this.burst((p - at) / 0.156, stitch, 1.097, 0.846, 0xe2924b, 5);
      }
    }
  }

  smithing(hw, p, t, act) {
    const cast = act.recipeId?.endsWith('_bar');
    const heat = ease(p, 0.02, 0.209),
      pour = ease(p, 0.089, 0.198) * (1 - ease(p, 0.277, 0.355));
    const strike = taps(p, 0.38, 0.669),
      quench = pulse(p, 0.81, 0.123);
    const shape = ease(p, 0.227, 0.524),
      cool = ease(p, 0.747, 0.878),
      lift = ease(p, 0.829, 0.979);
    const metal = 0.044 + quench * 0.738,
      height = 1.021 - 0.316 * quench;
    // The heated stock or ore enters the crucible before flowing down into the mould.
    display(
      hw.material,
      lerp(-0.281, -0.63, heat),
      1.362 + 0.225 * sin(PI * heat),
      lerp(0.528, 1.018, heat),
      0.458 * (1 - heat),
    );
    this.crucible.rotation.z = -1.201 * pour;
    const spout = this.crucible.localToWorld(this.wrist.set(0.179, 0.169, 0));
    this.hero.root.worldToLocal(spout);
    this.line(0xffac3e, 0.046 * pour, spout.x, spout.y, spout.z, -0.224, 0.959, 0.978);
    for (let i = 0; i < 6; i++) {
      if (p > 0.186 + i * 0.012 && p < 0.433)
        this.fleck(-0.382 + i * 0.056, 0.971, 0.981, 0xffaf31, 0.126, 0.045);
    }
    if (p < 0.31) {
      this.right(null, 0.187, 1.177, 0.57);
    } else if (p < 0.748) {
      this.right('mallet', 0.338, 1.606 - 0.319 * strike, 0.446, -0.451 + 0.821 * strike, -0.56);
    } else {
      this.right('tongs', 0.49 + 0.119 * quench, 1.011 - 0.174 * quench, 0.48, 0.396, 0.42);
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
    for (const at of [0.38, 0.669]) this.burst((p - at) / 0.18, 0.069, 0.977, 0.965, honey);
    this.mist(t, 0.862, 0.682, 0.735, steam, pulse(p, 0.86, 0.141));
  }

  herblore(hw, p, t) {
    const grind = 2 * PI * ease(p, 0, 0.269) * 2;
    const add = ease(p, 0.224, 0.421),
      pour = ease(p, 0.351, 0.43) * (1 - ease(p, 0.467, 0.541));
    const stir = 2 * PI * ease(p, 0.461, 0.767) * 1.3;
    const fill = ease(p, 0.666, 0.791),
      lift = ease(p, 0.751, 0.954);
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
    } else {
      this.right(
        'spoon',
        0.248 + 0.174 * cos(stir),
        1.527 + 0.113 * lift,
        0.651 + 0.11 * sin(stir),
        0.79,
        -0.494,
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
    this.line(0xb8ec6c, 0.036 * pour, 0.133, 1.598, 1.083, 0.062, 1.198, 1.184);
    for (let i = 0; i < 6; i++) {
      const age = (p - 0.335 - i * 0.016) / 0.14;
      if (age >= 0 && age < 1)
        this.fleck(0.234 - 0.206 * age, 1.72 - 0.514 * age, 1.084 + 0.156 * sin(age * PI), apple, 0.076);
    }
    this.tint.setHSL(this.brewHue, 0.714, 0.58);
    this.brew.material.color.setHex(0x40df99).lerp(this.tint, ease(p, 0.397, 0.605));
    const tint = this.brew.material.color.getHex();
    this.mist(t, 0, 1.228, 1.224, tint, 0.311 + 0.736 * pulse(p, 0.627, 0.279));
    this.present(hw, lift, 0.143, 1.279, 0.938, 0.586 * fill * this.scale, -1.186);
    if (p > 0.699) {
      const hand = this.right(null, 0.247, 1.344, 0.624);
      hw.product.position.lerp(hand, lift);
      hw.product.position.y += 0.132 * lift;
      hw.product.position.z += 0.12 * lift;
      this.kit.spoon.visible = false;
    }
    if (lift < 0.05) this.left(null, -0.241, 1.36, 0.616, -0.33);
    if (!hw.product.visible) this.hero.workpiece = hw.material?.visible ? hw.material : null;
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
      0.713 - 0.212 * stack + 0.32 * sin(PI * stack),
      0.53 + 0.619 * stack,
      0.549 * (1 - ease(p, 0.465, 0.591)),
      0.21 * (1 - split),
      0.11,
      1.39 * (1 - split),
    );
    display(
      this.kit.kindling,
      0.58 - 0.642 * stack,
      0.552 - 0.069 * stack + 0.341 * sin(stack * PI),
      0.512 + 0.682 * stack,
      split,
      0.012,
      0.55 * stack,
    );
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
