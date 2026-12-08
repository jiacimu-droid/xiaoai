// A closet choice toggles fitted pieces on the same animated stock avatar.
// Older packs and imported avatars never show a working-looking false choice.
const originals=['Body_cut','Pantie','School_Uniform_cut'];
const casual=['Wardrobe_Body','Wardrobe_Shirt','Wardrobe_Trousers'];
export const PLAYER_OUTFIT_KEY='wander-player-outfit-v1';
export function bindPlayerOutfit(root,config){
 const pieces=casual.map(name=>root.getObjectByName(name));
 // An incomplete pack must not show loose extra geometry over the real uniform.
 for(const mesh of pieces)if(mesh?.userData?.wanderOutfit==='casual')mesh.visible=false;
 if(config.customAvatar||config.url!=='models/player.glb')return null;
 const stock=originals.map(name=>root.getObjectByName(name));
 if(stock.some(m=>!m?.isSkinnedMesh)||pieces.some(m=>!m?.isSkinnedMesh||m.userData?.wanderOutfit!=='casual'))return null;
 const bones=stock[0].skeleton?.bones;
 if(!bones?.length||[...stock,...pieces].some(mesh=>{
  const b=mesh.skeleton?.bones;return b?.length!==bones.length||b.some((bone,i)=>bone!==bones[i]);
 }))return null;
 const originalVisibility=stock.map(m=>m.visible);
 return id=>{
  if(id!=='uniform'&&id!=='casual')return false;
  stock.forEach((mesh,i)=>{mesh.visible=id==='uniform'&&originalVisibility[i];});
  for(const mesh of pieces)mesh.visible=id==='casual';
  return true;
 };
}

export const PLAYER_ACCESSORY_KEY='wander-player-accessories-v1';
export const PLAYER_ACCESSORIES=Object.freeze({earrings:'耳饰',hairpin:'发夹'});
const accessoryMeshes={earrings:'Earrings',hairpin:'Hairpin'};
export function bindPlayerAccessories(root,config){
 if(config.customAvatar||config.url!=='models/player.glb')return null;
 const body=root.getObjectByName('Body_cut'),bones=body?.skeleton?.bones;
 if(!body?.isSkinnedMesh||bones?.length!==216)return null;
 const meshes=new Map();
 for(const [id,name] of Object.entries(accessoryMeshes)){
  const object=root.getObjectByName(name);
  const parts=object?.isSkinnedMesh?[object]:object?.isGroup?object.children:[];
  if(parts.length&&parts.every(mesh=>{
   const joints=mesh.skeleton?.bones;
   return mesh.isSkinnedMesh&&joints?.length===bones.length&&joints.every((bone,i)=>bone===bones[i]);
  }))meshes.set(id,object);
 }
 if(!meshes.size)return null;
 return {
  state:()=>Object.fromEntries([...meshes].map(([id,mesh])=>[id,mesh.visible])),
  set(id,on){
   const mesh=meshes.get(id);
   if(!mesh||typeof on!=='boolean')return false;
   mesh.visible=on;return true;
  }
 };
}
