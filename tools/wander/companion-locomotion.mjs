import {bindWalkingLegs} from './leg-pose.mjs';
import {bindHoldingArms} from './hand-pose.mjs';

// The original converted rig has a flat deform chain. The imported FK
// controller clips do not reach its hip, knee or ankle. Bake a small local
// cycle against the *deform* bones once, then use the normal mixer.
const gait={
 walk:{duration:.99,stance:.62,speed:1.65,lift:.086,drop:.089,bob:.018,sway:.014,lean:.046,arm:.35,elbow:.29},
 run:{duration:.59,stance:.39,speed:3.1,lift:.228,drop:.129,bob:.055,sway:.018,lean:.200,arm:.66,elbow:.96},
};
const tau=2*Math.PI;
// Stance travels opposite the character's travel. A Hermite swing returns
// the foot without a velocity discontinuity at lift-off or touchdown.
function footCycle(u,p){
 const stride=p.duration*p.speed,half=stride*p.stance*.5;
 if(p.legacyFoot&&u<=p.stance)return {distance:half-stride*u,arc:0,pitch:0};
 if(u<=p.stance){
  const part=u/p.stance,heel=Math.max(0,1-part/.25),toe=Math.max(0,(part-.66)/.34);
  return {distance:half-stride*u,arc:0,pitch:toe*.31-heel*.18,rock:toe*.037+heel*.010};
 }
 const t=(u-p.stance)/(1-p.stance),arc=Math.sin(Math.PI*t);
 const eased=t*t*(3-2*t),tangent=-stride*(1-p.stance);
 return {distance:-half+2*half*eased+tangent*t*(1-t)*(1-2*t),arc,
  pitch:p.legacyFoot?-.30*arc+.12*Math.sin(tau*t):-.28*arc+.31*(1-t)**3-.18*t**4,rock:.037*(1-t)**3+.010*t**4};
}
function airborneLift(phase,stance){
 const t=(phase*2)%1,ground=2*stance;
 return ground<1&&t>ground?Math.sin(Math.PI*(t-ground)/(1-ground)):0;
}
export function selectAvatarGait(THREE,root,config){
 if((config.scale??1)!==1)return null;
 if(!config.customAvatar&&config.url==='models/player.glb')return buildPlayerLocomotion(THREE,root);
 if(!config.customAvatar&&config.url==='models/companion.glb')return buildCompanionLocomotion(THREE,root);
 if(config.customAvatar&&config.url==='avatars/sanemi.glb')return buildSanemiLocomotion(THREE,root);
 return null;
}
// The basemesh uses twist helpers between limb joints. Rotate the actual
// hierarchical deform chain; leave its translations and skin weights alone.
export function buildPlayerLocomotion(THREE,root){
 const pelvis=root.getObjectByName('pelvis'),spine=root.getObjectByName('spine_02');
 const legs=bindWalkingLegs(root,'player'),arms=bindHoldingArms(root,'player');
 if(!pelvis?.isBone||!spine?.isBone||!legs||!arms||arms.some(arm=>arm.flat))return null;
 const {Vector3,Quaternion}=THREE,v=(x=0,y=0,z=0)=>new Vector3(x,y,z),q=()=>new Quaternion();
 const forward=v(0,0,1),axisX=v(1),axisY=v(0,1),get=o=>o.getWorldPosition(v()),ori=o=>o.getWorldQuaternion(q());
 root.updateMatrixWorld(true);
 const ref=legs.map(([hip,knee,foot])=>({point:get(foot),rot:ori(foot),a:get(hip).distanceTo(get(knee)),b:get(knee).distanceTo(get(foot))}));
 if(ref.some(({point,a,b})=>point.y<.04||point.y>.12||a<.26||a>.47||b<.24||b>.45))return null;
 const joints=[pelvis,spine,...legs.flatMap(l=>l.slice(0,3)),...arms.flatMap(a=>a.joints.slice(0,2))];
 const rest=joints.map(j=>({j,p:j.position.clone(),r:j.quaternion.clone()}));
 const restore=()=>{for(const {j,p,r} of rest){j.position.copy(p);j.quaternion.copy(r);}root.updateMatrixWorld(true);};
 function turn(j,rotation){
  j.quaternion.copy(ori(j.parent).invert().multiply(rotation));
  j.updateWorldMatrix(false,true);
 }
 function steer(j,from,to){
  if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;
  turn(j,ori(j).premultiply(q().setFromUnitVectors(from.normalize(),to.normalize())));
 }
 const profiles={
  walk:{duration:.98,stance:.62,speed:1.65,lift:.086,drop:.072,bob:.014,lean:.052,arm:.33,elbow:.34,width:.071},
  run:{duration:.59,stance:.39,speed:3.1,lift:.242,drop:.123,bob:.052,lean:.216,arm:.64,elbow:.94,width:.068},
 };
 function bake(state,p){
  const times=[],hips=[],rotations=joints.map(()=>[]),count=Math.ceil(p.duration*60);
  for(let i=0;i<=count;i++){
   const phase=(i%count)/count,w=phase*tau,run=state==='run';restore();
   times.push(i/count*p.duration);
   const flight=run?airborneLift(phase,p.stance):(.5-.5*Math.cos(2*w));
   pelvis.position.y-=p.drop-p.bob*flight;
   pelvis.position.x+=.012*Math.sin(w);
   pelvis.quaternion.multiply(q().setFromAxisAngle(axisY,.072*Math.sin(w)));
   spine.quaternion.multiply(q().setFromAxisAngle(axisX,p.lean+.023*Math.sin(2*w)))
    .multiply(q().setFromAxisAngle(axisY,-.125*Math.sin(w)));
   root.updateMatrixWorld(true);
   for(const [i,[hip,knee,foot]] of legs.entries()){
    const side=i?-1:1,r=ref[i],u=(phase+i*.5)%1;
    const {distance,arc,pitch,rock}=footCycle(u,p);
    const anchor=get(hip);
    const end=v(side*p.width,r.point.y+p.lift*Math.pow(arc,1.28)+rock+(run?.011:.008),r.point.z+distance);
    const dir=end.sub(anchor),reach=Math.max(Math.abs(r.a-r.b)+.007,Math.min(dir.length(),r.a+r.b-.006));
    dir.normalize();
    const bend=forward.clone().addScaledVector(dir,-forward.dot(dir)).normalize();
    const along=(r.a*r.a-r.b*r.b+reach*reach)/(2*reach);
    const k=anchor.clone().addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,r.a*r.a-along*along)));
    const f=anchor.clone().addScaledVector(dir,reach);
    steer(hip,get(knee).sub(anchor),k.clone().sub(anchor));
    steer(knee,get(foot).sub(get(knee)),f.sub(k));
    turn(foot,r.rot.clone().premultiply(q().setFromAxisAngle(axisX,pitch)));
    const {joints:[upper,elbow,wrist]}=arms[i];
    const swing=p.arm*Math.cos(tau*u);
    const elbowFlex=p.elbow+(run?.18:.15)*Math.sin(tau*u-.6);
    steer(upper,get(elbow).sub(get(upper)),v(side*.22,-1,0).applyAxisAngle(axisX,swing-(run?.11:.02)));
    steer(elbow,get(wrist).sub(get(elbow)),v(side*.08,-1,.07).applyAxisAngle(axisX,swing-elbowFlex));
   }
   hips.push(...pelvis.position.toArray());
   for(const [j,bone] of joints.entries())rotations[j].push(...bone.quaternion.toArray());
  }
  return new THREE.AnimationClip('basemesh-'+state,p.duration,[
   new THREE.VectorKeyframeTrack(pelvis.name+'.position',times,hips),
   ...joints.map((bone,i)=>new THREE.QuaternionKeyframeTrack(bone.name+'.quaternion',times,rotations[i])),
  ]).optimize();
 }
 try{return {walk:bake('walk',profiles.walk),run:bake('run',profiles.run)};}finally{restore();}
}

