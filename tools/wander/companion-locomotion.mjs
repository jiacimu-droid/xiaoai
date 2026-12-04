import {bindWalkingLegs} from './leg-pose.mjs';
import {bindHoldingArms} from './hand-pose.mjs';

// The original converted rig has a flat deform chain. The imported FK
// controller clips do not reach its hip, knee or ankle. Bake a small local
// cycle against the *deform* bones once, then use the normal mixer.
const gait={
 walk:{duration:.82,stance:.56,speed:1.65,lift:.091,drop:.092,bob:.023,sway:.014,lean:.055,arm:.39,elbow:.23},
 run:{duration:.65,stance:.38,speed:3.1,lift:.243,drop:.11,bob:.052,sway:.019,lean:.15,arm:.6,elbow:.71},
};
const tau=2*Math.PI;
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
   rig.position.y-=p.drop+p.bob*osc;
   root.updateMatrixWorld(true);
   const run=state==='run';
   for(let side=0;side<2;side++){
    const u=(phase+side*.5)%1,inAir=u>p.stance;
    const flight=inAir?(u-p.stance)/(1-p.stance):0,arc=Math.sin(Math.PI*flight);
    const travel=p.duration*p.stance*p.speed,half=travel*.5;
    const distance=inAir?-half+travel*(flight*flight*(3-2*flight)):half-p.duration*p.speed*u;
    const foot=ankles[side].clone();
    // Original boot skin extends 2.2 cm below the exported ground plane.
    foot.y+=.019+p.lift*Math.pow(arc,1.18);
    foot.z+=distance;
    placeLeg(legs[side],foot,inAir?-.36*arc+.12*Math.sin(2*Math.PI*flight):0);
    const swing=p.arm*Math.cos(tau*u);
    placeArm(arms[side],swing,p.elbow+Math.max(0,swing)*.15,side?-1:1,run);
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
