import * as T from 'three';
import { CharacterBuilder } from './CharacterBuilder.js';
import { pose, moves } from '../ui/Social.js';
import { piece } from '../ui/Tabletop.js';
import { disposeArt } from '../ui/Turntable.js';

function box(parent, color, x, y, z, w, h, d) {
  const part = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.22 }),
  );
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

// The public stage uses its own rigs. Neither participant leaves an active job.
class Stage {
  constructor(sc, ids, users, match, slot) {
    this.ids = ids;
    this.slot = slot;
    this.kind = match.kind;
    this.group = new T.Group();
    sc.scene.add(this.group);
    const lane = slot % 2 ? (slot + 1) / 2 : -slot / 2;
    // Leave clearance for the smith's bench on the east side of the plaza.
    this.group.position.set(lane * 6.1 - 0.42, slot ? 3.8 : 0.32, 4.6);
    this.group.scale.setScalar(0.82);
    this.center = this.group.position.clone().add(new T.Vector3(0, 1.1, 0));
    const dance = this.kind === 'dance';
    box(this.group, 0x603725, 0, -0.17, 0, 5.9, 0.27, 3.35);
    box(this.group, 0xe8ad52, 0, -0.04, 0, 5.82, 0.065, 3.28);
    box(this.group, 0x145048, 0, -0.015, 0, 5.68, 0.04, 3.14);
    this.people = users.map((user, i) => {
      const h = new CharacterBuilder(this.group);
      h.syncAppearance(user.equipment || {}, null, user.toolColors || {}, user.combatStyle);
      h.handItemGroup.visible = h.shieldGroup.visible = false;
      const side = i ? 1 : -1;
      h.root.position.set(side * (dance ? 1.43 : 1.99), 0.07, 0);
      h.targetPos.copy(h.root.position);
      h.lookTarget.set(0, 0.07, dance ? 5 : 0);
      h.nameSprite.scale.multiplyScalar(0.73);
      const local = ids[i] === sc.localPeerId;
      h.updateNameplate({
        name: user.name || user.playerName || 'Friend',
        activity: dance
          ? 'Dance-off'
          : this.kind === 'grid'
            ? i
              ? 'Noughts · O'
              : 'Crosses · X'
            : 'Rock paper scissors',
        hp: user.hp ?? user.playerHp,
        maxHp: user.maxHp,
        combatLvl: user.combatLvl,
        isLocal: local,
      });
      const pad = new T.Mesh(
        new T.CylinderGeometry(dance ? 1.12 : 0.75, dance ? 1.15 : 0.78, 0.07, 24),
        new T.MeshStandardMaterial({ color: i ? 0xa53c47 : 0x22816d }),
      );
      pad.position.x = h.root.position.x;
      this.group.add(pad);
      h.pad = pad;
      return h;
    });
    if (!dance) {
      box(this.group, 0x603725, 0, 0.53, 0, 0.75, 1.05, 0.75);
      box(this.group, 0xde9e46, 0, 1, 0, 2.67, 0.18, 2.67);
      box(this.group, 0x0c4544, 0, 1.1, 0, 2.56, 0.04, 2.56);
      if (this.kind === 'grid')
        for (const k of [-0.4, 0.4]) {
          box(this.group, 0xf0c263, k, 1.13, 0, 0.035, 0.03, 2.37);
          box(this.group, 0xf0c263, 0, 1.13, k, 2.37, 0.03, 0.035);
        }
      this.tokens = new Map();
    }
  }
  token(index, value, x, z, time) {
    if (this.tokens.has(index)) return;
    const model = piece(value);
    this.group.add(model);
    model.position.set(x, 1.22, z);
    this.tokens.set(index, { model, time });
  }
  draw(m, t, dt) {
    const dance = this.kind === 'dance';
    if (!dance) {
      if (this.kind === 'grid' && Array.isArray(m.cells)) {
        for (let i = 0; i < 9; i++)
          if (['X', 'O'].includes(m.cells[i]))
            this.token(i, m.cells[i], ((i % 3) - 1) * 0.8, (Math.floor(i / 3) - 1) * 0.8, t);
      }
      if (
        this.kind === 'rps' &&
        Array.isArray(m.choices) &&
        m.choices.length === 2 &&
        m.choices.every((v) => [0, 1, 2].includes(v))
      )
        m.choices.forEach((v, i) => this.token(i, v, i ? 0.59 : -0.59, 0, t));
      for (const { model, time } of this.tokens.values()) {
        const drop = Math.max(0, 1 - (t - time) * 3);
        model.scale.setScalar((this.kind === 'grid' ? 0.69 : 0.98) * (1 - 0.55 * drop));
        model.position.y = (this.kind === 'grid' ? 1.23 : 1.65) + drop * 0.62;
        model.rotation.x = (this.kind === 'grid' ? -1.45 : -0.76) + drop;
        model.userData.arms?.forEach(
          (arm, i) => (arm.rotation.z = (i ? 1 : -1) * (0.54 + 0.14 * Math.sin(8 * t))),
        );
      }
    }
    this.people.forEach((h, i) => {
      const won = m.done && (m.winner === this.ids[i] || m.result === (i ? 'loss' : 'win'));
      const current = this.kind === 'grid' && m.turn === (i ? 'O' : 'X');
      h.pad.material.emissive.setHex(won ? 0xde9527 : current ? 0x796222 : 0);
      if (dance || m.done) {
        const move = i ? m.theirs : m.move;
        pose(
          h,
          t,
          won
            ? 'hop'
            : m.done
              ? 'wave'
              : moves.includes(move)
                ? move
                : moves[Math.floor(t / 2) % moves.length],
          won,
        );
      } else {
        h.update(t, dt);
        h.root.rotation.y = (i ? -1 : 1) * 1.36;
        h.headGroup.rotation.x = 0.27;
        h.rightArmPivot.rotation.x = (current ? 0.92 : 0.46) + 0.25 * Math.sin(6 * t);
        h.rightElbow.rotation.x = 0.68 + 0.28 * Math.cos(6 * t);
        h.torsoGroup.rotation.x = 0.12 + 0.08 * Math.sin(6 * t);
      }
    });
  }
  dispose() {
    for (const h of this.people) h.dispose();
    this.group.removeFromParent();
    disposeArt(this.group);
  }
}

