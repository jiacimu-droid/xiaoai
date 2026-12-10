import {hudValue} from './hud-value.mjs';
import {THEATRE_KEY,THEATRE_PHOTO_KEY,THEATRE_POINTS,THEATRE_INVITATION,canInviteTheatre,onTheatrePad,theatreInvitationDecision,theatreMask,theatrePhotoFrame,theatreReceipt,THEATRE_WIND_KEY,readTheatreWind,saveTheatreWind} from './river-theatre.mjs';
import {parsePhoto,photoRecord} from './street-photo.mjs';

export function mountRiverTheatre(doc,{runtime,walk,closeRoutes,pauseOthers,notice,rolePort,storage=localStorage}){
 const make=(parent,id,text)=>{
  const e=doc.createElement('button');e.type='button';e.id=id;e.hidden=true;e.textContent=text;
  doc.querySelector(parent).append(e);return e;
 };
 const route=make('.routeButtons','theatreRoute','河畔纸船剧场'),
  wind=make('.routeButtons','theatreWindRoute','纸船剧场 · 穿风挑战'),
  step=make('.chapterControls','theatreStep','走到暖色踏板'),
  shutter=make('.chapterControls','theatrePhotoCapture','拍下纸船剧场'),
  album=make('#bookStory','theatrePhotoAlbum','看纸船剧场照片'),
  low=make('.chapterControls','theatreSailLow','收低帆'),
  high=make('.chapterControls','theatreSailHigh','升满帆'),
  stop=make('.chapterControls','theatreStop','收起剧场');
 const cue=doc.createElement('output');cue.id='theatreWindCue';cue.hidden=true;
 cue.setAttribute('aria-live','polite');cue.setAttribute('aria-atomic','true');
 Object.assign(cue.style,{fontSize:'12px',lineHeight:'1.3',color:'#fff2d9',background:'#282431ee',
  border:'1px solid #e2bf8170',borderRadius:'10px',padding:'4px 9px',maxWidth:'100%',textAlign:'center',pointerEvents:'none'});
 const row=step.parentElement;row?.parentElement?.insertBefore?.(cue,row);
 function renderCue(){
  const msg=mode==='wind'&&foreground()&&goal?goal:'';
  cue.hidden=!msg;if(cue.textContent!==msg)cue.textContent=msg;
 }
 const paper=doc.createElement('p');
 paper.textContent='河畔小屋：我们一人守住一块踏板，看纸船从两扇拉门后划出来。';
 doc.querySelector('#bookStory').prepend(paper);
 const bestLine=doc.createElement('p');bestLine.id='theatreWindBest';bestLine.hidden=true;
 doc.querySelector('#bookStory').append(bestLine);
 let windBest=null;
 function showBest(s){
  windBest=s;hudValue(bestLine,'hidden',!s);hudValue(bestLine,'textContent',s?'纸船穿风 · 最少错调 '+s.mistakes+' 次。':'');
 }
 try{showBest(readTheatreWind(storage.getItem(THEATRE_WIND_KEY)));}catch{}
 const picture=doc.createElement('figure'),photoImage=doc.createElement('img'),caption=doc.createElement('figcaption');
 picture.hidden=true;picture.id='theatrePhotoFigure';picture.style.margin='8px 0 0';
 photoImage.alt='两扇拉门打开，纸船停在小河另一端的剧场实景';photoImage.style.maxWidth='100%';photoImage.style.display='block';
 caption.textContent='两个人站稳之后，纸船真的从拉门后漂了出来。';
 picture.append(photoImage,caption);doc.querySelector('#bookStory').append(picture);
 album.setAttribute('aria-controls',picture.id);album.setAttribute('aria-expanded','false');
 let saved=false,photo=null,photoUrl=null,photoBusy=false,photoEpoch=0;
 try{saved=theatreReceipt(storage.getItem(THEATRE_KEY));}catch{}
 try{photo=parsePhoto(storage.getItem(THEATRE_PHOTO_KEY));}catch{}
 album.hidden=!photo;
 function hidePicture(){
  picture.hidden=true;album.textContent='看纸船剧场照片';album.setAttribute('aria-expanded','false');
  if(photoUrl){URL.revokeObjectURL(photoUrl);photoUrl=null;photoImage.removeAttribute('src');}
 }
 album.onclick=()=>{
  if(!photo)return;
  if(!picture.hidden){hidePicture();return;}
  try{
   photoUrl=URL.createObjectURL(new Blob([Uint8Array.from(atob(photo.jpeg),byte=>byte.charCodeAt(0))],{type:'image/jpeg'}));
   photoImage.src=photoUrl;picture.hidden=false;album.textContent='收起纸船剧场照片';album.setAttribute('aria-expanded','true');
  }catch{hidePicture();notice('这张照片暂时打不开，原照片没有改动。');}
 };
 doc.querySelector('#book')?.addEventListener?.('close',hidePicture);
 doc.defaultView?.addEventListener('pagehide',hidePicture,{once:true});
 paper.hidden=!saved;
 let focus=false,failed=false,shown=false,frame=null,goal=null,marker=null,invite=null,mode='story';
 const pad=THEATRE_POINTS.companion.id;
 const clearInvite=()=>{
  const old=invite;invite=null;
  if(old?.walking&&runtime.snapshot().companion.target===pad)runtime.command('companion',{type:'halt'});
 };
 const reset=()=>{photoEpoch++;clearInvite();focus=failed=shown=false;runtime.armTheatre(false);cue.hidden=true;};
 function go(role){
  if(!walk(role,THEATRE_POINTS[role].id)){notice('先让一下门口，再走到踏板。');return false;}
  closeRoutes();return true;
 }
 const foreground=()=>focus&&frame?.visible&&frame.chapter===4&&!frame.blocked&&
  !doc.hidden&&!doc.querySelector('dialog[open]')&&!runtime.status().recovering;
 const photoPose=()=>(saved||mode==='wind'&&shown)&&foreground()?theatrePhotoFrame(runtime.snapshot(),runtime.status()):null;
 shutter.onclick=async()=>{
  if(photoBusy||shutter.hidden)return;
  const pose=photoPose(),turn=photoEpoch;
  if(!pose)return;
  photoBusy=true;shutter.disabled=true;shutter.textContent='正在拍摄…';
  try{
   const result=await runtime.takePhoto(pose,{direct:mode==='wind'});
   if(turn!==photoEpoch||!photoPose())return;
   const next=photoRecord(result?.url);
   if(!next)throw Error('No captured theatre image');
   storage.setItem(THEATRE_PHOTO_KEY,JSON.stringify(next));
   hidePicture();photo=next;album.hidden=false;
   notice('纸船剧场的照片已收入纪念册。');
  }catch{
   if(turn===photoEpoch)notice('这张没能存住，纪念册里原有照片没有改动。');
  }finally{
   photoBusy=false;shutter.disabled=false;shutter.textContent='拍下纸船剧场';
   if(frame)refresh({...frame,view:runtime.snapshot(),status:runtime.status()});
  }
 };
 async function askCompanion(view){
  const role=rolePort?.role();
  if(!role){go('companion');return;}
  if(!foreground()||invite||!rolePort.available())return;
  const meters=()=>runtime.routeMeters('companion',pad);
  if(!canInviteTheatre(view,meters())){notice('先等两个人站稳，给青色踏板留一条能走过去的路。');return;}
  const current={role,view,walking:false};invite=current;
  notice('等同伴决定要不要一起放纸船。');
  refresh(frame);
  try{
   const reply=await rolePort.ask(role,view,THEATRE_INVITATION);
   if(invite!==current)return;
   if(!foreground()||!rolePort.available()){clearInvite();return;}
   const outcome=theatreInvitationDecision(current,runtime.snapshot(),rolePort.role(),reply,meters());
   if(outcome!=='accept'){
    clearInvite();
    if(outcome==='declined'){
     notice('同伴这次不想参加。你们可以先去做别的。');
     rolePort.offerVoice?.(role,reply.voiceReceipt);
    }
    else if(outcome==='unknown')notice('没收到同伴明确的选择，这次没有代同伴走过去。');
    else notice('位置或同伴变了，这次邀请没有执行。');
    return;
   }
   if(!runtime.command('companion',{type:'move',node:pad,requireClear:true})){
    clearInvite();notice('同伴愿意一起玩，不过踏板旁暂时走不通。');return;
   }
   current.walking=true;notice('同伴答应了，等两个人站稳再放纸船。');
   rolePort.offerVoice?.(role,reply.voiceReceipt);
  }catch{
   if(invite===current){clearInvite();notice('这次没收到同伴的回复，没有代同伴走过去。');}
  }finally{
   // The HUD sample predates the command. Using it here would mistake
   // a newly assigned destination for a canceled trip and halt it.
   if(frame)refresh({...frame,view:runtime.snapshot(),status:runtime.status()});
  }
 }
 function refresh(f){
  frame=f;hudValue(route,'hidden',hudValue(wind,'hidden',!(f?.chapter===4&&f?.status?.homeReady)));
  hudValue(step,'hidden',hudValue(stop,'hidden',hudValue(shutter,'hidden',hudValue(low,'hidden',hudValue(high,'hidden',true)))));goal=marker=null;
  try{
  if(route.hidden||!f.visible||doc.hidden){if(focus)reset();return;}
  if(!focus)return;
  if(!f.view.player.target&&Math.hypot(f.view.player.x-THEATRE_POINTS.player.x,f.view.player.z-THEATRE_POINTS.player.z)>5){reset();return;}
  if(!f.status.theatre.active&&!failed){reset();return;}
  hudValue(stop,'hidden',false);
  const v=f.view,p=onTheatrePad(v.player,'player'),c=onTheatrePad(v.companion,'companion'),s=f.status.theatre;
  if(invite){
   if(c)invite=null;
   else if(!p||!foreground()||rolePort.role()!==invite.role||invite.walking&&v.companion.target!==pad&&
    !(v.companion.moving&&v.companion.node===pad))clearInvite();
  }
  if(s.complete&&theatreMask(runtime.snapshot())===3&&!failed&&!shown){
   try{
    if(mode==='wind'){
     const best=saveTheatreWind(storage,s,runtime.snapshot());if(!best)return;
     showBest(best);shown=true;
     notice('纸船穿过三段风口。错调 '+s.mistakes+' 次，最好成绩已记入纪念册。');
    }else{
     if(!saved)storage.setItem(THEATRE_KEY,'{"riverTheatre":1}');
     saved=shown=true;hudValue(paper,'hidden',false);
     notice('两扇门打开了，纸船漂到了河的另一边。');
    }
   }catch{
    failed=true;runtime.armTheatre(false);notice('纪念没存住，拉门已经合上，可以再试一次。');
   }
  }
  hudValue(step,'disabled',false);
  if(failed){hudValue(step,'hidden',false);hudValue(step,'textContent','重试纸船剧场');goal='纸船收回原位了。重试时，两人要同时站在踏板上。';}
  else if(!p){
   goal=s.broken?'踏板松开，拉门合上了。站回去，再一起等三秒。':'先到暖色踏板上，然后请同伴去另一块。';
   marker=THEATRE_POINTS.player;hudValue(step,'hidden',false);hudValue(step,'textContent','走到暖色踏板');
   hudValue(step,'disabled',v.player.target===marker.id);
  }else if(!c){
   goal=s.broken?'有一块踏板松开了，拉门已经合上。':'到啦。请同伴站到青色踏板，然后都别走开。';
   marker=THEATRE_POINTS.companion;hudValue(step,'hidden',false);hudValue(step,'textContent','请同伴踏上青色板');
   if(invite)goal=invite.walking?'同伴正走向青色踏板，先站在暖色踏板等一下。':'在等同伴决定要不要加入。';
   hudValue(step,'disabled',!!invite||v.companion.target===marker.id);
  }else if(s.complete){
   goal=mode==='wind'?'穿风完成。纸船停在对岸，趁两人还站稳可以拍下来。':
    '纸船漂到了河的另一边。还站在踏板上时，可以把这一幕拍下来。';
   hudValue(shutter,'hidden',!((saved||mode==='wind'&&shown)&&foreground()&&theatrePhotoFrame(v,f.status)));
   hudValue(shutter,'disabled',photoBusy);
  }
  else if(mode==='wind'&&foreground()){
   hudValue(low,'hidden',hudValue(high,'hidden',false));hudValue(low,'disabled',s.sail==='low');hudValue(high,'disabled',s.sail==='high');
   goal='第 '+(s.leg+1)+' / 3 段 · '+s.cue+(s.warning?'。帆调反了，船在原地等。':'。');
  }
  else goal='两块踏板同时压住了。再等 '+Math.max(1,Math.ceil(3*(1-s.ratio)))+' 秒，别松开。';
  if(shown&&!s.complete&&s.ratio===0)shown=false;
  }finally{renderCue();}
 }
 const start=(kind,choice)=>{
  if(choice.hidden||!frame?.visible||doc.hidden)return;
  pauseOthers();photoEpoch++;clearInvite();focus=true;failed=shown=false;mode=kind;runtime.armTheatre(true,mode);
  if(!onTheatrePad(runtime.snapshot().player,'player'))go('player');else closeRoutes();
 };
 route.onclick=()=>start('story',route);
 wind.onclick=()=>start('wind',wind);
 for(const [b,s] of [[low,'low'],[high,'high']])b.onclick=()=>{
  if(!b.hidden&&!b.disabled&&foreground())runtime.trimTheatre(s);
 };
 step.onclick=()=>{
  if(step.hidden||step.disabled||!focus||doc.hidden)return;
  if(failed){failed=false;runtime.armTheatre(true,mode);}
  const v=runtime.snapshot();
  if(!onTheatrePad(v.player,'player'))go('player');
  else if(!onTheatrePad(v.companion,'companion'))void askCompanion(v);
 };
 stop.onclick=()=>{reset();refresh(frame);};
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)reset();});
 return {refresh,active:()=>focus,done:()=>saved,windDone:()=>!!windBest,goal:()=>goal,marker:()=>marker,pause:reset};
}
