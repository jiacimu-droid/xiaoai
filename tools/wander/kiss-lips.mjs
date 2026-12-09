// A small, temporary deformation of the actual visible lip seam. It is not
// a head/body translation and does not change authored GLBs or expressions.
const profiles={
 player:{material:'Mobile_M_Face',count:3735,anchor:[2155],center:[0,1.30062,.07666]},
 companion:{material:'Mobile_Kazuha - Face',count:1674,anchor:[235],center:[0,1.40143,.13247]},
 sanemi:{material:'T_P0016_V00_C00_0_Face_Di.png',count:3215,anchor:[1201],center:[0,1.51844,.09411],anchorX:-.003268},
};
export const SEAM_TOUCH=.001;
export const MAX_LIP_SHIFT=.018;
const CONTACT_RADIUS=.012;
const CONTACT_DEPTH=.004;
const PLANE_MARGIN=.00025;

// The centre touches first. The soft strip around it can meet the plane,
// but cannot overshoot into the other face. Fall off toward the mouth corners.
export function lipContactOffset(depth,radius,blend){
 if(![depth,radius,blend].every(Number.isFinite)||radius<0||radius>=CONTACT_RADIUS||blend<=0||blend>1)return 0;
 const weight=radius<=CONTACT_RADIUS*.63?1:Math.max(0,1-(radius/CONTACT_RADIUS-.63)/.37);
 if(depth>0)return -Math.min(CONTACT_DEPTH,depth)*weight*blend;
 if(depth< -CONTACT_DEPTH)return 0;
 return Math.max(0,-depth-PLANE_MARGIN)*weight*blend;
}

// Only close gaps the two tiny patches can span. An already crossed pair,
// a face coming in from the back or an implausible side swipe is not contact.
export function lipApproach(distance,forward,blend){
 if(![distance,forward,blend].every(Number.isFinite)||distance<=.0001||
    distance>MAX_LIP_SHIFT*2||forward<=distance*.55||!(blend>0&&blend<=1))return 0;
 return blend*.5;
}

