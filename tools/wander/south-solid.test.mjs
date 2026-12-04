import assert from 'node:assert/strict';
import test from 'node:test';
import {createWalkSurface, createWanderWorld} from './world-core.mjs';
import {matchesSouthSurvey, southSolid, southRouteClear, southLaneId, southLaneOriginal, southLaneClear} from './south-solid.mjs';

// A flat test surface isolates the collision masks and graph behavior from
// the private texture/mesh package. Original GLB measurements are separate.
function fixture(){
 const entry={id:'entry',x:153.14,y:.17,z:64.1};
 const buddy={id:'buddy',x:151.5,y:.17,z:63.2};
 const lane={id:southLaneId,...southLaneOriginal};
 const lantern={id:'lantern',x:149.92,y:.17,z:64.85};
 const clipped={id:'clipped',x:153.14,y:.17,z:74.3};
 const cmRuns=Array.from({length:3008},(_,i)=>i%2?17:1);
 cmRuns.push(118*91-1504,17);
 return {nodes:[entry,buddy,lane,lantern,clipped],edges:[['entry','buddy'],['entry',southLaneId],
   [southLaneId,'lantern'],[southLaneId,'clipped']],spawn:{player:'entry',companion:'buddy'},chunks:[],
 terrain:{walkable:[[118,160,59,92]],southStreetSurvey:{x:118.6,z:59.9,step:.35,width:118,depth:91,cmRuns}}};
}
function park(w,role='companion'){w.command(role,{type:'wait'});}
function frame(w,n=250){for(let i=0;i<n;i++)w.tick(.033);}
test('only the surveyed South pack gates four real closed footprints, while outside pavement stays free',()=>{
 const {terrain}=fixture();
 assert.ok(matchesSouthSurvey(terrain.southStreetSurvey));
 const on=createWalkSurface(terrain),off=createWalkSurface({...terrain,southStreetSurvey:null});
 for(const [x,z] of [[153,69],[145,70],[132,74],[126,88]]){
   assert.ok(southSolid(x,z));assert.ok(off.allowed(x,z));assert.equal(on.allowed(x,z),false);
 }
 for(const [x,z] of [[153.14,64.5],[145.09,65.08],[130,68],[123.1,82]]){
   assert.equal(southSolid(x,z),false);assert.ok(on.allowed(x,z));
 }
 assert.equal(matchesSouthSurvey({...terrain.southStreetSurvey,x:118.5}),false);
});
test('both avatars stop at the closed rounded frontage, back away, and can still walk the old landmark route',()=>{
 for(const role of ['player','companion']){
  const layout=fixture(), other=role==='player'?'companion':'player';
  layout.spawn={[role]:'entry',[other]:'buddy'};
  const w=createWanderWorld(layout);park(w);
  w.command(role,{type:'drive',x:0,z:1});frame(w);
  const edge=w.snapshot()[role];
  assert.ok(edge.z>65.2);assert.ok(edge.z<65.66);
  w.command(role,{type:'drive',x:0,z:-1});frame(w,30);
  w.command(role,{type:'drive',x:0,z:0});frame(w,1);
  assert.ok(w.snapshot()[role].z<edge.z-.5);
  assert.equal(w.command(role,{type:'move',node:'clipped'}),false);
  assert.equal(w.command(role,{type:'move',node:'lantern'}),true);frame(w);
  assert.equal(w.snapshot()[role].node,'lantern');
 }
});
test('the same lane id migrates an exact legacy checkpoint without moving the other avatar',()=>{
 const layout=fixture();
 const w=createWanderWorld(layout);park(w);
 assert.ok(w.command('player',{type:'move',node:southLaneId}));frame(w);
 const fresh=w.checkpoint();
 const legacy={...fresh,player:{...fresh.player,...southLaneOriginal}};
 const migrated=createWanderWorld(layout,{savedCheckpoint:legacy});
 assert.equal(migrated.snapshot().player.z,southLaneClear.z);
 assert.deepEqual(migrated.checkpoint().companion,legacy.companion);
 assert.equal(migrated.snapshot().player.yaw,legacy.player.yaw);
 const invalid={...legacy,player:{...legacy.player,z:legacy.player.z+.01}};
 assert.equal(createWanderWorld(layout,{savedCheckpoint:invalid}).snapshot().player.node,'entry');
});
test('an edge with safe endpoints still cannot route through the closed footprint',()=>{
 assert.equal(southRouteClear(southLaneClear,{x:153.14,z:74.3}),false);
 assert.ok(southRouteClear(southLaneClear,{x:149.92,z:64.85}));
});
