import {REHEARSAL as R,REHEARSAL_KEY,DEBRIEF_KEY,atRehearsal,atRehearsalPartner,inRehearsal,readRehearsal,rehearsalMode,rehearsalTitle,saveRehearsal,rehearsalDebrief} from './street-rehearsal.mjs';

export function mountStreetRehearsal(doc,{runtime,walk,notice,dismissNotice=()=>{},pauseOthers,storage=localStorage}){
 if(!runtime.status().rehearsalReady)return null;
 function button(selector,id,title){
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;
  doc.querySelector(selector).append(b);return b;
 }
 const deck='.chapterControls',route=button('.routeButtons','rehearsalRoute','街坊短片 · 老街走位'),
  spot=button(deck,'rehearsalSpot','去 A 机位'),partner=button(deck,'rehearsalPartner','请同伴到场记位'),
  look=button(deck,'rehearsalPreview','看 A 机位'),clap=button(deck,'rehearsalClap','打场记板'),stop=button(deck,'rehearsalStop','结束本轮'),
  back=button(deck,'rehearsalDebriefRoute','回老街找小花');
 const diary=doc.createElement('p');doc.querySelector('#bookStory').prepend(diary);
 let ownNotice='';
 function announce(words){ownNotice=words;notice(words);}
 function uncover(){if(ownNotice)dismissNotice(ownNotice);ownNotice='';}
 let context=null,mode=null,focus=false,goal=null,marker=null,record=null,reported=null;
 function read(){try{record=readRehearsal(storage.getItem(REHEARSAL_KEY));}catch{record=null;}}
 function paint(){diary.hidden=!record?.mask;diary.textContent=record?.mask?
  '老街试排 · 上次按「'+rehearsalTitle(record.last)+'」试了 A、B 两个机位。只有走位，没有保存或发送影像。':'';}
 function readReport(){try{reported=storage.getItem(DEBRIEF_KEY);}catch{reported=null;}}
 read();paint();readReport();
 doc.addEventListener('wander-rehearsal-debrief',readReport);
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea!==storage)return;
  if(e.key===REHEARSAL_KEY){read();paint();}
  if(e.key===DEBRIEF_KEY)readReport();
 });
 function pause(){focus=false;runtime.stopRehearsal(true);}
 function valid(button){return !button.hidden&&!button.disabled&&!doc.hidden&&context?.visible&&context.chapter===4&&mode&&rehearsalMode(storage)===mode;}
 const go=(role,p)=>{if(!walk(role,p.id)){notice('先让开过道，再去记号的位置。');return false;}return true;};
 function start(){
  if(!valid(route)||context.blocked||doc.querySelector('dialog[open]')||
     !runtime.status().ready||runtime.status().recovering)return false;
  pauseOthers();focus=go('player',R.left);
  if(focus)announce('先到老街 A 机位。只试走位，不录影。');
  return focus;
 }
 route.onclick=start;
 spot.onclick=()=>{if(valid(spot)){const s=runtime.status().rehearsal.side;go('player',R[s]);}};
 partner.onclick=()=>{if(valid(partner))go('companion',R.partner);};
 look.onclick=()=>{
  if(!valid(look)||context.blocked||doc.querySelector('dialog[open]'))return;
  const {preview}=runtime.status().rehearsal;
  if(runtime.previewRehearsal(mode,!preview)){
   if(!preview)uncover();
   look.textContent=preview?'看 '+(runtime.status().rehearsal.side==='right'?'B':'A')+' 机位':'回到跟随镜头';
  }
 };
 clap.onclick=()=>{
  if(!valid(clap)||context.blocked||doc.querySelector('dialog[open]'))return;
  if(runtime.beginRehearsal(mode))uncover();
  else notice('要等两人都站稳、场记板也加载好，再试。');
 };
 back.onclick=()=>{
  if(!valid(back))return;
  const pending=rehearsalDebrief(storage);
  if(!pending||pending.reported)return;
  const story=doc.getElementById('nightMapRoute');
  if(!story||story.hidden)return;
  pause();story.click();
 };
 stop.onclick=()=>{if(valid(stop)){pause();notice('这轮先不排了。已写进纪念册的记录仍保留。');}};
 return {start,pause,done:()=>!!record?.mask,goal:()=>goal,marker:()=>marker,refresh(f){
  context=f;goal=marker=null;
  const nextMode=f.chapter===4?rehearsalMode(storage):null;
  if(mode&&mode!==nextMode)runtime.stopRehearsal(true);
  mode=nextMode;
  runtime.setRehearsalMode(mode);
  // Keep route visibility stable when the existing activity board is open.
  route.hidden=!mode||!f.visible;
  spot.hidden=partner.hidden=look.hidden=clap.hidden=stop.hidden=back.hidden=true;
  const state=f.status.rehearsal,inside=inRehearsal(f.view.player),near=atRehearsal(f.view,state.side),
   friend=atRehearsalPartner(f.view),right=state.side==='right',run=state.run;
  doc.body.dataset.rehearsal=inside?(right?'B':'A'):'outside';doc.body.dataset.rehearsalSaved=String(record?.mask??0);
  if(!f.visible||f.blocked||!mode||!inside){
   if(run||right)runtime.stopRehearsal(true);
   else if(state.preview)runtime.previewRehearsal(mode,false);
   if(f.visible&&mode&&focus&&f.view.player.target===R.left.id){goal='沿老街走到第一块走位记号。';marker=R.left;}
   return;
  }
  if(!f.status.loaded.includes('center'))return;
  const modeSaved=(record?.mask??0)&(mode==='lit'?1:2);
  back.hidden=!modeSaved||!!run||right||reported===mode;
  back.disabled=f.view.player.moving||!!f.view.player.target;
  stop.hidden=!run&&!right;
  if(run?.receipt){
   if(right){
    try{
     const saved=saveRehearsal(storage,run.receipt,f.view,runtime.canSaveRehearsal(run.receipt));
     if(saved&&runtime.acceptRehearsal(run.receipt)){record=saved;paint();notice('A、B 走位都记下了。到老街找小花，可以当面把结果告诉她。没有录影。');}
     else {runtime.stopRehearsal();notice('B 机位没有存住，已经有的记录不变。');}
    }catch{runtime.stopRehearsal();notice('这次没能保存，原来的试排记录不变。');}
   }else if(runtime.acceptRehearsal(run.receipt))announce('A 机位试过了。沿街换到 B，同伴先留在场记位。');
   return;
  }
  if(run){goal=(right?'B':'A')+' 机位正在走位试排。站稳，等场记板落下。';return;}
  if(!near){
   spot.hidden=false;spot.disabled=f.view.player.moving||!!f.view.player.target;
   spot.textContent=right?'换到 B 机位':'走到 A 机位';
   marker=R[state.side];goal=right?'同伴留在场记位，你沿街换到 B 机位。':'仅试走位，不录影。先走到 A 机位。';
  }else if(!friend){
   partner.hidden=false;partner.disabled=f.view.companion.moving||!!f.view.companion.target;
   marker=R.partner;goal='让同伴去白色场记位，和你留出一段距离。';
  }else{
   look.hidden=clap.hidden=false;
   const label=state.preview?'回到跟随镜头':'看 '+(right?'B':'A')+' 机位';
   if(look.textContent!==label)look.textContent=label;
   clap.textContent=right?'打板，试 B 机位':'打板，试 A 机位';
   goal=state.preview?'仅预览构图，不保存影像，也不算完成。':'两个人都站稳了，可以看取景或打场记板。';
  }
 }};
}
