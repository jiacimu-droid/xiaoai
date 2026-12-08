// Closed-form wrist overlay for the two calibrated seated characters.
// Measured against the two standalone porcelain meshes and the real low table.
import {TEAS,teaPair} from './tea-tasting.mjs';
export const teaCupDuration = 4.2;
const calibration = {
 player: {name:'Tea_cup',arm:1,originalX:-44.64,shoulder:[-45.2787,.8579,-1.3214],place:[-44.869,.692,-1.323],wrist:[-44.973,.737,-1.347],sip:[-45.217,.900,-1.468]},
 companion: {name:'Tea_cup001',arm:0,originalX:-43.96,shoulder:[-43.3225,.786,-1.2587],place:[-43.731,.692,-1.284],wrist:[-43.624,.749,-1.274],sip:[-43.397,.945,-1.425]},
};
const clamp = t => Math.max(0,Math.min(1,t));
const smooth = t => (t=clamp(t),t*t*(3-2*t));

export function teaCupObjects(T,scene,seats) {
 if(!scene||Math.abs((seats?.player?.spot?.x??0)+45.27)>.008||
    Math.abs((seats?.companion?.spot?.x??0)+43.31)>.008||
    Math.abs((seats?.player?.spot?.z??0)+1.44)>.008||
    Math.abs((seats?.companion?.spot?.z??0)+1.45)>.008)return null;
 const objects=Object.fromEntries(Object.entries(calibration).map(([role,c])=>[role,scene.getObjectByName(c.name)]));
 const xyz = node => node.getWorldPosition(new T.Vector3());
 if(Object.entries(objects).some(([role,o])=>{
  if(!o?.isMesh||!o.parent)return true;
  const p=xyz(o),size=new T.Box3().setFromObject(o).getSize(new T.Vector3());
  return Math.abs(p.x-calibration[role].originalX)>.008||Math.abs(p.y-.692)>.005||Math.abs(p.z+1.33)>.009||
    Math.abs(size.x-.088)>.010||Math.abs(size.y-.072)>.010||Math.abs(size.z-.087)>.010;
 }))return null;
 return Object.fromEntries(Object.entries(objects).map(([role,o])=>{
  const c=calibration[role],at=new T.Vector3(...c.place);
  o.position.copy(o.parent.worldToLocal(at.clone()));o.updateWorldMatrix(false,true);
  // The rim is at .072 and inner radius is .037 here in the authored bowl.
  // The surface is part of the cup, not HUD color, and follows its pose.
  const surface=new T.Mesh(new T.CircleGeometry(.0355,24),new T.MeshStandardMaterial({roughness:.43,metalness:0}));
  surface.name='WanderTeaSurface';surface.rotation.x=-Math.PI/2;surface.position.y=.059;surface.visible=false;
  o.add(surface);
  return [role,{o,at,surface,basePosition:o.position.clone(),baseRotation:o.quaternion.clone()}];
 }));
}
export function colorTeaCups(cups,recipe){
 const pair=teaPair(recipe);
 for(const role of ['player','companion']){
  const plate=cups?.[role]?.surface;
  if(!plate)continue;
  const solo=recipe?.solo===true&&typeof recipe.player==='string'&&Object.hasOwn(TEAS,recipe.player);
  const id=solo?(role==='player'?recipe.player:null):pair?.[role];plate.visible=!!id;
  if(id)plate.material.color.setHex(TEAS[id].color);
 }
}
export function bindTeaCup(T,actor,cup) {
 const c=calibration[actor?.role],arm=c&&actor.arms?.[c.arm];
 if(!arm||!cup)return null;
 const {Vector3:V,Quaternion:Q}=T, [u,e,w]=arm.joints;
 const pos=o=>o.getWorldPosition(new V()),quat=o=>o.getWorldQuaternion(new Q());
 const [A,E,W]=arm.joints.map(pos),len1=A.distanceTo(E),len2=E.distanceTo(W);
 const seatShoulder=new V(...c.shoulder);
 if(A.distanceTo(seatShoulder)>.036||len1<.075||len1>.27||len2<.14||len2>.28)return null;
 const rimHeight=cup.rimHeight??.072;
 const wrist=new V(...c.wrist),sip=new V(...c.sip),rim=new V(0,rimHeight,0);
 if(cup.rimHeight)sip.y-=Math.min(.062,Math.max(0,rimHeight-.072));
 const away=actor.role==='player'?-1:1,wa=W.clone();
 const up=new V(0,1,0);
 const lifted=wrist.clone().add(new V(away*.012,.095,0));
 const ready=new V(wa.x,Math.max(wrist.y+.038,wa.y),wa.z);
 const delta=cup.at.clone().sub(wrist);
 const fingers=['index','middle','ring','pinky'].map(f=>actor.role==='player'?
   [`${f}_01_R`,`${f}_02_R`,`${f}_03_R`]:[`${f}1l`,`c_${f}2l`,`c_${f}3l`]
 ).map(names=>names.map(n=>actor.root.getObjectByName(n))).filter(chain=>chain.every(Boolean));
 const saved=[...arm.joints,...fingers.flatMap(f=>f.slice(0,2))].map(j=>({j,p:j.position.clone(),q:j.quaternion.clone()}));
 const worldW=quat(w),handDir=pos(arm.knuckle).sub(W).normalize();
 const heldDir=new V(-away*.88,actor.role==='companion'?.23:-.10,actor.role==='player'?.28:-.28).normalize();
 const heldQ=worldW.clone().premultiply(new Q().setFromUnitVectors(handDir,heldDir));
 const raiseQ=heldQ.clone().premultiply(new Q().setFromAxisAngle(new V(0,0,1),away*.47));
 const reachable=p=>{const d=p.distanceTo(A);return d>Math.abs(len1-len2)+.005&&d<len1+len2-.003;};
 if(![W,ready,wrist,lifted,sip].every(reachable))return null;
 function reset(){
  for(const {j,p,q} of saved){j.position.copy(p);j.quaternion.copy(q);}
  actor.root.updateMatrixWorld(true);
  cup.o.position.copy(cup.basePosition);cup.o.quaternion.copy(cup.baseRotation);
  cup.o.updateWorldMatrix(false,true);
 }
 function align(j,from,to){
  const q=quat(j).premultiply(new Q().setFromUnitVectors(from.clone().normalize(),to.clone().normalize()));
  j.quaternion.copy(quat(j.parent).invert().multiply(q));j.updateWorldMatrix(false,true);
 }
 function place(j,x){j.position.copy(j.parent.worldToLocal(x.clone()));j.updateWorldMatrix(false,true);}
 function solve(to,orientation,mix){
  if(!reachable(to))return false;
  const ray=to.clone().sub(A),dist=ray.length();ray.divideScalar(dist);
  const proj=(len1*len1-len2*len2+dist*dist)/(2*dist);
  // Keep the elbow in its natural outward/downward plane, but above the
  // tabletop on the reaching side of the trajectory.
  const hint=E.clone().sub(A).normalize().lerp(new V(away*.70,-.82,actor.role==='player'?.46:.52).normalize(),mix);
  hint.addScaledVector(ray,-hint.dot(ray));
  if(hint.lengthSq()<1e-5)return false;
  const next=A.clone().addScaledVector(ray,proj).addScaledVector(hint.normalize(),Math.sqrt(Math.max(0,len1*len1-proj*proj)));
  align(u,E.clone().sub(A),next.clone().sub(A));
  if(arm.flat){align(e,W.clone().sub(E),to.clone().sub(next));place(e,next);place(w,to);}
  else align(e,pos(w).sub(pos(e)),to.clone().sub(next));
  w.quaternion.copy(quat(w.parent).invert().multiply(orientation));
  actor.root.updateMatrixWorld(true);
  return pos(w).distanceTo(to)<.006;
 }
 function grip(weight){
  if(weight<=0)return;
  // Finger curl follows the outside of the actual porcelain instead of
  // replacing the hand mesh or scaling the skeleton into contact.
  const center=pos(cup.o);
  for(const chain of fingers)for(let i=0;i<2;i++){
   const j=chain[i],here=pos(j),dir=pos(chain[i+1]).sub(here),length=dir.length();
   if(length<.006)continue;
   const radial=here.clone().sub(center);radial.y=0;
   if(radial.lengthSq()<.0008)continue;
   const inward=radial.normalize().negate();
   const bend=dir.clone().normalize().addScaledVector(inward,weight*(i?.62:.33)).normalize();
   const next=here.clone().addScaledVector(bend,length).sub(center);
   if(Math.hypot(next.x,next.z)>.035)align(j,dir,bend);
  }
 }
 function at(t){
  reset();
  if(t<=0||t>=teaCupDuration)return true;
  const approach=t<=.44?clamp(t/.44):t>=3.76?clamp((teaCupDuration-t)/.44):1;
  const settle=t<.82?clamp((t-.44)/.38):t>3.38?clamp((3.76-t)/.38):1;
  const lift=t<1.16?clamp((t-.82)/.34):t>3.04?clamp((3.38-t)/.34):1;
  const mouth=t<1.86?clamp((t-1.16)/.70):t>2.34?clamp((3.04-t)/.70):1;
  const target=wa.clone().lerp(ready,smooth(approach)).lerp(wrist,smooth(settle)).lerp(lifted,smooth(lift)).lerp(sip,smooth(mouth));
  const gesture=smooth(Math.min(approach,.55+settle*.45));
  const hand=worldW.clone().slerp(heldQ,gesture).slerp(raiseQ,smooth(mouth));
  if(!solve(target,hand,smooth(approach)))return false;
  if(t>=.82&&t<=3.38){
   const tip=smooth(mouth)*away*.47;
   const turn=new Q().setFromAxisAngle(new V(0,0,1),tip);
   const shifted=target.clone().add(delta).add(rim).sub(rim.clone().applyQuaternion(turn));
   cup.o.position.copy(cup.o.parent.worldToLocal(shifted));
   // The cup model's original axes are retained when the tea is upright.
   const originalWorld=quat(cup.o);
   cup.o.quaternion.copy(quat(cup.o.parent).invert().multiply(originalWorld.premultiply(turn)));
   cup.o.updateWorldMatrix(false,true);
  }
  grip(smooth(settle)*smooth(approach));
  return true;
 }
 return {at,reset};
}

