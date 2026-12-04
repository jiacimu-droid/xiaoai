import assert from 'node:assert/strict';
import test from 'node:test';
import {RELAY_KEY,readRelay,relayState,relayAction,relayProp} from './parcel-relay.mjs';
const p=(x,z=0)=>({x,y:.16,z,target:null,moving:false});
const props=[p(-1),p(2),p(5)];
const plan={props,stages:[{player:p(0),check:['mail']},{player:p(2),companion:p(4),check:['street']},
 {player:p(2),companion:p(4),check:['street']},{player:p(6),companion:p(8),check:['vending']}]};
const view=(x,y)=>({player:p(x),companion:p(y)});
const store=()=>{let value=null;return {getItem:k=>k===RELAY_KEY?value:null,setItem(k,v){assert.equal(k,RELAY_KEY);value=v;}}};
test('only real settled dual positions and loaded street advance relay',()=>{
 const r=readRelay('{"version":1,"step":1,"count":0}');
 assert.equal(relayState(plan,r,view(0,4),{chapter:4,loaded:['street']}).next,'player');
 assert.equal(relayState(plan,r,view(2,0),{chapter:4,loaded:['street']}).next,'companion');
 assert.equal(relayState(plan,r,view(2,4),{chapter:4,loaded:[]}).can,false);
 assert.equal(relayState(plan,r,view(2,4),{chapter:3,loaded:['street']}),null);
 const moving=view(2,4);moving.companion.target='somewhere';
 assert.equal(relayState(plan,r,moving,{chapter:4,loaded:['street']}).can,false);
});
test('relay writes exact ordered stages, survives reload, awards one completion and can replay',()=>{
 const storage=store(),doIt=(i,v,where,again)=>relayAction({storage,plan,view:v,chapter:4,loaded:[where],expected:i,again});
 assert.equal(doIt(1,view(2,4),'street'),null);
 assert.deepEqual(doIt(0,view(0,2),'mail'),{version:1,step:1,count:0});
 assert.deepEqual(relayProp(plan,readRelay(storage.getItem(RELAY_KEY)),4),{role:'player'});
 assert.equal(doIt(1,view(2,2),'street'),null);
 assert.equal(doIt(1,view(2,4),'street').step,2);
 assert.equal(relayProp(plan,readRelay(storage.getItem(RELAY_KEY)),4,[]),null);
 assert.deepEqual(relayProp(plan,readRelay(storage.getItem(RELAY_KEY)),4,['new_street_surface']),{pos:props[1],stand:true});
 assert.equal(doIt(2,view(2,4),'street').step,3);
 assert.deepEqual(relayProp(plan,readRelay(storage.getItem(RELAY_KEY)),4),{role:'companion'});
 assert.equal(doIt(3,view(6,8),'vending').count,1);
 assert.equal(doIt(3,view(6,8),'vending'),null);
 assert.deepEqual(doIt(4,view(6,8),'vending',true),{version:1,step:0,count:1});
});
test('failed write leaves authoritative parcel at previous stage',()=>{
 const storage=store();storage.setItem=()=>{throw Error('write denied')};
 assert.throws(()=>relayAction({storage,plan,view:view(0,2),chapter:4,loaded:['mail'],expected:0}));
 assert.equal(readRelay(storage.getItem(RELAY_KEY)).step,0);
 assert.equal(readRelay('{"version":1,"step":4,"count":0}').step,0);
});
