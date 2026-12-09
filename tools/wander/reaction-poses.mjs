// Rendered movements only; these IDs do not infer mood, record an event,
// request a model, or move either actor's navigation position.
import {mouthReference} from './whole-body-expression.mjs';
const timings={
 blowKiss:{length:2.25,enter:.55,exit:.64,pitch:.055,tilt:.036},
 sad:{length:2.75,enter:.57,exit:.65,pitch:.215,tilt:-.048},
 shy:{length:2.6,enter:.55,exit:.52,pitch:.15,tilt:-.095},
 shrug:{length:2.25,enter:.32,exit:.51,pitch:-.024,tilt:.17},
 cheer:{length:2.55,enter:.29,exit:.61,pitch:-.105,tilt:-.045},
};
const ease=a=>{const t=Math.max(0,Math.min(1,a));return t*t*(3-2*t);};
export const isWideReaction=k=>k==='shrug'||k==='cheer'||k==='blowKiss';
export function reactionPhase(kind,t){
 if(!Object.hasOwn(timings,kind)||!Number.isFinite(t))return null;
 const {length,enter,exit,pitch,tilt}=timings[kind];
 const weight=ease(t/enter)*ease((length-t)/exit);
 // One lift, then two small settling pulses rather than a snap back to idle.
 const pulse=kind==='cheer'&&t<1.38?Math.sin(Math.max(0,t-enter)*14)*weight*ease((1.38-t)/.46):0;
 if(kind==='blowKiss'){
  const send=ease((t-.80)/.43),pucker=ease((t-.34)/.25)*ease((1.20-t)/.30);
  return {weight,pucker,send,nod:(.09-.15*send)*weight,tilt:tilt*weight};
 }
 if(kind==='sad'){
  // Eyes drop first, the hands settle a little later, then the gaze returns.
  const gaze=ease(t/.30)*ease((length-t)/.54);
  const settled=ease((t-.20)/.52)*ease((length-t)/.69);
  return {weight,pulse,nod:pitch*weight,tilt:tilt*weight,gaze,settled};
 }
 return {weight,pulse,nod:pitch*weight,tilt:tilt*weight};
}
export function reactionArms(T,{arms,arm,pos,front,right,head,role,phase,kind,solve,kissHand}){
 if(!Object.hasOwn(timings,kind))return null;
 const headPoint=pos(head);
 let hands=0,hand=null;
 const endpoints=[];
 for(const side of kind==='shy'||kind==='blowKiss'?[arm]:arms){
  const A=pos(side.joints[0]),w=pos(side.joints[2]),out=right.clone().multiplyScalar(side===arm?1:-1);
  const goal=A.clone();
  let fingers=null,shape=null;
  if(kind==='blowKiss'){
   const mouth=mouthReference(T,headPoint,front,role),s=phase.send;
   // Hold fingers just off the lips. Then send the same hand outward and
   // turn the palm up as the fingers unroll, rather than just lifting a wrist.
   const direction=new T.Vector3(0,.83-.71*s,0).addScaledVector(out,-.60+.98*s)
    .addScaledVector(front,-.07+.93*s).normalize();
   const palm=new T.Vector3(0,s*.88,0).addScaledVector(front,-1+s*1.37).normalize();
   const reach=role==='sanemi'?.058:.067;
   const center=mouth.clone().addScaledVector(out,.053+.198*s).addScaledVector(front,.088+.242*s);
   center.y-=.048+.034*s;
   goal.copy(center).addScaledVector(direction,-reach);
   fingers=goal.clone().addScaledVector(direction,.14);
   shape={direction,palm,open:s,mouth};
  }else if(kind==='sad'){
   // Use each rig's resting position: lower and ease both hands toward
   // its own silhouette rather than moving a wrist across the body.
   const heavier=side===arm,strength=role==='sanemi'?.78:1;
   goal.copy(w).addScaledVector(out,-(heavier?.046:.027)*strength);
   goal.y-=(heavier?.038:.024)*strength;
   goal.addScaledVector(front,.038*strength);
  }else if(kind==='shy'){
   goal.copy(headPoint).addScaledVector(out,.069).addScaledVector(front,.137);
   goal.y-=role==='sanemi'?.238:.207;
   fingers=goal.clone().add(new T.Vector3(0,.065,0)).addScaledVector(out,-.052).addScaledVector(front,.009);
  }else if(kind==='cheer'){
   goal.addScaledVector(out,.137).addScaledVector(front,.146);
   goal.y+=(role==='sanemi'?.055:.093)+phase.pulse*.040;
  }else{
   goal.addScaledVector(out,.219).addScaledVector(front,.163);
   goal.y-=.135;
   fingers=goal.clone().addScaledVector(out,.087).add(new T.Vector3(0,.018,0));
  }
  const weight=kind==='sad'?phase.settled:phase.weight*(kind==='shy'?.90:1);
  if(weight<.001)continue;
  const target=w.lerp(goal,weight).addScaledVector(front,(kind==='sad'||kind==='blowKiss'?0:.052)*Math.sin(Math.PI*weight));
  if(solve(T,side,target,out,front,weight,fingers,kind==='sad')){
   if(shape&&kissHand){const live=kissHand.apply(shape,weight);if(live)hand={...live,mouth:shape.mouth};}
   hands++;
   endpoints.push(pos(side.joints[2]));
  }
 }
 return {hands,...(hand?{hand}:{}),height:endpoints.length?Math.max(...endpoints.map(p=>p.y-headPoint.y)):null,
  span:endpoints.length===2?endpoints[0].distanceTo(endpoints[1]):null};
}
