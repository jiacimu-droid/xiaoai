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
