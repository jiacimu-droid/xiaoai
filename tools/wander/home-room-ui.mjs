import {HOME,HOME_KEY,inHome,homeAction,readHome,homeStationTicket,placeHomeTicket} from './home-room.mjs';
import {HOME_WALL_PHOTO,atWallPhoto,readWallPhoto,wallPhotoRecord,wallPhotoTitle} from './home-wall-photo.mjs';

export function mountHomeRoom(doc,{runtime,walk,pause,notice,photos=()=>null,storage=localStorage}){
 const make=(id,text,where)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=text;b.hidden=true;where.append(b);return b;
 };
 const routes=doc.querySelector('.routeButtons'),actions=doc.querySelector('.chapterControls');
 const route=make('homeRoute','河畔小屋',routes),lamp=make('homeLamp','给小屋开灯',actions),
  invite=make('homeInvite','请同伴进小屋',actions),leave=make('homeLeave','走回步道',actions),
  ticketButton=make('homeStationTicket','把车票放上书桌',actions),ticketView=make('homeStationTicketView','近看双人车票',actions),photoButton=make('homeWallPhoto','把合影放进相框',actions),photoView=make('homeWallPhotoView','近看合影',actions);
 let homePhoto=null,photoBusy=false,photoDrawn=false,photoEpoch=0;
 try{homePhoto=readWallPhoto(storage.getItem(HOME_WALL_PHOTO));}catch{}
 if(homePhoto){
  const saved=homePhoto;
  runtime.prepareWallPhoto?.(saved).then(prepared=>{
   if(homePhoto===saved&&photoEpoch===0){photoDrawn=prepared?.apply()===true;show();}
   else prepared?.discard();
  });
 }
 let record=readHome(null),ticket={earned:false,displayed:false},frame=null,active=false,aim=null,hint=null;
 function syncTicket(){
  try{ticket=homeStationTicket(storage,record);}catch{ticket={earned:false,displayed:false};}
  runtime.setHomeTicket(ticket.displayed);
 }
 try{record=readHome(storage.getItem(HOME_KEY));}catch{}
 runtime.setHomeLamp(record.lit);syncTicket();
 const p=HOME.points;
 const at=(person,point)=>person?.target===null&&!person.moving&&Math.hypot(person.x-point.x,person.z-point.z)<.55;
 function show(){
  const ready=frame?.status?.homeReady===true,can=ready&&frame.visible&&!doc.hidden&&!frame.status.deskFocus;
  const person=frame?.view?.player,other=frame?.view?.companion;
  const inside=inHome(person),otherIn=inHome(other),switchHere=inside&&at(person,p.lamp);
  const porch=!!person&&Math.hypot(person.x-p.branch.x,person.z-p.branch.z)<2.6;
  route.hidden=!ready;lamp.hidden=!can||!inside;
  lamp.disabled=!!(person?.moving||person?.target);lamp.textContent=!switchHere?'去台灯边':record.lit?'关掉台灯':'点亮台灯';
  ticketButton.hidden=!can||!inside||frame.chapter!==4||!ticket.earned;
  ticketButton.disabled=lamp.disabled;
  ticketView.hidden=!can||!switchHere||frame.chapter!==4||!ticket.displayed||!!doc.querySelector('dialog[open]');
  ticketButton.textContent=!switchHere?'到书桌旁看车票':ticket.displayed?'把车票收回纪念册':'把车票放上书桌';
  const photo=homePhoto??photos();
  photoButton.hidden=!can||!atWallPhoto(frame?.view)||!photo||!!doc.querySelector('dialog[open]');
  if(photoBusy&&photoButton.hidden)photoEpoch++;
  photoButton.disabled=photoBusy;
  photoView.hidden=photoButton.hidden||!photoDrawn;
  const focused=frame?.status?.wallPhotoFocus===true;
  if(focused&&photoView.hidden)runtime.showWallPhoto(false);
  photoView.textContent=focused?'回到原视角':'近看合影';
  photoButton.textContent=photoBusy?'正在放进相框…':homePhoto?'收起墙上的合影':'挂上'+wallPhotoTitle(photo?.kind);
  doc.body.dataset.homeWallPhoto=photoDrawn?homePhoto.kind:'none';
  invite.hidden=!can||!inside||otherIn;
  invite.disabled=!!(other?.moving||other?.target);
  leave.hidden=!can||!(inside||porch&&otherIn);
  leave.disabled=!!(inside&&!otherIn&&other?.target===p.companion.id);
  leave.textContent=leave.disabled?'等同伴进门':inside?'走回步道':'请同伴出来';
  if(!can){hint=null;aim=null;}
  else{
   if(inside||inside===false&&at(person,p.branch))active=false;
   aim=inside?!switchHere?p.lamp:null:active?p.threshold:null;
   hint=inside?(ticket.displayed?'西口见的双人车票留在书桌上。':record.shared?'这间小屋留着你们一起亮过的灯。':
       otherIn?'两个人都到了。台灯在书桌旁。':'可以在这里歇歇，也可以请同伴进小屋。'):
       active?'沿步道走过门廊，进亮木门的小屋。':porch?'木门后是河畔小屋。书桌旁有一盏台灯。':null;
  }
  doc.body.dataset.homeInside=String(!!(ready&&inside));
  doc.body.dataset.homeShared=String(record.shared);
  doc.body.dataset.homeLamp=record.lit?'on':'off';
 }
 function go(role,node){
  if(!walk(role,node.id)){notice('这里暂时走不过去，先挪到空处。');return false;}
  return true;
 }
 route.onclick=()=>{
  if(!frame?.visible||route.hidden)return;
  pause();active=go('player',p.player);show();
 };
 lamp.onclick=()=>{
  if(lamp.hidden||lamp.disabled||!frame?.visible||doc.hidden)return;
  if(!at(frame.view.player,p.lamp)){go('player',p.lamp);return;}
  // Recheck world state at commit time, not the last drawings on screen.
  try{
   const result=homeAction({storage,view:runtime.snapshot(),ready:runtime.status().homeReady});
   if(!result)return;
   record=result.record;runtime.setHomeLamp(record.lit);
   notice(result.firstShared?(record.lit?'你们一起点亮了小屋的灯。':'你们离开前，替小屋关好了灯。'):
     record.lit?'台灯亮了，下次回来也还记得。':'台灯关了。下次回来还是这样。');
  }catch{notice('这次没存住，灯没有改变。');}
  show();
 };
 ticketView.onclick=()=>{
  if(ticketView.hidden||!frame?.visible||doc.hidden||doc.querySelector('dialog[open]'))return;
  const status=runtime.status(),view=runtime.snapshot();
  if(!status.homeReady||status.deskFocus||!inHome(view.player)||!at(view.player,p.lamp))return;
  try{
   if(!homeStationTicket(storage,readHome(storage.getItem(HOME_KEY))).displayed)return;
  }catch{return;}
  if(!runtime.inspectDesk('ticket','station-ticket'))notice('先给书桌前让一点位置，再近看车票。');
 };
 ticketButton.onclick=()=>{
  if(ticketButton.hidden||ticketButton.disabled||!frame?.visible||doc.hidden)return;
  if(!at(frame.view.player,p.lamp)){go('player',p.lamp);return;}
  try{
   const next=placeHomeTicket({storage,view:runtime.snapshot(),chapter:frame.chapter,
    ready:runtime.status().homeReady,displayed:!ticket.displayed});
   if(next){record=next;syncTicket();runtime.showHomeTicket(ticket.displayed);notice(ticket.displayed?'西口见的双人车票摆在书桌上了。':'车票收回纪念册了，随时可以再带回来。');}
  }catch{notice('这次没存住，车票留在原处。');}
  show();
 };
 const mayHang=()=>frame?.visible&&!doc.hidden&&!doc.querySelector('dialog[open]')&&
  runtime.status().homeReady&&atWallPhoto(runtime.snapshot());
 photoView.onclick=()=>{
  if(!photoView.hidden&&photoDrawn&&mayHang())runtime.showWallPhoto(!runtime.status().wallPhotoFocus);
 };
 photoButton.onclick=async()=>{
  if(photoButton.hidden||photoBusy||!mayHang())return;
  const turn=++photoEpoch;
  if(homePhoto){
   try{
    storage.removeItem(HOME_WALL_PHOTO);homePhoto=null;photoDrawn=false;
    runtime.clearWallPhoto();notice('墙上的照片收起来了，纪念册里的原照还在。');
   }catch{notice('没能收起，照片仍留在墙上。');}
   show();return;
  }
  const choice=photos(),record=wallPhotoRecord(choice?.kind,choice?.record);
  if(!record)return;
  photoBusy=true;show();
  let prepared=null;
  try{
   prepared=await runtime.prepareWallPhoto(record);
   if(turn!==photoEpoch||!mayHang())return;
   if(!prepared){notice('没能读出这张合影，原来的画没动。');return;}
   storage.setItem(HOME_WALL_PHOTO,JSON.stringify(record));
   photoDrawn=prepared.apply();
   if(!photoDrawn){storage.removeItem(HOME_WALL_PHOTO);return;}
   homePhoto=record;runtime.showWallPhoto(true);
   notice('合影挂好了，下次回家还能看见。');
  }catch{notice('这次没存住，墙上的画没动。');}
  finally{prepared?.discard();photoBusy=false;show();}
 };
 invite.onclick=()=>{if(!invite.hidden&&!invite.disabled&&!doc.hidden)go('companion',p.companion);};
 leave.onclick=()=>{
  if(leave.hidden||leave.disabled||doc.hidden)return;
  active=false;
  if(inHome(runtime.snapshot().player))go('player',p.branch);
  else go('companion',p.side);
 };
 return {refresh(next){
  frame=next;
  if(active&&next.view?.player?.target!==p.player.id&&!inHome(next.view?.player))active=false;
  show();
 },shared:()=>record.shared,ticketOnDesk:()=>ticket.displayed,stationCompleted(){syncTicket();show();},
  pause(){active=false;runtime.showWallPhoto(false);if(photoBusy)photoEpoch++;show();},marker:()=>aim,goal:()=>hint};
}
