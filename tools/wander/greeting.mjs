// Presentation-only gestures. No route, relationship, consent, or memory is
// inferred from a pose. Bodies stay on their existing navigation points.
import {closeKissEnd} from './close-kiss.mjs';
import {comicArms,comicCue} from './comic-rehearsal.mjs';
import {expressionKind} from './face-expression.mjs';
import {solveExpressiveArm,mouthReference} from './whole-body-expression.mjs';
import {reactionPhase,reactionArms,isWideReaction} from './reaction-poses.mjs';
import {bindBlownKissHand} from './blown-kiss-hand.mjs';
import {bindSanemiWaveHand} from './sanemi-wave-hand.mjs';

const length={closeKiss:closeKissEnd,blowKiss:2.25,wave:2.36,nod:1.48,smile:2.60,sad:2.75,brow:2.60,pout:2.30,surprise:2.05,coverLaugh:2.75,happy:2.6,shy:2.6,shrug:2.25,cheer:2.55};
const validSide=side=>side==='player'||side==='companion';
export const otherBody=side=>side==='player'?'companion':'player';
const eased=x=>{const v=Math.max(0,Math.min(1,x));return v*v*(3-2*v);};
export function gesturePhase(kind,t){
 if(!Object.hasOwn(length,kind)||!Number.isFinite(t))return null;
 const performed=reactionPhase(kind,t);if(performed)return performed;
 const total=length[kind],weight=eased(t/(kind==='surprise'?.20:.45))*eased((total-t)/.36);
 return {weight,laugh:Math.sin(t*18)*weight,beat:Math.sin(Math.max(0,t-.43)*Math.PI*3.2),
  nod:kind==='nod'?.29*Math.sin(Math.PI*eased((t-.27)/.93))*weight:(kind==='surprise'?-.13:kind==='coverLaugh'||kind==='happy'?.052+Math.sin(t*18)*.041:.074)*weight};
}
export function greetingEligible(view,role,kind,clear){
 if(!validSide(role)||!Object.hasOwn(length,kind)&&!comicCue(kind)||(kind==='closeKiss'||expressionKind(kind)||comicCue(kind))&&role!=='player')return false;
 const a=view?.[role],b=view?.[otherBody(role)];
 if(![a,b].every(v=>v&&[v.x,v.y,v.z].every(Number.isFinite)&&!v.target&&!v.moving))return false;
 const gap=Math.hypot(a.x-b.x,a.z-b.z);
 return gap>=(comicCue(kind)?.84:kind==='wave'||isWideReaction(kind)?1.24:kind==='coverLaugh'?1.12:.85)&&gap<=(comicCue(kind)?2.12:3.3)&&Math.abs(a.y-b.y)<.18&&clear(a,b,kind);
}
export function createGreeting(){
 let live=null,missSerial=0;
 const cancel=()=>{live=null;};
 const current=()=>live;
 return {current,cancel,missSerial:()=>missSerial,begin(role,kind,view,clear){
  if(live||!greetingEligible(view,role,kind,clear))return false;
  live={role,kind,elapsed:0};return true;
 },step(view,open,dt){
  if(!live)return null;
  if(!open||!greetingEligible(view,live.role,live.kind,()=>true)){cancel();return null;}
  live.elapsed+=Number.isFinite(dt)?Math.min(.10,Math.max(0,dt)):0;
  const cue=comicCue(live.kind);
  if(live.elapsed>=(cue?.end??length[live.kind])){
   if((cue||live.kind==='closeKiss')&&!Number.isFinite(live.hitAt))missSerial++;
   cancel();return null;
  }
  return live;
 }};
}

