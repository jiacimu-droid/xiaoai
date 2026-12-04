import assert from 'node:assert/strict';import test from 'node:test';
import {stationOpportunity, stationChoices, sameStationChoice, stationReplyFits} from './station-role.mjs';
const plan={partner:{id:'near_other_sign'},exitPartner:{id:'outside_partner'},exitPlayer:{id:'outside_player'}};
const view={player:{x:121,z:13},companion:{x:120,z:13}};
const base={near:true,ready:true,done:false,clues:1,partnerAt:false,exitPartner:false};
test('route proposal is optional, and only available at a real loaded station',()=>{
 for(const state of [{...base,ready:false},{...base,near:false},{...base,done:true},{...base,partnerAt:true},{...base,clues:2}]){
  assert.equal(stationOpportunity(plan,view,state),null);
 }
 const offer=stationOpportunity(plan,view,base);
 assert.deepEqual(stationChoices(offer).map(o=>o.id),['wait','follow','street']);
 assert.equal(stationChoices(offer)[2].node,plan.partner.id);
});
test('a stale station phase or a move outside does not authorize routing on reply',()=>{
 const offer=stationOpportunity(plan,view,base);
 assert(sameStationChoice(offer,stationOpportunity(plan,view,base)));
 assert(!sameStationChoice(offer,stationOpportunity(plan,view,{...base,near:false})));
 const result=stationOpportunity(plan,view,{...base,clues:3});
 assert.equal(result.node,plan.exitPartner.id);
 assert(!sameStationChoice(offer,result));
 assert(!sameStationChoice(result,stationOpportunity(plan,view,{...base,clues:3,exitPartner:true})));
});

test('background, displacement and routing toward the same spot invalidate or suppress choice',()=>{
 const offer=stationOpportunity(plan,view,base),pending={offer,origin:view.player};
 assert(stationReplyFits(pending,view,offer));
 assert(!stationReplyFits(pending,view,offer,false));
 assert(!stationReplyFits(pending,{...view,player:{x:123.5,z:13}},offer));
 assert(!stationReplyFits(pending,view,stationOpportunity(plan,view,{...base,clues:3})));
 assert.equal(stationOpportunity(plan,{...view,companion:{...view.companion,target:plan.partner.id}},base),null);
});

test('a pending reply can accompany already planned walking to the same real exit only',()=>{
 const walking={...view,player:{x:135,z:12,target:plan.exitPlayer.id}};
 const offer=stationOpportunity(plan,walking,{...base,clues:3}),pending={offer,origin:walking.player};
 const ahead={...view,player:{x:128,z:12,target:plan.exitPlayer.id}};
 assert(stationReplyFits(pending,ahead,offer));
 const parked={...view,player:{x:125,z:12,target:null}};
 assert(stationReplyFits(pending,parked,{...offer,playerAtExit:true}));
 assert(!stationReplyFits(pending,parked,offer));
 assert(!stationReplyFits(pending,{...view,player:{x:134,z:12,target:'different'}},offer));
});
