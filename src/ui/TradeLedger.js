// The invitee reserves funds in the same save as the hold. The inviter commits
// both legs in one save with a receipt, before announcing the decision.
import { ITEMS } from '../data/gameData.js';

function transfer(game, give, receive, patch) {
  const state = game.state;
  const bank = { ...state.bank };
  const overflow = { ...state.overflow };
  let gp = state.gp;
  for (const [offer, sign] of [
    [give, -1],
    [receive, 1],
  ]) {
    if (!offer) continue;
    if (!Number.isSafeInteger(offer.gp) || offer.gp < 0) return false;
    gp += offer.gp * sign;
    if (!Number.isSafeInteger(gp) || gp < 0) return false;
    for (const [id, qty] of Object.entries(offer.items)) {
      if (!Object.hasOwn(ITEMS, id) || !Number.isSafeInteger(qty) || qty < 1) return false;
      const count = (bank[id] || 0) + sign * qty;
      if (!Number.isSafeInteger(count) || count < 0) return false;
      if (sign > 0 && !bank[id] && Object.keys(bank).length >= state.maxBankSlots) {
        overflow[id] = (overflow[id] || 0) + qty;
      } else if (count) bank[id] = count;
      else delete bank[id];
    }
  }
  const before = { ...state };
  Object.assign(state, patch, { gp, bank, overflow });
  if (!game.save()) {
    for (const key of Object.keys(patch)) delete state[key];
    Object.assign(state, before);
    return false;
  }
  return true;
}

export function reserve(game, session) {
  if (game.state.tradeEscrow) return false;
  const { tradeId, partner, myOffer, theirOffer } = session;
  return transfer(game, myOffer, null, {
    tradeEscrow: structuredClone({ tradeId, partner, myOffer, theirOffer, cloud: session.cloud }),
  });
}

export function hasReceipt(game, tradeId, partner) {
  return game.state.tradeReceipts?.some((r) => r.tradeId === tradeId && r.partner === partner);
}

export function commit(game, session) {
  const { tradeId, partner, myOffer, theirOffer } = session;
  if (hasReceipt(game, tradeId, partner)) return true;
  return transfer(game, myOffer, theirOffer, {
    tradeReceipts: [...(game.state.tradeReceipts || []), { tradeId, partner }],
  });
}

export function settle(game, tradeId, partner, accepted) {
  const hold = game.state.tradeEscrow;
  if (!hold || hold.tradeId !== tradeId || hold.partner !== partner) return false;
  return transfer(game, null, accepted ? hold.theirOffer : hold.myOffer, { tradeEscrow: null });
}
