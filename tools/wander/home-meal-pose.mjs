import {MEAL} from './home-meal.mjs';

const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x));
const rigs={
 player:{arm:1,mouth:['mouth_t','mouth'],offset:[0,-.016,.024],grab:[.004,-.02,-.079],side:-1},
 companion:{arm:0,mouth:['headx','Bip001_Head'],offset:[0,-.041,.112],grab:[-.006,-.015,-.080],side:1},
};

export function bindHomeMeal(T,actor,portion){
 const c=rigs[actor?.role], arm=c&&actor.arms?.[c.arm];
 if(!arm||!portion)return null;
 const root=actor.root,[u,e,w]=arm.joints,V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 const pos=o=>o.getWorldPosition(V()),quat=o=>o.getWorldQuaternion(Q());
 const mouth=c.mouth.map(n=>root.getObjectByName(n)).find(o=>o?.isBone);
 if(!mouth)return null;
 const jaw=actor.role==='player'?root.getObjectByName('jaw'):null;
 root.updateMatrixWorld(true);
 const A=pos(u),E=pos(e),W=pos(w),l=A.distanceTo(E),m=E.distanceTo(W);
 const fingers=['index','middle','ring','pinky'].map(f=>actor.role==='player'?
   [`${f}_01_R`,`${f}_02_R`]:[`${f}1l`,`c_${f}2l`]).map(row=>row.map(n=>root.getObjectByName(n))).filter(row=>row.every(o=>o?.isBone));
 const saved=[u,e,w,...fingers.flat(),...(jaw?[jaw]:[])].map(j=>({j,p:j.position.clone(),q:j.quaternion.clone()}));
 const g=pos(portion),grab=g.clone().add(V().fromArray(c.grab));
 const lips=pos(mouth).add(V().fromArray(c.offset)),near=lips.clone().add(V().set(c.side*.115,-.082,.046));
 const close=lips.clone().add(V().set(c.side*.070,-.052,.021));
 const reach=p=>l>.07&&l<.44&&m>.12&&m<.32&&p.distanceTo(A)>Math.abs(l-m)+.005&&p.distanceTo(A)<l+m-.004;
 if(![grab,near,close].every(reach))return null;
 const baseQ=portion.quaternion.clone(),baseP=portion.position.clone(),baseS=portion.scale.clone();
 const wristQ=quat(w),dir=pos(arm.knuckle).sub(W).normalize();
 const grabQ=wristQ.clone().premultiply(Q().setFromUnitVectors(dir,V().set(-c.side*.09,.18,.98).normalize()));
 const biteQ=wristQ.clone().premultiply(Q().setFromUnitVectors(dir,V().set(-c.side*.76,.65,-.09).normalize()));
 const targetR=new T.Quaternion();
 function reset(){
  for(const {j,p,q} of saved){j.position.copy(p);j.quaternion.copy(q);}
  root.updateMatrixWorld(true);
  portion.position.copy(baseP);portion.quaternion.copy(baseQ);portion.scale.copy(baseS);portion.updateMatrixWorld(true);
 }
 const align=(joint,from,to)=>{
  const q=quat(joint).premultiply(Q().setFromUnitVectors(from.clone().normalize(),to.clone().normalize()));
  joint.quaternion.copy(quat(joint.parent).invert().multiply(q));joint.updateWorldMatrix(false,true);
 };
 const place=(joint,p)=>{joint.position.copy(joint.parent.worldToLocal(p.clone()));joint.updateWorldMatrix(false,true);};
 function solve(target,rot,phase){
  const offset=target.clone().sub(A),raw=offset.length(),minimum=Math.abs(l-m)+.006;
  if(raw<.002||raw>l+m+.002)return false;
  const d=Math.max(raw,minimum);
  offset.divideScalar(raw);
  if(d!==raw)target.copy(A).addScaledVector(offset,d);
  const x=(l*l-m*m+d*d)/(2*d);
  const down=E.clone().sub(A).normalize().lerp(V().set(c.side*.72,-.82,-.32).normalize(),phase);
  down.addScaledVector(offset,-down.dot(offset));
  if(down.lengthSq()<1e-5)return false;
  const next=A.clone().addScaledVector(offset,x).addScaledVector(down.normalize(),Math.sqrt(Math.max(0,l*l-x*x)));
  align(u,E.clone().sub(A),next.clone().sub(A));
  if(arm.flat){align(e,W.clone().sub(E),target.clone().sub(next));place(e,next);place(w,target);}
  else align(e,pos(w).sub(pos(e)),target.clone().sub(next));
  w.quaternion.copy(quat(w.parent).invert().multiply(rot));
  root.updateMatrixWorld(true);
  return pos(w).distanceTo(target)<.009;
 }
 function pose(t){
  reset();
  if(t<=0)return true;
  const D=MEAL.duration;
  const gain=t<.57?smooth(t/.57):t>2.03?1-smooth((t-2.03)/(D-2.03)):1;
  if(gain<=.00001){portion.scale.multiplyScalar(.012);return true;}
  const lift=smooth((t-.59)/.52);
  const bite=t<1.43?smooth((t-1.07)/.36):1-smooth((t-1.76)/.42);
  const lead=grab.clone().lerp(near,lift).lerp(close,bite);
  const target=W.clone().lerp(lead,gain);
  if(!solve(target,targetR.copy(wristQ).slerp(grabQ,gain).slerp(biteQ,lift*gain),gain))return false;
  if(t>=.57){
   const hand=pos(w),finger=pos(arm.knuckle).sub(hand).normalize(),grip=g.clone().sub(grab);
   const tip=hand.clone().add(grip.lerp(finger.multiplyScalar(.081),lift));
   portion.position.copy(portion.parent.worldToLocal(tip));
   const size=1-.98*smooth((t-1.42)/.27);
   portion.scale.copy(baseS).multiplyScalar(Math.max(.012,size));
   portion.updateMatrixWorld(true);
  }
  for(const j of fingers.flat()){
   j.quaternion.multiply(Q().setFromAxisAngle(V().set(1,0,0),gain*.16));j.updateWorldMatrix(false,true);
  }
  if(jaw){jaw.quaternion.multiply(Q().setFromAxisAngle(V().set(1,0,0),bite*.14));jaw.updateWorldMatrix(false,true);}
  return true;
 }
 return {pose,reset};
}
