import { detail } from './Art.js';
import * as T from 'three';
import { child, dress } from './ParkChildren.js';
import { reach } from './SkillMotion.js';
import { puddle } from './Storm.js';
import {
  garden,
  foxSlide,
  swing,
  seesaw,
  hopscotch,
  track,
  swingHeight,
  rope,
  seatWidth,
  center,
  seesawZ,
  beamHeight,
  seat,
} from './ParkArt.js';

const { sin, cos, PI, abs, max, min, hypot } = Math;
const { lerp, smoothstep: ease, damp } = T.MathUtils;
const sides = ['left', 'right'];
const park = {
  slide: {
    title: 'Foxglove slide',
    base: [5.13, 22.805],
    face: [5.13, 23.8],
    lens: [10.24, 4.78, 29.35],
    focus: [5.13, 1.42, 24.81],
  },
  swing: {
    title: 'Lantern swing',
    base: [8.867, 25.86],
    face: [8.867, 24.23],
    lens: [5.54, 4.562, 28.614],
    focus: [8.867, 1.506, 24.23],
  },
  seesaw: {
    title: 'Duckling seesaw',
    base: [7.34, 25.96],
    face: [8.53, 27.22],
    lens: [8.73, 3.353, 31.974],
    focus: [8.53, 1.201, 27.22],
  },
  hopscotch: {
    title: 'Hopscotch',
    base: [6.648, 23.2],
    face: [6.648, 24.653],
    lens: [7.791, 5.031, 28.734],
    focus: [6.648, 0.816, 24.653],
  },
};
const point = ([x, z]) => new T.Vector3(x, 0.05, z);
const slideReturn = new T.CatmullRomCurve3(
  [
    [5.13, 27.339],
    [5.58, 27.467],
    [6.204, 26.727],
    [6.232, 24.231],
    [5.846, 23.046],
    [5.13, 22.805],
  ].map(point),
);
const v = new T.Vector3();

