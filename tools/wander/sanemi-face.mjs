// Verified converted Sanemi rig only. Drive actual lip/brow bones; no eye,
// hair, scar, jaw or whole-face transform and no asset replacement.
const faceMaterial='T_P0016_V00_C00_0_Face_Di.png';
const controls=['L','R'].flatMap(side=>[
 [side+'_LipCorner',.0064,-.0047,.0020],
 [side+'_UpperLipE_1',.0045,-.0028,.0014],
 [side+'_LowerLipD_1',.0031,-.0023,.0012],
 [side+'_BrowSkinA_1',.0011,.0063,0],
 [side+'_BrowSkinB_1',.0007,.0045,0],
 [side+'_BrowSkinC_1',0,.0022,0],
]);
export function bindSanemiFace(T,root){
 const byName=new Map(),faces=[];
 root.traverse(o=>{
  if(o.isBone)byName.set(o.name,byName.has(o.name)?null:o);
  if(o.isSkinnedMesh&&o.material?.name===faceMaterial&&o.geometry?.attributes?.position?.count===3215)faces.push(o);
 });
 const head=byName.get('C_Head_1');
 if(faces.length!==1||head?.parent?.name!=='C_Neck_1')return null;
 const m=faces[0],j=m.geometry.attributes.skinIndex,w=m.geometry.attributes.skinWeight;
 if(!j||!w||j.count!==3215||w.count!==3215)return null;
 const lookup=new Map();
 for(const [name] of controls){const b=byName.get(name),i=m.skeleton.bones.indexOf(b);if(!b?.parent||i===-1)return null;lookup.set(i,0);}
 for(let i=0;i<j.count;i++)for(const a of ['X','Y','Z','W'])if(w['get'+a](i)>.18){
  const n=j['get'+a](i);if(lookup.has(n))lookup.set(n,lookup.get(n)+1);
 }
 if([...lookup.values()].some(n=>n<9||n>70))return null;
 const entries=controls.map(([n,smile,sad,out])=>({b:byName.get(n),base:byName.get(n).position.clone(),smile,sad,out:n[0]==='L'?out:-out}));
 const inv=new T.Quaternion(),baseDir=new T.Quaternion(),axis=new T.Quaternion(),v=new T.Vector3(),p=new T.Vector3();
 root.updateWorldMatrix(true,true);
 head.getWorldQuaternion(inv).invert();root.getWorldQuaternion(baseDir).premultiply(inv);
 let active=false;
 return {
  neutral(){if(active){for(const e of entries)e.b.position.copy(e.base);head.updateWorldMatrix(false,true);active=false;}},
  apply(kind,weight){
   if(active||!(kind==='blowKiss'||kind==='smile'||kind==='sad'||kind==='curious'||kind==='surprise'||kind==='coverLaugh'||kind==='happy'||kind==='shy'||kind==='shrug'||kind==='cheer')||!Number.isFinite(weight)||weight<=0)return false;
   weight=Math.min(1,weight);head.getWorldQuaternion(axis).multiply(baseDir);
   for(const e of entries){
    e.base.copy(e.b.position);
    e.b.getWorldPosition(p);
    const name=e.b.name,brow=name.includes('_Brow');
    const offset=kind==='curious'?(name.startsWith('L_Brow')?e.sad*1.55:name.startsWith('R_Brow')?-e.sad*.24:0):
      kind==='surprise'?(brow?e.sad*1.42:name.includes('LowerLip')?-.0065:name.includes('UpperLip')?.002:0):
      kind==='coverLaugh'||kind==='happy'?(brow?0:e.smile*1.28):
      kind==='shy'?(brow?-e.sad*.35:e.smile*(name.startsWith('R_')?.85:.22)):
      kind==='shrug'?(brow?e.sad*(name.startsWith('R_')?1.30:.25):e.smile*-.30):
      kind==='cheer'?(brow?e.sad*.38:name.includes('LowerLip')?-.006:e.smile*1.45):kind==='blowKiss'?0:e[kind];
    v.set(kind==='blowKiss'&&!brow?-e.out*weight:kind==='smile'||kind==='coverLaugh'||kind==='happy'||kind==='cheer'?e.out*weight:0,offset*weight,kind==='blowKiss'&&!brow?.003*weight:0).applyQuaternion(axis);
    e.b.position.copy(e.b.parent.worldToLocal(p.add(v)));
   }
   active=true;head.updateWorldMatrix(false,true);return true;
  },
 };
}
