import assert from 'node:assert/strict';
import {test} from 'node:test';
import {duetFrame,duetDuration,createRiverDuet,duetFootfalls,makeRiverDuetRhythm,riverDuetBeat} from './river-duet.mjs';
import {RIVER_JOG} from './river-jog.mjs';

test('the eight-count duet starts and ends on the same two footmarks',()=>{
 const start=duetFrame(0),finish=duetFrame(duetDuration);
 assert.deepEqual(start.foot,[0,0]);assert.deepEqual(finish.foot,start.foot);
 assert.deepEqual(start.lift,[0,0]);assert.deepEqual(finish.lift,start.lift);
 assert.equal(start.weight,0);assert.equal(finish.weight,0);
 assert.equal(duetFrame(-1),null);assert.equal(duetFrame(NaN),null);
});
test('at least one foot stays planted; travel and weight transfer are smooth',()=>{
 let previous=duetFrame(0),high=0;
 for(let t=.001;t<duetDuration;t+=.001){
  const cur=duetFrame(t);
  assert.equal(Math.min(...cur.lift),0);
  for(let i=0;i<2;i++){
   const delta=Math.abs(cur.foot[i]-previous.foot[i]);
   assert(delta<.0006);
   if(delta>1e-7)assert(cur.lift[1-i]===0);
   high=Math.max(high,cur.lift[i]);
  }
  assert(Math.abs(cur.sway-previous.sway)<.002);
  previous=cur;
 }
 assert(high>.070);
});

test('the pair cannot start moving or on uneven ground; leaving cancels rather than auto-finishing',()=>{
 const view={player:RIVER_JOG.tracks.player.finish,companion:RIVER_JOG.tracks.companion.finish};
 const standing=Object.fromEntries(Object.entries(view).map(([role,p])=>[role,{...p,node:p.id,target:null,moving:false}]));
 const walk={heightAt:()=>.05,clearLine:()=>true};
 const blocked=createRiverDuet({...walk,heightAt:()=>.07});
 assert.equal(blocked.begin(standing),false);
 const live=createRiverDuet(walk), moving={...standing,player:{...standing.player,moving:true}};
 assert.equal(live.begin(moving),false);
 assert.equal(live.begin(standing),true);assert.equal(live.begin(standing),false);
 assert.equal(live.step(.08,standing,true).finished,false);
 assert.equal(live.step(.08,standing,false),null);assert.equal(live.active(),false);
 assert(live.begin(standing));assert.equal(live.step(.08,moving,true),null);
 assert(live.begin(standing));
 for(let i=0;i<59;i++)assert.equal(live.step(.1,standing,true).finished,false);
 assert.equal(live.step(.1,standing,true).finished,true);
 assert.equal(live.active(),false);
});


test('eight rhythm cues use real touchdown frames, not a separate wall clock',()=>{
 assert.equal(duetFootfalls.length,8);
 for(const [i,t] of duetFootfalls.entries()){
  assert.equal(riverDuetBeat(t).index,i);assert.equal(riverDuetBeat(t).window,true);
  assert.equal(riverDuetBeat(t-.195).window,false);
  assert.deepEqual(duetFrame(t).lift,[0,0]);
 }
 assert.equal(riverDuetBeat(duetDuration),null);
});
test('best is earned once per landed beat only after a full dance with explicit taps',()=>{
 const writes=[];let saved=null;
 const rhythm=makeRiverDuetRhythm({getItem(){return saved;},setItem(k,v){writes.push([k,v]);saved=v;}});
 assert.equal(rhythm.finish(true),null); // pure spectator dance
 rhythm.reset();assert.equal(rhythm.tap(duetFootfalls[0]),'clean');
 assert.equal(rhythm.tap(duetFootfalls[0]+.01),'used');
 assert.equal(rhythm.finish(false),null);assert.equal(writes.length,0);
 rhythm.reset();assert.equal(rhythm.tap(0),'outside');
 assert.equal(rhythm.tap(duetFootfalls[0]+.12),'near');
 assert.equal(rhythm.tap(duetFootfalls[2]),'clean');
 assert.deepEqual(rhythm.finish(true),{hits:2,max:8,best:2});assert.equal(saved,'2');
 assert.equal(rhythm.finish(true),null);assert.equal(writes.length,1);
 rhythm.reset();assert.equal(rhythm.tap(.07),'outside');
 assert.deepEqual(rhythm.finish(true),{hits:0,max:8,best:2});assert.equal(writes.length,1);
});
