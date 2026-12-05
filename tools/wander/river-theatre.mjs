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

export function createRiverTheatre(){
 let active=false,mask=0,elapsed=0,broken=false;
 function arm(next){active=next===true;mask=0;elapsed=0;broken=false;}
 function tick(view,dt){
  if(!active)return;
  mask=theatreMask(view);
  if(mask===3&&elapsed===THEATRE_TIME)return;
  if(mask!==3||!Number.isFinite(dt)||dt<0||dt>2.5){
   broken ||= elapsed>0;
   elapsed=0;
   return;
  }
  elapsed=Math.min(THEATRE_TIME,elapsed+Math.min(.20,dt));
 }
 function status(){return {active,mask,broken,ratio:elapsed/THEATRE_TIME,complete:active&&elapsed===THEATRE_TIME&&mask===3};}
 return {arm,tick,status};
}
