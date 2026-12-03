import test from 'node:test';
import assert from 'node:assert/strict';
import {redeemStamp,stopState,stopPlan,parseStopRecord,STOP_KEY} from './street-stop.mjs';
import {roleOptions} from './role-bridge.mjs';
const manifest={
 appearance:{stops:[{id:'vending_stop',x:2,z:1,playerNode:'my',partnerNode:'other'}]},
 layout:{nodes:[{id:'my',x:1,z:2},{id:'other',x:3,z:2}],
 chunks:[{id:'vending_stop',url:'models/vending-street.glb',minX:1.5,maxX:2.5,minZ:.5,maxZ:1.5}],
 terrain:{walkable:[[0,5,0,4]],obstacles:[[1.5,2.5,.5,1.5]]}}
};
const snapshot={player:{x:1,z:2,target:null,moving:false},companion:{x:3,z:2,target:null,moving:false}};
const plan=stopPlan(manifest);
const ready={snapshot,plan,photo:true,chapter:4,loaded:['vending_stop'],myDrink:'yuzu',friendDrink:'peach'};
function store(){
 const state=new Map();
 return {getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,v)};
}
test('vending requires a real, collision-safe stand with two distinct valid marks',()=>{
 assert.ok(plan);
 assert.equal(stopPlan({...manifest,appearance:{}}),null);
 assert.equal(stopPlan({...manifest,layout:{...manifest.layout,chunks:[]}}),null);
 assert.equal(stopPlan({...manifest,layout:{...manifest.layout,terrain:{walkable:[[0,5,0,4]],obstacles:[]}}}),null);
 assert.equal(stopPlan({...manifest,appearance:{stops:[{...manifest.appearance.stops[0],partnerNode:'my'}]}}),null);
});
test('two stopped actors, the chapter, an actual stamp & loaded machine are all required',()=>{
 assert.equal(stopState(plan,snapshot,ready).canTrade,true);
 for(const edit of [
  {photo:false},{chapter:3},{loaded:[]},{myDrink:'wallet'},{friendDrink:'credit-card'},
  {snapshot:{...snapshot,companion:{...snapshot.companion,target:'somewhere'}}},
  {snapshot:{...snapshot,player:{...snapshot.player,moving:true}}},
 ]){
  const storage=store();
  assert.notEqual(redeemStamp({...ready,...edit,storage}).status,'redeemed');
  assert.equal(storage.getItem(STOP_KEY),null);
 }
});
test('a single persisted receipt represents both drinks and the used stamp',()=>{
 const storage=store();
 const result=redeemStamp({...ready,storage});
 assert.equal(result.status,'redeemed');
 assert.deepEqual(parseStopRecord(storage.getItem(STOP_KEY)),result.record);
 const duplicate=redeemStamp({...ready,storage,myDrink:'oolong'});
 assert.equal(duplicate.status,'recorded');
 assert.equal(duplicate.record.myDrink,'yuzu');
 assert.equal(stopState(plan,snapshot,{...ready,record:result.record}).canTrade,false);
});
test('storage failure cannot take the stamp or make a receipt appear',()=>{
 const badStore={getItem:()=>null,setItem:()=>{throw Error('disk full');}};
 assert.throws(()=>redeemStamp({...ready,storage:badStore}),/disk full/);
 assert.equal(stopState(plan,snapshot,ready).hasStamp,true);
 assert.equal(parseStopRecord('{"version":1,"location":"vending_stop","myDrink":"fake","friendDrink":"peach"}'),null);
 const offer=roleOptions(2,manifest.layout.nodes,[],4,plan.partner.id);
 assert.equal(offer.find(x=>x.id==='street').node,plan.partner.id);
});