// Player navigation stays pinned to the boarding point. Do all ride motion
// in the same local step rig used by the agility course.
function locate(h, x, y, z, yaw) {
  const root = h.root;
  root.rotation.y = yaw;
  if (h.index != null) {
    root.position.set(x, y, z);
    return;
  }
  x -= root.position.x;
  z -= root.position.z;
  h.step.position.set(cos(yaw) * x - sin(yaw) * z, y - root.position.y, sin(yaw) * x + cos(yaw) * z);
}
function grip(h, s, x, y, z) {
  const step = h.step.position,
    k = h.root.scale.x;
  reach(h, s, step.x + x / k, step.y + 0.72 + y / k, step.z + z / k);
}
function stride(h, beat, effort = 1) {
  for (const s of sides) {
    const k = s === 'left' ? -1 : 1,
      u = sin(beat) * k;
    h[s + 'Leg'].rotation.x = u * 0.631 * effort;
    h[s + 'Knee'].rotation.x = (0.09 + 0.893 * max(0, cos(beat) * k)) * effort;
    h[s + 'ArmPivot'].rotation.x = -u * 0.532 * effort;
    h[s + 'Elbow'].rotation.x = -0.417;
  }
}
function slide(h, p) {
  const k = h.root.scale.x;
  if (p < 0.34) {
    const f = ease(p, 0.012, 0.339),
      a = f * 6 * PI;
    locate(h, 5.13, 0.05 + 1.807 * f, lerp(22.805, 23.641, f), 0);
    h.torsoGroup.rotation.x = 0.173 * sin(f * PI);
    h.headGroup.rotation.x = -0.324 * sin(f * PI);
    for (const s of sides) {
      const d = s === 'left' ? -1 : 1;
      const rise = (0.5 + 0.5 * d * sin(a)) * sin(f * PI);
      h[s + 'Leg'].rotation.x = -1.243 * rise;
      h[s + 'Knee'].rotation.x = 1.281 * rise;
      grip(h, s, d * 0.489, k * (0.709 - rise * 0.436) - ease(f, 0.79, 1) * 0.556, 0.269 - 0.174 * f);
    }
  } else if (p < 0.733) {
    const u = ease(p, 0.34, 0.429),
      f = ease(p, 0.429, 0.694),
      stand = ease(p, 0.676, 0.733),
      sit = u - stand;
    track.getPointAt(f, v);
    locate(h, 5.13, v.y - 0.23 * stand - 0.563 * k * sit, v.z - 0.399 * (1 - u) + 0.379 * stand, 0);
    const slope = 0.573 * sin(PI * f);
    h.torsoGroup.rotation.x = 0.29 * sin(PI * u) - slope * 0.413;
    h.headGroup.rotation.x = 0.17 * sit;
    for (const s of sides) {
      const d = s === 'left' ? -1 : 1;
      h[s + 'Leg'].rotation.x = (-1.471 + slope) * sit;
      h[s + 'Knee'].rotation.x = 0.461 * (1 - f) * sit;
      h[s + 'ArmPivot'].rotation.set(-0.811 * sit, 0, d * (0.19 * sit + 1.748 * sin(f * PI)));
      h[s + 'Elbow'].rotation.x = -0.191;
    }
  } else {
    const u = ease(p, 0.733, 1);
    const forward = slideReturn.getTangentAt(u, v),
      yaw = Math.atan2(forward.x, forward.z);
    slideReturn.getPointAt(u, v);
    const turn = ease(p, 0.733, 0.796) - ease(p, 0.934, 1);
    locate(h, v.x, 0.05 + 0.042 * abs(sin(PI * 5 * u)), v.z, yaw * turn);
    stride(h, u * PI * 5, sin(PI * (0.064 + 0.872 * u)));
  }
}
function pendulum(h, p, a) {
  const k = h.root.scale.x;
  const sit = ease(p, 0.013, 0.152) - ease(p, 0.847, 0.984);
  const board = ease(p, 0, 0.134) - ease(p, 0.871, 1);
  locate(
    h,
    8.867,
    lerp(0.05, swingHeight - rope * cos(a) - k * 0.552, sit) + 0.16 * sin(sit * PI),
    lerp(25.86, 24.23 + rope * sin(a), board),
    0,
  );
  h.torsoGroup.rotation.x = -0.719 * a;
  h.headGroup.rotation.x = 0.219 * a;
  for (const s of sides) {
    const d = s === 'left' ? -1 : 1;
    h[s + 'Leg'].rotation.x = (-1.324 - 0.421 * a) * sit;
    h[s + 'Knee'].rotation.x = (0.977 - 1.099 * a) * sit;
    const gripH = 1.14 * k;
    grip(
      h,
      s,
      d * seatWidth,
      lerp(0.207 * k, gripH * cos(a) - k * 0.168, sit),
      -0.07 * (1 - sit) - gripH * sin(a),
    );
  }
}
function teeter(h, side, w, angle) {
  const k = h.root.scale.x,
    d = side * seat;
  const x = center + d * cos(angle) - 0.181 * sin(angle),
    y = beamHeight + d * sin(angle) + 0.181 * cos(angle);
  locate(
    h,
    lerp(center + d, x, w),
    lerp(0.05, y - k * 0.552, w) + 0.171 * sin(PI * w),
    lerp(25.96, seesawZ, w),
    -side * PI * 0.5,
  );
  h.torsoGroup.rotation.x = w * (0.176 + side * 0.721 * angle);
  h.headGroup.rotation.x = w * (-0.097 + side * angle * 0.53);
  for (const s of sides) {
    const dir = s === 'left' ? -1 : 1;
    h[s + 'Leg'].rotation.set((-1.391 + side * angle) * w, 0, dir * 0.269 * w);
    h[s + 'Knee'].rotation.x = (0.684 + 0.961 * side * angle) * w;
    grip(
      h,
      s,
      0.337 * dir,
      lerp(0.14, 0.555 * cos(angle) - side * 0.38 * sin(angle) - 0.168 * k, w),
      w * (0.38 * cos(angle) + side * 0.555 * sin(angle)),
    );
  }
}

