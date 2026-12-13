// A reversible seated overlay for the two calibrated rig topologies.
export function bindTeaSeatPose(T,actor,site="tea",together=false){
 const close=site==="river"&&together===true;
 const bench=site==="river"||site==="sofa"||site==="eastBench",sofa=site==="sofa";
 const {root,legs,arms}=actor;
 if(!root||!legs?.length||!arms?.length)return null;
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 const pos=o=>o.getWorldPosition(V()),quat=o=>o.getWorldQuaternion(Q());
 const firstRoot=root.position.clone();
 const key=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
 const aux=new Map();
 root.traverse(o=>{if(o.isBone)aux.set(key(o.name),o);});
 const spine=aux.get('spine01');
 const under=(a,t)=>{for(let k=a?.parent;k;k=k.parent)if(k===t)return true;return false;};
 const trouser=actor.role==='companion'?[aux.get('trousersla01'),aux.get('trousersra01')]:[];
 const hanging=actor.role==='companion'?[
  ['overcoatbla02',1.10],['overcoatbra02',1.03],['overcoatbcba02',1.03],
  ['overcoatbla03',.60],['overcoatbra03',.51],['overcoatbcba03',.51],
  ['hemsrb12',.51],['hemsrb13',.73],['hemslb12',.51],['hemslb13',.73],
 ].map(([k,t])=>[aux.get(k),t]).filter(([b])=>b):[];
 const lean=spine?.isBone&&arms.every(x=>under(x.joints[0],spine))&&legs.every(x=>!under(x[0],spine))?spine:null;
 if(close&&actor.role==="player"&&!lean)return null;
 const joints=[...legs.flat(),...arms.flatMap(x=>x.joints),...(lean?[lean]:[]),...trouser.filter(Boolean),...hanging.map(([b])=>b)];
 const saved=joints.map(j=>({j,p:j.position.clone(),q:j.quaternion.clone()}));
 function restore(){
  root.position.copy(firstRoot);
  for(const {j,p,q} of saved){j.position.copy(p);j.quaternion.copy(q);}
  root.updateMatrixWorld(true);
 }
 const align=(j,oldDir,newDir,oldQ=quat(j))=>{
  const d=Q().setFromUnitVectors(oldDir.clone().normalize(),newDir.clone().normalize());
  j.quaternion.copy(quat(j.parent).invert().multiply(oldQ.premultiply(d)));j.updateWorldMatrix(false,true);return d;
 };
 const place=(j,p)=>{j.position.copy(j.parent.worldToLocal(p.clone()));j.updateWorldMatrix(false,true);};
 const dir=root.rotation.y;
 const forward=V().set(Math.sin(dir),0,Math.cos(dir)),right=V().set(Math.cos(dir),0,-Math.sin(dir)),down=V().set(0,-1,0);
 root.updateMatrixWorld(true);
 const leg0=legs.map(([h,k,f])=>{
  const H=pos(h),K=pos(k),F=pos(f);
  return {H,F,upper:K.clone().sub(H),lower:F.clone().sub(K)};
 });
 if(leg0.some(l=>[l.upper.length(),l.lower.length()].some(n=>n<.20||n>.55)))return null;
 const twoBone=(H,F,l1,l2,hint)=>{
  const ray=F.clone().sub(H),d=ray.length();
  if(d<.05||d>l1+l2-.001||d<Math.abs(l1-l2)+.001)return null;
  ray.divideScalar(d);
  const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x));
  const off=hint.clone().addScaledVector(ray,-hint.dot(ray));
  return off.length()<.01?null:H.clone().addScaledVector(ray,x).addScaledVector(off.normalize(),y);
 };
 function fold(phase){
  restore();
  const t=Math.max(0,Math.min(1,phase)),a=t*t*(3-2*t);
  if(a===0)return true;
  const footPitch=bench?0:2.68*a;
  const tick=Math.min(11.99999,t*12),i=Math.floor(tick);
  // Measured sole corrections at twelve intervals for these two shoe rigs.
  const sole=actor.role==='companion'?[0,.021,.045,.078,.087,.073,.049,.023,.005,0,0,0,0]:
    [0,.014,.035,.062,.066,.052,.031,.008,0,0,0,0,0];
  const footLift=bench?.006*Math.sin(Math.PI*t)+(actor.role==='companion'?.022*a:.021*a):Math.max(0,Math.sin(footPitch)*.133-.067)+T.MathUtils.lerp(sole[i],sole[i+1],tick-i);
  const vectors=leg0.map(({H,upper,lower})=>{
   const s=Math.sign(right.dot(H.clone().sub(pos(root))))||1;
   const hi=forward.clone().addScaledVector(down,bench?(sofa?-.31:actor.role==='companion'?.044:.09):.37).addScaledVector(right,s*.03).normalize();
   const lo=(bench?down.clone().addScaledVector(forward,.068):forward.clone().negate().addScaledVector(down,.19)).addScaledVector(right,s*.018).normalize();
   return {u:upper.clone().normalize().lerp(hi,a).normalize().multiplyScalar(upper.length()),
    l:lower.clone().normalize().lerp(lo,a).normalize().multiplyScalar(lower.length())};
  });
  root.position.y=firstRoot.y+leg0.reduce((sum,r,i)=>sum+r.F.y+footLift-r.H.y-vectors[i].u.y-vectors[i].l.y,0)/2;
  root.updateMatrixWorld(true);
  for(let i=0;i<legs.length;i++){
   const [h,k,f,m]=legs[i],H=pos(h),K=pos(k),F=pos(f);
   const u=K.clone().sub(H),l=F.clone().sub(K),w=vectors[i];
   const newK=H.clone().add(w.u),newF=newK.clone().add(w.l),footQ=quat(f);
   const d=align(h,u,w.u),cuff=trouser[i];
   if(cuff){
    const offset=pos(cuff).sub(H),old=quat(cuff);
    place(cuff,H.clone().add(offset.applyQuaternion(d)));
    cuff.quaternion.copy(quat(cuff.parent).invert().multiply(old.premultiply(d)));cuff.updateWorldMatrix(false,true);
   }
   if(m){
    place(m,H.clone().add(pos(m).sub(H).applyQuaternion(d)));
    m.quaternion.copy(quat(m.parent).invert().multiply(quat(m).premultiply(d)));
    align(k,l,w.l);place(k,newK);place(f,newF);
   }else align(k,pos(f).sub(pos(k)),w.l);
   f.quaternion.copy(quat(f.parent).invert().multiply(footQ.premultiply(Q().setFromAxisAngle(right,footPitch))));
   root.updateMatrixWorld(true);
  }
  const cloth=T.MathUtils.smoothstep(a,.46,1);
  for(const [tail,angle] of hanging){
   const desired=quat(tail).premultiply(Q().setFromAxisAngle(right,angle*cloth*(bench?.73:1)));
   tail.quaternion.copy(quat(tail.parent).invert().multiply(desired));tail.updateWorldMatrix(false,true);
  }
  if(lean){
   const desired=quat(lean).premultiply(Q().setFromAxisAngle(right,.11*a));
   // Turn the upper body from the lower spine, never shift the feet or
   // rotate the entire seated root. The flat companion rig stays the support.
   if(close&&actor.role==='player')desired.premultiply(Q().setFromAxisAngle(forward,.225*T.MathUtils.smoothstep(t,.60,1)));
   lean.quaternion.copy(quat(lean.parent).invert().multiply(desired));root.updateMatrixWorld(true);
  }
  for(let i=0;i<arms.length;i++){
   const {joints:[h,k,f],flat}=arms[i],A=pos(h),E=pos(k),F=pos(f);
   const u=E.clone().sub(A),l=F.clone().sub(E),bounds=u.length()+l.length();if(bounds<.23)continue;
   const thigh=pos(legs[i][0]),knee=pos(legs[i][1]),desired=thigh.clone().lerp(knee,.66);
   const side=Math.sign(right.dot(A.clone().sub(pos(root))))||1;
   desired.y=Math.max(desired.y+.085,A.y-bounds*.86);
   const inside=close&&(actor.role==="player"?side<0:side>0);
   const request=desired.addScaledVector(right,side*(inside?-.036:.020)).sub(A),d=request.length();if(d<.03)continue;
   const end=F.clone().lerp(A.clone().addScaledVector(request,Math.min(d,bounds*.91)/d),a);
   const next=twoBone(A,end,u.length(),l.length(),down.clone().addScaledVector(right,side*(inside?.015:.35)));if(!next)continue;
   const wristQ=quat(f),oldE=quat(k),newLower=end.clone().sub(next);
   align(h,u,next.clone().sub(A));
   if(flat){align(k,l,newLower,oldE);place(k,next);place(f,end);}
   else align(k,pos(f).sub(pos(k)),newLower);
   f.quaternion.copy(quat(f.parent).invert().multiply(wristQ));root.updateMatrixWorld(true);
  }
  return true;
 }
 return {fold,restore};
}
