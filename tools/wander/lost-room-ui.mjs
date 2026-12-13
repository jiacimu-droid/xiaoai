import {hudValue} from './hud-value.mjs';
import {insideLost,lostAt,LOST,LOST_TITLE,LOST_SIGNS,LOST_ORDER,LOST_KEY,LOST_HELP,canAskLostHelp,stillLostHelp,readLost,saveLost,LOAN_UMBRELLA_KEY,readUmbrellaLocation,atUmbrellaHook,changeLoanUmbrella,SHARED_UMBRELLA_KEY} from './lost-room.mjs';

import {HOME,inHome} from './home-room.mjs';
import {UMBRELLA_STORY_KEY,UMBRELLA_CARD_KEY,UMBRELLA_CARD,umbrellaCardState,postUmbrellaCard} from './umbrella-neighbors.mjs';

export function mountLostRoom(doc,{runtime,walk,pauseOthers,closeRoutes,notice,rolePort,storage=localStorage}){
 if(!runtime.status().lostRoom)return null;
 const add=(selector,id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;doc.querySelector(selector).append(b);return b;
 };
 const route=add('.routeButtons','lostRoute',LOST_TITLE);
 const move=add('.chapterControls','lostStep','走进招领角');
 const exit=add('.chapterControls','lostExit','走回大厅');
 const leavePair=add('.chapterControls','lostExitPartner','请同伴也出来');
 const loan=add('.chapterControls','westLoanUmbrella','借一把公用雨伞');
 const cardButton=add('.chapterControls','westUmbrellaNotice','贴上借伞便笺');
 const cardCaption=doc.createElement('span');cardCaption.id='westUmbrellaCaption';cardCaption.setAttribute('role','status');
 cardCaption.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
 cardButton.after(cardCaption);
 const cardStyle=doc.createElement('style');
 cardStyle.textContent='body[data-west-umbrella-notice-focus="true"] #speechDock{visibility:hidden}';
 doc.head.append(cardStyle);
 const hook=add('.chapterControls','homeLoanUmbrella','把雨伞挂在门边');
 const useUmb=add('.chapterControls','westOpenUmbrella','撑开借来的伞');
 const shareUmb=add('.chapterControls','westShareUmbrella','把伞往同伴那边偏');
 const cancel=add('.chapterControls','lostCancel','结束招领');
 const cancelHelp=add('.chapterControls','lostHelpCancel','取消请同伴帮忙');
 const reread=add('.chapterControls','lostReadTag','再看挂牌');
 const labelMode=add('.chapterControls','lostLabelMode','显示符号文字');
 const keys=LOST_SIGNS.map((s,i)=>add('.chapterControls','lostSlot'+i,s+'格'));
 // From the aisle, increasing world X appears on the left of the cabinet.
 for(const b of [...keys].reverse())b.parentElement.append(b);
 const note=doc.createElement('p');note.id='lostMemo';doc.querySelector('#bookStory').prepend(note);
 const rainNote=doc.createElement('p');rainNote.id='sharedUmbrellaMemo';doc.querySelector('#bookStory').prepend(rainNote);
 let borrowed=false,parked=false,sharedSaved=false,sharedWriteAttempt=false;
 function paintRainNote(){
  rainNote.hidden=!sharedSaved;
  rainNote.textContent=sharedSaved?'那天街上下着细雨。西厅借来的伞偏过去一点，刚好够两个人。':'';
 }
 try{sharedSaved=storage.getItem(SHARED_UMBRELLA_KEY)==='1';}catch{}
 paintRainNote();
 try{
  const place=readUmbrellaLocation(storage.getItem(LOAN_UMBRELLA_KEY));
  borrowed=place==='carried'||place==='home';parked=place==='home';
 }catch{}
 runtime.setLoanUmbrella?.(borrowed,parked);
 let count=null,focus=false,out=false,gate=null,goal=null,point=null,invite=null,tagOnly=false,labels=false;
 try{count=readLost(storage.getItem(LOST_KEY));}catch{}
 function paint(){
  tagOnly=false;
  if(count!==null)runtime.lostCount(count);
  hudValue(note,'hidden',!count);
  hudValue(note,'textContent',count?'地铁西厅的雨伞招领：我们核对过挂牌，把 '+count+' 把伞放回了对应的格子。':'');
 }
 paint();
 let cardState=null;
 function syncCard(){
  cardState=umbrellaCardState(storage);
  runtime.setLostNotice(cardState==='posted');
 }
 syncCard();
 doc.addEventListener('wander-umbrella-neighbor-note',syncCard);
 cardButton.onclick=()=>{
  const v=runtime.snapshot(),s=runtime.status();
  if(!allowed(cardButton)||s.recovering||!s.lostReady||!(lostAt(v)&1))return;
  try{
   if(cardState==='ready'){
    if(!runtime.prepareLostNotice()||!postUmbrellaCard(storage,{view:v,foreground:!doc.hidden,ready:s.lostReady}))return;
    syncCard();
   }else if(cardState==='posted'&&runtime.lostNoticeFocused()){
    runtime.showLostNotice(false);return;
   }
   if(cardState==='posted')runtime.showLostNotice(true);
  }catch{notice('便笺没有贴上，可以在招领角再试。');}
 };
 function cancelInvite(message){
  const old=invite;invite=null;cancelHelp.hidden=true;
  if(old?.phase==='walking'&&runtime.snapshot().companion.target===LOST.points.companion.id)
   runtime.command('companion',{type:'halt'});
  if(old)runtime.lostAction('cancel');
  if(message)notice(message);
 }
 const pause=()=>{runtime.showLostNotice(false);cancelInvite();focus=out=tagOnly=labels=false;goal=point=null;runtime.lostAction('cancel');for(const b of [move,exit,leavePair,cancel,reread,labelMode,...keys])b.hidden=true;};
 const roleCurrent=turn=>invite===turn&&focus&&gate?.visible&&gate?.ticket&&gate?.chapter===4&&!doc.hidden&&
  !doc.querySelector('dialog[open]')&&!runtime.status().recovering&&rolePort.role()===turn.role;
 // A real role reply may be silent. Only offer its opaque voice receipt with
 // that line; a move choice is not a receipt for arriving at the pedal.
 function showChoice(turn,fact){
  notice(turn.words?turn.words+' · '+fact:fact);
  if(turn.words&&turn.receipt)rolePort.offerVoice?.(turn.role,turn.receipt);
 }
 async function askHelp(role,view){
  if(!rolePort.available()||!canAskLostHelp(view))return;
  const node=LOST.points.companion.id;
  const meters=runtime.routeMeters('companion',node);
  if(!Number.isFinite(meters)||meters>10){notice('踏板那边暂时走不通，先让出门口。');return;}
  const turn={phase:'asking',role,origin:view};invite=turn;refresh(gate);
  try{
   rolePort.clearVoice?.();
   const reply=await rolePort.ask(role,view,LOST_HELP);
   if(!roleCurrent(turn)){if(invite===turn)cancelInvite();return;}
   const current=runtime.snapshot(),s=runtime.status();
   if(!s.lostReady||!s.lostState.inspected||!stillLostHelp(view,current)){cancelInvite('位置变了，这次没有继续。');return;}
   turn.words=typeof reply?.speech==='string'?reply.speech.trim().slice(0,130):'';
   turn.receipt=reply?.voiceReceipt;
   // Roam requires wait and follow. Neither choice authorizes a pedal move.
   if(reply?.actionId==='wait'||reply?.actionId==='follow'){
    const action=reply.actionId;
    cancelInvite();
    if(runtime.command('companion',{type:action}))
     showChoice(turn,action==='wait'?'同伴先在原地等你。':'同伴选择跟你走，没有踩踏板。');
    else notice('这次没能切换同伴的行动。');
    refresh(gate);return;
   }
   if(reply?.actionId!=='roam0'){cancelInvite('没收到同伴明确的答复，没有让同伴过去。');return;}
   if(!(lostAt(current)&2)&&!runtime.command('companion',{type:'move',node,requireClear:true})){
    cancelInvite('同伴愿意帮忙，但踏板暂时走不到。');return;
   }
   turn.phase='walking';refresh(gate);
  }catch{if(invite===turn)cancelInvite(roleCurrent(turn)?'没等到同伴的答复，可以稍后再问。':null);}
 }
 cancelHelp.onclick=()=>{if(!cancelHelp.hidden&&!doc.hidden){cancelInvite('这次先不请同伴，随时可以再问。');refresh(gate);}};
 const allowed=b=>!doc.hidden&&gate?.visible&&gate?.ticket&&!b.hidden&&!b.disabled;
 loan.onclick=()=>{
  if(!allowed(loan)||doc.querySelector('dialog[open]'))return;
  try{
   const next=changeLoanUmbrella(storage,runtime.snapshot(),runtime.status().lostReady,borrowed?'return':'borrow');
   if(!next)return;
   borrowed=next.borrowed;parked=next.at==='home';runtime.setLoanUmbrella(borrowed,parked);
   notice(borrowed?'从招领角借了一把公用伞。走到露天的地方，下雨时就能撑开。':'公用伞还回招领角了，之前找回来的三把伞还在原格。');
   refresh(gate);
  }catch{notice('没有存住，雨伞保持原来的状态。');}
 };
 hook.onclick=()=>{
  if(!allowed(hook)||doc.querySelector('dialog[open]')||!borrowed)return;
  const s=runtime.status(),v=runtime.snapshot();
  if(!s.homeReady||s.recovering||!inHome(v.player))return;
  if(!atUmbrellaHook(v)){
   if(!walk('player',HOME.points.umbrella.id))notice('门边有点挤，先让出一小步。');
   return;
  }
  try{
   const next=changeLoanUmbrella(storage,v,s.homeReady,parked?'take':'hang');
   if(!next)return;
   parked=next.at==='home';runtime.setLoanUmbrella(true,parked);
   notice(parked?'雨伞挂在小屋门边了，出门别忘了拿。':'拿上门边的雨伞了，可以带去西厅归还。');
   refresh(gate);
  }catch{notice('这次没存住，雨伞还在原处。');}
 };
 useUmb.onclick=()=>{
  if(!allowed(useUmb)||doc.querySelector('dialog[open]')||!borrowed||parked||runtime.weatherStatus().mode!=='drizzle')return;
  const raised=runtime.toggleLoanUmbrella();
  if(!raised)notice('把伞收起来了。');
  refresh(gate);
 };
 shareUmb.onclick=()=>{
  if(!allowed(shareUmb)||doc.querySelector('dialog[open]'))return;
  runtime.toggleUmbrellaShare();
  refresh(gate);
 };
 const go=(role,n)=>{if(walk(role,n.id)){closeRoutes();return true;}notice('门口有点挤，先在大厅让出一点位置。');return false;};
 route.onclick=()=>{
  if(!allowed(route))return;
  pauseOthers();pause();focus=true;
  if(!insideLost(runtime.snapshot().player))go('player',LOST.points.player);else closeRoutes();
  refresh(gate);
 };
 const once=(action,arg)=>runtime.lostAction(action,arg);
 move.onclick=()=>{
  if(!allowed(move))return;
  const v=runtime.snapshot(),h=runtime.status().lostState,at=lostAt(v);
  if(!(at&1))go('player',LOST.points.player);
  else if(!h.inspected)once('inspect');
  else if(rolePort?.role()&&invite?.phase!=='ready'){if(!invite)askHelp(rolePort.role(),v);}
  else if(!(at&2))go('companion',LOST.points.companion);
  else once('lever');
  refresh(gate);
 };
 const canChoose=()=>focus&&!tagOnly&&!doc.hidden&&gate?.visible&&gate?.ticket&&!doc.querySelector('dialog[open]')&&runtime.status().lostState.open;
 function chooseSlot(i){
  if(!canChoose())return;
  if(once('return',i)==='wrong')notice('这格的铜牌和伞柄挂牌不同。伞还在托盘上，再看一眼。');
  refresh(gate);
 }
 keys.forEach((b,i)=>{b.onclick=()=>{if(allowed(b))chooseSlot(i);};});
 reread.onclick=()=>{if(allowed(reread)&&runtime.showLostTag(!tagOnly)){tagOnly=!tagOnly;refresh(gate);}};
 labelMode.onclick=()=>{if(allowed(labelMode)){labels=!labels;refresh(gate);}};
 cancel.onclick=()=>pause();
 exit.onclick=()=>{
  if(!allowed(exit))return;
  cancelInvite();once('cancel');
  if(go('player',LOST.points.exitPlayer))out=true;
  refresh(gate);
 };
 leavePair.onclick=()=>{if(allowed(leavePair))go('companion',LOST.points.exitCompanion);};
 function refresh(f){
  gate=f;point=goal=null;
  for(const b of [move,exit,leavePair,cancel,cancelHelp,loan,cardButton,hook,useUmb,shareUmb,reread,labelMode,...keys])hudValue(b,'hidden',true);
  hudValue(route,'hidden',!(f?.chapter===4&&f.ticket));
  if(route.hidden||doc.hidden){if(focus)pause();return;}
  const v=runtime.snapshot(),s=runtime.status(),h=s.lostState;
  if(f.visible&&count===3&&s.lostReady&&(lostAt(v)&1)){
   hudValue(loan,'hidden',false);hudValue(loan,'disabled',s.recovering===true||parked);
   hudValue(loan,'textContent',parked?'公用伞在河畔小屋':borrowed?'归还公用雨伞':'借一把公用雨伞');
  }
  if(f.visible&&borrowed&&s.homeReady&&inHome(v.player)){
   hudValue(hook,'hidden',false);hudValue(hook,'disabled',s.recovering||v.player.moving||!!v.player.target);
   hudValue(hook,'textContent',!atUmbrellaHook(v)?'走到门边的伞钩':parked?'取下门边的雨伞':'把雨伞挂在门边');
  }
  if(f.visible&&borrowed&&!parked&&runtime.weatherStatus().mode==='drizzle'&&s.umbrellaOutside){
   hudValue(useUmb,'hidden',false);hudValue(useUmb,'disabled',s.recovering===true);
   hudValue(useUmb,'textContent',s.umbrellaIntent?'收起雨伞':'撑开借来的伞');
  }
  if(cardState&&f.visible&&s.lostReady&&(lostAt(v)&1)){
   hudValue(cardButton,'hidden',false);hudValue(cardButton,'disabled',!!s.recovering);
   hudValue(cardButton,'textContent',cardState==='ready'?'贴上借伞便笺':runtime.lostNoticeFocused()?'收起便笺特写':'看墙上的借伞便笺');
  }else if(runtime.lostNoticeFocused())runtime.showLostNotice(false);
  hudValue(doc.body.dataset,'westUmbrellaNotice',runtime.lostNoticeVisible()?'posted':'hidden');
  const cardFocused=runtime.lostNoticeFocused();
  hudValue(doc.body.dataset,'westUmbrellaNoticeFocus',String(cardFocused));
  hudValue(cardCaption,'textContent',cardFocused?UMBRELLA_CARD.join('。'):'');
  const sharing=runtime.umbrellaShareStatus();
  if(f.visible&&s.umbrellaOpen&&(sharing.near||sharing.offered)){
   hudValue(shareUmb,'hidden',false);hudValue(shareUmb,'disabled',s.recovering===true);
   hudValue(shareUmb,'textContent',sharing.offered?'把伞收回自己这边':'把伞往同伴那边偏');
  }
  hudValue(doc.body.dataset,'loanUmbrella',sharing.seconds>=.22?'shared':s.umbrellaOpen?'open':parked?'home':borrowed?'packed':'none');
  hudValue(doc.body.dataset,'loanUmbrellaModel',s.umbrellaPlacement??'none');
  if(sharing.seconds===0)sharedWriteAttempt=false;
  if(f.visible&&sharing.seconds>=2.2&&!sharedSaved&&!sharedWriteAttempt){
   sharedWriteAttempt=true;
   try{
    const old=storage.getItem(SHARED_UMBRELLA_KEY);
    if(old===null)storage.setItem(SHARED_UMBRELLA_KEY,'1');
    if(old===null||old==='1'){sharedSaved=true;paintRainNote();}
   }catch{notice('两个人一起撑了伞，不过这次没存进纪念册。');}
  }
  if(!focus)return;
  if(!f.visible){tagOnly=false;cancelInvite();once('cancel');return;}
  if(invite){
   if(!roleCurrent(invite)||!s.lostReady||!(lostAt(v)&1)||
      invite.phase!=='ready'&&!h.inspected||
      invite.phase==='asking'&&!stillLostHelp(invite.origin,v))cancelInvite();
   else if(invite.phase==='walking'){
    const c=v.companion,node=LOST.points.companion.id;
    if(lostAt(v)===3){invite.phase='ready';showChoice(invite,'同伴到了踏板，可以抬柜门了。');}
    else if((c.target!==node&&!(c.node===node&&c.target===null&&c.moving))||runtime.routeBlockedSeconds('companion')>6.2)
     cancelInvite('同伴还没到踏板，这次没有继续。');
   }else if(invite.phase==='ready'&&lostAt(v)!==3)cancelInvite();
  }
  const person=insideLost(v.player),partner=insideLost(v.companion);
  if(out){
   if(!person&&!partner&&!v.player.moving&&!v.companion.moving&&v.player.target===null&&v.companion.target===null){pause();return;}
   hudValue(exit,'hidden',!person);hudValue(exit,'disabled',v.player.target===LOST.points.exitPlayer.id);
   hudValue(leavePair,'hidden',person||!partner);hudValue(leavePair,'disabled',v.companion.target===LOST.points.exitCompanion.id);
   goal='从原来的门走回站厅。已经入柜的雨伞留在原处。';return;
  }
  if(!person&&!v.player.target&&Math.hypot(v.player.x-140.8,v.player.z-19.8)>8){pause();return;}
  hudValue(cancel,'hidden',false);hudValue(exit,'hidden',!person);hudValue(exit,'disabled',!!v.player.target);
  if(count===null){goal='旧招领记录暂时无法读取，这次不会覆盖。';return;}
  if(count===3){goal=person?'三把伞都已回到对应的格子。你们可以走回站厅。':'招领已经完成，可以再进门看看。';return;}
  if(h.receipt){try{
   const n=saveLost(storage,h.receipt,v,s.lostReady);
   if(n!==null){count=n;paint();notice(n===3?'三把伞归位了。共同的招领记录已留在纪念册。':'这把伞放进了对应的格子，记录已存。');}
   else once('cancel');
  }catch{once('cancel');notice('没能保存，这把伞已经回到托盘，可以再试。');}
   return;
  }
  if(h.slot!==null){goal='挡板抬起来了，伞正在滑入格子。两个人先别走开。';return;}
  const pair=lostAt(v);
  if(!(pair&1)){
   hudValue(move,'hidden',false);hudValue(move,'disabled',!!v.player.target);
   hudValue(move,'textContent','走到失物托盘旁');goal='穿过木框门，把托盘上的伞认清再归位。';point=LOST.points.player;return;
  }
  if(!s.lostReady){goal='等站厅装好，再检查伞柄。';return;}
  if(!h.inspected){
   tagOnly=false;
   hudValue(move,'hidden',false);hudValue(move,'disabled',false);hudValue(move,'textContent',count?'看看下一把伞的挂牌':'看看伞柄挂牌');
   goal='先看伞柄的小铜牌，它跟柜子上一格的符号一样。';return;
  }
  const clue=labels?'伞柄挂牌：'+LOST_SIGNS[LOST_ORDER[count]]+'。':'';
  hudValue(labelMode,'hidden',false);hudValue(labelMode,'textContent',labels?'收起文字提示':'显示符号文字');
  if(invite?.phase==='asking'||invite?.phase==='walking'){
   hudValue(cancelHelp,'textContent',invite.phase==='asking'?'等同伴决定 · 取消':'正走向踏板 · 取消');
   hudValue(cancelHelp,'hidden',false);goal=clue+(invite.phase==='asking'?'等同伴决定要不要帮忙。':'同伴正在走向右边的踏板。');
   point=LOST.points.companion;return;
  }
  if(rolePort?.role()&&invite?.phase!=='ready'){
   hudValue(move,'hidden',false);hudValue(move,'disabled',!rolePort.available()||!canAskLostHelp(v));
   hudValue(move,'textContent','问同伴要不要帮忙');goal=clue+(move.disabled?'等同伴在附近站稳再问。':'问同伴愿不愿意去扶住柜门。');
   point=LOST.points.companion;return;
  }
  if(!(pair&2)){
   hudValue(move,'hidden',false);hudValue(move,'disabled',!!v.companion.target);hudValue(move,'textContent','请同伴到踏板旁');
   goal=clue+'请同伴到右边踏板。';point=LOST.points.companion;return;
  }
  if(!h.open){
   hudValue(move,'hidden',false);hudValue(move,'disabled',false);hudValue(move,'textContent','请同伴踩住开柜踏板');
   goal=clue+'请同伴抬开柜门。';return;
  }
  hudValue(reread,'hidden',false);hudValue(reread,'textContent',tagOnly?'回到柜子':'再看挂牌');
  if(labels&&!tagOnly)for(const b of keys){hudValue(b,'hidden',false);hudValue(b,'disabled',false);}
  goal=clue+(tagOnly?'记住铜牌的形状，再回到格子前。':'点一下柜子上图案相同的格子。');
 }
 doc.defaultView?.addEventListener('storage',e=>{
  if(e.storageArea===storage&&[null,UMBRELLA_STORY_KEY,UMBRELLA_CARD_KEY,LOST_KEY].includes(e.key))syncCard();
  if(e.storageArea===storage&&e.key===LOAN_UMBRELLA_KEY){
   const place=readUmbrellaLocation(e.newValue);
   if(place===null)return;
   const nextBorrowed=place!=='counter',nextParked=place==='home';
   if(nextBorrowed===borrowed&&nextParked===parked)return;
   borrowed=nextBorrowed;parked=nextParked;
   runtime.setLoanUmbrella?.(borrowed,parked);
   if(gate)refresh(gate);
  }
 });
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)pause();});
 return {pause,cancelInvite,refresh,goal:()=>goal,marker:()=>point,done:()=>count===3,
  pickSlot:(x,y)=>canChoose()?runtime.pickLostSlot(x,y):null,chooseSlot};
}
