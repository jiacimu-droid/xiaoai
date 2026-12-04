import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {createPhotoContact} from './photo-contact.mjs';
function slab(width,x,y){
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,4),new THREE.MeshBasicMaterial());
 mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,0);mesh.updateMatrixWorld(true);
 return mesh;
}
test('shutter-only contacts require actual flat ground under the whole footprint',()=>{
 const scene=new THREE.Scene();
 const art=createPhotoContact(THREE,scene);
 const [decals]=scene.children;
 const surface=slab(4,0,0),curb=slab(1,1.5,.12);
 const point=(x=0,y=.06)=>({x,y,z:0});
 assert.equal(decals.visible,false);
 art.show([point(-1.3),point(0)],[surface,curb]);
 assert.equal(decals.count,2);
 const first=new THREE.Matrix4();decals.getMatrixAt(0,first);
 assert.ok(Math.abs(first.elements[13]-.012)<1e-6);
 art.hide();assert.equal(decals.visible,false);
 for(const at of [point(1.94),point(.91),point(0,.5),point(3),point(NaN)]){
  art.show([at],[surface,curb]);assert.equal(decals.visible,false);
 }
 art.dispose();assert.equal(scene.children.length,0);
});
