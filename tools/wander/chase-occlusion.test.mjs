import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {makeChaseOcclusion,fixedRoomNearest} from './chase-occlusion.mjs';
const mesh=(shape,x,y,z,opts={})=>{const a=new T.Mesh(new T.BoxGeometry(...shape),new T.MeshBasicMaterial(opts));a.position.set(x,y,z);return a;};

test('camera stops on player side of surveyed opaque wall and expands after the wall',()=>{
 const scene=new T.Group();scene.add(mesh([5,3,.2],0,1.5,2),mesh([8,.1,8],0,-.05,0),mesh([5,2,.05],0,1,1,{transparent:true}));
 const camera=makeChaseOcclusion(T),index=camera.makeIndex(scene);
 assert.equal(index.length,1);
 const hit=camera.clip(index,0,1.25,0,0,1.25,5);
 assert(hit&&Math.abs(hit.z-1.66)<.0001);
 assert.equal(camera.clip(index,0,1.25,0,0,1.25,-4),null);
});
test('a very near wall never pushes the eye through; invisible meshes are ignored',()=>{
 const scene=new T.Group(),wall=mesh([3,3,.15],0,1.5,.21);scene.add(wall);
 const camera=makeChaseOcclusion(T),index=camera.makeIndex(scene);
 const hit=camera.clip(index,0,1.3,0,0,1.3,4);
 assert(hit&&hit.z<.134);
 wall.visible=false;
 assert.equal(camera.clip(index,0,1.3,0,0,1.3,5),null);
});
test('camera index respects authored transforms and transparent foliage',()=>{
 const room=new T.Group();room.rotation.y=Math.PI/2;room.add(mesh([4,3,.15],0,1.5,2),mesh([4,3,.15],0,1.5,1,{alphaTest:.3}));
 const camera=makeChaseOcclusion(T),index=camera.makeIndex(room);
 assert.equal(index.length,1);
 const hit=camera.clip(index,0,1,0,4,1,0);
 assert(hit&&hit.x>1.6&&hit.x<1.8);
});

test('camera tests only overlapping spatial buckets without changing effective near-wall stop',()=>{
 const scene=new T.Group();
 scene.add(mesh([8,3,.2],0,1.5,2));
 for(let z=0;z<24;z++)for(let x=0;x<20;x++)scene.add(mesh([1,3,1],30+x*3,1.5,30+z*3));
 // An oversized facade is indexed once, but still blocks exactly when hit.
 scene.add(mesh([100,3,.2],0,1.5,-8));
 const camera=makeChaseOcclusion(T),index=camera.makeIndex(scene);
 const prototype=T.Box3.prototype,previous=prototype.intersectsBox;
 let tested=0;
 prototype.intersectsBox=function(box){tested++;return previous.call(this,box);};
 try{
  const front=camera.clip(index,0,1.2,0,0,1.2,5);
  assert(front&&Math.abs(front.z-1.66)<1e-4);
  const back=camera.clip(index,0,1.2,0,0,1.2,-12);
  assert(back&&Math.abs(back.z+7.66)<1e-4);
  assert(tested<12,'two camera queries should not scan '+index.length+' distant bounds');
 }finally{prototype.intersectsBox=previous;}
});

test('fixed room preserves precise nearest triangle and near/far clipping, caches only a repeated sight line',()=>{
 const scene=new T.Group(),top=mesh([6,.06,3],0,1.85,-1.9,{side:T.DoubleSide});
 const back=mesh([6,3,.12],0,1.6,-2.9),side=mesh([.15,3,3],.53,1.5,-.4),far=mesh([.8,3,.1],1,1.6,-40);
 const items=[top,back,far,side];scene.add(...items);scene.updateMatrixWorld(true);
 assert.equal(fixedRoomNearest(T,items),null);
 for(const item of items)item.matrixWorldAutoUpdate=false;
 const query=fixedRoomNearest(T,items),raycaster=new T.Raycaster();
 const origin=new T.Vector3(0,1.6,0);
 const cast=(x,y,z,near,range)=>{
   raycaster.set(origin,new T.Vector3(x,y,z).normalize());raycaster.near=near;raycaster.far=range;
   const exact=raycaster.intersectObjects(items,false)[0]?.distance??null;
   assert.equal(query(raycaster),exact);
   assert.equal(query(raycaster),exact);
   return exact;
 };
 assert(cast(0,0,-1,.12,4)>2);
 assert.equal(cast(0,0,-1,.12,1),null);
 assert(cast(.9,0,-1,.12,4)<2);
 assert.equal(cast(-1,0,0,.12,12),null);
 assert.equal(cast(0,0,-1,3,4),null);
});