function hops(h, p, wet) {
  const beat = p * 11,
    n = Math.floor(beat),
    fraction = beat - n;
  const jump = sin(PI * fraction);
  const f = ease(p, 0, 0.14) - ease(p, 0.86, 1);
  const row = (i) => min(i, 11 - i);
  const step = lerp(row(n), row(n + 1), ease(fraction, 0.12, 0.92));
  const one = lerp(sin((PI * step) / 2), sin(beat * PI), wet);
  const z = lerp(lerp(23.2, 23.012 + step * 0.547, ease(step, 0, 1)), 23.2 + 1.473 * f, wet);
  const x = 6.648 + 0.136 * one * f;
  locate(h, x, 0.05 + 0.041 * f + jump * (0.211 + 0.103 * wet), z, wet * sin(p * 14) * 0.846);
  h.torsoGroup.rotation.z = sin(beat * PI) * 0.179;
  h.headGroup.rotation.x = 0.213 - 0.275 * jump;
  for (const side of sides) {
    const d = side === 'left' ? -1 : 1;
    const bend = 0.73 * max(0, d * one) * f + 0.324 * jump;
    h[side + 'Leg'].rotation.set(-bend, 0, d * 0.16 * (1 - one * one) * f);
    h[side + 'Knee'].rotation.x = 1.933 * bend;
    h[side + 'ArmPivot'].rotation.set(
      -0.467 * jump,
      0,
      d * (f * 0.591 + 1.201 * jump) + 0.31 * sin(beat * PI),
    );
    h[side + 'Elbow'].rotation.x = -0.487;
  }
}
function dance(h, t) {
  const p = (t * (1.5 + h.index * 0.067) + 0.254 * h.index) % 1,
    b = t * 5.5 + h.index;
  const jump = sin((PI * max(0, p - 0.23)) / 0.77);
  h.root.position.y = 0.122 + 0.262 * jump - 0.029 * sin(p * PI * 2);
  h.root.rotation.y = 0.756 * sin(b * 0.656) + [0, -1.06, 0.192, 1.17][h.index];
  h.torsoGroup.rotation.z = 0.137 * sin(b);
  h.headGroup.rotation.x = 0.235 - 0.193 * jump;
  for (const s of sides) {
    const d = s === 'left' ? -1 : 1;
    h[s + 'Leg'].rotation.x = d * 0.482 * sin(b) - 0.291;
    h[s + 'Knee'].rotation.x = 0.141 + 0.313 * jump;
    h[s + 'ArmPivot'].rotation.z = d * (0.63 + 1.188 * jump) + 0.527 * sin(b);
    h[s + 'Elbow'].rotation.x = -0.647;
  }
  if (p < h.beat) h.splashed = t;
  h.beat = p;
}
function walk(h, goal, dt) {
  const pos = h.root.position,
    dx = goal[0] - pos.x,
    dz = goal[1] - pos.z,
    d = hypot(dx, dz);
  if (d < 0.047 && abs(pos.y - 0.065) < 0.08) return true;
  const step = min(1, (dt * 3.779) / max(0.01, d));
  const yaw = Math.atan2(dx, dz);
  const diff = yaw - h.root.rotation.y;
  h.root.rotation.y += Math.atan2(sin(diff), cos(diff)) * min(1, dt * 21);
  pos.x += dx * step;
  pos.z += dz * step;
  h.distance += d * step;
  pos.y = damp(pos.y, 0.063 + 0.049 * abs(sin(h.distance * 5)), 16, dt);
  stride(h, h.distance * 5);
  return false;
}

