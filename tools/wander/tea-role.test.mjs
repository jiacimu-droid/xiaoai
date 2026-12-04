import test from 'node:test';
import assert from 'node:assert/strict';
import {teaPlayerReady,teaInvitation,teaChoices,teaReplyMatches,enactTeaChoice,confirmTeaArrival} from './tea-role.mjs';
const p={id:'player_mark',x:-43,y:.19,z:-1},c={id:'partner_mark',x:-45,y:.19,z:-2};
const plan={chunk:'tea_room',interior:[-48,-41,-3,0],street:{x:-45,z:6},player:p,partner:c};
const at=n=>({...n,node:n.id,target:null,moving:false});
const first={player:at(p),companion:{...at(c),x:-45,z:5,node:'porch'}};
const ctx={chapter:4,loaded:['tea_room'],visible:true};
test('tea visit only appears from the loaded safe place, with no good duplicate',()=>{
 const offer=teaInvitation(plan,first,ctx);
 assert.deepEqual(teaChoices(offer).map(x=>x.id),['wait','teavisit']);
 assert.equal(teaChoices(offer)[1].node,c.id);
 for(const x of [{chapter:3},{loaded:[]},{visible:false}])assert.equal(teaInvitation(plan,first,{...ctx,...x}),null);
 for(const x of [{...first.companion,moving:true},{...first.companion,target:c.id},at(c)]){
  assert.equal(teaInvitation(plan,{...first,companion:x},ctx),null);
 }
 const walked={...first,player:{...first.player,x:p.x+.41}};
 assert.equal(teaPlayerReady(plan,walked,ctx),true);
 assert.equal(teaReplyMatches(offer,plan,walked,ctx),false);
 assert.equal(teaReplyMatches(offer,plan,{...first,player:{...first.player,moving:true}},ctx),false);
 assert.equal(teaReplyMatches(offer,plan,first,ctx),true);
});
test('reply cannot swap physical node; refusal stays put; blocked command never claims success',()=>{
 const offer=teaInvitation(plan,first,ctx),calls=[],r={command(role,cmd){calls.push([role,cmd]);return cmd.type==='wait';}};
 assert.equal(enactTeaChoice(r,null,{actionId:'teavisit'}),null);
 assert.equal(enactTeaChoice(r,offer,{actionId:'street'}),null);
 assert.equal(enactTeaChoice(r,offer,{actionId:'teavisit',node:'elsewhere'}),null);
 assert.equal(enactTeaChoice(r,offer,{actionId:'wait',node:'elsewhere'}).id,'wait');
 assert.deepEqual(calls,[['companion',{type:'move',node:c.id}],['companion',{type:'wait'}]]);
});
test('only visible and physically true final event grants an arrival and voice cue',()=>{
 const e={type:'arrived',role:'companion',node:c.id};
 const done={...first,companion:{...at(c),moving:true}};
 assert.equal(confirmTeaArrival(plan,done,ctx,e),true);
 assert.equal(confirmTeaArrival(plan,first,ctx,e),false);
 assert.equal(confirmTeaArrival(plan,done,{...ctx,visible:false},e),false);
 assert.equal(confirmTeaArrival(plan,done,ctx,{...e,role:'player'}),false);
 assert.equal(confirmTeaArrival(plan,{...done,companion:{...done.companion,y:4}},ctx,e),false);
});
