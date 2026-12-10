import {hudValue} from './hud-value.mjs';
import {parcelOpportunity,parcelDecision,parcelTrip} from './parcel-invite.mjs';
import {RELAY_KEY,readRelay,relayState,relayAction,relayProp} from './parcel-relay.mjs';

const steps=['在老屋门口取蓝布包','把包带到两人碰面的长街路口','让同行者接走蓝布包','到贩卖机旁，把包放到木架上','蓝布包送到了'];
const milestones=['','蓝布包已经挂在你身侧。','包已放在木架上，等同伴来取。','同伴带上了蓝布包。'];
const verbs=['取下蓝布包','把包放上接力木架','由我操作同伴取包','把包送到贩卖机旁'];
export function mountParcelRelay({doc,plan,runtime,read,hideRoutes,walk,notice,roleChoice=null}){
 if(!plan)return null;
 const $=id=>doc.getElementById(id),make=(tag,text,parent,id)=>{
  const n=doc.createElement(tag);if(id)n.id=id;if(text)n.textContent=text;
  parent.append(n);return n;
 };
 const button=(text,parent,id)=>{const b=make('button',text,parent,id);b.type='button';return b;};
 const route=button('街角接力送包',doc.querySelector('#routes .routeButtons'),'parcelRoute');
 route.hidden=true;
 make('style',`
 #parcelPanel{color:#f3e4c2;background:#253644ed;border:1px solid #b4976f;border-radius:9px;padding:6px 7px;max-width:min(310px,52vw);text-align:right}
 #parcelPanel p{margin:0 0 5px;font-size:12px}#parcelPanel div{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:4px}
 #parcelPanel button{padding:5px 7px;min-height:30px}
 #parcelAct{background:#ecc582;color:#2b2419;font-weight:700}
 @media(max-height:330px){#parcelPanel{padding:4px 6px}#parcelPanel button{min-height:28px}}
 `,doc.head);
 const panel=make('section',null,doc.querySelector('.primary'),'parcelPanel');
 doc.querySelector('.primary').prepend(panel);
 panel.hidden=true;panel.setAttribute('aria-label','街角送件');
 const hint=make('p',null,panel,'parcelHint');const buttons=make('div',null,panel);
 const next=button('走到目标处',buttons,'parcelWalk'),act=button('取下蓝布包',buttons,'parcelAct');
 const ask=button('问同伴要不要接力',buttons,'parcelAsk');ask.hidden=true;
 const retry=button('再接一单',buttons,'parcelAgain'),stop=button('先逛街',buttons,'parcelPause');
 let record=readRelay(null),active=false,worldMarker=null,pending=null,trip=null,available=true;
 function interrupt(stop=true){
  pending=null;
  if(stop&&trip&&runtime.snapshot().companion.target===plan.stages[3].companion.id)
   runtime.command('companion',{type:'wait'});
  trip=null;
 }
 try{record=readRelay(localStorage.getItem(RELAY_KEY));}catch{}
 const state=()=>{const p=read();const loaded=runtime.status().loaded;return {view:p.view,chapter:p.side?.index,loaded,s:relayState(plan,record,p.view,{chapter:p.side?.index,loaded})};};
 function move(role,target){if(!walk(role,target.id)){notice('这会儿走不到，先往空处挪一步再试。');return false;}return true;}
 function nextWalk(s){
  if(s?.next&&s.point&&!s.travelling)move(s.next,s.point);
 }
 route.onclick=()=>{
  const {s}=state();if(!s)return;
  active=true;hideRoutes();nextWalk(s);refresh();
 };
 next.onclick=()=>{nextWalk(state().s);refresh();};
 function commit(again=false){
  const {view,chapter,loaded,s}=state();
  if(!active||!s||pending)return;
  try{
   const value=relayAction({storage:localStorage,plan,view,chapter,loaded,expected:record.step,again});
   if(!value)return;
   record=value;
   if(record.step===4)notice('已送达。完成 '+record.count+' 单，下次回来还能再玩。');
   else if(!again)notice(milestones[record.step]);
   if(again)nextWalk(state().s);
  }catch{notice('这次没能保存，布包仍在原处。可以重试。');}
  refresh();
 }
 act.onclick=()=>commit();retry.onclick=()=>commit(true);
 stop.onclick=()=>{interrupt();active=false;refresh();};
 ask.onclick=async()=>{
  const {view,chapter,loaded}=state(),role=roleChoice?.role();
  if(!active||!available||pending||trip||!role||doc.hidden||!parcelOpportunity(plan,record,view,{chapter,loaded}))return;
  const ticket={role,count:record.count};
  pending=ticket;refresh();
  notice('等同伴决定要不要接这个布包。');
  let answered=false;
  try{
   const reply=await roleChoice.choose(role,view);
   if(pending!==ticket)return;
   pending=null;answered=true;
   const fresh=state();
   const outcome=parcelDecision(ticket,reply,{role:roleChoice.role(),record,
    ready:parcelOpportunity(plan,record,fresh.view,fresh),foreground:active&&available&&!doc.hidden});
   if(outcome==='declined'){notice('同伴这次选择先不接，布包还在木架上。');return;}
   if(outcome==='failed'){notice('本轮没选到有效动作，布包还在木架上。');return;}
   if(outcome!=='take')return;
   const next=relayAction({storage:localStorage,plan,expected:2,...fresh});
   if(!next){notice('现场已经变了，布包没有交接。');return;}
   record=next;
   if(runtime.command('companion',{type:'move',node:plan.stages[3].companion.id})){
    trip=ticket;notice('同伴拿起布包了。等他先走，再去贩卖机旁会合。');
   }else notice('同伴已经拿起布包，但这会儿走不到，可以手动继续。');
  }catch{
   if(!answered&&pending!==ticket)return;
   if(record.step!==3)notice('这次没能交接，布包留在原处。');
   if(pending===ticket)pending=null;
  }finally{refresh();}
 };

 function refresh(visible=available,frame=null){
  available=visible;
  const {s,view,chapter,loaded}=frame?{...frame,s:relayState(plan,record,frame.view,frame)}:state();
  hudValue(route,'hidden',!s);
  if(!available||doc.hidden||!s){interrupt();}
  if(pending&&(!parcelOpportunity(plan,record,view,{chapter,loaded})||pending.role!==roleChoice?.role()))pending=null;
  let tripState=null;
  if(trip){
   tripState=parcelTrip(plan,record,view,{role:roleChoice?.role(),ticket:trip,chapter,loaded,foreground:active&&available&&!doc.hidden});
   if(tripState==='cancel')interrupt();
   if(tripState==='deliver'){
    trip=null;
    try{
     const next=relayAction({storage:localStorage,plan,view,chapter,loaded,expected:3});
     if(next){record=next;notice('同伴走到贩卖机旁，把布包放上木架了。');return refresh();}
    }catch{notice('未保存送达，布包还在同伴手上。可以手动重试。');}
   }
  }
  hudValue(panel,'hidden',!active||!s||!available);
  runtime.setRelayParcel((active||record.step>0||record.count>0)?relayProp(plan,record,chapter,loaded):null);
  hudValue(doc.body.dataset,'parcelStep',s?String(record.step):'unavailable');
  hudValue(doc.body.dataset,'parcelReady',String(!!s?.can));
  worldMarker=!panel.hidden?s.point:null;
  if(panel.hidden)return;
  const text=(s.yielding?'你先往路口边上让一步，同伴才能走过去。':steps[record.step])+(record.step===4?' · 已完成 '+record.count+' 单':record.step===0?' · 由你分段操作两人':'');
  if(hint.textContent!==text)hudValue(hint,'textContent',text);
  hudValue(next,'disabled',!!pending||tripState==='travel'||s.travelling);
  hudValue(next,'hidden',!s.next);
  hudValue(ask,'hidden',!roleChoice?.role()||!parcelOpportunity(plan,record,view,{chapter,loaded}));
  hudValue(ask,'disabled',!!pending);
  hudValue(ask,'textContent',pending?'等同伴决定…':'问同伴要不要接力');
  hudValue(next,'textContent',s.yielding?'先给同伴让路':s.next==='companion'?'让同伴先走到标记处':'走到标记处');
  hudValue(act,'disabled',!!pending);hudValue(act,'hidden',!s.can);hudValue(act,'textContent',verbs[record.step]??'');
  hudValue(retry,'hidden',record.step!==4);
 }
 return {refresh,pause(){interrupt();active=false;panel.hidden=true;worldMarker=null;},interrupt,cancelChoice(){pending=null;},marker:()=>worldMarker,goal:()=>panel.hidden?null:'街角接力 · '+steps[record.step]+'。',
  done:()=>record.count>0};
}