const splash = [
  [6.489, 23.967],
  [7.21, 24.878],
  [6.524, 25.851],
  [6.074, 24.904],
];
const wait = [
  [4.301, 25.58],
  [7.006, 24.326],
  [6.43, 26.82],
  [9.994, 25.785],
];
const roof = [
  [2.84, 23.906],
  [3.544, 23.823],
  [2.83, 23.197],
  [3.54, 23.176],
];
const rides = ['slide', 'swing', 'seesaw', 'seesaw'];
const bases = [park.slide.base, park.swing.base, park.seesaw.base, [center + seat, 25.96]];
const titles = Object.fromEntries(Object.entries(park).map(([id, r]) => [id, r.title]));

const grassGate = [10.667, 25.926];
function butterflies(parent) {
  const colors = [0xffac33, 0x58d2ec];
  return colors.map((c) => {
    const root = new T.Group();
    parent.add(root);
    root.name = 'Foxglove butterfly';
    const wings = [-1, 1].map((s) =>
      detail(root, (add) => {
        add('stone', darkWing, s * 0.105, 0, 0.072, 0.261, 0.051, 0.21);
        add('stone', c, s * 0.105, 0.015, 0.072, 0.199, 0.036, 0.143);
        add('stone', c, s * 0.077, 0, -0.064, 0.169, 0.038, 0.151);
        add('box', darkWing, 0, 0, 0, 0.032, 0.03, 0.198);
      }),
    );
    return { root, wings };
  });
}
const darkWing = 0x33263d;
// Race the outer grass loop. When a hand reaches a shoulder the two
// runners swap roles. Both return via the outside of the swing's arc.
function chase(h, i, clock, dt, bug, tag) {
  const k = i - 2;
  const phase = tag ? 2.823 * sin(clock * 0.77) : clock * 1.749;
  const swap = cos(clock * 0.77);
  const role = swap * (k === 0 ? 1 : -1);
  const gap = tag ? 0.622 + 0.795 * swap * swap : PI;
  const angle = phase + k * gap;
  const x = 11.978 + 0.949 * sin(angle),
    z = 24.23 + 1.23 * cos(angle);
  walk(h, [x, z], dt);
  h.torsoGroup.rotation.x = 0.173;
  if (tag) {
    h.headGroup.rotation.y = 0.624 * role;
    if (Math.abs(role) < 0.4 && role >= 0) {
      h.rightArmPivot.rotation.x = -1.572;
      h.rightArmPivot.rotation.z = 0.211;
      h.rightElbow.rotation.x = -0.198;
    }
  } else {
    const b = angle + 0.478;
    const rise = sin(b * 2.4);
    bug.root.visible = true;
    bug.root.position.set(11.978 + 0.967 * sin(b), 1.44 + 0.224 * rise, 24.23 + 1.231 * cos(b));
    bug.root.rotation.y = b + PI / 2;
    bug.wings.forEach((wing, n) => (wing.rotation.z = (2 * n - 1) * (0.49 + 0.547 * sin(clock * 23))));
    h.headGroup.rotation.x = -0.42;
    h.rightArmPivot.rotation.x = -1.951 - 0.517 * rise;
    h.leftArmPivot.rotation.x = -1.629 - 0.551 * rise;
    h.root.position.y = 0.065 + 0.209 * Math.max(0, rise) ** 2;
  }
}

