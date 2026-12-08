import {sourceParts,inRiverScenery} from './authored-streetscape.mjs';
import {inMall} from './mall.mjs';

const names=['Street_M_flowerpots','Street_M_leaves_tree','Street_M_flowers'];
const spec=['Cylinder183',names];
const plantId='windowPlant';

// The original mesh contains sixteen independent flower heads, split along
// existing index connectivity. Retain the original positions, normals, UVs and
// all triangles; draw successive groups as the player tends the plant.
export function stageFlowerIndices(index,vertexCount){
 if(!index||index.length!==384||vertexCount!==144)return null;
 const parent=Array.from({length:vertexCount},(_,i)=>i);
 function find(k){while(parent[k]!==k)k=parent[k];return k;}
 for(let i=0;i<index.length;i+=3){
  const [a,b,c]=[index[i],index[i+1],index[i+2]];
  if([a,b,c].some(j=>!Number.isInteger(j)||j<0||j>=vertexCount))return null;
  const root=find(a);parent[find(b)]=root;parent[find(c)]=root;
 }
 const heads=new Map();
 for(let i=0;i<index.length;i+=3){
  const k=find(index[i]),part=heads.get(k)??[];part.push(index[i],index[i+1],index[i+2]);heads.set(k,part);
 }
 if(heads.size!==16||[...heads.values()].some(p=>p.length!==24))return null;
 const batches=[...heads.values()],out=[];
 for(let j=0;j<4;j++)for(let k=j;k<16;k+=4)out.push(...batches[k]);
 return Uint16Array.from(out);
}

export function buildWindowPlant(T,body,spots){
 const group=new T.Group(),owned=new Set(),meshes=[];
 group.name='OriginalTokyoDeskPlant';group.visible=false;body.add(group);
 let tried=false,ready=false,closed=false,slots=null,blooms=null;
 const own=o=>{owned.add(o);return o;};
 function apply(){
  const slot=slots?.left===plantId?'left':slots?.right===plantId?'right':slots?.lounge===plantId&&spots.lounge?'lounge':null;
  group.visible=ready&&slot!==null;
  if(!group.visible)return;
  const p=spots[slot];group.position.set(p.x,p.y+.001,p.z-.072);
  const care=slots?.plantCare?.care??0;
  blooms.geometry.setDrawRange(0,Math.min(16,4+4*care)*24);
 }
 return {
  needsSource(p){return !closed&&!tried&&(inRiverScenery(p)||inMall(p));},
  bindSource(root){
   if(closed||tried||!root?.isObject3D)return false;
   tried=true;root?.updateWorldMatrix?.(true,true);
   const original=sourceParts(T,root,spec);
   if(!original)return false;
   const {bounds,parts}=original;
   const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   if(![size.x,size.y,size.z].every(d=>Number.isFinite(d)&&d>.1&&d<1.4))return false;
   const petal=parts.find(p=>p.o.material.name===names[2])?.o.geometry;
   const order=stageFlowerIndices(petal?.index?.array,petal?.attributes.position.count);
   if(!order||parts.some(p=>p.o.material.name!==names[2]&&!p.o.material.map))return false;
   const scale=Math.min(.315/size.y,.237/size.x,.230/size.z);
   for(const {o,matrix} of parts){
    const geometry=own(o.geometry.clone().applyMatrix4(matrix));geometry.translate(-center.x,-bounds.min.y,-center.z);
    geometry.scale(scale,scale,scale);
    const material=own(o.material.clone());
    // The loader keeps the exact donor image alive even after its tile streams out.
    for(const [key,tex] of Object.entries(o.material))if(tex?.isTexture)material[key]=own(tex.clone());
    const mesh=new T.Mesh(geometry,material);mesh.receiveShadow=true;
    mesh.name='OriginalTokyoDeskPlant_'+material.name;group.add(mesh);meshes.push(mesh);
    if(material.name===names[2]){geometry.setIndex(new T.BufferAttribute(order,1));blooms=mesh;}
   }
   ready=true;apply();return true;
  },
  ready:()=>ready,
  set(next){slots=next;apply();},
  shows:slot=>group.visible&&slots?.[slot]===plantId,
  dispose(){closed=true;group.removeFromParent();for(const mesh of meshes)mesh.removeFromParent();for(const r of owned)r.dispose();owned.clear();},
 };
}