export function bindKissLips(T,root,role){
 const cfg=profiles[role];
 if(!cfg)return null;
 const meshes=[];
 root.traverse(o=>{if(o.isSkinnedMesh&&o.material?.name===cfg.material&&
     o.geometry.attributes.position?.count===cfg.count)meshes.push(o);});
 if(meshes.length!==1)return null;
 const mesh=meshes[0],g=mesh.geometry,p=g.attributes.position;
 let users=0;root.traverse(o=>{if(o.geometry===g)users++;});
 if(users!==1||!g.attributes.skinIndex||!g.attributes.skinWeight)return null;
 const v=()=>new T.Vector3(),tmp=v(),origin=v(),point=v(),asLocal=new T.Matrix3(),basis=new T.Matrix4();
 const center=new T.Vector3(...cfg.center);
 function sample(i,out){return mesh.getVertexPosition(i,out).applyMatrix4(mesh.matrixWorld);}
 function seam(out){
  out.set(0,0,0);
  for(const i of cfg.anchor)out.add(sample(i,tmp));
  return out.divideScalar(cfg.anchor.length);
 }
 const atRest=root.worldToLocal(seam(v()));
 if(atRest.distanceTo(center.clone().setX(cfg.anchorX??0))>.0025)return null;
 const rows=[];
 for(let i=0;i<p.count;i++){
  const w=root.worldToLocal(sample(i,point));
  const shape=Math.hypot((w.x-center.x)/.022,(w.y-center.y)/.011,(w.z-center.z)/.012);
  if(shape>=1)continue;
  // Both sides of coincident seam duplicates get the same weight.
  const k=shape<.18?1:(1-shape)**2*(1+2*shape);
  rows.push({i,k});
 }
 if(rows.length<10||rows.length>800||cfg.anchor.some(i=>!rows.some(r=>r.i===i)))return null;
 let active=false;
 const dx=v(),dy=v(),dz=v(),local=v(),base=v(),delta=v(),offset=v(),slot=cfg.anchor[0];
 function skinPoint(out,i){return mesh.applyBoneTransform(i,out).applyMatrix4(mesh.matrixWorld);}
 function restore(){
  if(!active)return;
  for(const {i,x,y,z} of rows)p.setXYZ(i,x,y,z);
  p.needsUpdate=true;active=false;
 }
 return {seam,restore,apply(worldDelta,plane){
  if(active||worldDelta.length()>MAX_LIP_SHIFT+.00001)return false;
  base.fromBufferAttribute(p,slot);skinPoint(origin.copy(base),slot);
  const d=.01;
  dx.copy(base);dx.x+=d;skinPoint(dx,slot).sub(origin).divideScalar(d);
  dy.copy(base);dy.y+=d;skinPoint(dy,slot).sub(origin).divideScalar(d);
  dz.copy(base);dz.z+=d;skinPoint(dz,slot).sub(origin).divideScalar(d);
  asLocal.setFromMatrix4(basis.makeBasis(dx,dy,dz));
  const determinant=asLocal.determinant();
  if(!Number.isFinite(determinant)||Math.abs(determinant)<1e-6)return false;
  local.copy(worldDelta).applyMatrix3(asLocal.invert());
  if(![local.x,local.y,local.z].every(Number.isFinite))return false;
  active=true;
  for(const row of rows){
   const {i,k}=row;row.x=p.getX(i);row.y=p.getY(i);row.z=p.getZ(i);
   delta.copy(local).multiplyScalar(k);
   p.setXYZ(i,row.x+delta.x,row.y+delta.y,row.z+delta.z);
   if(plane&&k>.15&&!cfg.anchor.includes(i)){
    sample(i,point).sub(plane.center);
    const depth=point.dot(plane.normal);
    const radius=point.addScaledVector(plane.normal,-depth).length();
    const correction=lipContactOffset(depth,radius,plane.blend);
    if(correction){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     offset.copy(plane.normal).multiplyScalar(correction).applyMatrix3(asLocal);
     p.setXYZ(i,x+offset.x,y+offset.y,z+offset.z);
     // Verify the individual skinned vertex; not every imported point has
     // exactly the same bone weights as the centre of the lips.
     const after=sample(i,point).sub(plane.center).dot(plane.normal);
     if(!Number.isFinite(after)||after>Math.max(depth,.0001))p.setXYZ(i,x,y,z);
    }
   }
  }
  p.needsUpdate=true;return true;
 }};
}

export function makeLipMeeting(T,a,b){
 if(!a||!b)return null;
 const v=()=>new T.Vector3(),start=v(),finish=v(),move=v(),other=v(),center=v(),normal=v(),opposite=v();
 let live=false;
 function restore(){a.restore();b.restore();live=false;}
 return {restore,apply(plan,blend){
  if(live)return null;
  a.seam(start);b.seam(finish);move.subVectors(finish,start);
  const before=move.length(),fwd=move.x*plan.x+move.z*plan.z;
  const factor=lipApproach(before,fwd,blend);
  if(!factor)return null;
  center.copy(start).add(finish).multiplyScalar(.5);
  normal.copy(move).multiplyScalar(1/before);
  const pressure=Math.max(0,(blend-.85)/.15);
  const planeA={center,normal,blend:Math.min(1,pressure)};
  const planeB={...planeA,normal:opposite.copy(normal).negate()};
  move.multiplyScalar(factor);
  if(!a.apply(move,planeA)||!b.apply(other.copy(move).negate(),planeB)){restore();return null;}
  a.seam(start);b.seam(finish);move.subVectors(finish,start);
  const distance=move.length();
  const remaining=move.x*plan.x+move.z*plan.z;
  // Verify deformed geometry, not predetermined anchors or the requested delta.
  if(!Number.isFinite(distance)||distance>before||remaining<-.0004){restore();return null;}
  live=true;
  return {before,distance,touched:distance<=SEAM_TOUCH};
 }};
}
