import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {selectAvatarGait} from './companion-locomotion.mjs';
import {bindHoldingArms} from './hand-pose.mjs';
import {bindWalkingLegs} from './leg-pose.mjs';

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
test('the stock player gets distinct deform-bone clips, while unsupported custom models keep authored clips',()=>{
 const root=testRig(),r=selectAvatarGait(THREE,root,{url:'models/player.glb'});
 assert(r?.walk&&r?.run);
 assert.equal(selectAvatarGait(THREE,root,{url:'models/player.glb',customAvatar:true}),null);
 assert.equal(selectAvatarGait(THREE,root,{url:'models/player.glb',scale:2}),null);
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
