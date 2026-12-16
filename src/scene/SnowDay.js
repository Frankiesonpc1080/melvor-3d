import * as T from 'three';
import { nearbyStand } from './WorkRoutes.js';
import { detail } from './Art.js';
import { reach } from './SkillMotion.js';
import { SpeechBubble } from './SpeechBubble.js';
const { sin, cos, PI } = Math,
  { smoothstep: ease, lerp } = T.MathUtils;
const v = (x, y, z) => new T.Vector3(x, y, z);
const point = (x, z) => v(x, 0.099, z);
const dark = 0x253242,
  snow = 0xf5ffff,
  carrot = 0xff7529;
const calls = [
  'Got you! Ha ha!',
  'Snow incoming!',
  'Mind your hat!',
  'Ready? Catch!',
  'One chilly delivery!',
  'Duck! Too late!',
  'For the glory of mittens!',
  'A little snow for you!',
  'Snowball express!',
  'Heads up, friend!',
  'That one had a spin!',
];
const replies = [
  'Right down my collar!',
  'Oh, you’re on!',
  'Ha! My turn!',
  'I’ll get you back!',
  'Cold ears! Cold ears!',
  'Good throw!',
  'My scarf saved me!',
  'Brrr! Well played!',
  'You got me!',
  'Truce until tea?',
  'More snow, please!',
];
const building = [
  'He needs a scarf.',
  'A carrot for a nose!',
  'I’ll call her Flurry.',
  'That’s a very fine hat!',
  'Meet Captain Snow!',
  'Keep smiling, little one!',
];
const angels = [
  'Look at my wings!',
  'Fresh snow is the best.',
  'I can see the whole sky!',
  'Let’s make another!',
  'Cold back, warm heart!',
];
export const rides = { slide: 6, swing: 7, seesaw: 7, hopscotch: 6.8 };
export const snowyPlay = { snowman: 5.5, angel: 5.8, throw: 3.1 };
const lines = (list, i) => list[i % list.length];

function snowFriend(scene, x, z, c) {
  const root = new T.Group();
  root.name = 'Snow friend';
  scene.add(root);
  root.position.set(x, 0.09, z);
  const stages = [];
  for (let i = 0; i < 4; i++) {
    const part = detail(root, (a) => {
      const ball = (col, x, y, z, d) => a('stone', col, x, y, z, d, d, d);
      if (i < 3) ball(i ? snow : 0xe3f5fc, 0, 0, 0, [0.89, 0.722, 0.614][i]);
      if (i === 1) {
        for (const s of [-1, 1]) {
          a('box', 0x704230, s * 0.513, 0.138, 0, 0.047, 0.571, 0.059, -s * 0.978);
          a('box', 0x704230, s * 0.611, 0.266, 0, 0.043, 0.212, 0.049, s * 0.1);
        }
        for (const y of [-0.152, 0.025, 0.194]) ball(dark, 0, y, 0.348, 0.058);
      }
      if (i === 2) {
        for (const s of [-1, 1]) ball(dark, s * 0.114, 0.044, 0.278, 0.062);
        a('cone', carrot, 0, -0.026, 0.381, 0.107, 0.259, 0.109, 0, 0, PI / 2);
        for (let j = -2; j <= 2; j++) ball(dark, j * 0.048, -0.135 + 0.012 * j * j, 0.277, 0.035);
      }
      if (i === 3) {
        a('drum', c, 0, -0.27, 0, 0.571, 0.14, 0.571);
        a('box', c, 0.135, -0.465, 0.305, 0.143, 0.414, 0.082, 0.166);
        a('box', 0xffd054, 0.159, -0.604, 0.307, 0.146, 0.043, 0.087, 0.166);
        a('drum', dark, 0, 0.205, 0, 0.695, 0.067, 0.695);
        a('drum', dark, 0, 0.353, 0, 0.474, 0.29, 0.475);
        a('drum', c, 0, 0.301, 0, 0.485, 0.099, 0.485);
        for (const s of [-1, 1])
          a('gem', 0x39845c, 0.169 + s * 0.054, 0.344, 0.187, 0.076, 0.243, 0.077, -s * 0.73);
        ball(0xe33538, 0.176, 0.286, 0.21, 0.098);
      }
    });
    stages.push(part);
  }
  function build(progress) {
    root.visible = progress > 0;
    stages.forEach((m, i) => {
      const f = ease(progress, i * 0.234, 0.235 + i * 0.234);
      m.visible = f > 0;
      m.scale.setScalar(0.01 + 0.99 * ease(f, 0, 0.52));
      const lift = ease(f, 0.17, 0.89);
      m.position.set(
        (i % 2 ? 1 : -1) * 0.464 * (1 - lift),
        lerp(0.214, [0.422, 0.989, 1.504, 1.504][i], lift) + 0.166 * sin(PI * lift),
        -0.475 * (1 - lift),
      );
      m.rotation.x = (1 - lift) * -PI;
    });
  }
  build(0);
  return { root, build };
}

