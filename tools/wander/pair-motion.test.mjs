import test from 'node:test';
import assert from 'node:assert/strict';
import {createPairMotion,createLedPairMotion} from './pair-motion.mjs';
import {createWanderWorld,createWalkSurface} from './world-core.mjs';
import {createHandholdInvitation,handholdStation} from './handhold.mjs';
const p=(id,x,z)=>({id,x,y:.17,z});
const pa=p('a',7.10,1.4),pb=p('b',7.10,2.27),ea=p('ea',1,1.4),eb=p('eb',1,2.27),hub=p('hub',3,.6);
const deck={x:0,z:0,dx:.5,dz:.5,width:18,depth:8,cm:Array(144).fill(17)};
const terrain={walkable:[[0,8.5,0,3.5]],obstacles:[],deck};
const layout={terrain,nodes:[pa,pb,ea,eb,hub],edges:[['ea','hub'],['eb','hub'],['a','hub'],['b','hub']],
 spawn:{player:'a',companion:'b'},chunks:[{id:'next_street_details',url:'models/nextstreet_original_props.glb',minX:0,maxX:8.5,minZ:0,maxZ:3.5}]};
const appearance={handwalk:{chunk:'next_street_details',player:'a',companion:'b',endPlayer:'ea',endCompanion:'eb',yaw:-Math.PI/2}};
const lane=handholdStation({layout,appearance},'walk').tracks;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
test('walk invitation never treats standing acceptance as consent to travel',()=>{
 const invitation=createHandholdInvitation();
 let token=invitation.issue('role','real','walk');
 assert.equal(invitation.settle(token,{mode:'role',role:'real',action:'holdhands',intent:'walk',ready:true}),'invalid');
 token=invitation.issue('role','real','walk');
 invitation.cancel();
 assert.equal(invitation.settle(token,{mode:'role',role:'real',action:'walkhands',intent:'walk',ready:true}),'stale');
 token=invitation.issue('role','real','walk');
 assert.equal(invitation.settle(token,{mode:'role',role:'real',action:'walkhands',intent:'walk',ready:true}),'accept');
 assert.equal(handholdStation({layout,appearance}),null,'old standalone kind stays independent');
});
test('pair stays in place until accepted, walks both bodies and arrives exactly once',()=>{
 const w=createWanderWorld(layout),start=w.snapshot();
 w.tick(.1);assert.deepEqual(w.snapshot(),start);
 assert(w.beginPairWalk(lane));assert(!w.beginPairWalk(lane));
 w.tick(5);assert(Math.abs(w.snapshot().player.x-(pa.x-.078))<1e-8);
 for(let i=0;i<120;i++){
  w.tick(.1);const {player,companion}=w.snapshot();
  assert(Math.abs(distance(player,companion)-.87)<1e-8);
 }
 assert.equal(w.pairStatus().kind,'arrived');assert.equal(w.snapshot().player.x,ea.x);
 assert.equal(w.snapshot().companion.x,eb.x);assert.equal(w.snapshot().player.moving,false);
 assert.equal(w.snapshot().companion.animation,'idle');
});
test('walk restores independent controls instantly on either actor taking over or leaving',()=>{
 for(const [role,cmd] of [['player',{type:'drive',x:1,z:0}],['companion',{type:'move',node:'hub'}],['player',null]]){
  const w=createWanderWorld(layout);
  assert(w.beginPairWalk(lane));for(let i=0;i<12;i++)w.tick(.1);
  const before=w.snapshot();
  assert(cmd?w.command(role,cmd):w.stopPairWalk());
  assert.equal(w.pairStatus().kind,'cancelled');
  assert.equal(w.snapshot().player.x,before.player.x);assert.equal(w.snapshot().companion.x,before.companion.x);
  w.tick(.1);assert.equal(w.pairStatus().kind,'cancelled');
  if(!cmd)assert.equal(w.snapshot().player.x,before.player.x);
 }
});
test('missing ground samples and new obstacles stop both at the last accepted position',()=>{
 const actual=createWalkSurface(terrain);let blocked=false;
 const clock=createPairMotion({surface:{...actual,allowed:(x,z)=>!blocked&&actual.allowed(x,z)}});
 assert(clock.begin(lane,createWanderWorld(layout).snapshot(),true));
 blocked=true;assert.deepEqual(clock.step(.1),{kind:'blocked'});assert.equal(clock.step(.1),null);
 assert.equal(handholdStation({layout:{...layout,terrain:{...terrain,obstacles:[[4,4.1,1,3]]}},appearance},'walk'),null);
});

