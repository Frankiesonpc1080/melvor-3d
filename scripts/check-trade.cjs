const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage();
    await p.routeWebSocket(/.*/, () => {});
    await p.goto(process.argv[2] || 'http://127.0.0.1:8129/');
    await p.evaluate(async () => {
      const { UIManager } = await import('./src/ui/UIManager.js');
      const { GameState } = await import('./src/state/gameState.js');
      const assert = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      for (const scenario of ['commit', 'cancel', 'failed-save', 'lost-confirm']) {
        const q = [],
          peers = new Map();
        for (const [a, b] of [
          ['alice', 'bob'],
          ['bob', 'alice'],
        ]) {
          const u = Object.create(UIManager.prototype);
          const game = new GameState();
          game.saveKey = a;
          game.state.gp = 100;
          game.state.bank = { raw_shrimp: 10 };
          game.save = () => {
            if (a === 'alice' && scenario === 'failed-save') return false;
            game.persisted = structuredClone(game.state);
            return true;
          };
          Object.assign(u, {
            game,
            mp: {
              peers: new Map([[b, { username: b }]]),
              sendDirect(to, m) {
                q.push({ to, from: a, ...m });
              },
            },
            showToast() {},
            closeModal() {},
            pushOsrsMessage() {},
            refreshTradeModalParts() {},
          });
          const give = { gp: 20, items: {} },
            receive = { gp: 0, items: { raw_shrimp: 4 } },
            host = a === 'alice';
          u.tradeSession = {
            status: 'active',
            coordinator: host,
            tradeId: 'test',
            peerId: b,
            partner: b,
            owner: a,
            myOffer: host ? give : receive,
            theirOffer: host ? receive : give,
          };
          peers.set(a, u);
        }
        const A = peers.get('alice'),
          B = peers.get('bob');
        const deliver = (m) => peers.get(m.to).handleDirectMessage(m);
        A.confirmActiveTrade();
        B.confirmActiveTrade();
        if (scenario === 'lost-confirm') {
          q.shift();
          A.retryTrade();
        }
        deliver(q.shift());
        deliver(q.shift());
        assert(B.game.state.tradeEscrow, 'escrow');
        if (scenario === 'cancel') A.cancelActiveTrade(false);
        const reserved = q.shift();
        deliver(reserved);
        q.length = 0;
        B.tradeSession = null;
        B.game.state = structuredClone(B.game.persisted);
        B.retryTrade();
        deliver(q.shift());
        const response = q.shift();
        deliver(response);
        deliver(response);
        const ok = scenario === 'commit' || scenario === 'lost-confirm';
        assert(
          !B.game.state.tradeEscrow &&
            A.game.state.gp === (ok ? 80 : 100) &&
            B.game.state.gp === (ok ? 120 : 100),
          'GP ' + scenario,
        );
        assert(
          A.game.state.bank.raw_shrimp === (ok ? 14 : 10) && B.game.state.bank.raw_shrimp === (ok ? 6 : 10),
          'items ' + scenario,
        );
      }
    });
    console.log(
      'Trade commit, cancellation, failed persistence, dropped confirmation, replay and recovery passed',
    );
  } finally {
    await b.close();
  }
})();
