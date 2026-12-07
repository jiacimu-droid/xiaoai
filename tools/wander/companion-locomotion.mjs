import {bindWalkingLegs, naturalStance, createLegPose} from './leg-pose.mjs';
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
// GLTFLoader returns the unanimated rest rig. Sample in the same facing
// frame the renderer uses for yaw=0 and restore the exact root afterwards.
export function selectAvatarGait(THREE,root,config,idleClip){
 const scale=config.scale??1;if(!Number.isFinite(scale)||scale<=0)return null;
 const saved=root.quaternion.clone();
 try{
  root.rotation.y=config.yawOffset??0;root.updateMatrixWorld(true);
  let role,gaits;
  if((!config.customAvatar&&config.url==='models/player.glb')||
     (config.customAvatar&&root.getObjectByName('pelvis')&&bindWalkingLegs(root,'player'))){
   role='player';gaits=buildPlayerLocomotion(THREE,root,scale);
  }else if((!config.customAvatar&&config.url==='models/companion.glb')||
     (config.customAvatar&&root.getObjectByName('KazuhaRig')&&bindWalkingLegs(root,'companion'))){
   role='companion';gaits=buildCompanionLocomotion(THREE,root,scale);
  }else if(config.customAvatar){
   role=bindWalkingLegs(root,'hashira')?'hashira':bindWalkingLegs(root,'shinobu')?'shinobu':null;
   if(role)gaits=buildHashiraLocomotion(THREE,root,role,scale);
  }
  if(!gaits)return null;
  const idle=idleClip&&narrowIdleStance(THREE,root,role,idleClip);
  return idle?{...gaits,idle}:gaits;
 }finally{root.quaternion.copy(saved);root.updateMatrixWorld(true);}
}
// The renderer applies config.scale after baking. Adjust the stride in
// model units, and increase cadence for smaller bodies without overreaching.
function scaledProfile(p,scale){
 return {...p,speed:p.speed/scale,duration:p.duration*Math.max(.25,Math.min(1,scale))};
}
function stanceFor(legs,pos){
 const length=legs.reduce((sum,[h,k,f])=>sum+pos(h).distanceTo(pos(k))+pos(k).distanceTo(pos(f)),0)*.5;
 return naturalStance(legs.map(l=>pos(l[0]).x),length);
}