import {createHandAlignment,localHandLane,localHandStartMatches} from './pair-motion.mjs';
test('nearby open street supports actual ten-metre paired travel after a short physical alignment',()=>{
 const surface=createWalkSurface({walkable:[[-15,15,-15,15]]});
 const stance={player:{x:0,y:0,z:0,yaw:0,target:null,moving:false},companion:{x:1.4,y:0,z:.1,target:null,moving:false}};
 const floor={...surface,heightAt:(x,z)=>surface.allowed(x,z)?0:null};
 const trail=localHandLane(floor,stance);
 assert(trail);
 assert(localHandStartMatches(trail,stance));
 assert(!localHandStartMatches(trail,{...stance,player:{...stance.player,x:.15}}));
 const align=createHandAlignment(floor);
 assert(align.begin(trail,stance));
 let state;for(let i=0;i<30;i++){state=align.step(.1);if(state.kind==='ready')break;}
 assert.equal(state.kind,'ready');
 const pair=createPairMotion({surface:floor});
 const snapshot=Object.fromEntries(Object.entries(state.poses).map(([k,p])=>[k,{...p,target:null}]));
 assert(pair.begin(trail.tracks,snapshot,true));
 let moved;for(let i=0;i<160;i++){moved=pair.step(.1);if(moved.kind==='arrived')break;}
 assert.equal(moved.kind,'arrived');
 assert(Math.abs(Math.hypot(moved.poses.player.x-snapshot.player.x,moved.poses.player.z-snapshot.player.z)-10)<1e-5);
});
test('space that only looks wide must not let a pair cross a divider or a different floor',()=>{
 const actual=createWalkSurface({walkable:[[-15,15,-15,15]],obstacles:[[.55,.85,-15,15]]});
 const v={player:{x:0,y:0,z:0,target:null,moving:false},companion:{x:1.45,y:0,z:0,target:null,moving:false}};
 assert.equal(localHandLane({...actual,heightAt:()=>0},v),null);
 assert.equal(localHandLane({...actual,heightAt:()=>0},{...v,companion:{...v.companion,y:.22}}),null);
 assert.equal(localHandLane({...actual,heightAt:()=>0},{...v,companion:{...v.companion,x:4}}),null);
});

import {Bone,Group} from '../live2d/node_modules/three/build/three.module.js';
import {bindHoldingArms,isReviewedPairAvatar} from './hand-pose.mjs';
import {bindWalkingLegs} from './leg-pose.mjs';
test('custom handhold uses only reviewed pack avatars with actual complete limb chains',()=>{
 const cfg={url:'avatars/sanemi.glb',customAvatar:true};
 for(const id of ['sanemi','obanai','giyu','gyomei','mitsuri','muichiro','kyojuro','tengen','shinobu'])
  assert.equal(isReviewedPairAvatar({...cfg,url:'avatars/'+id+'.glb'}),true);
 for(const variants of [{url:'avatars/fake.glb'},{scale:.93},{yawOffset:Math.PI},{customAvatar:false}]){
  assert.equal(isReviewedPairAvatar({...cfg,...variants}),false);
 }
 const model=new Group();
 const add=(parent,name)=>{
  const b=new Bone();b.name=name;parent.add(b);return b;
 };
 for(const s of ['L','R']){
  for(const parts of [['UpperArm_1','Forearm_1','Hand_1','FingerC_2'],['Thigh_1','Calf_1','Foot_1']]){
   let parent=model;for(const part of parts)parent=add(parent,s+'_'+part);
  }
 }
 assert.equal(bindHoldingArms(model,'player'),null);
 assert.equal(bindWalkingLegs(model,'companion'),null);
 assert.deepEqual(bindHoldingArms(model,'hashira').map(a=>a.knuckle.name),['L_FingerC_2','R_FingerC_2']);
 assert.deepEqual(bindWalkingLegs(model,'hashira').map(a=>a[2].name),['R_Foot_1','L_Foot_1']);
 add(model,'L_Forearm_1');
 assert.equal(bindHoldingArms(model,'hashira'),null,'duplicate names must not bind the wrong joint');
 model.getObjectByName('R_Foot_1').removeFromParent();
 assert.equal(bindWalkingLegs(model,'hashira'),null,'an incomplete leg cannot be posed');
});

test('Shinobu uses her weighted elbow, wrist and ankle chains rather than the other Hashira names',()=>{
 const model=new Group(),legRoot=new Group();model.add(legRoot);
 for(const side of ['left','right']){
  for(const [prefix,parts,root] of [['arm',['shoulder_2','elbow','wrist','finger_3b'],model],
   ['leg',['thigh','knee','ankle'],legRoot]]){
   let parent=root;
   for(const part of parts){const joint=new Bone();joint.name=prefix+'_'+side+'_'+part;parent.add(joint);parent=joint;}
  }
 }
 assert.equal(bindHoldingArms(model,'hashira'),null);
 assert.equal(bindWalkingLegs(model,'hashira'),null);
 assert.deepEqual(bindHoldingArms(model,'shinobu').map(a=>a.joints[2].name),['arm_left_wrist','arm_right_wrist']);
 assert.deepEqual(bindWalkingLegs(model,'shinobu').map(a=>a[2].name),['leg_right_ankle','leg_left_ankle']);
 model.getObjectByName('arm_right_wrist').removeFromParent();
 assert.equal(bindHoldingArms(model,'shinobu'),null);
});

