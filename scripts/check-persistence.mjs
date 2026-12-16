import assert from 'node:assert/strict';
import { GameState } from '../src/state/gameState.js';

const db = new Map();
let full = false;
globalThis.localStorage = {
  getItem: k => db.get(k) ?? null,
  setItem(k,v) {
    if (full) throw Error('No space');
    db.set(k,v);
  }
};
const account = {username:'Example'};
const load = (key='main') => {
  const game = new GameState();
  game.on('save_status', e => game.status = e.kind);
  game.loadForAccount(account,key);
  return game;
};

const first = load(), stale = load();
first.state.gp = 450;
assert(first.save());
assert(!stale.save());
assert.equal(stale.status,'conflict');
assert(!stale.resetSave());
assert.equal(JSON.parse(db.get('main')).gp,450);
first.state.gp = 475;
assert(first.save(true));
assert(first.listBackups().length >= 2);
db.set('main','broken');
const recovered = load();
assert.equal(recovered.status,'recovered');
assert.equal(recovered.state.gp,450);
assert.equal(db.get('main:damaged'),'broken');
db.set('other','broken');
const damaged = load('other');
assert.equal(damaged.status,'corrupt');
assert(!damaged.save());
assert.equal(db.get('other'),'broken');
damaged.importSave(first.exportSave());
assert.equal(damaged.state.gp,475);
for(const patch of [{bank:{shrimp:-1}}, {overflow:{fish:1.2}}, {quiverQty:-1}, {skills:null}, {farmingPlots:[null]}]){
  assert.throws(()=>damaged.importSave(JSON.stringify({...damaged.state,...patch})));
  assert.equal(damaged.state.gp,475);
}
const before = db.get('other');
full = true;
assert(!damaged.save());
assert.equal(damaged.status,'error');
assert(!damaged.resetSave());
assert.equal(damaged.state.gp,475);
assert.equal(db.get('other'),before);
full = false;
damaged.state.tradeEscrow = {tradeId:'pending'};
assert(!damaged.resetSave());
assert.throws(()=>damaged.importSave(before));
console.log('Backup recovery, stale tabs, storage failure, validation and pending trade protections passed');
