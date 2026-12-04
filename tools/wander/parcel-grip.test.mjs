import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {PARCEL_HANDLE_Y,bindParcelGrip} from './parcel-grip.mjs';
import {makeParcelProp} from './parcel-prop.mjs';

function hand(wristName,knuckleName){
 const root=new THREE.Group(),wrist=new THREE.Bone(),knuckle=new THREE.Bone();
 wrist.name=wristName;knuckle.name=knuckleName;
 wrist.position.set(-.30,.80,0);knuckle.position.set(0,-.06,0);
 root.add(wrist);wrist.add(knuckle);return {root,wrist,knuckle};
}

test('the carry socket follows verified palm bones and rejects absent or ambiguous chains',()=>{
 const p=new THREE.Vector3();
 for(const names of [['handr','middle1r'],['hand_R','middle_01_R'],['R_Hand_1','R_FingerC_1'],['arm_right_wrist','arm_right_finger_3a']]){
  const {root,wrist,knuckle}=hand(...names);
  const grip=bindParcelGrip(THREE,root);assert.equal(grip(p),true);
  assert.ok(Math.abs(p.y-(.8-.06*.58))<.0001);
  const before=wrist.position.clone();
  root.position.set(12,2,4);root.rotation.y=.7;assert.equal(grip(p),true);
  assert.ok(Math.abs(p.y-(2.8-.06*.58))<.0001);assert.deepEqual(wrist.position,before);
  const duplicate=new THREE.Bone();duplicate.name=wrist.name;root.add(duplicate);
  assert.equal(bindParcelGrip(THREE,root),null);root.remove(duplicate);
  root.add(knuckle);assert.equal(bindParcelGrip(THREE,root),null);
 }
});

test('pickup hangs below the hand after the blend, and leaves the source rack at fixed ground',()=>{
 const scene=new THREE.Scene(),parcel=makeParcelProp(THREE,scene),[root]=scene.children;
 const [rack,bag]=root.children,snap={player:{x:4,y:0,z:8,yaw:0}};
 const source={x:4.5,y:.12,z:8.4},grip=new THREE.Vector3(4.24,.91,8.09);
 const bind=(role,target)=>{assert.equal(role,'player');target.copy(grip);return true;};
 parcel.set({pos:source});parcel.update(snap,bind,.02);
 assert.equal(rack.visible,true);assert.equal(bag.position.y,.42);
 parcel.set({role:'player',source});parcel.update(snap,bind,.02);
 assert.ok(bag.position.distanceTo(new THREE.Vector3(source.x,.42,source.z))<.015);
 parcel.update(snap,bind,.30);
 assert.ok(bag.position.clone().add(new THREE.Vector3(0,PARCEL_HANDLE_Y,0)).distanceTo(grip)<.00001);
 assert.deepEqual(rack.position.toArray(),[source.x,source.y,source.z]);assert.equal(rack.visible,true);
 grip.z+=3;parcel.set({role:'player'});parcel.update(snap,bind,.02);
 assert.equal(rack.visible,false);assert.equal(bag.position.z,grip.z);
 parcel.set(null);parcel.update(snap,bind,.02);assert.equal(root.visible,false);
 parcel.dispose();assert.equal(scene.children.length,0);
});
