import { weatherLines } from '../data/VillageWeatherLines.js';
import { Vector3, MathUtils } from 'three';
import { villagers, exchanges } from '../data/VillageDialogue.js';
import { SpeechBubble } from './SpeechBubble.js';

export class VillageChat {
  constructor(scene, sound) {
    this.scene = scene;
    this.sound = sound;
    this.cast = scene.world.residents;
    this.bubble = new SpeechBubble(scene.scene);
    this.point = new Vector3();
    this.last = new Map();
    this.visitDay = new Map();
    this.time = 0;
    this.next = 3;
    this.reward = 0;
    this.auth = document.getElementById('auth-overlay');
    this.modal = document.getElementById('modal-overlay');
    for (const rig of this.cast.values()) rig.pos = new Vector3();
  }

  visit(skill) {
    if (this.visitSkill !== skill || this.time >= this.nextVisit) {
      this.visitSkill = skill;
      this.nextVisit = this.time + 2;
      this.request = this.cast.has(skill) ? { skill, kind: 'greeting', until: this.time + 4 } : null;
      this.reply = null;
    }
  }

  success(skill) {
    if (this.cast.has(skill) && this.time >= this.reward && !this.request && !this.reply) {
      this.request = { skill, kind: 'success', until: this.time + 3 };
    }
  }

  pick(lines) {
    const previous = this.last.get(lines);
    let i = Math.floor(Math.random() * lines.length);
    if (i === previous) i = (i + 1) % lines.length;
    this.last.set(lines, i);
    return lines[i];
  }

  say(skill, text, listener) {
    const rig = this.cast.get(skill);
    const duration = 2.2 + text.length * (this.sound.readAloud ? 0.069 : 0.049);
    this.speaker = rig;
    this.listener = listener;
    this.start = this.time;
    this.bubble.show(rig.root, villagers[skill].name, text, duration);
    this.sound.speak(skill, text, MathUtils.clamp(rig.screen, -0.8, 0.8));
    this.next = this.time + duration + 8 + Math.random() * 7;
  }