function angelPrint(scene, x, z) {
  const mark = detail(scene, (a) => {
    const c = 0xa2c7dd;
    a('drum', c, 0, 0, 0.18, 0.681, 0.013, 1.196);
    a('drum', c, 0, 0.001, -0.625, 0.72, 0.014, 0.682);
    for (const s of [-1, 1])
      for (let j = 0; j < 10; j++) {
        const f = j / 9;
        const a1 = 0.52 + f * 1.931;
        a('drum', c, s * 0.833 * sin(a1), 0.002, -0.119 + 0.65 * cos(a1), 0.274, 0.018, 0.817, 0, s * a1);
        a('drum', c, s * (0.161 + 0.31 * f), 0.003, 0.873, 0.242, 0.02, 0.888, 0, s * 0.555 * f);
      }
  });
  mark.position.set(x, 0.105, z);
  mark.visible = false;
  return mark;
}

// The player's torso is offset from the soles, the villagers pivot at the hip.
function angel(h, p, mark) {
  const lie = ease(p, 0.033, 0.231) - ease(p, 0.806, 0.965);
  const wings = 0.5 - 0.5 * cos(6 * PI * ease(p, 0.211, 0.816));
  const pivot = h.hips || h.step;
  const scale = h.hips ? 0.86 : 1;
  pivot.rotation.x = -PI * 0.5 * lie;
  pivot.position.y = (h.hips ? 0.62 : 0) + lie * (h.hips ? -0.317 : 0.407);
  pivot.position.z = lie * (h.hips ? 0.55 : 1.27);
  const tuck = sin(PI * lie);
  (h.torso || h.torsoGroup).rotation.set(0.44 * tuck, 0, 0);
  (h.head || h.headGroup).rotation.set(0.31 * tuck, 0, 0);
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'left' : 'right';
    h[side + 'Leg'].rotation.set(-tuck * 0.84, 0, s * (0.096 + 0.522 * wings));
    h[side + 'Knee'].rotation.x = tuck * 1.44;
    (h[side] || h[side + 'ArmPivot']).rotation.set(-tuck * 0.65, 0, s * (0.09 + 0.517 * lie + 1.795 * wings));
  }
  if (mark) {
    mark.visible = p > 0.194;
    mark.scale.set(scale * ease(p, 0.167, 0.302), 1, scale);
  }
}

function scoop(h, p, throwing) {
  const u = throwing ? p : (Math.min(0.999, p / 0.936) * 4) % 1;
  const bend = sin(PI * ease(u, 0, 0.524));
  const lift = ease(u, 0.225, 0.494) - ease(u, 0.703, 1);
  const toss = throwing ? ease(u, 0.433, 0.55) - ease(u, 0.618, 0.959) : 0;
  const spine = h.torso || h.torsoGroup;
  spine.rotation.set(
    0.82 * bend + 0.27 * toss - 0.131 * lift,
    throwing ? 0.43 * lift - 0.867 * toss : 0,
    0.062 * bend,
  );
  (h.head || h.headGroup).rotation.set(0.17 * bend, -spine.rotation.y * 0.58, 0);
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'left' : 'right';
    h[side + 'Leg'].rotation.x = -0.121 - 0.953 * bend;
    h[side + 'Knee'].rotation.x = 0.24 + 1.86 * bend;
    if (h.hips) {
      h.hips.position.y = 0.62 - 0.329 * bend;
      h[side].rotation.set(
        -0.335 - 0.285 * bend - 1.21 * lift - (s === 1 ? 0.9 * (lift - toss) : 0),
        0,
        s * (0.103 + 0.339 * lift),
      );
    } else {
      h.step.position.y = -0.376 * bend;
      const arm = throwing && s === 1;
      const y = 1.04 + 0.19 * lift - 0.84 * bend + (arm ? 0.534 * lift : !throwing ? 0.418 * p * lift : 0);
      reach(
        h,
        side,
        s * (0.306 - 0.113 * lift + (arm ? 0.297 * lift : 0)),
        y,
        0.434 + 0.291 * bend + (arm ? -0.6 * lift + 0.72 * toss : 0.152 * lift),
      );
    }
  }
}

function hand(h, out) {
  if (h.hips) return h.right.localToWorld(out.set(0, -0.46, 0));
  return h.rightWrist.getWorldPosition(out);
}
function snowball(scene) {
  const mesh = detail(scene, (a) => a('stone', snow, 0, 0, 0, 0.24, 0.24, 0.24));
  mesh.visible = false;
  return mesh;
}
const yard = point(-12.88, 11.28),
  left = point(-15.19, 10.71),
  right = point(-10.51, 11.49);
