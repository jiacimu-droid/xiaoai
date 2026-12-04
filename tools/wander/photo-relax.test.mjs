import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {relaxForPhoto} from './photo-relax.mjs';

for(const flat of [false,true]){
 test('shutter relaxes real arm segments and restores '+(flat?'parallel':'hierarchical')+' bones exactly',()=>{
  const root=new THREE.Group();
  root.position.set(2,.12,6);root.rotation.y=.43;root.scale.setScalar(.9);
  const arms=[-1,1].map(side=>{
   const upper=new THREE.Bone(),elbow=new THREE.Bone(),wrist=new THREE.Bone();
   root.add(upper);upper.position.set(side*.22,1.44,0);
   if(flat){root.add(elbow,wrist);elbow.position.set(side*.49,1.23,0);wrist.position.set(side*.74,1.02,.05);}
   else{upper.add(elbow);elbow.add(wrist);elbow.position.set(side*.27,-.21,0);wrist.position.set(side*.25,-.21,.05);}
   return {flat,joints:[upper,elbow,wrist]};
  });
  const pose=()=>arms.flatMap(({joints})=>joints.map(b=>[...b.position.toArray(),...b.quaternion.toArray()]));
  const world=()=>arms.map(({joints})=>joints.map(b=>b.getWorldPosition(new THREE.Vector3())));
  const start=pose(),before=world(),rootBefore=root.position.clone();
  const restore=relaxForPhoto(THREE,{root,arms});
  try{
   const after=world();
   for(let i=0;i<2;i++){
    assert.ok(after[i][2].y<before[i][2].y-.06);
    assert.ok(after[i][0].distanceTo(before[i][0])<1e-9);
    for(let j=0;j<2;j++)assert.ok(Math.abs(after[i][j].distanceTo(after[i][j+1])-before[i][j].distanceTo(before[i][j+1]))<1e-8);
   }
   assert.ok(root.position.equals(rootBefore));
  }finally{restore();}
  assert.deepEqual(pose(),start);
 });
}
test('unrecognized actor is left untouched',()=>{
 const root=new THREE.Group();root.rotation.y=.4;
 const snapshot=root.quaternion.toArray();
 relaxForPhoto(THREE,{root,arms:null})();
 assert.deepEqual(root.quaternion.toArray(),snapshot);
});
