// Exercise winter activities with two isolated game clients. Only BroadcastChannel is connected.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.routeWebSocket(/.*/, () => {});
    await p.route('**/src/main.js*', async (r) => {
      const response = await r.fetch();
      await r.fulfill({
        response,
        body:
          (await response.text()).replace('  game.tick(dt);', '  if(window.pause)return;game.tick(dt);') +
          '\nObject.assign(window,{ui,game,sc:sceneCtrl,winter,mp,pause:true,syncNameplateAndBroadcast});',
      });
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    const result = await p.evaluate(async () => {
      const check = (ok, m) => {
        if (!ok) throw Error(m);
      };
      const d = await import('./src/data/gameData.js');
      const frame = document.createElement('iframe');
      frame.style = 'width:900px;height:640px;position:fixed;left:-1300px;top:0';
      await new Promise((resolve) => {
        frame.onload = resolve;
        frame.src = location.href;
        document.body.appendChild(frame);
      });
      const other = frame.contentWindow;
      for (const w of [window, other]) {
        w.document.getElementById('auth-overlay').classList.add('hidden');
        w.sc.renderer.render = () => {};
        w.game.save = () => {};
        w.sc.chat = null;
        w.sc.update(0.05);
        w.mp.connectRoom('winter-local-test');
        w.syncNameplateAndBroadcast(true);
      }
      for (let i = 0; i < 50 && (!sc.remotePlayers.size || !other.sc.remotePlayers.size); i++)
        await new Promise((r) => setTimeout(r, 20));
      check(sc.remotePlayers.has(other.mp.peerId) && other.sc.remotePlayers.has(mp.peerId), 'clients');
      function step(n = 1) {
        while (n--) sc.update(0.05);
      }
      function click(selector) {
        const btn = document.querySelector(selector);
        check(btn && !btn.disabled, 'button ' + selector);
        btn.click();
      }
      async function play(id, peer = false) {
        click('#btn-fun');
        if (peer) {
          const list = document.querySelector('#snow-partner');
          check(list.options.length === 2, 'partner list');
          list.value = other.mp.peerId;
        }
        click('[data-pick="' + id + '"]');
        if(peer){
          await new Promise(r=>setTimeout(r,100));
          check(!sc.cue,'unaccepted throw');
          other.document.querySelector('[data-social=accept]').click();
          await new Promise(r=>setTimeout(r,100));
        }
        const cue = sc.cue;
        check(cue?.play === id, id + ' launch');
        let frames = 0,
          posed = false;
        while (sc.cue === cue && frames++ < 400) {
          step();
          if (!sc.hero.isMoving && sc.cue === cue) {
            check(!sc.hero.handItemGroup.visible && !sc.handwork.root.visible, id + ' stray prop');
            posed ||=
              Math.abs(sc.hero.step.rotation.x) > 0.6 ||
              Math.abs(sc.hero.leftArmPivot.rotation.z) > 0.2 ||
              Math.abs(sc.hero.rightElbow.rotation.x) > 0.3 ||
              Math.abs(sc.hero.leftKnee.rotation.x) > 0.3;
          }
        }
        check(frames < 400 && posed, id + ' pose/finish');
        check(!sc.world.playground.reserved && !sc.hero.step.rotation.x, id + ' release');
      }
      step(3);
      sc.updateClimate.force('Snow');
      step(465);
      check(
        sc.snowDay.actors.every(([key]) => sc.world.residents.get(key).daily.place === 'excursion'),
        'snow party attendance',
      );
      check(sc.snowDay.people[1].root.visible && sc.snowDay.marks[1].visible, 'NPC snow art');
      check(sc.snowDay.turn >= 2, 'NPC snowballs');
      const hp = game.state.playerHp;
      await play('snowman');
      check(
        sc.snowDay.people[0].root.children.every((p) => p.visible),
        'missing decorations',
      );
      await play('angel');
      check(sc.snowDay.marks[0].visible, 'angel imprint');
      await play('throw');
      sc.updateClimate.force('Clear');
      step(4);
      check(!sc.snowDay.field.visible, 'thaw');
      for (const id of ['slide', 'swing', 'seesaw', 'hopscotch']) await play(id);
      check(game.state.playerHp === hp, 'harmful weather');
      game.startFishing(d.FISH_LIST[0].id);
      step(160);
      const work = game.state.activeActivity;
      await play('snowman');
      step(165);
      check(game.state.activeActivity === work && sc.readyFor(work), 'training did not resume');
      sc.updateClimate.force('Snow');step(3);
      await play('throw', true);
      await new Promise((r) => setTimeout(r, 180));
      check(other.sc.snowDay.active.length === 1, 'online throw');
      for (let i = 0; i < 16; i++) other.sc.update(0.05);
      check(other.sc.messages.has(other.sc.hero), 'catch quip');
      click('#btn-fun');
      click('[data-sky="Storm"]');
      step(57);
      check(sc.world.storm.event?.kind === 'fire', 'storm camera');
      click('#btn-fun');
      click('[data-sky="Rain"]');
      step(128);
      check(sc.world.storm.event?.kind === 'flood', 'rain camera');
      click('#btn-fun');
      click('[data-sky="Auto"]');
      // Run the bell game on a virtual clock, listening to each sequence from the UI.
      const timeout = window.setTimeout,
        cancel = window.clearTimeout;
      const queue = new Map();
      let time = 0,
        id = -1;
      window.setTimeout = (fn, delay) => {
        queue.set(--id, { fn, at: time + delay });
        return id;
      };
      window.clearTimeout = (key) => queue.delete(key);
      function listen() {
        const sequence = [];
        while (queue.size) {
          const [key, { fn, at }] = [...queue].sort((a, b) => a[1].at - b[1].at)[0];
          const before = document.querySelector('#winter-play .playing');
          queue.delete(key);
          time = at;
          fn();
          const note = document.querySelector('#winter-play .playing:disabled');
          if (!before && note) sequence.push(note.dataset.note);
        }
        return sequence;
      }
      click('#btn-fun');
      click('[data-pick="tree"]');
      check(document.querySelectorAll('#winter-play.bells [data-note]').length === 4, 'bells');
      for (let count = 3; count <= 7; count++) {
        const sequence = listen();
        check(sequence.length === count, 'tune ' + count + ' ' + sequence);
        for (const note of sequence) click('[data-note="' + note + '"]');
      }
      check(
        document.querySelector('#winter-play output').textContent.includes('five rounds'),
        'bells finale',
      );
      click('[data-pick="close"]');
      window.setTimeout = timeout;
      window.clearTimeout = cancel;
      frame.remove();
      return { activities: 7, villagers: sc.snowDay.actors.length, onlineThrow: true, training: true };
    });
    assert.deepEqual(errors, []);
    console.log(result);
  } finally {
    await b.close();
  }
})();
