// Two-body visual staging. Authoritative positions and memory are not changed.
import {createLegPose} from './leg-pose.mjs';
export const closeKissEnd=3.65;
const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function closeKissPhase(t){
 if(!Number.isFinite(t)||t<0||t>=closeKissEnd)return null;
 return {walk:ease(t/.92)*ease((closeKissEnd-t)/.84),
  lean:ease((t-1.02)/.57)*ease((2.69-t)/.59),
  pucker:ease((t-1.24)/.32)*ease((2.27-t)/.24),
  contact:t>=1.57&&t<=2.16};
}
export function closeKissPlacement(a,b,ground){
 if(!ground||![a,b].every(p=>p&&[p.x,p.y,p.z].every(Number.isFinite)&&!p.moving&&!p.target))return null;
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
 if(d<1.05||d>2.40||Math.abs(a.y-b.y)>.10||!ground.clearLine(a,b))return null;
 const x=dx/d,z=dz/d,advance=(d-.67)/2;
 for(const [p,dir] of [[a,1],[b,-1]]){
  const target={x:p.x+x*advance*dir,z:p.z+z*advance*dir};
  const y=ground.heightAt(target.x,target.z);
  if(!ground.clearLine(p,target)||!Number.isFinite(y)||Math.abs(y-p.y)>.075)return null;
 }
 return {x,z,advance};
}
export function acceptedCloseKiss(reply){
 return reply?.visual==='closeKiss';
}
export function makeCloseKissPose(T,rigs){
 if(rigs.length!==2||!rigs.every(q=>q?.root&&q?.legs?.length===2&&q?.lips))return null;
 const ik=createLegPose(T),v=()=>new T.Vector3(),q=()=>new T.Quaternion();
 const bones=rigs.map(r=>[...new Set(r.legs.flat())].map(joint=>({joint,p:v(),q:q()})));
 const roots=rigs.map(({root})=>({root,p:v(),q:q()}));
 let active=false;
 function restore(){
  if(!active)return;
  for(const {root,p,q} of roots){root.position.copy(p);root.quaternion.copy(q);}
  for(const part of bones)for(const {joint,p,q} of part){joint.position.copy(p);joint.quaternion.copy(q);}
  for(const {root} of roots)root.updateMatrixWorld(true);
  active=false;
 }
 function apply(phase,plan){
  if(active||!phase||phase.lean<.001)return null;
  const front=new T.Vector3(plan.x,0,plan.z),axis=new T.Vector3(plan.z,0,-plan.x),facing=[front,front.clone().negate()];
  const get=o=>o.getWorldPosition(v());
  for(const {root,p,q} of roots){p.copy(root.position);q.copy(root.quaternion);}
  for(const part of bones)for(const {joint,p,q} of part){p.copy(joint.position);q.copy(joint.quaternion);}
  active=true;
  const feet=rigs.map(r=>r.legs.map(l=>get(l[2])));
  const before=rigs.map((r,i)=>r.lips(facing[i]));
  const gap=before[1].clone().sub(before[0]).dot(front);
  const dz=Math.max(0,Math.min(.30,(gap-.033)/2))*phase.lean;
  const deltaY=before[1].y-before[0].y;
  // The taller avatar takes more of the dip; planted ankles are kept by IK.
  if(Math.abs(deltaY)>.245||gap<.19||gap>.66){restore();return null;}
  for(const [i,{root,legs}] of rigs.entries()){
   const h=Math.max(.95,before[i].y-root.position.y);
   const signed=i===0?1:-1;
   root.quaternion.premultiply(q().setFromAxisAngle(axis,signed*Math.asin(dz/h)));
   const taller=i===0?Math.max(0,-deltaY):Math.max(0,deltaY);
   root.position.y-=taller*phase.lean;
   root.updateMatrixWorld(true);
   for(let l=0;l<2;l++)if(!ik.solve(legs[l],feet[i][l],facing[i])){restore();return null;}
  }
  const after=rigs.map((r,i)=>r.lips(facing[i]));
  const distance=after[0].distanceTo(after[1]);
  const frontGap=after[1].clone().sub(after[0]).dot(front);
  if(frontGap<.009||phase.contact&&distance>.095){restore();return null;}
  return {distance,frontGap,maxFootShift:Math.max(...rigs.flatMap((r,i)=>r.legs.map((l,j)=>get(l[2]).distanceTo(feet[i][j]))))};
 }
 return {apply,restore};
}
