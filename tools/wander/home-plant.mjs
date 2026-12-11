import {sourceParts,inRiverScenery} from './authored-streetscape.mjs';
import {inMall} from './mall.mjs';
import {inShop} from './corner-shop.mjs';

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
 const carry=new T.Group();carry.name='HeldTokyoBouquet';carry.visible=false;
 const gripPoint=new T.Vector3(),turn=new T.Vector3(),stemInHand=new T.Vector3(0,-.084,.080);
 const carryTilt=new T.Quaternion().setFromUnitVectors(stemInHand.clone().negate().normalize(),
  new T.Vector3(.58,.77,.26).normalize());
 const carried=()=>slots?.flowerCut?.display===true&&slots.flowerCut.place==='carried';
 const bouquet=new T.Group();bouquet.name='OriginalTokyoVaseClippings';bouquet.visible=false;bouquet.rotation.x=.51;body.add(bouquet);
 let tried=false,ready=false,closed=false,slots=null,blooms=null,bedroomVase=null,shopGift=null;
 const own=o=>{owned.add(o);return o;};
 function apply(){
  const slot=slots?.left===plantId?'left':slots?.right===plantId?'right':slots?.lounge===plantId&&spots.lounge?'lounge':null;
  group.visible=ready&&slot!==null;
  const vase=['left','right','lounge'].find(s=>slots?.[s]==='vase'&&spots[s]);
  const cutPlace=slots?.flowerCut?.place??'vase';
  const bedroom=cutPlace==='bedroom'&&bedroomVase;
  const holding=ready&&!!carry.parent&&carried();
  bouquet.visible=ready&&slots?.flowerCut?.display===true&&!!(holding||bedroom||cutPlace==='vase'&&vase);
  carry.visible=false;
  bouquet.rotation.set(.51,0,0);
  if(holding){
   if(bouquet.parent!==carry)carry.add(bouquet);
   // A cut from the same four original heads. Put the stem bundle, not the
   // object centre, at the tested wrist-to-knuckle grasp.
   bouquet.scale.setScalar(1.08);bouquet.quaternion.copy(carryTilt);
   turn.copy(stemInHand).multiplyScalar(1.08).applyQuaternion(carryTilt);
   bouquet.position.copy(turn).negate();
  }else if(bedroom){
   if(bouquet.parent!==bedroom)bedroom.add(bouquet);
   // Use the actual celadon vessel's opening. The same flower mesh is
   // reparented, so there cannot be a second copy left on the desk.
   bouquet.scale.setScalar(.60);bouquet.position.set(0,.099,-.025);
  }else{
   if(bouquet.parent!==body)body.add(bouquet);
   bouquet.scale.setScalar(1);
   if(bouquet.visible){const p=spots[vase];bouquet.position.set(p.x,p.y+.300,p.z-.052);}
  }
  if(shopGift){
   if(ready&&bouquet.children.length&&!shopGift.flowers){
    const flowers=bouquet.clone(true);
    flowers.name='OriginalTokyoShopGiftFlowers';flowers.visible=true;
    // The countertop vase is deeper than the bedside vase. Fit the
    // existing stems into its opening while keeping all four heads above it.
    flowers.rotation.set(.30,0,0);flowers.scale.set(.95,1.30,.95);flowers.position.set(0,.185,-.037);
    flowers.updateMatrix();
    const fromVase=flowers.matrix.clone().invert();
    flowers.children.slice(1).forEach((stem,i)=>{
     const tip=new T.Vector3(0,stem.scale.y*.5,0).applyQuaternion(stem.quaternion).add(stem.position);
     const base=new T.Vector3((i-1.5)*.006,.092,.004).applyMatrix4(fromVase);
     const delta=tip.clone().sub(base);
     stem.position.copy(base).lerp(tip,.5);stem.scale.y=delta.length();
     stem.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,delta.normalize());
    });
    shopGift.flowers=flowers;shopGift.vase.add(flowers);
   }
   shopGift.vase.visible=!!shopGift.flowers&&Number.isSafeInteger(slots?.shopFlowerGift);
  }
  if(!group.visible)return;
  const p=spots[slot];group.position.set(p.x,p.y+.001,p.z-.072);
  const care=slots?.plantCare?.care??0,cut=slots?.flowerCut;
  const count=cut&&slots?.plantCare?.lastDay<=cut.day?12:Math.min(16,4+4*care);
  blooms.geometry.setDrawRange(0,count*24);
 }
 return {
  needsSource(p){return !closed&&!tried&&(inRiverScenery(p)||inMall(p)||carried());},
  setCarryScene(scene){scene.add(carry);apply();},
  carried,
  // No visual fallback on unsupported avatars, in a busy hand, or before
  // the original geometry has actually loaded. The saved bouquet remains.
  frameCarry(player,grip){
   carry.visible=false;
   if(closed||!carried()||!ready||!bouquet.children.length||bouquet.parent!==carry||
      !Number.isFinite(player?.yaw)||!grip?.(gripPoint)||
      ![gripPoint.x,gripPoint.y,gripPoint.z].every(Number.isFinite))return false;
   carry.position.copy(gripPoint);carry.rotation.y=player.yaw;carry.visible=true;return true;
  },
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
    if(material.name===names[2]){
     geometry.setIndex(new T.BufferAttribute(order,1));blooms=mesh;
     // Move four complete original flower heads; preserve source UVs and material.
     const cut=order.slice(12*24),clipped=own(geometry.clone()),bounds=new T.Box3();
     const point=new T.Vector3(),positions=clipped.attributes.position;
     for(const i of cut)bounds.expandByPoint(point.fromBufferAttribute(positions,i));
     const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
     if(Math.max(size.x,size.z)>.001){
      const k=.155/Math.max(size.x,size.z);clipped.translate(-center.x,-center.y,-center.z);
      clipped.scale(k,k,k);clipped.setIndex(new T.BufferAttribute(cut,1));
      const flowers=new T.Mesh(clipped,material);flowers.receiveShadow=true;bouquet.add(flowers);
      // The donor's tiny flowers are separate indexed heads with no stems.
      // Each new stem runs from inside the vase mouth to that head's underside.
      const stem=own(new T.CylinderGeometry(.0024,.0036,1,7));
      const green=own(new T.MeshStandardMaterial({color:0x596c3b,roughness:.84}));
      const boundsHead=new T.Box3();
      for(let j=0;j<4;j++){
       boundsHead.makeEmpty();
       for(const i of cut.slice(j*24,(j+1)*24))boundsHead.expandByPoint(point.fromBufferAttribute(positions,i));
       const tip=boundsHead.getCenter(new T.Vector3());tip.y=boundsHead.min.y-.002;
       const start=new T.Vector3((j-1.5)*.005,-.124,.110),delta=tip.clone().sub(start);
       const twig=new T.Mesh(stem,green);twig.position.copy(start).lerp(tip,.5);
       twig.scale.y=delta.length();twig.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,delta.normalize());bouquet.add(twig);
      }
     }
    }
   }
   ready=true;apply();return true;
  },
  ready:()=>ready,
  bouquetReady:()=>ready&&bouquet.children.length>0,
  setShopVase(vase){shopGift={vase,flowers:null};apply();},
  shopGiftReady:()=>!!shopGift?.flowers,
  shopGiftVisible:()=>shopGift?.vase.visible===true,
  needsGiftSource:p=>!!shopGift&&!closed&&!tried&&(Number.isSafeInteger(slots?.shopFlowerGift)||slots?.flowerCut?.display===true&&slots.flowerCut.place==='carried')&&inShop(p),
  setBedroomVase(anchor){bedroomVase=anchor;apply();},
  set(next){slots=next;apply();},
  shows:slot=>group.visible&&slots?.[slot]===plantId,
  pick(slot,ray){
   if(!group.visible||slots?.[slot]!==plantId)return false;
   group.updateWorldMatrix(true,true);
   return ray.intersectObjects(meshes,false).some(hit=>hit.object.visible);
  },
  dispose(){closed=true;group.removeFromParent();bouquet.removeFromParent();carry.removeFromParent();shopGift?.vase.removeFromParent();for(const mesh of meshes)mesh.removeFromParent();for(const r of owned)r.dispose();owned.clear();},
 };
}
