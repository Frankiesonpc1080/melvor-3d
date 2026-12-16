import { reserve, settle } from './TradeLedger.js';

// Bind a cloud trade to two specific authenticated slots from invitation through recovery.
export function cloudPair(ui, peer) {
  const client = ui.cloudClient?.();
  if (!client || !peer?.cloudOwner || !peer.cloudSlot || client.owner === peer.cloudOwner) return null;
  return { owner: client.owner, slot: client.slot, other: peer.cloudOwner, otherSlot: peer.cloudSlot };
}

export async function prepareCloudTrade(ui, s) {
  if (s.preparing || s.completed) return;
  s.preparing = true;
  const client = ui.cloudClient?.();
  const game = ui.game;
  const samePair = () => JSON.stringify(cloudPair(ui, ui.mp.peers.get(s.peerId))) === JSON.stringify(s.cloud);
  if (!client || !samePair() || !(await ui.flushCloud())) {
    if (ui.tradeSession === s) ui.cancelActiveTrade();
    return ui.showToast('Cloud trade cancelled. Sync both characters and retry.', 'warn');
  }
  if (s !== ui.tradeSession || s.owner !== game.saveKey) return;
  if (
    !s.myConfirmed ||
    !s.theirConfirmed ||
    !samePair() ||
    client !== ui.cloudClient() ||
    !reserve(game, { ...s, cloud: { ...s.cloud, revision: client.revision } })
  )
    return ui.cancelActiveTrade();
  s.completed = true;
  game.emit('state_changed');
  pollCloudTrade(ui);
}

export function cancelCloudTrade(ui) {
  const hold = ui.game.state.tradeEscrow;
  if (!hold?.cloud) return;
  hold.cloud.cancel = true;
  ui.game.save();
  pollCloudTrade(ui);
}

export async function pollCloudTrade(ui) {
  const game = ui.game;
  const hold = game.state.tradeEscrow;
  const c = hold?.cloud;
  const client = ui.cloudClient?.();
  if (!c || ui.checkingTrade || !client || c.owner !== client.owner || c.slot !== client.slot) return;
  ui.checkingTrade = true;
  try {
    await client.ensureFresh?.();
    if(game.state.tradeEscrow !== hold || ui.cloudClient() !== client)return;
    const result = await client.request('/rest/v1/rpc/island_trade', 'POST', {
      tx: hold.tradeId,
      own_slot: c.slot,
      expected: c.revision,
      partner: c.other,
      other_slot: c.otherSlot,
      giving: hold.myOffer,
      taking: hold.theirOffer,
      cancel_trade: !!c.cancel,
    });
    if (
      game.state.tradeEscrow !== hold ||
      ui.cloudClient() !== client ||
      !['aborted', 'committed'].includes(result.decision)
    )
      return;
    const accepted = result.decision === 'committed';
    if (accepted && result.revision !== c.revision + 1) {
      ui.pauseCloud();
      throw Error('Revision mismatch');
    }
    if (!settle(game, hold.tradeId, hold.partner, accepted)) throw Error('Local save failed');
    const revision = accepted ? result.revision : c.revision;
    const stale = client.revision !== c.revision && client.revision !== revision;
    if (stale) ui.pauseCloud();
    else client.revision = revision;
    ui.finishTrade(accepted);
    if (!stale) ui.flushCloud();
    else ui.showToast('Cloud progress changed. Compare saves before uploading.', 'warn');
  } catch {
    if (!ui.tradeWarning && game.state.tradeEscrow === hold) {
      ui.tradeWarning = true;
      ui.showToast(
        'Trade awaiting cloud confirmation. Reconnect to the same cloud account to recover.',
        'warn',
      );
    }
  } finally {
    ui.checkingTrade = false;
    if (game.state.tradeEscrow !== hold) ui.tradeWarning = false;
  }
}
