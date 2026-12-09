// The shipped casual meshes have independent cloth materials and no color map.
export const CASUAL_COLOR_KEY='wander-casual-color-v1';
export const CASUAL_COLORS=Object.freeze([
 Object.freeze({id:'original',label:'原版 · 白衫牛仔',shirt:0xe4e6e7,pants:0x375d7f}),
 Object.freeze({id:'moss',label:'雾绿 · 沙米',shirt:0x84998b,pants:0xa39378}),
 Object.freeze({id:'rose',label:'灰粉 · 深棕',shirt:0xbe8e94,pants:0x534442}),
 Object.freeze({id:'ink',label:'墨黑 · 暖白',shirt:0x393943,pants:0xc8bdad}),
]);
export const isCasualColor=id=>CASUAL_COLORS.some(c=>c.id===id);
export function createCasualColors(root,config){
 if(config.customAvatar||config.url!=='models/player.glb')return null;
 const parts=[['Wardrobe_Shirt','Wardrobe_shirt'],['Wardrobe_Trousers','Wardrobe_pants']]
  .map(([object,name])=>{
   const mesh=root.getObjectByName(object),m=mesh?.material;
   return mesh?.isSkinnedMesh&&mesh.userData?.wanderOutfit==='casual'&&m?.name===name&&m.color&&!m.map?m:null;
  });
 if(parts.some(m=>!m)||parts[0]===parts[1])return null;
 const originals=parts.map(m=>m.color.clone());
 return id=>{
  const c=CASUAL_COLORS.find(item=>item.id===id);
  if(!c)return false;
  parts.forEach((m,i)=>id==='original'?m.color.copy(originals[i]):m.color.setHex(i?c.pants:c.shirt));
  return true;
 };
}