const stations = {
  snowman: point(-13.72, 10.87),
  angel: point(-12.237, 11.495),
  throw: point(-14.377, 12.857),
};
export class SnowDay {
  constructor(sc) {
    this.sc = sc;

    this.turn = 0;
    this.active = [];
    this.lastReceive = -Infinity;
    this.pool = Array.from({ length: 9 }, () => snowball(sc.scene));
    this.balls = [snowball(sc.scene), snowball(sc.scene), snowball(sc.scene)];
    this.field = detail(sc.scene, (a) => {
      a('drum', 0xe2f6ff, 0, 0, 0, 6.35, 0.046, 4.96);
      for (let j = 0; j < 28; j++) {
        const angle = (j * 2 * PI) / 28;
        a(
          'stone',
          j % 2 ? snow : 0xd3eafa,
          3.021 * sin(angle),
          0.015,
          2.272 * cos(angle),
          0.772,
          0.123 + 0.116 * sin(j) ** 2,
          0.634,
        );
      }
    });
    this.field.position.copy(yard).setY(0.067);
    this.field.name = 'Snowdrop Meadow';
    this.field.userData.interact = { play: 'meadow', label: 'Snowdrop Meadow', sub: 'Play in the snow' };
    sc.world.interactables.push(this.field);
    this.people = [
      snowFriend(sc.scene, -13.72, 11.87, 0xc6284e),
      snowFriend(sc.scene, -12.437, 10.05, 0x137b78),
    ];
    this.people[0].root.rotation.y = -0.337;
    this.people[1].root.rotation.y = 0.33;
    this.marks = [angelPrint(sc.scene, -12.237, 11.495), angelPrint(sc.scene, -11.842, 11.554)];
    this.actors = [
      ['firemaking', left, 1.469],
      ['cooking', right, -1.672],
      ['thieving', point(-12.437, 9.235), 0],
      ['fishing', point(-11.842, 11.554), 0],
    ];
    this.ages = [0, 0, 0, 0];
    this.field.visible = false;
  }
  say(char, text) {
    if (!char || this.sc.login) return;
    const sc = this.sc;
    if (!sc.messages.has(char)) sc.messages.set(char, new SpeechBubble(sc.scene));
    const bubble = sc.messages.get(char);
    bubble.heightOffset = char.hips ? 2.41 : 2.961;
    bubble.show(
      char.root,
      char === sc.hero ? 'You' : char.head?.userData.interact?.label || 'Friend',
      text,
      2.534,
    );
  }
  start(id, peerId) {
    const peer = this.sc.remotePlayers.get(peerId);
    const stand = stations[id].clone();
    let look = stand.clone().add(v(0, 0, 1));
    let target = look.clone().setY(0.953),
      offset = v(-3.11, 3.383, 3.54);
    if (id === 'angel') {
      target = stand.clone().setY(0.25);
      offset = v(0.28, 6.53, 1.8);
    }
    if (id === 'throw') {
      if (peer) {
        look.copy(peer.char.root.position);
        if (Math.hypot(look.x, look.z) <= 32) {
          stand.copy(nearbyStand(this.sc.world, look.clone().add(v(-2.85, 0, 1.687))));
          if (stand.distanceTo(look) < 1.5)
            stand.copy(nearbyStand(this.sc.world, look.clone().add(v(2.436, 0, -1.637))));
        }
      } else look.copy(right);
      target
        .subVectors(look, stand)
        .clampLength(0, 3.5)
        .multiplyScalar(0.5)
        .add(stand)
        .setY(1.16 + stand.y);
      offset.set(-2.81, 5.392, 4.853);
    }
    return { stand, look, shot: { target, pos: target.clone().add(offset) } };
  }
  throw(from, to, origin, caption = true) {
    const ball = this.pool.pop();
    if (!ball) return;
    ball.visible = true;
    const start = origin?.clone() || from.root.getWorldPosition(v(0, 0, 0)).add(v(0, 1.34, 0));
    const goal = to.root.getWorldPosition(v(0, 0, 0)).add(v(0, 1.333, 0));
    ball.position.copy(start);
    this.active.push({ ball, age: 0, start, goal, to, caption });
    if (caption) this.say(from, lines(calls, this.turn++));
  }
  incoming(peerId) {
    const from = this.sc.remotePlayers.get(peerId)?.char;
    if (!from || this.sc.login || this.sc.elapsedTime < this.lastReceive + 0.71) return;
    this.lastReceive = this.sc.elapsedTime;
    this.throw(from, this.sc.hero, null, false);
    this.sc.showPeerChat(peerId, 'Got you! Ha ha!');
  }
  perform(cue, p) {
    const h = this.sc.hero;
    if (cue.play === 'angel') angel(h, p, this.marks[0]);
    else {
      const toss = cue.play === 'throw';
      scoop(h, p, toss);
      if (!toss) this.people[0].build(p);
      else {
        const b = this.balls[2];
        b.visible = p > 0.215 && !cue.released;
        if (b.visible) hand(h, b.position);
        if (p >= 0.55 && !cue.released) {
          cue.released = true;
          b.visible = false;
          const to = this.sc.remotePlayers.get(cue.peerId)?.char || this.sc.world.residents.get('cooking');
          this.throw(h, to, hand(h, b.position));
          if (cue.peerId) this.send?.(cue.peerId);
        }
      }
    }
    if (cue.play !== 'throw' && p > 0.84 && !cue.cheered) {
      this.say(h, lines(cue.play === 'angel' ? angels : building, this.turn++));
      cue.cheered = true;
      this.sc.effects.spawnBurst(h.root.position, snow, 14, 2);
    }
  }
  remote(h, id, p) {
    if (!Object.hasOwn(snowyPlay, id)) return;
    if (id === 'angel') angel(h, p);
    else {
      scoop(h, p, id === 'throw');
      if (id === 'snowman' && this.sc.cue?.play !== 'snowman') this.people[0].build(p);
    }
  }
  end(cue) {
    this.balls[2].visible = false;
    if (cue.play === 'snowman' && cue.elapsed < cue.duration) this.people[0].build(0);
  }
  update(t, dt, e) {
    const sc = this.sc,
      cue = sc.cue,
      playing = Object.hasOwn(snowyPlay, cue?.play);
    const angelRig = sc.world.residents.get('fishing');
    if (angelRig) angelRig.hips.position.z = 0;
    const active = !sc.login && (e.snow > 0.16 || playing) && !(e.storm > 0.2);
    this.field.visible = active;
    this.balls[0].visible = this.balls[1].visible = false;
    if (!active) {
      this.ages.fill(0);
      for (const m of this.marks) m.visible = false;
      for (const o of this.people) o.build(0);
    } else {
      for (const [i, [skill, dest, yaw]] of this.actors.entries()) {
        if (i === 3 && (cue?.play === 'angel' || this.marks[0].visible)) {
          this.ages[i] = 0;
          this.marks[1].visible = false;
          continue;
        }
        const visitor = sc.world.residents.get(skill);
        if (!sc.world.storm.excursion(skill, dest, yaw)) {
          this.ages[i] = 0;
          continue;
        }
        const clock = (this.ages[i] += dt);
        if (i === 2) {
          const p = Math.min(1, clock / 6.5);
          if (p < 1) scoop(visitor, p, false);
          this.people[1].build(p);
          if (clock >= 5.96 && clock - dt < 5.96) this.say(visitor, lines(building, this.turn++));
          if (clock > 36) this.ages[i] = 0;
        } else if (i === 3) {
          const p = clock % 18;
          if (p < 6.5) angel(visitor, p / 6.5, this.marks[1]);
          else visitor.hips.position.z = 0;
          if (p >= 5.7 && p - dt < 5.7) this.say(visitor, lines(angels, this.turn++));
        } else {
          const stage = (t + i * 3.7) % 7.4;
          if (stage >= 2.327) continue;
          const other = sc.world.residents.get(this.actors[1 - i][0]);
          const candidates = [sc.hero, ...Array.from(sc.remotePlayers.values(), (o) => o.char)].filter(
            (h) => h.root.position.distanceToSquared(dest) < 34,
          );
          const to =
            candidates.length && (this.turn % 3 === 2 || cue?.play === 'throw')
              ? candidates[Math.floor(this.turn / 3) % candidates.length]
              : other;
          if (to === other && this.ages[1 - i] === 0) continue;
          const aim = to.root.getWorldPosition(this.balls[i].position);
          visitor.root.rotation.y = Math.atan2(aim.x - dest.x, aim.z - dest.z);
          scoop(visitor, stage / 2.327, true);
          const ball = this.balls[i];
          hand(visitor, ball.position);
          ball.visible = stage > 0.42 && stage < 1.28;
          if (stage >= 1.28 && stage - dt < 1.28) this.throw(visitor, to, ball.position);
        }
      }
    }
    for (let i = this.active.length - 1; i >= 0; i--) {
      const shot = this.active[i],
        { ball, start, goal, to } = shot;
      const q = Math.min(1, (shot.age += dt) / 0.695);
      if (to.root.parent) to.root.getWorldPosition(goal).y += 1.253;
      ball.position.lerpVectors(start, goal, q);
      ball.position.y += 1.241 * 4 * q * (1 - q);
      if (q >= 1) {
        sc.effects.spawnBurst(goal, snow, 15, 2.1);
        this.onLand?.();
        if (to.root.parent && (!playing || cue.play !== 'angel')) this.say(to, lines(replies, this.turn));
        ball.visible = false;
        this.active.splice(i, 1);
        this.pool.push(ball);
      }
    }
  }
}
