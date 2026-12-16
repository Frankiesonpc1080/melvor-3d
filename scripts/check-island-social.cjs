const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage();
    await p.routeWebSocket(/.*/, () => {});
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    await p.evaluate(async () => {
      const { islandSocial } = await import('./src/ui/IslandSocial.js');
      const { GameState } = await import('./src/state/gameState.js');
      const assert = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const players = {},
        messages = [];
      const sync = () => {
        for (const u of Object.values(players)) {
          u.mp.peers.get(u.other).socialInfo = players[u.other].club.snapshot();
          u.club.update(0.3);
        }
      };
      for (const [a, b] of [
        ['alice', 'bob'],
        ['bob', 'alice'],
      ]) {
        const game = new GameState();
        game.saveKey = a;
        game.save = () => true;
        const listeners = {};
        const mp = {
          peers: new Map([[b, { name: b, username: b }]]),
          sendDirect(to, m) {
            const packet = { id: a, from: a, to, ...m };
            assert(packet.from === packet.id && packet.to === b, 'direct message routing');
            players[to].listeners.direct_message(packet);
          },
          on(k, fn) {
            listeners[k] = fn;
          },
        };
        const root = document.createElement('div');
        root.innerHTML = '<div class="player-action-grid"></div>';
        const ui = {
          modalCardEl: root,
          closeModal() {},
          showToast() {},
          pushOsrsMessage(m) {
            messages.push(m.text);
          },
        };
        const club = islandSocial(game, ui, {}, mp);
        players[a] = {
          game,
          mp,
          root,
          club,
          listeners,
          other: b,
          panel:
            document.querySelectorAll('#island-party')[document.querySelectorAll('#island-party').length - 1],
        };
        club.update(0.3);
        club.decorate(b);
      }
      const { alice, bob } = players;
      const wait = () => new Promise((r) => setTimeout(r, 200));
      await wait();
      sync();
      alice.root.querySelector('button').click();
      assert(alice.game.state.islandFriends.includes('bob'), 'friend');
      alice.root.querySelector('input').value = 'test whisper';
      await alice.root.querySelectorAll('button')[1].onclick();
      await wait();
      assert(messages.includes('From alice · test whisper'), 'whisper ' + messages);
      alice.root.querySelectorAll('button')[2].click();
      sync();
      sync();
      bob.panel.querySelector('button').click();
      sync();
      assert(
        alice.game.state.combat?.dungeonId &&
          alice.game.state.combat.dungeonId === bob.game.state.combat?.dungeonId,
        'join',
      );
      bob.game.emit('combat_hit', { attacker: 'player', damage: 23 });
      sync();
      assert(alice.panel.textContent.includes('23 /'), 'damage ' + alice.panel.textContent);
      bob.panel.querySelectorAll('button')[1].click();
      assert(!alice.club.snapshot().party && !bob.club.snapshot().party, 'leave');
    });
    console.log('Friendship, whisper, invitation, shared dungeon damage and exit passed');
  } finally {
    await b.close();
  }
})();
