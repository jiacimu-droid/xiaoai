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
