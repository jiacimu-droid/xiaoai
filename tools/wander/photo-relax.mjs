// Soften the two supported idle rigs during the shutter exposure only.
export function relaxForPhoto(THREE,actor){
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
 const down=v().set(0,-1,0);
 for(const arm of arms){
  const [upper,elbow,wrist]=arm.joints,A=pos(upper),E=pos(elbow),W=pos(wrist);
  const u=E.clone().sub(A),l=W.clone().sub(E);
  if(u.lengthSq()<.007||l.lengthSq()<.007)continue;
  const side=A.clone().sub(pos(root));side.y=0;
  if(side.lengthSq()<.004)continue;
  side.normalize();
  const wantedU=u.clone().normalize().lerp(down.clone().addScaledVector(side,.22).addScaledVector(forward,.015).normalize(),.58).normalize().multiplyScalar(u.length());
  const wantedL=l.clone().normalize().lerp(down.clone().addScaledVector(side,.12).addScaledVector(forward,.09).normalize(),.52).normalize().multiplyScalar(l.length());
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
