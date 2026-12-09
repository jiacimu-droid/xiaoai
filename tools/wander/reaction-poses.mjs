// Rendered movements only; these IDs do not infer mood, record an event,
// request a model, or move either actor's navigation position.
const timings={
 shy:{length:2.6,enter:.55,exit:.52,pitch:.15,tilt:-.095},
 shrug:{length:2.25,enter:.32,exit:.51,pitch:-.024,tilt:.17},
 cheer:{length:2.55,enter:.29,exit:.61,pitch:-.105,tilt:-.045},
};
const ease=a=>{const t=Math.max(0,Math.min(1,a));return t*t*(3-2*t);};
export const isWideReaction=k=>k==='shrug'||k==='cheer';
export function reactionPhase(kind,t){
 if(!Object.hasOwn(timings,kind)||!Number.isFinite(t))return null;
 const {length,enter,exit,pitch,tilt}=timings[kind];
 const weight=ease(t/enter)*ease((length-t)/exit);
 // One lift, then two small settling pulses rather than a snap back to idle.
 const pulse=kind==='cheer'&&t<1.38?Math.sin(Math.max(0,t-enter)*14)*weight*ease((1.38-t)/.46):0;
 return {weight,pulse,nod:pitch*weight,tilt:tilt*weight};
}
export function reactionArms(T,{arms,arm,pos,front,right,head,role,phase,kind,solve}){
 if(!Object.hasOwn(timings,kind))return null;
 const headPoint=pos(head);
 let hands=0;
 const endpoints=[];
 for(const side of kind==='shy'?[arm]:arms){
  const A=pos(side.joints[0]),w=pos(side.joints[2]),out=right.clone().multiplyScalar(side===arm?1:-1);
  const goal=A.clone();
  let fingers=null;
  if(kind==='shy'){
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
  const weight=phase.weight*(kind==='shy'?.90:1);
  const target=w.lerp(goal,weight).addScaledVector(front,.052*Math.sin(Math.PI*weight));
  if(solve(T,side,target,out,front,weight,fingers)){
   hands++;
   endpoints.push(pos(side.joints[2]));
  }
 }
 return {hands,height:endpoints.length?Math.max(...endpoints.map(p=>p.y-headPoint.y)):null,
  span:endpoints.length===2?endpoints[0].distanceTo(endpoints[1]):null};
}