export class Playground {
  constructor(world) {
    this.titles = titles;
    this.visitors = new Map();
    this.footprints = [
      [3.19, 23.69, 1.013, 1.22],
      [5.13, 24.961, 0.921, 1.848],
      [8.867, 24.23, 1.192, 1.297],
      [center, seesawZ, 1.931, 0.582],
      [7.521, 28.1, 3.308, 0.297],
    ];
    const gardenRoot = (this.root = new T.Group());
    gardenRoot.name = 'Foxglove Green';
    world.scene.add(gardenRoot);
    this.lights = garden(gardenRoot);
    this.butterflies = butterflies(gardenRoot);
    this.pool = puddle(gardenRoot, 6.543, 0.103, 24.91, 1.237, 1.429);
    for (const [id, build] of Object.entries({ slide: foxSlide, swing, seesaw, hopscotch })) {
      const group = new T.Group();
      group.name = park[id].title;
      gardenRoot.add(group);
      const part = build(group);
      if (part) this[id] = part;
      const meta = { play: id, label: group.name, sub: 'Click to play' };
      group.traverse((o) => (o.userData.interact = meta));
      world.interactables.push(group);
    }
    this.kids = rides.map((id, i) => {
      const h = child(gardenRoot, i);
      h.root.position.copy(point(bases[i]));
      h.lesson=detail(h.leftArmPivot,p=>{
        p('box',0x23584e,0,-.35,.06,.33,.38,.07);
        p('box',0xffefc4,0,-.35,.1,.3,.34,.03);
        for(let j=0;j<3;j++)p('box',0x754932,0,-.28-.07*j,.122,.23,.018,.012);
      });
      h.lesson.visible=false;
      h.distance = 0;
      h.mode = 'play';
      h.slide = 0.198;
      h.splashed = -100;
      dress(h, 'fair');
      return h;
    });
    this.beads = new T.InstancedMesh(
      new T.OctahedronGeometry(0.041),
      new T.MeshBasicMaterial({ color: 0xa9f5ff }),
      40,
    );
    this.beads.frustumCulled = false;
    this.beads.count = 0;
    gardenRoot.add(this.beads);
    this.drop = new T.Object3D();
    this.wet = 0;
    this.pump = 0;
    this.tilt = 0;
  }

  stand(id) {
    return point(park[id].base);
  }
  look(id) {
    return point(park[id].face);
  }
  shot(id) {
    return { pos: new T.Vector3(...park[id].lens), target: new T.Vector3(...park[id].focus) };
  }
  reserve(id) {
    this.reserved = id;
  }

  avoid(pos, next) {
    if (next.z < 22 || next.x < 2 || next.x > 11.3) return;
    for (const [x, z, w, d] of this.footprints) {
      if (abs(next.x - x) >= w || abs(next.z - z) >= d) continue;
      if (abs(pos.x - x) >= w) next.x = pos.x;
      if (abs(pos.z - z) >= d) next.z = pos.z;
    }
  }

  ride(h, id, p) {
    // One physical seat per ride. A local player has priority, followed by
    // the first connected visitor, so two poses never drive the same beam.
    if (h.isRemote && (this.reserved === id || this.visitors.get(id) !== h)) return;
    if (id === 'hopscotch') {
      hops(h, p, this.wet);
      if (this.wet > 0.3) this.spray(6.648, 24.67, ((p * 11) % 1) * 1.75);
    }
    if (id === 'slide') slide(h, p);
    if (id === 'swing') {
      const u = (p - 0.145) / 0.71;
      const a = sin(u * 4 * PI) * 0.612 * (ease(u, 0, 0.107) - ease(u, 0.893, 1));
      this.swing.rotation.x = -a;
      pendulum(h, p, a);
    }
    if (id === 'seesaw') {
      const w = ease(p, 0, 0.142) - ease(p, 0.863, 1);
      const a = sin(((p - 0.154) / 0.7) * PI * 6) * 0.267 * w;
      this.seesaw.rotation.z = a;
      teeter(h, -1, w, a);
      const friend = this.kids[3];
      if (friend.mode === 'play') teeter(friend, 1, this.tilt, a);
    }
  }

  spray(x, z, q) {
    if (q >= 1 || this.beads.count > 32) return;
    for (let j = 0; j < 8; j++) {
      const u = j * PI * 0.25,
        r = 0.154 + 0.229 * q;
      this.drop.position.set(
        x + sin(u) * r,
        0.114 + sin(q * PI) * (0.3 + 0.106 * cos(j * 2)),
        z + cos(u) * r,
      );
      this.drop.scale.set(1 - q, 1.657 * (1 - q), 1 - q);
      this.drop.updateMatrix();
      this.beads.setMatrixAt(this.beads.count++, this.drop.matrix);
    }
    this.beads.visible = true;
    this.beads.instanceMatrix.needsUpdate = true;
  }

