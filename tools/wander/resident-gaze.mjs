const rigs=Object.freeze({
 xiaohua:Object.freeze({head:'Bip01_Head01',neck:'Bip01_Neck01',yaw:.34,eye:1.46}),
 xiaoyan:Object.freeze({head:'Bip01_Head',neck:'Bip01_Neck',yaw:.25,eye:1.50}),
 ximen:Object.freeze({head:'Bip01_Head',neck:'Bip01_Neck',yaw:.32,eye:1.60}),
 yeyan:Object.freeze({head:'Bip01_Head',neck:'Bip01_Neck',yaw:.30,eye:1.61}),
});
// Exact head joint pairs checked against the corresponding local GLBs.
const pillarRig=(yaw,eye,head='C_Head_1',neck='C_Neck_1')=>Object.freeze({head,neck,yaw,eye});
const pillarRigs=Object.freeze({
 hashira_sanemi:pillarRig(.30,1.64),
 hashira_obanai:pillarRig(.25,1.50),
 hashira_tengen:pillarRig(.34,1.81),
 hashira_giyu:pillarRig(.29,1.66),
 hashira_gyomei:pillarRig(.23,1.90),
 hashira_muichiro:pillarRig(.29,1.46),
 hashira_kyojuro:pillarRig(.31,1.65,'C_Neck_1','C_Spine_3'),
 hashira_mitsuri:pillarRig(.32,1.55),
 hashira_shinobu:pillarRig(.28,1.42,'head_neck_upper','head_neck_lower'),
});
// Duration, pitch, roll; pair the existing local line with its own small
// gesture. No generated reply, relationship change, or outgoing message.
const pillarGreetings=Object.freeze({
 hashira_sanemi:[.40,.20,0],           // brief, blunt acknowledgment
 hashira_obanai:[.44,.095,-.075],      // sidelong acknowledgment
 hashira_tengen:[.72,-.15,.135],      // showy lifted chin
 hashira_giyu:[.46,.18,0],            // short, quiet nod
 hashira_gyomei:[.78,.26,0],          // unhurried bow
 hashira_muichiro:[.63,-.065,-.125],  // looks up from his thoughts
 hashira_kyojuro:[.57,.27,.022],      // brisk, emphatic nod
 hashira_mitsuri:[.66,.16,.19],       // bright head cant
 hashira_shinobu:[.69,.13,-.145],     // unhurried polite tilt
});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const arrival=(v)=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
// Short, distinct gestures for authored resident lines only. The host
// companion's own model output and animations are not assigned a mood here.
const greetings=Object.freeze({
 xiaohua:[.70,.17,-.04],xiaoyan:[.82,.21,.035],ximen:[.48,.125,0],yeyan:[.68,.17,.065],
});
const listening=Object.freeze({
 xiaohua:[.84,-.035,-.12],xiaoyan:[.87,.115,.065],ximen:[.63,.095,0],yeyan:[.92,-.085,.105],
});
export const residentRig=id=>typeof id==='string'?(Object.hasOwn(rigs,id)?rigs[id]:Object.hasOwn(pillarRigs,id)?pillarRigs[id]:null):null;
// Look at the actual nearby player only. Check the same walk surface from
// just outside the resident's own collider, not from inside their body.
export function gazeTarget(site,player,surface,conversation=false){
 const r=residentRig(site?.id),p=site?.p;
 if(!r||!arrival(player)||!arrival(p)||!Number.isFinite(site.yaw)||Math.abs(player.y-p.y)>.27)return null;
 const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);
 if(d<.60||d>=3.22)return null;
 const raw=Math.atan2(dx,dz)-site.yaw,angle=Math.atan2(Math.sin(raw),Math.cos(raw));
 if(!conversation&&Math.abs(angle)>1.11)return null;
 if(surface){
  if(!surface.allowed(player.x,player.z))return null;
  const k=.623/Math.max(Math.abs(dx),Math.abs(dz));
  if(k<.99&&!surface.clearLine({x:p.x+dx*k,z:p.z+dz*k},player))return null;
 }
 const f=clamp((3.22-d)/.82,0,1),weight=f*f*(3-2*f);
 return {yaw:clamp(angle,-r.yaw,r.yaw)*weight,
  pitch:clamp(-Math.atan2(player.y+1.48-(p.y+r.eye),d),-.118,.119)*weight};
}

