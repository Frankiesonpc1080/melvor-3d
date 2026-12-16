import { tabletop } from './Tabletop.js';
const invitations = {
  dance: 'a dance-off',
  grid: 'noughts and crosses',
  rps: 'rock paper scissors',
  snowball: 'a snowball toss',
};
import * as T from 'three';
import { CharacterBuilder } from '../scene/CharacterBuilder.js';
import { displayLight, disposeArt } from './Turntable.js';

export const moves = ['step', 'spin', 'hop', 'wave', 'disco', 'shuffle'];
const { sin, cos, PI } = Math;

export function pose(h, t, move, winner) {
  const dt = Math.min(0.1, Math.max(0, t - (h.lastDance ?? t)));
  h.lastDance = t;
  const joints = (h.danceJoints ??= [h.root, ...h.joints]);
  const old = (h.dancePose ??= joints.map((j) => j.quaternion.clone()));
  joints.forEach((j, i) => old[i].copy(j.quaternion));
  const previous = (h.danceStep ??= new T.Vector3()).copy(h.step.position);
  h.update(t, dt);
  const beat = t * PI * 2;
  const bounce = 0.5 - 0.5 * cos(beat * 2);
  const wave = move === 'wave';
  const spin = move === 'spin';
  const disco = move === 'disco',
    shuffle = move === 'shuffle';
  h.root.rotation.y = spin ? PI * 2 * T.MathUtils.smootherstep(t % 1, 0, 1) : 0.24 * sin(beat);
  h.step.position.set(
    (shuffle ? 0.32 : 0.13) * sin(beat),
    (winner || move === 'hop' ? 0.39 : 0.06) * bounce,
    0,
  );
  h.torsoGroup.rotation.z = 0.15 * sin(beat);
  h.headGroup.rotation.y = 0.32 * cos(beat);
  for (const s of [-1, 1]) {
    const arm = s < 0 ? h.leftArmPivot : h.rightArmPivot;
    const elbow = s < 0 ? h.leftElbow : h.rightElbow;
    const leg = s < 0 ? h.leftLeg : h.rightLeg;
    const knee = s < 0 ? h.leftKnee : h.rightKnee;
    arm.rotation.z = s * (winner ? 2.43 + 0.25 * bounce : spin ? 1.5 : wave ? 2.05 : 0.61 + 0.5 * bounce);
    arm.rotation.x = 0.42 * s * cos(beat);
    elbow.rotation.z = wave ? 0.78 * sin(beat * 2) : 0;
    if (disco) {
      arm.rotation.z = s * (1.52 + s * sin(beat) * 1.19);
      elbow.rotation.x = 0.45;
      h.torsoGroup.rotation.y = 0.42 * cos(beat);
    }
    if (shuffle) {
      arm.rotation.x = s * 0.85 * cos(beat);
      elbow.rotation.x = 0.86;
      leg.rotation.z = s * 0.33 * bounce;
    }
    const kick = Math.max(0, s * sin(beat));
    leg.rotation.x = -0.81 * kick;
    knee.rotation.x = (move === 'hop' ? 1.13 : 0.44) * kick;
  }
  const ease = dt ? 1 - Math.exp(-24 * dt) : 1;
  joints.forEach((j, i) => j.quaternion.slerp(old[i], 1 - ease));
  h.step.position.lerp(previous, 1 - ease);
}

