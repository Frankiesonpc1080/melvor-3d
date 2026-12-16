import assert from 'node:assert/strict';
import { round } from '../src/ui/Green.js';

for (const [kind, goal] of [
  ['snow', 6],
  ['stars', 10],
  ['hide', 3],
  ['chairs', 3],
  ['treasure', 1],
]) {
  const g = round(kind);
  for (let i = 0; i < goal; i++) {
    g.tick(kind === 'chairs' ? g.stop + 0.05 : kind === 'hide' ? 1.25 : 0.3);
    g.press(g.focus);
  }
  assert.ok(g.end, kind);
  const score = g.score;
  g.press(g.focus);
  assert.equal(g.score, score);
}
const pairs = round('pairs');
for (const symbol of new Set(pairs.cards)) {
  pairs.press(pairs.cards.indexOf(symbol));
  pairs.press(pairs.cards.lastIndexOf(symbol));
}
assert.equal(pairs.score, 6);
const race = round('race');
race.press(1);
for (let i = 0; i < 15; i++) {
  race.tick(1);
  race.press(1);
}
assert.match(race.end, /Bunny wins/);
console.log('Seven Village Green games passed.');