  // Turn heads toward a conversation partner without changing the walking route.
  face(rig, target, amount, speaking) {
    const yaw = Math.atan2(target.x - rig.pos.x, target.z - rig.pos.z) - rig.root.rotation.y;
    const look = MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -1, 1);
    rig.head.rotation.y += amount * (look * 0.68 - rig.head.rotation.y);
    rig.torso.rotation.y += look * amount * 0.24;
    rig.head.rotation.x +=
      amount * (speaking ? 0.082 * Math.sin(this.time * 12) : 0.056 * Math.sin(this.time * 5));
    if (speaking) rig.left.rotation.z -= amount * 0.24;
  }

  update(dt) {
    const { camera, hero, environment, chatBounds } = this.scene;
    if (
      document.hidden ||
      !this.auth.classList.contains('hidden') ||
      !this.modal.classList.contains('hidden')
    ) {
      if (this.speaker) this.stop();
      this.reply = this.request = null;
      return;
    }
    this.time += dt;
    camera.updateMatrixWorld();
    const w = window.innerWidth;
    let closest = 3.6,
      nearby;
    for (const [skill, rig] of this.cast) {
      rig.root.getWorldPosition(rig.pos);
      const p = this.point.copy(rig.pos);
      p.y += 2.6;
      p.project(camera);
      rig.screen = p.x;
      const x = ((p.x + 1) * w) / 2;
      rig.visible =
        rig.root.visible &&
        !['fire','flood','shelter','excursion','return'].includes(rig.daily?.place) &&
        Math.abs(p.z) < 1 &&
        p.y > -0.93 &&
        p.y < 0.76 &&
        x > chatBounds.left + 12 &&
        x < chatBounds.right - 12;
      const d = rig.pos.distanceTo(hero.root.position);
      if (!hero.isMoving && d < closest && rig.visible) {
        closest = d;
        nearby = skill;
      }
    }

    if (this.neighbor && this.cast.get(this.neighbor).pos.distanceTo(hero.root.position) > 5.8) {
      if (!this.speaker && !this.request && !this.reply && this.time > this.next - 6)
        this.request = { skill: this.neighbor, kind: 'goodbye', until: this.time + 1 };
      this.neighbor = null;
    }
    if (nearby && !this.neighbor) {
      this.neighbor = nearby;
      if (!this.speaker && !this.request && !this.reply && this.time > this.next - 6) this.visit(nearby);
    }
    if (this.request?.until < this.time) this.request = null;
    if (
      this.speaker &&
      (!this.speaker.visible || (this.request?.kind === 'greeting' && this.time - this.start > 1.6))
    )
      this.stop();
    if (!this.speaker) {
      if (this.request && this.cast.get(this.request.skill).visible) {
        const { skill, kind } = this.request;
        this.request = null;
        this.reward = this.time + 14;
        this.say(skill, this.pick(villagers[skill][kind]));
      } else if (this.reply) {
        const { from, to, text } = this.reply;
        this.reply = null;
        if (this.cast.get(to).visible && this.cast.get(from).visible) this.say(to, text, this.cast.get(from));
      } else if (this.time >= this.next && !this.request) this.ambient(environment);
    }

    if (this.speaker) {
      const occupied = [];
      if (hero.nameSprite?.visible) {
        const pt = hero.nameSprite.getWorldPosition(this.point);
        const distance = -pt.applyMatrix4(camera.matrixWorldInverse).z;
        pt.applyMatrix4(camera.projectionMatrix);
        if (distance > 0 && Math.abs(pt.x) < 1 && Math.abs(pt.y) < 1) {
          const pixels = (window.innerHeight * camera.projectionMatrix.elements[5]) / (2 * distance);
          occupied.push({
            x: ((1 + pt.x) * w) / 2,
            y: ((1 - pt.y) * window.innerHeight) / 2,
            halfWidth: 1.5 * pixels,
            halfHeight: 0.5 * pixels,
          });
        }
      }
      this.bubble.update(dt, camera, chatBounds, occupied);
      const amount = Math.max(0, Math.min(1, (this.time - this.start) * 4, this.bubble.remaining * 3));
      this.face(this.speaker, this.listener?.pos || hero.root.position, amount, true);
      if (this.listener) this.face(this.listener, this.speaker.pos, amount, false);
      if (!this.bubble.root) this.stop();
    }
  }

  stop() {
    this.bubble.hide();
    this.sound.stopSpeech();
    this.listener = this.speaker = null;
  }

  ambient(env) {
    this.next = this.time + 3;
    if (this.scene.combat) return;
    const visible = (skill) => this.cast.get(skill).visible;
    const visiting = [...this.cast].filter(
      ([key, r]) =>
        visible(key) &&
        r.daily?.place === 'visit' &&
        r.daily.guest &&
        this.visitDay.get(key) !== env.day &&
        visible(r.home.partner),
    );
    if (visiting.length) {
      const [from, r] = visiting[Math.floor(Math.random() * visiting.length)];
      const to = r.home.partner;
      this.visitDay.set(from, env.day);
      this.say(from, this.pick(weatherLines[from].visit), this.cast.get(to));
      this.reply = { from, to, text: this.pick(weatherLines[to].home) };
      return;
    }
    const pairs = exchanges.filter(
      ([a, b]) =>
        this.cast.get(a).daily?.place !== 'visit' &&
        this.cast.get(b).daily?.place !== 'visit' &&
        visible(a) &&
        visible(b) &&
        this.cast.get(a).pos.distanceTo(this.cast.get(b).pos) < 13,
    );
    if (pairs.length && (!this.lastPair || Math.random() < 0.63)) {
      const choices = pairs.filter((p) => p !== this.lastPair);
      const available = choices.length ? choices : pairs;
      this.lastPair = available[Math.floor(Math.random() * available.length)];
      const [from, to, line, text] = this.lastPair;
      this.say(from, line, this.cast.get(to));
      this.reply = { from, to, text };
      return;
    }
    const people = [...this.cast.keys()].filter(
      (key) => visible(key) && this.cast.get(key).daily?.place !== 'visit',
    );
    if (!people.length) return;
    const skill = people[Math.floor(Math.random() * people.length)];
    const extra =
      env.snow > 0.3
        ? 'snow'
        : env.mist > 0.4
          ? 'mist'
          : env.wind > 0.74
            ? 'wind'
            : this.cast.get(skill).daily?.place === 'porch'
              ? 'home'
              : null;
    if (extra && env.rain <= 0.25) return this.say(skill, this.pick(weatherLines[skill][extra]));
    const kind = env.rain > 0.25 ? 'rain' : env.night > 0.6 ? 'night' : 'work';
    this.say(skill, this.pick(villagers[skill][kind]));
  }
}
