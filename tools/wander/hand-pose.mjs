const ARM_NAMES={
 player:[['upperarm_L','lowerarm_L','hand_L','middle_01_L'],['upperarm_R','lowerarm_R','hand_R','middle_01_R']],
 shinobu:['left','right'].map(s=>['shoulder_2','elbow','wrist','finger_3b'].map(k=>'arm_'+s+'_'+k)),
 hashira:['L','R'].map(s=>['UpperArm_1','Forearm_1','Hand_1','FingerC_2'].map(k=>s+'_'+k)),
 companion:[['arm_stretch.l','forearm_stretch.l','hand.l','middle1.l'],['arm_stretch.r','forearm_stretch.r','hand.r','middle1.r']],
};
const normalized=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const descends=(child,ancestor)=>{
 for(let p=child.parent;p;p=p.parent)if(p===ancestor)return true;
 return false;
};
export function bindHoldingArms(root,role){
 const names=ARM_NAMES[role];if(!names)return null;
 const bones=new Map();
 root.traverse(o=>{
  if(!o.isBone)return;
  const k=normalized(o.name);
  bones.set(k,bones.has(k)?null:o);
 });
 const sides=names.map(list=>{
  const [upper,elbow,wrist,knuckle]=list.map(n=>bones.get(normalized(n)));
  if(!upper?.parent||!elbow?.parent||!wrist?.parent||!knuckle||!descends(knuckle,wrist))return null;
  const flat=upper.parent===elbow.parent&&upper.parent===wrist.parent;
  return flat||(descends(elbow,upper)&&descends(wrist,elbow))?{joints:[upper,elbow,wrist],knuckle,flat}:null;
 });
 return sides.every(Boolean)?sides:null;
}

