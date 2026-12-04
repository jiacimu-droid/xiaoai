import {createWalkSurface} from './world-core.mjs';
import {mailPlan} from './street-mail.mjs';
import {stopPlan} from './street-stop.mjs';
export const RELAY_KEY='wander-parcel-relay-v1';
const CARRY=['','player','','companion',''];
const WAIT_ID='parcel_handoff_wait';
const empty=Object.freeze({version:1,step:0,count:0});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function relayPlan(config){
 const mail=mailPlan(config),stop=stopPlan(config),layout=config?.layout;
 if(!mail||!stop)return null;
 const station=id=>layout.nodes.find(n=>n.id===id);
 const left=station('newstreet_16'),right=station('newstreet_17');
 if(!left||!right||distance(left,right)<2||distance(left,right)>2.8)return null;
 const {allowed,clearLine}=createWalkSurface(layout.terrain);
 if(!clearLine(left,right))return null;
 // The original sidewalk mesh was ray-tested at the center and all four
 // corners; its flat surface is 3 cm below the avatar navigation plane.
 const floor=(x,z,a)=>allowed(x,z)&&Math.abs(a.y-.1696)<.004?{x,y:a.y-.03,z}:null;
 const props=[floor(mail.player.x-.42,mail.player.z+.53,mail.player),floor((left.x+right.x)/2,(left.z+right.z)/2+.45,left),
  floor(stop.partner.x+.57,stop.partner.z+.42,stop.partner)];
 if(props.some(p=>!p)||distance(mail.player,left)<4||distance(right,stop.partner)<4)return null;
 // The original lane is one-way in the graph, not in the geometry. The
 // ray-checked turnout gives a parked player room to let the companion pass.
 const parked={id:WAIT_ID,x:left.x,y:left.y,z:left.z-1.26};
 const turnout=Math.abs(left.x-51.52)<.03&&Math.abs(left.z-13.44)<.03&&
   allowed(parked.x,parked.z)&&clearLine(left,parked)&&clearLine(parked,left)?parked:null;
 return {props,turnout,stages:[{player:mail.player,check:['courtyard_mail','new_street_facades']},
  {player:left,companion:right,check:['new_street_surface']},
  {player:left,companion:right,check:['new_street_surface']},
  {player:stop.player,companion:stop.partner,check:['vending_stop','new_street_facades']}]};
}
export function relayLayout(layout,plan){
 const turnout=plan?.turnout,station=plan?.stages[1]?.player;
 if(!turnout||!station||layout.nodes.some(n=>n.id===turnout.id))return layout;
 return {...layout,nodes:[...layout.nodes,turnout],edges:[...layout.edges,[station.id,turnout.id]]};
}
export function readRelay(raw){
 let r;try{r=JSON.parse(raw||'null');}catch{return empty;}
 return r?.version===1&&Number.isInteger(r.step)&&r.step>=0&&r.step<=4&&Number.isSafeInteger(r.count)&&r.count>=0&&
  r.count<=99999&&(r.step!==4||r.count>0)?{version:1,step:r.step,count:r.count}:empty;
}
export function relayState(plan,record,view,{chapter,loaded=[]}){
 if(chapter!==4||!plan||!view?.player||!view.companion)return null;
 const stage=plan.stages[record.step],target=(role)=>stage?.[role];
 const at=(role)=>!target(role)||(!view[role].moving&&view[role].target===null&&distance(view[role],target(role))<=.55);
 let next=stage&&(record.step===3&&!at('companion')?'companion':!at('player')?'player':!at('companion')?'companion':null);
 let point=next?stage[next]:null,yielding=false;
 if((record.step===1||record.step===2)&&plan.turnout&&!at('companion')){
  const p=view.player,c=view.companion;
  // Send the eastern stop ahead. Resume a legacy save where the first
  // avatar parked across the shared lane without moving either by fiat.
  yielding=p.target===plan.turnout.id||
    c.x<stage.companion.x-.55&&p.x>c.x+.42&&p.x<stage.companion.x+.75&&Math.abs(p.z-stage.player.z)<.90;
  next=yielding?'player':'companion';
  point=yielding?plan.turnout:stage.companion;
 }
 return {stage,step:record.step,count:record.count,can:!!stage&&stage.check.every(id=>loaded.includes(id))&&at('player')&&at('companion'),
  next,point,yielding,travelling:!!point&&view[next].target===point.id,ready:!!stage&&stage.check.every(id=>loaded.includes(id))};
}
export function relayAction({storage,plan,view,chapter,loaded,expected,again=false}){
 const record=readRelay(storage.getItem(RELAY_KEY));
 if(record.step!==expected)return null;
 let next;
 if(again&&record.step===4)next={version:1,step:0,count:record.count};
 else{
  if(!relayState(plan,record,view,{chapter,loaded})?.can)return null;
  next={version:1,step:record.step+1,count:Math.min(99999,record.count+(record.step===3?1:0))};
 }
 storage.setItem(RELAY_KEY,JSON.stringify(next));
 return next;
}
export function relayProp(plan,record,chapter,loaded=[]){
 if(!plan||chapter!==4)return null;
 const role=CARRY[record.step];
 if(role){
  const id=record.step===1?0:1;
  const source=loaded.includes(id===0?'courtyard_mail':'new_street_surface')?plan.props[id]:null;
  return source?{role,source}:{role};
 }
 const id=record.step===0?0:record.step===2?1:2;
 if(!loaded.includes(id===0?'courtyard_mail':id===1?'new_street_surface':'vending_stop'))return null;
 const pos=plan.props[id];
 return pos?{pos,stand:true}:null;
}
