import {hudValue} from './hud-value.mjs';
import {SKIP_KEY,SKIP_PADS,skipTarget,SKIP_CHALLENGE_KEY,SKIP_CHALLENGE_ROUNDS,readSkipChallenge,saveSkipChallenge,nearSkipBank,atSkipPad,skipPair,skipCharge,readSkips,saveSkips} from './river-skips.mjs';

export function mountRiverSkips(doc,{runtime,walk,notice,prepare,storage=localStorage}){
 const where=doc.querySelector('.chapterControls'),journal=doc.createElement('p');
 doc.querySelector('#bookStory').append(journal);
 function add(id,text){
  const b=doc.createElement('button');Object.assign(b,{id,textContent:text,type:'button',hidden:true});where.append(b);return b;
 }
 const start=add('riverSkipStart','到河边打水漂'),hit=add('riverSkipHit','按住再松手'),close=add('riverSkipClose','收起石子');
 const challenge=add('riverSkipChallenge','玩双人连投'),statusLine=doc.createElement('p');
 doc.querySelector('#bookStory').append(statusLine);
 const bar=doc.createElement('div'),marker=doc.createElement('span'),meter=doc.createElement('progress');
 meter.id='riverSkipMeter';meter.max=1;bar.hidden=true;
 meter.setAttribute('aria-label','蓄力条，松手前让亮条到达目标刻度');
 Object.assign(bar.style,{position:'fixed',zIndex:'5',bottom:'max(65px,calc(env(safe-area-inset-bottom) + 62px))',
  left:'50%',transform:'translateX(-50%)',width:'min(200px,46vw)',height:'12px',pointerEvents:'none'});
 Object.assign(meter.style,{width:'100%',height:'12px',accentColor:'#f6cb83',display:'block'});
 Object.assign(marker.style,{position:'absolute',top:'-4px',height:'20px',width:'3px',
  borderRadius:'2px',background:'#fff8d5',boxShadow:'0 0 3px #251d20'});
 bar.append(meter,marker);doc.body.append(bar);
 let frame=null,active=false,held=null,raf=0,proof=[],pending=false,powerRole='player',finished=false,round=null,practicePlayed=false;
 function diary(){
  let r=null;try{r=readSkips(storage.getItem(SKIP_KEY));}catch{}
  practicePlayed=!!r?.plays;
  let series=null;try{series=readSkipChallenge(storage.getItem(SKIP_CHALLENGE_KEY));}catch{}
  statusLine.hidden=!series?.plays;
  statusLine.textContent=series?.plays?'河畔连投 · 完成 '+series.plays+' 局，最高 '+series.best+'／6。':'';
  journal.hidden=!r?.plays;
  journal.textContent=r?.plays?'河畔打水漂 · 一起玩了 '+r.plays+' 轮，最好一轮 '+r.best+'／2 投入圈。':'';
 }
 diary();
 const visible=()=>frame?.visible&&frame.chapter===4&&!doc.hidden&&!doc.querySelector('dialog[open]');
 function clearCharge(){
  held=null;
  if(raf)doc.defaultView.cancelAnimationFrame(raf);
  raf=0;
 }
 function stop(){
  clearCharge();if(active)runtime.stopRiverSkips();active=pending=finished=false;proof=[];round=null;
  hit.hidden=close.hidden=bar.hidden=true;
 }
 const words=(role)=>role==='player'?'你先投近圈。按住蓄力，亮条过半就松手。':'轮到同伴投远圈。你帮忙按住，亮条到八成左右时松手。';
 function arm(role){
  if(!runtime.armRiverSkip(role,round))return false;
  powerRole=role;meter.value=0;
  const split=skipTarget(role,round).power*100;
  meter.title='目标约 '+Math.round(split)+'%';marker.style.left='calc('+split+'% - 1px)';
  hit.textContent=round===null?'按住再松手':'第 '+(round+1)+' 轮 · '+(role==='player'?'你投':'替同伴投');
  notice(round===null?words(role):'第 '+(round+1)+' 轮，'+(role==='player'?'你投。':'换同伴，你代按。')+
   '这次让亮条到约 '+Math.round(split)+'% 再松手。');
  return true;
 }
 function enter(series=false){
  const button=series?challenge:start;
  if(!visible()||button.disabled||button.hidden)return;
  const v=runtime.snapshot(),me=atSkipPad(v.player,'player'),mate=atSkipPad(v.companion,'companion');
  if(!me||!mate){
   const who=me?'companion':'player';
   if(!walk(who,SKIP_PADS[who].id))notice('栏边有点挤，沿步道让一步再走。');
   return;
  }
  prepare();round=series?0:null;
  if(!arm('player')){round=null;return;}
  active=true;pending=finished=false;proof=[];
 }
 start.onclick=()=>enter(false);challenge.onclick=()=>enter(true);close.onclick=stop;
 const chargeClock=()=>doc.defaultView.performance.now();
 function begin(id,since=chargeClock()){
  if(!active||!visible()||hit.disabled||hit.hidden||held||!runtime.riverSkipsActive()||!skipPair(runtime.snapshot()))return false;
  held={id,since};meter.value=0;
  const draw=()=>{if(held){meter.value=skipCharge(chargeClock()-held.since);raf=doc.defaultView.requestAnimationFrame(draw);}};
  raf=doc.defaultView.requestAnimationFrame(draw);return true;
 }
 function release(id,until=chargeClock()){
  if(!held||held.id!==id)return;
  const power=skipCharge(until-held.since);clearCharge();meter.value=power;
  if(!active||!visible()||!runtime.throwRiverSkip(powerRole,power))return;
  pending=true;
 }
 hit.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!begin(e.pointerId,e.timeStamp))return;
  hit.setPointerCapture?.(e.pointerId);e.preventDefault();
 });
 hit.addEventListener('pointerup',e=>{release(e.pointerId,e.timeStamp);e.preventDefault();});
 hit.addEventListener('pointercancel',clearCharge);
 hit.addEventListener('lostpointercapture',clearCharge);
 hit.addEventListener('keydown',e=>{
  if(e.key!==' '&&e.key!=='Enter')return;
  if(!e.repeat)begin('key',e.timeStamp);e.preventDefault();
 });
 hit.addEventListener('keyup',e=>{
  if(e.key!==' '&&e.key!=='Enter')return;
  release('key',e.timeStamp);e.preventDefault();
 });
 hit.addEventListener('blur',clearCharge);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});
 doc.defaultView.addEventListener('pagehide',stop);
 return {refresh(f){
  frame=f;
  const v=f.view,ok=visible()&&f.status.ready&&!f.status.recovering&&!f.status.teaCupBusy;
  if(active&&(!ok||!skipPair(v)||!runtime.riverSkipsActive()))stop();
  hudValue(start,'hidden',!ok||!nearSkipBank(v.player)||active&&!finished);
  hudValue(hit,'hidden',!active||finished);hudValue(bar,'hidden',hit.hidden);hudValue(close,'hidden',!active);
  hudValue(start,'textContent',finished?(round===null?'再练一轮':'回到两投练习'):!atSkipPad(v.player,'player')?'到河边打水漂':
   atSkipPad(v.companion,'companion')?'一起打水漂':'请同伴到栏杆边');
  hudValue(start,'disabled',!!v.player.target||v.player.moving||atSkipPad(v.player,'player')&&
   (!nearSkipBank(v.companion,10)||!!v.companion.target||v.companion.moving));
  hudValue(challenge,'hidden',!ok||!practicePlayed||!skipPair(v)||active&&!finished);
  hudValue(challenge,'disabled',!skipPair(v));
  hudValue(challenge,'textContent',finished&&round!==null?'再来一局连投':'玩双人连投');
  hudValue(hit,'disabled',pending);
  if(!active||!pending)return;
  const receipt=runtime.riverSkipResult();
  if(!receipt)return;
  proof.push(receipt);pending=false;
  if(proof.length%2===1){
   if(!arm('companion'))stop();
   else if(round===null)notice((receipt.hit?'近圈投中啦。':'这次离近圈差一点。')+words('companion'));
   return;
  }
  if(round!==null&&round<SKIP_CHALLENGE_ROUNDS-1){round++;if(!arm('player'))stop();return;}
  finished=true;
  try{
   const r=round===null?saveSkips(storage,proof):saveSkipChallenge(storage,proof);
   const total=round===null?2:SKIP_CHALLENGE_ROUNDS*2;
   if(r){diary();notice('投中 '+r.last+'／'+total+'。最高纪录：'+r.best+'／'+total+'。');}
   else notice('这一轮结束，但旧纪录没有改。');
  }catch{notice('这一轮没能存进去，旧纪录没有改。');}
 },active:()=>active,stop};
}
