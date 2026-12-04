import {RECORD,RECORD_KEY,RECORD_TRACKS,atRecordDeck,atRecordGuest,inRecordShop,readRecord,recordBit,recordExitStep,saveRecord} from './record-shop.mjs';

export function mountRecordShop(doc,{runtime,walk,pauseOthers,notice,clearNotice=()=>{},storage=localStorage}){
 if(!runtime.status().recordShopReady)return null;
 const make=(s,id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;
  doc.querySelector(s).append(b);return b;
 };
 const q=RECORD.points,deck='.chapterControls',route=make('.routeButtons','recordShopRoute','河畔唱片铺'),
  approach=make(deck,'recordAtDeck','走到唱机旁'),guest=make(deck,'recordGuest','请同伴到试听位'),
  glow=make(deck,'recordGlow','试听《河面微光》'),train=make(deck,'recordTrain','试听《末班之前》'),
  stop=make(deck,'recordStop','抬起唱针'),leave=make(deck,'recordLeave','走回河畔步道');
 const entry=doc.createElement('p');doc.querySelector('#bookStory').prepend(entry);
 let view=null,record=readRecord(null),focus=false,goal=null,marker=null,exitPlan=null;
 try{record=readRecord(storage.getItem(RECORD_KEY));}catch{}
 function sync(){
  runtime.setLastRecord(record.last);
  entry.hidden=!record.heard;
  entry.textContent='河畔唱片铺 · 一起听过：'+Object.entries(RECORD_TRACKS)
    .filter(([id])=>record.heard&recordBit(id)).map(([,t])=>'《'+t.name+'》').join('、')+'。';
 }
 sync();
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea===storage&&e.key===RECORD_KEY){record=readRecord(e.newValue);sync();}
 });
 const allowed=b=>view?.visible&&view.chapter===4&&!doc.hidden&&!b.hidden&&!b.disabled;
 const go=(role,p)=>{if(walk(role,p.id))return true;notice('前面有点挤，留出门口再走。');return false;};
 route.onclick=()=>{if(allowed(route)){pauseOthers();focus=true;go('player',q.foyer);}};
 approach.onclick=()=>{if(allowed(approach))go('player',q.deck);};
 guest.onclick=()=>{if(allowed(guest))go('companion',q.guest);};
 leave.onclick=()=>{
  if(!allowed(leave))return;
  runtime.stopRecord();focus=false;
  const current=runtime.snapshot();
  if(!inRecordShop(current.companion)){go('player',q.porch);return;}
  // Do not send two bodies into the narrow door simultaneously. The player
  // waits by the deck until the other body is clear of the outside waypoint.
  if(!atRecordDeck(current)){go('player',q.deck);return;}
  if(go('companion',q.mateExit))exitPlan={x:current.player.x,z:current.player.z,cx:current.companion.x,cz:current.companion.z,time:performance.now()};
 };
 stop.onclick=()=>{if(allowed(stop)){runtime.stopRecord();notice('唱针抬起来了。这次试听没记入纪念册。');}};
 for(const [track,b] of [['glow',glow],['train',train]])b.onclick=async()=>{
  if(!allowed(b))return;
  if(await runtime.startRecord(track)){clearNotice();return;}
  if(!doc.hidden&&!runtime.status().recovering)notice('唱片没有开始播放。两人都站好后，点一下唱片再试。');
 };
 function pause(){focus=false;exitPlan=null;runtime.stopRecord();}
 return {pause,done:()=>record.heard!==0,goal:()=>goal,marker:()=>marker,refresh(f){
  view=f;goal=marker=null;
  const {player,companion}=f.view,inside=inRecordShop(player),active=f.visible&&f.chapter===4&&f.status.recordShopReady;
  doc.body.dataset.recordShop=inside?'inside':'outside';doc.body.dataset.recordHeard=String(record.heard);
  route.hidden=!active;
  approach.hidden=guest.hidden=glow.hidden=train.hidden=stop.hidden=leave.hidden=true;
  if(f.blocked){exitPlan=null;runtime.stopRecord();return;}
  if(!active||!inside){
   if(!active){exitPlan=null;runtime.stopRecord();}
   if(active&&focus&&player.target===q.foyer.id){goal='沿河走进唱片铺。';marker=q.foyer;}
   return;
  }
  const near=atRecordDeck(f.view),together=atRecordGuest(f.view),s=f.status.recordSound;
  if(exitPlan){
   const next=recordExitStep(exitPlan,f.view,performance.now());
   exitPlan=next.plan??null;
   if(next.state==='walk')go('player',q.porch);
   else if(next.state==='blocked')notice('同伴还没走出门。让出过道后可以再试。');
  }
  leave.hidden=false;leave.disabled=!!exitPlan||player.moving||!!player.target;
  leave.textContent=exitPlan?'等同伴先走出门…':inRecordShop(companion)&&!atRecordDeck(f.view)?'到唱机旁，准备一起离开':'走回河畔步道';
  if(s?.receipt){
   try{
    const next=saveRecord(storage,s.receipt,f.view,!doc.hidden&&active);
    if(next){record=next;sync();notice('一起听完了《'+RECORD_TRACKS[next.last].name+'》，已经记进纪念册。');}
    else notice('本次试听没有记进纪念册。');
   }catch{notice('这次试听没有存住，之前的记录还保留着。');}
   runtime.stopRecord();
  }
  if(s?.busy){
   stop.hidden=false;
   goal=s.track?'唱机正在播放《'+RECORD_TRACKS[s.track].name+'》。两个人可以在这里听完。':'正在放下唱针…';
  }else if(!near){
   approach.hidden=false;approach.disabled=player.moving||!!player.target;marker=q.deck;
   goal='木柜上有两张唱片。先去唱机旁。';
  }else if(!together){
   guest.hidden=false;guest.disabled=companion.moving||!!companion.target;marker=q.guest;
   goal='给同伴留了另一块试听位。两人到齐再开唱机。';
  }else{
   glow.hidden=train.hidden=!!exitPlan;
   goal='任选一张唱片试听。走开、切后台或抬起唱针会停，不会伪记成听完。';
  }
 }};
}
