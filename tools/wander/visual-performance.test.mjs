import {hudValue} from './hud-value.mjs';
import {bindOldStreetDetail,keepStreetDetail,paperLanternOpacity,shopWindowGlow} from './old-street-detail.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {batchStreetMeshes} from './street-batches.mjs';
import {surveyedContact,streetAsphaltPads} from './live-contact.mjs';
import {createStreetSky} from './street-sky.mjs';
import {lightStudy} from './lighting.mjs';
import {createWalkSurface} from './world-core.mjs';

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
test('batch copies exact transformed normals and tangents without cloning or mutating source geometry',()=>{
 const {root,g,gltf,a,b}=fixture();
 g.computeTangents();g.computeBoundingBox();g.computeBoundingSphere();
 g.setAttribute('color',new T.Uint8BufferAttribute([0,255,128, 255,48,12, 10,20,30, 99,100,250],3,true));
 a.rotation.set(.11,-.4,.2);a.scale.set(1.5,.8,.6);b.rotation.set(.7,.1,-.4);b.scale.set(.6,1.3,1);
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert();
 const expected=[a,b].map(n=>g.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,n.matrixWorld)));
 const before=Object.fromEntries(Object.entries(g.attributes).map(([name,data])=>[name,[...data.array]]));
 g.clone=()=>assert.fail('temporary source geometry cloned');
 assert.equal(batchStreetMeshes(T,'center','models/district_center.glb',gltf),1);
 const merged=root.children.find(n=>n.name==='StreetBatch').geometry;
 for(const [name,data] of Object.entries(merged.attributes)){
  assert.deepEqual([...data.array],expected.flatMap(mesh=>[...mesh.attributes[name].array]),name);
  assert.deepEqual([...g.attributes[name].array],before[name],name+' source was written');
  assert.equal(data.normalized,g.attributes[name].normalized);
 }
 assert.deepEqual([...merged.index.array],[...g.index.array,...[...g.index.array].map(i=>i+4)]);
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
 assert(sky.mesh.renderOrder>0&&!sky.mesh.frustumCulled);
 const geometry=sky.mesh.geometry;
 assert.equal(geometry.index,null);
 assert.deepEqual([...geometry.getAttribute('position').array],[-1,-1,0,3,-1,0,-1,3,0]);
 assert.equal(lightStudy('daylight').stars,0);
 assert.equal(sky.uniforms.stars.value,lightStudy('amber').stars);
 sky.dispose();
});

test('only the surveyed near-eye lantern fades; ordinary scenery and photo appearance survive',()=>{
 const s=new T.Scene(),root=new T.Group();s.add(root);
 const standard=new T.MeshStandardMaterial({map:new T.Texture()});standard.name='Street_M_storefront_traditional';
 const g=new T.BoxGeometry(.33,.52,.33);g.setAttribute('position',new T.Float32BufferAttribute(
  [...g.attributes.position.array,...Array(318*3-g.attributes.position.array.length).fill(0)],3));
 const make=(name,x)=>{const item=new T.Mesh(g,standard);item.name=name;item.position.set(x,2.91,3.4);root.add(item);return item;};
 const lamp=make('Cylinder072',-2.90),far=make('Cylinder072002',3.50),wrong=make('Cylinder072001',-1.40);
 assert(keepStreetDetail('center','models/district_center.glb',lamp));
 assert(!keepStreetDetail('center','models/custom.glb',lamp));
 assert.equal(bindOldStreetDetail(T,'center','models/custom.glb',root),null);
 const d=bindOldStreetDetail(T,'center','models/district_center.glb',root);
 d.beforeMainCamera(new T.Vector3(-2.9,2.93,3.3));assert(!lamp.visible);
 assert(far.visible&&wrong.visible);d.afterMainCamera();assert(lamp.visible&&lamp.material===standard);
 d.beforeMainCamera(new T.Vector3(-2.90,2.93,3.90));
 assert(lamp.visible&&lamp.material!==standard&&lamp.material.transparent&&!lamp.material.depthWrite);
 assert(lamp.material.opacity>0&&lamp.material.opacity<1&&far.material===standard);
 let disposed=0;lamp.material.addEventListener('dispose',()=>disposed++);
 d.dispose();assert(lamp.visible&&lamp.material===standard);assert.equal(disposed,1);
 assert(paperLanternOpacity(.16)===0&&paperLanternOpacity(.9)===1);
});

