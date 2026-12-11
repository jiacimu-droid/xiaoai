import {saveWardrobePortrait,wardrobePortraitChoice,WARDROBE_PHOTO_KEY} from './wardrobe-portrait.mjs';
import {wallPhotoObjectURL} from './home-wall-photo.mjs';
import {PLAYER_HAIR_KEY,PLAYER_HAIR_LABELS} from './player-hair.mjs';
import {PLAYER_OUTFIT_KEY,PLAYER_ACCESSORY_KEY,PLAYER_ACCESSORIES} from './player-outfit.mjs';
import {MALL_GOODS} from './mall.mjs';
import {createFittingSession} from './fitting-session.mjs';
import {economyAction,readEconomy} from './neighborhood-economy.mjs';
import {LOOK_NAMES,lookPhotos,wardrobeLooks} from './wardrobe-looks.mjs';
import {CASUAL_COLOR_KEY,CASUAL_COLORS,isCasualColor} from './casual-colors.mjs';

const swatches=[
 {id:'original',label:'原版校服',tint:null},
 {id:'navy',label:'藏蓝配色',tint:0x8fa9e7},
 {id:'tea',label:'茶棕配色',tint:0xe0b892},
 {id:'sage',label:'松雾绿',tint:0x9dbda2},
 {id:'lilac',label:'烟紫灰',tint:0xbfa9ce},
];
const mallSwatches=Object.entries(MALL_GOODS).filter(([,good])=>good.uniform)
 .map(([id,good])=>({id,label:good.name,tint:good.uniform}));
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
export function mountUniformColors(doc,runtime,storage=localStorage,onPortrait,onLookPhotos){
 const add=(tag,parent,text)=>{
  const el=doc.createElement(tag);if(text)el.textContent=text;parent.append(el);return el;
 };
 const dialog=add('dialog',doc.body);dialog.id='wanderWardrobe';dialog.className='wander-sheet';
 dialog.setAttribute('aria-labelledby','wanderWardrobeTitle');
 const bar=add('header',dialog);
 const title=add('h2',bar,'换装');title.id='wanderWardrobeTitle';
 const barActions=add('div',bar);
 const details=add('p',dialog);details.hidden=true;
 const cut=add('section',dialog);add('h3',cut,'服装款式');
 const cuts=add('div',cut);cuts.id='wanderOutfitChoices';cuts.setAttribute('role','group');cuts.setAttribute('aria-label','服装款式');
 const supportedCut=runtime.playerOutfits?.()===true;
 if(!supportedCut)add('p',cut,'当前安装的素材只有原版校服。');
 const styles={uniform:'校服',casual:'短袖衬衫 · 长裤'};
 for(const [id,text] of Object.entries(styles)){
  if(id!=='uniform'&&!supportedCut)continue;
  const b=add('button',cuts,text);b.type='button';b.dataset.outfit=id;
 }
 const label=add('h3',dialog,'校服配色');
 const choices=add('div',dialog);choices.id='wanderUniformChoices';choices.setAttribute('role','group');choices.setAttribute('aria-label','校服配色');
 const hair=add('section',dialog);add('h3',hair,'发型');
 const hairChoices=add('div',hair);hairChoices.id='wanderHairChoices';hairChoices.setAttribute('role','group');
 hairChoices.setAttribute('aria-label','发型');
 const hasHair=runtime.playerHairStyles?.()===true;
 const ids=hasHair?(runtime.playerHairOptions?.()??['original','swept']):[];
 const hairStyles=Object.fromEntries(ids.filter(id=>Object.hasOwn(PLAYER_HAIR_LABELS,id)).map(id=>[id,PLAYER_HAIR_LABELS[id]]));
 let chosenHair='original';
 try{
  const saved=storage.getItem(PLAYER_HAIR_KEY);
  if(Object.hasOwn(hairStyles,saved)&&runtime.setPlayerHair(saved))chosenHair=saved;
 }catch{}
 if(hasHair)for(const [id,label] of Object.entries(hairStyles)){
  const b=add('button',hairChoices,label);b.type='button';b.dataset.hairstyle=id;
  b.setAttribute('aria-pressed',String(id===chosenHair));
 }else add('p',hair,'当前人物没有可换发型。');
 const accessory=add('section',dialog);add('h3',accessory,'随身饰品');
 const closetPin=add('button',accessory,'戴上月牙胸针');closetPin.id='wardrobeMoonBrooch';closetPin.type='button';closetPin.hidden=true;
 const accessoryChoices=add('div',accessory);accessoryChoices.id='wanderAccessoryChoices';accessoryChoices.setAttribute('role','group');accessoryChoices.setAttribute('aria-label','随身饰品');
 const equipped=runtime.playerAccessories?.()??{};
 const supportedIds=Object.keys(PLAYER_ACCESSORIES).filter(id=>typeof equipped[id]==='boolean');
 accessory.hidden=!supportedIds.length;
 let preferences={};
 try{
  const raw=storage.getItem(PLAYER_ACCESSORY_KEY);
  const value=raw&&raw.length<160?JSON.parse(raw):null;
  if(value&&typeof value==='object'&&!Array.isArray(value))
   for(const id of Object.keys(PLAYER_ACCESSORIES))if(Object.hasOwn(value,id)&&typeof value[id]==='boolean')preferences[id]=value[id];
 }catch{}
 for(const id of supportedIds){
  if(Object.hasOwn(preferences,id)&&runtime.setPlayerAccessory(id,preferences[id]))equipped[id]=preferences[id];
  const b=add('button',accessoryChoices,PLAYER_ACCESSORIES[id]);b.type='button';b.dataset.accessory=id;
  b.setAttribute('aria-pressed',String(equipped[id]));
 }
 add('p',dialog,'雾汀百货衣饰柜台买到的配色，也会出现在这里。');
 const feedback=add('p',dialog);feedback.setAttribute('role','status');feedback.hidden=true;
 const looksPanel=add('section',dialog);looksPanel.id='wanderLooks';looksPanel.hidden=true;
 add('h3',looksPanel,'我的搭配');
 const looksActions=add('div',looksPanel);
 const lookButtons=LOOK_NAMES.map((name,i)=>{
  const row=add('div',looksActions),choose=add('button',row),save=add('button',row);
  choose.type=save.type='button';choose.id='wanderLookWear'+i;save.id='wanderLookSave'+i;
  const poster=add('img',choose),caption=add('span',choose);
  poster.alt='';poster.hidden=true;
  poster.onerror=()=>{poster.hidden=true;};
  save.setAttribute('aria-label','把当前穿着存入'+name);return {choose,save,poster,caption,url:null};
 });
 const lookPanel=add('section',dialog);lookPanel.id='wanderLookPreview';lookPanel.hidden=true;
 const lookTitle=add('h3',lookPanel),lookHint=add('p',lookPanel);
 const lookActions=add('div',lookPanel);
 const lookCompare=add('button',lookActions),lookConfirm=add('button',lookActions,'穿上这套'),
  lookCancel=add('button',lookActions,'取消试穿');
 lookCompare.id='lookCompare';lookConfirm.id='lookConfirm';lookCancel.id='lookCancel';
 for(const b of [lookCompare,lookConfirm,lookCancel])b.type='button';
 const portraitPanel=add('section',dialog);portraitPanel.id='wardrobePortrait';portraitPanel.hidden=true;
 add('h3',portraitPanel,'换装留影');
 const photoButton=add('button',portraitPanel,'拍当前穿搭');photoButton.type='button';photoButton.id='wardrobeShutter';
 const photoView=add('button',portraitPanel,'看上次留影');photoView.type='button';photoView.id='wardrobeSeePhoto';photoView.hidden=true;
 const portraitImg=add('img',portraitPanel);portraitImg.alt='当前游戏的单人穿搭留影';portraitImg.hidden=true;
 let portraitEpoch=0,portraitUrl=null,portraitReplacing=null;
 function clearPortraitView(){
  if(portraitUrl){URL.revokeObjectURL(portraitUrl);portraitUrl=null;}
  portraitImg.removeAttribute?.('src');portraitImg.hidden=true;
  photoView.textContent='看上次留影';
 }
 function resetPortrait(){
  portraitEpoch++;portraitReplacing=null;photoButton.disabled=false;
  const choice=wardrobePortraitChoice(storage);
  photoButton.textContent=choice?'重拍留影':'拍当前穿搭';
  photoView.hidden=!choice;
  clearPortraitView();
 }
 photoView.onclick=()=>{
  const choice=wardrobePortraitChoice(storage);
  if(!dialog.open||doc.hidden||fitting||lookPreview||!choice)return;
  if(!portraitImg.hidden){clearPortraitView();return;}
  try{portraitUrl=wallPhotoObjectURL(choice.record);portraitImg.src=portraitUrl;
   portraitImg.hidden=false;photoView.textContent='收起照片';
  }catch{clearPortraitView();feedbackText('这张暂时打不开，原照片没有改动。');}
 };
 photoButton.onclick=async()=>{
  if(!dialog.open||doc.hidden||fitting||lookPreview||photoButton.disabled||dialog.dataset.preview!=='true')return;
  const epoch=portraitEpoch;
  try{
   const before=storage.getItem(WARDROBE_PHOTO_KEY);
   if(before!==null){
    if(!wardrobePortraitChoice(storage)){feedbackText('旧留影暂时无法读取，不会覆盖。');return;}
    if(portraitReplacing!==before){
     portraitReplacing=before;photoButton.textContent='确认替换留影';
     feedbackText('只替换衣柜里的留影，已经摆进相框的照片不会变。');return;
    }
   }
   portraitReplacing=null;photoButton.disabled=true;photoButton.textContent='正在留影…';
   const shot=await runtime.captureWardrobePortrait?.();
   if(epoch!==portraitEpoch||!dialog.open||doc.hidden||fitting||lookPreview)return;
   if(!saveWardrobePortrait(storage,before,shot?.url))throw Error('Wardrobe portrait not saved');
   onPortrait?.(wardrobePortraitChoice(storage));
   clearPortraitView();photoView.hidden=false;
   feedbackText('留影已存。可以去河畔小屋给书桌墙或客厅书架的相框换上它。');
  }catch{if(epoch===portraitEpoch&&dialog.open&&!doc.hidden)feedbackText('这张没有存下来，原照片没变。');}
  finally{
   if(epoch===portraitEpoch&&!portraitReplacing){
    photoButton.disabled=false;photoButton.textContent=wardrobePortraitChoice(storage)?'重拍留影':'拍当前穿搭';
   }
  }
 };
 const detailsCam=add('button',barActions,'看细节');detailsCam.type='button';detailsCam.hidden=true;
 detailsCam.onclick=()=>{
  const close=detailsCam.getAttribute('aria-pressed')!=='true';
  if(runtime.wardrobeDetail?.(close&&fitting?.pin?'brooch':close)!==true)return;
  detailsCam.setAttribute('aria-pressed',String(close));detailsCam.textContent=close?'看全身':'看细节';
 };
 const turn=add('button',barActions,'转身预览');turn.type='button';turn.hidden=true;turn.onclick=()=>runtime.turnWardrobe?.();
 const back=add('button',barActions,'返回街景');back.type='button';back.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  resetPortrait();closeLookPreview();clearLookPhotos();runtime.wardrobePreview?.(false);detailsCam.hidden=true;delete dialog.dataset.preview;
 });
 const fittingPanel=add('section',dialog);fittingPanel.hidden=true;
 fittingPanel.id='wanderFittingPanel';
 const item=add('h3',fittingPanel),hint=add('p',fittingPanel);
 const compare=add('button',fittingPanel);compare.type='button';compare.id='mallFittingCompare';
 const purchase=add('button',fittingPanel);purchase.type='button';purchase.id='mallFittingBuy';
 let fitting=null;
 function closeFitting(returnToCounter=true){
  if(!fitting)return;
  const {session,onReturn}=fitting;
  fitting=null;session.close();delete dialog.dataset.fitting;
  fittingPanel.hidden=true;title.textContent='换装';back.textContent='返回街景';turn.textContent='转身预览';
  if(returnToCounter&&!doc.hidden)onReturn?.();
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)closeFitting();});
 doc.addEventListener?.('visibilitychange',()=>{if(doc.hidden){resetPortrait();clearLookPhotos();if(fitting||lookPreview){closeFitting(false);closeLookPreview();dialog.close();}}else if(dialog.open)refreshLooks();});
 doc.defaultView?.addEventListener('pagehide',()=>{resetPortrait();clearLookPhotos();if(fitting||lookPreview){closeFitting(false);closeLookPreview();dialog.close();}},{once:true});
 const css=add('style',doc.head);
 css.textContent=`
 #wanderWardrobe{inset:var(--top) var(--right) var(--bottom) auto;width:clamp(225px,46vw,340px);
  max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);height:max-content;margin:0;overflow:auto}
 body:has(#wanderWardrobe[open][data-preview=true]) #chrome{visibility:hidden}
 #wanderWardrobe header{position:sticky;top:-12px;z-index:1;background:#211e2b;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 0 5px;margin-bottom:4px}
 #wanderWardrobe header div{display:flex;gap:4px}
 #wanderWardrobe header button{padding-inline:7px;min-width:0;white-space:nowrap}
 #wanderWardrobe h2{white-space:nowrap}
 #wanderLooks>div>div{display:grid;grid-template-columns:1fr auto;gap:5px;margin-bottom:5px}
 #wanderLooks button:first-child{text-align:left;padding-inline:8px;display:flex;align-items:center;gap:9px;min-width:0}
 #wanderLooks img:not([hidden]){width:40px;aspect-ratio:4/5;object-fit:cover;border-radius:5px;flex:none;background:#292630}
 #wanderLooks button:first-child span{overflow-wrap:anywhere}
 #wanderLooks button:last-child{align-self:center}
 #wanderWardrobe[data-look-preview] > :not(header):not(#wanderLookPreview):not([role=status]){display:none}
 #wanderLookPreview>div{display:flex;gap:5px;flex-wrap:wrap}
 #wanderLookPreview #lookConfirm:not(:disabled){background:#f3d39d;color:#342218}
 @media (orientation:landscape){#wanderWardrobe:has(#wanderLooks:not([hidden])){min-width:min(275px,48vw)}}
 #wanderWardrobe h2{margin:0;font-size:20px}#wanderWardrobe p{font-size:13px;line-height:1.5;margin:7px 0}
 #wanderWardrobe{padding:12px;border:1px solid #dfd1c87e;border-radius:12px;background:#211e2bf5;color:#fff3e9}
 #wanderWardrobe::backdrop{background:#0d0e1655}
 #wanderWardrobe[data-preview=true]::backdrop{background:transparent}
 #wanderWardrobe h3{margin:8px 0 4px;font-size:14px}#wanderUniformChoices,#wanderOutfitChoices,#wanderHairChoices,#wanderAccessoryChoices{display:flex;flex-wrap:wrap;gap:6px}
 #wanderWardrobe button{min-height:36px}#wanderWardrobe button[aria-pressed=true]{border-color:#ffe0aa;background:#f3d39d;color:#342218}
 @media (orientation:portrait){#wanderWardrobe[data-preview=true]{inset:auto 8px 8px;width:auto;max-height:52dvh;max-width:none}}
 #wanderWardrobe[data-fitting=true] section:not(#wanderFittingPanel),
 #wanderWardrobe[data-fitting=true]>h3,#wanderWardrobe[data-fitting=true]>#wanderUniformChoices,
 #wanderWardrobe[data-fitting=true]>p:not([role=status]){display:none}
 #wanderWardrobe[data-fitting=true] header{gap:6px}
 #wanderWardrobe[data-fitting=true] header div{flex-wrap:wrap;justify-content:flex-end}
 #wanderWardrobe[data-fitting=true] header h2{font-size:17px;white-space:nowrap}
 #wanderWardrobe[data-fitting=true] header button{min-width:0;white-space:nowrap;padding-inline:8px}
 #wardrobePortrait button{margin-right:4px}
 #wardrobePortrait img:not([hidden]){display:block;margin:6px auto 0;max-width:100%;max-height:152px;object-fit:contain;border-radius:6px}
 #wanderFittingPanel button{margin:2px 6px 2px 0}
 #mallFittingBuy:not(:disabled){background:#f3d39d;color:#342218;border-color:#ffe0aa}
 .uniformChip{display:inline-block;width:11px;height:11px;border-radius:50%;border:1px solid #fff9;margin-right:4px;background:var(--outfit-tint)}
 `;
 function owned(){
  try{return readEconomy(storage).owned;}catch{return [];}
 }
 const uniformCloset=()=>{const have=owned();return [...swatches,...mallSwatches.filter(option=>have.includes(option.id))];};
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 function options(){
  const casual=style==='casual',id=casual?casualCurrent:current;
  const closet=casual?(supportsCasual?CASUAL_COLORS:[]):uniformCloset();
  label.textContent=casual?'便装配色':'校服配色';
  choices.setAttribute('aria-label',label.textContent);
  choices.replaceChildren();
  for(const option of closet){
   const el=add('button',choices);el.type='button';if(casual)el.dataset.casualColor=option.id;else el.dataset.uniform=option.id;
   el.setAttribute('aria-pressed',String(option.id===id));
   const chip=add('span',el);chip.className='uniformChip';chip.setAttribute('aria-hidden','true');
   chip.style.setProperty('--outfit-tint',casual?'linear-gradient(135deg,'+hex(option.shirt)+' 50%,'+hex(option.pants)+' 50%)':hex(option.tint??0xf3e5d7));el.append(option.label);
  }
  return id;
 }
 let style='uniform';
 try{if(supportedCut&&storage.getItem(PLAYER_OUTFIT_KEY)==='casual'&&runtime.setPlayerOutfit('casual'))style='casual';}catch{}
 function syncBrooch(){
  let r;try{r=readEconomy(storage);}catch{}
  const owned=r?.owned.includes('brooch')===true;
  const can=runtime.playerBrooch?.()===true,down=owned&&(r.display==='brooch'||r.displayRight==='brooch');
  if(can)runtime.setPlayerBrooch?.(owned&&r.wornBrooch===true);
  closetPin.hidden=!owned||!can;closetPin.disabled=!!down;
  closetPin.setAttribute('aria-pressed',String(r?.wornBrooch===true));
  closetPin.textContent=down?'月牙胸针在书桌上':r?.wornBrooch?'取下月牙胸针':'戴上月牙胸针';
  accessory.hidden=!supportedIds.length&&closetPin.hidden;
  return {owned,can,down,worn:r?.wornBrooch===true};
 }
 function setBrooch(on){
  if(doc.hidden||fitting||typeof on!=='boolean')return false;
  const snapshot=syncBrooch();
  if(!snapshot.owned||!snapshot.can||snapshot.down||snapshot.worn===on)return false;
  if(!runtime.setPlayerBrooch(on))return false;
  try{
   if(!economyAction(storage,{action:'wearBrooch',id:on})){syncBrooch();return false;}
  }catch{syncBrooch();return false;}
  syncBrooch();return true;
 }
 closetPin.onclick=()=>{
  if(!dialog.open||closetPin.hidden||closetPin.disabled)return;
  const next=closetPin.getAttribute('aria-pressed')!=='true';
  feedbackText(setBrooch(next)?next?'月牙胸针已别在衣服上。':'月牙胸针已收进衣柜。':'胸针没有换上，保留原来的状态。');
 };
 function updateStyle(){
  for(const button of cuts.children)button.setAttribute('aria-pressed',String(button.dataset.outfit===style));
  label.hidden=choices.hidden=!supported||style==='casual'&&!supportsCasual;options();syncBrooch();
 }
 let stored;
 try{stored=storage.getItem(key);}catch{}
 let current=uniformCloset().some(o=>o.id===stored)?stored:'original';
 const supported=runtime.setUniformColor(current),supportsCasual=supportedCut&&runtime.setCasualColor?.('original')===true;
 let casualCurrent='original';
 try{
  const tone=storage.getItem(CASUAL_COLOR_KEY);
  if(supportsCasual&&isCasualColor(tone)&&runtime.setCasualColor(tone))casualCurrent=tone;
 }catch{}
 hair.hidden=cut.hidden=!supported;updateStyle();
 if(!supported){details.textContent='当前主角模型不支持校服配色；原有选择没有被改动。';details.hidden=false;}
 const looks=wardrobeLooks(storage),photos=lookPhotos(storage),photoSerial=[0,0];
 let resumed=false,lookPreview=null;
 const currentLook=()=>({style,hair:chosenHair,color:current,accessories:{...equipped},
  ...(casualCurrent!=='original'?{casualColor:casualCurrent}:{})});
 const availableColor=id=>allSwatches.some(o=>o.id===id)&&
  (!mallSwatches.some(o=>o.id===id)||owned().includes(id));
 const availableLook=v=>supported&&supportedCut&&availableColor(v.color)&&(!v.casualColor||supportsCasual)&&(Object.hasOwn(hairStyles,v.hair)||v.hair==='original')&&
  Object.keys(v.accessories).every(id=>supportedIds.includes(id));
 function paintLook(v){
  // Model capabilities are verified before selection, but a transition may
  // still fail. Callers restore the previous complete appearance in that case.
  return runtime.setPlayerOutfit(v.style)&&runtime.setUniformColor(v.color)&&
   (!supportsCasual||runtime.setCasualColor(v.casualColor??'original'))&&
   (!hasHair||runtime.setPlayerHair(v.hair))&&
   Object.entries(v.accessories).every(([id,on])=>runtime.setPlayerAccessory(id,on));
 }
 function adoptLook(v){
  style=v.style;current=v.color;casualCurrent=v.casualColor??'original';chosenHair=v.hair;Object.assign(equipped,v.accessories);
  updateStyle();
  for(const b of hairChoices.children)b.setAttribute('aria-pressed',String(b.dataset.hairstyle===chosenHair));
  for(const b of accessoryChoices.children)b.setAttribute('aria-pressed',String(equipped[b.dataset.accessory]));
 }
 try{
  const active=looks.read()?.active;
  if(active&&availableLook(active)){
   const previous=currentLook();
   if(paintLook(active)){resumed=true;adoptLook(active);}
   else paintLook(previous);
  }
 }catch{}
 function feedbackText(t){feedback.textContent=t;feedback.hidden=false;}
 function clearLookPhotos(){
  for(const row of lookButtons){
   if(row.url)URL.revokeObjectURL(row.url);
   row.url=null;row.poster.hidden=true;row.poster.removeAttribute?.('src');
  }
 }
 function refreshLooks(){
  let stored=null;
  try{stored=looks.read();}catch{}
  looksPanel.hidden=!supported||!supportedCut;
  clearLookPhotos();
  lookButtons.forEach((row,i)=>{
   const {choose,save,poster,caption}=row,look=stored?.slots[i],picture=dialog.open&&!doc.hidden&&photos.read(i);
   if(picture)try{row.url=wallPhotoObjectURL(picture);poster.src=row.url;poster.hidden=false;}catch{}
   caption.textContent=look?'试穿 '+LOOK_NAMES[i]+' · '+styles[look.style]:LOOK_NAMES[i]+' · 空';
   choose.disabled=!look||!availableLook(look);save.disabled=!stored;
   save.textContent=look?'更新':'存入';
  });
 }
 function closeLookPreview(restoreFocus=false){
  if(!lookPreview)return;
  const old=lookPreview;lookPreview=null;old.session.close();
  delete dialog.dataset.lookPreview;lookPanel.hidden=true;refreshLooks();
  if(restoreFocus&&dialog.open&&!doc.hidden)old.button.focus?.();
 }
 function repaintLook(){
  if(!lookPreview)return;
  const sample=lookPreview.session.sample();
  lookCompare.textContent=sample?'对照原来穿着':'再试这套';
  lookHint.textContent=sample?'现在只是在试穿。选「穿上这套」才会保存。':'现在是试穿前的搭配，可以再对比一次。';
  lookConfirm.disabled=!sample;
  dialog.dataset.lookPreview=sample?'sample':'original';
 }
 lookCompare.onclick=()=>{
  if(!lookPreview||!dialog.open||doc.hidden)return;
  if(!lookPreview.session.compare(!lookPreview.session.sample())){
   closeLookPreview();feedbackText('这套暂时无法预览，已恢复原来穿着。');return;
  }
  repaintLook();
 };
 lookConfirm.onclick=()=>{
  if(!lookPreview||!dialog.open||doc.hidden||lookConfirm.disabled)return;
  try{
   const next=lookPreview.session.buy();
   if(next){
    const name=LOOK_NAMES[lookPreview.index];
    resumed=true;adoptLook(next);closeLookPreview(true);feedbackText('已穿上'+name+'。');return;
   }
  }catch{}
  closeLookPreview();feedbackText('这套没能保存，已恢复原来的穿着。');
 };
 lookCancel.onclick=()=>{
  if(!lookPreview||!dialog.open)return;
  closeLookPreview(true);feedback.hidden=true;
 };
 lookButtons.forEach(({choose,save},i)=>{
  choose.onclick=()=>{
   if(!dialog.open||fitting||lookPreview||choose.disabled||doc.hidden)return;
   if(dialog.dataset.preview!=='true'){feedbackText('人物预览暂时不可用，没有更换搭配。');return;}
   try{
    const target=looks.read()?.slots[i];
    if(!target||!availableLook(target))return;
    // Keep the actual outfit and persisted state separate while looking.
    const before=currentLook();
    const valid=()=>dialog.open&&!doc.hidden&&!fitting&&availableLook(target);
    const session=createFittingSession({valid,restore:()=>paintLook(before),showSample:()=>{
     if(paintLook(target))return true;
     paintLook(before);return false;
    },checkout:()=>looks.wear(i,before,availableLook,paintLook,target)});
    if(session.compare(true)){
     lookPreview={session,index:i,button:choose};
     lookTitle.textContent=LOOK_NAMES[i]+' · '+styles[target.style];
     lookPanel.hidden=false;feedback.hidden=true;repaintLook();lookCompare.focus?.();return;
    }
    session.close();
   }catch{}
   feedbackText('这套暂时无法预览，已保留当前搭配。');
  };
  save.onclick=async()=>{
   if(!dialog.open||fitting||lookPreview||save.disabled||doc.hidden)return;
   const look=currentLook(),serial=++photoSerial[i];
   try{
    if(!looks.save(i,look))throw Error('Look not saved');
   }catch{feedbackText('没有存住，原来的搭配还在。');return;}
   refreshLooks();onLookPhotos?.();feedbackText('已存入'+LOOK_NAMES[i]+'。');
   if(dialog.dataset.preview!=='true')return;
   try{
    // Capture takes its own pixels immediately; JPEG encoding may finish
    // after another button was pressed or the user returned to the street.
    const shot=await runtime.captureWardrobePortrait?.({thumbnail:true});
    if(serial!==photoSerial[i]||!photos.save(i,look,shot?.url))return;
    onLookPhotos?.();
    if(dialog.open&&!doc.hidden&&!fitting)refreshLooks();
   }catch{/* Clothes are already saved; a thumbnail is optional. */}
  };
 });
 function commitSingle(legacyKey,value,next){
  if(resumed){
   if(!looks.updateActive(next))throw Error('Existing outfit is unavailable');
  }else storage.setItem(legacyKey,value);
 }
 function wear(id){
  if(lookPreview||!supported||!allSwatches.some(option=>option.id===id)||
     (mallSwatches.some(option=>option.id===id)&&!owned().includes(id)))return false;
  if(!runtime.setUniformColor(id))return false;
  try{commitSingle(key,id,{...currentLook(),color:id});}catch{runtime.setUniformColor(current);return false;}
  current=id;
  for(const button of choices.children)button.setAttribute('aria-pressed',String(button.dataset.uniform===id));
  return true;
 }
 accessoryChoices.addEventListener('click',e=>{
  if(lookPreview)return;
  const button=e.target.closest('button'),id=button?.dataset.accessory;
  if(!supportedIds.includes(id))return;
  const previous=equipped[id],next=!previous;
  if(!runtime.setPlayerAccessory(id,next))return;
  const updated={...preferences,[id]:next};
  try{commitSingle(PLAYER_ACCESSORY_KEY,JSON.stringify(updated),{...currentLook(),accessories:{...equipped,[id]:next}});}catch{
   runtime.setPlayerAccessory(id,previous);feedback.textContent='饰品没能保存，已保留上一状态。';feedback.hidden=false;return;
  }
  preferences=updated;equipped[id]=next;
  button.setAttribute('aria-pressed',String(next));
  feedback.textContent=(next?'已戴上':'已取下')+PLAYER_ACCESSORIES[id];feedback.hidden=false;
 });
 hairChoices.addEventListener('click',e=>{
  if(lookPreview)return;
  const id=e.target.closest('button')?.dataset.hairstyle;
  if(!hasHair||!Object.hasOwn(hairStyles,id)||id===chosenHair||!runtime.setPlayerHair(id))return;
  try{commitSingle(PLAYER_HAIR_KEY,id,{...currentLook(),hair:id});}catch{
   runtime.setPlayerHair(chosenHair);feedback.textContent='发型没存住，已保留上一款。';feedback.hidden=false;return;
  }
  chosenHair=id;
  for(const b of hairChoices.children)b.setAttribute('aria-pressed',String(b.dataset.hairstyle===id));
 });
 cuts.addEventListener('click',e=>{
  if(lookPreview)return;
  const id=e.target.closest('button')?.dataset.outfit;
  if(!supportedCut||!Object.hasOwn(styles,id)||id===style||!runtime.setPlayerOutfit(id))return;
  try{commitSingle(PLAYER_OUTFIT_KEY,id,{...currentLook(),style:id});}catch{runtime.setPlayerOutfit(style);feedback.textContent='这套没能保存，已保留上一套。';feedback.hidden=false;return;}
  style=id;updateStyle();feedback.textContent='当前穿着：'+styles[id];feedback.hidden=false;
 });
 choices.addEventListener('click',e=>{
  if(lookPreview)return;
  const button=e.target.closest('button'),tone=button?.dataset.casualColor;
  if(tone&&style==='casual'&&supportsCasual&&isCasualColor(tone)){
   if(tone===casualCurrent)return;
   if(!runtime.setCasualColor(tone))return;
   try{commitSingle(CASUAL_COLOR_KEY,tone,{...currentLook(),casualColor:tone});}
   catch{runtime.setCasualColor(casualCurrent);feedbackText('便装配色没存住，保留上一款。');return;}
   casualCurrent=tone;options();feedbackText('便装配色：'+CASUAL_COLORS.find(s=>s.id===tone).label);return;
  }
  const chosen=button?.dataset.uniform;if(!chosen||style!=='uniform')return;
  if(wear(chosen))feedbackText('校服配色：'+allSwatches.find(s=>s.id===current).label);
  else{options();feedbackText('这款配色没能保存，已保留上一款。');}
 });
 function repaintFitting(){
  if(!fitting)return;
  const sample=fitting.session.sample();
  compare.textContent=fitting.pin?(sample?'对照没戴时':'重新试戴'):(sample?'对照原来穿着':'再试一次');
  compare.setAttribute('aria-label',compare.textContent);
  purchase.disabled=!sample||!fitting.afford;
  purchase.textContent=fitting.afford?'买下收进衣柜 · '+fitting.good.price+' 枚':'零钱不足 · '+fitting.good.price+' 枚';
 }
 compare.onclick=()=>{
  if(!fitting||!dialog.open)return;
  if(!fitting.session.compare(!fitting.session.sample())){dialog.close();return;}
  repaintFitting();
 };
 purchase.onclick=()=>{
  if(!fitting||!dialog.open||purchase.disabled)return;
  try{
   const receipt=fitting.session.buy();
   if(receipt){fitting.onResult?.(fitting.pin?'胸针已收进衣柜。你可以从这里或换装页戴上。':'已收进衣柜。打开换装，选「校服」后就能使用这款配色。');dialog.close();return;}
   feedback.textContent='没能购买，请确认还在原柜台旁、零钱足够。';
  }catch{feedback.textContent='这笔购买没有存住，未扣零钱。';}
  feedback.hidden=false;
 };
 const canFit=id=>id==='brooch'?runtime.playerBrooch?.()===true:
   supported&&(id===undefined||!!(Object.hasOwn(MALL_GOODS,id)&&MALL_GOODS[id].uniform));
 function fit(id,{valid,buy,afford,onReturn,onResult}){
  const good=Object.hasOwn(MALL_GOODS,id)?MALL_GOODS[id]:null;
  if(!good||!canFit(id)||fitting||dialog.open||doc.hidden||doc.querySelector('dialog[open]')||!valid()||
     runtime.wardrobePreview?.(true)!==true)return false;
  const pin=id==='brooch',original={style,color:current,worn:pin?syncBrooch().worn:false};
  function restore(){
   if(pin)return runtime.setPlayerBrooch?.(original.worn)===true;
   const cloth=runtime.setUniformColor(original.color);
   const cut=!supportedCut||runtime.setPlayerOutfit(original.style);
   return cloth&&cut;
  }
  const session=createFittingSession({valid,restore,showSample:()=>{
   if(pin)return runtime.setPlayerBrooch?.(true)===true;
   if((supportedCut&&!runtime.setPlayerOutfit('uniform'))||!runtime.setUniformColor(id)){restore();return false;}
   return true;
  },checkout:()=>{
   if(!buy())return null;
   restore();return {owned:true};
  }});
  if(!session.compare(true)){session.close();runtime.wardrobePreview(false);return false;}
  fitting={session,good,afford,onReturn,onResult,pin,valid};
  fittingPanel.hidden=false;item.textContent=good.name;
  hint.textContent=pin?'试戴不扣零钱。可对照没戴时的样子，买下也不会自动戴上。':'试穿不扣零钱。可以转身看细节，也可以和刚才的穿着对照。';
  dialog.dataset.fitting=dialog.dataset.preview='true';title.textContent=pin?'饰品试戴':'衣饰试穿';back.textContent='返回柜台';
  if(pin){
   const detail=runtime.wardrobeDetail?.('brooch')===true;
   detailsCam.hidden=!detail;detailsCam.textContent='看全身';detailsCam.setAttribute('aria-pressed',String(detail));
  }
  feedback.hidden=false;feedback.textContent='只在这里预览，不会改掉你原来的搭配。';
  turn.textContent='转身';turn.hidden=false;repaintFitting();dialog.showModal();return true;
 }
 return {
  fit,canFit,
  guardFitting(){if(fitting&&dialog.open&&!fitting.valid()){closeFitting(false);dialog.close();}},
  wear,setBrooch,brooch:syncBrooch,refresh(){syncBrooch();return options();},
  label:()=>style==='casual'?styles.casual+(casualCurrent==='original'?'':'（'+CASUAL_COLORS.find(o=>o.id===casualCurrent)?.label+'）'):supported?allSwatches.find(s=>s.id===current)?.label??'':'',
  open(prepare){
   if(dialog.open||doc.querySelector('dialog[open]'))return false;
   prepare?.();updateStyle();feedback.hidden=true;dialog.showModal();dialog.scrollTop=0;refreshLooks();
   const preview=runtime.wardrobePreview?.(true)===true;
   turn.hidden=!preview;detailsCam.hidden=!preview||typeof runtime.wardrobeDetail!=='function';
   detailsCam.textContent='看细节';detailsCam.setAttribute('aria-pressed','false');
   resetPortrait();portraitPanel.hidden=!preview||typeof runtime.captureWardrobePortrait!=='function';
   if(preview)dialog.dataset.preview="true";return true;
  }
 };
}
