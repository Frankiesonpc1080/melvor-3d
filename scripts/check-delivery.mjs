import assert from 'node:assert/strict';
import { MultiplayerClient } from '../src/net/MultiplayerClient.js';
const endpoint = peerId => Object.assign(Object.create(MultiplayerClient.prototype), {
  peerId,peers:new Map(),outbox:new Map(),seenDirectIds:new Set(),listeners:new Map()
});
const a=endpoint('A'), b=endpoint('B'),received=[];
a.peers.set('B',{reliableDirect:true});
let sent=0,acks=0;
a.publishDirect=p=>{ if(++sent>1)b.handleIncoming('direct',p) };
b.publishDirect=p=>{ if(++acks>1)a.handleIncoming('direct',p) };
b.on('direct_message',m=>received.push(m.action));
a.sendDirect('B',{type:'isle_social',action:'lock'});
a.sendDirect('B',{type:'isle_social',action:'reveal'});
await new Promise(r=>setTimeout(r,1400));
assert.deepEqual(received,['lock','reveal']);
assert.equal(a.outbox.size,0);
console.log('Dropped message and ACK recovered in order without duplicate actions.');
