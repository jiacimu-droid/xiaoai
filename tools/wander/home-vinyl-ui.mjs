import {inHome} from './home-room.mjs';
import {RECORD_TRACKS} from './record-shop.mjs';
import {HOME_VINYL_KEY,HOME_LISTEN_KEY,HOME_LISTEN_PAD,atHomeVinyl,homeVinylAction,homeVinylTouch,readHomeVinyl,homeListenReady,homeListenSame,homeListenInvitation,homeListenOptions,saveHomeListen,readHomeListen} from './home-vinyl.mjs';

export function mountHomeVinyl(doc,{runtime,storage,notice,rolePort=null,walk}){
 if(!runtime.homeVinylStatus?.().ready)return null;
 const bar=doc.querySelector('.chapterControls');
 function action(id){
  const b=doc.createElement('button');b.id=id;b.type='button';b.hidden=true;bar.append(b);return b;
 }
 const main=action('homeVinylAction'),look=action('homeVinylLook'),pack=action('homeVinylPack'),
  together=action('homeVinylTogether'),cancel=action('homeVinylCancel');
 cancel.textContent='这次先不听';
 look.textContent='近看唱机';
 const memo=doc.createElement('p');memo.id='homeVinylMemo';doc.querySelector('#bookStory').prepend(memo);
 pack.textContent='把唱机收回借用箱';
 let frame=null,record=readHomeVinyl(null),epoch=0,inside=false,planned=null,sequence=0;
 function memoText(book){
  memo.hidden=!book.last;memo.textContent=book.last?'小屋共听 · 一起听完了《'+RECORD_TRACKS[book.last].name+'》。':'';
 }
 try{memoText(readHomeListen(storage.getItem(HOME_LISTEN_KEY)));}catch{memo.hidden=true;}
 function load(){
  try{record=readHomeVinyl(storage.getItem(HOME_VINYL_KEY));}catch{return;}
  runtime.setHomeVinyl(record);
 }
 load();
 const available=()=>frame?.chapter===4&&frame.visible&&!frame.blocked&&!doc.hidden&&!doc.querySelector('dialog[open]')&&
  !frame.status.recovering&&(!frame.status.deskFocus||frame.status.deskFocus==='home-vinyl')&&!frame.status.wallPhotoFocus;
 function show(){
  const state=runtime.homeVinylStatus(),v=frame?.view;
  const show=available()&&!!record.track;
  together.hidden=!(show&&record.place==='desk'&&!state.busy&&atHomeVinyl(v)&&(!planned||planned.phase==='ready'));
  together.disabled=(!planned&&(!homeListenInvitation(v)||!!currentRole()&&!rolePort.available()))||
   planned?.phase==='ready'&&!homeListenReady(v);
  together.textContent=planned?.phase==='ready'?'一起放《'+RECORD_TRACKS[planned.track].name+'》':
   currentRole()?'问同伴要不要一起听':'请同伴到书桌另一侧';
  cancel.hidden=!(show&&planned&&planned.phase!=='playing');
  if(doc.body.dataset.homeVinylTogether!==(planned?.phase??'none'))doc.body.dataset.homeVinylTogether=planned?.phase??'none';
  const current=record.track&&RECORD_TRACKS[record.track]?.name;
  main.hidden=!(show&&(atHomeVinyl(v)||state.busy&&inHome(v?.player)));
  look.hidden=!(show&&!planned&&record.place==='desk'&&atHomeVinyl(v)&&!frame.status.deskFocus);
  pack.hidden=!(show&&!main.hidden&&record.place==='desk'&&!state.busy);
  if(planned&&planned.phase!=='playing')main.hidden=pack.hidden=true;
  const label=state.busy?'抬起家里唱针':record.place==='packed'?'把借来的唱机摆上书桌':current?'在家放《'+current+'》':'播放唱片';
  if(main.textContent!==label)main.textContent=label;
  const phase=state.playing?'playing':record.place??'none';
  if(doc.body.dataset.homeVinyl!==phase)doc.body.dataset.homeVinyl=phase;
 }
 const currentRole=()=>rolePort?.role()||null;
 function clearPair(text=''){
  const turn=planned;planned=null;
  if(turn?.phase==='walking'&&runtime.snapshot().companion.target===HOME_LISTEN_PAD.id)
   runtime.command('companion',{type:'halt'});
  if(turn?.phase==='playing')runtime.stopHomeRecord();
  if(text)notice(text);
 }
 function pairValid(t){
  const status=runtime.status();
  return t===planned&&currentRole()===t.role&&record.track===t.track&&record.place==='desk'&&
   frame?.visible&&frame.chapter===4&&!doc.hidden&&!status.recovering&&atHomeVinyl(runtime.snapshot());
 }
 function arrive(t,v){
  if(homeListenReady(v)){t.phase='ready';notice('同伴已经到书桌边，点一下就可以一起听。');return true;}
  const meters=runtime.routeMeters('companion',HOME_LISTEN_PAD.id);
  if(!Number.isFinite(meters)||meters>9||!walk?.('companion',HOME_LISTEN_PAD.id)){
   clearPair('桌边暂时走不过来。这次还没开始听。');return false;
  }
  Object.assign(t,{phase:'walking',last:v.companion,when:performance.now()});
  return true;
 }
 together.onclick=async()=>{
  if(together.hidden||together.disabled||!available())return;
  const view=runtime.snapshot();
  if(planned?.phase==='ready'){
   const t=planned;if(!pairValid(t)||!homeListenReady(view))return;
   t.phase='playing';
   if(!await runtime.startHomeRecord(t.track,t.id)&&pairValid(t)){
    clearPair('没能放出音乐，唱片还在桌上。');
   }
   show();return;
  }
  if(planned||!homeListenInvitation(view))return;
  const role=currentRole(),turn={id:++sequence,track:record.track,role,phase:'asking'};
  planned=turn;
  if(!role){arrive(turn,view);show();return;}
  notice('问问同伴想不想一起听。');show();
  try{
   const answer=await rolePort.ask(role,view,homeListenOptions(turn.track),{interaction:'homeListen',track:turn.track});
   if(!pairValid(turn))return;
   const now=runtime.snapshot();
   if(!homeListenSame(view,now)){clearPair('位置变了，这次邀请没继续。');return;}
   const line=typeof answer?.speech==='string'?answer.speech.trim().slice(0,100):'';
   if(answer?.actionId==='wait'){clearPair(line||'同伴想先不听，唱片还在桌上。');return;}
   if(answer?.actionId!=='homeListen'){clearPair('没有选出可执行的行动。');return;}
   if(arrive(turn,now)&&line)notice(line);
  }catch{if(pairValid(turn))clearPair('这次没有连上同伴，唱片还在桌上。');}
  finally{show();}
 };
 cancel.onclick=()=>{if(!cancel.hidden){clearPair('这次先不听，唱片还在桌上。');show();}};
 function change(action){
  if(!available())return;
  try{
   const next=homeVinylAction({storage,view:runtime.snapshot(),action,ready:runtime.homeVinylStatus().ready,active:true});
   if(!next)return;
   record=next;runtime.setHomeVinyl(next);
   doc.defaultView.dispatchEvent(new doc.defaultView.Event('wander-vinyl-changed'));
   notice(action==='place'?'唱机摆好了。你在唱片铺听过的那张，就放在唱盘上。':'唱机收进借用箱了。可以再摆出来，也可以带去河畔唱片铺归还。');
  }catch{notice('这次没有保存，唱机没有挪动。');}
  show();
 }
 look.onclick=()=>{
  if(look.hidden||!available())return;
  if(runtime.inspectDesk('vinyl','home-vinyl'))notice('点唱片放歌，点唱针停下。');
 };
 const canControl=()=>!main.hidden&&available();
 async function operate(intent){
  if(!canControl())return;
  const state=runtime.homeVinylStatus();
  if((intent==='start'&&state.busy)||(intent==='stop'&&!state.busy))return;
  if(runtime.homeVinylStatus().busy){epoch++;clearPair();runtime.stopHomeRecord();show();return;}
  if(record.place==='packed'){change('place');return;}
  const turn=++epoch;
  const started=await runtime.startHomeRecord(record.track);
  if(turn!==epoch||!available())return;
  if(started)runtime.inspectDesk('vinyl','home-vinyl');
  else notice('没能放出音乐。站在书桌旁，再点一次试试。');
  show();
 }
 main.onclick=()=>void operate();
 pack.onclick=()=>{if(!pack.hidden&&!runtime.homeVinylStatus().busy)change('pack');};
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea!==storage)return;
  if(e.key===HOME_VINYL_KEY){load();show();}
  if(e.key===HOME_LISTEN_KEY)memoText(readHomeListen(e.newValue));
 });
 const pick=(x,y)=>canControl()?runtime.pickHomeVinyl(x,y):null;
 return {pick,tap(part,x,y){
  if(!part||pick(x,y)!==part)return false;
  const intent=homeVinylTouch(part,runtime.snapshot(),runtime.status().deskFocus,record,runtime.homeVinylStatus().busy);
  if(!intent)return false;
  void operate(intent);return true;
 },refresh(next){
  frame=next;
  // Local writes at the shop share this storage object; StorageEvent only
  // covers other tabs. Read again only after crossing into the study.
  const nowInside=inHome(next.view?.player);
  if(nowInside&&!inside)load();
  inside=nowInside;
  if(planned){
   const t=planned,v=next.view,state=runtime.homeVinylStatus();
   if(!pairValid(t))clearPair();
   else if(t.phase==='walking'){
    if(homeListenReady(v)){t.phase='ready';notice('同伴已经到书桌边，点一下就可以一起听。');}
    else if(v.companion.target!==HOME_LISTEN_PAD.id&&!v.companion.moving)clearPair('同伴没有到桌边，这次没开始听。');
    else if(Math.hypot(v.companion.x-t.last.x,v.companion.z-t.last.z)>.045){t.last=v.companion;t.when=performance.now();}
    else if(performance.now()-t.when>9000)clearPair('过道有点挤，之后再一起听。');
   }else if(t.phase==='ready'&&!homeListenReady(v))clearPair();
   else if(t.phase==='playing'&&state.receipt){
    try{
     const next=saveHomeListen(storage,runtime.snapshot(),state.receipt,t.id);
     if(next){memoText(next);notice('你们在小屋一起听完了《'+RECORD_TRACKS[next.last].name+'》。');}
    }catch{notice('已经听完了，这次没能存进纪念册。');}
    clearPair();
   }else if(t.phase==='playing'&&!state.busy)clearPair();
  }
  show();
 },pause(){epoch++;clearPair();runtime.stopHomeRecord();show();}};
}
