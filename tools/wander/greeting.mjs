// Presentation-only gestures. No route, relationship, consent, or memory is
// inferred from a pose. Bodies stay on their existing navigation points.
import {expressionKind} from './face-expression.mjs';

const length={wave:2.36,nod:1.48,smile:2.60,brow:2.60,pout:2.30,surprise:2.05};
const validSide=side=>side==='player'||side==='companion';
export const otherBody=side=>side==='player'?'companion':'player';
const eased=x=>{const v=Math.max(0,Math.min(1,x));return v*v*(3-2*v);};
export function gesturePhase(kind,t){
 if(!Object.hasOwn(length,kind)||!Number.isFinite(t))return null;
 const total=length[kind],weight=eased(t/.45)*eased((total-t)/.36);
 return {weight,beat:Math.sin(Math.max(0,t-.43)*Math.PI*3.2),
  nod:kind==='nod'?.29*Math.sin(Math.PI*eased((t-.27)/.93))*weight:.074*weight};
}
export function greetingEligible(view,role,kind,clear){
 if(!validSide(role)||!Object.hasOwn(length,kind)||expressionKind(kind)&&role!=='player')return false;
 const a=view?.[role],b=view?.[otherBody(role)];
 if(![a,b].every(v=>v&&[v.x,v.y,v.z].every(Number.isFinite)&&!v.target&&!v.moving))return false;
 const gap=Math.hypot(a.x-b.x,a.z-b.z);
 return gap>=(kind==='wave'?1.24:.85)&&gap<=3.3&&Math.abs(a.y-b.y)<.18&&clear(a,b,kind);
}
export function createGreeting(){
 let live=null;
 const cancel=()=>{live=null;};
 const current=()=>live;
 return {current,cancel,begin(role,kind,view,clear){
  if(live||!greetingEligible(view,role,kind,clear))return false;
  live={role,kind,elapsed:0};return true;
 },step(view,open,dt){
  if(!live)return null;
  if(!open||!greetingEligible(view,live.role,live.kind,()=>true)){cancel();return null;}
  live.elapsed+=Number.isFinite(dt)?Math.min(.10,Math.max(0,dt)):0;
  if(live.elapsed>=length[live.kind]){cancel();return null;}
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
 const arm=arms[1],backup=[...arm.joints,head].map(bone=>({bone,p:bone.position.clone(),q:bone.quaternion.clone()}));
 const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),q=()=>new THREE.Quaternion();
 const pos=b=>b.getWorldPosition(v()),ori=b=>b.getWorldQuaternion(q());
 const [upper,elbow,wrist]=arm.joints;
 let applied=false;
 function restore(){
  if(!applied)return;
  for(const z of backup){z.bone.position.copy(z.p);z.bone.quaternion.copy(z.q);}
  root.updateMatrixWorld(true);applied=false;
 }
 function turn(b,world){b.quaternion.copy(ori(b.parent).invert().multiply(world));b.updateWorldMatrix(false,true);}
 function steer(b,from,to){
  if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;
  turn(b,ori(b).premultiply(q().setFromUnitVectors(from.normalize(),to.normalize())));
 }
 function apply(phase,kind,yaw,observing=false){
  if(!phase||applied||!Number.isFinite(yaw)||phase.weight<.001)return false;
  const A=pos(upper),B=pos(elbow),C=pos(wrist),l1=A.distanceTo(B),l2=B.distanceTo(C);
  if(![l1,l2].every(n=>n>.07&&n<.39))return false;
  for(const z of backup){z.p.copy(z.bone.position);z.q.copy(z.bone.quaternion);}
  applied=true;
  const front=v(Math.sin(yaw),0,Math.cos(yaw));
  const headRight=v(front.z,0,-front.x),right=headRight.clone();
  const shoulder=pos(arms[0].joints[0]);
  if(A.clone().sub(shoulder).dot(right)<0)right.negate();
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
  }
  // Use neutral visual attention on the receiver, not a scripted "yes".
  const pitch=observing?-.034*phase.weight:phase.nod;
  turn(head,ori(head).premultiply(q().setFromAxisAngle(kind==='sad'||kind==='smile'||kind==='curious'?headRight:right,pitch)));
  if(kind==='curious'&&!observing)turn(head,ori(head).premultiply(q().setFromAxisAngle(front,(role==='sanemi'?-.085:.145)*phase.weight)));
  root.updateMatrixWorld(true);return true;
 }
 return {apply,restore};
}
