// The shipped companion has no eyelid bones. Calibrated against its original
// head and optical geometry; runtime-only local morphs, no exported asset.
// A cast with unknown meshes or authored morphs keeps its original gaze only.
const FACE='Mobile_Kazuha - Face';
const bounds=[
 [-.09195,1.36982,.01549,.09195,1.58748,.14815],
 [-.05410,1.44276,.10822,.05410,1.47454,.11460],
];
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};

export function companionBlinkDelta(x,y,z,optical){
 const p=Math.abs(x)-.043, center=1.451+.103*p;
 if(optical)return {up:.94*(center-y),depth:-.0017};
 const wx=smooth((.034-Math.abs(p))/.013),wy=smooth((.022-Math.abs(y-1.456))/.007);
 return {up:.94*(center-y)*wx*wy*smooth((z-.089)/.015),depth:0};
}

// Inner and outer lip seams have nearly identical elevations when closed;
// identify both sides by calibrated seam samples, not a simple y threshold.
const upper=[2,3,5,237,238,104],lower=[93,94,97,98,100,102];
const inner=[395,396,400,402,404,660,669,670,671,676,677,678,679,680,681,682,683,684,685];
const seamMatch=(p,points)=>points.some(q=>Math.hypot(Math.abs(p.x)-Math.abs(q.x),p.y-q.y,p.z-q.z)<.000065);
function mouthTarget(T,pos,mesh,head,points,toLocal){
 if(points[237].distanceTo(new T.Vector3(0,1.39967,.12920))>.00035||
    points[93].distanceTo(new T.Vector3(0,1.39976,.12884))>.00035||
    points[238].distanceTo(new T.Vector3(.00430,1.39970,.12873))>.00035)return null;
 const a=upper.map(i=>points[i]),b=lower.map(i=>points[i]),c=inner.map(i=>points[i]);
 const out=new Float32Array(pos.count*3),delta=new T.Vector3(),skin=mesh.geometry.attributes.skinIndex;
 let teeth=0;
 for(let i=0;i<points.length;i++){
  const p=points[i],{x,y,z}=p,bone=mesh.skeleton.bones[skin.getX(i)];
  let up=0,depth=0;
  if(bone?.name==='+ToothBone_D_A01'){teeth++;up=-.006;depth=-.002;}
  else if(bone===head&&y>1.373&&y<1.411&&Math.abs(x)<.040&&z>.090){
   const edge=1.4003-.046*Math.abs(x),side=smooth((.017-Math.abs(x))/.008);
   const upperLip=seamMatch(p,a),lowerLip=seamMatch(p,b);
   const lowerLine=lowerLip||seamMatch(p,c)?1:smooth((edge-y)/.002)*smooth((y-1.374)/.019);
   const upperLine=upperLip?1:smooth((y-edge)/.002)*smooth((1.410-y)/.006);
   up=(.00145*upperLine-.0075*lowerLine)*Math.max(side,smooth((.040-Math.abs(x))/.023)*smooth((z-.091)/.026)*.45);
   if(upperLip)up=.00145*side;
   if(lowerLip)up=-.0072*side;
  }
  if(up||depth)delta.set(0,up,depth).applyMatrix3(toLocal).toArray(out,i*3);
 }
 if(teeth!==60)return null;
 const shape=new T.BufferAttribute(out,3);shape.name='WanderCompanionSpeech';return shape;
}

// Distinct mouth corners and inner brows. Mouth opening remains the
// independent playback track so an expression survives a spoken syllable.
export function companionMoodDelta(kind,x,y,z){
 const a=Math.abs(x),depth=smooth((z-.094)/.020);
 const mouth=smooth((.037-a)/.019)*smooth((a-.004)/.014)*smooth((.015-Math.abs(y-1.398))/.010)*depth;
 const brow=smooth((.014-Math.abs(a-.029))/.009)*smooth((.011-Math.abs(y-1.486))/.006)*depth;
 if(kind==='smile')return .0051*mouth+.0014*brow;
 if(kind==='sad')return -.0034*mouth+.0073*brow;
 if(kind==='curious')return .0092*brow+.0012*mouth;
 if(kind==='surprise')return .012*brow-.008*mouth*smooth((1.402-y)/.008);
 if(kind==='coverLaugh'||kind==='happy')return .0078*mouth-.0015*brow;
 if(kind==='shy')return (x>0?.004:.0015)*mouth-.003*brow;
 if(kind==='shrug')return (x>0?.011:.003)*brow-(x>0?.001:.003)*mouth;
 if(kind==='cheer')return (.010-.014*smooth((1.40-y)/.011))*mouth+.003*brow;
 return 0;
}
function moodTargets(T,pos,mesh,head,points,toLocal){
 const skin=mesh.geometry.attributes.skinIndex,delta=new T.Vector3();
 return ['smile','sad','curious','surprise','coverLaugh','happy','shy','shrug','cheer','blowKiss'].map(kind=>{
  const out=new Float32Array(pos.count*3);
  for(const [i,{x,y,z}] of points.entries()){
   if(mesh.skeleton.bones[skin.getX(i)]!==head)continue;
   const up=companionMoodDelta(kind,x,y,z);
   if(kind==='blowKiss'){
    const lips=smooth((.035-Math.abs(x))/.018)*smooth((.010-Math.abs(y-1.398))/.007)*smooth((z-.111)/.016);
    if(lips)delta.set(-.13*x*lips,0,.0035*lips).applyMatrix3(toLocal).toArray(out,i*3);
   }else if(up)delta.set(0,up,0).applyMatrix3(toLocal).toArray(out,i*3);
  }
  const shape=new T.BufferAttribute(out,3);shape.name='WanderCompanion'+kind;return shape;
 });
}