// Use a separate stage so neither player is moved or loses their active job.
function stage(card, match, game, peer, mp, send) {
  const scene = new T.Scene();
  displayLight(scene);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(790, 400, false);
  const camera = new T.OrthographicCamera(-3.65, 3.65, 1.85, -1.85, 0.01, 24);
  camera.position.set(0, 2.66, 8);
  camera.lookAt(0, 1.48, 0);
  const actors = [game.state, peer.data].map((state, i) => {
    const actor = new CharacterBuilder(scene);
    actor.syncAppearance(state.equipment || {}, null, state.toolColors || {}, state.combatStyle);
    actor.handItemGroup.visible = actor.shieldGroup.visible = actor.nameSprite.visible = false;
    actor.root.position.set(i ? 1.42 : -1.42, 0, 0);
    actor.targetPos.copy(actor.root.position);
    const podium = new T.Mesh(
      new T.CylinderGeometry(1.06, 1.12, 0.16, 24),
      new T.MeshStandardMaterial({ color: i ? 0xad3c4d : 0x147768 }),
    );
    podium.position.set(actor.root.position.x, -0.08, 0);
    scene.add(podium);
    const trim = new T.Mesh(
      new T.TorusGeometry(1.04, 0.036, 6, 40),
      new T.MeshStandardMaterial({ color: 0xffbf57 }),
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.08;
    podium.add(trim);
    actor.podium = podium;
    return actor;
  });
  card.innerHTML =
    '<strong></strong><div style="display:grid;grid-template-columns:1fr 1fr"><span>You</span><span></span></div><div class="steps"></div>';
  card.querySelector('span:last-child').textContent = peer.name || 'Friend';
  const line = card.querySelector('strong');
  const steps = card.querySelector('.steps');
  steps.before(renderer.domElement);
  for (const id of moves) {
    const b = document.createElement('button');
    b.dataset.social = id;
    b.textContent = id[0].toUpperCase() + id.slice(1);
    b.onclick = () => {
      if (Date.now() >= match.start + 9000) return;
      match.mine = id;
      send('move', { move: id });
    };
    steps.appendChild(b);
  }
  return {
    draw(t) {
      const finish = t >= 9;
      const local = match.winner === mp.peerId;
      line.textContent = finish
        ? local
          ? 'You win!'
          : (peer.name || 'Friend') + ' wins!'
        : 'Dance-off · ' + Math.ceil(9 - t) + 's';
      steps.hidden = finish;
      const mine = match.mine || moves[Math.floor(t / 2) % moves.length];
      for (const b of steps.children) b.setAttribute('aria-pressed', String(b.dataset.social === mine));
      actors.forEach((actor, i) => {
        const won = finish && (i === 0) === local;
        pose(
          actor,
          t,
          finish
            ? won
              ? 'hop'
              : 'wave'
            : i
              ? match.theirs || moves[Math.floor(t / 2) % moves.length]
              : mine,
          won,
        );
        if (won) actor.podium.material.emissive.setHex(0xec9738);
      });
      renderer.render(scene, camera);
    },
    dispose() {
      disposeArt(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export function social(sc, game, ui, mp) {
  const card = document.createElement('aside');
  card.id = 'social-card';
  card.hidden = true;
  card.setAttribute('aria-label', 'Player invitations');
  const style = document.createElement('style');
  style.textContent = `
  #social-card{position:fixed;top:12%;left:50%;transform:translateX(-50%);width:min(94vw,413px);max-height:82dvh;overflow:auto;z-index:3000;background:radial-gradient(ellipse at center,#2c6256,#0a2933);color:#ffebbe;padding:15px;text-align:center;border:2px solid #f3c475;border-radius:18px;box-shadow:0 12px 36px #0d111c88;font:600 15px Georgia;box-sizing:border-box;overflow-wrap:anywhere}
  #social-card strong{display:block;margin:3px 0 10px;font-size:19px}
  #social-card button{background:#ffedbf;border:1px solid #ffcb73;color:#123b35;border-radius:8px;padding:8px;margin:3px;font:bold 14px Georgia;cursor:pointer}
  #social-card button:is(:hover,[aria-pressed=true]){background:#ffbd55}
  #social-card canvas{display:block;width:100%;height:auto}
  #social-card .table{position:relative;background:radial-gradient(#216554,#092f32);border-radius:14px;box-shadow:inset 0 0 0 2px #bf8e50;margin-bottom:8px}
  #social-card .squares{position:absolute;inset:5.88%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}
  #social-card .squares button{background:transparent;border:none;box-shadow:none}
  #social-card .squares button:enabled:hover{background:#ffbd5525}
  #social-card button:disabled{cursor:default}
  #social-card progress{width:100%;accent-color:#ffbd55;height:6px}
  `;
  document.head.appendChild(style);
  document.body.appendChild(card);
  let active, timer;
  const snowy = () => sc.environment?.snow > 0.16 && !(sc.environment?.storm > 0.2);
  const ready = (peer) => !sc.login && sc.remotePlayers.has(peer);
  const canThrow = () => snowy() && !sc.cue && !sc.combat;
  function send(action, more = {}) {
    mp.sendDirect(active.peer, {
      type: 'isle_social',
      token: active.token,
      round: active.round,
      action,
      ...more,
    });
  }
  function reset() {
    clearTimeout(timer);
    active?.stage?.dispose();
    active = null;
    card.hidden = true;
    card.replaceChildren();
  }
  function until(deadline) {
    clearTimeout(timer);
    active.deadline = deadline;
    timer = setTimeout(leave, Math.max(0, deadline - Date.now()));
  }
  function display(text) {
    card.hidden = false;
    card.innerHTML = '<strong></strong><progress max="5000" value="5000"></progress>';
    card.querySelector('strong').textContent = text;
  }
  function invite(peer, kind) {
    if (!ready(peer) || active || !Object.hasOwn(invitations, kind))
      return ui.showToast('Finish your current invitation first.', 'info');
    if (kind === 'snowball' && !canThrow())
      return ui.showToast('Wait for snow and finish your current action.', 'info');
    active = {
      peer,
      kind,
      token: crypto.getRandomValues(new Uint32Array(4)).join('-'),
      phase: 'sent',
      host: true,
      round: 1,
      id: crypto.randomUUID(),
    };
    until(Date.now() + 5000);
    send('invite', { kind, matchId: active.id, until: active.deadline });
    display('Waiting for ' + (sc.remotePlayers.get(peer).name || 'friend') + '…');
  }
  function leave() {
    if (active?.stage) send('leave');
    reset();
  }
  function snapshot() {
    if (!active?.stage) return null;
    const { peer, kind, id, round, host, start, winner, mine, theirs } = active;
    const elapsed = Math.max(0, (Date.now() - start) / 1000);
    const common = { peer, kind, id: id + '-' + round, round, host, elapsed };
    if (kind === 'dance') {
      const fallback = moves[Math.floor(elapsed / 2) % moves.length];
      const done = elapsed >= 9;
      return {
        ...common,
        done,
        winner: done ? winner : null,
        move: mine || fallback,
        theirs: theirs || fallback,
      };
    }
    const state = active.stage.snapshot();
    return {
      ...common,
      ...state,
      done: !!state.result,
      winner: state.result === 'win' ? mp.peerId : state.result === 'loss' ? peer : null,
    };
  }
  function restart(start, winner) {
    const { peer, kind, id, round, host, token } = active;
    active.stage.dispose();
    active = { peer, kind, id, round: round + 1, host: !host, token };
    if (kind === 'dance') startDance(start, winner);
    else startTable(!host);
  }
  function votes() {
    if (!active.again) return;
    active.again.disabled = !!active.requested;
    active.again.textContent = active.requested
      ? 'Waiting for rematch…'
      : active.offered
        ? 'Accept rematch'
        : 'Rematch';
    if (active.host && active.requested && active.offered) {
      const winner = Math.random() < 0.5 ? mp.peerId : active.peer;
      const start = Date.now() + 450;
      send('restart', { start, winner });
      restart(start, winner);
    }
  }
  function finish() {
    if (active.again) return;
    until(Date.now() + 12000);
    const again = (active.again = document.createElement('button'));
    again.dataset.social = 'rematch';
    again.onclick = () => {
      if (active?.again !== again || active.requested || Date.now() >= active.deadline) return;
      active.requested = true;
      send('rematch');
      votes();
    };
    card.querySelector('[data-social=leave]').before(again);
    votes();
  }
  function startTable(host) {
    active.phase = 'table';
    active.start = Date.now();
    until(active.start + 45000);
    card.hidden = false;
    active.stage = tabletop(card, active, host, send, until, leave, finish);
  }
  function startDance(start, winner) {
    card.hidden = false;
    active.phase = 'dance';
    active.start = start;
    active.winner = winner;
    until(start + 12000);
    active.stage = stage(card, active, game, sc.remotePlayers.get(active.peer), mp, send);
    const close = document.createElement('button');
    close.dataset.social = 'leave';
    close.textContent = 'Leave';
    close.onclick = leave;
    card.append(close);
    active.stage.draw(0);
  }
  sc.snowDay.send = (peer) => {
    if (
      active?.peer === peer &&
      active.phase === 'throw' &&
      active.token === sc.cue?.ticket &&
      Date.now() < active.deadline
    ) {
      send('land');
      reset();
    }
  };
  mp.on('peer_left', (peer) => {
    if (active?.peer === peer) reset();
  });
  mp.on('direct_message', (msg) => {
    if (msg.type !== 'isle_social' || !ready(msg.id)) return;
    const { id: peer, action, token, kind } = msg;
    const now = Date.now();
    if (active && now >= active.deadline) leave();
    if (action === 'invite') {
      if (
        active ||
        typeof token !== 'string' ||
        token.length > 64 ||
        !Object.hasOwn(invitations, kind) ||
        !Number.isFinite(msg.until) ||
        msg.until <= now
      )
        return;
      active = {
        peer,
        kind,
        token,
        phase: 'received',
        host: false,
        round: 1,
        id: typeof msg.matchId === 'string' && msg.matchId.length <= 64 ? msg.matchId : crypto.randomUUID(),
      };
      until(Math.min(now + 5000, msg.until));
      display((sc.remotePlayers.get(peer).name || 'A friend') + ' invites you to ' + invitations[kind] + '!');
      for (const choice of ['accept', 'decline']) {
        const b = document.createElement('button');
        b.dataset.social = choice;
        b.textContent = choice === 'accept' ? 'Accept' : 'Decline';
        b.onclick = () => {
          if (active?.token !== token || active.phase !== 'received') return;
          if (!ready(peer) || Date.now() >= active.deadline) return reset();
          send(choice);
          if (choice === 'decline') return reset();
          active.phase = 'accepted';
          card.hidden = true;
          until(Date.now() + 2200);
        };
        card.appendChild(b);
      }
      return;
    }
    if (!active || active.peer !== peer || active.token !== token) return;
    if ((msg.round ?? 1) !== active.round) return;
    if (active.stage) {
      if (action === 'leave') return reset();
      if (action === 'rematch') {
        active.offered = true;
        return votes();
      }
      if (
        action === 'restart' &&
        !active.host &&
        active.requested &&
        [mp.peerId, peer].includes(msg.winner) &&
        Number.isFinite(msg.start) &&
        Math.abs(msg.start - now) < 2400
      )
        return restart(msg.start, msg.winner);
    }
    if (active.phase === 'sent') {
      if (action === 'decline') return reset();
      if (action !== 'accept') return;
      if (active.kind === 'snowball') {
        if (!canThrow() || !sc.play('throw', game, peer)) return reset();
        active.phase = 'throw';
        sc.cue.ticket = token;
        card.hidden = true;
        until(now + 22000);
        send('launch');
      } else {
        if (active.kind !== 'dance') {
          send('table');
          return startTable(true);
        }
        const winner = Math.random() < 0.5 ? mp.peerId : peer;
        send('begin', { start: now + 450, winner });
        startDance(now + 450, winner);
      }
    } else if (active.phase === 'accepted') {
      if (action === 'table' && ['grid', 'rps'].includes(active.kind)) return startTable(false);
      if (action === 'launch' && active.kind === 'snowball') {
        active.phase = 'catch';
        until(now + 22000);
      } else if (
        action === 'begin' &&
        active.kind === 'dance' &&
        [peer, mp.peerId].includes(msg.winner) &&
        Number.isFinite(msg.start) &&
        Math.abs(msg.start - now) < 2400
      )
        startDance(msg.start, msg.winner);
    } else if (active.phase === 'table') {
      active.stage.receive(msg);
    } else if (active.phase === 'catch' && action === 'land') {
      sc.snowDay.incoming(peer);
      reset();
    } else if (active.phase === 'dance' && action === 'move' && moves.includes(msg.move))
      active.theirs = msg.move;
  });
  function update() {
    if (!active) return;
    const now = Date.now();
    if (
      !ready(active.peer) ||
      now >= active.deadline ||
      (active.phase === 'throw' && sc.cue?.ticket !== active.token)
    )
      return leave();
    if (active.stage) {
      const t = Math.max(0, (now - active.start) / 1000);
      active.stage.draw(t);
      if (active.phase === 'dance' && t >= 9) finish();
    } else if (!card.hidden) card.querySelector('progress').value = active.deadline - now;
  }
  return { invite, update, snapshot };
}
