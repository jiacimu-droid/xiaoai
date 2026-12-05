import {PLAYER_OUTFIT_KEY} from './player-outfit.mjs';
const swatches=[
 {id:'original',label:'原版校服',tint:null},
 {id:'navy',label:'藏蓝配色',tint:0x8fa9e7},
 {id:'tea',label:'茶棕配色',tint:0xe0b892},
];
const mallSwatches=[];
const allSwatches=[...swatches,...mallSwatches];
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
  const choice=allSwatches.find(o=>o.id===id);
  if(!choice)return false;
  for(const [m,base] of materials){
   m.color.copy(base);
   if(choice.tint!==null)m.color.multiply(base.clone().setHex(choice.tint));
  }
  return true;
 };
}
export function mountUniformColors(doc,runtime,storage=localStorage){
 const add=(tag,parent,text)=>{
  const el=doc.createElement(tag);if(text)el.textContent=text;parent.append(el);return el;
 };
 const dialog=add('dialog',doc.body);dialog.id='wanderWardrobe';dialog.className='wander-sheet';
 dialog.setAttribute('aria-labelledby','wanderWardrobeTitle');
 const title=add('h2',dialog,'换装');title.id='wanderWardrobeTitle';
 const details=add('p',dialog,'在这里管理主角的装扮。');
 const cut=add('section',dialog);add('h3',cut,'服装款式');
 const cuts=add('div',cut);cuts.id='wanderOutfitChoices';cuts.setAttribute('role','group');cuts.setAttribute('aria-label','服装款式');
 const supportedCut=runtime.playerOutfits?.()===true;
 const cutHint=add('p',cut,supportedCut?'短袖衬衫与长裤是另一套真实衣服。':'当前安装的素材只有原版校服。');
 const styles={uniform:'校服',casual:'短袖衬衫 · 长裤'};
 for(const [id,text] of Object.entries(styles)){
  if(id!=='uniform'&&!supportedCut)continue;
  const b=add('button',cuts,text);b.type='button';b.dataset.outfit=id;
 }
 const label=add('h3',dialog,'校服配色');
 const choices=add('div',dialog);choices.id='wanderUniformChoices';choices.setAttribute('role','group');choices.setAttribute('aria-label','校服配色');
 const hair=add('section',dialog);add('h3',hair,'发型');add('p',hair,'原人物只有一套发型，暂无可换的款式。');
 const feedback=add('p',dialog);feedback.setAttribute('role','status');feedback.hidden=true;
 const back=add('button',dialog,'返回街景');back.type='button';back.onclick=()=>dialog.close();
 const css=add('style',doc.head);
 css.textContent=`
 #wanderWardrobe{inset:var(--top) var(--right) var(--bottom) auto;width:clamp(225px,46vw,340px);
  max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);height:max-content;margin:0;overflow:auto}
 #wanderWardrobe h2{margin:0 0 8px}#wanderWardrobe p{font-size:13px;line-height:1.5;margin:7px 0}
 #wanderWardrobe{padding:12px;border:1px solid #dfd1c87e;border-radius:12px;background:#211e2bf5;color:#fff3e9}
 #wanderWardrobe::backdrop{background:#0d0e1655}
 #wanderWardrobe h3{margin:8px 0 4px;font-size:14px}#wanderUniformChoices,#wanderOutfitChoices{display:flex;flex-wrap:wrap;gap:6px}
 #wanderWardrobe button{min-height:36px}#wanderWardrobe button[aria-pressed=true]{border-color:#ffe0aa;background:#f3d39d;color:#342218}
 .uniformChip{display:inline-block;width:11px;height:11px;border-radius:50%;border:1px solid #fff9;margin-right:4px;background:var(--outfit-tint)}
 `;
 function owned(){
  return [];
 }
 function options(id){
  const ownedColors=owned();
  const closet=[...swatches,...mallSwatches.filter(option=>ownedColors.includes(option.id))];
  choices.replaceChildren();
  for(const option of closet){
   const el=add('button',choices);el.type='button';el.dataset.uniform=option.id;
   el.setAttribute('aria-pressed',String(option.id===id));
   const chip=add('span',el);chip.className='uniformChip';chip.setAttribute('aria-hidden','true');
   chip.style.setProperty('--outfit-tint','#'+(option.tint??0xf3e5d7).toString(16).padStart(6,'0'));el.append(option.label);
  }
  return closet.some(option=>option.id===id)?id:'original';
 }
 let style='uniform';
 try{if(supportedCut&&storage.getItem(PLAYER_OUTFIT_KEY)==='casual'&&runtime.setPlayerOutfit('casual'))style='casual';}catch{}
 function updateStyle(){
  for(const button of cuts.children)button.setAttribute('aria-pressed',String(button.dataset.outfit===style));
  label.hidden=choices.hidden=!supported||style!=='uniform';
 }
 let stored;
 try{stored=storage.getItem(key);}catch{}
 let current=options(stored);
 const supported=runtime.setUniformColor(current);
 hair.hidden=cut.hidden=!supported;updateStyle();
 if(!supported)details.textContent='当前主角模型不支持校服配色；原有选择没有被改动。';
 function wear(id){
  if(!supported||!allSwatches.some(option=>option.id===id)||
     (mallSwatches.some(option=>option.id===id)&&!owned().includes(id)))return false;
  if(!runtime.setUniformColor(id))return false;
  try{storage.setItem(key,id);}catch{runtime.setUniformColor(current);return false;}
  current=id;
  for(const button of choices.children)button.setAttribute('aria-pressed',String(button.dataset.uniform===id));
  return true;
 }
 cuts.addEventListener('click',e=>{
  const id=e.target.closest('button')?.dataset.outfit;
  if(!supportedCut||!Object.hasOwn(styles,id)||id===style||!runtime.setPlayerOutfit(id))return;
  try{storage.setItem(PLAYER_OUTFIT_KEY,id);}catch{runtime.setPlayerOutfit(style);feedback.textContent='这套没能保存，已保留上一套。';feedback.hidden=false;return;}
  style=id;updateStyle();feedback.textContent='当前穿着：'+styles[id];feedback.hidden=false;
 });
 choices.addEventListener('click',e=>{
  const chosen=e.target.closest('button')?.dataset.uniform;if(!chosen)return;
  if(wear(chosen)){feedback.textContent='当前穿着：'+allSwatches.find(s=>s.id===current).label;}
  else{options(current);feedback.textContent='这款配色没能保存，已保留上一款。';}
  feedback.hidden=false;
 });
 return {
  wear,refresh:()=>options(current),
  label:()=>style==='casual'?styles.casual:supported?allSwatches.find(s=>s.id===current)?.label??'':'',
  open(prepare){
   if(dialog.open||doc.querySelector('dialog[open]'))return false;
   prepare?.();options(current);updateStyle();feedback.hidden=true;dialog.showModal();return true;
  }
 };
}
