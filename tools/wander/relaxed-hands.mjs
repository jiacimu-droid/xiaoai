import {relaxForPhoto} from './photo-relax.mjs';

// The stock skin has hand articulation, but idle/walk/run all leave these
// fingers flat in the bind pose. Build a curl in each joint's own axes from
// the measured palm plane, not a hard-coded Euler rotation shared by two rigs.
const fingers=['index','middle','ring','pinky'];
const key=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const names=(role,digit,joint,side)=>role==='player'?`${digit}_0${joint}_${side}`:
 `${joint===1?'':'c_'}${digit}${joint}.${side}`;
const flex={idle:.85,walk:1,run:1.33,pairWalk:.90};
export function bindRelaxedHands(THREE,root,role){
 if(!THREE.Vector3||!THREE.Quaternion||!['player','companion'].includes(role))return null;
 const bones=new Map();
 root.traverse(node=>{
  if(node.isBone){const id=key(node.name);bones.set(id,bones.has(id)?null:node);}
 });
 const get=n=>bones.get(key(n)),list=[];
 const position=bone=>bone.getWorldPosition(new THREE.Vector3());
 for(const side of ['l','r']){
  const before=list.length,wrist=get(`hand_${side}`);
  const [index,middle,pinky,thumb]=['index','middle','pinky','thumb'].map(d=>get(names(role,d,d==='thumb'?3:1,side)));
  if(!wrist?.getWorldPosition||![index,middle,pinky,thumb].every(b=>b?.getWorldPosition))return null;
  const origin=position(wrist),center=position(middle),forward=center.clone().sub(origin);
  const normal=position(index).sub(position(pinky)).cross(forward).normalize();
  const sign=position(thumb).sub(center).dot(normal);
  if(forward.lengthSq()<.001||Math.abs(sign)<.004)return null;
  normal.multiplyScalar(Math.sign(sign));
  for(const [digitIndex,digit] of fingers.entries()){
   for(const joint of [1,2]){
    const bone=get(names(role,digit,joint,side)),child=get(names(role,digit,joint+1,side));
    if(!bone||child?.parent!==bone||!bone.getWorldQuaternion)continue;
    const direction=position(child).sub(position(bone));
    if(direction.lengthSq()<.00004)continue;
    const axis=direction.normalize().cross(normal).normalize();
    axis.applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
    // Stronger bend in the middle knuckle, with progressively looser fingers.
    const bend=(joint===1?.14:.24)+digitIndex*(joint===1?.043:.049);
    list.push({bone,axis,bend,native:new THREE.Quaternion()});
   }
  }
  if(list.length!==before+8)return null;
 }
 const turn=new THREE.Quaternion();
 let applied=false;
 return {
  clear(){if(applied){for(const {bone,native} of list)bone.quaternion.copy(native);applied=false;}},
  apply(state){const weight=flex[state];if(applied||!weight)return false;
   for(const {bone,axis,bend,native} of list){
    native.copy(bone.quaternion);
    bone.quaternion.multiply(turn.setFromAxisAngle(axis,bend*weight));
   }
   applied=true;return true;
  },
 };
}

// Stock Companion idle is a near A-pose, while walk/run already have good
// calibrated arm motion. Reuse the fitted photo arm deformation once on the
// idle clip during loading; keep just the measured local offsets for live
// use, so the render loop never runs IK or traverses the skin for resting arms.
export function bindStandingArms(THREE,root,arms,clip,role,yawOffset=0){
 if(!THREE.Quaternion||!THREE.Vector3||!THREE.AnimationMixer||!arms||!clip)return null;
 const list=arms.flatMap(arm=>arm.joints.map(bone=>({bone,
  position:new THREE.Vector3(),rotation:new THREE.Quaternion(),
  offset:new THREE.Vector3(),turn:new THREE.Quaternion(),
 })));
 const mixer=new THREE.AnimationMixer(root),yaw=root.rotation.y;
 root.rotation.y=yawOffset;
 const action=mixer.clipAction(clip).play();
 let restore;
 try{
  action.time=.13; mixer.update(0);
  for(const rec of list){rec.position.copy(rec.bone.position);rec.rotation.copy(rec.bone.quaternion);}
  restore=relaxForPhoto(THREE,{root,arms,yawOffset});
  for(const rec of list){
   rec.offset.copy(rec.bone.position).sub(rec.position);
   rec.turn.copy(rec.rotation).invert().multiply(rec.bone.quaternion).normalize();
  }
 }finally{
  restore?.();mixer.stopAllAction();mixer.uncacheRoot(root);root.rotation.y=yaw;root.updateMatrixWorld(true);
 }
 let applied=false,strength=0;
 const turn=new THREE.Quaternion(),identity=new THREE.Quaternion();
 return {
  clear(){if(applied){for(const {bone,position,rotation} of list){bone.position.copy(position);bone.quaternion.copy(rotation);}applied=false;}},
  reset(){strength=0;},
  active:()=>applied,
  apply(state,dt){
   if(applied)return;
   const goal=state==='idle'?(role==='companion'?1:.56):0;
   strength+=(goal-strength)*(1-Math.exp(-dt*(goal?9:18)));
   if(strength<.001)return;
   for(const rec of list){
    rec.position.copy(rec.bone.position);rec.rotation.copy(rec.bone.quaternion);
    rec.bone.position.addScaledVector(rec.offset,strength);
    rec.bone.quaternion.multiply(turn.copy(identity).slerp(rec.turn,strength));
   }
   applied=true;
  },
 };
}

// Scene presentation only. No navigation destination, actor position, or AI
// intent is changed merely because the player opened the dialogue.
export function dialogueFacing(from,to){
 if(!from||!to||from.moving||to.moving||Math.abs(from.y-to.y)>.55)return null;
 const dx=to.x-from.x,dz=to.z-from.z,d2=dx*dx+dz*dz;
 return d2>=.30**2&&d2<25?Math.atan2(dx,dz):null;
}
