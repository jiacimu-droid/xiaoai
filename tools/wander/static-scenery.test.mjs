import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {lockSceneryMatrices,lockPackScenery} from './static-scenery.mjs';

function fixture(){
 const scene=new T.Scene(),root=new T.Group(),child=new T.Group();
 const mesh=new T.Mesh(new T.BoxGeometry(1.2,1.4,.9),new T.MeshBasicMaterial());
 scene.add(root);root.add(child);child.add(mesh);
 root.position.set(3,0,4);root.rotation.y=.34;child.position.set(-.8,.5,1.3);
 mesh.matrixAutoUpdate=false;mesh.matrix.makeTranslation(.17,.22,-.12);
 return {scene,root,child,mesh};
}
test('fixed GLB world matrices, bounding boxes and collision rays remain identical',()=>{
 const {scene,root,child,mesh}=fixture();
 scene.updateMatrixWorld(true);
 const before=mesh.matrixWorld.clone(),box=new T.Box3().setFromObject(mesh);
 const center=mesh.getWorldPosition(new T.Vector3());
 const ray=new T.Raycaster(center.clone().add(new T.Vector3(10,0,0)),new T.Vector3(-1,0,0));
 const hits=()=>ray.intersectObject(mesh).map(v=>[v.distance,v.point.toArray()]);
 const rawHits=hits();assert(rawHits.length);
 assert.equal(lockPackScenery('west','models/district_west.glb',{scene:root,animations:[]}),3);
 let work=0;
 for(const o of [root,child,mesh])o.updateMatrix=()=>{work++;};
 for(let n=0;n<33;n++)scene.updateMatrixWorld(true);
 assert.equal(work,0);assert(mesh.matrixWorld.equals(before));
 assert(new T.Box3().setFromObject(mesh).equals(box));assert.deepEqual(hits(),rawHits);
 mesh.material.color.set(0x668899);mesh.visible=false;assert(mesh.material.color.getHex()===0x668899);
 scene.remove(root);assert.equal(root.parent,null);
});
test('animated and unreviewed children, transformed scene, tea and vending never opt in',()=>{
 const {scene,root,child}=fixture();
 const pack={scene:root,animations:[]};
 assert.equal(lockPackScenery('vending_stop','models/vending-street.glb',pack),0);
 assert.equal(lockPackScenery('tea_room','models/tea-room.glb',pack),0);
 assert.equal(lockPackScenery('west','models/custom.glb',pack),0);
 assert.equal(lockPackScenery('west','models/district_west.glb',{...pack,animations:[{}]}),0);
 const bone=new T.Bone();child.add(bone);assert.equal(lockSceneryMatrices(root),0);child.remove(bone);
 const light=new T.PointLight();child.add(light);assert.equal(lockSceneryMatrices(root),0);child.remove(light);
 scene.position.x=3;assert.equal(lockSceneryMatrices(root),0);scene.position.x=0;
 const group=new T.Group();scene.add(group);group.add(root);assert.equal(lockSceneryMatrices(root),0);
 assert.equal(root.matrixAutoUpdate,true);assert.equal(child.matrixWorldAutoUpdate,true);
});
