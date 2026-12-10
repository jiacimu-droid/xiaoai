import {hudValue} from './hud-value.mjs';
import {eastBenchDestination,eastBenchSlots} from './east-bench.mjs';
import {ORDER_KEY,readCornerOrder,SHOP,shopScope} from './corner-shop.mjs';
import {photoRecord} from './street-photo.mjs';

export const PICNIC_KEY='wander-east-picnic-v1';
const TITLE='第三份野餐 · 给没赶上的朋友';
const modes=Object.freeze({
  street:{name:'留住那条街',caption:'下次还走这条路。过了东口，我们就在红木长椅上等你。',eye:[.42,1.56,-4.04],aim:[.16,.87,.19]},
  close:{name:'留住两个座位',caption:'第三份我们没吃。下回不赶时间，等你来了再拆袋。',eye:[.22,1.30,-3.13],aim:[.02,.89,.0]},
});
const unlocked=storage=>readCornerOrder(storage.getItem(ORDER_KEY))?.letters?.includes('riverside-picnic')===true;
const image=jpeg=>typeof jpeg==='string'?photoRecord('data:image/jpeg;base64,'+jpeg):null;
function parse(raw){
 if(raw===null)return {version:1,stage:'open'};
 if(typeof raw!=='string'||raw.length>300260)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1)return null;
  if(v.stage==='open')return {version:1,stage:'open'};
  const photo=image(v.photo?.jpeg);
  if((v.stage==='shot'||v.stage==='returned')&&Object.hasOwn(modes,v.mode)&&photo)
   return {version:1,stage:v.stage,mode:v.mode,photo};
 }catch{}
 return null;
}

function frameForSlots(positions,view,status,mode){
 const seat=status?.teaSeat;
 if(!Object.hasOwn(modes,mode)||!positions||!status?.ready||status.recovering||!status.eastBenchOK||
    seat?.site!=='eastBench'||seat.kind!=='seated'||seat.fold!==1)return null;
 for(const role of ['player','companion']){
  const p=view?.[role],q=positions[role].spot;
  if(!p||p.moving||p.target!==null||![p.x,p.y,p.z].every(Number.isFinite)||
     Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.045)return null;
 }
 const p=view.player,c=view.companion,mid=[(p.x+c.x)/2,p.y,(p.z+c.z)/2],composition=modes[mode];
 const at=o=>({x:mid[0]+o[0],y:mid[1]+o[1],z:mid[2]+o[2]});
 return {eye:at(composition.eye),aim:at(composition.aim),seatSite:'eastBench',picnic:mode};
}
export const picnicFrame=(layout,view,status,mode)=>frameForSlots(eastBenchSlots(layout),view,status,mode);
export const readPicnic=storage=>parse(storage.getItem(PICNIC_KEY));
export function advancePicnic({storage,action,layout,view,status,photo,mode,active}){
 if(active!==true||!unlocked(storage))return null;
 const row=readPicnic(storage);
 if(!row)return null;
 let next;
 if(action==='capture'&&row.stage!=='returned'&&picnicFrame(layout,view,status,mode)){
  const pic=photo?.version===1?image(photo?.jpeg):null;
  if(!pic)return null;
  next={...row,stage:'shot',mode,photo:pic};
 }else if(action==='return'&&row.stage==='shot'&&view&&status?.cornerShopReady&&!status.recovering&&
          status.loaded?.some(id=>id==='new_street_surface'||id==='new_street_facades')&&shopScope(view).till){
  next={...row,stage:'returned'};
 }else return null;
 storage.setItem(PICNIC_KEY,JSON.stringify(next));return next;
}

