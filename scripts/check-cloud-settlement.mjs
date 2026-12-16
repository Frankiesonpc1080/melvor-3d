import assert from 'node:assert/strict';
import { cloudPair, prepareCloudTrade, pollCloudTrade, cancelCloudTrade } from '../src/ui/CloudTrade.js';
for (const mode of ['commit', 'cancel', 'failure', 'reconnect', 'stale']) {
  const game = {
    state: { bank: { raw_shrimp: 10 }, gp: 100, maxBankSlots: 20 },
    saveKey: 'alice',
    save: () => true,
    emit() {},
  };
  let paused = false,
    confirmed,
    cancel = false,
    calls = 0;
  const client = {
    owner: 'A',
    slot: 'alice',
    revision: 2,
    request: async (path, method, payload) => {
      assert.equal(payload.expected, 3);
      assert.equal(path, '/rest/v1/rpc/island_trade');
      assert.equal(payload.partner, 'B');
      cancel = payload.cancel_trade;
      if (!calls++) return { decision: 'waiting' };
      return { decision: cancel ? 'aborted' : 'committed', revision: cancel ? 3 : 4 };
    },
  };
  const peer = { cloudOwner: 'B', cloudSlot: 'bob' };
  const ui = {
    game,
    mp: { peers: new Map([['bob', peer]]) },
    cloudClient: () => client,
    showToast() {},
    flushCloud: async () => {
      if (mode === 'failure') return false;
      client.revision++;
      return true;
    },
    pauseCloud: () => {
      paused = true;
    },
    cancelActiveTrade: () => {
      ui.tradeSession = null;
    },
    finishTrade: (ok) => {
      confirmed = ok;
    },
  };
  ui.tradeSession = {
    cloud: cloudPair(ui, peer),
    tradeId: 'example',
    owner: 'alice',
    partner: 'bob',
    peerId: 'bob',
    myOffer: { gp: 10, items: {} },
    theirOffer: { gp: 0, items: { raw_shrimp: 4 } },
    myConfirmed: true,
    theirConfirmed: true,
  };
  await prepareCloudTrade(ui, ui.tradeSession);
  if (mode === 'failure') {
    assert.equal(game.state.gp, 100);
    assert.equal(calls, 0);
    continue;
  }
  assert.equal(game.state.gp, 90);
  assert.ok(game.state.tradeEscrow.cloud);
  if (mode === 'reconnect' || mode === 'stale') {
    ui.tradeSession = null;
    game.state = structuredClone(game.state);
    client.revision = mode === 'stale' ? 9 : 4;
  }
  if (mode === 'cancel') cancelCloudTrade(ui);
  await pollCloudTrade(ui);
  await pollCloudTrade(ui);
  assert.equal(confirmed, mode !== 'cancel');
  assert.equal(game.state.gp, mode === 'cancel' ? 100 : 90);
  assert.equal(game.state.bank.raw_shrimp, mode === 'cancel' ? 10 : 14);
  assert.equal(paused, mode === 'stale');
  assert.equal(calls, 2);
}
console.log('Cloud settlement, cancellation, save failure, reconnect and stale devices passed');
