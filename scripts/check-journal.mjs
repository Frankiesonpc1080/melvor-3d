import { GameState } from '../src/state/gameState.js';
import { trainingPlan } from '../src/ui/JournalPlus.js';
import assert from 'node:assert/strict';
const g = new GameState();
const plan = trainingPlan(g, () => {});
const q = [
  { key: 'fishing/raw_shrimp', count: 2 },
  { key: 'cooking/cook_shrimp', count: 1 },
];
g.state.journal = { queue: q };
plan.next();
for (let i = 0; i < 300 && plan.running; i++) g.tick(0.1);
assert.equal(q.length, 0);
assert.equal(g.state.activeActivity, null);
assert.ok(g.state.skills.cooking > 0);
q.push({ key: 'fishing/raw_shrimp', count: 2 });
plan.next();
g.stopActivity();
assert.equal(plan.running, false);
g.startFishing('raw_shrimp');
for (let i = 0; i < 99; i++) g.tick(0.1);
assert.equal(q[0].count, 2);
console.log('Sequential activities and manual override OK');