export class WorldGames {
  constructor(sc) {
    this.sc = sc;
    this.stages = new Map();
    this.byPeer = new Map();
  }
  target(id) {
    return this.byPeer.get(id)?.center ?? null;
  }
  pick(raycaster) {
    const hits = [];
    for (const stage of this.stages.values()) {
      const hit = raycaster.intersectObject(stage.group, true)[0];
      if (hit) hits.push({ distance: hit.distance, id: stage.ids.find((id) => id !== this.sc.localPeerId) });
    }
    return hits.sort((a, b) => a.distance - b.distance)[0]?.id;
  }
  renderMatch(center) {
    const { hero, remotePlayers, renderer, scene, camera } = this.sc;
    const hidden = [];
    // Only hide nearby field rigs for the spectator's draw call.
    const hide = ({ root }) => {
      if (root.visible && root.position.distanceToSquared(center) < 49) {
        hidden.push(root);
        root.visible = false;
      }
    };
    hide(hero);
    for (const entry of remotePlayers.values()) hide(entry.char);
    try {
      renderer.render(scene, camera);
    } finally {
      for (const root of hidden) root.visible = true;
    }
  }
  update(dt) {
    const sc = this.sc,
      local = sc.localPeerId;
    const own = sc.social?.snapshot();
    const live = new Set();
    this.byPeer.clear();
    const visit = (id, m, age) => {
      if (sc.login || !m?.host || !['dance', 'grid', 'rps'].includes(m.kind) || id === m.peer) return;
      const other = m.peer === local ? own : sc.remotePlayers.get(m.peer)?.data.match;
      if (
        !other ||
        other.id !== m.id ||
        other.peer !== id ||
        other.kind !== m.kind ||
        other.round !== m.round
      )
        return;
      const key = JSON.stringify([id, m.peer, m.id, m.round, m.kind]);
      live.add(key);
      let stage = this.stages.get(key);
      if (!stage) {
        const ids = [id, m.peer];
        const users = ids.map((pid) => (pid === local ? sc.account : sc.remotePlayers.get(pid)?.data));
        if (!users.every(Boolean)) return;
        let slot = 0;
        while ([...this.stages.values()].some((s) => s.slot === slot && !s.ids.includes(id))) slot++;
        stage = new Stage(sc, ids, users, m, slot);
        this.stages.set(key, stage);
      }
      for (const pid of stage.ids) this.byPeer.set(pid, stage);
      stage.draw(m, Number.isFinite(m.elapsed) ? Math.max(0, m.elapsed + age) : sc.elapsedTime, dt);
    };
    visit(local, own, 0);
    for (const [id, e] of sc.remotePlayers)
      visit(id, e.data.match, Math.min(0.45, sc.elapsedTime - e.received));
    for (const [key, stage] of this.stages)
      if (!live.has(key)) {
        stage.dispose();
        this.stages.delete(key);
      }
  }
}
