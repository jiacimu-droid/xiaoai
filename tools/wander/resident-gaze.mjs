const rigs=Object.freeze({
 xiaohua:Object.freeze({head:'Bip01_Head01',neck:'Bip01_Neck01',yaw:.34,eye:1.46}),
 xiaoyan:Object.freeze({head:'Bip01_Head',neck:'Bip01_Neck',yaw:.25,eye:1.50}),
 ximen:Object.freeze({head:'Bip01_Head',neck:'Bip01_Neck',yaw:.32,eye:1.60}),
 yeyan:Object.freeze({head:'Bip01_Head',neck:'Bip01_Neck',yaw:.30,eye:1.61}),
});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const arrival=(v)=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
export const residentRig=id=>typeof id==='string'&&Object.hasOwn(rigs,id)?rigs[id]:null;
// Look at the actual nearby player only. Check the same walk surface from
// just outside the resident's own collider, not from inside their body.
export function gazeTarget(site,player,surface){
 const r=residentRig(site?.id),p=site?.p;
 if(!r||!arrival(player)||!arrival(p)||!Number.isFinite(site.yaw)||Math.abs(player.y-p.y)>.27)return null;
 const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);
 if(d<.60||d>=3.22)return null;
 const raw=Math.atan2(dx,dz)-site.yaw,angle=Math.atan2(Math.sin(raw),Math.cos(raw));
 if(Math.abs(angle)>1.11)return null;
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
  turn=new T.Quaternion(),bow=new T.Quaternion(),up=new T.Vector3(0,1,0),right=new T.Vector3();
 let yaw=0,pitch=0,nod=-1,layer=false,last=null,lastX,lastY,lastZ;
 function targetFor(player){
  if(!arrival(player)){lastX=lastY=lastZ=undefined;last=null;return null;}
  if(lastX!==undefined&&Math.abs(player.x-lastX)<.028&&Math.abs(player.z-lastZ)<.028&&Math.abs(player.y-lastY)<.02)return last;
  lastX=player.x;lastY=player.y;lastZ=player.z;last=gazeTarget(site,player,surface);return last;
 }
 function beforeIdle(){if(layer){head.quaternion.copy(native);layer=false;}}
 function afterIdle(player,seconds){
  const dt=Number.isFinite(seconds)?clamp(seconds,0,.10):0,target=targetFor(player);
  const ease=1-Math.exp(-(target?8:6)*dt);
  yaw+=( (target?.yaw??0)-yaw)*ease;pitch+=( (target?.pitch??0)-pitch)*ease;
  if(nod>=0){nod+=dt;if(!target||nod>=.68)nod=-1;}
  const tip=nod<0?0:.17*Math.sin(Math.PI*nod/.68)**2;
  if(Math.abs(yaw)<.0009&&Math.abs(pitch)<.0009&&tip<.0009)return;
  native.copy(head.quaternion);
  head.parent.getWorldQuaternion(parent);
  inverse.copy(parent).invert();
  right.set(Math.cos(site.yaw+yaw),0,-Math.sin(site.yaw+yaw));
  turn.setFromAxisAngle(up,yaw);
  bow.setFromAxisAngle(right,pitch+tip).multiply(turn);
  head.quaternion.copy(inverse).multiply(bow).multiply(parent).multiply(native).normalize();
  layer=true;
 }
 return {beforeIdle,afterIdle,greet(player){
   if(nod>=0||!targetFor(player))return false;
   nod=0;return true;
  },stop(){beforeIdle();yaw=pitch=0;nod=-1;}};
}
