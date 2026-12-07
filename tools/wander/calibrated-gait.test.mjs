import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {selectAvatarGait} from './companion-locomotion.mjs';
import {bindHoldingArms} from './hand-pose.mjs';
import {bindWalkingLegs,naturalStance} from './leg-pose.mjs';

const v=(x,y,z)=>new THREE.Vector3(x,y,z);
function testRig(){
 const root=new THREE.Group(),joint=(parent,name,x,y,z)=>{
  const child=new THREE.Bone();child.name=name;child.position.set(x,y,z);parent.add(child);return child;
 };
 const hips=joint(root,'pelvis',0,.79,0),spine=joint(hips,'spine_02',0,.17,0);
 for(const [side,sign] of [['L',1],['R',-1]]){
  const leg=joint(hips,'thigh_'+side,sign*.082,-.02,0);
  const knee=joint(leg,'calf_'+side,0,-.36,0);
  joint(knee,'foot_'+side,0,-.34,-.03);
  const top=joint(spine,'upperarm_'+side,sign*.115,.21,-.02);
  const elbow=joint(top,'lowerarm_'+side,sign*.198,-.004,0);
  const hand=joint(elbow,'hand_'+side,sign*.17,-.004,0);
  joint(hand,'middle_01_'+side,sign*.06,0,0);
 }
 root.updateMatrixWorld(true);return root;
}
test('known player rigs get distinct deform-bone clips even when scaled or imported; unknown rigs keep authored clips',()=>{
 const root=testRig(),r=selectAvatarGait(THREE,root,{url:'models/player.glb'});
 assert(r?.walk&&r?.run);
 assert(selectAvatarGait(THREE,root,{url:'avatars/custom.glb',customAvatar:true})?.walk);
 assert(selectAvatarGait(THREE,root,{url:'models/player.glb',scale:2})?.walk);
 assert.equal(selectAvatarGait(THREE,new THREE.Group(),{url:'avatars/unknown.glb',customAvatar:true}),null);
 assert(root.getObjectByName('pelvis').position.distanceTo(v(0,.79,0))<1e-9);
 assert(r.run.duration<r.walk.duration*.67);
 const limbs=bindHoldingArms(root,'player'),legs=bindWalkingLegs(root,'player');
 const world=o=>o.getWorldPosition(v(0,0,0));
 const degrees=(a,b,c)=>180-180/Math.PI*world(a).sub(world(b)).angleTo(world(c).sub(world(b)));
 function play(clip){
  const mix=new THREE.AnimationMixer(root);
  const action=mix.clipAction(clip);action.play();
  let elbow=0,knee=0,lift=0,air=0;
  for(let i=0;i<54;i++){
   mix.setTime(clip.duration*i/54);root.updateMatrixWorld(true);
   const toes=legs.map(l=>world(l[2]).y);lift=Math.max(lift,...toes);
   if(toes.every(y=>y>.12))air++;
   elbow=Math.max(elbow,...limbs.map(l=>degrees(...l.joints)));
   knee=Math.max(knee,...legs.map(l=>degrees(...l)));
  }
  mix.stopAllAction();mix.uncacheRoot(root);root.updateMatrixWorld(true);
  return {elbow,knee,lift,air};
 }
 const walk=play(r.walk),run=play(r.run);
 assert(walk.elbow>20&&run.elbow>walk.elbow+18);
 assert(run.knee>walk.knee+16&&run.lift>walk.lift+.10);
 assert(run.air>=4&&walk.air<=2,JSON.stringify({walk,run}));
});

test('stance uses actual hip sides, not the order of left/right names',()=>{
 const a=naturalStance([.12,-.12],.8),b=naturalStance([-.12,.12],.8);
 assert.deepEqual(a,b.reverse());
 assert(a[0]>0&&a[1]<0&&a[0]-a[1]<.24);
 assert.equal(naturalStance([0,0],.8),null);
});

test('wide rest legs and reversed bone names do not produce crossed feet or large abduction',()=>{
 for(const reversed of [false,true]){
  const root=testRig();
  for(const side of ['L','R']){
   const h=root.getObjectByName('thigh_'+side),k=root.getObjectByName('calf_'+side);
   if(reversed)h.position.x*=-1;
   k.position.x=Math.sign(h.position.x)*.13;
  }
  root.updateMatrixWorld(true);
  const legs=bindWalkingLegs(root,'player');
  const g=selectAvatarGait(THREE,root,{url:'models/player.glb'});
  assert(g?.walk);
  const mix=new THREE.AnimationMixer(root);mix.clipAction(g.walk).play();
  for(let i=0;i<60;i++){
   mix.setTime(i*g.walk.duration/60);root.updateMatrixWorld(true);
   const feet=legs.map(l=>l[2].getWorldPosition(v(0,0,0)));
   const hips=legs.map(l=>l[0].getWorldPosition(v(0,0,0)));
   assert((feet[0].x-feet[1].x)*(hips[0].x-hips[1].x)>0,'crossed feet');
   assert(Math.abs(feet[0].x-feet[1].x)<.19,'feet too wide');
  }
  mix.stopAllAction();mix.uncacheRoot(root);
 }
});

test('recognized Hashira hierarchy works independent of avatar name, and idle keeps unrelated tracks',()=>{
 const root=new THREE.Group();
 const bone=(parent,name,x,y,z)=>{const o=new THREE.Bone();o.name=name;o.position.set(x,y,z);parent.add(o);return o;};
 const h=bone(root,'C_Hips_1',0,.88,0),s=bone(h,'C_Spine_2',0,.15,0);
 for(const [side,sign] of [['L',1],['R',-1]]){
  const t=bone(h,side+'_Thigh_1',sign*.1,0,0),k=bone(t,side+'_Calf_1',sign*.14,-.36,0);
  bone(k,side+'_Foot_1',sign*.06,-.39,0);
  const u=bone(s,side+'_UpperArm_1',sign*.12,.1,0),e=bone(u,side+'_Forearm_1',sign*.2,0,0);
  bone(e,side+'_Hand_1',sign*.17,0,0);
 }
 root.updateMatrixWorld(true);
 const breath=new THREE.VectorKeyframeTrack(s.name+'.scale',[0,1],[1,1,1,1.02,1,1]);
 const idle=new THREE.AnimationClip('idle',1,[breath]);
 const g=selectAvatarGait(THREE,root,{customAvatar:true,url:'avatars/giyu.glb'},idle);
 assert(g?.walk&&g.run&&g.idle);
 assert(g.idle.tracks.some(t=>t.name===breath.name&&t.values[3]===breath.values[3]));
 const legs=bindWalkingLegs(root,'hashira'),mix=new THREE.AnimationMixer(root);
 for(const clip of [g.idle,g.walk,g.run]){
  mix.stopAllAction();mix.clipAction(clip).reset().play();
  for(let i=0;i<40;i++){
   mix.setTime(clip.duration*i/40);root.updateMatrixWorld(true);
   const feet=legs.map(l=>l[2].getWorldPosition(v(0,0,0)));
   const hips=legs.map(l=>l[0].getWorldPosition(v(0,0,0)));
   assert((feet[0].x-feet[1].x)*(hips[0].x-hips[1].x)>0);
   assert(Math.abs(feet[0].x-feet[1].x)<.24);
  }
 }
 mix.stopAllAction();mix.uncacheRoot(root);
});
