import {hudValue} from './hud-value.mjs';
import {ERRAND_KEY,changePlates,platesState,readPlates} from './street-errand.mjs';
export function mountStreetErrand(doc,{plan,runtime,walk,notice,closeRoutes,pauseOthers,storage=localStorage}){
 if(!plan)return null;
 const button=(id,title,root)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;root.append(b);return b;
 };
 const route=button('platesRoute','小花丢掉的灯牌',doc.querySelector('.routeButtons')),
  primary=button('platesPrimary','听小花说灯牌的事',doc.querySelector('.chapterControls')),
  take=button('platesTextTake','捡起灯牌（按钮）',doc.querySelector('.chapterControls')),
  close=button('platesClose','抬头',doc.querySelector('.chapterControls')),
  partner=button('platesPartner','请伙伴去捡另一块',doc.querySelector('.chapterControls'));
 const memoir=doc.createElement('p');memoir.textContent='老街的一盏暖灯：我们一人找回一块灯牌，把它们装回小花的街坊木牌。';
 memoir.hidden=true;doc.querySelector('#bookStory').prepend(memoir);
 let frame=null,focus=false,record=readPlates(null),hint=null,guide=null;
 try{record=readPlates(storage.getItem(ERRAND_KEY));}catch{}
 runtime.setStreetPlates(record);memoir.hidden=record.phase!=='done';
 const context=(s)=>({chapter:frame?.chapter,loaded:s.loaded,residents:s.residents});
 function fresh(){
  const status=runtime.status(),view=runtime.snapshot();
  return platesState(plan,record,view,context(status));
 }
 function move(role,dest){
  if(walk(role,dest.id)){closeRoutes();return true;}
  notice('还走不到那个位置，先让一让再试。');return false;
 }
 function commit(action,text){
  try{
   const status=runtime.status(),next=changePlates(storage,action,plan,runtime.snapshot(),context(status));
   if(!next)return false;
   record=next;
   runtime.setStreetPlates(record);memoir.hidden=record.phase!=='done';
   notice(text);if(record.phase==='done')focus=false;
   return true;
  }catch{notice('这次没存住，灯牌还在原处。');return false;}
 }
 function show(){
  const visible=frame?.visible&&frame.chapter===4, status=frame?.status,
   state=visible&&platesState(plan,record,frame.view,context(status));
  hudValue(route,'hidden',!visible);hudValue(primary,'hidden',true);hudValue(partner,'hidden',true);hudValue(take,'hidden',true);hudValue(close,'hidden',true);hint=null;guide=null;
  if(!visible||!state?.yourSpot)runtime.closePlateLens();
  if(!state)return;
  const p=frame.view.player, anchor=plan.playerReturn,near=Math.hypot(p.x-anchor.x,p.z-anchor.z)<12;
  if(record.phase==='new'){
   if(state.canStart){hudValue(primary,'hidden',false);hudValue(primary,'textContent','听小花说灯牌的事');}
   if(focus){guide=state.here?null:anchor;hint='先去老街找小花，听听她遇到了什么事。';}
  }else if(record.phase==='search'&&(focus||near)){
   hudValue(primary,'hidden',false);
   if(record.mask===3){
    hudValue(primary,'textContent',state.canFinish?'还给小花两块灯牌':state.here?'等伙伴回小花身边':'带两块灯牌回小花身边');
    hudValue(primary,'disabled',state.here&&!state.canFinish);
    hudValue(partner,'hidden',!state.canCallReturn);hudValue(partner,'textContent','请伙伴也回小花身边');
    hint=state.canFinish?'两个人都到了，把灯牌装回街坊的木牌。':
     !state.here?'先回小花身边，把路口让出来。':'现在让伙伴走过来，在小花身边会合。';
    guide=!state.here?anchor:!state.otherHome?plan.partnerReturn:null;
   }else{
    hudValue(primary,'hidden',Boolean(record.mask&1));hudValue(primary,'disabled',false);
    const looking=state.yourSpot&&runtime.streetPlateFocus();
    if(looking){hudValue(primary,'hidden',true);hudValue(take,'hidden',false);hudValue(close,'hidden',false);}
    hudValue(primary,'textContent',state.yourSpot?'低头看看灯牌':'去找暖色灯牌');
    hudValue(partner,'hidden',Boolean(record.mask&2));
    hudValue(partner,'textContent',state.otherSpot?'请伙伴捡起青色灯牌':'请伙伴去找青色灯牌');
    hint=looking?'就在脚边，点暖色灯牌把它捡起来。':'暖色牌在老街左边，青色牌在另一侧。你们一人去取一块。';
    guide=looking?null:!(record.mask&1)?plan.playerPick:plan.partnerPick;
   }
  }else if(record.phase==='done'&&focus){
   hint='两块灯牌已经装回小花的木牌上。';guide=state.here?null:anchor;
  }
  if(record.phase==='new')hudValue(primary,'disabled',false);
  if(!focus){hint=null;guide=null;}
  hudValue(doc.body.dataset,'streetPlates',record.phase+':'+record.mask);
 }
 route.onclick=()=>{
  if(route.hidden||doc.hidden)return;
  pauseOthers();runtime.closePlateLens();focus=true;
  const target=record.phase==='search'&&!(record.mask&1)?plan.playerPick:plan.playerReturn;
  move('player',target);show();
 };
 primary.onclick=()=>{
  if(primary.hidden||primary.disabled||doc.hidden||!frame?.visible)return;
  const s=fresh();if(!s)return;
  pauseOthers();focus=true;
  if(record.phase==='new')commit('start','小花：风把两块灯牌吹掉了。你们一人找一块，回来帮我装上，好不好？');
  else if(record.mask===3){
   if(s.canFinish)commit('finish','小花：两块都回来了。谢谢你们，今晚这盏灯又能亮起来了。');
   else if(!s.here)move('player',plan.playerReturn);
  }else if(!(record.mask&1)){
   if(s.yourSpot)runtime.focusStreetPlate();else move('player',plan.playerPick);
  }
  show();
 };
 partner.onclick=()=>{
  if(partner.hidden||doc.hidden||!frame?.visible)return;
  const s=fresh();if(!s||record.phase!=='search')return;
  pauseOthers();runtime.closePlateLens();focus=true;
  if(record.mask===3){if(s.canCallReturn)move('companion',plan.partnerReturn);}
  else if(!(record.mask&2)){
   if(s.otherSpot)commit('take-companion','伙伴捡到了青色灯牌。');else move('companion',plan.partnerPick);
  }
  show();
 };
 function canTake(){
  return !doc.hidden&&!doc.querySelector('dialog[open]')&&frame?.visible&&runtime.streetPlateFocus()&&
   record.phase==='search'&&!(record.mask&1)&&fresh()?.yourSpot;
 }
 function pickup(){
  if(!canTake())return false;
  pauseOthers();const accepted=commit('take-player','你捡到了暖色灯牌。');show();return accepted;
 }
 take.onclick=()=>{if(!take.hidden)pickup();};
 close.onclick=()=>{runtime.closePlateLens();show();if(!primary.hidden)primary.focus({preventScroll:true});};
 const pick=(x,y)=>!!canTake()&&runtime.pickStreetPlate(x,y);
 return {pick,warmTap(x,y){if(pick(x,y))return pickup();return false;},refresh(f){frame=f;show();},done:()=>record.phase==='done',marker:()=>guide,goal:()=>hint,
  pause(){focus=false;runtime.closePlateLens();show();}};
}