export function bindCompanionBlink(T,root,head,eyes){
 const faces=[];
 root.traverse(o=>{if(o.isSkinnedMesh&&o.material?.name===FACE&&o.geometry?.attributes?.position?.count===1674)faces.push(o);});
 if(faces.length!==1||!eyes.isSkinnedMesh||eyes.geometry?.attributes?.position?.count!==242)return null;
 const meshes=[faces[0],eyes];
 const shared=meshes.map(()=>0);
 root.traverse(o=>{if(o.isMesh)for(const [i,m] of meshes.entries())if(o.geometry===m.geometry)shared[i]++;});
 if(shared.some(n=>n!==1)||meshes.some(m=>Object.keys(m.geometry.morphAttributes).length||m.morphTargetInfluences?.length))return null;
 let mouth=null,mood=[];
 const rootInverse=new T.Matrix4().copy(root.matrixWorld).invert(),world=new T.Vector3(),delta=new T.Vector3(),morphs=[];
 for(const [n,m] of meshes.entries()){
  const pos=m.geometry.attributes.position,idx=m.geometry.attributes.skinIndex,w=m.geometry.attributes.skinWeight;
  if(!idx||!w||idx.count!==pos.count||w.count!==pos.count)return null;
  const changes=new Float32Array(pos.count*3),toLocal=new T.Matrix3().setFromMatrix4(rootInverse.clone().multiply(m.matrixWorld).invert());
  const box=new T.Box3(),counts=[0,0],points=[];let headOnly=0;
  for(let i=0;i<pos.count;i++){
   m.getVertexPosition(i,world).applyMatrix4(m.matrixWorld).applyMatrix4(rootInverse);
   const {x,y,z}=world;
   if(![x,y,z].every(Number.isFinite))return null;
   box.expandByPoint(world);if(n===0)points.push(world.clone());
   if(n===0){
    if(m.skeleton.bones[idx.getX(i)]!==head||w.getX(i)<.995)continue;
    headOnly++;
   }
   const {up,depth}=companionBlinkDelta(x,y,z,n===1);
   if(Math.abs(up)<1e-8&&!depth)continue;
   counts[x<0?0:1]++;
   delta.set(0,up,depth).applyMatrix3(toLocal).toArray(changes,i*3);
  }
  const ends=[...box.min.toArray(),...box.max.toArray()];
  if(ends.some((v,i)=>Math.abs(v-bounds[n][i])>.0008)||n===0&&(headOnly!==1554||counts.some(v=>v<290||v>315))||
     n===1&&counts.some(v=>v!==121))return null;
  const attr=new T.BufferAttribute(changes,3);attr.name='WanderCompanionBlink';
  morphs.push(attr);if(n===0){mouth=mouthTarget(T,pos,m,head,points,toLocal);if(mouth)mood=moodTargets(T,pos,m,head,points,toLocal);}
 }
 // Commit only when both tracks passed. Per-frame work is just two weights.
 for(const [i,m] of meshes.entries()){
  m.geometry.morphTargetsRelative=true;
  m.geometry.morphAttributes.position=i===0&&mouth?[morphs[i],mouth,...mood]:[morphs[i]];
  m.updateMorphTargets();
 }
 return {set(weight){for(const m of meshes)m.morphTargetInfluences[0]=weight;},
  speech:mouth?weight=>meshes[0].morphTargetInfluences[1]=weight:null,
  mood:mood.length===10?(kind,weight)=>{
   const influence=meshes[0].morphTargetInfluences;
   influence[2]=kind==='smile'?weight:0;influence[3]=kind==='sad'?weight:0;influence[4]=kind==='curious'?weight:0;
   influence[5]=kind==='surprise'?weight:0;influence[6]=kind==='coverLaugh'?weight:0;influence[7]=kind==='happy'?weight:0;
   influence[8]=kind==='shy'?weight:0;influence[9]=kind==='shrug'?weight:0;influence[10]=kind==='cheer'?weight:0;influence[11]=kind==='blowKiss'?weight:0;
  }:null};
}
