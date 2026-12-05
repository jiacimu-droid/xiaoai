import * as T from '../live2d/node_modules/three/build/three.module.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {bindStandingArms} from './relaxed-hands.mjs';
import {relaxForPhoto} from './photo-relax.mjs';

const pos=b=>b.getWorldPosition(new T.Vector3());
function rig(flat){
 const root=new T.Group();
 const arms=[-1,1].map(sign=>{
  const [u,e,w]=[new T.Bone(),new T.Bone(),new T.Bone()];
  root.add(u);u.position.set(sign*.16,1.23,0);
  if(flat){
   root.add(e,w);e.position.set(sign*.215,1.14,-.01);w.position.set(sign*.345,.94,.002);
  }else{
   u.add(e);e.position.set(sign*.07,-.15,-.01);e.add(w);w.position.set(sign*.09,-.20,-.005);
  }
  return {flat,joints:[u,e,w]};
 });
 const clip=new T.AnimationClip('idle',1,[]);
 return {root,arms,clip};
}
for(const [role,flat] of [['player',false],['companion',true]]){
 test(role+' has a separate, closer standing arm pose and restores the no-contact base',()=>{
  const {root,arms,clip}=rig(flat);
  const original=arms.map(a=>a.joints.map(pos));
  const lens=original.map(([a,b,c])=>[a.distanceTo(b),b.distanceTo(c)]);
  const exposure=relaxForPhoto(T,{root,arms});
  const photo=arms.map(a=>Math.abs(pos(a.joints[2]).x));exposure();
  const layer=bindStandingArms(T,root,arms,clip,role);
  assert(layer);
  assert.equal(layer.apply('walk',.1),undefined);
  for(let i=0;i<30;i++){layer.clear();layer.apply('idle',.10);}
  assert(layer.active());
  for(const [i,arm] of arms.entries()){
   const [u,e,w]=arm.joints.map(pos);
   assert(Math.abs(w.x)<Math.abs(original[i][2].x)-.030);
   assert(Math.abs(w.x)<photo[i]-.006);
   assert(u.distanceTo(original[i][0])<1e-8);
   assert(Math.abs(u.distanceTo(e)-lens[i][0])<1e-8);
   assert(Math.abs(e.distanceTo(w)-lens[i][1])<1e-8);
   assert(w.z>e.z,'the elbow is softened forwards rather than locked straight');
  }
  layer.clear();layer.reset();layer.apply('walk',.1);
  assert.equal(layer.active(),false);
  for(const [i,arm] of arms.entries())assert.deepEqual(arm.joints.map(b=>pos(b).toArray()),original[i].map(v=>v.toArray()));
 });
}
