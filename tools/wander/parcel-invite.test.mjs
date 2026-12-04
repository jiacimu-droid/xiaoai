import assert from 'node:assert/strict';import test from 'node:test';
import {parcelDecision,parcelOpportunity,parcelTrip,RELAY_CHOICES} from './parcel-invite.mjs';
const node=(id,x)=>({id,x,y:.17,z:.4});
const [a,b,c,d]=[node('left',0),node('right',2),node('drop-player',5),node('drop-partner',7)];
const pose=n=>({...n,node:n.id,moving:false,target:null});
const hand={player:pose(a),companion:pose(b)},arrival={player:pose(c),companion:pose(d)};
const plan={stages:{2:{player:a,companion:b,check:['road']},3:{player:c,companion:d,check:['drop']}}};
const scene={chapter:4,loaded:['road','drop']},rect={step:2,count:3},ticket={role:'actual-role',count:3};
test('parcel invitation needs the real unchanged handoff scene and exact parked avatars',()=>{
 assert.ok(parcelOpportunity(plan,rect,hand,scene));
 assert.equal(parcelOpportunity(plan,{...rect,step:1},hand,scene),false);
 assert.equal(parcelOpportunity(plan,rect,hand,{...scene,loaded:['drop']}),false);
 assert.equal(parcelOpportunity(plan,rect,{...hand,companion:{...pose(b),moving:true}},scene),false);
 assert.equal(parcelOpportunity(plan,rect,{...hand,player:{...pose(a),y:.5}},scene),false);
 assert.deepEqual(RELAY_CHOICES.map(x=>x.id),['wait','street']);
});
test('request is bound to the same role, activity record, stage and current foreground',()=>{
 const now={role:ticket.role,record:rect,ready:true,foreground:true};
 assert.equal(parcelDecision(ticket,{actionId:'wait'},now),'declined');
 assert.equal(parcelDecision(ticket,{actionId:'street'},now),'take');
 assert.equal(parcelDecision(ticket,{actionId:'gate'},now),'failed');
 for(const invalid of [{role:'other'},{ready:false},{foreground:false},{record:{step:2,count:4}},{record:{step:3,count:3}}]){
   assert.equal(parcelDecision(ticket,{actionId:'street'},{...now,...invalid}),'stale');
 }
});
test('delivery must be actual arrival of both bodies in front of original machine',()=>{
 const during={...scene,ticket,role:ticket.role,foreground:true};
 const record={...rect,step:3};
 assert.equal(parcelTrip(plan,record,arrival,during),'deliver');
 assert.equal(parcelTrip(plan,record,{...arrival,companion:{...pose(b),target:d.id}},during),'travel');
 assert.equal(parcelTrip(plan,record,{...arrival,companion:{...pose(d),moving:true}},during),'travel');
 assert.equal(parcelTrip(plan,record,{...arrival,player:pose(a)},during),'wait-player');
 assert.equal(parcelTrip(plan,record,arrival,{...during,loaded:['road']}),'wait-player');
 assert.equal(parcelTrip(plan,record,{...arrival,companion:{...pose(d),target:b.id}},during),'cancel');
 assert.equal(parcelTrip(plan,record,arrival,{...during,role:'changed'}),'cancel');
 assert.equal(parcelTrip(plan,record,arrival,{...during,foreground:false}),'cancel');
});