export function buildCompanionLocomotion(THREE,root){
 const rig=root.getObjectByName('KazuhaRig');
 const legs=bindWalkingLegs(root,'companion'),arms=bindHoldingArms(root,'companion');
 if(!rig||rig.parent!==root||!legs||!arms||!arms.every(a=>a.flat)
     ||![...legs.flat(),...arms.flatMap(a=>a.joints)].every(o=>o.parent===rig))return null;
 const {Vector3,Quaternion}=THREE, v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
 const pos=o=>o.getWorldPosition(v()), ori=o=>o.getWorldQuaternion(new Quaternion());
 const xAxis=v(1),front=v(0,0,1);
 const scan=limb=>limb.map(o=>({o,pos:o.position.clone(),rot:o.quaternion.clone()}));
 const rigRest=scan([rig])[0];
 const allRest=[rigRest,...scan([...legs.flat(),...arms.flatMap(a=>a.joints)])];
 function restore(){
  for(const {o,pos,rot} of allRest){o.position.copy(pos);o.quaternion.copy(rot);}
  root.updateMatrixWorld(true);
 }
 function put(o,p){o.position.copy(o.parent.worldToLocal(p.clone()));}
 function rotate(o,q){o.quaternion.copy(ori(o.parent).invert().multiply(q));}
 function rotation(from,to){return new Quaternion().setFromUnitVectors(from.clone().normalize(),to.clone().normalize());}
 function rotateDelta(o,past,next){const d=rotation(past,next);rotate(o,ori(o).premultiply(d));return d;}
 root.updateMatrixWorld(true);
 const ankles=legs.map(l=>pos(l[2])), heights=ankles.map(p=>p.y);
 const normalized=legs.every(([h,k,f],i)=>{
  const H=pos(h),K=pos(k),F=pos(f);
  return H.y>.75&&H.y<.96&&heights[i]>.045&&heights[i]<.10&&H.distanceTo(K)>.32&&K.distanceTo(F)>.32;
 });
 if(!normalized)return null;
 function placeLeg(nodes,target,pitch){
  const [hip,knee,foot,mid]=nodes;
  const H=pos(hip),K=pos(knee),F=pos(foot),M=pos(mid);
  const upper=K.clone().sub(H),lower=F.clone().sub(K),l1=upper.length(),l2=lower.length();
  const line=target.clone().sub(H),len=line.length(),reach=Math.min(len,l1+l2-.006);
  line.divideScalar(len);
  const bend=front.clone().addScaledVector(line,-front.dot(line)).normalize();
  const along=(l1*l1-l2*l2+reach*reach)/(2*reach);
  const next=H.clone().addScaledVector(line,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
  const pad=H.clone().addScaledVector(line,reach);
  const q=ori(foot);
  const d=rotateDelta(hip,upper,next.clone().sub(H));
  put(mid,H.clone().add(M.sub(H).applyQuaternion(d)));rotate(mid,ori(mid).premultiply(d));
  rotateDelta(knee,lower,pad.clone().sub(next));put(knee,next);put(foot,pad);
  // Feet are solved in root coordinates, independent of torso pitch.
  const unLean=ori(rig).multiply(rigRest.rot.clone().invert()).invert();
  rotate(foot,q.premultiply(unLean).premultiply(new Quaternion().setFromAxisAngle(xAxis,pitch)));
 }
 function placeArm({joints:[upper,elbow,wrist]},swing,flex,side,run){
  const H=pos(upper),E=pos(elbow),W=pos(wrist);
  const a=E.clone().sub(H),b=W.clone().sub(E);
  const dir=v(side*.21,-.96,0).applyAxisAngle(xAxis,swing).normalize().multiplyScalar(a.length());
  const fore=v(side*.14,-.98,.04).applyAxisAngle(xAxis,swing-flex).normalize().multiplyScalar(b.length());
  const q=ori(wrist),next=H.clone().add(dir);
  rotateDelta(upper,a,dir);put(elbow,next);rotateDelta(elbow,b,fore);
  put(wrist,next.clone().add(fore));
  const wristDelta=rotation(b,fore);
  rotate(wrist,q.premultiply(wristDelta).premultiply(new Quaternion().setFromAxisAngle(front,side*(run?.075:.045))));
 }
 function bake(state,p){
  const count=Math.ceil(p.duration*60),times=[],values=allRest.map(()=>[[],[]]);
  for(let t=0;t<=count;t++){
   const phase=(t%count)/count,z=phase*tau,osc=Math.cos(z*2);
   times.push(t/count*p.duration);restore();
   const pivot=v(0,.94,0);
   const lean=new Quaternion().setFromAxisAngle(xAxis,p.lean+.017*osc);
   rig.quaternion.premultiply(lean);
   rig.position.add(pivot.clone().sub(pivot.applyQuaternion(lean)));
   rig.position.x+=p.sway*Math.sin(z);
   rig.position.y-=p.drop-p.bob*(state==='run'?airborneLift(phase,p.stance):(.5-.5*osc));
   root.updateMatrixWorld(true);
   const run=state==='run';
   for(let side=0;side<2;side++){
    const u=(phase+side*.5)%1,{distance,arc,pitch,rock}=footCycle(u,p);
    const foot=ankles[side].clone();
    // Original boot skin extends 2.2 cm below the exported ground plane.
    foot.y+=.022+p.lift*Math.pow(arc,1.30)+rock;
    foot.z+=distance;
    placeLeg(legs[side],foot,pitch);
    const swing=p.arm*Math.cos(tau*u);
    placeArm(arms[side],swing-(run?.09:0),p.elbow+Math.sin(tau*u-.6)*.15,side?-1:1,run);
   }
   for(const [i,{o}] of allRest.entries()){
    values[i][0].push(...o.position.toArray());values[i][1].push(...o.quaternion.toArray());
   }
  }
  const tracks=[];
  for(const [i,{o}] of allRest.entries()){
   tracks.push(new THREE.VectorKeyframeTrack(o.name+'.position',times,values[i][0]),
     new THREE.QuaternionKeyframeTrack(o.name+'.quaternion',times,values[i][1]));
  }
  return new THREE.AnimationClip('kazuha-'+state,p.duration,tracks).optimize();
 }
 try{return {walk:bake('walk',gait.walk),run:bake('run',gait.run)};}finally{restore();}
}

// The converted Sanemi mesh has a hierarchical XPS rig. Rotate its existing
// joints so skin weights, coat and hands keep following their own bones.
function buildSanemiLocomotion(THREE,root){
 const hips=root.getObjectByName('C_Hips_1'),spine=root.getObjectByName('C_Spine_2');
 const limbs=['L','R'].map(side=>['Thigh','Calf','Foot','UpperArm','Forearm','Hand']
  .map(name=>root.getObjectByName(side+'_'+name+'_1')));
 if(!hips?.isBone||!spine?.isBone||limbs.some(leg=>leg.some(o=>!o?.isBone)))return null;
 if(!limbs.every(([thigh,calf,foot,upper,elbow,hand])=>
   thigh.parent===hips&&calf.parent===thigh&&foot.parent===calf&&elbow.parent===upper&&hand.parent===elbow))return null;
 const {Vector3,Quaternion}=THREE,v=(x=0,y=0,z=0)=>new Vector3(x,y,z),qi=()=>new Quaternion();
 const forward=v(0,0,1),xAxis=v(1),yAxis=v(0,1);
 const pos=o=>o.getWorldPosition(v()),ori=o=>o.getWorldQuaternion(qi());
 const setWorld=(o,q)=>{o.quaternion.copy(ori(o.parent).invert().multiply(q));o.updateWorldMatrix(false,true);};
 function point(o,from,to){
  setWorld(o,ori(o).premultiply(qi().setFromUnitVectors(from.normalize(),to.normalize())));
 }
 root.updateMatrixWorld(true);
 const reference=limbs.map(([thigh,calf,foot])=>{
  const h=pos(thigh),k=pos(calf),f=pos(foot);
  return {ankle:f,footQ:ori(foot),a:h.distanceTo(k),b:k.distanceTo(f)};
 });
 if(reference.some(r=>r.ankle.y<.08||r.ankle.y>.16||r.a<.37||r.a>.46||r.b<.37||r.b>.46))return null;
 const joints=[hips,spine,...limbs.flatMap(([thigh,calf,foot,upper,elbow])=>[thigh,calf,foot,upper,elbow])];
 const rest=joints.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
 function restore(){
  for(const {o,p,q} of rest){o.position.copy(p);o.quaternion.copy(q);}
  root.updateMatrixWorld(true);
 }
 const calibration={
  walk:{legacyFoot:true,duration:.96,stance:.59,speed:1.65,lift:.098,drop:.103,bob:.014,sway:.016,width:.162,lean:.065,arm:.34,elbow:.29},
  run:{legacyFoot:true,duration:.68,stance:.40,speed:3.1,lift:.205,drop:.121,bob:.031,sway:.019,width:.135,lean:.158,arm:.57,elbow:.81},
 };
 function bake(state,p){
  const count=Math.ceil(p.duration*60),times=[],height=[],rotations=joints.map(()=>[]);
  for(let i=0;i<=count;i++){
   const phase=(i%count)/count,wave=phase*tau;
   times.push(i/count*p.duration);restore();
   hips.position.x+=p.sway*Math.sin(wave);
   hips.position.y-=p.drop+p.bob*Math.cos(wave*2);
   hips.quaternion.multiply(qi().setFromAxisAngle(yAxis,.052*Math.sin(wave)));
   spine.quaternion.multiply(qi().setFromAxisAngle(xAxis,p.lean))
    .multiply(qi().setFromAxisAngle(yAxis,-.09*Math.sin(wave)));
   root.updateMatrixWorld(true);
   for(const [index,[thigh,calf,foot,upper,elbow,hand]] of limbs.entries()){
    const r=reference[index],side=index?-1:1,u=(phase+index*.5)%1;
    const {distance,arc,pitch}=footCycle(u,p);
    const target=v(side*p.width,r.ankle.y+p.lift*Math.pow(arc,1.32),r.ankle.z+distance);
    const h=pos(thigh),ray=target.clone().sub(h);
    const reach=Math.min(ray.length(),r.a+r.b-.004);ray.normalize();
    const normal=forward.clone().addScaledVector(ray,-forward.dot(ray)).normalize();
    const at=(r.a*r.a-r.b*r.b+reach*reach)/(2*reach);
    const knee=h.clone().addScaledVector(ray,at).addScaledVector(normal,Math.sqrt(r.a*r.a-at*at));
    const ankle=h.clone().addScaledVector(ray,reach);
    point(thigh,pos(calf).sub(h),knee.clone().sub(h));
    point(calf,pos(foot).sub(pos(calf)),ankle.sub(knee));
    setWorld(foot,r.footQ.clone().premultiply(qi().setFromAxisAngle(xAxis,pitch)));

    const swing=p.arm*Math.cos(u*tau);
    const upperDir=v(side*.21,-1,0).applyAxisAngle(xAxis,swing);
    const lowerDir=v(side*.09,-1,0).applyAxisAngle(xAxis,swing-p.elbow);
    point(upper,pos(elbow).sub(pos(upper)),upperDir);
    point(elbow,pos(hand).sub(pos(elbow)),lowerDir);
   }
   height.push(...hips.position.toArray());
   for(const [j,joint] of joints.entries())rotations[j].push(...joint.quaternion.toArray());
  }
  const tracks=[new THREE.VectorKeyframeTrack(hips.name+'.position',times,height),
   ...joints.map((joint,i)=>new THREE.QuaternionKeyframeTrack(joint.name+'.quaternion',times,rotations[i]))];
  return new THREE.AnimationClip('sanemi-'+state,p.duration,tracks).optimize();
 }
 try{return {walk:bake('walk',calibration.walk),run:bake('run',calibration.run)};}finally{restore();}
}
