import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {bindSanemiWaveHand} from './sanemi-wave-hand.mjs';

function rig(){
 const root=new T.Group(),wrist=new T.Bone(),digits=[];
 wrist.name='R_Hand_1';root.add(wrist);
 for(const [i,n] of [...'ABCDE'].entries()){
  const a=new T.Bone(),b=new T.Bone();a.name='R_Finger'+n+'_1';b.name='R_Finger'+n+'_2';
  a.position.set(-.012,i===0?-.013:0,.027-i*.008);
  b.position.set(-.070,i===0?-.017:0,i===0?.024:0);
  wrist.add(a);a.add(b);digits.push(a);
 }
 return {root,wrist,digits};
}
test('Sanemi wave opens the thumb, fans the little finger, and resets exactly',()=>{
 const {root,wrist,digits}=rig(),hand=bindSanemiWaveHand(T,root,wrist);
 assert(hand);const saved=digits.map(x=>x.quaternion.clone()),rootQ=wrist.quaternion.clone();
 const hit=hand.apply({weight:1,beat:.3},new T.Vector3(0,0,1),new T.Vector3(-1,0,0));
 assert(hit.thumbAngle>.70&&hit.thumbAngle<1.1);assert(hit.palmFacing>.95);
 assert(saved[4].angleTo(digits[4].quaternion)>.12);
 assert(!hand.apply({weight:1,beat:0},new T.Vector3(0,0,1),new T.Vector3(-1,0,0)));
 hand.restore();wrist.quaternion.copy(rootQ);
 assert(digits.every((x,i)=>x.quaternion.equals(saved[i])));
 digits[0].children[0].name='bad_thumb';
 assert.equal(bindSanemiWaveHand(T,root,wrist),null);
});
