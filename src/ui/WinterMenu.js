import * as T from 'three';
import { rides, snowyPlay } from '../scene/SnowDay.js';

const tones = [
  ['Holly', '#bb3d4c', 0xff3650, 523.25],
  ['Gold', '#a55b1c', 0xffcd21, 659.25],
  ['Pine', '#167066', 0x39ff99, 783.99],
  ['Frost', '#3a648e', 0x56ceff, 1046.5],
];
const icon = {
  snowman:
    '<circle cx="12" cy="16" r="5.8"/><circle cx="12" cy="7.5" r="4"/><path d="M6 5h12M9 5V2h6v3M2 11l5 4m15-4-5 4m-9-3h8m-3 0 1 4"/>',
  angel:
    '<path d="M12 21C8 20 2 16 2 8q8 1 10 8 2-7 10-8c0 8-6 12-10 13Z"/><ellipse cx="12" cy="4" rx="5" ry="2"/>',
  throw: '<circle cx="15" cy="10" r="6.8"/><path d="M12 9q0-2 2-2M7 11l-5 5m8-2-7 7m10-4-4 4"/>',
  slide: '<path d="M2 20h3c7 0 7-15 14-15h2v15M16 6v14m0-8h5m-5 4h5M3 16c5 0 7-14 14-14"/>',
  swing: '<path d="M2 22 5 3h14l3 19M9 4 7 16h9l-1-12M6 19h11"/>',
  seesaw: '<path d="M2 15 22 7M5 14 4 10m14-2-1-4M8 20l4-9 4 9ZM2 20h20"/>',
  hopscotch: '<path d="M8 3h8v6H8zM4 9h16v6H4zm4 6h8v6H8zm4-6v6"/>',
  tree: '<path d="m12 2 6 8h-3l5 7H4l5-7H6zm0 15v5M8 22h8"/>',
  bell: '<path d="M4 18c6-6-1-14 8-14s2 8 8 14H4zm6 2q2 4 4 0M12 4V2"/>',
};
const svg = (id) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icon[id] + '</svg>';
const tile = (k, label) => '<button data-pick="' + k + '">' + svg(k) + label + '</button>';

