// Two-body visual staging. Authoritative positions and memory are not changed.
import {createLegPose} from './leg-pose.mjs';
export const closeKissEnd=3.65;
const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function closeKissPhase(t){
 if(!Number.isFinite(t)||t<0||t>=closeKissEnd)return null;
 return {walk:ease(t/.92)*ease((closeKissEnd-t)/.84),
  lean:ease((t-1.02)/.57)*ease((2.69-t)/.59),
  meet:ease((t-1.52)/.09)*ease((2.20-t)/.08),
  pucker:ease((t-1.24)/.32)*ease((2.27-t)/.24),
  contact:t>=1.57&&t<=2.16};
}
export function closeKissPlacement(a,b,ground){
 if(!ground||![a,b].every(p=>p&&[p.x,p.y,p.z].every(Number.isFinite)&&!p.moving&&!p.target))return null;
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
 if(d<1.05||d>2.40||Math.abs(a.y-b.y)>.10||!ground.clearLine(a,b))return null;
 const x=dx/d,z=dz/d,advance=(d-.74)/2,stagger=-.09;
 for(const [p,dir] of [[a,1],[b,-1]]){
  const target={x:p.x+(x*advance+z*stagger)*dir,z:p.z+(z*advance-x*stagger)*dir};
  const y=ground.heightAt(target.x,target.z);
  if(!ground.clearLine(p,target)||!Number.isFinite(y)||Math.abs(y-p.y)>.075)return null;
 }
 return {x,z,advance,stagger};
}
export function acceptedCloseKiss(reply){
 return reply?.visual==='closeKiss';
}
// Contact is legal only if the mouth is the leading part of the pose and
// the non-contact volumes stay separated. All distances are in world metres.
export function kissClearance(a,b){
 const axial=(u,v)=>v.clone().sub(u).dot(a.forward);
 const nose=a.nose.distanceTo(b.nose);
 const cranium=a.skull.distanceTo(b.skull);
 const chest=axial(a.shoulder,b.shoulder);
 const forward=axial(a.lip,b.lip);
 const lips=a.lip.distanceTo(b.lip);
 return {nose,cranium,chest,forward,lips,
  clear:nose>=.029&&cranium>=.18&&chest>=.29&&forward>=.009,
  near:lips<=.038};
}
export function makeCloseKissPose(T,rigs){
 if(rigs.length!==2||!rigs.every(q=>q?.root&&q?.legs?.length===2&&q?.landmarks?.length===3&&q?.head&&q?.arms?.length===2))return null;
 const ik=createLegPose(T),v=()=>new T.Vector3(),q=()=>new T.Quaternion();
 const bones=rigs.map(r=>[...new Set([...r.legs.flat(),r.head])].map(joint=>({joint,p:v(),q:q()})));
 const roots=rigs.map(({root})=>({root,p:v(),q:q()}));
 let active=false;
 function rewind(){
  for(const {root,p,q} of roots){root.position.copy(p);root.quaternion.copy(q);}
  for(const part of bones)for(const {joint,p,q} of part){joint.position.copy(p);joint.quaternion.copy(q);}
  for(const {root} of roots)root.updateMatrixWorld(true);
 }
 function restore(){if(active){rewind();active=false;}}
 function apply(phase,plan){
  if(active||!phase||phase.lean<.001)return null;
  const front=new T.Vector3(plan.x,0,plan.z),axis=new T.Vector3(plan.z,0,-plan.x);
  const facing=[front,front.clone().negate()],up=new T.Vector3(0,1,0);
  const get=o=>o.getWorldPosition(v());
  for(const {root,p,q} of roots){p.copy(root.position);q.copy(root.quaternion);}
  for(const part of bones)for(const {joint,p,q} of part){p.copy(joint.position);q.copy(joint.quaternion);}
  active=true;
  const feet=rigs.map(r=>r.legs.map(l=>get(l[2])));
  const before=rigs.map((r,i)=>r.head.localToWorld(r.landmarks[0].clone()));
  const delta=before[1].clone().sub(before[0]);
  const gap=delta.dot(front),dy=delta.y,ds=delta.dot(axis);
  if(Math.abs(dy)>.245||gap<.19||gap>.69||Math.abs(ds)>.29){restore();return null;}
   function tryPose(lean){
   const surfaces=[];
   for(const [i,{root,head,legs,arms,landmarks}] of rigs.entries()){
    const signed=i===0?1:-1;
    const h=Math.max(.95,before[i].y-root.position.y);
    // Stand slightly staggered instead of merging chest and shoulders. Lean
    // toward the meeting point with bent knees and both ankles still planted.
    const slide=front.clone().multiplyScalar(signed*(gap-.016)*.5*lean).addScaledVector(axis,signed*ds*.48*lean);
    const magnitude=slide.length();
    const bodyAxis=magnitude>0?up.clone().cross(slide).normalize():up;
    const bodyTurn=q().setFromAxisAngle(bodyAxis,Math.asin(Math.min(.32,magnitude/h)));
    root.quaternion.premultiply(bodyTurn);
    root.position.y-=(i===0?Math.max(0,-dy):Math.max(0,dy))*lean;
    root.updateMatrixWorld(true);
    for(let l=0;l<2;l++)if(!ik.solve(legs[l],feet[i][l],facing[i]))return null;
    // Both tilt to the same side of their own bodies. Rotate around the lip reference,
    // not around the scene: noses move to opposite sides without a head slide.
    const lip=head.localToWorld(landmarks[0].clone());
    const cheek=q().setFromAxisAngle(up,signed*.20*lean);
    // After bending at the legs, lift the chin rather than pointing both
    // foreheads into the gap. This also keeps bangs out of the partner's eyes.
    const chin=q().setFromAxisAngle(axis,-signed*.12*lean);
    const turn=cheek.multiply(q().setFromAxisAngle(facing[i],.64*lean)).multiply(chin);
    const world=head.getWorldQuaternion(q()).premultiply(bodyTurn.invert()).premultiply(turn);
    head.quaternion.copy(head.parent.getWorldQuaternion(q()).invert().multiply(world));
    head.updateWorldMatrix(false,true);
    const pivotShift=lip.clone().sub(head.localToWorld(landmarks[0].clone()));
    head.position.copy(head.parent.worldToLocal(get(head).add(pivotShift)));
    head.updateWorldMatrix(false,true);
    const shoulder=get(arms[0].joints[0]).lerp(get(arms[1].joints[0]),.5);
    const nose=head.localToWorld(landmarks[1].clone()),skull=head.localToWorld(landmarks[2].clone());
    surfaces.push({lip,nose,skull,shoulder,forward:facing[i]});
   }
   return kissClearance(...surfaces);
  }
  let proof=tryPose(phase.lean);
  if(!proof?.clear){
   // A different rig or idle frame can need more space. Back off rather
   // than snap fully upright during the middle of the animation.
   rewind();proof=tryPose(phase.lean*.78);
   if(!proof?.clear){restore();return null;}
  }
  return {...proof,distance:proof.lips,frontGap:proof.forward,
   maxFootShift:Math.max(...rigs.flatMap((r,i)=>r.legs.map((l,j)=>get(l[2]).distanceTo(feet[i][j]))))};
 }
 return {apply,restore};
}
