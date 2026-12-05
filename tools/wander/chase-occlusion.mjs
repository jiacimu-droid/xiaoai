// Only authored outdoor chunks opt in. World bounds reject distant meshes
// before a triangle raycast, with no changes to movement or walkable terrain.
export function makeChaseOcclusion(THREE){
 const {Box3,Raycaster,Vector3}=THREE;
 if(!Box3||!Raycaster||!Vector3)return null;
 const ray=new Raycaster(),head=new Vector3(),end=new Vector3(),line=new Vector3(),sweep=new Box3(),hit=[];
 const near=.09,padding=.24,minEye=.055;
 const clean=m=>m&&!m.transparent&&!(m.alphaTest>.01)&&m.visible!==false;
 const makeIndex=(root,include=()=>true)=>{
  const meshes=[];
  root.updateMatrixWorld(true);
  root.traverseVisible(o=>{
   const mats=Array.isArray(o.material)?o.material:[o.material];
   if(!o.isMesh||!o.geometry||!include(o)||!mats.every(clean))return;
   o.geometry.computeBoundingBox?.();
   if(!o.geometry.boundingBox)return;
   const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
   if(bounds.isEmpty()||bounds.max.y-bounds.min.y<.26)return;
   o.geometry.computeBoundingSphere?.();meshes.push({mesh:o,bounds});
  });
  ids.set(meshes,++serial);return meshes;
 };
 const key=Array(7).fill(null),position=new Vector3(),ids=new WeakMap();let clipped=false,serial=0;
 function clip(index,x,y,z,tx,ty,tz){
  if(!index?.length)return null;
  const id=ids.get(index);if(!id)return null;
  if(id===key[0]&&x===key[1]&&y===key[2]&&z===key[3]&&tx===key[4]&&ty===key[5]&&tz===key[6])return clipped?position:null;
  key[0]=id;key[1]=x;key[2]=y;key[3]=z;key[4]=tx;key[5]=ty;key[6]=tz;clipped=false;
  head.set(x,y,z);end.set(tx,ty,tz);line.subVectors(end,head);
  const d=line.length();if(d<=minEye)return null;line.multiplyScalar(1/d);
  sweep.min.copy(head).min(end);sweep.max.copy(head).max(end);
  ray.set(head,line);ray.near=near;ray.far=d;
  let first=d;
  for(const item of index){
   if(!item.mesh.visible||!sweep.intersectsBox(item.bounds))continue;
   hit.length=0;ray.intersectObject(item.mesh,false,hit);
   if(hit.length&&hit[0].distance<first)first=hit[0].distance;
  }
  if(first===d)return null;
  clipped=true;
  return position.copy(head).addScaledVector(line,Math.max(minEye,first-padding));
 }
 return {makeIndex,clip};
}
