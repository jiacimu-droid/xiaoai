import {RECORD,RECORD_KEY,RECORD_TRACKS,atRecordDeck,atRecordGuest,inRecordShop,readRecord,recordBit,recordExitStep,saveRecord} from './record-shop.mjs';
import {RECORD_INVITATION,canInviteRecord,currentRecordInvitation,recordInvitationProgress} from './record-invite.mjs';

export function mountRecordShop(doc,{runtime,walk,pauseOthers,notice,clearNotice=()=>{},rolePort,storage=localStorage,now=()=>performance.now()}){
 if(!runtime.status().recordShopReady)return null;
 const make=(s,id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;
  doc.querySelector(s).append(b);return b;
 };
 const q=RECORD.points,deck='.chapterControls',route=make('.routeButtons','recordShopRoute','河畔唱片铺'),
  approach=make(deck,'recordAtDeck','走到唱机旁'),guest=make(deck,'recordGuest','请同伴到试听位'),
  cancel=make(deck,'recordInviteStop','取消这次邀请'),
  glow=make(deck,'recordGlow','试听《河面微光》'),train=make(deck,'recordTrain','试听《末班之前》'),
  stop=make(deck,'recordStop','抬起唱针'),leave=make(deck,'recordLeave','走回河畔步道');
 const entry=doc.createElement('p');doc.querySelector('#bookStory').prepend(entry);
 let view=null,record=readRecord(null),focus=false,goal=null,marker=null,exitPlan=null,invite=null,routeCache=null;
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
 const foreground=()=>view?.visible&&view.chapter===4&&!view.blocked&&!doc.hidden&&!runtime.status().recovering;
 const allowed=b=>foreground()&&!b.hidden&&!b.disabled;
 const go=(role,p)=>{if(walk(role,p.id))return true;notice('前面有点挤，留出门口再走。');return false;};
 route.onclick=()=>{if(allowed(route)){pauseOthers();focus=true;go('player',q.foyer);}};
 approach.onclick=()=>{if(allowed(approach))go('player',q.deck);};
 function clearInvite(message){
  const old=invite;invite=null;
  if(old?.phase==='walking'&&runtime.snapshot().companion.target===q.guest.id)
   runtime.command('companion',{type:'halt'});
  if(old?.phase==='accepted')runtime.stopRecord();
  if(message)notice(message);
 }
 const roleHere=turn=>invite===turn&&foreground()&&rolePort?.role()===turn.role;
 function guestMeters(v,force=false){
  const {player:p,companion:c}=v;
  // The path solver should not run once per render on a stationary phone.
  const same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y&&a.z===b.z&&a.node===b.node&&a.target===b.target&&a.moving===b.moving;
  if(!force&&same(p,routeCache?.player)&&same(c,routeCache?.companion))return routeCache.meters;
  const meters=runtime.routeMeters('companion',q.guest.id);
  routeCache={player:p,companion:c,meters};return meters;
 }
 cancel.onclick=()=>{if(allowed(cancel))clearInvite('这次先不约，一会儿还能再问。');};
 guest.onclick=async()=>{
  if(!allowed(guest)||invite)return;
  const role=rolePort?.role();
  if(!role){go('companion',q.guest);return;}
  const origin=runtime.snapshot();
  if(!rolePort.available()||!canInviteRecord(origin,guestMeters(origin,true)))return;
  const turn={phase:'asking',role,origin};
  invite=turn;notice('等同伴决定想不想进来一起听。');
  try{
   const reply=await rolePort.ask(role,origin,RECORD_INVITATION);
   if(!roleHere(turn))return;
   const current=runtime.snapshot();
   if(!currentRecordInvitation(origin,current)||!canInviteRecord(current,guestMeters(current,true))){
    clearInvite('位置变了，这次邀请没有继续。');return;
   }
   if(reply?.actionId==='wait'||reply?.actionId==='follow'){
    clearInvite('同伴这次没有答应试听。你们可以先去做别的。');return;
   }
   if(reply?.actionId!=='roam0'){
    clearInvite('没收到同伴明确的选择，没有让同伴走过来。');return;
   }
   if(!atRecordGuest(current)&&!runtime.command('companion',{type:'move',node:q.guest.id,requireClear:true})){
    clearInvite('同伴愿意来，但门口暂时走不通。');return;
   }
   Object.assign(turn,{phase:'walking',last:current.companion,progress:now()});
   notice('同伴愿意来，等走到试听位再选唱片。');
  }catch(e){if(roleHere(turn))clearInvite(e.message||'同伴没有收到这次邀请。');}
 };
 leave.onclick=()=>{
  if(!allowed(leave))return;
  clearInvite();runtime.stopRecord();focus=false;
  const current=runtime.snapshot();
  if(rolePort?.role()||!inRecordShop(current.companion)){go('player',q.porch);return;}
  // Do not send two bodies into the narrow door simultaneously. The player
  // waits by the deck until the other body is clear of the outside waypoint.
  if(!atRecordDeck(current)){go('player',q.deck);return;}
  if(go('companion',q.mateExit))exitPlan={x:current.player.x,z:current.player.z,cx:current.companion.x,cz:current.companion.z,time:now()};
 };
 stop.onclick=()=>{if(allowed(stop)){runtime.stopRecord();notice('唱针抬起来了。这次试听没记入纪念册。');}};
 for(const [track,b] of [['glow',glow],['train',train]])b.onclick=async()=>{
  if(!allowed(b)||(rolePort?.role()&&invite?.phase!=='accepted'))return;
  if(await runtime.startRecord(track)){clearNotice();return;}
  if(!doc.hidden&&!runtime.status().recovering)notice('唱片没有开始播放。两人都站好后，点一下唱片再试。');
 };
 function pause(){focus=false;exitPlan=routeCache=null;clearInvite();runtime.stopRecord();}
 return {pause,clearInvite,done:()=>record.heard!==0,goal:()=>goal,marker:()=>marker,refresh(f){
  view=f;goal=marker=null;
  const {player,companion}=f.view,inside=inRecordShop(player),active=f.visible&&f.chapter===4&&f.status.recordShopReady;
  doc.body.dataset.recordShop=inside?'inside':'outside';doc.body.dataset.recordHeard=String(record.heard);
  route.hidden=!active;
  approach.hidden=guest.hidden=cancel.hidden=glow.hidden=train.hidden=stop.hidden=leave.hidden=true;
  if(f.blocked||doc.hidden||f.status.recovering){exitPlan=null;clearInvite();runtime.stopRecord();return;}
  if(!active||!inside){
   clearInvite();
   if(!active){exitPlan=null;runtime.stopRecord();}
   if(active&&focus&&player.target===q.foyer.id){goal='沿河走进唱片铺。';marker=q.foyer;}
   return;
  }
  const near=atRecordDeck(f.view),together=atRecordGuest(f.view);
  const role=rolePort?.role();
  if(exitPlan){
   const next=recordExitStep(exitPlan,f.view,now());
   exitPlan=next.plan??null;
   if(next.state==='walk')go('player',q.porch);
   else if(next.state==='blocked')notice('同伴还没走出门。让出过道后可以再试。');
  }
  leave.hidden=false;leave.disabled=!!exitPlan||player.moving||!!player.target;
  leave.textContent=exitPlan?'等同伴先走出门…':!role&&inRecordShop(companion)&&!near?'到唱机旁，准备一起离开':'走回河畔步道';
  if(invite){
   if(!roleHere(invite))clearInvite();
   else if(invite.phase==='asking'&&!currentRecordInvitation(invite.origin,f.view))clearInvite('位置变了，这次邀请没有继续。');
   else if(invite.phase==='walking'){
    const state=recordInvitationProgress(invite,f.view,now());
    if(state==='arrived'){
     invite.phase='accepted';notice('同伴到了试听位。现在可以选唱片了。');
    }else if(state==='cancel'||state==='blocked')clearInvite(state==='blocked'?'门口暂时走不通，同伴已经停下。':'试听位置变了，这次邀请已结束。');
   }else if(invite.phase==='accepted'&&(!near||!together))clearInvite();
  }
  // A role change can clear a pending receipt in this same frame.
  const s=f.status.recordSound?.receipt?runtime.status().recordSound:f.status.recordSound;
  const invited=!role||invite?.phase==='accepted';
  const waiting=invite?.phase==='asking'||invite?.phase==='walking';
  cancel.hidden=!waiting;
  if(s?.receipt&&invited){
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
  }else if(waiting){
   marker=q.guest;
   goal=invite.phase==='asking'?'同伴还在想。可以等，也可以取消。':'同伴正往试听位走。到齐后再放唱片。';
  }else if(!together||!invited){
   guest.hidden=false;
   guest.textContent=role?'问同伴要不要一起听':'请同伴到试听位';
   guest.disabled=role?!rolePort.available()||!canInviteRecord(f.view,0)||!canInviteRecord(f.view,guestMeters(f.view)):companion.moving||!!companion.target;
   marker=q.guest;
   goal=role?(guest.disabled?'等同伴走到唱片铺附近、两人停稳，就能当面问。':'同伴可以答应，也可以说这次先不听。'):
    '给同伴留了另一块试听位。两人到齐再开唱机。';
  }else{
   glow.hidden=train.hidden=!!exitPlan;
   goal='任选一张唱片试听。走开、切后台或抬起唱针会停，不会伪记成听完。';
  }
 }};
}
