import test from 'node:test';
import assert from 'node:assert/strict';
import {BLIND_KEY,recordBlind,readBlind} from './record-blind.mjs';
import {RECORD,saveRecord} from './record-shop.mjs';
import {createRecordAudio} from './record-audio.mjs';

test('a replay samples both records and cannot score before the precise excerpt receipt',()=>{
 const game=recordBlind(()=>.01),tracks={},raws=new Map();
 const storage={getItem:id=>raws.get(id)??null,setItem:(id,v)=>raws.set(id,v)};
 assert.equal(game.guess('glow'),null);
 for(let i=0;i<4;i++){
  const {track,offset}=game.begin();tracks[track]=[...(tracks[track]??[]),offset];
  assert.equal(game.begin(),null);
  assert(!game.heard({track}));assert(!game.heard({track:track==='glow'?'train':'glow',blind:true}));
  assert(game.heard({track,blind:true}));
  assert(!game.heard({track,blind:true}));
  assert.equal(game.guess(i===0?(track==='glow'?'train':'glow'):track).part,i+1);
  assert.equal(game.guess(track),null);
  if(i!==3)assert.equal(game.save(storage),null);
 }
 assert.deepEqual(Object.keys(tracks).sort(),['glow','train']);
 for(const x of Object.values(tracks))assert.deepEqual(x.sort((a,b)=>a-b),[0,8]);
 assert.deepEqual(game.save(storage),{version:1,plays:1,best:3});
 assert.deepEqual(readBlind(storage.getItem(BLIND_KEY)),{version:1,plays:1,best:3});
 assert.equal(game.save(storage),null);assert.equal(game.begin(),null);
});
test('an interrupted run cannot change the best and a bad persisted score is never overwritten',()=>{
 const x=recordBlind(()=>.8);
 const storage={getItem:()=>'{broken',setItem(){throw Error('unexpected write');}};
 let cue=x.begin();assert.equal(x.save(storage),null);assert.equal(x.guess('train'),null);
 for(let i=0;i<4;i++){
  assert(x.heard({track:cue.track,blind:true}));assert(x.guess(cue.track));
  cue=x.begin();
 }
 assert.equal(x.save(storage),null);
 const raw='{"version":1,"plays":3,"best":4}';
 const writeDenied={getItem:()=>raw,setItem(){throw Error('quota');}};
 assert.throws(()=>x.save(writeDenied),/quota/);
 let saved=null;
 assert.deepEqual(x.save({getItem:()=>raw,setItem:(_id,v)=>{saved=v;}}),{version:1,plays:4,best:4});
 assert.deepEqual(readBlind(saved),{version:1,plays:4,best:4});
 assert.equal(readBlind('{"version":1,"plays":3,"best":7}'),null);
});
test('blind playback schedules a real four-note excerpt while the original song stays full length',async()=>{
 let player;class Context {
  constructor(){player=this;this.state='running';this.currentTime=0;this.destination={};this.pitches=[];}
  createGain(){return {gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}};}
  createOscillator(){const f={value:0};return {frequency:f,connect(){},disconnect(){},start:()=>this.pitches.push(f.value),stop(){}};}
 }
 const tone=createRecordAudio({Context});assert.equal(await tone.start('glow',()=>true,3),false);
 assert(await tone.start('glow',()=>true,8));assert.equal(player.pitches.length,7);
 assert(player.pitches.every(p=>p>0));player.currentTime=2.5;assert(tone.clock().finished);
 player.pitches=[];assert(await tone.start('glow',()=>true));assert.equal(player.pitches.length,28);
 player.currentTime+=2.5;assert(!tone.clock().finished);tone.stop();assert.equal(tone.clock(),null);
});

test('a completed blind excerpt cannot masquerade as an ordinary complete audition',()=>{
 const view={player:{...RECORD.points.deck,target:null,moving:false},companion:{...RECORD.points.guest,target:null,moving:false}};
 const storage={getItem:()=>null,setItem(){throw Error('unexpected write');}};
 assert.equal(saveRecord(storage,{track:'glow',blind:true},view,true),null);
});
