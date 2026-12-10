import {hudValue} from './hud-value.mjs';
import {RIVER_STARS_KEY,RIVER_STARS_TITLE,readRiverStars,riverStarStep,saveRiverStars} from './river-stars.mjs';

export function mountRiverStars(doc,{runtime,canvas,notice,storage=localStorage}){
 const controls=doc.querySelector('.chapterControls'),journal=doc.createElement('p');
 doc.querySelector('#bookStory').append(journal);
 const button=(id,text)=>{
  const b=doc.createElement('button');
  Object.assign(b,{id,textContent:text,hidden:true,type:'button'});controls.append(b);return b;
 };
 const open=button('riverStars','抬头看星星'),close=button('riverStarsClose','放下观星镜'),
  help=button('riverStarsHelp','再看线索');
 const caption=doc.createElement('p'),speech=doc.getElementById('speechDock');
 caption.id='riverStarCaption';caption.hidden=true;caption.setAttribute('role','status');
 Object.assign(caption.style,{position:'fixed',zIndex:'5',left:'50%',top:'max(6px,env(safe-area-inset-top))',
  transform:'translateX(-50%)',width:'max-content',maxWidth:'min(58vw,400px)',margin:'0',
  padding:'5px 8px',borderRadius:'8px',background:'#10162ad9',color:'#f4dda1',fontSize:'13px',
  lineHeight:'1.2',textAlign:'center',pointerEvents:'none'});
 doc.body.append(caption);
 let frame=false,active=false,step=0,pressed=null,complete=false,oldVisibility='';
 const describe=text=>{caption.textContent=text;caption.hidden=false;};
 const hint='河边有个叫「灯桥」的图案。蓝星不算，沿着离河面最近的那颗金星，往上依次点亮三颗。';
 function memo(){
  let saved=false;
  try{saved=readRiverStars(storage.getItem(RIVER_STARS_KEY));}catch{}
  journal.hidden=!saved;
  journal.textContent=saved?RIVER_STARS_TITLE+' · 第一次认出它时，我们在河畔长椅上。':'';
 }
 memo();
 function stop(){
  if(!active)return;
  runtime.stopRiverStars();active=false;pressed=null;step=0;complete=false;
  close.hidden=help.hidden=caption.hidden=true;
  if(speech)speech.style.visibility=oldVisibility;
 }
 open.onclick=()=>{
  if(open.hidden||!frame||active||doc.hidden||doc.querySelector('dialog[open]'))return;
  if(!runtime.beginRiverStars()){
   notice('等到晴朗的夜里再看。可以在「设置」里把光线调成夜灯，天气调成晴朗。');return;
  }
  active=true;open.hidden=true;close.hidden=help.hidden=false;
  if(speech){oldVisibility=speech.style.visibility;speech.style.visibility='hidden';}
  describe(hint);
 };
 close.onclick=stop;help.onclick=()=>{if(active)describe(complete?'灯桥已经连起来了，可以再看一会儿。':hint);};
 canvas.addEventListener('pointerdown',e=>{
  if(!active||!runtime.riverStarsActive())return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.button===0&&e.isPrimary)pressed={id:e.pointerId,x:e.clientX,y:e.clientY};
 },{capture:true,passive:false});
 canvas.addEventListener('pointercancel',()=>{pressed=null;});
 doc.addEventListener('pointerup',e=>{
  if(!active||!pressed||pressed.id!==e.pointerId)return;
  const start=pressed;pressed=null;
  // Ordinary buttons and swipes cannot advance the sky puzzle.
  if(e.target!==canvas||Math.hypot(e.clientX-start.x,e.clientY-start.y)>15)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(complete||doc.hidden||!frame||doc.querySelector('dialog[open]')||!runtime.canWatchStars())return;
  const token=runtime.pickRiverStar(e.clientX,e.clientY);
  if(token<0||token<step)return;
  const next=riverStarStep(step,token);
  if(next===3){
   try{
    if(!saveRiverStars(storage,next,runtime.canWatchStars()))return;
    complete=true;memo();describe('连成灯桥啦。今晚看见的星星已经收进纪念册。');
   }catch{describe('这次没能存进纪念册，最后一颗还能再点一次。');return;}
  }else if(next===0)describe('这颗不是下一颗。先从最靠近河面的那颗金星开始。');
  else describe(next===1?'第一颗亮了，再找高一点的金星。':'还差最高的那颗金星。');
  step=next;runtime.setRiverStarStep(step);
 },{capture:true,passive:false});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop();});
 doc.defaultView.addEventListener('pagehide',stop);
 return {refresh(visible){
  frame=visible;
  if(active&&(!visible||!runtime.riverStarsActive()))stop();
  hudValue(open,'hidden',!visible||active);
  hudValue(close,'hidden',hudValue(help,'hidden',!active));
 },active:()=>active,stop};
}
