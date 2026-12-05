import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {batchStreetMeshes} from './street-batches.mjs';
import {surveyedContact,streetAsphaltPads} from './live-contact.mjs';
import {createStreetSky} from './street-sky.mjs';
import {lightStudy} from './lighting.mjs';

function fixture(){
 const scene=new T.Scene(),root=new T.Group();scene.add(root);root.position.set(1,0,1);
 const g=new T.PlaneGeometry(2,2),m=new T.MeshStandardMaterial(),glass=m.clone();
 glass.transparent=true;
 const make=(x,material=m,flip=false)=>{
  const n=new T.Mesh(g,material);n.position.set(x,0,2);
  if(flip)n.scale.x=-1;
  root.add(n);return n;
 };
 const a=make(1),b=make(4),c=make(5,glass),d=make(6,m,true),e=make(27);
 scene.updateMatrixWorld(true);
 return {scene,root,g,m,a,b,c,d,e,gltf:{scene:root,animations:[]}};
}
test('batching only immobile opaque private street meshes preserves positions, UVs and index count',()=>{
 const {root,g,c,d,e,m,gltf,a,b}=fixture();
 let released=0;g.addEventListener('dispose',()=>released++);
 assert.equal(batchStreetMeshes(T,'center','models/not-original.glb',gltf),0);
 assert.equal(batchStreetMeshes(T,'center','models/district_center.glb',gltf),1);
 assert(!a.parent&&!b.parent);assert(c.parent&&d.parent&&e.parent);
 const merged=root.children.find(n=>n.name==='StreetBatch');
 assert.equal(merged.material,m);assert.equal(merged.geometry.index.count,12);
 const p=merged.geometry.attributes.position;
 assert.equal(p.getX(0),g.attributes.position.getX(0)+1);assert.equal(p.getX(4),g.attributes.position.getX(0)+4);
 assert.deepEqual(Array.from(merged.geometry.attributes.uv.array),[...g.attributes.uv.array,...g.attributes.uv.array]);
 assert.equal(released,0,'surviving geometry is not disposed');
});
test('contact picks measured terrain and refuses missing patches, raised feet and curbs',()=>{
 const p={x:0,y:.14,z:0};
 assert.deepEqual(surveyedContact(()=>.14,p),{h:.14,dx:0,dz:0});
 assert.equal(surveyedContact((x,z)=>x===0&&z===0?.14:null,p),null);
 assert.equal(surveyedContact(x=>x>0?.2:.14,p),null);
 assert.equal(surveyedContact(()=>.14,{...p,y:1.2}),null);
 const {root}=fixture(),g=new T.PlaneGeometry(10,5),m=new T.MeshStandardMaterial();m.name='Street_M_asphalt_01';
 g.rotateX(-Math.PI/2);const flat=new T.Mesh(g,m);flat.position.set(5,.14,0);root.add(flat);
 assert.equal(streetAsphaltPads(T,'center','models/district_center.glb',root).length,1);
 assert.equal(streetAsphaltPads(T,'center','models/custom.glb',root).length,0);
});
test('sky shades gaps late without writing depth or covering transparent materials',()=>{
 const sky=createStreetSky(T,lightStudy('amber'));
 assert(sky.mesh.material.depthTest&&!sky.mesh.material.depthWrite&&!sky.mesh.material.transparent);
 assert(sky.mesh.renderOrder>0);sky.dispose();
});