// A contact layer on top of the stock mixer, not an additional animation
// graph. Restore its exact input before ever advancing the base animation.
export function createHandPose(THREE){
 const {Vector3,Quaternion}=THREE;
 const pos=o=>o.getWorldPosition(new Vector3());
 let basis=null,restore=[];
 function clearFrame(){
  for(const q of restore){q.bone.position.copy(q.p);q.bone.quaternion.copy(q.q);}
  restore=[];
 }
 function reset(){clearFrame();basis=null;}
 function nearArm(sides,towards){
  return pos(sides[0].joints[0]).distanceToSquared(towards)<pos(sides[1].joints[0]).distanceToSquared(towards)?sides[0]:sides[1];
 }
 function geometry(arm){
  const [u,e,w]=arm.joints,A=pos(u),E=pos(e),W=pos(w);
  return {A,E,W,l1:A.distanceTo(E),l2:E.distanceTo(W)};
 }
 function steer(joint,follower,target){
  const a=pos(joint),from=pos(follower).sub(a),to=target.clone().sub(a);
  if(from.lengthSq()<1e-9||to.lengthSq()<1e-9)return;
  const delta=new Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
  const targetQ=joint.getWorldQuaternion(new Quaternion()).premultiply(delta);
  joint.quaternion.copy(joint.parent.getWorldQuaternion(new Quaternion()).invert().multiply(targetQ));
  joint.updateWorldMatrix(false,true);
 }
 function wristTargets(A,B,side,front,[f,h,z]){
  const center=A.clone().lerp(B,f);
  center.y=Math.min(A.y,B.y)-h;
  center.addScaledVector(front,z);
  return [center.clone().addScaledVector(side,-.037),center.clone().addScaledVector(side,.037)];
 }
 function choosePads(a,b,side,front,reachRange){
  let best=null;
  // Only once after alignment. Per-frame work is a pair of closed-form solves.
  // Tengen's shoulder is higher: search more candidate positions between
  // the two bodies, without changing either arm's reach or the contact test.
  const fractions=reachRange?[.20,.25,.30,.36,.43,.50,.57,.64,.70,.75,.80]:[.36,.43,.50,.57,.64];
  const drops=reachRange?[.075,.105,.145,.19,.23,.27,.30,.33]:[.19,.23,.27,.30,.33];
  for(const f of fractions)for(const h of drops)for(const z of [.035,.065,.09]){
   const [p,q]=wristTargets(a.A,b.A,side,front,[f,h,z]);
   const da=p.distanceTo(a.A),db=q.distanceTo(b.A);
   const e=Math.max(0,da-a.l1-a.l2+.013,Math.abs(a.l1-a.l2)+.005-da)+
    Math.max(0,db-b.l1-b.l2+.013,Math.abs(b.l1-b.l2)+.005-db);
   const cost=e*7+Math.abs(f-.5)*.05+Math.abs(h-.29)*.2+Math.abs(z-.065)*.07;
   if(!best||cost<best.cost)best={dims:[f,h,z],cost,e};
  }
  return best?.e<.018?best.dims:null;
 }
 function solve(arm,g,target){
  const [upper,elbow,wrist]=arm.joints;
  const {A,E,W,l1,l2}=g;
  const dir=target.clone().sub(A),raw=dir.length();
  if(raw<.009||l1<.07||l2<.07||raw>l1+l2+.03)return false;
  const d=Math.max(Math.abs(l1-l2)+.003,Math.min(raw,l1+l2-.003));dir.divideScalar(raw);
  const pad=A.clone().addScaledVector(dir,d);
  const along=(l1*l1-l2*l2+d*d)/(2*d);
  let bend=new Vector3(0,-1,0);bend.addScaledVector(dir,-dir.dot(bend));
  if(bend.lengthSq()<.01){bend=new Vector3(0,0,1);bend.addScaledVector(dir,-dir.dot(bend));}
  const next=A.clone().addScaledVector(dir,along).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,l1*l1-along*along)));
  if(arm.flat){
   steer(upper,elbow,next);
   steer(elbow,wrist,E.clone().add(pad.clone().sub(next)));
   const qd=new Quaternion().setFromUnitVectors(W.clone().sub(E).normalize(),pad.clone().sub(next).normalize());
   const qw=wrist.getWorldQuaternion(new Quaternion()).premultiply(qd);
   wrist.quaternion.copy(wrist.parent.getWorldQuaternion(new Quaternion()).invert().multiply(qw));
   elbow.position.copy(elbow.parent.worldToLocal(next.clone()));
   wrist.position.copy(wrist.parent.worldToLocal(pad.clone()));
   upper.parent.updateWorldMatrix(false,true);
  }else{
   steer(upper,elbow,next);steer(elbow,wrist,pad);
  }
  return true;
 }
 function apply(player,companion,weight,yaw){
  const pointP=pos(player.root),pointC=pos(companion.root);
  const side=pointC.clone().sub(pointP);side.y=0;
  const spacing=side.length();
  if(spacing<.80||spacing>.98||!player.arms||!companion.arms)return null;
  side.normalize();const front=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const a=nearArm(player.arms,pointC),b=nearArm(companion.arms,pointP);
  const g=[geometry(a),geometry(b)];
  if(!basis)basis=choosePads(...g,side,front,player.wideReach||companion.wideReach);
  if(!basis)return null;
  const to=wristTargets(g[0].A,g[1].A,side,front,basis);
  restore=[...a.joints,...b.joints].map(bone=>({bone,p:bone.position.clone(),q:bone.quaternion.clone()}));
  if(!solve(a,g[0],to[0])||!solve(b,g[1],to[1])){reset();return null;}
  for(const r of restore){
   r.bone.position.lerp(r.p,1-weight);
   r.bone.quaternion.slerp(r.q,1-weight);
  }
  player.root.updateMatrixWorld(true);companion.root.updateMatrixWorld(true);
  const wristGap=pos(a.joints[2]).distanceTo(pos(b.joints[2]));
  const error=Math.max(pos(a.joints[2]).distanceTo(to[0]),pos(b.joints[2]).distanceTo(to[1]));
  // The palm proxy comes from two real articulated skin joints. Checking it
  // also rejects a wrist-only approach where the actual palms point away.
  const palm=arm=>pos(arm.joints[2]).lerp(pos(arm.knuckle),.6);
  const palmGap=palm(a).distanceTo(palm(b));
  return {spacing,wristGap,palmGap,contact:weight>=.96&&wristGap>=.045&&wristGap<=.11&&palmGap<=.095&&error<.035};
 }
 return {clearFrame,reset,apply};
}

// Only rig profiles validated with the actual embedded models use this path.
const reviewedPairAvatars=new Set([
 'avatars/sanemi.glb','avatars/obanai.glb','avatars/giyu.glb','avatars/gyomei.glb',
 'avatars/mitsuri.glb','avatars/muichiro.glb','avatars/kyojuro.glb','avatars/tengen.glb','avatars/shinobu.glb',
]);
export function isReviewedPairAvatar(config){
 return config.customAvatar===true&&reviewedPairAvatars.has(config.url)&&
  (config.scale??1)===1&&(config.yawOffset??0)===0;
}
