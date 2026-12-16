import * as T from 'three';
import { CharacterBuilder } from '../scene/CharacterBuilder.js';
import { displayLight, disposeArt } from './Turntable.js';

const moves = ['step', 'spin', 'hop', 'wave'];
const { sin, cos, PI } = Math;

function pose(h, t, move, winner) {
  h.update(t, 0.016);
  const beat = t * PI * 2;
  const bounce = Math.abs(sin(beat));
  const wave = move === 'wave';
  const spin = move === 'spin';
  h.root.rotation.y = spin ? PI * 2 * T.MathUtils.smootherstep(t % 1, 0, 1) : 0.24 * sin(beat);
  h.step.position.set(0.13 * sin(beat), (winner || move === 'hop' ? 0.39 : 0.06) * bounce, 0);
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
    const kick = Math.max(0, s * sin(beat));
    leg.rotation.x = -0.81 * kick;
    knee.rotation.x = (move === 'hop' ? 1.13 : 0.44) * kick;
  }
}

// Use a separate stage so neither player is moved or loses their active job.
function stage(card, match, game, peer, mp, send) {
  const scene = new T.Scene();
  displayLight(scene);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(790, 400, false);
  const camera = new T.OrthographicCamera(-3.2, 3.2, 3.02, -0.22, 0.01, 24);
  camera.position.set(0, 2.66, 8);
  camera.lookAt(0, 1.35, 0);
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
      const mine = match.mine || moves[Math.floor(t / 2) % 4];
      for (const b of steps.children) b.setAttribute('aria-pressed', String(b.dataset.social === mine));
      actors.forEach((actor, i) => {
        const won = finish && (i === 0) === local;
        pose(
          actor,
          t,
          finish ? (won ? 'hop' : 'wave') : i ? match.theirs || moves[Math.floor(t / 2) % 4] : mine,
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
  #social-card progress{width:100%;accent-color:#ffbd55;height:6px}
  `;
  document.head.appendChild(style);
  document.body.appendChild(card);
  let active, timer;
  const snowy = () => sc.environment?.snow > 0.16 && !(sc.environment?.storm > 0.2);
  const ready = (peer) => !sc.login && sc.remotePlayers.has(peer);
  const canThrow = () => snowy() && !sc.cue && !sc.combat;
  function send(action, more = {}) {
    mp.sendDirect(active.peer, { type: 'isle_social', token: active.token, action, ...more });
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
    timer = setTimeout(reset, Math.max(0, deadline - Date.now()));
  }
  function display(text) {
    card.hidden = false;
    card.innerHTML = '<strong></strong><progress max="5000" value="5000"></progress>';
    card.querySelector('strong').textContent = text;
  }
  function invite(peer, kind) {
    if (!ready(peer) || active || !['snowball', 'dance'].includes(kind))
      return ui.showToast('Finish your current invitation first.', 'info');
    if (kind === 'snowball' && !canThrow())
      return ui.showToast('Wait for snow and finish your current action.', 'info');
    active = { peer, kind, token: crypto.getRandomValues(new Uint32Array(4)).join('-'), phase: 'sent' };
    until(Date.now() + 5000);
    send('invite', { kind, until: active.deadline });
    display('Waiting for ' + (sc.remotePlayers.get(peer).name || 'friend') + '…');
  }
  function startDance(start, winner) {
    active.phase = 'dance';
    active.start = start;
    active.winner = winner;
    until(start + 12000);
    active.stage = stage(card, active, game, sc.remotePlayers.get(active.peer), mp, send);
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
    if (active && now >= active.deadline) reset();
    if (action === 'invite') {
      if (
        active ||
        typeof token !== 'string' ||
        token.length > 64 ||
        !['dance', 'snowball'].includes(kind) ||
        !Number.isFinite(msg.until) ||
        msg.until <= now
      )
        return;
      active = { peer, kind, token, phase: 'received' };
      until(Math.min(now + 5000, msg.until));
      display(
        (sc.remotePlayers.get(peer).name || 'A friend') +
          (kind === 'dance' ? ' invites you to a dance-off!' : ' wants to toss you a snowball!'),
      );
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
        const winner = Math.random() < 0.5 ? mp.peerId : peer;
        send('begin', { start: now + 450, winner });
        startDance(now + 450, winner);
      }
    } else if (active.phase === 'accepted') {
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
      return reset();
    if (active.stage) active.stage.draw(Math.max(0, (now - active.start) / 1000));
    else if (!card.hidden) card.querySelector('progress').value = active.deadline - now;
  }
  return { invite, update };
}
