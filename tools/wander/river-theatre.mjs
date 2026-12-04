import {HOME} from './home-room.mjs';

export const THEATRE_KEY='wander-river-theatre-v1';
export const THEATRE_TIME=3;
export const THEATRE_POINTS=Object.freeze({player:HOME.points.player,companion:HOME.points.companion});

export function onTheatrePad(person,role){
 const p=THEATRE_POINTS[role];
 return !!p&&person?.target===null&&!person.moving&&Math.hypot(person.x-p.x,person.z-p.z)<=.30&&
  Math.abs(person.y-p.y)<=.12;
}
export function theatreMask(view){
 return (onTheatrePad(view?.player,'player')?1:0)|(onTheatrePad(view?.companion,'companion')?2:0);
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
