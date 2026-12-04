import test from 'node:test';
import assert from 'node:assert/strict';
import {southPlan,southReady,createSouthLights,readSouth,SOUTH_ORDER,SOUTH_WIRING} from './south-lights.mjs';
const nodes=[{id:'a',x:145.09,y:.17,z:65.08},{id:'b',x:143.48,y:.17,z:65.08}];
const m={layout:{nodes,chunks:[{id:'south'}]},appearance:{southLights:{chunk:'south',lanternNode:'a',circuitNode:'b'}}};
const types=['SouthControlPanel0','SouthControlPanel1','SouthLampGlass0','SouthLampGlass1','SouthLampGlass2'];
const view={player:{...nodes[0],node:'a',moving:false,target:null},companion:{...nodes[1],node:'b',moving:false,target:null}};
const input={loaded:['south'],fixtures:types,unlocked:true};
test('use exact on-location roles and actual fixtures; old resource pack no entrance',()=>{
 const plan=southPlan(m);
 assert.equal(southPlan({layout:m.layout}),null);
 assert(southReady(plan,view,input));
 for(const bad of [{loaded:[]},{unlocked:false},{fixtures:types.slice(1)}])assert.equal(southReady(plan,view,{...input,...bad}),false);
 assert.equal(southReady(plan,{...view,companion:{...view.companion,x:143.04}},input),false);
 assert.equal(southReady(plan,{...view,player:{...view.player,target:'a',moving:true}},input),false);
});
test('invalid pair leaves the real lights off and a late role response is disregarded',()=>{
 let ready=true;const t=createSouthLights(()=>ready);
 assert(t.press('lantern',1));assert(t.press('circuit',0));assert.equal(t.snapshot().message,'retry');assert.equal(t.snapshot().mask,0);
 assert(t.next());assert(t.press('lantern',1));assert.equal(t.press('circuit',2,0),false);
 ready=false;assert.equal(t.press('circuit',2),false); assert.equal(t.snapshot().paused,true);
 ready=true;assert(t.readyAgain());assert.equal(t.press('circuit',2,1),false);assert.equal(t.snapshot().left,null);
 assert.equal(t.receipt({setItem(){throw Error('never write');}},null),null);
});
test('three real pairs in order, persisted receipt and write-failure recovery',()=>{
 const t=createSouthLights(()=>true);
 for(const j of SOUTH_ORDER){
  assert(t.press('circuit',SOUTH_WIRING.indexOf(j)));
  assert(t.press('lantern',j));assert.equal(t.snapshot().message,'lit');
  if(j!==SOUTH_ORDER.at(-1))assert(t.next());
 }
 assert.equal(t.snapshot().mask,7);
 assert.throws(()=>t.receipt({setItem(){throw Error('not saved');}},null),/not saved/);
 let saved;const g=t.receipt({setItem(k,v){saved=v;}},null);
 assert.deepEqual(readSouth(saved),g);assert.equal(g.rounds,1);
 assert.deepEqual(t.receipt({setItem(){throw Error("duplicate write");}},g),g);
});
