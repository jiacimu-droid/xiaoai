import {createLegPose} from './leg-pose.mjs';
import {atJogPad,RIVER_JOG} from './river-jog.mjs';

// One beat moves just one foot. Coordinates are relative to the original
// planted stance. The pair can use this clip without locomotion or root drift.
const counts = [[0,.16],[1,.16],[1,0],[0,0],[1,-.16],[0,-.16],[0,0],[1,0]];
const beat=.64,lead=.38,tail=.40;
const touch=.84;
export const duetFootfalls=Object.freeze(counts.map((_,i)=>lead+beat*(i+touch)));
export const duetTimingTolerance=.185;
export function riverDuetBeat(elapsed){
 if(!Number.isFinite(elapsed)||elapsed<0)return null;
 const index=duetFootfalls.findIndex(t=>elapsed<=t+duetTimingTolerance);
 if(index<0)return null;
 const remaining=duetFootfalls[index]-elapsed;
 return {index,remaining,window:Math.abs(remaining)<=duetTimingTolerance};
}
export function makeRiverDuetRhythm(storage){
 const key='wander-river-rhythm-best-v1',max=duetFootfalls.length;
 const marked=new Map();let tried=false,finished=false;
 function best(){
  try{const value=Number(storage.getItem(key));return Number.isInteger(value)&&value>=0&&value<=max?value:0;}catch{return 0;}
 }
 return {
  reset(){marked.clear();tried=finished=false;},
  markAt(index){return marked.get(index)??'';},
  tap(elapsed){
   if(finished||!Number.isFinite(elapsed)||elapsed<0||elapsed>=duetDuration)return null;
   tried=true;
   const step=riverDuetBeat(elapsed);
   if(!step?.window)return 'outside';
   if(marked.has(step.index))return 'used';
   const mark=Math.abs(step.remaining)<=.075?'clean':'near';
   marked.set(step.index,mark);return mark;
  },
  finish(completed){
   if(finished)return null;finished=true;
   if(!completed||!tried)return null;
   const hits=marked.size,prior=best();
   if(hits>prior)try{storage.setItem(key,String(hits));}catch{}
   return {hits,max,best:Math.max(hits,prior)};
  },
 };
}
export const duetDuration=lead+counts.length*beat+tail;
const clamp=v=>Math.max(0,Math.min(1,v));
const sm=v=>{const p=clamp(v);return p*p*(3-2*p);};
const mix=(a,b,t)=>a+(b-a)*t;
export function duetFrame(t){
 if(!Number.isFinite(t)||t<0||t>duetDuration)return null;
 const p=clamp((t-lead)/(beat*counts.length))*counts.length;
 const i=Math.min(counts.length-1,Math.floor(p)),f=p-i;
 const [moving,end]=counts[i],foot=[0,0];
 for(let j=0;j<i;j++){const [s,x]=counts[j];foot[s]=x;}
 const slide=sm((f-.11)/(touch-.11)),lift=[0,0];
 lift[moving]=slide===0||slide===1?0:.071*Math.sin(Math.PI*slide)**2;
 const center=(foot[0]+foot[1])*.5;
 // Shift towards the stationary foot before the moving foot lifts;
 // settle between the two feet only after touchdown.
 const side=foot[1-moving]+(moving===0?-.039:.039);
 foot[moving]=mix(foot[moving],end,slide);
 const weight=t===0||t===duetDuration?0:sm(t/lead)*sm((duetDuration-t)/tail);
 let sway=center+(side-center)*sm(f/.15);
 sway=mix(sway,(foot[0]+foot[1])*.5,sm((f-.82)/.18));
 const hands=Math.sin(Math.PI*p/2)*weight;
 return {foot,lift,sway:sway*weight,hands,weight};
}

const roles=['player','companion'];
const pads=Object.freeze(Object.fromEntries(roles.map(role=>[role,RIVER_JOG.tracks[role].finish])));
export function canDanceDuet(view,walk){
 if(!walk||!roles.every(role=>atJogPad(view?.[role],role,'finish')))return false;
 for(const p of Object.values(pads)){
  for(const x of [-.62,0,.62])for(const z of [-.62,0,.62])
   if(walk.heightAt(p.x+x,p.z+z)!==p.y||!walk.clearLine(p,{x:p.x+x,y:p.y,z:p.z+z}))return false;
 }
 return walk.clearLine(pads.player,pads.companion);
}

