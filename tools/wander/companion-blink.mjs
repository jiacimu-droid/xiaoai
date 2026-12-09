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

export function bindCompanionBlink(T,root,head,eyes){
 const faces=[];
 root.traverse(o=>{if(o.isSkinnedMesh&&o.material?.name===FACE&&o.geometry?.attributes?.position?.count===1674)faces.push(o);});
 if(faces.length!==1||!eyes.isSkinnedMesh||eyes.geometry?.attributes?.position?.count!==242)return null;
 const meshes=[faces[0],eyes];
 const shared=meshes.map(()=>0);
 root.traverse(o=>{if(o.isMesh)for(const [i,m] of meshes.entries())if(o.geometry===m.geometry)shared[i]++;});
 if(shared.some(n=>n!==1)||meshes.some(m=>Object.keys(m.geometry.morphAttributes).length||m.morphTargetInfluences?.length))return null;
 const rootInverse=new T.Matrix4().copy(root.matrixWorld).invert(),world=new T.Vector3(),delta=new T.Vector3(),morphs=[];
 for(const [n,m] of meshes.entries()){
  const pos=m.geometry.attributes.position,idx=m.geometry.attributes.skinIndex,w=m.geometry.attributes.skinWeight;
  if(!idx||!w||idx.count!==pos.count||w.count!==pos.count)return null;
  const changes=new Float32Array(pos.count*3),toLocal=new T.Matrix3().setFromMatrix4(rootInverse.clone().multiply(m.matrixWorld).invert());
  const box=new T.Box3(),counts=[0,0];let headOnly=0;
  for(let i=0;i<pos.count;i++){
   m.getVertexPosition(i,world).applyMatrix4(m.matrixWorld).applyMatrix4(rootInverse);
   const {x,y,z}=world;
   if(![x,y,z].every(Number.isFinite))return null;
   box.expandByPoint(world);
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
  morphs.push(attr);
 }
 // Commit only when both tracks passed. Per-frame work is just two weights.
 for(const [i,m] of meshes.entries()){
  m.geometry.morphTargetsRelative=true;
  m.geometry.morphAttributes.position=[morphs[i]];
  m.updateMorphTargets();
 }
 return {set(weight){for(const m of meshes)m.morphTargetInfluences[0]=weight;}};
}
