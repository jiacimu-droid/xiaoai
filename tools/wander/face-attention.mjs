import {bindCompanionBlink} from './companion-blink.mjs';

// A visual layer, not a role decision or an emotional label. These bindings
// are for the two reviewed, shipped rigs. Unknown bodies retain their clips.
const profiles={
 player:{head:'head',eyes:['eye_L','eye_R'],eyelids:['eye_scale_L','eye_scale_R'],material:'Mobile_M_Eye',count:536,move:.0024},
 companion:{head:'Bip001 Head',eyes:['+EyeBone L A02','+EyeBone R A02'],material:'Mobile_Kazuha - Eyes',count:242,move:.0020},
};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const smooth=v=>{const x=clamp(v,0,1);return x*x*(3-2*x);};
const gap=[3.1,4.36,3.72,5.2];
export function createBlinkClock(offset=0){
 let ready=3.1+offset,s=0,i=0;
 return {reset(){s=0;ready=3.1+offset;i=0;},step(dt){
  s+=Number.isFinite(dt)?clamp(dt,0,.10):0;
  const t=s-ready;
  if(t<0)return 0;
  if(t<.074)return smooth(t/.074);
  if(t<.091)return 1;
  if(t<.203)return 1-smooth((t-.091)/.112);
  ready+=gap[(++i)%gap.length];return 0;
 }};
}
export function gazeOffset(right,up,front){
 if(![right,up,front].every(Number.isFinite)||front<.40)return {x:0,y:0};
 return {x:clamp(right/.29,-1,1),y:clamp(up/.24,-1,1)};
}
// Measured original eye meshes sit under their own bones. Move the optical
// patch in its socket; a broad head/face transform would deform eyebrows and lips.
export function bindFaceAttention(T,root,role){
 const spec=profiles[role];if(!spec)return null;
 const names=new Map(),skin=[];
 const key=name=>name.replace(/[^a-z0-9]/gi,'').toLowerCase();
 root.traverse(o=>{
  if(o.isBone){const k=key(o.name);names.set(k,names.has(k)?null:o);}
  if(o.isSkinnedMesh&&o.material?.name===spec.material&&o.geometry?.attributes?.position?.count===spec.count)skin.push(o);
 });
 const head=names.get(key(spec.head)),eyes=spec.eyes.map(n=>names.get(key(n)));
 if(!head?.parent||!eyes.every(o=>o?.parent)||skin.length!==1)return null;
 const {skeleton,geometry}=skin[0],idx=geometry.attributes.skinIndex,w=geometry.attributes.skinWeight;
 if(!idx||!w||!eyes.every(o=>skeleton.bones.includes(o)))return null;
 const lids=spec.eyelids?.map(n=>names.get(key(n)))??[];
 const counts=[0,0];
 for(let i=0;i<idx.count;i++){
  if(w.getX(i)<.80)return null;
  const n=eyes.indexOf(skeleton.bones[idx.getX(i)]);
  if(n<0)return null;
  for(const axis of ['Y','Z','W'])if(w['get'+axis](i)>.0001){
   const other=skeleton.bones[idx['get'+axis](i)];
   if(other!==head&&other!==eyes[n]&&other!==lids[n])return null;
  }
  counts[n]++;
 }
 if(counts.some(n=>n<spec.count*.38))return null;
 const blinking=lids.length===2&&lids.every((l,i)=>l?.parent===head&&eyes[i].parent===l);
 const nodes=[...eyes,...(blinking?lids:[])],previous=nodes.map(b=>({b,p:b.position.clone(),s:b.scale.clone()}));
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const q=new T.Quaternion(),sp=new T.Quaternion();
 const headBase=new T.Quaternion(),seatRotation=new T.Quaternion();
 const forward=v(),right=v(),up=v(),center=v(),ray=v(),point=v(),pp=v(),a=v(),b=v();
 root.updateMatrixWorld(true);
 head.getWorldQuaternion(q).invert();root.getWorldQuaternion(sp);
 const headForward=v(0,0,1).applyQuaternion(sp).applyQuaternion(q),
  headRight=v(1,0,0).applyQuaternion(sp).applyQuaternion(q),headUp=v(0,1,0).applyQuaternion(sp).applyQuaternion(q);
 const morph=role==='companion'?bindCompanionBlink(T,root,head,skin[0]):null;
 const clock=createBlinkClock(morph ? .68 : 0);
 let dirty=false,headDirty=false,engaged=false,x=0,y=0,seatTurn=0;
 function restore(){
  if(!dirty&&!headDirty)return;
  if(dirty){
   for(const {b,p,s} of previous){b.position.copy(p);b.scale.copy(s);}
   morph?.set(0);dirty=false;
  }
  if(headDirty){head.quaternion.copy(headBase);headDirty=false;}
  head.updateWorldMatrix(false,true);
 }
 function cancel(){if(!engaged&&!dirty&&!headDirty)return;restore();engaged=false;x=0;y=0;seatTurn=0;clock.reset();}
 function eyesAt(out){return out.copy(eyes[0].getWorldPosition(a)).add(eyes[1].getWorldPosition(b)).multiplyScalar(.5);}
 function apply(target,dt,seated=false){
  if(dirty||headDirty)return false;
  if(!target||![target.x,target.y,target.z,dt].every(Number.isFinite)||dt<=0){if(engaged)cancel();return false;}
  engaged=true;
  head.getWorldQuaternion(q);
  right.copy(headRight).applyQuaternion(q);up.copy(headUp).applyQuaternion(q);forward.copy(headForward).applyQuaternion(q);
  eyesAt(center);ray.copy(target).sub(center);
  const dist=ray.length();
  if(dist<.54||dist>3.75){cancel();return false;}
  ray.divideScalar(dist);
  if(seated){
   // Both seat roots face the same way. Ease at the original head joint so
   // eye contact can reach sideways without rotating hips or moving the seat.
   const towards=Math.atan2(ray.dot(right),ray.dot(forward));
   if(Math.abs(towards)>2.10){cancel();return false;}
   seatTurn+=(clamp(towards,-.90,.90)-seatTurn)*(1-Math.exp(-8*Math.min(.10,dt)));
   headBase.copy(head.quaternion);
   head.quaternion.multiply(seatRotation.setFromAxisAngle(headUp,seatTurn));
   headDirty=true;head.updateWorldMatrix(false,true);
   head.getWorldQuaternion(q);
   right.copy(headRight).applyQuaternion(q);up.copy(headUp).applyQuaternion(q);forward.copy(headForward).applyQuaternion(q);
   eyesAt(center);ray.copy(target).sub(center).normalize();
   // Initial frames may still be outside the eyes' comfort cone. Let the
   // head finish the lead-in instead of resetting it on every render.
   if(ray.dot(forward)<.40)return true;
  }else{
   seatTurn=0;
   if(ray.dot(forward)<.40){cancel();return false;}
  }
  const g=gazeOffset(ray.dot(right),ray.dot(up),ray.dot(forward));
  const amount=1-Math.exp(-14*Math.min(.10,dt));
  x+=(g.x-x)*amount;y+=(g.y-y)*amount;
  const blink=blinking||morph?clock.step(dt):0;
  for(const old of previous){old.p.copy(old.b.position);old.s.copy(old.b.scale);}
  dirty=true;
  for(const eye of eyes){
   point.copy(eye.getWorldPosition(pp)).addScaledVector(right,x*spec.move*(1-blink*.65)).addScaledVector(up,y*spec.move*.68);
   eye.position.copy(eye.parent.worldToLocal(point));
  }
  if(blinking&&blink>0)for(const lid of lids)lid.scale.z*=1-.88*blink;
  morph?.set(blink);head.updateWorldMatrix(false,true);return true;
 }
 return {restore,cancel,apply,eyesAt,mood:morph?.mood??null,speech:morph?.speech??null,blinking:blinking||!!morph};
}