export function mountEastPicnic(doc,{layout,runtime,walk,notice,storage,role}){
 const slots=eastBenchSlots(layout);
 if(!slots||!runtime.status().cornerShopReady)return null;
 const button=(parent,id,text)=>{
  const b=doc.createElement('button');Object.assign(b,{type:'button',id,textContent:text,hidden:true});parent.append(b);return b;
 };
 const controls=doc.querySelector('.chapterControls'),journal=doc.querySelector('#bookStory');
 const note=doc.createElement('section'),h=doc.createElement('h3'),caption=doc.createElement('p'),preview=doc.createElement('img');
 note.id='eastPicnicMemo';note.tabIndex=-1;h.textContent=TITLE;note.hidden=true;
 preview.alt='在东口红木长椅实拍的两人合影';preview.hidden=true;
 Object.assign(preview.style,{width:'100%',maxWidth:'320px',borderRadius:'8px',display:'block'});
 note.append(h,caption,preview);journal.append(note);
 const route=button(note,'eastPicnicRoute','去东口红木长椅'),send=button(controls,'eastPicnicReturn','把野餐照片留在柜台');
 const shots=Object.entries(modes).map(([id,m])=>[id,button(controls,'eastPicnic'+id,m.name)]);
 let row=null,available=false,source=null,url=null,frame=null,busy=false,generation=0;
 const canAct=()=>frame?.chapter===4&&frame.visible&&!doc.hidden&&!doc.querySelector('dialog[open]');
 function refreshSave(){
  try{row=readPicnic(storage);available=unlocked(storage);}catch{row=null;available=false;}
  note.hidden=!available||!row;route.hidden=note.hidden||row.stage==='returned';
  route.textContent=row?.stage==='shot'?'回暖灯便利店送照片':'去东口红木长椅';
  caption.textContent=row?.stage==='returned'?'照片和便签留在柜台，下回那位客人来取。'+modes[row.mode].caption:
   row?.stage==='shot'?modes[row.mode].caption+' 把照片送回暖灯便利店，店员会替你留给客人。':
   '客人回了信：第三份饭团给没赶上的朋友留着。到东口和同伴坐一会儿，留张照片，下次约那位朋友来。';
  if(source!==row?.photo?.jpeg){if(url)URL.revokeObjectURL(url);source=row?.photo?.jpeg;url=null;
   if(source){
    const s=atob(source);
    url=URL.createObjectURL(new Blob([Uint8Array.from(s,c=>c.charCodeAt(0))],{type:'image/jpeg'}));preview.src=url;
   }else preview.removeAttribute('src');
  }
  preview.hidden=!url;preview.style.display=url?'block':'none';
 }
 refreshSave();
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea===storage&&[PICNIC_KEY,ORDER_KEY,null].includes(e.key)){generation++;refreshSave();}
 });
 doc.defaultView.addEventListener('pagehide',()=>{generation++;if(url)URL.revokeObjectURL(url);},{once:true});
 function activity(){
  const status=runtime.status();
  if(!status.ready||status.recovering||!status.cornerShopReady)return null;
  try{
   if(!unlocked(storage))return null;
   const current=readPicnic(storage);
   if(!current)return null;
   return {stage:current.stage,node:current.stage==='shot'?SHOP.points.till.id:current.stage==='open'?eastBenchDestination.id:null};
  }catch{return null;}
 }
 function goStage(expected,openJournal){
  const current=activity();
  if(!current||current.stage!==expected||doc.hidden)return false;
  refreshSave();
  if(current.stage==='returned'){
   if(typeof openJournal!=='function')return false;
   openJournal();
   note.focus({preventScroll:true});note.scrollIntoView({block:'nearest'});
   return true;
  }
  const book=doc.querySelector('#book');
  if(book.open)book.close();
  if(walk(current.node))return true;
  notice('这会儿走不过去，照片和进度仍然保留。');
  return false;
 }
 route.onclick=()=>{if(!note.hidden&&!route.hidden&&row)goStage(row.stage);};
 send.onclick=()=>{
  if(send.hidden||!canAct())return;
  try{
   if(advancePicnic({storage,action:'return',view:runtime.snapshot(),status:runtime.status(),active:true})){
    refreshSave();notice('照片和便签留在柜台了。下回那位客人来，小店会替你留着。');
   }
  }catch{notice('没能存住，照片还在你的纪念册。');}
 };
 const pose=id=>canAct()?frameForSlots(slots,runtime.snapshot(),runtime.status(),id):null;
 for(const [id,b] of shots)b.onclick=async()=>{
  const requested=pose(id);
  if(b.hidden||busy||!requested)return;
  busy=true;
  const revision=generation,person=role();
  const valid=()=>generation===revision&&role()===person&&!!pose(id);
  try{
   const shot=await runtime.takePhoto(requested,{direct:true,retryAllowed:valid});
   if(!shot||!valid())return;
   if(advancePicnic({storage,action:'capture',view:runtime.snapshot(),status:runtime.status(),layout,mode:id,photo:photoRecord(shot.url),active:true})){
    refreshSave();notice('拍好了。可以换个构图重拍，也可以把这张带回便利店。');
   }
  }catch{notice('没能存照片，之前拍的还在。');}
  finally{busy=false;}
 };
 let hadLetter=false;
 return {activity,goStage,refresh(f,hasLetter){
  if(hadLetter!==hasLetter){hadLetter=hasLetter;generation++;refreshSave();}
  frame=f;
  const open=available&&!!row&&row.stage!=='returned'&&canAct();
  for(const [id,b] of shots){
   const show=open&&!!frameForSlots(slots,f.view,f.status,id);
   if(b.hidden===show)hudValue(b,'hidden',!show);
   if(b.disabled!==busy)hudValue(b,'disabled',busy);
  }
  hudValue(send,'hidden',!(open&&row?.stage==='shot'&&f.status.cornerShopReady&&shopScope(f.view).till));
 }};
}
