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
test('the handoff clears the shared lane before the eastern actor walks',()=>{
 const player={id:'left',x:51.52,y:.1696,z:13.44},companion={id:'right',x:54.04,y:.1696,z:13.44};
 const turnout={id:'parcel_handoff_wait',x:51.52,y:.1696,z:12.18};
 const handoff={player,companion,check:['street']},plan={turnout,stages:[null,handoff,handoff]};
 const ready={chapter:4,loaded:['street']},record={step:1,count:0};
 const park=n=>({...n,node:n.id,moving:false,target:null});
 const west={...park(player),node:'west',x:45};
 const blocked={...park(companion),node:'queue',x:50.7199,target:companion.id};
 const arrival=relayState(plan,record,{player:west,companion:{...west,x:47}},ready);
 assert.equal(arrival.next,'companion');assert.equal(arrival.point,companion);
 const recovery=relayState(plan,record,{player:park(player),companion:blocked},ready);
 assert.equal(recovery.next,'player');assert.equal(recovery.point,turnout);assert.equal(recovery.yielding,true);
 const turnDone=relayState(plan,record,{player:park(turnout),companion:blocked},ready);
 assert.equal(turnDone.next,'companion');
 assert.equal(turnDone.travelling,true);
 const back=relayState(plan,record,{player:park(turnout),companion:park(companion)},ready);
 assert.equal(back.next,'player');assert.equal(back.point,player);assert.equal(back.can,false);
 assert.equal(relayState(plan,record,{player:park(player),companion:park(companion)},ready).can,true);
});
test('the departure rack stays on the original ground while the parcel is carried',()=>{
 assert.deepEqual(relayProp(plan,{step:1},4,['courtyard_mail']),{role:'player',source:props[0]});
 assert.deepEqual(relayProp(plan,{step:3},4,['new_street_surface']),{role:'companion',source:props[1]});
 assert.deepEqual(relayProp(plan,{step:3},4,['courtyard_mail']),{role:'companion'});
});
