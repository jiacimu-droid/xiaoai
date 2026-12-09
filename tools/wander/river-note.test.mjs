import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RIVER_BENCH} from './river-bench.mjs';
import {ORDER_KEY} from './corner-shop.mjs';
import {RIVER_NOTE_KEY,readRiverNote,leaveRiverNote,canReadRiverNote} from './river-note.mjs';

const pad=RIVER_BENCH.ready.player;
const scene={player:{...pad,node:pad.id,target:null,moving:false},chapter:4,ready:true,foreground:true,seated:false};
const order=id=>JSON.stringify({version:1,total:1,finished:'2026-12-10',last:'2026-12-10',work:null,letters:[id]});
const fixture=(id=null)=>{
 const rows=new Map(id?[[ORDER_KEY,order(id)]]:[]);
 return {rows,getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v)};
};
test('only a real river-crew receipt and arrival at the actual bench can earn this ending',()=>{
 for(const id of [null,'book-count'])assert.equal(leaveRiverNote(fixture(id),'reply',scene),null);
 const s=fixture('river-crew');
 for(const bad of [{...scene,foreground:false},{...scene,seated:true},
  {...scene,player:{...scene.player,node:'river_west_2'}},{...scene,player:{...scene.player,x:pad.x+.4}},
  {...scene,player:{...scene.player,moving:true}}]){
  assert.equal(canReadRiverNote(true,bad),false);
  assert.equal(leaveRiverNote(s,'reply',bad),null);
 }
 assert.equal(leaveRiverNote(s,'unknown',scene),null);
 assert.equal(s.getItem(RIVER_NOTE_KEY),null);
 assert.deepEqual(leaveRiverNote(s,'reply',scene),{version:1,ending:'reply'});
 assert.deepEqual(readRiverNote(s.getItem(RIVER_NOTE_KEY)),{version:1,ending:'reply'});
 assert.equal(leaveRiverNote(s,'keep',scene),null);
 assert.equal(s.getItem(ORDER_KEY),order('river-crew'));
});
test('no ending when a receipt is reset, the old entry is corrupt, or storage rejects the choice',()=>{
 const s=fixture('river-crew');
 s.rows.delete(ORDER_KEY);
 assert.equal(leaveRiverNote(s,'reply',scene),null);
 s.rows.set(ORDER_KEY,order('river-crew'));
 s.rows.set(RIVER_NOTE_KEY,'{"version":1,"ending":"not-real"}');
 assert.equal(leaveRiverNote(s,'keep',scene),null);
 s.rows.delete(RIVER_NOTE_KEY);
 s.setItem=()=>{throw Error('out of disk');};
 assert.throws(()=>leaveRiverNote(s,'keep',scene),/out of disk/);
 assert.equal(s.getItem(RIVER_NOTE_KEY),null);
});
