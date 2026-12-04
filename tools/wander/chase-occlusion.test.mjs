import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {makeChaseOcclusion} from './chase-occlusion.mjs';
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
