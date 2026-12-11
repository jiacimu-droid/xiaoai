import test from 'node:test';
import assert from 'node:assert/strict';
import {RECORD as R,RECORD_KEY,RECORD_TRACKS,readRecord,recordLayout,recordReady,recordExitStep,recordOutsideBoom,saveRecord,saveSoloRecord} from './record-shop.mjs';
import {recordRhythm,recordRhythmCues,readRecordRhythm,saveRecordRhythm,RECORD_RHYTHM_KEY} from './record-rhythm.mjs';
import {createRecordAudio} from './record-audio.mjs';

const at=p=>({...p,moving:false,target:null});
const ready={player:at(R.points.deck),companion:at(R.points.guest)};
test('two independent physical standing positions required; durable receipts consolidate distinct listens',()=>{
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert(recordReady(ready));
 assert.equal(recordReady({...ready,companion:ready.player}),false);
 assert.equal(saveRecord(store,{track:'glow'},ready,false),null);
 assert.equal(saveRecord(store,{track:'glow'},{...ready,player:{...ready.player,moving:true}},true),null);
 assert.deepEqual(saveRecord(store,{track:'glow'},ready,true),{version:1,heard:1,last:'glow'});
 assert.deepEqual(saveRecord(store,{track:'glow'},ready,true),{version:1,heard:1,last:'glow'});
 assert.deepEqual(saveRecord(store,{track:'train'},ready,true),{version:1,heard:3,last:'train'});
 assert.deepEqual(readRecord(data.get(RECORD_KEY)),{version:1,heard:3,last:'train'});
 assert.throws(()=>saveRecord({...store,setItem(){throw Error('quota');}},{track:'glow'},ready,true),/quota/);
 assert.equal(readRecord(data.get(RECORD_KEY)).last,'train');
 data.set(RECORD_KEY,'corrupt');
 assert.equal(saveRecord(store,{track:'train'},ready,true),null);
 assert.equal(data.get(RECORD_KEY),'corrupt');
});

test('the new layout only joins an eligible promenade, preserves its graph, and adds one physical doorway',()=>{
 const old={riverWalk:true,nodes:[{id:'river_turn',x:-46.7,y:.05,z:34},{id:'passer',x:-42,y:.05,z:36}],
  edges:[['river_turn','passer']],terrain:{walkable:[[-51,-39,31,42.5]]},chunks:[{id:'tea_outside',url:'models/tea-outside.glb'}]};
 const next=recordLayout(old);
 assert.equal(next.recordShop,true);assert.deepEqual(next.edges[0],old.edges[0]);
 assert.equal(next.edges.filter(p=>p.includes(R.points.door.id)).length,2);
 assert.equal(recordLayout(next),next);
 const wrong={...old,riverWalk:false};assert.equal(recordLayout(wrong),wrong);
 const incumbent={...old,nodes:[...old.nodes,{id:'through',x:-46.88,y:.05,z:41}],edges:[...old.edges,['river_turn','through']]};
 assert.equal(recordLayout(incumbent),incumbent,'do not obstruct a pre-existing route');
});
const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
test('audio is lazy; a suspended or canceled play does not yield a completed clock',async()=>{
 let made=0,instance,resume,sent=0,disconnected=0;
 class Context {
  constructor(){instance=this;made++;this.state='suspended';this.currentTime=1;}
  resume(){return new Promise(r=>{resume=()=>{this.state='running';r();};});}
  createGain(){return {gain:param(),connect(){},disconnect(){disconnected++;}};}
  createOscillator(){return {frequency:{},connect(){},start(){sent++;},stop(){},disconnect(){}};}
  close(){this.state='closed';}
 }
 const player=createRecordAudio({Context});
 assert.equal(made,0);
 assert.equal(await player.start('glow',()=>false),false);
 assert.equal(made,0);
 const pending=player.start('glow',()=>true);player.stop();resume();
 assert.equal(await pending,false);assert.equal(sent,0);
 assert.equal(await player.start('train',()=>true),true);
 assert.equal(sent,28);assert.equal(player.clock().finished,false);
 instance.currentTime+=RECORD_TRACKS.train.beat*16+.6;
 assert.equal(player.clock().finished,true);
 instance.state='suspended';assert.equal(player.clock(),null);assert(disconnected>1);
 player.dispose();assert.equal(instance.state,'closed');
});

test('slow forward progress keeps the first exit; the arrival gait frame does not abort the second',()=>{
 const q=R.points,p=at(q.deck),end=at(q.mateExit),moving={...at(q.guest),node:q.guest.id,target:end.id,moving:true};
 const plan={x:p.x,z:p.z,cx:moving.x,cz:moving.z,time:0};
 const step=(c,t,init=plan)=>recordExitStep(init,{player:p,companion:c},t);
 assert.equal(step({...moving,z:moving.z-.2},14000).state,'wait');
 assert.equal(step(moving,8100).state,'blocked');
 assert.equal(step({...end,node:end.id,moving:true},9100).state,'wait');
 assert.equal(step({...end,node:end.id,moving:false},9400).state,'walk');
 assert.equal(step({...end,x:end.x+.8,node:end.id,moving:false},9400).state,'blocked');
});

