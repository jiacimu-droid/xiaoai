import {inHome} from './home-room.mjs';
import {RECORD_TRACKS} from './record-shop.mjs';
import {HOME_VINYL_KEY,atHomeVinyl,homeVinylAction,readHomeVinyl} from './home-vinyl.mjs';

export function mountHomeVinyl(doc,{runtime,storage,notice}){
 if(!runtime.homeVinylStatus?.().ready)return null;
 const bar=doc.querySelector('.chapterControls');
 function action(id){
  const b=doc.createElement('button');b.id=id;b.type='button';b.hidden=true;bar.append(b);return b;
 }
 const main=action('homeVinylAction'),pack=action('homeVinylPack');
 pack.textContent='把唱机收回借用箱';
 let frame=null,record=readHomeVinyl(null),epoch=0,inside=false;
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
  const current=record.track&&RECORD_TRACKS[record.track]?.name;
  main.hidden=!(show&&(atHomeVinyl(v)||state.busy&&inHome(v?.player)));
  pack.hidden=!(show&&!main.hidden&&record.place==='desk'&&!state.busy);
  const label=state.busy?'抬起家里唱针':record.place==='packed'?'把借来的唱机摆上书桌':current?'在家放《'+current+'》':'播放唱片';
  if(main.textContent!==label)main.textContent=label;
  const phase=state.playing?'playing':record.place??'none';
  if(doc.body.dataset.homeVinyl!==phase)doc.body.dataset.homeVinyl=phase;
 }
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
 main.onclick=async()=>{
  if(main.hidden||!available())return;
  if(runtime.homeVinylStatus().busy){epoch++;runtime.stopHomeRecord();show();return;}
  if(record.place==='packed'){change('place');return;}
  const turn=++epoch;
  const started=await runtime.startHomeRecord(record.track);
  if(turn!==epoch||!available())return;
  if(started)runtime.inspectDesk('vinyl','home-vinyl');
  else notice('没能放出音乐。站在书桌旁，再点一次试试。');
  show();
 };
 pack.onclick=()=>{if(!pack.hidden&&!runtime.homeVinylStatus().busy)change('pack');};
 doc.defaultView.addEventListener('storage',e=>{if(e.storageArea===storage&&e.key===HOME_VINYL_KEY){load();show();}});
 return {refresh(next){
  frame=next;
  // Local writes at the shop share this storage object; StorageEvent only
  // covers other tabs. Read again only after crossing into the study.
  const nowInside=inHome(next.view?.player);
  if(nowInside&&!inside)load();
  inside=nowInside;
  show();
 },pause(){epoch++;runtime.stopHomeRecord();show();}};
}
