import {hudValue} from './hud-value.mjs';
import {HOME_LOUNGE,inHomeLounge} from './home-bedroom.mjs';
import {atShelfTicket} from './shelf-ticket.mjs';
import {mountHomeVinyl} from './home-vinyl-ui.mjs';
import {mountLoungeLight} from './lounge-light-ui.mjs';
import {mountLoungeBook} from './lounge-book-ui.mjs';
import {HOME,HOME_KEY,inHome,homeAction,readHome,homeStationTicket,placeHomeTicket} from './home-room.mjs';
import {PHOTO_DISPLAY,atPhotoDisplay,readWallPhoto,wallPhotoObjectURL,wallPhotoRecord,wallPhotoTitle} from './home-wall-photo.mjs';

export function mountHomeRoom(doc,{runtime,walk,pause,notice,photos=()=>[],storage=localStorage,rolePort=null}){
 const make=(id,text,where)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=text;b.hidden=true;where.append(b);return b;
 };
 const routes=doc.querySelector('.routeButtons'),actions=doc.querySelector('.chapterControls');
 const vinyl=mountHomeVinyl(doc,{runtime,storage,notice,rolePort,walk});
 const loungeLight=mountLoungeLight(doc,{runtime,storage,notice,go});
 const loungeBook=mountLoungeBook(doc,{runtime,storage,notice,go});
 const route=make('homeRoute','河畔小屋',routes),lamp=make('homeLamp','给小屋开灯',actions),
  invite=make('homeInvite','请同伴进小屋',actions),leave=make('homeLeave','走回步道',actions),
  ticketButton=make('homeStationTicket','把车票放上书桌',actions),ticketView=make('homeStationTicketView','近看双人车票',actions),photoButton=make('homeWallPhoto','把照片放进相框',actions),photoView=make('homeWallPhotoView','近看照片',actions);
 const lensStyle=doc.createElement('style');
 lensStyle.textContent=`
body[data-home-photo-lens] #chromeContent .primary > :not(.chapterControls),
body[data-home-photo-lens] #chromeContent .chapterControls > :not(#homeWallPhotoView){display:none}
body[data-home-photo-lens] #chromeContent #speechDock{
 top:auto;bottom:calc(var(--bottom) + 51px);max-height:14dvh
}
 `;
 doc.head.append(lensStyle);
 const display={study:{photo:null,drawn:false},lounge:{photo:null,drawn:false}};
 let photoBusy=false,photoEpoch=0,photoPicker=null,pickerSite=null,pendingPhotoSite=null;
 const where=(view,status)=>Object.keys(display).find(site=>readyAt(site,status)&&atPhotoDisplay(view,site));
 const readyAt=(site,status)=>site==='study'?status?.homeReady===true:status?.bedroomReady===true;
 const nearbyFrame=(view,status)=>inHome(view?.player)&&readyAt('study',status)?'study':
  status?.loungeTicketRoute&&readyAt('lounge',status)&&inHomeLounge(view?.player)?'lounge':null;
 const noun=site=>site==='lounge'?'客厅书架':'书房墙上';
 const thumbURLs=new Set();
 function freeThumbs(){
  for(const url of thumbURLs)URL.revokeObjectURL(url);
  thumbURLs.clear();
 }
 function showPhotoPicker(photos,site,current=display[site].photo){
  pickerSite=site;
  if(!photoPicker){
   photoPicker=doc.createElement('dialog');photoPicker.id='homePhotoPicker';photoPicker.setAttribute('aria-labelledby','homePhotoPickerTitle');
   const css=doc.createElement('style');css.textContent=`
#homePhotoPicker{box-sizing:border-box;width:min(386px,92vw);max-height:88dvh;padding:12px 14px;border:1px solid #a78f88;border-radius:16px;background:#32292c;color:#fff1df}
#homePhotoPicker::backdrop{background:#171723a6}
#homePhotoPicker header{display:flex;align-items:center;justify-content:space-between;gap:8px}
#homePhotoPicker h2{font-size:17px;margin:0;line-height:1.25}
#homePhotoPicker section{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin-top:10px}
#homePhotoPicker section button{display:flex;flex-direction:column;align-items:stretch;gap:5px;min-width:0;background:#524045;white-space:normal;overflow-wrap:anywhere;line-height:1.3;text-align:left;justify-content:flex-start}
#homePhotoPicker img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:5px;background:#221c21}
#homePhotoPicker button[data-photo-portrait] img{object-fit:contain}
#homePhotoPicker section p{grid-column:1/-1;margin:6px 0}
#homePhotoPicker footer{display:flex;justify-content:flex-end;margin-top:12px}
#homePhotoPickerRemove{background:transparent;color:#efd3c9;border-color:#866a6b}
   `;doc.head.append(css);doc.body.append(photoPicker);
   photoPicker.addEventListener('close',()=>{if(!photoPicker.open){freeThumbs();photoPicker.replaceChildren();show();}});
  }
  freeThumbs();photoPicker.replaceChildren();
  const header=doc.createElement('header'),title=doc.createElement('h2');
  title.id='homePhotoPickerTitle';title.textContent=(current?'换一张照片 · ':'选一张照片 · ')+noun(site);header.append(title);
  const cancel=make('homePhotoPickerCancel','取消',header);cancel.hidden=false;cancel.onclick=()=>photoPicker.close();
  const options=doc.createElement('section');photoPicker.append(header,options);
  for(const choice of photos){
   const record=wallPhotoRecord(choice.kind,choice.record);
   if(!record||(record.kind===current?.kind&&record.jpeg===current.jpeg))continue;
   const button=make('homePhotoPick-'+(choice.key??choice.kind),(site==='study'?'挂上':'摆上')+(choice.label??wallPhotoTitle(choice.kind)),options);
   button.hidden=false;
   if(choice.kind.startsWith('wardrobe-'))button.dataset.photoPortrait='';
   try{
    const url=wallPhotoObjectURL(record),img=doc.createElement('img');thumbURLs.add(url);
    img.src=url;img.alt='';button.prepend(img);
   }catch{}
   button.onclick=()=>{
    if(!photoPicker.open)return;
    photoPicker.close();
    void hangPhoto(record,site,()=>choice.available?.()??photosNow().some(p=>p.kind===choice.kind&&p.record===choice.record));
   };
  }
  if(current){
   if(!options.childElementCount){
    const tip=doc.createElement('p');tip.textContent='这张照片已经挂上了，有新的照片就能来换。';options.append(tip);
   }
   const footer=doc.createElement('footer'),remove=make('homePhotoPickerRemove','收起照片',footer);
   remove.hidden=false;photoPicker.append(footer);
   remove.onclick=()=>{
    if(!photoPicker.open||current!==display[site].photo)return;
    photoPicker.close();removePhoto(site);
   };
  }
  if(options.childElementCount)photoPicker.showModal();
 }
 const photosNow=()=>photos();
 for(const [site,value] of Object.entries(display)){
  try{value.photo=readWallPhoto(storage.getItem(PHOTO_DISPLAY[site].key));}catch{}
  if(!value.photo)continue;
  const saved=value.photo;
  runtime.prepareWallPhoto?.(saved,site).then(prepared=>{
   if(value.photo===saved){value.drawn=prepared?.apply()===true;show();}
   else prepared?.discard();
  });
 }
 let record=readHome(null),ticket={earned:false,displayed:false},frame=null,active=false,aim=null,hint=null;
 function syncTicket(){
  try{ticket=homeStationTicket(storage,record);}catch{ticket={earned:false,displayed:false};}
  runtime.setHomeTicket(ticket.earned?record.stationTicket:null);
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
  hudValue(route,'hidden',!ready);hudValue(lamp,'hidden',!can||!inside);
  hudValue(lamp,'disabled',!!(person?.moving||person?.target));hudValue(lamp,'textContent',!switchHere?'去台灯边':record.lit?'关掉台灯':'点亮台灯');
  const inLounge=frame?.status.loungeTicketReady&&inHomeLounge(person),shelfHere=inLounge&&atShelfTicket(person),siteForTicket=inLounge?'lounge':'desk';
  const ticketHere=record.stationTicket===siteForTicket;
  hudValue(ticketButton,'hidden',!can||!(inside||shelfHere||inLounge&&frame.status.loungeTicketRoute)||frame.chapter!==4||!ticket.earned||
   !!doc.querySelector('dialog[open]')||!!record.stationTicket&&!ticketHere);
  hudValue(ticketButton,'disabled',lamp.disabled);
  hudValue(ticketView,'hidden',!can||!(switchHere||shelfHere)||frame.chapter!==4||!ticket.earned||!ticketHere||
   !!doc.querySelector('dialog[open]'));
  const ticketLabel=!switchHere&&!shelfHere?(inLounge?'到书架旁看车票':'到书桌旁看车票'):ticketHere?'把车票收回纪念册':
   shelfHere?'把车票摆在客厅书架上':'把车票放上书桌';
  if(ticketButton.textContent!==ticketLabel)hudValue(ticketButton,'textContent',ticketLabel);
  const ticketState=ticket.earned?record.stationTicket??'album':'none';
  if(doc.body.dataset.homeTicket!==ticketState)hudValue(doc.body.dataset,'homeTicket',ticketState);
  const site=where(frame?.view,frame?.status);
  const room=site??nearbyFrame(frame?.view,frame?.status),slot=room?display[room]:null;
  const choices=slot&&!slot.photo?photosNow():[],photo=slot?.photo??choices[0];
  if(photoPicker?.open&&(!can||pickerSite!==site))photoPicker.close();
  hudValue(photoButton,'hidden',!can||!room||!photo||!!doc.querySelector('dialog[open]'));
  if(photoBusy&&(photoButton.hidden||site!==pendingPhotoSite))photoEpoch++;
  hudValue(photoButton,'disabled',photoBusy||(!site&&!!(person?.target||person?.moving)));
  hudValue(photoView,'hidden',photoButton.hidden||!site||!slot?.drawn);
  const requestedCloseup=frame?.status?.wallPhotoFocus===true;
  const focused=requestedCloseup&&!photoView.hidden&&frame.status.wallPhotoSite===site;
  if(requestedCloseup&&!focused)runtime.showWallPhoto(false);
  doc.body.toggleAttribute('data-home-photo-lens',focused);
  hudValue(photoView,'textContent',focused?'回到原视角':site==='lounge'?'近看书架照片':'近看照片');
  hudValue(photoButton,'textContent',photoBusy?'正在放进相框…':!site?
   (room==='lounge'?'走到书架相框旁':'走到书桌相框旁'):slot?.photo?'更换'+noun(site)+'的照片':
   site==='lounge'?'在客厅书架摆照片':choices.length>1?'选一张照片挂上':'挂上'+wallPhotoTitle(photo?.kind));
  const study=display.study,lounge=display.lounge;
  hudValue(doc.body.dataset,'homeWallPhoto',study.drawn?study.photo.kind:'none');
  hudValue(doc.body.dataset,'loungeShelfPhoto',lounge.drawn?lounge.photo.kind:'none');
  hudValue(invite,'hidden',!can||!inside||otherIn);
  hudValue(invite,'disabled',!!(other?.moving||other?.target));
  hudValue(leave,'hidden',!can||!(inside||porch&&otherIn));
  hudValue(leave,'disabled',!!(inside&&!otherIn&&other?.target===p.companion.id));
  hudValue(leave,'textContent',leave.disabled?'等同伴进门':inside?'走回步道':'请同伴出来');
  if(!can){hint=null;aim=null;}
  else{
   if(inside||inside===false&&at(person,p.branch))active=false;
   aim=inside?!switchHere?p.lamp:null:active?p.threshold:null;
   hint=inside?(ticket.displayed?'西口见的双人车票留在书桌上。':record.shared?'这间小屋留着你们一起亮过的灯。':
       otherIn?'两个人都到了。台灯在书桌旁。':'可以在这里歇歇，也可以请同伴进小屋。'):
       active?'沿步道走过门廊，进亮木门的小屋。':porch?'木门后是河畔小屋。书桌旁有一盏台灯。':null;
  }
  hudValue(doc.body.dataset,'homeInside',String(!!(ready&&inside)));
  hudValue(doc.body.dataset,'homeShared',String(record.shared));
  hudValue(doc.body.dataset,'homeLamp',record.lit?'on':'off');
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
  if(!status.homeReady||status.deskFocus)return;
  const shelf=status.loungeTicketReady&&atShelfTicket(view.player);
  if(!shelf&&!(inHome(view.player)&&at(view.player,p.lamp)))return;
  const site=shelf?'lounge':'desk';
  try{
   if(!homeStationTicket(storage,readHome(storage.getItem(HOME_KEY)),site).displayed)return;
  }catch{return;}
  if(!runtime.inspectDesk(shelf?'shelf-ticket':'ticket',shelf?'lounge-station-ticket':'station-ticket'))
   notice('先在车票前留一点位置，再近看。');
 };
 ticketButton.onclick=()=>{
  if(ticketButton.hidden||ticketButton.disabled||!frame?.visible||doc.hidden||doc.querySelector('dialog[open]'))return;
  const view=runtime.snapshot(),status=runtime.status(),shelf=status.loungeTicketReady&&atShelfTicket(view.player);
  if(status.deskFocus||status.wallPhotoFocus||status.recovering)return;
  if(!shelf&&!at(view.player,p.lamp)){
   if(inHome(view.player))go('player',p.lamp);
   else if(status.loungeTicketRoute&&inHomeLounge(view.player))go('player',HOME_LOUNGE.shelf);
   return;
  }
  const site=shelf?'lounge':'desk',displayed=record.stationTicket!==site;
  try{
   const next=placeHomeTicket({storage,view,chapter:frame.chapter,
    ready:status.homeReady,displayed,site,loungeReady:status.loungeTicketReady});
   if(next){
    record=next;syncTicket();
    if(!shelf)runtime.showHomeTicket(displayed);
    notice(displayed?'西口见的双人车票摆在'+(shelf?'客厅书架':'书桌')+'上了。':'车票收回纪念册了，随时可以再摆出来。');
   }
  }catch{notice('这次没存住，车票留在原处。');}
  show();
 };
 const mayHang=site=>{
  const status=runtime.status();
  return frame?.visible&&!doc.hidden&&!doc.querySelector('dialog[open]')&&
   !status.recovering&&readyAt(site,status)&&atPhotoDisplay(runtime.snapshot(),site);
 };
 photoView.onclick=()=>{
  const site=where(runtime.snapshot(),runtime.status());
  if(site&&!photoView.hidden&&display[site].drawn&&mayHang(site))
   runtime.showWallPhoto(runtime.status().wallPhotoSite!==site,site);
 };
 async function hangPhoto(record,site,stillAvailable){
  if(!record||photoBusy||!mayHang(site))return;
  if(stillAvailable&&!stillAvailable()){notice('选中的照片已经变了，相框没动。');return;}
  const slot=display[site],previous=slot.photo;
  if(record.kind===previous?.kind&&record.jpeg===previous.jpeg)return;
  const turn=++photoEpoch;
  photoBusy=true;pendingPhotoSite=site;show();
  let prepared=null;
  try{
   prepared=await runtime.prepareWallPhoto(record,site);
   if(turn!==photoEpoch||!mayHang(site))return;
   if(stillAvailable&&!stillAvailable()){notice('选中的照片已经变了，相框没动。');return;}
   if(!prepared){notice(previous?'没能读出新照片，原来的还在相框里。':'没能读出这张照片。');return;}
   if(!prepared.apply(()=>storage.setItem(PHOTO_DISPLAY[site].key,JSON.stringify(record))))return;
   slot.drawn=true;slot.photo=record;runtime.showWallPhoto(true,site);
   notice(previous?'相框已经换上新照片了。':'照片留在'+noun(site)+'了，下次回家还能看见。');
  }catch{notice(previous?'这次没存住，原来的照片还在。':'这次没存住，照片没摆上。');}
  finally{prepared?.discard();photoBusy=false;pendingPhotoSite=null;show();}
 }
 function removePhoto(site){
  if(!display[site].photo||photoBusy||!mayHang(site))return;
  ++photoEpoch;
  try{storage.removeItem(PHOTO_DISPLAY[site].key);}catch{notice('没能收起，照片仍留在相框里。');return;}
  display[site].photo=null;display[site].drawn=false;runtime.clearWallPhoto(site);
  notice('照片已从相框收起，衣柜和纪念册没有改动。');show();
 }
 photoButton.onclick=()=>{
  const view=runtime.snapshot(),status=runtime.status(),site=where(view,status);
  if(photoButton.hidden||photoButton.disabled||photoBusy||!frame?.visible||doc.hidden||
      status.recovering||status.deskFocus||status.wallPhotoFocus||doc.querySelector('dialog[open]'))return;
  if(!site){
   const room=nearbyFrame(view,status),person=view.player;
   if(room&&person.target===null&&!person.moving)go('player',room==='study'?p.lamp:HOME_LOUNGE.shelf);
   return;
  }
  if(!mayHang(site))return;
  const choices=photosNow();
  if(display[site].photo||choices.length>1){showPhotoPicker(choices,site);return;}
  const only=choices[0];
  void hangPhoto(wallPhotoRecord(only?.kind,only?.record),site,only?.available);
 };
 invite.onclick=()=>{if(!invite.hidden&&!invite.disabled&&!doc.hidden)go('companion',p.companion);};
 leave.onclick=()=>{
  if(leave.hidden||leave.disabled||doc.hidden)return;
  active=false;
  if(inHome(runtime.snapshot().player))go('player',p.branch);
  else go('companion',p.side);
 };
 function pickWallPhoto(x,y){
  if(photoBusy||photoView.hidden)return null;
  const site=where(runtime.snapshot(),runtime.status());
  return site&&display[site].drawn&&mayHang(site)&&runtime.pickWallPhoto(site,x,y)?site:null;
 }
 return {pickWallPhoto,tapWallPhoto(site,x,y){
  if(!site||pickWallPhoto(x,y)!==site)return false;
  photoView.click();return true;
 },pickVinyl:(x,y)=>vinyl?.pick(x,y),tapVinyl:(part,x,y)=>vinyl?.tap(part,x,y)===true,refresh(next){
  frame=next;vinyl?.refresh(next);loungeLight?.refresh(next);loungeBook?.refresh(next);
  if(active&&next.view?.player?.target!==p.player.id&&!inHome(next.view?.player))active=false;
  show();
 },pickLoungeSwitch:(x,y)=>loungeLight?.pick(x,y)===true,
 tapLoungeSwitch:(x,y)=>loungeLight?.tap(x,y)===true,shared:()=>record.shared,ticketPlace:()=>ticket.earned?record.stationTicket??null:null,stationCompleted(){syncTicket();show();},
  pause(){active=false;vinyl?.pause();loungeLight?.pause();loungeBook?.pause();if(photoPicker?.open)photoPicker.close();runtime.showWallPhoto(false);if(photoBusy)photoEpoch++;show();},marker:()=>aim,goal:()=>loungeLight?.goal()??hint};
}