// Invites are resolved by the caller's real role bridge. No timer, route
// change, relationship update or simulated assent originates here.
export function createRiverDuet(walk){
 let elapsed=null;
 const stationary=view=>roles.every(role=>atJogPad(view?.[role],role,'finish'));
 return {
  active:()=>elapsed!==null,
  begin(view){if(elapsed!==null||!canDanceDuet(view,walk))return false;elapsed=0;return true;},
  cancel(){elapsed=null;},
  step(dt,view,foreground){
   if(elapsed===null)return null;
   if(!foreground||!stationary(view)||!Number.isFinite(dt)||dt<0){elapsed=null;return null;}
   elapsed=Math.min(duetDuration,elapsed+Math.min(.10,dt));
   const pose=duetFrame(elapsed),finished=elapsed===duetDuration;
   if(finished)elapsed=null;
   return {pose,finished,elapsed:finished?duetDuration:elapsed};
  }
 };
}

export function bindDuetPose(T,rig){
 const {root,legs,arms}=rig;
 if(legs?.length!==2||!legs.every(leg=>leg.length===3||leg.length===4)||arms?.length!==2)return null;
 const V=()=>new T.Vector3(),pos=b=>b.getWorldPosition(V());
 const solver=createLegPose(T);
 const joints=[...legs.flat(),...arms.flatMap(a=>a.joints)],before=joints.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone()}));
 const rest=root.position.clone();
 let planted=null, dirty=false;
 const Q=()=>new T.Quaternion();
 const ori=b=>b.getWorldQuaternion(Q());
 function turn(b,q){b.quaternion.copy(ori(b.parent).invert().multiply(q));b.updateWorldMatrix(false,true);}
 function align(b,from,to){turn(b,ori(b).premultiply(Q().setFromUnitVectors(from.normalize(),to.clone().normalize())));}
 function place(b,p){b.position.copy(b.parent.worldToLocal(p));b.updateWorldMatrix(false,true);}
 function restore(){
  if(!dirty)return;
  root.position.copy(rest);
  for(const {b,p,q} of before){b.position.copy(p);b.quaternion.copy(q);}
  root.updateMatrixWorld(true);dirty=false;
 }
 return {restore,reset(){restore();planted=null;},pose(frame,yaw){
  if(dirty||!frame||!Number.isFinite(yaw))return false;
  root.updateMatrixWorld(true);
  planted??=legs.map(l=>pos(l[2]));
  if(frame.weight===0)return true;
  const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),ahead=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  rest.copy(root.position);
  for(const {b,p,q} of before){p.copy(b.position);q.copy(b.quaternion);}
  const side=Math.sign(planted[0].clone().sub(planted[1]).dot(right));
  if(!side)return false;
  root.position.addScaledVector(right,frame.sway*side);
  // Make room for bent knees rather than asking a straight leg to stretch.
  root.position.y-=.055*frame.weight;
  root.updateMatrixWorld(true);dirty=true;
  for(let i=0;i<2;i++){
   const target=planted[i].clone().addScaledVector(right,frame.foot[i]*side);target.y+=frame.lift[i];
   if(!solver.solve(legs[i],target,ahead)||pos(legs[i][2]).distanceTo(target)>.014){restore();return false;}
  }
  for(const [i,arm] of arms.entries()){
   const [u,e,w]=arm.joints,U=pos(u),E=pos(e),W=pos(w);
   const up=E.clone().sub(U),low=W.clone().sub(E),a=up.length(),b=low.length();
   if(![a,b].every(len=>len>.07&&len<.39)){restore();return false;}
   const out=right.clone().multiplyScalar(Math.sign(U.clone().sub(pos(arms[1-i].joints[0])).dot(right)));
   const pulse=(1+frame.hands*(i===0?1:-1))*.5;
   const uDir=up.clone().normalize().lerp(out.clone().multiplyScalar(.22+pulse*.32).addScaledVector(ahead,.22).add(V().set(0,-.85,0)).normalize(),frame.weight).normalize();
   const wDir=low.clone().normalize().lerp(out.clone().multiplyScalar(.12+pulse*.63).addScaledVector(ahead,.61).add(V().set(0,-.21+.64*pulse,0)).normalize(),frame.weight).normalize();
   align(u,up,uDir);
   align(e,arm.flat?low:pos(w).sub(pos(e)),wDir);
   if(arm.flat){
    const p=U.clone().addScaledVector(uDir,a);
    place(e,p.clone());
    const wQ=ori(w).premultiply(Q().setFromUnitVectors(low.normalize(),wDir));
    place(w,p.addScaledVector(wDir,b));turn(w,wQ);
   }
  }
  root.updateMatrixWorld(true);return true;
 }};
}