export function bindGreetingPose(THREE,root,arms,role){
 if(!arms)return null;
 const name=role==='player'?'head':role==='sanemi'?'chead1':'bip001head';
 const heads=[];
 root.traverse(o=>{if(o.isBone&&o.name.toLowerCase().replace(/[^a-z0-9]/g,'')===name)heads.push(o);});
 if(heads.length!==1)return null;
 const head=heads[0];
 const arm=arms[1],backup=[...arms.flatMap(a=>a.joints),head].map(bone=>({bone,p:bone.position.clone(),q:bone.quaternion.clone()}));
 const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),q=()=>new THREE.Quaternion();
 const pos=b=>b.getWorldPosition(v()),ori=b=>b.getWorldQuaternion(q());
 const [upper,elbow,wrist]=arm.joints;
 // Rest-pose landmarks measured on the named rigs' actual render meshes.
 const features={
  player:[[0,1.3006,.0767],[0,1.3174,.0851],[0,1.399,.006]],
  companion:[[0,1.4014,.1325],[0,1.4282,.1481],[0,1.503,.041]],
  sanemi:[[0,1.5184,.0941],[0,1.5426,.1168],[0,1.635,-.016]],
 }[role];
 const kissLandmarks=features?.map(a=>head.worldToLocal(root.localToWorld(v(...a))));
 const waveHand=role==='sanemi'?bindSanemiWaveHand(THREE,root,wrist):null;
 const kissHand=bindBlownKissHand(THREE,root,wrist,role);
 let applied=false;
 function restore(){
  if(!applied)return;
  waveHand?.restore();kissHand?.restore();
  for(const z of backup){z.bone.position.copy(z.p);z.bone.quaternion.copy(z.q);}
  root.updateMatrixWorld(true);applied=false;
 }
 function turn(b,world){b.quaternion.copy(ori(b.parent).invert().multiply(world));b.updateWorldMatrix(false,true);}
 function steer(b,from,to){
  if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;
  turn(b,ori(b).premultiply(q().setFromUnitVectors(from.normalize(),to.normalize())));
 }
 function apply(phase,kind,yaw,observing=false,binding=null){
  if(!phase||applied||!Number.isFinite(yaw)||phase.weight<.001)return false;
  const A=pos(upper),B=pos(elbow),C=pos(wrist),l1=A.distanceTo(B),l2=B.distanceTo(C);
  if(![l1,l2].every(n=>n>.07&&n<.39))return false;
  for(const z of backup){z.p.copy(z.bone.position);z.q.copy(z.bone.quaternion);}
  applied=true;
  const front=v(Math.sin(yaw),0,Math.cos(yaw));
  const headRight=v(front.z,0,-front.x),right=headRight.clone();
  const shoulder=pos(arms[0].joints[0]);
  if(A.clone().sub(shoulder).dot(right)<0)right.negate();
  let palm=null;
  if(kind==='wave'&&!observing){
   const high=phase.weight,swing=phase.beat;
   const eDir=B.clone().sub(A).normalize().lerp(right.clone().multiplyScalar(.80).add(v(0,-.22,0)).addScaledVector(front,.33).normalize(),high).normalize();
   const wDir=C.clone().sub(B).normalize().lerp(right.clone().multiplyScalar(.04+.32*swing).add(v(0,.93,0)).addScaledVector(front,.29).normalize(),high).normalize();
   const E=A.clone().addScaledVector(eDir,l1),W=E.clone().addScaledVector(wDir,l2);
   if(arm.flat){
    const wristTurn=ori(wrist).premultiply(q().setFromUnitVectors(C.clone().sub(B).normalize(),wDir));
    steer(upper,B.clone().sub(A),eDir);steer(elbow,C.clone().sub(B),wDir);
    elbow.position.copy(elbow.parent.worldToLocal(E));wrist.position.copy(wrist.parent.worldToLocal(W));turn(wrist,wristTurn);
   }else{
    steer(upper,B.clone().sub(A),eDir);steer(elbow,pos(wrist).sub(pos(elbow)),wDir);
   }
   turn(wrist,ori(wrist).premultiply(q().setFromAxisAngle(front,.14*swing*high)));
   palm=waveHand?.apply(phase,front,right)??null;
  }
  let hand=null;
  if(!observing&&(kind==='coverLaugh'||kind==='surprise'||kind==='happy')){
   const mouth=mouthReference(THREE,pos(head),front,role);
   if(kind==='coverLaugh'){
    // Hand stays in front of the lips; the bent elbow is routed outward.
    const W=pos(wrist),near=mouth.clone().addScaledVector(right,.069).addScaledVector(front,.061);
    near.y-=.021-phase.laugh*.006;
    const target=W.clone().lerp(near,phase.weight).addScaledVector(front,.085*Math.sin(Math.PI*phase.weight));
    const fingers=mouth.clone().addScaledVector(front,.069).addScaledVector(right,-.016);fingers.y+=.015;
    if(solveExpressiveArm(THREE,arm,target,right,front,phase.weight,fingers)){
     const palm=pos(wrist).lerp(pos(arm.knuckle),.62);
     hand={distance:palm.distanceTo(mouth),clearance:palm.clone().sub(mouth).dot(front)};
    }
   }else for(const side of arms){
    const p=pos(side.joints[0]),w=pos(side.joints[2]),out=right.clone().multiplyScalar(side===arm?1:-1);
    const light=kind==='happy';
    const lift=p.clone().addScaledVector(out,light?.090:.096).addScaledVector(front,light?.128:.151);
    lift.y-=light?.239-phase.laugh*.022:.155;
    solveExpressiveArm(THREE,side,w.lerp(lift,phase.weight*(light?.38:.62)),out,front,phase.weight,null);
   }
  }
  if(comicCue(kind))hand=comicArms(THREE,{arms,arm,pos,front,right,phase,kind,reacting:observing,solve:solveExpressiveArm,binding});
  if(!observing&&!comicCue(kind))hand??=reactionArms(THREE,{arms,arm,pos,front,right,head,role,phase,kind,solve:solveExpressiveArm,kissHand});
  // Use neutral visual attention on the receiver, not a scripted "yes".
  const pitch=observing&&!comicCue(kind)?-.034*phase.weight:phase.nod;
  turn(head,ori(head).premultiply(q().setFromAxisAngle(kind==='sad'||kind==='smile'||kind==='curious'||phase.tilt!==undefined?headRight:right,pitch)));
  if(kind==='curious'&&!observing)turn(head,ori(head).premultiply(q().setFromAxisAngle(front,(role==='sanemi'?-.085:.145)*phase.weight)));
  if((!observing||comicCue(kind))&&phase.tilt)turn(head,ori(head).premultiply(q().setFromAxisAngle(front,phase.tilt*(role==='sanemi'?.66:1))));
  root.updateMatrixWorld(true);return hand??palm??true;
 }
 function comicTarget(kind){
  const yaw=root.rotation.y,front=v(Math.sin(yaw),0,Math.cos(yaw)),side=v(front.z,0,-front.x);
  if(kind==='comicSweep'){
   const target=mouthReference(THREE,pos(head),front,role);
   return target.addScaledVector(side,.071).addScaledVector(front,-.009).add(v(0,.020,0));
  }
  const target=pos(upper).lerp(pos(arms[0].joints[0]),kind==='comicTap'?.37:.5);
  target.addScaledVector(front,kind==='comicTap'?.071:.102);
  target.y-=kind==='comicTap'?.061:.127;
  return target;
 }
 return {apply,restore,comicTarget,head,arms,kissLandmarks,blownKissReady:!!kissHand};
}
