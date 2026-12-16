import assert from 'node:assert/strict';
import { GameState } from '../src/state/gameState.js';
import { FARMING_CROPS, FISH_LIST, ITEMS } from '../src/data/gameData.js';

const game = new GameState();
const s = game.state;
const [a, b] = Object.keys(ITEMS).filter((id) => ITEMS[id].slot === 'quiver');
s.bank = { [a]: 50, [b]: 3 };
game.equipItem(a);
game.addItem(a, 5);
game.equipItem(a);
game.equipItem(b);
game.unequipSlot('quiver');
assert.deepEqual(s.bank, { [a]: 55, [b]: 3 });
assert.deepEqual(s.collectionLog, {});
s.maxBankSlots = 2;
const crop = FARMING_CROPS[0];
Object.assign(s.farmingPlots[0], { cropId: crop.id, ready: true });
game.harvestPlot(0);
assert.ok(s.overflow[crop.produceId] >= 3);
game.removeItem(a, 55);
game.tick(0.05);
assert.equal(s.bank[crop.produceId], s.collectionLog[crop.produceId]);
assert.deepEqual(s.overflow, {});

function runOffline(act, bank) {
  const g = new GameState();
  const state = g.state;
  state.bank = bank;
  state.maxBankSlots = Object.keys(bank).length;
  state.activeActivity = { ...act, elapsed: 0 };
  const report = { items: {}, xp: 0, gp: 0, kills: 0 };
  const before = state.skills[act.type];
  for (let i = 0; i < 120; i++) g.tick(0.5, true, report);
  assert.ok(report.xp > 0);
  assert.equal(state.skills[act.type] - before, report.xp);
  assert.deepEqual(report.items, state.collectionLog);
  assert.deepEqual(report.items, state.overflow);
  g.tick(0.05);
  assert.deepEqual(report.items, state.overflow);
  state.maxBankSlots += 12;
  g.tick(0.05);
  assert.deepEqual(state.overflow, {});
  for (const [id, qty] of Object.entries(report.items)) assert.equal(state.bank[id], qty);
}
runOffline({ type: 'fishing', fishId: FISH_LIST[0].id }, { [a]: 1 });
runOffline({ type: 'smithing', recipeId: 'bronze_bar' }, { tin_ore: 999, copper_ore: 999 });
console.log(
  'Quiver swaps, full-bank harvest, crafting, offline rewards, transfers and collection totals passed.',
);