test('rhythm follows the audio clock, counts each cue once, and supports both tracks',()=>{
 for(const [id,{beat}] of Object.entries(RECORD_TRACKS)){
  const cues=recordRhythmCues(id);
  const game=recordRhythm(id);
  for(const n of [NaN,-2,0,beat*.37,beat*16,999])assert.equal(game.tap(n),false);
  for(let i=0;i<8;i++){
   const when=cues[i];
   assert.equal(game.inspect(when).next,i+1);
   assert.equal(game.tap(when),true);
   assert.equal(game.inspect(when).open,false);
   assert.equal(game.tap(when+.055),false);
  }
  assert.equal(game.finish(),8);
 }
 assert.equal(recordRhythm('constructor'),null);
 assert.notDeepEqual(recordRhythmCues('glow').map(i=>Math.round(i/RECORD_TRACKS.glow.beat)),
  recordRhythmCues('train').map(i=>Math.round(i/RECORD_TRACKS.train.beat)));
 const quicker=recordRhythm('train'),adjacent=recordRhythmCues('train');
 assert(quicker.tap(adjacent[1]+.23));assert(quicker.tap(adjacent[2]-.15));
 const skipped=recordRhythm('glow');
 assert(skipped.tap(.44*7+.15));assert(!skipped.tap(.44*3));
 assert.equal(skipped.finish(),1);
});
test('rhythm bests are monotonic, per track, and written only after a real eligible receipt',()=>{
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(saveRecordRhythm(store,{track:'glow',hits:4},ready,false),null);
 assert.equal(saveRecordRhythm(store,{track:'glow',hits:4},{...ready,companion:ready.player},true),null);
 assert.equal(saveRecordRhythm(store,{track:'glow',hits:9},ready,true),null);
 assert.equal(saveRecordRhythm(store,{track:'glow'},ready,true),null);
 assert.deepEqual(saveRecordRhythm(store,{track:'glow',hits:0},ready,true),{record:{version:1,glow:0,train:0},improved:false});
 assert.equal(data.size,0);
 assert.equal(saveRecordRhythm(store,{track:'glow',hits:5},ready,true).improved,true);
 assert.equal(saveRecordRhythm(store,{track:'glow',hits:4},ready,true).improved,false);
 assert.equal(saveRecordRhythm(store,{track:'train',hits:2},ready,true).improved,true);
 assert.deepEqual(readRecordRhythm(data.get(RECORD_RHYTHM_KEY)),{version:1,glow:5,train:2});
 data.set(RECORD_RHYTHM_KEY,'corrupt');
 assert.equal(saveRecordRhythm(store,{track:'glow',hits:8},ready,true),null);
 assert.equal(data.get(RECORD_RHYTHM_KEY),'corrupt');
});


test('riverside free-look stops before the real record shop fascia, not in or behind the roof',()=>{
 const eye=[-42,1.46,36],desired=[-46.08,3.25,34.5];
 const f=recordOutsideBoom(...eye,...desired);
 assert(f>.40&&f<.69);
 const safe=eye.map((x,i)=>x+(desired[i]-x)*f);
 assert.equal(recordOutsideBoom(...eye,...safe),1);
 assert.equal(recordOutsideBoom(...eye,-41,2.51,34.28),1);
 assert(recordOutsideBoom(...eye,-46.55,2.30,37.90)<1);
});

test('solo audition requires a rendered completion at the player mark and cannot grant pair, rhythm, or loan credit',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const soloView={player:ready.player,companion:at(R.points.porch)},receipt={track:'glow',solo:true};
 assert.equal(saveSoloRecord(storage,{track:'glow'},soloView,true),null);
 assert.equal(saveSoloRecord(storage,{...receipt,blind:true},soloView,true),null);
 assert.equal(saveSoloRecord(storage,{...receipt,hits:8},soloView,true),null);
 assert.equal(saveSoloRecord(storage,receipt,soloView,false),null);
 assert.equal(saveSoloRecord(storage,receipt,{...soloView,player:{...ready.player,moving:true}},true),null);
 assert.equal(saveRecord(storage,receipt,ready,true),null);
 assert.deepEqual(saveSoloRecord(storage,receipt,soloView,true),{version:1,heard:0,last:null,solo:1});
 assert.throws(()=>saveSoloRecord({...storage,setItem(){throw Error('quota');}},{track:'train',solo:true},soloView,true),/quota/);
 assert.deepEqual(readRecord(data.get(RECORD_KEY)),{version:1,heard:0,last:null,solo:1});
 assert.deepEqual(saveRecord(storage,{track:'train'},ready,true),{version:1,heard:2,last:'train',solo:1});
 assert.deepEqual(saveSoloRecord(storage,{track:'train',solo:true},soloView,true),{version:1,heard:2,last:'train',solo:3});
});
