// Standing has its own, stronger fitted posture. Keep the separately
// composed shutter pose unchanged when there is no standing style.
const standFit={
 player:{upperSide:.22,upperFront:-.075,lowerSide:.21,lowerFront:.15},
 companion:{upperSide:.28,upperFront:-.045,lowerSide:.28,lowerFront:.15},
};

export function relaxForPhoto(THREE,actor,standingRole=null){
 const root=actor?.root,arms=actor?.arms;
 if(!root||!arms)return ()=>{};
 root.updateMatrixWorld(true);
 const saved=arms.flatMap(a=>a.joints.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone()})));
 const v=()=>new THREE.Vector3(),pos=o=>o.getWorldPosition(v()),q=()=>new THREE.Quaternion();
 const rotate=(joint,delta,oldWorld=joint.getWorldQuaternion(q()))=>{
  joint.quaternion.copy(joint.parent.getWorldQuaternion(q()).invert().multiply(delta.clone().multiply(oldWorld)));
  joint.updateWorldMatrix(false,true);
 };
 const toward=(from,to)=>q().setFromUnitVectors(from.clone().normalize(),to.clone().normalize());
 const forward=v().set(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y));
 const down=v().set(0,-1,0),fit=standFit[standingRole];
 for(const arm of arms){
  const [upper,elbow,wrist]=arm.joints,A=pos(upper),E=pos(elbow),W=pos(wrist);
  const u=E.clone().sub(A),l=W.clone().sub(E);
  if(u.lengthSq()<.007||l.lengthSq()<.007)continue;
  const side=A.clone().sub(pos(root));side.y=0;
  if(side.lengthSq()<.004)continue;
  side.normalize();
  const aim=(segment,sideTilt,frontTilt,weight)=>segment.clone().normalize()
   .lerp(down.clone().addScaledVector(side,sideTilt).addScaledVector(forward,frontTilt).normalize(),weight)
   .normalize().multiplyScalar(segment.length());
  const wantedU=aim(u,fit?.upperSide??.22,fit?.upperFront??.015,fit?1:.58);
  const wantedL=aim(l,fit?.lowerSide??.12,fit?.lowerFront??.09,fit?1:.52);
  const nextE=A.clone().add(wantedU),nextW=nextE.clone().add(wantedL);
  const uq=toward(u,wantedU);
  if(arm.flat){
   const oldE=elbow.getWorldQuaternion(q()),oldW=wrist.getWorldQuaternion(q());
   const lq=toward(l,wantedL);
   rotate(upper,uq);rotate(elbow,lq,oldE);rotate(wrist,lq,oldW);
   elbow.position.copy(elbow.parent.worldToLocal(nextE));
   wrist.position.copy(wrist.parent.worldToLocal(nextW));
  }else{
   rotate(upper,uq);
   rotate(elbow,toward(pos(wrist).sub(pos(elbow)),wantedL));
  }
  root.updateMatrixWorld(true);
 }
 return ()=>{for(const {b,p,q} of saved){b.position.copy(p);b.quaternion.copy(q);}root.updateMatrixWorld(true);};
}
