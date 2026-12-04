import {THEATRE_KEY,THEATRE_POINTS,onTheatrePad,theatreMask,theatreReceipt} from './river-theatre.mjs';

export function mountRiverTheatre(doc,{runtime,walk,closeRoutes,pauseOthers,notice,storage=localStorage}){
 const make=(parent,id,text)=>{
  const e=doc.createElement('button');e.type='button';e.id=id;e.hidden=true;e.textContent=text;
  doc.querySelector(parent).append(e);return e;
 };
 const route=make('.routeButtons','theatreRoute','河畔纸船剧场'),
  step=make('.chapterControls','theatreStep','走到暖色踏板'),
  stop=make('.chapterControls','theatreStop','收起剧场');
 const paper=doc.createElement('p');
 paper.textContent='河畔小屋：我们一人守住一块踏板，看纸船从两扇拉门后划出来。';
 doc.querySelector('#bookStory').prepend(paper);
 let saved=false;
 try{saved=theatreReceipt(storage.getItem(THEATRE_KEY));}catch{}
 paper.hidden=!saved;
 let focus=false,failed=false,shown=false,frame=null,goal=null,marker=null;
 const reset=()=>{focus=failed=shown=false;runtime.armTheatre(false);};
 function go(role){
  if(!walk(role,THEATRE_POINTS[role].id)){notice('先让一下门口，再走到踏板。');return false;}
  closeRoutes();return true;
 }
 function refresh(f){
  frame=f;route.hidden=!(f?.chapter===4&&f?.status?.homeReady);
  step.hidden=true;stop.hidden=true;goal=marker=null;
  if(route.hidden||!f.visible||doc.hidden){if(focus)reset();return;}
  if(!focus)return;
  if(!f.view.player.target&&Math.hypot(f.view.player.x-THEATRE_POINTS.player.x,f.view.player.z-THEATRE_POINTS.player.z)>5){reset();return;}
  if(!f.status.theatre.active&&!failed){reset();return;}
  stop.hidden=false;
  const v=f.view,p=onTheatrePad(v.player,'player'),c=onTheatrePad(v.companion,'companion'),s=f.status.theatre;
  if(s.complete&&theatreMask(runtime.snapshot())===3&&!failed&&!shown){
   try{
    if(!saved)storage.setItem(THEATRE_KEY,'{"riverTheatre":1}');
    saved=shown=true;paper.hidden=false;
    notice('两扇门打开了，纸船漂到了河的另一边。');
   }catch{
    failed=true;runtime.armTheatre(false);notice('纪念没存住，拉门已经合上，可以再试一次。');
   }
  }
  step.disabled=false;
  if(failed){step.hidden=false;step.textContent='重试纸船剧场';goal='纸船收回原位了。重试时，两人要同时站在踏板上。';}
  else if(!p){
   goal=s.broken?'踏板松开，拉门合上了。站回去，再一起等三秒。':'先到暖色踏板上，然后请同伴去另一块。';
   marker=THEATRE_POINTS.player;step.hidden=false;step.textContent='走到暖色踏板';
   step.disabled=v.player.target===marker.id;
  }else if(!c){
   goal=s.broken?'有一块踏板松开了，拉门已经合上。':'到啦。请同伴站到青色踏板，然后都别走开。';
   marker=THEATRE_POINTS.companion;step.hidden=false;step.textContent='请同伴踏上青色板';
   step.disabled=v.companion.target===marker.id;
  }else if(s.complete)goal='你们站在两块踏板上，纸船已经穿过小河。抬脚就会收回。';
  else goal='两块踏板同时压住了。再等 '+Math.max(1,Math.ceil(3*(1-s.ratio)))+' 秒，别松开。';
  if(shown&&!s.complete&&s.ratio===0)shown=false;
 }
 route.onclick=()=>{
  if(route.hidden||!frame?.visible||doc.hidden)return;
  pauseOthers();focus=true;failed=shown=false;runtime.armTheatre(true);
  if(!onTheatrePad(runtime.snapshot().player,'player'))go('player');else closeRoutes();
 };
 step.onclick=()=>{
  if(step.hidden||step.disabled||!focus||doc.hidden)return;
  if(failed){failed=false;runtime.armTheatre(true);}
  const v=runtime.snapshot();
  if(!onTheatrePad(v.player,'player'))go('player');
  else if(!onTheatrePad(v.companion,'companion'))go('companion');
 };
 stop.onclick=()=>{reset();refresh(frame);};
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)reset();});
 return {refresh,active:()=>focus,done:()=>saved,goal:()=>goal,marker:()=>marker,pause:reset};
}
