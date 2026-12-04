import {BEDROOM as B} from './home-bedroom.mjs';

export function fitBedroomAvatar(T,root,yaw,role){
 const bed=role==='player'?B.footSouth:B.footNorth;
 const save=root.position.clone(),rotation=root.quaternion.clone();
 const face=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw-Math.PI/2);
 const lie=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.PI/2).multiply(face);
 let bounds;
 try{
  root.position.set(0,0,0);root.quaternion.copy(lie);root.updateMatrixWorld(true);
  root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
  bounds=new T.Box3().setFromObject(root,true);
 }finally{
  root.position.copy(save);root.quaternion.copy(rotation);root.updateMatrixWorld(true);
  root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
 }
 const size=bounds.getSize(new T.Vector3());
 if(bounds.isEmpty()||![size.x,size.y,size.z].every(Number.isFinite)||size.x<.8||
  size.x>(bed[1]-bed[0]-.33)||size.z>(bed[3]-bed[2]-.08)||size.y>.75)return null;
 return {
  face,lie,bed,
  x:bed[1]-.16-bounds.max.x,
  y:B.bedTop+.040-bounds.min.y,
  z:(bed[2]+bed[3]-bounds.min.z-bounds.max.z)/2,
 };
}

export function poseBedroomRest(T,actor,point,amount){
 const fit=actor.bedFit;if(!fit||!(amount>0))return false;
 // Settle at the side first, then roll back across the mattress. On rising
 // the same path reverses onto the original clear standing capsule.
 const blend=T.MathUtils.smoothstep(amount,0,1),lie=T.MathUtils.smoothstep(amount,.08,.90);
 const slide=T.MathUtils.smoothstep(amount,.22,1);
 actor.root.quaternion.copy(fit.face).slerp(fit.lie,lie);
 actor.root.position.set(T.MathUtils.lerp(point.x,fit.x,blend),
  T.MathUtils.lerp(point.y,fit.y,blend)+Math.sin(lie*Math.PI)*.19,
  T.MathUtils.lerp(point.z,fit.z,slide));
 return true;
}
