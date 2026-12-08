import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSING_SONG_KEY,createClosingSong} from './closing-song.mjs';
import {RECORD} from './record-shop.mjs';

const ready={player:{...RECORD.points.deck,target:null,moving:false},companion:{...RECORD.points.guest,target:null,moving:false}};
const disk=()=>({raw:new Map(),fails:false,getItem(k){return this.raw.get(k)??null;},setItem(k,v){if(this.fails)throw Error('quota');this.raw.set(k,v);}});
const person='ximen',start='closing-song-start',hear=(s,track)=>s.hear({track},ready,true);
test('fresh complete listens at the physical shop gate two genuine story choices',()=>{
 const storage=disk(),s=createClosingSong(storage);
 assert.deepEqual(s.choices('xiaoyan'),[]);
 assert.equal(hear(s,'glow'),null);
 assert.match(s.talk(person,start),/两张/);
 assert.equal(s.talk(person,'closing-song-train'),null);
 assert.equal(s.hear({track:'glow'},ready,false),null);
 assert.equal(s.hear({track:'glow'},{...ready,companion:{...ready.companion,moving:true}},true),null);
 assert.equal(s.hear({track:'glow'},{...ready,player:{...ready.player,y:2}},true),null);
 assert.equal(s.hear({track:'bad'},ready,true),null);
 assert.match(hear(s,'glow'),/末班之前/);assert.equal(hear(s,'glow'),null);
 const reload=createClosingSong(storage);assert.equal(reload.state().heard,1);
 assert.match(hear(reload,'train'),/两首/);
 assert.equal(reload.choices(person).length,2);
 assert.match(reload.talk(person,'closing-song-train'),/车站/);
 assert.match(createClosingSong(storage).memo(),/车站/);
 assert.equal(hear(reload,'glow'),null);
 assert.match(reload.talk(person,'closing-song-recall'),/末班之前/);
});
test('failed write never advances and a corrupt record never overwrites source or older receipts',()=>{
 const storage=disk(),s=createClosingSong(storage);
 storage.raw.set('wander-record-shop-v1','older receipt');storage.fails=true;
 assert.throws(()=>s.talk(person,start));assert.equal(s.state().stage,'idle');
 storage.fails=false;s.talk(person,start);storage.fails=true;
 assert.throws(()=>hear(s,'train'));assert.equal(s.state().heard,0);
 storage.fails=false;hear(s,'train');hear(s,'glow');s.talk(person,'closing-song-glow');
 assert.match(s.memo(),/镜子/);assert.equal(storage.getItem('wander-record-shop-v1'),'older receipt');
 storage.raw.set(CLOSING_SONG_KEY,'unexpected');
 assert.equal(s.talk(person,start),null);assert.equal(storage.getItem(CLOSING_SONG_KEY),'unexpected');
});
