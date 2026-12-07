const LEG_NAMES={
 player:[['thigh_L','calf_L','foot_L'],['thigh_R','calf_R','foot_R']],
 shinobu:['right','left'].map(s=>['thigh','knee','ankle'].map(k=>'leg_'+s+'_'+k)),
 hashira:['R','L'].map(s=>['Thigh_1','Calf_1','Foot_1'].map(k=>s+'_'+k)),
 companion:[['thigh_twist.l','leg_stretch.l','foot.l','thigh_stretch.l'],['thigh_twist.r','leg_stretch.r','foot.r','thigh_stretch.r']],
};
const key=n=>n.replace(/[^a-z0-9]/gi,'').toLowerCase();
const below=(node,parent)=>{
 for(let n=node.parent;n;n=n.parent)if(n===parent)return true;
 return false;
};
export function bindWalkingLegs(root,role){
 const joints=new Map();
 root.traverse(n=>{if(n.isBone)joints.set(key(n.name),joints.has(key(n.name))?null:n);});
 const limbs=LEG_NAMES[role]?.map(keys=>{
  const leg=keys.map(k=>joints.get(key(k)));if(leg.some(n=>!n?.parent))return null;
  const [hip,knee,foot,mid]=leg;
  const valid=mid?[knee,foot,mid].every(j=>j.parent===hip.parent):below(knee,hip)&&below(foot,knee);
  return valid?leg:null;
 });
 return limbs?.every(Boolean)?limbs:null;
}
// Work in the character's facing frame, not in a particular bone's local
// axes or in the order in which left/right names happened to be mapped.
export function naturalStance(hipXs,legLength){
 if(hipXs.length!==2||!hipXs.every(Number.isFinite)||!Number.isFinite(legLength)||legLength<=0)return null;
 const gap=Math.abs(hipXs[0]-hipXs[1]);
 if(gap<legLength*.025)return null;
 const center=(hipXs[0]+hipXs[1])*.5;
 const half=Math.max(legLength*.055,Math.min(gap*.425,legLength*.125));
 return hipXs.map(x=>center+Math.sign(x-center)*half);
}
export function createLegPose(THREE){
 const {Vector3,Quaternion}=THREE,pos=o=>o.getWorldPosition(new Vector3());
 const cycle=.99,stance=.59,speed=.78;
 let restore=[];
 function clearFrame(){
  for(const {joint,p,q} of restore){joint.position.copy(p);joint.quaternion.copy(q);}
  restore=[];
 }
 function align(joint,from,to){
  const d=new Quaternion().setFromUnitVectors(from.clone().normalize(),to.clone().normalize());
  const q=joint.getWorldQuaternion(new Quaternion()).premultiply(d);
  joint.quaternion.copy(joint.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q));
  joint.updateWorldMatrix(false,true);
  return d;
 }
 function place(joint,target){
  joint.position.copy(joint.parent.worldToLocal(target.clone()));joint.updateWorldMatrix(false,true);
 }
 function footCycle(t,side){
  const phase=(t/cycle+side*.5)%1,travel=cycle*stance*speed,half=travel*.5;
  if(phase<=stance)return {x:half-phase*cycle*speed,lift:0};
  const u=(phase-stance)/(1-stance);
  const slope=-cycle*(1-stance)*speed;
  return {x:-half+travel*u*u*(3-2*u)+slope*u*(1-u)*(1-2*u),
   lift:.087*Math.sin(Math.PI*u)**2};
 }
 function solve(nodes,target,forward){
  const [hip,knee,foot,mid]=nodes,H=pos(hip),K=pos(knee),F=pos(foot);
  const upper=K.clone().sub(H),lower=F.clone().sub(K),l1=upper.length(),l2=lower.length();
  const ray=target.clone().sub(H),raw=ray.length();
  if(raw<.02||l1<.12||l2<.12||raw>l1+l2+.10)return false;
  const reach=Math.max(Math.abs(l1-l2)+.005,Math.min(raw,l1+l2-.005));ray.divideScalar(raw);
  const pad=H.clone().addScaledVector(ray,reach),along=(l1*l1-l2*l2+reach*reach)/(2*reach);
  const bend=forward.clone().addScaledVector(ray,-ray.dot(forward));
  if(bend.lengthSq()<.001)return false;
  const next=H.clone().addScaledVector(ray,along).addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,l1*l1-along*along)));
  const footQ=foot.getWorldQuaternion(new Quaternion());
  const d=align(hip,upper,next.clone().sub(H));
  if(mid){
   const original=pos(mid).sub(H);
   place(mid,H.clone().add(original.applyQuaternion(d)));
   const mq=mid.getWorldQuaternion(new Quaternion()).premultiply(d);
   mid.quaternion.copy(mid.parent.getWorldQuaternion(new Quaternion()).invert().multiply(mq));
   align(knee,lower,pad.clone().sub(next));place(knee,next);place(foot,pad);
  }else align(knee,pos(foot).sub(pos(knee)),pad.clone().sub(next));
  foot.quaternion.copy(foot.parent.getWorldQuaternion(new Quaternion()).invert().multiply(footQ));
  return true;
 }
 function apply(a,b,poses,seconds,remaining,yaw){
  const blend=Math.max(0,Math.min(1,seconds/.26,remaining/.24));
  if(!blend)return;
  const front=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const right=new Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  for(const [role,actor] of Object.entries({player:a,companion:b})){
   if(!actor.legs)continue;
   actor.root.updateMatrixWorld(true);
   const base=new Vector3(poses[role].x,poses[role].y,poses[role].z);
   const hipXs=actor.legs.map(l=>pos(l[0]).sub(base).dot(right));
   const length=actor.legs.reduce((sum,[h,k,f])=>sum+pos(h).distanceTo(pos(k))+pos(k).distanceTo(pos(f)),0)*.5;
   const stanceXs=naturalStance(hipXs,length);
   if(!stanceXs)continue;
   for(const [side,nodes] of actor.legs.entries()){
    const before=nodes.map(joint=>({joint,p:joint.position.clone(),q:joint.quaternion.clone()}));
    const c=footCycle(seconds+(role==='companion'?.12:0),side);
    const rest=actor.ankles?.[side];
    const target=new Vector3(poses[role].x,poses[role].y+(rest?.y??.069)+c.lift,poses[role].z)
      .addScaledVector(front,(rest?.z??0)+c.x).addScaledVector(right,stanceXs[side]);
    const ok=solve(nodes,target,front);
    for(const {joint,p,q} of before){
     joint.position.lerp(p,ok?1-blend:1);joint.quaternion.slerp(q,ok?1-blend:1);
    }
    if(ok)restore.push(...before);
    actor.root.updateMatrixWorld(true);
   }
  }
 }
 return {clearFrame,apply,solve};
}