test('the original shop pane lights its own texture after dusk without new geometry or changing daytime',()=>{
 const root=new T.Group(),holder=new T.Group();root.add(holder);holder.name='Object1284363';
 const g=new T.PlaneGeometry(4.13,2.64,4,3),texture=new T.Texture(),m=new T.MeshStandardMaterial({map:texture});
 m.name='Street_M_windows_residental';const mesh=new T.Mesh(g,m);mesh.name='Mesh006_8';
 mesh.position.set(-4.99,1.34,-4.42);holder.add(mesh);
 const d=bindOldStreetDetail(T,'center','models/district_center.glb',root);
 assert(d&&mesh.material.emissiveMap===texture&&mesh.material!==m);
 d.setLight(3);assert.equal(mesh.material.emissiveIntensity,0);
 d.setLight(18);const dusk=mesh.material.emissiveIntensity;assert(dusk>0&&dusk<.30);
 d.setLight(31);assert(mesh.material.emissiveIntensity>dusk&&shopWindowGlow(31)===mesh.material.emissiveIntensity);
 let released=0;texture.addEventListener('dispose',()=>released++);
 d.dispose();assert.equal(mesh.material,m);assert.equal(released,0);
});

test('indexed street clearance keeps boundaries, negative cells, large terrain and blocked shortcuts identical',()=>{
 const road=[-16,24,-9,9],large=[100,10_000,100,10_000];
 const wall=[-8,0,-1,1],wideWall=[150,9800,150,9800];
 const places=Array.from({length:12},(_,i)=>[32+i*24,38+i*24,-6,4]);
 const barriers=places.map(([a,b])=>[a+2,b-2,-2,1]);
 const walkable=[road,large,...places],obstacles=[wall,wideWall,...barriers];
 const permitted=(x,z)=>!(x>3&&x<4&&z>0);
 const allowed=(x,z)=>permitted(x,z)&&walkable.some(([a,b,c,d])=>x>=a+.26&&x<=b-.26&&z>=c+.26&&z<=d-.26)&&
  !obstacles.some(([a,b,c,d])=>x>a-.26&&x<b+.26&&z>c-.26&&z<d+.26);
 const surface=createWalkSurface({walkable,obstacles},permitted);
 const xs=[-24,-16+.26,-16+.26-1e-8,-8-.26,-8-.26+1e-8,-8,0,.26,.26-1e-8,3.5,8,16,24-.26,32,35,120,200,9980];
 const zs=[-9+.26,-9+.26-1e-8,-8,-1.26,-1.26+1e-8,0,1.26-1e-8,1.26,8,120,200,9980];
 for(const x of xs)for(const z of zs)assert.equal(surface.allowed(x,z),allowed(x,z),`${x},${z}`);
 assert(surface.clearLine({x:-10,z:2},{x:2,z:2}));
 assert(!surface.clearLine({x:-10,z:0},{x:2,z:0}));
 const sampled={x:64,z:64,step:.25,width:2,depth:2,cm:[14,14,14,14]};
 const survey={walkable,obstacles,sampled};
 assert(createWalkSurface(survey).allowed(64.1,64.1),'surveyed ground still works outside every rectangle');
 assert(!createWalkSurface({...survey,obstacles:[...obstacles,[64,64.25,64,64.25]]}).allowed(64.1,64.1));
});

test('stable HUD control values do not write DOM, but each real change still publishes immediately',()=>{
 const writes=[];
 const control=new Proxy({hidden:true,disabled:false,textContent:'请同伴来',dataset:{state:'idle'}},{
  set(target,key,value){writes.push([key,value]);target[key]=value;return true;},
 });
 for(let i=0;i<20;i++){
  hudValue(control,'hidden',true);hudValue(control,'disabled',null);
  hudValue(control,'textContent','请同伴来');
  hudValue(control.dataset,'state','idle');
 }
 assert.deepEqual(writes,[]);
 hudValue(control,'disabled',hudValue(control,'hidden',false));
 hudValue(control,'textContent','已经到达');
 hudValue(control.dataset,'state','arrived');
 assert.deepEqual(writes,[['hidden',false],['textContent','已经到达']]);
 assert.equal(control.dataset.state,'arrived');
 hudValue(control,'hidden',true);hudValue(control,'disabled',{});
 hudValue(control,'textContent',null);
 assert.deepEqual(writes.slice(2),[['hidden',true],['disabled',true],['textContent','']]);
});