test('player-led stroll waits for input, follows both sides past the old endpoint, and pauses without releasing',()=>{
 const flat=createWalkSurface({walkable:[[-30,30,-30,30]],obstacles:[],deck:{
  x:-30,z:-30,dx:1,dz:1,width:61,depth:61,cm:Array(3721).fill(17)
 }});
 const pair=createLedPairMotion(flat);
 const p={x:0,y:.17,z:0,yaw:0,moving:false,target:null},c={...p,x:.88};
 assert.equal(pair.begin({player:p,companion:c},0),true);
 for(let i=0;i<200;i++)assert.deepEqual(pair.step(.10).poses,{player:pose(p),companion:pose(c)});
 assert.equal(pair.drive(0,1),true);
 let state;
 for(let i=0;i<165;i++)state=pair.step(.1);
 assert(state.poses.player.z>12.7);
 assert.equal(state.kind,'walking');
 const stopped=state.poses;
 pair.drive(0,0);
 for(let i=0;i<40;i++)assert.deepEqual(pair.step(.1).poses,stopped);
 pair.drive(-1,0);
 for(let i=0;i<80;i++)state=pair.step(.1);
 assert(state.poses.player.x<-4.5&&state.poses.companion.z>state.poses.player.z);
 assert(Math.abs(distance(state.poses.player,state.poses.companion)-.88)<1e-8);
 assert(pair.clear());assert.equal(pair.step(.1),null);
});
function pose({x,y,z,yaw}){return {x,y,z,yaw};}

test('a wall on only the companion side stops the pair without pulling, crossing or releasing',()=>{
 const flat={allowed:()=>true,heightAt:()=>.17,
  clearLine:(a,b)=>!(a.z<1.5&&b.z>=1.5&&b.x>.65)&&!(b.z>=1.5&&b.x>.65)};
 const pair=createLedPairMotion(flat);
 const p={x:0,y:.17,z:0,yaw:0,moving:false,target:null};
 assert(pair.begin({player:p,companion:{...p,x:.88}},0));
 pair.drive(0,1);
 let frame;
 for(let i=0;i<90;i++)frame=pair.step(.1);
 assert(frame.blocked);assert(frame.poses.player.z<1.5);
 assert.equal(frame.poses.player.z,frame.poses.companion.z);
 assert(frame.poses.player.z>1.3);
 pair.drive(0,0);
 assert.deepEqual(pair.step(.1).poses,frame.poses);
 assert(pair.active());
});

test('world drive only accepts input from the player while they lead; stopping the pair restores independent control',()=>{
 const world=createWanderWorld(layout);
 assert(world.beginPairWalk(lane,-Math.PI/2));
 assert.equal(world.command('companion',{type:'drive',x:-1,z:0}),false);
 assert.equal(world.snapshot().player.x,pa.x);
 assert(world.command('player',{type:'drive',x:-1,z:0}));
 for(let i=0;i<20;i++)world.tick(.1);
 assert(world.snapshot().player.x<pa.x-1.5);
 assert(world.snapshot().companion.x<pb.x-1.5);
 assert(world.command('player',{type:'drive',x:0,z:0}));
 const stopped=world.snapshot();
 for(let i=0;i<20;i++)world.tick(.1);
 assert.equal(world.snapshot().player.x,stopped.player.x);
 assert.equal(world.pairStatus().kind,'walking');
 assert(world.stopPairWalk());
 assert(world.command('player',{type:'drive',x:-1,z:0}));
 for(let i=0;i<10;i++)world.tick(.1);
 assert(world.snapshot().player.x<stopped.player.x-1.5);
 assert.equal(world.snapshot().companion.x,stopped.companion.x);
});

test('player-led handhold can start in a small level pocket without a long runway',()=>{
 const surface=createWalkSurface({walkable:[[-.38,1.26,-.40,.40]]});
 const floor={...surface,heightAt:(x,z)=>surface.allowed(x,z)?0:null};
 const stance={player:{x:0,y:0,z:0,yaw:0,target:null,moving:false},companion:{x:.88,y:0,z:0,target:null,moving:false}};
 assert.equal(localHandLane(floor,stance),null);
 const lane=localHandLane(floor,stance,{playerLeads:true});
 assert(lane);
 const alignment=createHandAlignment(floor);
 assert(alignment.begin(lane,stance));
 let pose;for(let i=0;i<30;i++){pose=alignment.step(.1);if(pose.kind==='ready')break;}
 assert.equal(pose.kind,'ready');
 const pair=createLedPairMotion(floor);
 const ready=Object.fromEntries(Object.entries(pose.poses).map(([k,v])=>[k,{...v,target:null}]));
 assert(pair.begin(ready,lane.yaw));
 pair.drive(0,1);
 let blocked=false;for(let i=0;i<100;i++)blocked=pair.step(.1).blocked||blocked;
 assert(blocked);
 const wall=createWalkSurface({walkable:[[-2,2,-2,2]],obstacles:[[.4,.48,-2,2]]});
 assert.equal(localHandLane({...wall,heightAt:()=>0},stance,{playerLeads:true}),null);
});
