// Mouth anchors measured from the three shipped rigs. Use the original
// upright orientation only; the callers already reject other avatar rigs.
const mouths={player:[-.006,.082],companion:[.006,.084],sanemi:[-.006,.094]};
export function mouthReference(T,head,forward,role){
 const [up,depth]=mouths[role]??mouths.player;
 return head.clone().add(new T.Vector3(0,up,0)).addScaledVector(forward,depth);
}

// Closed form two-link arm. Reach is clamped before solving so short sleeves,
// flattened skins, and hierarchical rigs never need elbow/wrist stretching.
export function expressionElbow(T,shoulder,wrist,a,b,pole){
 const direction=wrist.clone().sub(shoulder),raw=direction.length();
 if(![a,b,raw].every(Number.isFinite)||a<.07||b<.07||raw<.01)return null;
 direction.divideScalar(raw);
 const d=Math.max(Math.abs(a-b)+.004,Math.min(a+b-.005,raw));
 const along=(a*a-b*b+d*d)/(2*d);
 const bend=pole.clone().addScaledVector(direction,-pole.dot(direction));
 if(bend.lengthSq()<1e-5)return null;
 return {wrist:shoulder.clone().addScaledVector(direction,d),elbow:shoulder.clone().addScaledVector(direction,along)
  .addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,a*a-along*along)))};
}
export function solveExpressiveArm(T,arm,target,side,forward,weight,fingers,keepElbowSide=false){
 const [u,e,w]=arm.joints,knuckle=arm.knuckle;
 const pos=o=>o.getWorldPosition(new T.Vector3()),ori=o=>o.getWorldQuaternion(new T.Quaternion());
 const A=pos(u),B=pos(e),C=pos(w);
 let pole=side.clone().multiplyScalar(.80).addScaledVector(forward,.41).add(new T.Vector3(0,-.83,0));
 if(keepElbowSide){
  const rest=C.clone().sub(A).normalize(),elbow=B.clone().sub(A);
  elbow.addScaledVector(rest,-elbow.dot(rest));
  if(elbow.lengthSq()>1e-5) pole=elbow.normalize();
 }
 const result=expressionElbow(T,A,target,A.distanceTo(B),B.distanceTo(C),pole);
 if(!result)return false;
 function assign(node,world){node.quaternion.copy(ori(node.parent).invert().multiply(world));node.updateWorldMatrix(false,true);}
 function aim(node,from,next){
  if(![from,next].every(v=>v.lengthSq()>1e-7))return;
  assign(node,ori(node).premultiply(new T.Quaternion().setFromUnitVectors(from.normalize(),next.normalize())));
 }
 const before=C.clone().sub(B),end=result.wrist.clone().sub(result.elbow);
 if(arm.flat){
  const wrist=ori(w).premultiply(new T.Quaternion().setFromUnitVectors(before.clone().normalize(),end.clone().normalize()));
  aim(u,B.clone().sub(A),result.elbow.clone().sub(A));aim(e,before,end.clone());
  e.position.copy(e.parent.worldToLocal(result.elbow.clone()));w.position.copy(w.parent.worldToLocal(result.wrist.clone()));
  assign(w,wrist);u.parent.updateWorldMatrix(false,true);
 }else{
  aim(u,B.clone().sub(A),result.elbow.clone().sub(A));
  aim(e,pos(w).sub(pos(e)),result.wrist.clone().sub(pos(e)));
 }
 if(fingers&&knuckle){
  const wrist=pos(w),aimed=fingers.clone().sub(wrist);
  const rest=pos(knuckle).sub(wrist);
  if(aimed.lengthSq()>1e-6)aim(w,rest.clone(),rest.clone().normalize().lerp(aimed.normalize(),weight));
 }
 return true;
}
