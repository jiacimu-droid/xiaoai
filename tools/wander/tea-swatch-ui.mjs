import {SWATCH_KEY,SWATCHES,readSwatch,storeSwatch,swatchUnlocked,swatchView} from './tea-swatch.mjs';

export function mountTeaSwatch(doc,{runtime,tea,layby,walk,closeRoutes,pauseOthers,notice,storage=localStorage,unlocked=()=>swatchUnlocked(storage)}){
 if(!tea)return null;
 function add(tag,parent,id,text){
  const e=doc.createElement(tag);if(tag==='button'){e.type='button';e.hidden=true;}if(id)e.id=id;
  if(text)e.textContent=text;doc.querySelector(parent).append(e);return e;
 }
 const route=add('button','.routeButtons','swatchRoute','试拍续篇 · 茶间样片');
 const step=add('button','.chapterControls','swatchStep','走进西边茶间');
 const lamp=add('button','.chapterControls','swatchLamp','换灯试拍');
 const shoot=add('button','.chapterControls','swatchShoot','拍下服装细节');
 const quit=add('button','.chapterControls','swatchQuit','退出试拍');
 const exit=add('button','.chapterControls','swatchExit','走回街上');
 const partnerExit=add('button','.chapterControls','swatchPartnerExit','请同伴走回街上');
 const note=add('p','#bookStory','swatchNote');
 const thumb=add('img','#bookStory','swatchThumb');thumb.width=270;thumb.height=152;
 thumb.style.maxWidth='100%';thumb.style.height='auto';thumb.alt='两个人在茶间拍下的服装样片';
 let thumbUrl=null,saved=null,frame=null,active=false,side='left',lens=false,busy=null,going=false,leaving=false,detouring=false,goal=null,marker=null,compared=0;
 try{saved=readSwatch(storage.getItem(SWATCH_KEY));}catch{}
 function show(){
  note.hidden=thumb.hidden=!saved;
  if(saved){note.textContent='试拍只剩二十分钟 · 茶间服装样片：'+SWATCHES[saved.side].label+'，只拍布料、缝线和扣子。';
   const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(saved.jpeg),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
   if(thumbUrl)URL.revokeObjectURL(thumbUrl);
   thumb.src=thumbUrl=url;}
 }
 show();
 const live=()=>swatchView(tea,runtime.snapshot(),frame?.chapter,runtime.status());
 const partnerIn=()=>{const p=runtime.snapshot().companion,[x,X,z,Z]=tea.interior;return p.x>=x&&p.x<=X&&p.z>=z&&p.z<=Z;};
 function canMakeRoom(v){
  if(!layby||v?.player||detouring)return false;
  const {player,companion:c}=runtime.snapshot(),b=tea.partnerExit;
  if(player.target===tea.player.id)return false;
  return c.target===null&&!c.moving&&Math.hypot(c.x-b.x,c.z-b.z)<.40&&
   runtime.routeMeters('player',tea.player.id)===null&&runtime.routeMeters('companion',layby.id)!==null;
 }
 const clearLens=()=>{lens=false;busy=null;runtime.swatchPreview(null);};
 function pause(){
  active=going=leaving=detouring=false;compared=0;goal=marker=null;clearLens();
  for(const button of [step,lamp,shoot,quit,exit,partnerExit])button.hidden=true;
 }
 function move(role,node){
  if(walk(role,node.id)){closeRoutes();return true;}
  notice('门口还走不通，挪开一点再试。');return false;
 }
 function refresh(next){
  frame=next;goal=marker=null;route.hidden=!(next?.chapter===4&&unlocked());
  for(const b of [step,lamp,shoot,quit,exit,partnerExit])b.hidden=true;
  if(route.hidden||doc.hidden){if(active)pause();return;}
  if(!active)return;
  const v=live(),p=next.view.player,c=next.view.companion;
  if(!v)return;
  if(!next.visible){clearLens();return;}
  if(leaving){
   if(!v.indoors&&!partnerIn()){if(!p.moving&&!c.moving&&p.target===null&&c.target===null)pause();return;}
   exit.hidden=!v.indoors;exit.disabled=p.target===tea.exit.id;
   partnerExit.hidden=v.indoors||!partnerIn();partnerExit.disabled=c.target===tea.partnerExit.id;
   goal='沿原来的门走出去，回到街上。';return;
  }
  if(!v.canShoot)clearLens();
  if(going&&(v.indoors||(p.target!==tea.player.id&&!p.moving)))going=false;
  if(detouring&&c.target!==layby?.id&&!c.moving){
   detouring=false;
   if(Math.hypot(c.x-layby.x,c.z-layby.z)<.45)going=move('player',tea.player);
  }
  const makeRoom=canMakeRoom(v);
  if(!v.near&&!going&&!detouring&&!makeRoom&&p.target!==tea.player.id){pause();return;}
  quit.hidden=false;exit.hidden=!v.indoors;
  exit.disabled=false;
  step.disabled=false;
  if(detouring){goal='同伴先沿路退到院门旁的空位，不用挤过去。';marker=layby;return;}
  if(makeRoom){step.hidden=false;step.textContent='请同伴让出院门';goal='过道很窄。让同伴先退到外侧空位，你们再进门。';marker=layby;return;}
  if(!v.player){step.hidden=false;step.textContent='走到茶桌取景位';step.disabled=p.target===tea.player.id;marker=tea.player;
   goal='试拍续篇：先从院门走进茶间，到小花安排的取景位。';return;}
  if(!v.partner){step.hidden=false;step.textContent='请同伴去灯架旁';step.disabled=c.target===tea.partner.id;marker=tea.partner;
   goal='另一侧是灯架位。等同伴走进去，再一起比两边的灯。';return;}
  if(!v.canShoot){goal=!v.ready?'等茶间加载后，再看布料。':!runtime.status().swatchReady?'这张茶桌没能装好灯架，可以先回街上。':'暂时不能取景，先结束其他动作。';return;}
  if(!lens){step.hidden=false;step.textContent='看布料样片';goal=saved?'样片已留在纪念册，也能重拍。':'不拍人。先看暖灯和冷灯各照出什么样的缝线。';return;}
  if(runtime.status().swatchSide!==side){clearLens();return;}
  if(runtime.status().swatchDrawn===side)compared|=side==='left'?1:2;
  lamp.hidden=shoot.hidden=false;lamp.disabled=!!busy;shoot.disabled=!!busy||compared!==3||runtime.status().swatchDrawn!==side;
  lamp.textContent=SWATCHES[side==='left'?'right':'left'].label;
  goal=busy?'正在把这一帧留在纪念册。':'在看：'+SWATCHES[side].label+'。'+(compared===3?'选喜欢的一版拍下来。':'换另一边看看，再决定拍哪版。');
 }
 function preview(){
  if(!live()?.canShoot||!runtime.swatchPreview(side)){clearLens();return false;}
  lens=true;return true;
 }
 route.onclick=()=>{
  if(route.hidden||doc.hidden)return;
  if(!frame?.visible)return;
  pauseOthers();pause();active=true;side='left';
  if(live()?.player)closeRoutes();
  else if(canMakeRoom(live()))closeRoutes();
  else going=move('player',tea.player);
  refresh(frame);
 };
 step.onclick=()=>{
  if(step.hidden||step.disabled||doc.hidden)return;
  const v=live();if(!v)return;
  if(canMakeRoom(v))detouring=move('companion',layby);
  else if(!v.player)going=move('player',tea.player);
  else if(!v.partner)move('companion',tea.partner);
  else preview();
  refresh(frame);
 };
 lamp.onclick=()=>{if(!lamp.hidden&&!lamp.disabled&&!doc.hidden){side=side==='left'?'right':'left';preview();refresh(frame);}};
 shoot.onclick=async()=>{
  if(shoot.hidden||shoot.disabled||doc.hidden||busy||!lens||compared!==3||!live()?.canShoot)return;
  const run={side};busy=run;refresh(frame);
  try{
   const photo=await runtime.captureSwatch(run.side);
   if(busy!==run||doc.hidden||!live()?.canShoot||runtime.status().swatchSide!==run.side)return;
   const next=storeSwatch(storage,run.side,photo?.url);
   if(!next){notice('这张没拍成，旧样片还在。可以再按一次。');return;}
   saved=next;show();clearLens();notice('真正拍下来的布料样片，已留在纪念册。');
  }catch{if(busy===run)notice('没能保存这张，旧样片还在。可以再试。');}
  finally{if(busy===run)busy=null;refresh(frame);}
 };
 quit.onclick=()=>{pause();refresh(frame);};
 exit.onclick=()=>{if(!exit.hidden&&!exit.disabled&&!doc.hidden){clearLens();if(move('player',tea.exit))leaving=true;refresh(frame);}};
 partnerExit.onclick=()=>{if(!partnerExit.hidden&&!partnerExit.disabled&&!doc.hidden&&partnerIn())move('companion',tea.partnerExit);};
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)pause();});
 doc.defaultView.addEventListener('pagehide',e=>{if(!e.persisted&&thumbUrl)URL.revokeObjectURL(thumbUrl);});
 return {refresh,pause,goal:()=>goal,marker:()=>marker,done:()=>!!saved};
}
