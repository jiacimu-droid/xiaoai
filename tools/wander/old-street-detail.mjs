// Surveyed fixtures from the original centre tile; never infer them from
// generic mesh/texture names in a replacement map.
const LANTERNS=new Map([
 ['Cylinder072',-2.90],['Cylinder072001',-1.90],
 ['Cylinder072002',3.50],['Cylinder072003',4.50],
]);
const center=(id,url)=>id==='center'&&url==='models/district_center.glb';
// Structural wall/rail primitives are ray blockers; paper and foliage are not.
export function oldStreetBarrier(mesh){
 const name=mesh?.material?.name??'';
 return /^(Street_M_walls_|Street_M_beams_metal$|Street_M_konbinientrance$|Street_M_storefronts_japan_01$)/.test(name);
}
function realLantern(mesh){
 const m=mesh?.material;
 return mesh?.isMesh&&LANTERNS.has(mesh.name)&&m?.name==='Street_M_storefront_traditional'&&
  m.isMeshStandardMaterial&&!m.transparent&&!m.alphaTest&&mesh.geometry?.attributes.position?.count===318;
}
export function keepStreetDetail(id,url,mesh){return center(id,url)&&realLantern(mesh);}
const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
export function paperLanternOpacity(distance){
 // Only the nearest foreground softens, not the scenery across the street.
 return smooth((distance-.16)/.70);
}
export function shopWindowGlow(lightLevel){
 return .46*smooth((lightLevel-6)/25);
}
export function bindOldStreetDetail(T,id,url,root){
 if(!center(id,url)||!T.Box3||!T.Vector3)return null;
 root.updateWorldMatrix(true,true);
 const box=new T.Box3(),mid=new T.Vector3(),size=new T.Vector3(),lanterns=[],softened=[];
 let windowMesh=null,windowMaterial=null,windowSource=null;
 for(const [name,x] of LANTERNS){
  const item=root.getObjectByName(name);
  if(!realLantern(item)||!item.material.map)continue;
  box.setFromObject(item).getCenter(mid);box.getSize(size);
  if(Math.abs(mid.x-x)>.05||Math.abs(mid.y-2.91)>.05||Math.abs(mid.z-3.4)>.05||
   Math.abs(size.x-.33)>.06||Math.abs(size.y-.52)>.06||Math.abs(size.z-.33)>.06)continue;
  const source=item.material;
  const ghost=source.clone();ghost.transparent=true;ghost.depthWrite=false;
  lanterns.push({item,source,ghost,bounds:box.clone()});
 }
 const shop=root.getObjectByName('Mesh006_8');
 if(shop?.isMesh&&shop.parent?.name==='Object1284363'&&shop.material?.name==='Street_M_windows_residental'&&
    shop.material?.isMeshStandardMaterial&&shop.material.map&&shop.geometry?.attributes.position?.count===20){
  box.setFromObject(shop).getCenter(mid);box.getSize(size);
  if(Math.abs(mid.x+4.99)<.05&&Math.abs(mid.z+4.42)<.05&&Math.abs(size.x-4.13)<.07&&size.z<.02){
   windowMesh=shop;windowSource=shop.material;windowMaterial=windowSource.clone();
   windowMaterial.emissive.setHex(0xffdec1);windowMaterial.emissiveMap=windowSource.map;
   windowMaterial.emissiveIntensity=0;
   shop.material=windowMaterial;
  }
 }
 if(!lanterns.length&&!windowMesh)return null;
 return {
  setLight(level){if(windowMaterial&&Number.isFinite(level))windowMaterial.emissiveIntensity=shopWindowGlow(level);},
  beforeMainCamera(eye){
   for(const l of lanterns){
    if(!l.item.visible)continue;
    const d=l.bounds.distanceToPoint(eye);
    if(d>=.86)continue;
    const a=paperLanternOpacity(d);
    if(a<=.015)l.item.visible=false;
    else{l.ghost.opacity=a;l.item.material=l.ghost;}
    softened.push(l);
   }
  },
  afterMainCamera(){
   for(const l of softened){l.item.visible=true;l.item.material=l.source;}
   softened.length=0;
  },
  dispose(){
   this.afterMainCamera();
   for(const l of lanterns)l.ghost.dispose();
   if(windowMesh)windowMesh.material=windowSource;
   windowMaterial?.dispose(); // does not dispose the original shared texture
  },
 };
}
