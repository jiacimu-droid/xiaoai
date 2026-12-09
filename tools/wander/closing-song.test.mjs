import test from 'node:test';
import assert from 'node:assert/strict';
import {CLOSING_SONG_KEY,createClosingSong,closingSongAtCounter,closingSongPlayer} from './closing-song.mjs';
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

test('same old ending unlocks mall playback only at a real staffed counter; completion writes once',()=>{
 const storage=disk(),old={version:1,stage:'done',heard:3,ending:'glow'};
 storage.raw.set(CLOSING_SONG_KEY,JSON.stringify(old));
 const s=createClosingSong(storage),meet={x:-62,y:.05,z:18.1},ximen={id:'ximen',zone:'mall',meet};
 const view={player:{...meet,target:null,moving:false}};
 assert.equal(closingSongAtCounter(view,ximen),true);
 for(const wrong of [{...ximen,zone:undefined},{...ximen,id:'xiaohua'},{...ximen,meet:{...meet,z:21}}]){
  assert.equal(closingSongAtCounter(view,wrong),false);
 }
 assert.equal(closingSongAtCounter({player:{...view.player,moving:true}},ximen),false);
 assert.equal(closingSongAtCounter({player:{...view.player,y:1}},ximen),false);
 assert.equal(s.afterListen('train'),null);assert.deepEqual(s.state(),old);
 storage.fails=true;assert.throws(()=>s.afterListen('glow'));assert.deepEqual(s.state(),old);
 storage.fails=false;assert.match(s.afterListen('glow'),/试衣镜/);
 storage.fails=true;assert.match(s.afterListen('glow'),/试衣镜/,'replay does not require another write');
 const reload=createClosingSong(storage);
 assert.deepEqual(reload.state(),{...old,played:true});assert.match(reload.memo(),/已在百货听完/);
});
test('only uninterrupted exact-track playback gets a completion; a stopped start stays stopped',async()=>{
 let here=true,frame=null,stops=0,result=[],requests=[];
 const audio={start(track,valid){return new Promise(resolve=>requests.push({track,valid,resolve}));},
  stop(){stops++;},clock:()=>frame};
 const p=closingSongPlayer({audio,here:()=>here,onFinish:track=>result.push(track)});
 const abandoned=p.play('train');
 p.stop();assert.equal(requests[0].valid(),false);
 const fresh=p.play('glow');assert.equal(await p.play('train'),false);
 requests[0].resolve(true);assert.equal(await abandoned,false);assert.equal(p.busy(),true);assert.equal(stops,1);
 requests[1].resolve(true);assert.equal(await fresh,true);
 frame={track:'train',finished:true};p.update();assert.deepEqual(result,[]);assert.equal(p.busy(),false);
 const exit=p.play('glow');requests[2].resolve(true);await exit;
 frame={track:'glow',finished:true};here=false;p.update();assert.deepEqual(result,[]);assert.equal(p.busy(),false);
 assert.equal(await p.play('train'),false);
 here=true;const finished=p.play('train');requests[3].resolve(true);await finished;
 frame={track:'train',finished:false};p.update();assert.deepEqual(result,[]);
 frame.finished=true;p.update();p.update();assert.deepEqual(result,['train']);
});