export function makeResidentGaze({THREE:T,body,site,surface}){
 const r=residentRig(site?.id);
 if(!r)return null;
 const candidates=[];
 body.traverse(n=>{if(n.isBone&&n.name===r.head&&n.parent?.isBone&&n.parent.name===r.neck)candidates.push(n);});
 const head=candidates.length===1?candidates[0]:null;
 if(!head||typeof head.parent.getWorldQuaternion!=='function')return null;
 // Add a world-space offset on top of the pose after the actual Idle mixer,
 // restoring that pose before its next update so offsets never accumulate.
 const native=head.quaternion.clone(),parent=new T.Quaternion(),inverse=new T.Quaternion(),
  turn=new T.Quaternion(),bow=new T.Quaternion(),tilt=new T.Quaternion(),up=new T.Vector3(0,1,0),
  right=new T.Vector3(),forward=new T.Vector3();
 let yaw=0,pitch=0,gesture=null,age=0,requiresTalk=false,layer=false,last=null;
 const sample={x:undefined},liveSite={id:site.id,p:site.p,yaw:site.yaw};
 function targetFor(player,frame){
  if(!arrival(player)){sample.x=undefined;last=null;return null;}
  const at=frame?.position??site.p,heading=frame?.yaw??site.yaw,talking=frame?.talking===true;
  if(!arrival(at)||!Number.isFinite(heading))return null;
  if(sample.x!==undefined&&Math.abs(player.x-sample.x)<.028&&Math.abs(player.z-sample.z)<.028&&
     Math.abs(player.y-sample.y)<.02&&Math.abs(at.x-sample.rx)<.028&&Math.abs(at.z-sample.rz)<.028&&
     Math.abs(at.y-sample.ry)<.02&&Math.abs(heading-sample.heading)<.025&&talking===sample.talking)return last;
  Object.assign(sample,{x:player.x,y:player.y,z:player.z,rx:at.x,ry:at.y,rz:at.z,heading,talking});
  liveSite.p=at;liveSite.yaw=heading;last=gazeTarget(liveSite,player,surface,talking);return last;
 }
 function beforeIdle(){if(layer){head.quaternion.copy(native);layer=false;}}
 function afterIdle(player,seconds,frame){
  const dt=Number.isFinite(seconds)?clamp(seconds,0,.10):0,target=targetFor(player,frame);
  const ease=1-Math.exp(-(target?8:6)*dt);
  yaw+=((target?.yaw??0)-yaw)*ease;pitch+=((target?.pitch??0)-pitch)*ease;
  if(gesture){age+=dt;if(!target||requiresTalk&&frame?.talking!==true||age>=gesture[0])gesture=null;}
  const rise=gesture&&Object.hasOwn(pillarGreetings,site.id)?Math.min(.14,gesture[0]*.32):null;
  const weight=!gesture?0:rise===null?Math.sin(Math.PI*age/gesture[0])**2:
   age<rise?Math.sin(Math.PI*.5*age/rise)**2:Math.cos(Math.PI*.5*(age-rise)/(gesture[0]-rise))**2;
  const dip=(gesture?.[1]??0)*weight,lean=(gesture?.[2]??0)*weight;
  if(Math.abs(yaw)<.0009&&Math.abs(pitch)<.0009&&Math.abs(dip)<.0009&&Math.abs(lean)<.0009)return;
  native.copy(head.quaternion);head.parent.getWorldQuaternion(parent);inverse.copy(parent).invert();
  const angle=(frame?.yaw??site.yaw)+yaw;
  right.set(Math.cos(angle),0,-Math.sin(angle));forward.set(Math.sin(angle),0,Math.cos(angle));
  turn.setFromAxisAngle(up,yaw);bow.setFromAxisAngle(right,pitch+dip).multiply(turn);
  tilt.setFromAxisAngle(forward,lean).multiply(bow);
  head.quaternion.copy(inverse).multiply(tilt).multiply(parent).multiply(native).normalize();
  layer=true;
 }
 return {beforeIdle,afterIdle,greet(player,frame,cue='hello'){
   const preset=cue==='hello'?(greetings[site.id]??pillarGreetings[site.id]):cue==='story'?listening[site.id]:null;
   if(!preset||gesture||!targetFor(player,frame))return false;
   gesture=preset;age=0;requiresTalk=frame?.talking===true;return true;
  },stop(){beforeIdle();yaw=pitch=0;gesture=null;sample.x=undefined;last=null;}};
}
