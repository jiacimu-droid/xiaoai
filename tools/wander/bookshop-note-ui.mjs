import {hudValue} from './hud-value.mjs';
import {ORDER_KEY,shopScope} from './corner-shop.mjs';
import {BOOKSHOP_NOTE_KEY,BOOKSHOP_TITLE,bookshopChoices,bookshopEligible,bookshopDestination,readBookshopNote,changeBookshopNote} from './bookshop-note.mjs';

export function mountBookshopNote(doc,{runtime,storage,walk,notice}){
 const base=runtime.status();
 if(!base.bedroomReady||!base.cornerShopReady)return null;
 const make=(parent,tag,id,text)=>{
  const b=doc.createElement(tag);if(id)b.id=id;if(text)b.textContent=text;
  if(tag==='button')b.type='button';
  parent.append(b);return b;
 };
 const journal=make(doc.querySelector('#bookStory'),'section','bookshopReplyJournal');
 journal.hidden=true;journal.tabIndex=-1;
 make(journal,'h3',null,BOOKSHOP_TITLE);
 const story=make(journal,'p','bookshopReplyText');
 const submit=make(doc.querySelector('.chapterControls'),'button','bookshopReplySend','把荐书卡留在柜台');
 submit.hidden=true;
 let row=null,frame=null,hadLetter=false;
 const context=()=>({view:runtime.snapshot(),status:runtime.status(),chapter:frame?.chapter,
  foreground:!!frame?.visible&&!doc.hidden&&!doc.querySelector('dialog[open]')});
 function sync(){
  try{row=bookshopEligible(storage)?readBookshopNote(storage.getItem(BOOKSHOP_NOTE_KEY)):null;}catch{row=null;}
  journal.hidden=!row;
  const choice=bookshopChoices[row?.choice];
  story.textContent=row?.stage==='sent'&&choice?'你留下的荐书卡：「'+choice.note+'」 店员回条：「'+choice.reply+'」':
   row?.stage==='draft'&&choice?'荐书卡还在你手上：「'+choice.note+'」 回暖灯便利店柜台，请店员捎给小书店。':
   '小书店想给下一位读者放张荐书卡。回河畔小屋，翻完茶几上的《等灯的人》，选一句你愿意留给陌生读者的话。';
 }
 sync();
 doc.defaultView.addEventListener('wander-bookshop-note',sync);
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea===storage&&[null,ORDER_KEY,BOOKSHOP_NOTE_KEY].includes(e.key))sync();
 });
 function activity(){
  const status=runtime.status();
  if(!status.ready||status.recovering||!status.bedroomReady||!status.cornerShopReady||!row)return null;
  return {stage:row.stage,node:bookshopDestination(row.stage)};
 }
 function goStage(stage,open){
  sync();const target=activity();
  if(doc.hidden||!target||target.stage!==stage)return false;
  if(stage==='sent'){
   if(typeof open!=='function')return false;
   open();journal.focus({preventScroll:true});journal.scrollIntoView({block:'nearest'});return true;
  }
  if(walk(target.node))return true;
  notice('这会儿走不过去，荐书卡和书签仍然保留。');return false;
 }
 submit.onclick=()=>{
  if(submit.hidden)return;
  try{
   if(changeBookshopNote(storage,{action:'send',...context()})){
    sync();notice('荐书卡交到了暖灯便利店，店员的回条已记进纪念册。');
   }else sync();
  }catch{notice('没能保存，荐书卡还在。');}
 };
 return {activity,goStage,refresh(next,unlocked){
  frame=next;
  if(unlocked!==hadLetter){hadLetter=unlocked;sync();}
  hudValue(submit,'hidden',!(row?.stage==='draft'&&next.chapter===4&&next.visible&&!doc.hidden&&
   next.status.ready&&next.status.cornerShopReady&&!next.status.recovering&&shopScope(next.view).till));
 }};
}
