import {RELAY_KEY,readRelay,relayState,relayAction,relayProp} from './parcel-relay.mjs';

const steps=['在老屋门口取蓝布包','把包带到两人碰面的长街路口','让同行者接走蓝布包','到贩卖机旁，把包放到木架上','蓝布包送到了'];
const milestones=['','蓝布包已经挂在你身侧。','包已放在木架上，等同伴来取。','同伴带上了蓝布包。'];
const verbs=['取下蓝布包','把包放上接力木架','由我操作同伴取包','把包送到贩卖机旁'];
export function mountParcelRelay({doc,plan,runtime,read,hideRoutes,walk,notice}){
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
 const retry=button('再接一单',buttons,'parcelAgain'),stop=button('先逛街',buttons,'parcelPause');
 let record=readRelay(null),active=false,worldMarker=null;
 try{record=readRelay(localStorage.getItem(RELAY_KEY));}catch{}
 const state=()=>{const p=read();const loaded=runtime.status().loaded;return {view:p.view,chapter:p.side?.index,loaded,s:relayState(plan,record,p.view,{chapter:p.side?.index,loaded})};};
 function move(role,target){if(!walk(role,target.id)){notice('这会儿走不到，先往空处挪一步再试。');return false;}return true;}
 function nextWalk(s){
  if(s?.next)move(s.next,s.stage[s.next]);
 }
 route.onclick=()=>{
  const {s}=state();if(!s)return;
  active=true;hideRoutes();nextWalk(s);refresh();
 };
 next.onclick=()=>{nextWalk(state().s);refresh();};
 function commit(again=false){
  const {view,chapter,loaded,s}=state();
  if(!active||!s)return;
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
 stop.onclick=()=>{active=false;refresh();};
 function refresh(available=true,frame=null){
  const {s,chapter,loaded}=frame?{...frame,s:relayState(plan,record,frame.view,frame)}:state();
  route.hidden=!s;
  panel.hidden=!active||!s||!available;
  runtime.setRelayParcel((active||record.step>0||record.count>0)?relayProp(plan,record,chapter,loaded):null);
  doc.body.dataset.parcelStep=s?String(record.step):'unavailable';
  doc.body.dataset.parcelReady=String(!!s?.can);
  worldMarker=!panel.hidden&&s.next?s.stage[s.next]:null;
  if(panel.hidden)return;
  const text=steps[record.step]+(record.step===4?' · 已完成 '+record.count+' 单':record.step===0?' · 由你分段操作两人':'');
  if(hint.textContent!==text)hint.textContent=text;
  next.hidden=!s.next;
  next.textContent=s.next==='companion'?'让同伴走到标记处':'走到标记处';
  act.hidden=!s.can;act.textContent=verbs[record.step]??'';
  retry.hidden=record.step!==4;
 }
 return {refresh,pause(){active=false;refresh(false);},marker:()=>worldMarker,goal:()=>panel.hidden?null:'街角接力 · '+steps[record.step]+'。',
  done:()=>record.count>0};
}
