import {insideLost,lostAt,LOST,LOST_TITLE,LOST_SIGNS,LOST_ORDER,LOST_KEY,readLost,saveLost} from './lost-room.mjs';

export function mountLostRoom(doc,{runtime,walk,pauseOthers,closeRoutes,notice,storage=localStorage}){
 if(!runtime.status().lostRoom)return null;
 const add=(selector,id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;doc.querySelector(selector).append(b);return b;
 };
 const route=add('.routeButtons','lostRoute',LOST_TITLE);
 const move=add('.chapterControls','lostStep','走进招领角');
 const exit=add('.chapterControls','lostExit','走回大厅');
 const leavePair=add('.chapterControls','lostExitPartner','请同伴也出来');
 const cancel=add('.chapterControls','lostCancel','结束招领');
 const keys=LOST_SIGNS.map((s,i)=>add('.chapterControls','lostSlot'+i,s+'格'));
 // From the aisle, increasing world X appears on the left of the cabinet.
 for(const b of [...keys].reverse())b.parentElement.append(b);
 const note=doc.createElement('p');note.id='lostMemo';doc.querySelector('#bookStory').prepend(note);
 let count=null,focus=false,out=false,gate=null,goal=null,point=null;
 try{count=readLost(storage.getItem(LOST_KEY));}catch{}
 function paint(){
  if(count!==null)runtime.lostCount(count);
  note.hidden=!count;
  note.textContent=count?'地铁西厅的雨伞招领：我们核对过挂牌，把 '+count+' 把伞放回了对应的格子。':'';
 }
 paint();
 const pause=()=>{focus=out=false;goal=point=null;runtime.lostAction('cancel');for(const b of [move,exit,leavePair,cancel,...keys])b.hidden=true;};
 const allowed=b=>!doc.hidden&&gate?.visible&&gate?.ticket&&!b.hidden&&!b.disabled;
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
  else if(!(at&2))go('companion',LOST.points.companion);
  else once('lever');
  refresh(gate);
 };
 keys.forEach((b,i)=>{b.onclick=()=>{
  if(!allowed(b))return;
  if(once('return',i)==='wrong')notice('这格的铜牌和伞柄挂牌不同。伞还在托盘上，再看一眼。');
  refresh(gate);
 };});
 cancel.onclick=()=>pause();
 exit.onclick=()=>{
  if(!allowed(exit))return;
  once('cancel');
  if(go('player',LOST.points.exitPlayer))out=true;
  refresh(gate);
 };
 leavePair.onclick=()=>{if(allowed(leavePair))go('companion',LOST.points.exitCompanion);};
 function refresh(f){
  gate=f;point=goal=null;
  for(const b of [move,exit,leavePair,cancel,...keys])b.hidden=true;
  route.hidden=!(f?.chapter===4&&f.ticket);
  if(route.hidden||doc.hidden){if(focus)pause();return;}
  if(!focus)return;
  const v=runtime.snapshot(),s=runtime.status(),h=s.lostState;
  if(!f.visible){once('cancel');return;}
  const person=insideLost(v.player),partner=insideLost(v.companion);
  if(out){
   if(!person&&!partner&&!v.player.moving&&!v.companion.moving&&v.player.target===null&&v.companion.target===null){pause();return;}
   exit.hidden=!person;exit.disabled=v.player.target===LOST.points.exitPlayer.id;
   leavePair.hidden=person||!partner;leavePair.disabled=v.companion.target===LOST.points.exitCompanion.id;
   goal='从原来的门走回站厅。已经入柜的雨伞留在原处。';return;
  }
  if(!person&&!v.player.target&&Math.hypot(v.player.x-140.8,v.player.z-19.8)>8){pause();return;}
  cancel.hidden=false;exit.hidden=!person;exit.disabled=!!v.player.target;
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
   move.hidden=false;move.disabled=!!v.player.target;
   move.textContent='走到失物托盘旁';goal='穿过木框门，把托盘上的伞认清再归位。';point=LOST.points.player;return;
  }
  if(!s.lostReady){goal='等站厅装好，再检查伞柄。';return;}
  if(!h.inspected){
   move.hidden=false;move.disabled=false;move.textContent=count?'看看下一把伞的挂牌':'看看伞柄挂牌';
   goal='先看伞柄的小铜牌，它跟柜子上一格的符号一样。';return;
  }
  const clue='伞柄挂牌：'+LOST_SIGNS[LOST_ORDER[count]]+'。';
  if(!(pair&2)){
   move.hidden=false;move.disabled=!!v.companion.target;move.textContent='请同伴到踏板旁';
   goal=clue+'请同伴到右边踏板。';point=LOST.points.companion;return;
  }
  if(!h.open){
   move.hidden=false;move.disabled=false;move.textContent='请同伴踩住开柜踏板';
   goal=clue+'请同伴抬开柜门。';return;
  }
  for(const b of keys){b.hidden=false;b.disabled=false;}
  goal=clue+'对照柜门，选相同的格子。';
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)pause();});
 return {pause,refresh,goal:()=>goal,marker:()=>point,done:()=>count===3};
}
