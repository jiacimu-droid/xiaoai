import {sourceParts,inRiverScenery} from './authored-streetscape.mjs';
import {inMall} from './mall.mjs';

export const BOTTLE_ID='streetBottle';
const spec=['Box580',['Street_M_bottles']];
// Original center-tile vending shelf: one intact tall bottle and its cap.
// Coordinates are mesh-local; copying only complete source faces preserves
// the bottle's original label atlas, position, normals and topology.
const min=[-20.80,72.25,3.70],max=[-16.68,84.23,7.84];
export function bottleFaces(position,index){
 if(position?.length!==2440*3||!index||index.length%3)return null;
 const included=new Uint8Array(2440);
 for(let i=0;i<included.length;i++)included[i]=min.every((n,k)=>position[i*3+k]>=n&&position[i*3+k]<=max[k])?1:0;
 const triangles=[];
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2];
  if([a,b,c].some(n=>!Number.isInteger(n)||n<0||n>=included.length))return null;
  if(included[a]&&included[b]&&included[c])triangles.push(a,b,c);
 }
 return triangles.length===552?triangles:null;
}

export function buildDeskBottle(T,parent,spots){
 const group=new T.Group();group.name='OriginalTokyoDeskBottle';group.visible=false;parent.add(group);
 const owned=new Set(),own=r=>{owned.add(r);return r;};
 let tried=false,ready=false,closed=false,slots=null;
 function apply(){
  const slot=slots?.left===BOTTLE_ID?'left':slots?.right===BOTTLE_ID?'right':null;
  group.visible=ready&&!!slot;
  if(group.visible){
   const p=spots[slot];group.position.set(p.x,p.y+.002,p.z-.035);
   group.rotation.y=slots?.bottleBack===true?Math.PI:0;
  }
 }
 return {
  needsSource:p=>!closed&&!tried&&(inRiverScenery(p)||inMall(p)),
  bindSource(root){
   if(closed||tried||!root?.isObject3D)return false;
   tried=true;root.updateWorldMatrix(true,true);
   const source=sourceParts(T,root,spec)?.parts[0];
   const original=source?.o.geometry,material=source?.o.material;
   if(!original?.index||!material?.map)return false;
   const faces=bottleFaces(original.attributes.position.array,original.index.array);
   if(!faces)return false;
   const unique=[...new Set(faces)],indices=new Map(unique.map((v,i)=>[v,i]));
   const shortened=new T.BufferGeometry();
   for(const key of ['position','normal','uv']){
    const a=original.attributes[key];
    if(!a||a.isInterleavedBufferAttribute||a.count!==2440){shortened.dispose();return false;}
    const compact=new Float32Array(unique.length*a.itemSize);
    unique.forEach((k,i)=>compact.set(a.array.subarray(k*a.itemSize,k*a.itemSize+a.itemSize),i*a.itemSize));
    shortened.setAttribute(key,new T.BufferAttribute(compact,a.itemSize));
   }
   shortened.setIndex(new T.BufferAttribute(Uint16Array.from(faces,n=>indices.get(n)),1));
   shortened.applyMatrix4(source.matrix);shortened.computeBoundingBox();
   const box=shortened.boundingBox,size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   if(![size.x,size.y,size.z].every(n=>Number.isFinite(n)&&n>.025&&n<.8)||size.y<size.x*1.9){
    shortened.dispose();return false;
   }
   shortened.translate(-center.x,-box.min.y,-center.z);
   const k=.215/size.y;shortened.scale(k,k,k);shortened.computeBoundingSphere();
   own(shortened);
   const originalMaterial=own(material.clone());
   for(const [key,value] of Object.entries(material))if(value?.isTexture)originalMaterial[key]=own(value.clone());
   const bottle=new T.Mesh(shortened,originalMaterial);
   bottle.name='OriginalTokyoBottle_Label';bottle.receiveShadow=true;group.add(bottle);
   ready=true;apply();return true;
  },
  ready:()=>ready,
  set(next){slots=next;apply();},
  shows:slot=>group.visible&&slots?.[slot]===BOTTLE_ID,
  dispose(){closed=true;group.removeFromParent();for(const r of owned)r.dispose();owned.clear();},
 };
}
