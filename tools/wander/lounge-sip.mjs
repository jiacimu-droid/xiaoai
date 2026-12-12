import {atLoungeDisplay,loungeDisplayLook} from './lounge-display.mjs';

const completed=new WeakSet();
let serial=0;
export function ownLoungeTea(state){
 const tea=state?.loungeTea;
 return state?.displayLounge==='teaTray'&&tea&&!tea.partnerOnly?
  Object.freeze({kind:tea.kind,cups:tea.cups,revision:state.loungeTeaRevision??0}):null;
}
export function sameLoungeTea(portion,state){
 const current=ownLoungeTea(state);
 return !!current&&current.kind===portion?.kind&&current.cups===portion.cups&&current.revision===portion.revision;
}
export function consumeLoungeSip(receipt,state){
 // Neither a menu command nor a serialized copy of a receipt counts as a sip.
 return completed.delete(receipt)&&sameLoungeTea(receipt.portion,state);
}

const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
// These are two real shots, not a stretched arm: the aisle is more than
// a metre from the low table. Cut from the saucer to a cup held at chest
// height, animate the actual right arm, then cut back to the same saucer.
export function bindLoungeSip(T,actor,cup,portion,snap){
 const arm=actor?.arms?.[1],root=actor?.root,table=loungeDisplayLook(snap);
 const lips=root?.getObjectByName('mouth'),p=snap.player;
 if(!arm||arm.flat||!cup?.surface.visible||!portion||!table||!lips?.isBone||!root.visible||
    actor.role!=='player'||Math.abs(root.scale.x-1)>.001||Math.abs(actor.yawOffset??0)>.001)return null;
 const {node,shell,surface}=cup,[upper,elbow,wrist]=arm.joints;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
 const pos=o=>o.getWorldPosition(V()),rot=o=>o.getWorldQuaternion(Q());
 const axis=V(1,0,0),up=V(0,1,0),face=Q().setFromAxisAngle(up,Math.PI);
 const A=pos(upper),E=pos(elbow),W=pos(wrist),a=A.distanceTo(E),b=E.distanceTo(W);
 const mouth=pos(lips).add(V(0,.003,-.025));
 const grip=V(-.068,.026,-.029);
 const fingers=['index','middle','ring','pinky','thumb'].map(f=>[1,2,3].map(k=>root.getObjectByName(f+'_0'+k+'_R')));
 if(!fingers.flat().every(j=>j?.isBone)||!(a>.16&&a<.25&&b>.135&&b<.22))return null;
 // Align the knuckles tangentially and the index above the little finger.
 const middle=pos(arm.knuckle).sub(W).normalize();
 const side=pos(fingers[0][0]).sub(pos(fingers[3][0]));
 const tangent=V(.48,0,.877).normalize(),turn=Q().setFromUnitVectors(middle,tangent.clone().applyQuaternion(face));
 side.applyQuaternion(turn);side.addScaledVector(tangent.clone().negate(),side.dot(tangent)).normalize();
 const hold=Q().setFromUnitVectors(side,up).multiply(turn).multiply(rot(wrist));
 const saved=[upper,elbow,wrist,...fingers.flat()].map(j=>[j,j.quaternion.clone()]);
 const home=node.position.clone(),orientation=node.quaternion.clone(),level=surface.position.y;
 const restore=()=>{
  for(const [j,q] of saved)j.quaternion.copy(q);
  root.updateMatrixWorld(true);
  node.position.copy(home);node.quaternion.copy(orientation);surface.position.y=level;
  node.updateWorldMatrix(true,true);
 };
 const aim=(j,child,goal)=>{
  const here=pos(j),from=pos(child).sub(here),to=goal.clone().sub(here);
  const q=Q().setFromUnitVectors(from.normalize(),to.normalize()).multiply(rot(j));
  j.quaternion.copy(rot(j.parent).invert().multiply(q));j.updateWorldMatrix(false,true);
 };
 function lift(amount,tilt){
  const tip=Q().setFromAxisAngle(axis,-.51*tilt),q=face.clone().multiply(tip);
  // Match the near edge of the actual 38 mm radius lip, not the cup origin.
  const rim=V(0,.054,-.038).applyQuaternion(q);
  const at=V(p.x+.135,p.y+1.003,p.z-.193).lerp(mouth.clone().sub(rim),amount);
  const target=at.clone().add(grip.clone().applyQuaternion(q));
  const ray=target.clone().sub(A),d=ray.length();
  if(!(d>Math.abs(a-b)+.004&&d<a+b-.003))return false;
  ray.divideScalar(d);
  const x=(a*a-b*b+d*d)/(2*d),pole=V(.73,-1,-.4);
  pole.addScaledVector(ray,-pole.dot(ray));
  const next=A.clone().addScaledVector(ray,x).addScaledVector(pole.normalize(),Math.sqrt(Math.max(0,a*a-x*x)));
  aim(upper,elbow,next);aim(elbow,wrist,target);
  const handQ=q.clone().multiply(face.clone().invert()).multiply(hold);
  wrist.quaternion.copy(rot(wrist.parent).invert().multiply(handQ));wrist.updateWorldMatrix(false,true);
  if(pos(wrist).distanceTo(target)>.005)return false;
  node.position.copy(node.parent.worldToLocal(at.clone()));
  node.quaternion.copy(rot(node.parent).invert().multiply(q));node.updateWorldMatrix(false,true);
  // Close the fingers around the ceramic. Keep their original bone lengths.
  for(const [i,chain] of fingers.entries())for(let j=0;j<2;j++){
   const theta=i===4?-2.07+j*.63:1.69-j*.60;
   const point=V(.043*Math.cos(theta),i===4?.034:.046-i*.013,.043*Math.sin(theta));
   aim(chain[j],chain[j+1],point.applyQuaternion(q).add(at));
  }
  const knuckle=pos(arm.knuckle).sub(at).applyQuaternion(q.clone().invert());
  return Math.abs(Math.hypot(knuckle.x,knuckle.z)-.040)<.012&&
    (tilt<.999||node.localToWorld(V(0,.054,-.038)).distanceTo(mouth)<.004);
 }
 const id=++serial,previous=shell.onAfterRender;
 let t=0,phase='tray',receipt=null,drawn=null,seen=0,active=true;
 shell.onAfterRender=function(...args){previous?.apply(this,args);drawn=args[2];};
 return {
  id,
  status:()=>({id,seconds:t,phase,receipt}),
  pose(dt,view){
   if(!active||!atLoungeDisplay(view.player)||Math.hypot(view.player.x-p.x,view.player.z-p.z)>.015||
      !root.visible||!surface.visible||!loungeDisplayLook(view,table.side))return false;
   restore();drawn=null;t=Math.min(3.55,t+Math.min(.1,Math.max(0,dt)));
   phase=t<.53?'tray':t<1.44?'lifting':t<2.15?'sipping':t<3.02?'lowering':'placed';
   if(phase==='tray')return true;
   if(phase==='placed'){surface.position.y=.009;return true;}
   const amount=smooth(Math.min((t-.59)/.85,(2.94-t)/.79));
   const tilt=smooth(Math.min((t-1.44)/.24,(2.15-t)/.24));
   surface.position.y=level-(level-.009)*smooth((t-1.71)/.42);
   return lift(amount,tilt);
  },
  frame(camera){
   const tray=phase==='tray'||phase==='placed';
   if(tray){camera.position.set(...table.eye);camera.lookAt(...table.aim);}
   else{
    camera.position.set(p.x-.55,p.y+1.337,p.z-.64);
    camera.lookAt(p.x+.028,p.y+1.203,p.z-.07);
   }
   return tray;
  },
  rendered(camera){
   if(!active||drawn!==camera)return false;
   // Count only submitted main-camera draws of this bowl. HUD timers,
   // photo passes, an interrupted lift or an absent mesh cannot complete it.
   drawn=null;
   if(phase==='tray')seen|=1;
   if(t>=1.69&&t<=1.90)seen|=2;
   if(phase==='placed')seen|=4;
   if(t>=3.55&&!receipt){
    if(seen!==7)return false;
    receipt=Object.freeze({id,portion,rendered:true});completed.add(receipt);
   }
   return true;
  },
  reset(){
   if(!active)return;
   active=false;shell.onAfterRender=previous;completed.delete(receipt);restore();
  }
 };
}
