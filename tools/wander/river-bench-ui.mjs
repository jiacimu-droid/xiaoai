import {hudValue} from './hud-value.mjs';
import {createRainAudio} from './street-rain-audio.mjs';
import {createRiverbankLoop,riverbankMix} from './riverbank-audio.mjs';
import {RIVER_BENCH,atBenchReady,nearRiverBench} from './river-bench.mjs';
import {RIVER_NOTE_KEY,RIVER_NOTE_TEXT,riverNoteChoices,riverNoteEnding,readRiverNote,canReadRiverNote,leaveRiverNote} from './river-note.mjs';

import {RIVER_BENCH_INVITATION,RIVER_LEAN_INVITATION,nearBenchMate,canInviteBench,resolveBenchInvite,benchInviteTravel} from './river-bench-invite.mjs';

export function mountRiverBench(doc,{runtime,walk,closeRoutes,notice,dismissNotice,rolePort,canStage,riverNoteUnlocked,storage=localStorage}){
 const make=(parent,id,label)=>{
  const button=doc.createElement('button');
  Object.assign(button,{type:'button',id,textContent:label,hidden:true});
  doc.querySelector(parent).append(button);return button;
 };
 const route=make('.routeButtons','riverBenchRoute','河畔长椅');
 const action=make('.chapterControls','riverBenchAction','走到长椅旁');
 const lean=make('.chapterControls','riverBenchLean','一起靠肩看河');
 const readNote=make('.chapterControls','riverNoteAction','看看椅背的纸条');
 const water=make('.chapterControls','riverWaterSound','听河水');
 const stream=createRainAudio({makeLoop:createRiverbankLoop,readMix:riverbankMix});
 water.setAttribute('aria-pressed','false');
 let soundEpoch=0;
 function streamScope(status=runtime.status(),player=runtime.snapshot().player){
  if(!frame?.audioVisible||!status.riverBenchOK||doc.hidden||doc.querySelector('dialog[open]'))return null;
  const scope={player};
  return riverbankMix(scope)?{...scope,active:true}:null;
 }
 function paintWater(){
  const playing=stream.playing(),label=playing?'关闭水声':stream.busy()?'水声正在启动…':'听河水';
  if(water.textContent!==label)hudValue(water,'textContent',label);
  if(water.getAttribute('aria-pressed')!==String(playing))water.setAttribute('aria-pressed',String(playing));
 }
 water.onclick=async()=>{
  if(water.hidden||!streamScope())return;
  const own=++soundEpoch;
  if(stream.busy()){stream.stop();paintWater();return;}
  const starting=stream.start(streamScope);paintWater();
  if(!await starting&&own===soundEpoch&&streamScope())notice('这次没播出水声，可以再试一次。');
  paintWater();
 };
 doc.defaultView.addEventListener('pagehide',()=>{stream.stop();paintWater();});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden){stream.stop();paintWater();}});
 const memo=doc.createElement('section');memo.id='riverNoteMemo';memo.hidden=true;
 const title=doc.createElement('h3'),quote=doc.createElement('blockquote'),receipt=doc.createElement('p');
 title.textContent='河畔纸条 · 明天见';quote.textContent='「'+RIVER_NOTE_TEXT+'」';memo.append(title,quote,receipt);
 doc.querySelector('#bookStory').append(memo);
 const card=doc.createElement('dialog');card.id='riverNoteCard';card.setAttribute('aria-label','河畔纸条');
 // Reuse the book palette without a global stylesheet or geometry changes.
 Object.assign(card.style,{maxWidth:'min(380px, 86vw)',background:'#392f30',color:'#fff2d3',border:'1px solid #ba9863',
  borderRadius:'14px',padding:'15px',boxShadow:'0 8px 40px #18151dcc'});
 const heading=doc.createElement('h2'),lines=doc.createElement('p'),buttons=doc.createElement('div');
 heading.textContent='椅背的纸条';lines.textContent='「'+RIVER_NOTE_TEXT+'」';buttons.className='bookNav';
 card.append(heading,lines,buttons);doc.body.append(card);
 let note;
 function restoreNote(){
  try{note=readRiverNote(storage.getItem(RIVER_NOTE_KEY));}catch{note=null;}
  const ending=riverNoteEnding(note?.ending);
  memo.hidden=!ending;receipt.textContent=ending?.memo??'';
  readNote.textContent=ending?'再读那张纸条':'看看椅背的纸条';
 }
 restoreNote();
 doc.defaultView.addEventListener('storage',e=>{if(e.storageArea===storage&&(e.key===RIVER_NOTE_KEY||e.key===null))restoreNote();});
 const button=(label,click)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=click;buttons.append(b);return b;};
 const choose=riverNoteChoices.map(([id,row])=>button(row.label,()=>{
  if(!card.open)return;
  try{
   if(!leaveRiverNote(storage,id,noteScene(runtime.snapshot().player))){
    card.close();restoreNote();notice('现在不能把回应留在长椅上，原来的纸条还在。');return;
   }
   restoreNote();card.close();notice(row.memo+' 纪念册记下了。');
  }catch{card.close();notice('这次没存住，长椅上的纸条没有变。');}
 }));
 button('先关上',()=>card.close());
 let frame=null,offer=null;
 const listed=()=>frame?.visible&&frame.chapter===4&&frame.status.riverBenchOK&&!frame.status.recovering&&!doc.hidden;
 const target=RIVER_BENCH.ready.companion.id;
 const canContinue=t=>offer===t&&rolePort?.role()===t.role&&listed()&&canStage?.()===true&&
  !doc.querySelector('dialog[open]')&&atBenchReady(runtime.snapshot().player,'player');
 function cancel(message){
  const t=offer;offer=null;
  if(t?.walking&&runtime.snapshot().companion.target===target)runtime.command('companion',{type:'halt'});
  if(t&&message)notice(message);
  else if(t)dismissNotice?.(t.prompt);
 }
 function sit(){
  const t=offer;offer=null;
  if(!runtime.beginRiverBench(t?.together===true))notice('这次没能坐下，两个人还站在长椅旁。');
  else if(t){
   if(t.words){
    notice(t.words);
    if(t.receipt)rolePort.offerVoice?.(t.role,t.receipt);
   }else if(t.together)dismissNotice?.(t.prompt);
   else notice(t.closeOffer?'同伴想留一点空位，和你并排坐一会儿。':'同伴已经到长椅另一侧。');
  }
 }
 async function invite(role,view,closeOffer=false){
  if(offer||!rolePort.available()||!canStage?.()||!atBenchReady(view.player,'player'))return;
  const meters=()=>atBenchReady(runtime.snapshot().companion,'companion')?0:runtime.routeMeters('companion',target);
  if(!canInviteBench(view,meters())){notice('同伴还没站到能走到长椅的位置。');return;}
  const current={role,origin:view,walking:false,closeOffer,
   prompt:closeOffer?'问同伴愿不愿意靠在一起看河…':'问同伴要不要在河边坐一会儿…'};
  offer=current;notice(current.prompt);
  try{
   const reply=await rolePort.ask(role,view,closeOffer?RIVER_LEAN_INVITATION:RIVER_BENCH_INVITATION);
   if(!canContinue(current))return;
   const now=runtime.snapshot(),choice=resolveBenchInvite(view,now,reply,meters(),closeOffer);
   const words=typeof reply?.speech==='string'?reply.speech.trim().slice(0,130):'';
   if(choice==='decline'||choice==='follow'){
    const ok=runtime.command('companion',{type:choice==='decline'?'wait':'follow'});
    cancel(ok?words||(choice==='decline'?'同伴想先留在原地。':'同伴选择跟着你走。'):'这次没能切换同伴的行动。');
    if(ok&&words&&reply.voiceReceipt)rolePort.offerVoice?.(role,reply.voiceReceipt);
    return;
   }
   if(choice!=='accept'&&choice!=='lean'){cancel('这次没收到可以执行的入座选择。');return;}
   current.together=choice==='lean';current.words=words;current.receipt=reply.voiceReceipt;
   if(atBenchReady(now.companion,'companion')){sit();return;}
   if(runtime.command('companion',{type:'move',node:target,requireClear:true})){
    current.walking=true;
    current.prompt='同伴答应了，正走到长椅另一侧。点「取消等候」可以先离开。';
    notice(current.prompt);
   }else cancel('同伴答应了，但现在走不到长椅另一侧。');
  }catch{if(canContinue(current))cancel('没能问到这次的答复，两个人都没有坐下。');}
  finally{if(offer===current&&!current.walking)cancel();}
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancel();});
 const noteScene=(player,status=runtime.status())=>({player,chapter:frame?.chapter,ready:!!status.riverBenchOK,foreground:!doc.hidden,
  seated:status.teaSeat?.site==='river'&&status.teaSeat.kind!=='idle'});
 readNote.onclick=()=>{
  if(readNote.hidden||!listed()||card.open||doc.querySelector('dialog[open]')||
     !canReadRiverNote(riverNoteUnlocked?.(),noteScene(runtime.snapshot().player)))return;
  restoreNote();
  if(!note){notice('读不到上次的记录，先不改动纸条。');return;}
  lines.textContent='「'+RIVER_NOTE_TEXT+'」'+(note.ending?' '+riverNoteEnding(note.ending).memo:'');
  choose.forEach(b=>{b.hidden=!!note.ending;});
  card.showModal();
 };
 const send=(role)=>{
  if(!walk(role,RIVER_BENCH.ready[role].id)){notice('长椅边现在走不过去，先让一步。');return false;}
  closeRoutes();return true;
 };
 route.onclick=()=>{if(listed()&&!route.hidden)send('player');};
 action.onclick=()=>{
  if(!listed()||action.hidden||action.disabled)return;
  if(offer){cancel('已取消这次等候，稍后还可以再问。');return;}
  const view=runtime.snapshot(),{player,companion}=view;
  if(!nearRiverBench(player))return;
  if(!atBenchReady(player,'player'))send('player');
  else if(rolePort?.role())void invite(rolePort.role(),view);
  else if(!atBenchReady(companion,'companion')){
   if(companion.target!==null||companion.moving||!nearBenchMate(companion))return;
   send('companion');
  }else sit();
 };
 lean.onclick=()=>{
  if(!listed()||offer||lean.hidden||lean.disabled||doc.querySelector('dialog[open]'))return;
  const role=rolePort?.role();
  if(role)void invite(role,runtime.snapshot(),true);
 };
 return {cancel,refresh(f){
  frame=f;
  const audible=f.audioVisible&&!doc.hidden&&f.status.riverBenchOK&&riverbankMix({player:f.view.player})!==null;
  if(stream.busy()){
   const live=streamScope(f.status,f.view.player);
   if(!live)++soundEpoch;
   stream.update(live);
  }
  const hidden=!stream.supported||!audible;
  if(water.hidden!==hidden)hudValue(water,'hidden',hidden);
  paintWater();
  const phase=f.status.teaSeat?.site==='river'?f.status.teaSeat.kind:'idle';
  hudValue(doc.body.dataset,'riverBench',phase);
  const {player,companion}=f.view,local=nearRiverBench(player);
  if(offer){
   if(phase!=='idle'||!canContinue(offer))cancel();
   else if(offer.walking){
    const progress=benchInviteTravel(f.view);
    if(progress==='arrived'){sit();hudValue(lean,'hidden',true);hudValue(action,'hidden',hudValue(route,'hidden',hudValue(readNote,'hidden',true)));return;}
    if(progress==='left'||(runtime.routeBlockedSeconds?.('companion')??0)>2.5)cancel('同伴没到长椅旁，这次没有坐下。');
   }else if(!canInviteBench(f.view,0))cancel();
  }
  hudValue(route,'hidden',!listed()||phase!=='idle');
  hudValue(readNote,'hidden',route.hidden||!canReadRiverNote(riverNoteUnlocked?.(),noteScene(player,f.status)));
  if(card.open&&!canReadRiverNote(riverNoteUnlocked?.(),noteScene(player,f.status)))card.close();
  hudValue(action,'hidden',route.hidden||!local);
  if(action.hidden){hudValue(lean,'hidden',true);return;}
  const you=atBenchReady(player,'player'),mate=atBenchReady(companion,'companion');
  const bound=!!rolePort?.role(),near=nearBenchMate(companion);
  hudValue(action,'disabled',!offer&&(player.moving||player.target!==null||you&&(!near||companion.moving||companion.target!==null||
   bound&&(!rolePort.available()||!canStage?.()))));
  hudValue(lean,'hidden',!bound||!you||!!offer);
  if(!lean.hidden)hudValue(lean,'disabled',action.disabled);
  hudValue(action,'textContent',offer?(offer.walking?'取消等候':'取消邀请'):
   !you?'走到长椅旁':!near?'同伴还没走到附近':bound?'问同伴要不要坐一会儿':mate?'并排坐下':'手动让同伴到长椅另一侧');
 }};
}
