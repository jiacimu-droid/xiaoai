// The original outdoor asphalt only. Indoor tile, curb, grass, roof and
// decals keep their original materials even if part of a neighboring tile.
const street=Object.freeze({
 west:'district_west',center:'district_center',east:'district_east',
 new_street_surface:'new_street_surface',new_street_vista:'new_street_vista',
 next_street_join:'new_street_join',tea_outside:'tea-outside',tea_seam:'tea-seam',
 south_street:'south-street',
});
const names=new Set(['Street_M_asphalt_01','Street_M_asphalt_02']);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export function wetRoadFinish(roughness,wet){
 const t=Number.isFinite(wet)?clamp(wet,0,1):0;
 // Keep broad, subdued highlights rather than a mirror or added lights.
 return {roughness:roughness+(Math.min(roughness,Math.max(.31,roughness*.54))-roughness)*t,
  r:1-.205*t,g:1-.169*t,b:1-.123*t};
}
export function createWetRoad(T,initialWet=false){
 const roots=new Map(),box=new T.Box3();
 let amount=initialWet?1:0,painted=amount;
 function apply(entries,t){
  for(const [material,base,roughness] of entries){
   const coat=wetRoadFinish(roughness,t);
   material.roughness=coat.roughness;
   material.color.setRGB(base.r*coat.r,base.g*coat.g,base.b*coat.b);
  }
 }
 function bind(id,url,root){
  if(!Object.hasOwn(street,id)||url!=='models/'+street[id]+'.glb'||!root||roots.has(root))return 0;
  const candidates=new Set(),excluded=new Set();
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   if(!o.isMesh)return;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m?.isMeshStandardMaterial||!m.map||m.transparent||m.alphaTest||
       !names.has(m.name)||!Number.isFinite(m.roughness))continue;
    const g=o.geometry;
    if(!g?.attributes?.position||o.isSkinnedMesh||o.isInstancedMesh){
     excluded.add(m);continue;
    }
    if(!g.boundingBox)g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    const spanX=box.max.x-box.min.x,spanZ=box.max.z-box.min.z,y=box.max.y-box.min.y;
    // Authored street primitives are large horizontal surfaces, not asphalt
    // textures reused on a vertical edge, underside or decoration.
    if(![spanX,spanZ,y].every(Number.isFinite)||spanX<.43||spanZ<.43||y>.23)excluded.add(m);
    else candidates.add(m);
   }
  });
  const entries=[...candidates].filter(m=>!excluded.has(m))
   .map(m=>[m,m.color.clone(),m.roughness]);
  if(!entries.length)return 0;
  roots.set(root,entries);if(painted>0)apply(entries,painted);return entries.length;
 }
 function release(root){
  const entries=roots.get(root);
  if(entries){roots.delete(root);if(painted>0)apply(entries,0);}
 }
 return {bind,release,frame(wet,seconds){
  const target=wet===true?1:0;
  if(amount===target)return;
  const dt=Number.isFinite(seconds)?clamp(seconds,0,.10):0;
  amount=clamp(amount+(target?1:-1)*dt*(target?.82:.60),0,1);
  const next=Math.round(amount*24)/24;
  if(next===painted)return;
  painted=next;
  for(const entries of roots.values())apply(entries,next);
 }};
}
