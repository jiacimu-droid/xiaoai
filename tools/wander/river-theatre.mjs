import {HOME} from './home-room.mjs';

export const THEATRE_KEY='wander-river-theatre-v1';
export const THEATRE_PHOTO_KEY='wander-river-theatre-photo-v1';
export const THEATRE_TIME=3;
export const THEATRE_POINTS=Object.freeze({player:HOME.points.player,companion:HOME.points.companion});
export const THEATRE_INVITATION=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不参加纸船剧场'}),
 Object.freeze({id:'follow',label:'只想继续散步，这次不参加纸船剧场'}),
 Object.freeze({id:'roam0',label:'愿意和玩家合作：走到河畔小屋的青色踏板并站稳，一起等纸船穿过小河'}),
]);

export function onTheatrePad(person,role){
 const p=THEATRE_POINTS[role];
 return !!p&&person?.target===null&&!person.moving&&Math.hypot(person.x-p.x,person.z-p.z)<=.30&&
  Math.abs(person.y-p.y)<=.12;
}
export function theatreMask(view){
 return (onTheatrePad(view?.player,'player')?1:0)|(onTheatrePad(view?.companion,'companion')?2:0);
}
export function theatrePhotoFrame(view,status){
 if(!status?.ready||status.recovering||!status.homeReady||status.theatre?.complete!==true||theatreMask(view)!==3)return null;
 // Frame the actual miniature from inside the room without foreground actors.
 return {eye:{x:-41.78,y:1.81,z:10.72},aim:{x:-41.78,y:1.62,z:12.30},stillLife:true};
}
const footStill=p=>!!p&&typeof p.node==='string'&&[p.x,p.y,p.z].every(Number.isFinite)&&!p.moving&&p.target===null;
const unchanged=(a,b)=>footStill(a)&&footStill(b)&&a.node===b.node&&
 Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.12;
export function canInviteTheatre(view,meters){
 return onTheatrePad(view?.player,'player')&&footStill(view?.companion)&&
  !onTheatrePad(view.companion,'companion')&&Number.isFinite(meters)&&meters>=0;
}
export function theatreInvitationDecision(ticket,view,role,reply,meters){
 if(!ticket||!role||ticket.role!==role||!canInviteTheatre(view,meters)||
    !unchanged(ticket.view.player,view.player)||!unchanged(ticket.view.companion,view.companion))return 'stale';
 if(reply?.actionId==='wait'||reply?.actionId==='follow')return 'declined';
 return reply?.actionId==='roam0'?'accept':'unknown';
}
export function theatreReceipt(raw){
 try{return typeof raw==='string'&&raw.length<48&&JSON.parse(raw)?.riverTheatre===1;}catch{return false;}
}

export const THEATRE_WIND_KEY='wander-river-theatre-wind-v1';
const legs=Object.freeze([
 Object.freeze({sail:'low',seconds:1.25,description:'迎风 · 收低帆'}),
 Object.freeze({sail:'high',seconds:1.10,description:'顺风 · 升满帆'}),
 Object.freeze({sail:'low',seconds:1.25,description:'过急弯 · 收低帆'}),
]);
const total=legs.reduce((n,x)=>n+x.seconds,0);
export function readTheatreWind(raw){
 if(typeof raw!=='string'||raw.length>90)return null;
 try{
  const s=JSON.parse(raw);
  return s?.version===1&&Number.isInteger(s.mistakes)&&s.mistakes>=0&&s.mistakes<=1000?
   {version:1,mistakes:s.mistakes}:null;
 }catch{return null;}
}
export function saveTheatreWind(storage,state,view){
 if(state?.mode!=='wind'||!state.complete||theatreMask(view)!==3||
  !Number.isInteger(state.mistakes)||state.mistakes<0||state.mistakes>1000)return null;
 const best=readTheatreWind(storage.getItem(THEATRE_WIND_KEY));
 if(best&&best.mistakes<=state.mistakes)return best;
 const next={version:1,mistakes:state.mistakes};storage.setItem(THEATRE_WIND_KEY,JSON.stringify(next));return next;
}

export function createRiverTheatre(){
 let active=false,mask=0,elapsed=0,broken=false,mode='story',leg=0,legTime=0,sail='none',mistakes=0,warning=false;
 function arm(next,kind){
  active=next===true;mask=0;elapsed=0;broken=false;
  mode=active&&kind==='wind'?'wind':'story';leg=legTime=mistakes=0;sail='none';warning=false;
 }
 function trim(value,view){
  if(!active||mode!=='wind'||!legs[leg]||mask!==3||theatreMask(view)!==3||
     !['low','high'].includes(value)||value===sail)return false;
  sail=value;warning=value!==legs[leg].sail;
  if(warning)mistakes=Math.min(1000,mistakes+1);
  return true;
 }
 function tick(view,dt){
  if(!active)return;
  mask=theatreMask(view);
  if(mask!==3||!Number.isFinite(dt)||dt<0||dt>2.5){
   const wasRunning=elapsed>0||leg>0||sail!=='none';
   broken ||= wasRunning;elapsed=leg=legTime=mistakes=0;sail='none';warning=false;
   return;
  }
  if(mode==='wind'){
   const stretch=legs[leg];
   if(!stretch||sail!==stretch.sail)return;
   const step=Math.min(.2,dt,stretch.seconds-legTime);legTime+=step;elapsed+=step;
   if(legTime>=stretch.seconds-1e-5){leg++;legTime=0;warning=false;}
   return;
  }
  elapsed=Math.min(THEATRE_TIME,elapsed+Math.min(.20,dt));
 }
 function status(){
  const complete=active&&mask===3&&(mode==='wind'?leg===legs.length:elapsed===THEATRE_TIME);
  const base={active,mask,broken,ratio:complete?1:elapsed/(mode==='wind'?total:THEATRE_TIME),complete};
  return mode==='wind'?{...base,mode,leg,sail,mistakes,warning,cue:legs[leg]?.description??null}:base;
 }
 return {arm,trim,tick,status};
}
