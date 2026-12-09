// Only the verified Sanemi right hand. Find the palm from the real rig,
// so wrist roll doesn't hide the thumb behind the other fingers.
const names=['A','B','C','D','E'];
export function bindSanemiWaveHand(T,root,wrist){
 if(wrist?.name!=='R_Hand_1')return null;
 const joints=new Map();
 root.traverse(o=>{
  if(o.isBone&&/^R_Finger[A-E]_[12]$/.test(o.name))
   joints.set(o.name,joints.has(o.name)?null:o);
 });
 const digits=names.map(n=>[joints.get('R_Finger'+n+'_1'),joints.get('R_Finger'+n+'_2')]);
 if(digits.some(([a,b])=>a?.parent!==wrist||b?.parent!==a))return null;
 const vec=()=>new T.Vector3(),quat=()=>new T.Quaternion(),pos=o=>o.getWorldPosition(vec()),rot=o=>o.getWorldQuaternion(quat());
 function axes(){
  const origin=pos(wrist),along=pos(digits[2][1]).sub(origin).normalize();
  const out=pos(digits[1][0]).sub(pos(digits[4][0]));
  out.addScaledVector(along,-out.dot(along)).normalize();
  const normal=out.clone().cross(along).normalize();
  return {origin,along,out,normal};
 }
 const initial=axes(),sign=Math.sign(pos(digits[0][1]).sub(initial.origin).dot(initial.normal));
 if(!sign||initial.normal.lengthSq()<.99)return null;
 const saved=digits.map(([o])=>({bone:o,q:quat()}));
 const basis=new T.Matrix4();
 const frame=(x,y,z)=>quat().setFromRotationMatrix(basis.makeBasis(x,y,z));
 const put=(b,q)=>{b.quaternion.copy(rot(b.parent).invert().multiply(q));b.updateWorldMatrix(false,true);};
 let applied=false;
 return {
  restore(){if(applied){for(const e of saved)e.bone.quaternion.copy(e.q);applied=false;}},
  apply(phase,forward,side){
   if(applied||!phase||phase.weight<.002)return null;
   const {along,out,normal}=axes();
   const up=new T.Vector3(0,1,0).addScaledVector(side,.17*phase.beat).addScaledVector(forward,.095).normalize();
   const face=forward.clone().addScaledVector(up,-forward.dot(up)).normalize().multiplyScalar(sign);
   const across=up.clone().cross(face).normalize();
   const correction=frame(across,up,face).multiply(frame(out,along,normal).invert());
   const base=rot(wrist);
   put(wrist,base.clone().slerp(correction.multiply(base),phase.weight));
   for(const e of saved)e.q.copy(e.bone.quaternion);
   applied=true;
   const next=axes(),fan=[.91,.19,.01,-.13,-.26],soft=[.12,.026,.039,.059,.084];
   for(const [i,[bone,child]] of digits.entries()){
    const from=pos(child).sub(pos(bone)).normalize();
    const to=next.along.clone().multiplyScalar(i===0?.76:1)
      .addScaledVector(next.out,fan[i]).addScaledVector(next.normal,soft[i]*sign).normalize();
    const start=rot(bone);
    const end=quat().setFromUnitVectors(from,to).multiply(start);
    put(bone,start.clone().slerp(end,phase.weight));
   }
   const live=axes(),angle=pos(digits[0][1]).sub(pos(digits[0][0])).normalize().angleTo(live.along);
   return {thumbAngle:angle,palmFacing:live.normal.dot(forward)*sign};
  }
 };
}
