import test from 'node:test';
import assert from 'node:assert/strict';
import {handholdStation,handholdState,createHandholdInvitation,createHandLeadInput,HOLD_ALTERNATIVES} from './handhold.mjs';

const p={id:'p',x:5,y:.17,z:1},q={id:'q',x:5.87,y:.17,z:1};
const chunk={id:'next_street_details',url:'models/nextstreet_original_props.glb',minX:4,maxX:8,minZ:-1,maxZ:3};
const m={layout:{nodes:[p,q],chunks:[chunk],terrain:{walkable:[[4,8,-1,3]],obstacles:[]}},
 appearance:{handhold:{chunk:chunk.id,player:p.id,companion:q.id,yaw:0}}};
const station=handholdStation(m);
const at=n=>({...n,node:n.id,target:null,moving:false});
const snap={player:at(p),companion:at(q)},loaded=[chunk.id];

test('only a compatible physical station and two stationary mapped actors may start',()=>{
 assert(station);
 assert.equal(handholdStation({layout:m.layout}),null);
 assert.equal(handholdStation({...m,appearance:{handhold:{...m.appearance.handhold,yaw:Math.PI/2}}}),null);
 assert.equal(handholdStation({...m,layout:{...m.layout,chunks:[]}}),null);
 assert.equal(handholdStation({...m,layout:{...m.layout,terrain:{...m.layout.terrain,obstacles:[[5.41,5.45,.8,1.2]]}}}),null);
 assert.equal(handholdState(station,snap,3,loaded,true),null);
 assert(handholdState(station,snap,4,loaded,true).ready);
 assert(!handholdState(station,snap,4,loaded,false).ready);
 assert(!handholdState(station,snap,4,[],true).ready);
 assert(!handholdState(station,{...snap,companion:{...snap.companion,target:'else'}},4,loaded,true).ready);
 assert(!handholdState(station,{...snap,player:{...snap.player,node:q.id}},4,loaded,true).ready);
});
test('invitation accepts a specific live affirmative decision, preserves decline and rejects late responses',()=>{
 assert.deepEqual(HOLD_ALTERNATIVES.map(x=>x.id),['holdhands','wait']);
 const invite=createHandholdInvitation(),yes={mode:'role',role:'selected',action:'holdhands',ready:true};
 assert.equal(invite.issue('role',''),null);
 const a=invite.issue('role','selected');
 assert.equal(invite.issue('role','selected'),null);
 assert.equal(invite.settle(a,{...yes,role:'someone-else'}),'stale');
 invite.cancel();
 assert.equal(invite.settle(a,yes),'stale');
 const b=invite.issue('role','selected');
 assert.equal(invite.settle(b,{...yes,ready:false}),'stale');
 const c=invite.issue('role','selected');
 assert.equal(invite.settle(c,{...yes,action:'wait'}),'decline');
 assert.equal(invite.settle(c,yes),'stale');
 const d=invite.issue('role','selected');
 assert.equal(invite.settle(d,yes),'accept');
 const e=invite.issue('local','');
 assert.equal(invite.settle(e,{...yes,mode:'local',role:''}),'accept');
});

test('a held stick after consent leads as soon as the hands make contact',()=>{
 const input=createHandLeadInput();
 const stage=handStatus=>({handStatus,playerLeadsHands:true});
 assert.equal(input.mode(stage('positioning'),true,true),'wait');
 assert.equal(input.needsReplay(stage('aligning')),false);
 assert.equal(input.mode(stage('aligning'),true,true),'wait');
 assert.equal(input.needsReplay(stage('walking')),true);
 assert.equal(input.mode(stage('walking'),true,true),'lead');
 assert.equal(input.needsReplay(stage('walking')),false);
 assert.equal(input.mode(stage('walking'),true,false),'lead','neutral releases the led movement, not the hands');
});

test('released or aborted directions do not spill into a later walk or an ordinary solo move',()=>{
 const input=createHandLeadInput();
 const aligning={handStatus:'aligning',playerLeadsHands:true},walking={handStatus:'walking',playerLeadsHands:true};
 input.mode(aligning,true,true);
 assert.equal(input.mode(aligning,true,false),'wait');
 assert.equal(input.needsReplay(walking),false);
 input.mode(aligning,true,true);
 assert.equal(input.needsReplay({handStatus:'unreachable'}),true);
 assert.equal(input.mode({handStatus:'unreachable'},true,true),'wait');
 assert.equal(input.mode({handStatus:'idle'},true,true),'wait');
 assert.equal(input.mode({handStatus:'idle'},true,false),'normal');
 assert.equal(input.mode({handStatus:'idle'},true,true),'normal');
 assert.equal(input.mode(aligning,false,true),'normal','companion control does not queue a player direction');
});

import {createGreeting,gesturePhase,greetingEligible} from './greeting.mjs';

test('greetings need two stationary visible bodies with space and cleanly stop on motion or transition',()=>{
 const v={player:{x:0,y:0,z:0,target:null,moving:false},companion:{x:1.5,y:0,z:0,target:null,moving:false}};
 const clear=()=>true,m=createGreeting();
 assert.equal(greetingEligible(v,'player','wave',()=>false),false);
 assert.equal(greetingEligible({...v,companion:{...v.companion,y:.4}},'player','wave',clear),false);
 assert.equal(greetingEligible({...v,companion:{...v.companion,x:1}},'player','wave',clear),false);
 assert.equal(greetingEligible({...v,companion:{...v.companion,x:1}},'player','nod',clear),true);
 assert(m.begin('player','wave',v,clear));
 assert.equal(m.begin('companion','nod',v,clear),false);
 assert.equal(m.step(v,true,50).elapsed,.10);
 assert.equal(m.step({...v,player:{...v.player,moving:true}},true,.1),null);
 assert(m.begin('companion','nod',v,clear));
 assert.equal(m.step(v,false,.10),null);
 assert(m.begin('companion','wave',v,clear));
 for(let i=0;i<24;i++)m.step(v,true,.10);
 assert.equal(m.current(),null);
});
test('gesture timing eases into and out of the same neutral pose and gives the wave changing direction',()=>{
 assert.equal(gesturePhase('wave',0).weight,0);
 assert.equal(gesturePhase('wave',2.36).weight,0);
 assert(gesturePhase('wave',.55).beat>0&&gesturePhase('wave',.91).beat<0);
 assert.equal(gesturePhase('wave',1).weight,1);
 assert(gesturePhase('nod',.75).nod>.22);
 assert.equal(gesturePhase('nod',1.48).nod,0);
});
