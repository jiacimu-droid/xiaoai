const swatches=[
 {id:'original',label:'原版校服',tint:null},
 {id:'navy',label:'藏蓝配色',tint:0x8fa9e7},
 {id:'tea',label:'茶棕配色',tint:0xe0b892},
];
const key='wander-uniform-color-v1';
const uniform='Mobile_M_School_Uniform';
export function createUniformColors(root,config){
 if(config.url!=='models/player.glb'||config.customAvatar)return null;
 const materials=new Map();
 root.traverse(o=>{
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m?.name===uniform&&m.color&&!materials.has(m))materials.set(m,m.color.clone());
  }
 });
 if(!materials.size)return null;
 return id=>{
  const choice=swatches.find(o=>o.id===id);
  if(!choice)return false;
  for(const [m,base] of materials){
   m.color.copy(base);
   if(choice.tint!==null)m.color.multiply(base.clone().setHex(choice.tint));
  }
  return true;
 };
}
export function mountUniformColors(doc,runtime,storage=localStorage){
 const row=doc.getElementById('follow')?.parentElement??doc.querySelector('.routeButtons');
 const select=doc.createElement('select');
 select.setAttribute('aria-label','主角校服配色');select.hidden=true;
 for(const option of swatches)select.append(new Option(option.label,option.id));
 row.append(select);
 try{
  const stored=storage.getItem(key);
  if(swatches.some(s=>s.id===stored))select.value=stored;
 }catch{}
 select.hidden=!runtime.setUniformColor(select.value);
 select.onchange=()=>{
  if(runtime.setUniformColor(select.value)){try{storage.setItem(key,select.value);}catch{}}
 };
 return {label:()=>select.hidden?'':swatches.find(s=>s.id===select.value)?.label??''};
}
