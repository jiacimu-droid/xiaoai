import {REHEARSAL as R,REHEARSAL_KEY,atRehearsal,atRehearsalPartner,inRehearsal,readRehearsal,rehearsalMode,rehearsalTitle,saveRehearsal} from './street-rehearsal.mjs';

export function mountStreetRehearsal(doc,{runtime,walk,notice,pauseOthers,storage=localStorage}){
 if(!runtime.status().rehearsalReady)return null;
 function button(selector,id,title){
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;
  doc.querySelector(selector).append(b);return b;
 }
 const deck='.chapterControls',route=button('.routeButtons','rehearsalRoute','街坊短片 · 老街走位'),
  spot=button(deck,'rehearsalSpot','去 A 机位'),partner=button(deck,'rehearsalPartner','请同伴到场记位'),
  clap=button(deck,'rehearsalClap','打场记板'),stop=button(deck,'rehearsalStop','结束本轮');
 const diary=doc.createElement('p');doc.querySelector('#bookStory').prepend(diary);
 let context=null,mode=null,focus=false,goal=null,marker=null,record=null;
 function read(){try{record=readRehearsal(storage.getItem(REHEARSAL_KEY));}catch{record=null;}}
 function paint(){diary.hidden=!record?.mask;diary.textContent=record?.mask?
  '老街试排 · 上次按「'+rehearsalTitle(record.last)+'」试了 A、B 两个机位。只有走位，没有保存或发送影像。':'';}
 read();paint();
 doc.defaultView.addEventListener('storage',e=>{if(e.storageArea===storage&&e.key===REHEARSAL_KEY){read();paint();}});
 function pause(){focus=false;runtime.stopRehearsal(true);}
 function valid(button){return !button.hidden&&!button.disabled&&!doc.hidden&&context?.visible&&context.chapter===4&&mode&&rehearsalMode(storage)===mode;}
 const go=(role,p)=>{if(!walk(role,p.id)){notice('先让开过道，再去记号的位置。');return false;}return true;};
 route.onclick=()=>{if(valid(route)){pauseOthers();focus=true;go('player',R.left);}};
 spot.onclick=()=>{if(valid(spot)){const s=runtime.status().rehearsal.side;go('player',R[s]);}};
 partner.onclick=()=>{if(valid(partner))go('companion',R.partner);};
 clap.onclick=()=>{if(valid(clap)&&!runtime.beginRehearsal(mode))notice('要等两人都站稳、场记板也加载好，再试。');};
 stop.onclick=()=>{if(valid(stop)){pause();notice('这轮先不排了。已写进纪念册的记录仍保留。');}};
 return {pause,done:()=>!!record?.mask,goal:()=>goal,marker:()=>marker,refresh(f){
  context=f;goal=marker=null;
  const nextMode=f.chapter===4?rehearsalMode(storage):null;
  if(mode&&mode!==nextMode)runtime.stopRehearsal(true);
  mode=nextMode;
  runtime.setRehearsalMode(mode);
  // Keep route visibility stable when the existing activity board is open.
  route.hidden=!mode||!f.visible;
  spot.hidden=partner.hidden=clap.hidden=stop.hidden=true;
  const state=f.status.rehearsal,inside=inRehearsal(f.view.player),near=atRehearsal(f.view,state.side),
   friend=atRehearsalPartner(f.view),right=state.side==='right',run=state.run;
  doc.body.dataset.rehearsal=inside?(right?'B':'A'):'outside';doc.body.dataset.rehearsalSaved=String(record?.mask??0);
  if(!f.visible||f.blocked||!mode||!inside){
   if(run||right)runtime.stopRehearsal(true);
   if(f.visible&&mode&&focus&&f.view.player.target===R.left.id){goal='沿老街走到第一块走位记号。';marker=R.left;}
   return;
  }
  if(!f.status.loaded.includes('center'))return;
  stop.hidden=!run&&!right;
  if(run?.receipt){
   if(right){
    try{
     const saved=saveRehearsal(storage,run.receipt,f.view,runtime.canSaveRehearsal(run.receipt));
     if(saved&&runtime.acceptRehearsal(run.receipt)){record=saved;paint();notice('两个机位都试过了，已记进纪念册。没有拍摄或发布。');}
     else {runtime.stopRehearsal();notice('B 机位没有存住，已经有的记录不变。');}
    }catch{runtime.stopRehearsal();notice('这次没能保存，原来的试排记录不变。');}
   }else if(runtime.acceptRehearsal(run.receipt))notice('A 机位试过了。沿街换到 B，同伴先留在场记位。');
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
   clap.hidden=false;clap.textContent=right?'打板，试 B 机位':'打板，试 A 机位';
   goal='两个人都站稳了，可以打场记板。不录影。';
  }
 }};
}
