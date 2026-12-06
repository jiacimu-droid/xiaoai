import {keepStreetDetail} from "./old-street-detail.mjs";
// Batch only authored, immutable streets. Rooms, signs used for interaction,
// collision ray sources, transparent glass, and replacement packs stay alone.
const tiles={
 center:'district_center',west:'district_west',east:'district_east',
 new_street_surface:'new_street_surface',new_street_facades:'new_street_facades',
 new_street_vista:'new_street_vista',next_street_join:'new_street_join',
 next_street_details:'nextstreet_original_props',next_street_backdrop:'nextstreet_horizon',
};
const ordinary=new Set(['position','normal','uv','uv1','uv2','color','tangent']);
const maxVertices=24000,cell=14;
function geometryKey(g){
 if(!g?.isBufferGeometry||!g.index?.isBufferAttribute||g.index.count%3||
  g.drawRange.start!==0||g.drawRange.count!==Infinity||g.groups.length||
  Object.keys(g.morphAttributes).length)return '';
 const attrs=Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b));
 if(!attrs.some(([n])=>n==='position')||attrs.some(([n,a])=>
  !ordinary.has(n)||!a.isBufferAttribute||a.isGLBufferAttribute||
  a.count!==g.attributes.position.count||a.isFloat16BufferAttribute||
  (['position','normal','tangent'].includes(n)&&!(a.array instanceof Float32Array))))return '';
 return attrs.map(([name,a])=>[name,a.itemSize,a.array.constructor.name,a.normalized,a.gpuType].join(':')).join('|');
}
export function batchStreetMeshes(T,id,url,gltf){
 const root=gltf?.scene;
 if(!root?.parent?.isScene||!Object.hasOwn(tiles,id)||url!=='models/'+tiles[id]+'.glb'||gltf.animations?.length!==0)return 0;
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(),matrix=new T.Matrix4(),center=new T.Vector3(),size=new T.Vector3(),box=new T.Box3();
 const groups=new Map(),refs=new Map(),vector=new T.Vector3(),normalMatrix=new T.Matrix3();
 root.traverse(n=>{if(n.geometry)refs.set(n.geometry,(refs.get(n.geometry)??0)+1);});
 root.traverseVisible(n=>{
  if(keepStreetDetail(id,url,n))return;
  if(!n.isMesh||n.isInstancedMesh||n.isSkinnedMesh||n.children.length||!n.frustumCulled||n.layers.mask!==root.layers.mask||
   n.onBeforeRender!==T.Object3D.prototype.onBeforeRender||n.onAfterRender!==T.Object3D.prototype.onAfterRender)return;
  for(let p=n;p&&p!==root;p=p.parent)if(p.renderOrder!==0)return;
  const m=n.material,g=n.geometry;
  if(!m?.isMeshStandardMaterial||m.transparent||m.alphaTest||m.transmission||m.clippingPlanes?.length||!m.depthWrite||!m.depthTest||n.customDepthMaterial||n.customDistanceMaterial)return;
  const type=geometryKey(g),vertices=g?.attributes.position?.count;if(!type||vertices>maxVertices/2||!vertices)return;
  matrix.multiplyMatrices(inverse,n.matrixWorld);if(matrix.determinant()<=0)return;
  if(!g.boundingBox)g.computeBoundingBox();
  box.copy(g.boundingBox).applyMatrix4(matrix);box.getSize(size);box.getCenter(center);
  if(size.x>cell*.8||size.z>cell*.8||size.y>16)return;
  const key=[m.id,type,n.castShadow,n.receiveShadow,Math.floor(center.x/cell),Math.floor(center.z/cell)].join('|');
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({mesh:n,transform:matrix.clone()});
 });
 let saved=0;
 function attach(items){
  if(items.length<2)return;
  const source=items[0].mesh,attrs=source.geometry.attributes;
  const vertices=items.reduce((sum,i)=>sum+i.mesh.geometry.attributes.position.count,0);
  const total=items.reduce((sum,i)=>sum+i.mesh.geometry.index.count,0);
  const batch=new T.BufferGeometry(),index=new Uint16Array(total),arrays={};
  for(const [name,a] of Object.entries(attrs)){
   const array=arrays[name]=new a.array.constructor(vertices*a.itemSize);
   const copy=new T.BufferAttribute(array,a.itemSize,a.normalized);copy.gpuType=a.gpuType;
   batch.setAttribute(name,copy);
  }
  let v=0,k=0;
  for(const {mesh,transform} of items){
   const g=mesh.geometry;
   // Copy straight into the final batch; cloning source geometries here also
   // rebuilt each source's cached bounds even though only final bounds matter.
   for(const [name,a] of Object.entries(g.attributes)){
    arrays[name].set(a.array,v*a.itemSize);
    const out=batch.attributes[name];
    const operation=name==='position'?0:name==='normal'?1:name==='tangent'?2:-1;
    if(operation<0)continue;
    if(operation===1)normalMatrix.getNormalMatrix(transform);
    for(let i=0;i<a.count;i++){
     vector.fromBufferAttribute(a,i);
     if(operation===0)vector.applyMatrix4(transform);
     else if(operation===1)vector.applyNormalMatrix(normalMatrix);
     else vector.transformDirection(transform);
     // Tangent handedness (w), colors and UVs remain the original bytes.
     out.setXYZ(v+i,vector.x,vector.y,vector.z);
    }
   }
   for(const i of g.index.array)index[k++]=i+v;
   v+=g.attributes.position.count;
  }
  batch.setIndex(new T.BufferAttribute(index,1));batch.computeBoundingSphere();
  const mesh=new T.Mesh(batch,source.material);mesh.name='StreetBatch';
  mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;mesh.layers.mask=source.layers.mask;
  for(const {mesh:n} of items){
   const g=n.geometry;n.removeFromParent();
   const remaining=refs.get(g)-1;refs.set(g,remaining);if(!remaining)g.dispose();
  }
  root.add(mesh);saved+=items.length-1;
 }
 for(const items of groups.values()){
  let size=0,segment=[];
  for(const item of items){
   const n=item.mesh.geometry.attributes.position.count;
   if(size+n>maxVertices){attach(segment);size=0;segment=[];}
   segment.push(item);size+=n;
  }
  attach(segment);
 }
 return saved;
}
