// A player-selected pose, not a guess at anyone's emotion. This original
// character has distinct artist-weighted brows, lip corners and cheeks.
const measured={
 eyebrow_L:22,eyebrow_R:22,mouth_cheek_L:36,mouth_cheek_R:36,mouth:263
};
const laugh={eyebrow_L:[0,.001,0],eyebrow_R:[0,.001,0],mouth_L:[.005,.008,0],mouth_R:[-.005,.008,0],mouth_cheek_L:[.003,.005,0],mouth_cheek_R:[-.003,.005,0]};
const patterns={
 blowKiss:{mouth_L:[-.003,.001,.002],mouth_R:[.003,.001,.002],mouth_t_L:[-.001,.001,.004],mouth_t_R:[.001,.001,.004],mouth_b_L:[-.001,-.001,.004],mouth_b_R:[.001,-.001,.004]},
 sad:{eyebrow_L:[.001,.003,0],eyebrow_R:[-.001,.003,0],mouth_L:[.001,-.005,0],mouth_R:[-.001,-.005,0],mouth_cheek_L:[0,-.002,0],mouth_cheek_R:[0,-.002,0]},
 smile:{mouth_L:[.005,.006,0],mouth_R:[-.005,.006,0],mouth_t_L:[.002,.003,0],mouth_t_R:[-.002,.003,0],mouth_b_L:[.002,.003,0],mouth_b_R:[-.002,.003,0],mouth_cheek_L:[.002,.003,0],mouth_cheek_R:[-.002,.003,0]},
 brow:{eyebrow_L:[0,.011,0],eyebrow_R:[0,.002,0]},
 pout:{eyebrow_L:[-.002,-.006,0],eyebrow_R:[.002,-.006,0],mouth_L:[0,-.004,.002],mouth_R:[0,-.004,.002]},
 coverLaugh:laugh,happy:laugh,
 shy:{mouth_L:[.003,.004,0],mouth_R:[0,.001,0],eyebrow_L:[0,-.002,0],eyebrow_R:[0,-.003,0]},
 shrug:{eyebrow_L:[0,.010,0],eyebrow_R:[0,.003,0],mouth_L:[0,-.003,0],mouth_R:[0,.001,0]},
 cheer:{...laugh,mouth_b_L:[0,-.008,0],mouth_b_R:[0,-.008,0],mouth_t_L:[0,.003,0],mouth_t_R:[0,.003,0]},
 surprise:{eyebrow_L:[0,.013,0],eyebrow_R:[0,.013,0],mouth_t_L:[0,.002,0],mouth_t_R:[0,.002,0],mouth_b_L:[0,-.006,0],mouth_b_R:[0,-.006,0]}
};
export const expressionKind=kind=>Object.hasOwn(patterns,kind);
export function bindFaceExpression(T,root,role){
 if(role!=='player')return null;
 const parts=new Map(),faces=[];
 root.traverse(o=>{
  if(o.isBone)parts.set(o.name,parts.has(o.name)?null:o);
  if(o.isSkinnedMesh&&o.material?.name==='Mobile_M_Face'&&o.geometry.attributes.position?.count===3735)faces.push(o);
 });
 if(faces.length!==1)return null;
 const {geometry,skeleton}=faces[0],si=geometry.attributes.skinIndex,sw=geometry.attributes.skinWeight;
 if(!si||!sw||si.count!==3735||sw.count!==si.count)return null;
 const head=parts.get('head'),mouth=parts.get('mouth'),names=[...new Set(Object.values(patterns).flatMap(Object.keys))];
 if(!head?.parent||mouth?.parent!==head||names.some(n=>!parts.get(n)||!skeleton.bones.includes(parts.get(n))||
   parts.get(n).parent!==(n.startsWith('mouth_')&&!n.startsWith('mouth_cheek')?mouth:head)))return null;
 const expected=new Map(Object.entries(measured).map(([name,count])=>[skeleton.bones.indexOf(parts.get(name)),count]));
 const counts=new Map(),weighted=new Set();
 for(let i=0;i<si.count;i++){
  const j=si.getX(i);
  if(expected.has(j)&&sw.getX(i)>.3)counts.set(j,(counts.get(j)??0)+1);
  for(const axis of ['X','Y','Z','W'])if(sw['get'+axis](i)>.05)weighted.add(skeleton.bones[si['get'+axis](i)]);
 }
 if([...expected].some(([j,n])=>j<0||counts.get(j)!==n)||names.some(n=>!weighted.has(parts.get(n))))return null;
 const bones=new Map(names.map(n=>[n,{node:parts.get(n),base:parts.get(n).position.clone()}]));
 const ori=new T.Quaternion(),base=new T.Vector3(),delta=new T.Vector3(),world=new T.Vector3();
 root.updateMatrixWorld(true);head.getWorldQuaternion(ori).invert();
 const local=root.getWorldQuaternion(new T.Quaternion()).premultiply(ori);
 let active=null;
 function restore(){
  if(active===null)return;
  for(const key of Object.keys(patterns[active])){const {node,base:saved}=bones.get(key);node.position.copy(saved);}
  active=null;head.updateWorldMatrix(false,true);
 }
 function apply(kind,weight){
  if(active!==null||!expressionKind(kind)||!Number.isFinite(weight)||weight<=0)return false;
  weight=Math.min(weight,1);head.getWorldQuaternion(ori);ori.multiply(local);
  for(const [key,[x,y,z]] of Object.entries(patterns[kind])){
   const {node,base:saved}=bones.get(key);saved.copy(node.position);
   node.getWorldPosition(base);
   delta.set(x*weight,y*weight,z*weight).applyQuaternion(ori);
   world.copy(base).add(delta);
   node.position.copy(node.parent.worldToLocal(world));
  }
  active=kind;head.updateWorldMatrix(false,true);return true;
 }
 return {apply,restore};
}