export function winterMenu(sc, game, ui, sound, mp) {
  const dialog = document.createElement('dialog');
  dialog.id = 'winter-play';
  dialog.setAttribute('aria-labelledby', 'snow-title');
  document.body.appendChild(dialog);
  let sequence = [],
    spot = 0,
    timers = [],
    weatherUntil = 0,
    forced = null;
  sc.snowDay.send = (peer) => mp.sendDirect(peer, { type: 'winter_snowball' });
  sc.snowDay.onLand = () => {
    if (sc.controls.target.distanceTo(sc.snowDay.field.position) < 14) sound.play('splash');
  };
  function clear() {
    sc.bellsOpen = false;
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    sc.keys.clear();
  }
  function frame(title, html, gameMode = false) {
    clear();
    dialog.classList.toggle('bells', gameMode);
    dialog.innerHTML =
      '<button aria-label="Close" data-pick="close" class="winter-close">×</button><h2 id="snow-title">' +
      title +
      '</h2>' +
      html;
    if (!dialog.open) dialog.showModal();
  }
  function open() {
    const rainy = sc.environment?.rain > 0.18;
    frame(
      'Winter on the isle',
      `
      <button class="tree-game" data-pick="tree">${svg('tree')}<span><b>Wish Tree bells</b><small>Listen, watch and play the tune back</small></span>›</button>
      <div class="winter-row small fair-quick"><button data-pick="fair">Frostfair</button><button data-pick="house">My home</button><button data-pick="pets">Pets</button></div>
      <h3>Foxglove Green</h3>
      <div class="winter-row">${tile('slide', 'Slide')}${tile('swing', 'Swing')}${tile('seesaw', 'Seesaw')}${tile('hopscotch', rainy ? 'Rain dance' : 'Hopscotch')}</div>
      <h3>Snowdrop Meadow</h3>
      <div class="winter-row">${tile('snowman', 'Build a snowman')}${tile('angel', 'Snow angel')}${tile('throw', 'Snowball')}</div>
      <label id="throw-to">Snowball partner<select id="snow-partner"><option value="">Village friends</option></select></label>
      <p>Take a break. Training resumes when you finish.</p>
      <h3>Camera</h3>
      <div class="winter-row small"><button data-pick="angle">Angle · V</button><button data-pick="film">Cinema · C</button><button data-pick="photo">Photo · P</button></div>
      <h3>Weather window</h3>
      <div class="winter-row small">${['Auto', 'Clear', 'Rain', 'Storm', 'Snow', 'Mist', 'Overcast'].map((kind) => '<button data-sky="' + kind + '" aria-pressed="' + ((forced || 'Auto') === kind) + '">' + kind + '</button>').join('')}</div>
      <p>Choose a local forecast for two minutes. Snow games bring a flurry. Pick Rain or Storm to watch the village crew.</p>`,
    );
    const select = dialog.querySelector('select');
    for (const [key, entry] of sc.remotePlayers) select.add(new Option(entry.name || 'Friend', key));
    select.parentElement.hidden = select.length === 1;
  }
  function look(pos, target) {
    sc.setFollow(false);
    sc.controls.minDistance = 3.4;
    sc.town.clear();
    sc.camFlight = { pos, target };
  }
  function forecast(kind, watch) {
    forced = kind === 'Auto' ? null : kind;
    weatherUntil = forced ? sc.elapsedTime + 120 : 0;
    sc.updateClimate.force(forced);
    if (!watch) return;
    if (kind === 'Rain' || kind === 'Storm') {
      const event = sc.world.storm.peek(kind === 'Storm' ? 'fire' : 'flood');
      look(event.eye.clone(), event.focus.clone());
    } else if (kind === 'Snow') {
      look(new T.Vector3(-15.56, 6.85, 16.982), new T.Vector3(-12.97, 0.98, 11.38));
    }
    ui.showToast(
      forced ? kind + ' · Automatic weather returns in 2 minutes.' : 'Back to the island forecast.',
      'info',
    );
  }
  function update() {
    if (weatherUntil && (sc.login || sc.elapsedTime >= weatherUntil)) {
      forced = null;
      weatherUntil = 0;
      if (!sc.login) sc.updateClimate.force(null);
    }
  }
  function ring(i) {
    const [, , color, hz] = tones[i];
    const btn = dialog.querySelector('[data-note="' + i + '"]');
    if (!btn) return;
    btn.classList.add('playing');
    timers.push(setTimeout(() => btn.classList.remove('playing'), 338));
    sc.treeLights.pulse(sc.elapsedTime, color);
    if (sound.muted || sound.ctx?.state !== 'running') return;
    const ctx = sound.ctx,
      now = ctx.currentTime;
    for (const [harmonic, gain] of [
      [1, 0.115],
      [2.006, 0.041],
      [3.02, 0.016],
    ]) {
      const oscillator = ctx.createOscillator(),
        level = ctx.createGain();
      oscillator.frequency.value = harmonic * hz;
      level.gain.setValueAtTime(0.00001, now);
      level.gain.exponentialRampToValueAtTime(gain, now + 0.012);
      level.gain.exponentialRampToValueAtTime(0.00001, now + 0.84);
      oscillator.connect(level).connect(sound.buses.effects);
      oscillator.start();
      oscillator.stop(now + 0.86);
    }
  }
  function perform() {
    clear();
    sc.bellsOpen = true;
    const buttons = dialog.querySelectorAll('[data-note]');
    const line = dialog.querySelector('output');
    line.textContent = 'Watch the lights · Round ' + (sequence.length - 2);
    buttons.forEach((b) => (b.disabled = true));
    sequence.forEach((note, i) => timers.push(setTimeout(() => ring(note), 550 + i * 646)));
    timers.push(
      setTimeout(
        () => {
          buttons.forEach((b) => (b.disabled = false));
          line.textContent = 'Your turn · ' + sequence.length + ' bells';
          spot = 0;
        },
        530 + sequence.length * 646,
      ),
    );
  }
  function challenge() {
    sequence = Array.from({ length: 3 }, () => Math.floor(Math.random() * 4));
    frame(
      'Wish Tree bells',
      `<output aria-live="polite"></output>
      <div class="winter-row">${tones.map(([name, c], i) => '<button data-note="' + i + '" style="--bell:' + c + '">' + svg('bell') + name + '</button>').join('')}</div>
      <div class="winter-row small"><button data-pick="menu">Winter fun</button><button data-pick="replay">Replay</button></div>`,
      true,
    );
    look(new T.Vector3(3.2, 7.352, sc.canvas.clientWidth < 720 ? 18 : 13.08), new T.Vector3(0, 2.36, 0));
    perform();
  }
  function playNote(note) {
    ring(note);
    const line = dialog.querySelector('output');
    if (sequence[spot] !== note) {
      line.textContent = 'Almost! Listen once more.';
      dialog.querySelectorAll('[data-note]').forEach((b) => (b.disabled = true));
      timers.push(setTimeout(perform, 1290));
      return;
    }
    line.textContent = 'In tune · ' + ++spot + ' of ' + sequence.length;
    if (spot !== sequence.length) return;
    dialog.querySelectorAll('[data-note]').forEach((b) => (b.disabled = true));
    sc.effects.spawnBurst(new T.Vector3(0, 6.5, 0), 0xffcc52, 38, 3.2);
    if (sequence.length === 7) {
      line.textContent = 'All five rounds! The tree sings for you.';
      dialog.querySelector('[data-pick="replay"]').textContent = 'Play again';
      for (let i = 0; i < 8; i++)
        timers.push(setTimeout(() => ring([0, 1, 2, 3, 2, 3, 1, 3][i]), 345 + 208 * i));
    } else {
      line.textContent = 'Beautiful! One more bell…';
      sequence.push(Math.floor(Math.random() * 4));
      timers.push(setTimeout(perform, 1160));
    }
  }
  function choose(id) {
    if (id === 'menu' || id === 'meadow') return open();
    if (id === 'close') return dialog.close();
    if (id === 'replay') return spot === 7 ? challenge() : perform();
    if (id === 'tree') return challenge();
    if (['house', 'pets', 'fair', 'film', 'photo', 'angle'].includes(id)) {
      dialog.close();
      if (id === 'fair') return sc.fair.open();
      if (id === 'house' || id === 'pets') return ui.openCabin(id);
      return sc.photography.action(id);
    }
    if (!Object.hasOwn(rides, id) && !Object.hasOwn(snowyPlay, id)) return;
    const peer = id === 'throw' ? dialog.querySelector('select')?.value : null;
    dialog.close();
    if (sc.combat || sc.cue) return ui.showToast('Finish your current action first.', 'info');
    if (Object.hasOwn(snowyPlay, id) && !(sc.environment.snow > 0.16)) forecast('Snow', false);
    if (Object.hasOwn(rides, id) && sc.environment.storm > 0.2)
      return ui.showToast('The children are sheltering. Choose Clear in Winter fun to play now.', 'info');
    sc.play(id, game, peer);
  }
  dialog.addEventListener('close', () => {
    if (!dialog.open) clear();
  });
  dialog.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.sky) {
      dialog.close();
      forecast(btn.dataset.sky, true);
    } else if (btn.dataset.pick) choose(btn.dataset.pick);
    else if (btn.dataset.note != null) playNote(Number(btn.dataset.note));
  });
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  document.getElementById('btn-fun').addEventListener('click', open);
  return { choose, update, open };
}