  update(t, dt, env) {
    this.visitors.clear();
    if (this.peers)
      for (const { char, data } of this.peers.values()) {
        const id = data?.play?.id;
        if (id !== this.reserved && Object.hasOwn(park, id) && !this.visitors.has(id))
          this.visitors.set(id, char);
      }
    const occupied = (id) => this.reserved === id || this.visitors.has(id);
    const storm = env.storm > 0.2,
      rain = storm || env.rain > 0.18;
    const gear = rain ? 'rain' : env.snow > 0.16 ? 'snow' : 'fair';
    this.lights.material.emissiveIntensity = 0.45 + (env.night || 0) * 1.424;
    this.wet = damp(this.wet, rain ? 1 : 0, rain ? 2.441 : 0.602, dt);
    this.pool.update(t, this.wet);
    this.hopscotch.material.opacity = 1 - this.wet;
    this.beads.count = 0;
    const clock = t % 78;
    this.butterflies.forEach(({ root }) => (root.visible = false));
    const race =
      !rain && Number.isFinite(env.hour) && env.hour > 7 && env.hour < 19 && !occupied('seesaw')
        ? clock > 31 && clock < 46
          ? 'tag'
          : gear === 'fair' && clock > 55 && clock < 70
            ? 'butterflies'
            : null
        : null;
    const lesson=env.hour>=9 && env.hour<10 && gear==='fair' && !occupied('seesaw');
    const modes = rides.map((id, i) =>
      lesson ? 'lesson' : i > 1 && race
        ? race
        : storm
          ? 'shelter'
          : occupied(id) && i !== 3
            ? 'watch'
            : rain && !(i === 3 && occupied(id))
              ? 'dance'
              : i === 0 && occupied('hopscotch')
                ? 'watch'
                : 'play',
    );
    this.kids.forEach((h, i) => {
      dress(h, gear);
      for (const joint of h.joints) joint.rotation.set(0, 0, 0);
      const mode = modes[i];
      h.lesson.visible=false;
      const coming = mode === 'shelter' || mode==='lesson';
      const chasing = mode === 'tag' || mode === 'butterflies';
      const goal = chasing
        ? grassGate
        : (coming ? roof : mode === 'dance' ? splash : mode === 'watch' ? wait : bases)[i];
      if (h.mode !== mode) {
        if (h.mode === 'play' && i === 0 && h.slide < 0.733) {
          h.slide += dt * 0.769;
          slide(h, min(h.slide, 0.733));
          return;
        }
        if (h.mode === 'play' && i > 0) {
          // Dismount before making for the shelter, even halfway through a swing.
          const chair = i === 1;
          const amount = chair ? this.pump : this.tilt;
          if (amount > 0.01) {
            h.mode = 'leaving';
            h.mount = amount;
          }
        }
        if (h.mode === 'leaving' && h.mount > 0.01) {
          h.mount = max(0, h.mount - 3.2 * dt);
          if (i === 1) pendulum(h, 0.152 * h.mount, -this.swing.rotation.x);
          else teeter(h, i === 2 ? -1 : 1, h.mount, this.seesaw.rotation.z);
          return;
        }
        if (h.to !== mode) {
          h.to = mode;
          h.route = [];
          const { x, z } = h.root.position;
          if (!chasing && x > 10.32 && z < 25.872) h.route.push(grassGate);
          if (coming && x > 4) {
            if (z < 26.86 && x > 5.689) h.route.push([6.421, 26.956]);
            h.route.push([5.003, 27.21], [4.334, 26.43], [4.334, 24.832], [goal[0], 24.639]);
          } else if (!coming && x < 4) {
            h.route.push([x, 24.635], [4.334, 24.832], [4.334, 26.58], [5.003, 27.21], [6.417, 26.96]);
          }
          if (mode === 'watch' && i === 0 && x > 4.6) {
            if (z < 26.9) h.route.push([6.29, 27.228]);
            h.route.push([4.326, 27.252]);
          }
          if (mode === 'dance' && i === 0 && x > 4.55 && x < 5.7) h.route.push([6.29, 27.228]);
          if (!coming && i === 0 && x < 4.55 && x > 4) h.route.push([4.326, 27.162], [6.319, 27.214]);
          if (mode === 'play' && i === 0) h.route.push([6.351, 23.054]);
          h.route.push(goal);
        }
        h.mode = 'crossing';
        if (walk(h, h.route[0], dt)) h.route.shift();
        if (h.route.length) return;
        h.mode = mode;
        h.to = null;
        h.slide = 0;
        h.root.position.copy(point(goal));
      }
      if (chasing) {
        chase(h, i, clock, dt, this.butterflies[i - 2], mode === 'tag');
      } else if (mode === 'play') {
        if (i === 0) {
          h.slide = (h.slide + dt / 8.842) % 1;
          slide(h, h.slide);
        }
      } else if (mode === 'dance') {
        // Make space in the shallows for a visiting player.
        const alongside = occupied('hopscotch');
        h.root.position.x = damp(
          h.root.position.x,
          alongside ? [6.046, 7.172, 7.173, 6.041][i] : goal[0],
          5,
          dt,
        );
        h.root.position.z = damp(
          h.root.position.z,
          alongside ? [23.728, 23.714, 25.62, 25.671][i] : goal[1],
          5,
          dt,
        );
        dance(h, t);
        this.spray(h.root.position.x, h.root.position.z, (t - h.splashed) / 0.32);
      } else {
        const k = t * 3.455 + i;
        h.root.position.y = coming ? 0.138 : 0.05;
        h.root.rotation.y = coming
          ? 0.189 * sin(k * 0.432)
          : Math.atan2(park[rides[i]].focus[0] - goal[0], park[rides[i]].focus[2] - goal[1]);
        h.headGroup.rotation.z = 0.138 * sin(k * 0.781);
        h.headGroup.rotation.x = coming ? -0.13 : 0.137 * sin(k);
        h.rightArmPivot.rotation.z = coming ? 0.131 : 1.538 + 0.637 * sin(k * 2);
        h.rightElbow.rotation.x = coming ? -1.192 : -0.22;
        h.leftElbow.rotation.x = coming ? -1.531 : -0.47;
        if(mode==='lesson'){
          h.lesson.visible=true;
          h.headGroup.rotation.x=.35;
          h.leftArmPivot.rotation.x=-1.15;
          h.rightArmPivot.rotation.z=.28+1.84*Math.max(0,sin(t+i*1.6))**4;
        }
      }
    });
    this.beads.visible = !!this.beads.count;

    this.pump = damp(this.pump, this.kids[1].mode === 'play' ? 1 : 0, 6, dt);
    this.tilt = damp(
      this.tilt,
      this.kids[3].mode === 'play' && (this.kids[2].mode === 'play' || occupied('seesaw')) ? 1 : 0,
      6,
      dt,
    );
    const a = 0.566 * sin(t * 2.218) * this.pump;
    this.swing.rotation.x = -a;
    if (this.kids[1].mode === 'play') pendulum(this.kids[1], 0.152 * this.pump, a);
    const b = 0.238 * sin(t * 3.626) * this.tilt * (occupied('seesaw') ? 0 : 1);
    this.seesaw.rotation.z = b;
    for (const i of [2, 3])
      if (this.kids[i].mode === 'play') teeter(this.kids[i], i === 2 ? -1 : 1, this.tilt, b);
  }
}