// Preserve the authored idle/breathing tracks. Only substitute leg tracks
// when actual sampled feet are excessively spread or on the wrong side.
function narrowIdleStance(THREE,root,role,clip){
 const legs=bindWalkingLegs(root,role);
 if(!legs||!(clip.duration>0))return null;
 const pos=o=>o.getWorldPosition(new THREE.Vector3()),targets=stanceFor(legs,pos);
 if(!targets)return null;
 const {solve}=createLegPose(THREE),front=new THREE.Vector3(0,0,1);
 const nodes=legs.flat(),flat=new Set(legs.filter(l=>l.length===4).flat());
 const tracks=new Map(nodes.map(o=>[o,{q:[],p:[]}]));
 const times=[],count=Math.max(1,Math.min(240,Math.ceil(clip.duration*24)));
 const mixer=new THREE.AnimationMixer(root),action=mixer.clipAction(clip);
 const old=nodes.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
 let changed=false;
 try{
  action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
  for(let i=0;i<=count;i++){
   const time=i/count*clip.duration;times.push(time);
   mixer.setTime(time);root.updateMatrixWorld(true);
   const frame=nodes.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
   const center=(pos(legs[0][0]).x+pos(legs[1][0]).x)*.5;
   const referenceCenter=(targets[0]+targets[1])*.5;
   const half=Math.abs(targets[0]-targets[1])*.5;
   for(const [index,l] of legs.entries()){
    const foot=pos(l[2]),side=Math.sign(targets[index]-referenceCenter);
    const offset=(foot.x-center)*side;
    // Keep authored natural stances; only excessive width or crossed feet
    // are corrected. Leave breathing, hip/torso, arms and foot roll intact.
    if(offset>half*1.25||offset<half*.35){
     foot.x=center+side*half;
     changed=solve(l,foot,front)||changed;
    }
   }
   for(const o of nodes){
    const data=tracks.get(o);data.q.push(...o.quaternion.toArray());
    if(flat.has(o))data.p.push(...o.position.toArray());
   }
   for(const {o,p,q} of frame){o.position.copy(p);o.quaternion.copy(q);}
   root.updateMatrixWorld(true);
  }
 }finally{
  mixer.stopAllAction();mixer.uncacheRoot(root);
  for(const {o,p,q} of old){o.position.copy(p);o.quaternion.copy(q);}
  root.updateMatrixWorld(true);
 }
 if(!changed)return null;
 const replacements=[];
 for(const [o,{q,p}] of tracks){
  replacements.push(new THREE.QuaternionKeyframeTrack(o.name+'.quaternion',times,q));
  if(flat.has(o))replacements.push(new THREE.VectorKeyframeTrack(o.name+'.position',times,p));
 }
 const names=new Set(replacements.map(t=>t.name));
 return new THREE.AnimationClip(clip.name+'-natural-stance',clip.duration,
  [...clip.tracks.filter(t=>!names.has(t.name)).map(t=>t.clone()),...replacements]).optimize();
}
// The basemesh uses twist helpers between limb joints. Rotate the actual
// hierarchical deform chain; leave its translations and skin weights alone.
export function buildPlayerLocomotion(THREE,root,scale=1){
 const pelvis=root.getObjectByName('pelvis'),spine=root.getObjectByName('spine_02');
 const legs=bindWalkingLegs(root,'player'),arms=bindHoldingArms(root,'player');
 if(!pelvis?.isBone||!spine?.isBone||!legs||!arms||arms.some(arm=>arm.flat))return null;
 const {Vector3,Quaternion}=THREE,v=(x=0,y=0,z=0)=>new Vector3(x,y,z),q=()=>new Quaternion();
 const forward=v(0,0,1),axisX=v(1),axisY=v(0,1),get=o=>o.getWorldPosition(v()),ori=o=>o.getWorldQuaternion(q());
 root.updateMatrixWorld(true);
 const ref=legs.map(([hip,knee,foot])=>({point:get(foot),rot:ori(foot),a:get(hip).distanceTo(get(knee)),b:get(knee).distanceTo(get(foot))}));
 if(ref.some(({point,a,b})=>point.y<.04||point.y>.12||a<.26||a>.47||b<.24||b>.45))return null;
 const stanceXs=stanceFor(legs,get);if(!stanceXs)return null;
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
   pelvis.position.copy(pelvis.parent.worldToLocal(get(pelvis).add(v(.012*Math.sin(w),-p.drop+p.bob*flight,0))));
   turn(pelvis,ori(pelvis).premultiply(q().setFromAxisAngle(axisY,.072*Math.sin(w))));
   turn(spine,ori(spine).premultiply(q().setFromAxisAngle(axisX,p.lean+.023*Math.sin(2*w)))
    .premultiply(q().setFromAxisAngle(axisY,-.125*Math.sin(w))));
   root.updateMatrixWorld(true);
   for(const [i,[hip,knee,foot]] of legs.entries()){
    const side=Math.sign(stanceXs[i]-(stanceXs[0]+stanceXs[1])*.5),r=ref[i],u=(phase+i*.5)%1;
    const {distance,arc,pitch,rock}=footCycle(u,p);
    const anchor=get(hip);
    const end=v(stanceXs[i],r.point.y+p.lift*Math.pow(arc,1.28)+rock+(run?.011:.008),r.point.z+distance);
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
 try{return {walk:bake('walk',scaledProfile(profiles.walk,scale)),run:bake('run',scaledProfile(profiles.run,scale))};}finally{restore();}
}

export function buildCompanionLocomotion(THREE,root,scale=1){
 const rig=root.getObjectByName('KazuhaRig');
 const legs=bindWalkingLegs(root,'companion'),arms=bindHoldingArms(root,'companion');
 if(!rig||rig.parent!==root||!legs||!arms||!arms.every(a=>a.flat)
     ||![...legs.flat(),...arms.flatMap(a=>a.joints)].every(o=>o.parent===rig))return null;
 const {Vector3,Quaternion}=THREE, v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
 const pos=o=>o.getWorldPosition(v()), ori=o=>o.getWorldQuaternion(new Quaternion());
 const xAxis=v(1),front=v(0,0,1);
 const scan=limb=>limb.map(o=>({o,pos:o.position.clone(),rot:o.quaternion.clone()}));
 const allRest=[scan([rig])[0],...scan([...legs.flat(),...arms.flatMap(a=>a.joints)])];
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
 const stanceXs=stanceFor(legs,pos);if(!stanceXs)return null;
 const rigWorldRest=ori(rig);
 const normalized=legs.every(([h,k,f],i)=>{
  const H=pos(h),K=pos(k),F=pos(f);
  return H.y>.75&&H.y<.96&&heights[i]>.045&&heights[i]<.10&&H.distanceTo(K)>.32&&K.distanceTo(F)>.32;
 });
 if(!normalized)return null;
 function placeLeg(nodes,target,pitch){
  const [hip,knee,foot,mid]=nodes;
  const H=pos(hip),K=pos(knee),F=pos(foot),M=pos(mid);
  const upper=K.clone().sub(H),lower=F.clone().sub(K),l1=upper.length(),l2=lower.length();
  const line=target.clone().sub(H),len=line.length(),reach=Math.max(Math.abs(l1-l2)+.006,Math.min(len,l1+l2-.006));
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
  const unLean=ori(rig).multiply(rigWorldRest.clone().invert()).invert();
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
   rotate(rig,ori(rig).premultiply(lean));
   put(rig,pos(rig).add(pivot.clone().sub(pivot.applyQuaternion(lean))).add(v(
    p.sway*Math.sin(z),-p.drop+p.bob*(state==='run'?airborneLift(phase,p.stance):(.5-.5*osc)),0)));
   root.updateMatrixWorld(true);
   const run=state==='run';
   for(let side=0;side<2;side++){
    const u=(phase+side*.5)%1,{distance,arc,pitch,rock}=footCycle(u,p);
    const foot=ankles[side].clone();foot.x=stanceXs[side];
    // Original boot skin extends 2.2 cm below the exported ground plane.
    foot.y+=.022+p.lift*Math.pow(arc,1.30)+rock;
    foot.z+=distance;
    placeLeg(legs[side],foot,pitch);
    const swing=p.arm*Math.cos(tau*u);
    placeArm(arms[side],swing-(run?.09:0),p.elbow+Math.sin(tau*u-.6)*.15,Math.sign(pos(arms[side].joints[0]).x-pos(rig).x),run);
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
 try{return {walk:bake('walk',scaledProfile(gait.walk,scale)),run:bake('run',scaledProfile(gait.run,scale))};}finally{restore();}
}

// The converted XPS Hashira share a hierarchical deform rig; Shinobu
// has her own validated aliases. Never select a clip by filename alone.
function buildHashiraLocomotion(THREE,root,role,scale=1){
 const legs=bindWalkingLegs(root,role);
 if(!legs||legs.some(l=>l.length!==3))return null;
 const {Vector3,Quaternion}=THREE,v=(x=0,y=0,z=0)=>new Vector3(x,y,z),qi=()=>new Quaternion();
 const forward=v(0,0,1),xAxis=v(1),yAxis=v(0,1);
 const pos=o=>o.getWorldPosition(v()),ori=o=>o.getWorldQuaternion(qi());
 const ancestors=o=>{const list=[];for(let p=o.parent;p;p=p.parent)list.push(p);return list;};
 const hips=ancestors(legs[0][0]).find(p=>ancestors(legs[1][0]).includes(p));
 if(!hips?.isBone||!hips.parent)return null;
 const spine=root.getObjectByName('C_Spine_2');
 let arms=bindHoldingArms(root,role)?.map(a=>a.flat?null:a.joints)??[];
 if(role==='hashira'&&(!arms.length||arms.some(a=>!a))){
  arms=['L','R'].map(side=>['UpperArm','Forearm','Hand'].map(n=>root.getObjectByName(side+'_'+n+'_1')));
 }
 arms=arms.filter(a=>a?.every(o=>o?.isBone&&o.parent)&&ancestors(a[1]).includes(a[0])&&ancestors(a[2]).includes(a[1]));
 const setWorld=(o,q)=>{o.quaternion.copy(ori(o.parent).invert().multiply(q));o.updateWorldMatrix(false,true);};
 function point(o,from,to){
  if(from.lengthSq()<1e-9||to.lengthSq()<1e-9)return;
  setWorld(o,ori(o).premultiply(qi().setFromUnitVectors(from.normalize(),to.normalize())));
 }
 root.updateMatrixWorld(true);
 const reference=legs.map(([thigh,calf,foot])=>{
  const h=pos(thigh),k=pos(calf),f=pos(foot);
  return {ankle:f,footQ:ori(foot),a:h.distanceTo(k),b:k.distanceTo(f)};
 });
 if(reference.some(r=>r.ankle.y<-.05||r.ankle.y>.35||r.a<.12||r.a>.8||r.b<.12||r.b>.8))return null;
 const stanceXs=stanceFor(legs,pos);if(!stanceXs)return null;
 const center=(stanceXs[0]+stanceXs[1])*.5;
 const length=reference.reduce((sum,r)=>sum+r.a+r.b,0)*.5;
 const proportion=length/.82;
 const armFor=legs.map((_,i)=>arms.find(a=>Math.sign(pos(a[0]).x-center)===Math.sign(stanceXs[i]-center)));
 const joints=[...new Set([hips,...(spine?.isBone&&spine!==hips?[spine]:[]),...legs.flat(),...armFor.filter(Boolean).flatMap(a=>a.slice(0,2))])];
 const rest=joints.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}));
 function restore(){
  for(const {o,p,q} of rest){o.position.copy(p);o.quaternion.copy(q);}
  root.updateMatrixWorld(true);
 }
 const profiles={
  walk:{legacyFoot:true,duration:.86,stance:.59,speed:1.65,lift:.081,drop:.078,bob:.014,sway:.012,lean:.045,arm:.30,elbow:.25},
  run:{legacyFoot:true,duration:.68,stance:.40,speed:3.1,lift:.205,drop:.121,bob:.031,sway:.019,lean:.158,arm:.57,elbow:.81},
 };
 function bake(state,p){
  const count=Math.ceil(p.duration*60),times=[],height=[],rotations=joints.map(()=>[]);
  for(let i=0;i<=count;i++){
   const phase=(i%count)/count,wave=phase*tau;
   times.push(i/count*p.duration);restore();
   hips.position.copy(hips.parent.worldToLocal(pos(hips).add(v(p.sway*proportion*Math.sin(wave),-(p.drop+p.bob*Math.cos(wave*2))*proportion,0))));
   setWorld(hips,ori(hips).premultiply(qi().setFromAxisAngle(yAxis,.052*Math.sin(wave))));
   if(spine?.isBone&&spine!==hips)setWorld(spine,ori(spine).premultiply(qi().setFromAxisAngle(xAxis,p.lean))
    .premultiply(qi().setFromAxisAngle(yAxis,-.09*Math.sin(wave))));
   root.updateMatrixWorld(true);
   for(const [index,[thigh,calf,foot]] of legs.entries()){
    const r=reference[index],side=Math.sign(stanceXs[index]-center),u=(phase+index*.5)%1;
    const {distance,arc,pitch}=footCycle(u,p);
    const target=v(stanceXs[index],r.ankle.y+p.lift*proportion*Math.pow(arc,1.32),r.ankle.z+distance);
    const h=pos(thigh),ray=target.clone().sub(h);
    const raw=ray.length();if(raw<1e-8)continue;
    const reach=Math.max(Math.abs(r.a-r.b)+.004,Math.min(raw,r.a+r.b-.004));ray.divideScalar(raw);
    const normal=forward.clone().addScaledVector(ray,-forward.dot(ray)).normalize();
    const at=(r.a*r.a-r.b*r.b+reach*reach)/(2*reach);
    const knee=h.clone().addScaledVector(ray,at).addScaledVector(normal,Math.sqrt(Math.max(0,r.a*r.a-at*at)));
    const ankle=h.clone().addScaledVector(ray,reach);
    point(thigh,pos(calf).sub(h),knee.clone().sub(h));
    point(calf,pos(foot).sub(pos(calf)),ankle.sub(knee));
    setWorld(foot,r.footQ.clone().premultiply(qi().setFromAxisAngle(xAxis,pitch)));
    const arm=armFor[index];
    if(arm){
     const [upper,elbow,hand]=arm,swing=p.arm*Math.cos(u*tau);
     point(upper,pos(elbow).sub(pos(upper)),v(side*.21,-1,0).applyAxisAngle(xAxis,swing));
     point(elbow,pos(hand).sub(pos(elbow)),v(side*.09,-1,0).applyAxisAngle(xAxis,swing-p.elbow));
    }
   }
   height.push(...hips.position.toArray());
   for(const [j,joint] of joints.entries())rotations[j].push(...joint.quaternion.toArray());
  }
  const tracks=[new THREE.VectorKeyframeTrack(hips.name+'.position',times,height),
   ...joints.map((joint,i)=>new THREE.QuaternionKeyframeTrack(joint.name+'.quaternion',times,rotations[i]))];
  return new THREE.AnimationClip(role+'-'+state,p.duration,tracks).optimize();
 }
 try{return {walk:bake('walk',scaledProfile(profiles.walk,scale)),run:bake('run',scaledProfile(profiles.run,scale))};}finally{restore();}
}
