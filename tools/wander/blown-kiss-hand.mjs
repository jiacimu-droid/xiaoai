// The wrist IK gets the hand to the mouth; this layer sets the palm plane
// and unfurls the actual fingers on the release. It never moves another actor.
const ids=['thumb','index','middle','ring','pinky'];
const key=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export function bindBlownKissHand(T,root,wrist,role){
 const byName=new Map();root.traverse(o=>{if(o.isBone)byName.set(key(o.name),o);});
 const get=s=>byName.get(key(s));
 const fingers=ids.map((d,i)=>role==='sanemi'?[1,2,3,4,'End'].map(j=>get('R_Finger'+'ABCDE'[i]+'_'+j)).filter(Boolean):
  [1,2,3].map(j=>get(role==='player'?d+'_0'+j+'_R':(j===1?'':'c_')+d+j+'.r')));
 if(fingers.some(([a,b])=>!a||(a.parent!==wrist&&a.parent?.parent!==wrist)||b?.parent!==a))return null;
 const v=()=>new T.Vector3(),q=()=>new T.Quaternion(),pos=b=>b.getWorldPosition(v()),ori=b=>b.getWorldQuaternion(q());
 const basis=new T.Matrix4(),frame=(out,along,normal)=>q().setFromRotationMatrix(basis.makeBasis(out,along,normal));
 const put=(bone,world)=>{bone.quaternion.copy(ori(bone.parent).invert().multiply(world));bone.updateWorldMatrix(false,true);};
 function axes(){
  const origin=pos(wrist),along=pos(fingers[2][0]).sub(origin).normalize();
  const out=pos(fingers[1][0]).sub(pos(fingers[4][0]));
  out.addScaledVector(along,-out.dot(along)).normalize();
  return {origin,along,out,normal:out.clone().cross(along)};
 }
 const native=axes(),side=Math.sign(pos(fingers[0].at(-1)??fingers[0][1]).sub(native.origin).dot(native.normal));
 if(!side||native.normal.lengthSq()<.99)return null;
 const backup=fingers.flatMap(chain=>chain.slice(0,-1).map(bone=>({bone,native:q()})));
 let applied=false;
 return {
  restore(){if(!applied)return;for(const {bone,native} of backup)bone.quaternion.copy(native);applied=false;},
  apply(shape,weight){
   if(applied||weight<.001)return null;
   const {along,out,normal}=axes(),{direction,palm,open}=shape;
   const n=palm.clone().addScaledVector(direction,-palm.dot(direction)).normalize().multiplyScalar(side);
   const across=direction.clone().cross(n);
   const base=ori(wrist),delta=frame(across,direction,n).multiply(frame(out,along,normal).invert());
   put(wrist,base.clone().slerp(delta.multiply(base),weight));
   for(const e of backup)e.native.copy(e.bone.quaternion);
   applied=true;
   const live=axes(),fan=[.86,.14,.01,-.10,-.26];
   for(const [i,chain] of fingers.entries()){
    for(let j=0;j<chain.length-1;j++){
     const bone=chain[j],child=chain[j+1];if(child?.parent!==bone)continue;
     const from=pos(child).sub(pos(bone)).normalize();
     const spread=fan[i]*(.29+.71*open)*(j===0?1:.80);
     const curl=i===0?.18+.06*(1-open):(.41-.34*open)*(j===0?.55:1);
     const to=live.along.clone().addScaledVector(live.out,spread).addScaledVector(live.normal,curl*side).normalize();
     const start=ori(bone),end=q().setFromUnitVectors(from,to).multiply(start);
     put(bone,start.clone().slerp(end,weight));
    }
   }
   const result=axes();
   return {palm:result.normal.multiplyScalar(side),center:result.origin.lerp(pos(fingers[2][0]),.72),
    fingers:pos(fingers[1].at(-1)??fingers[1][1]).distanceTo(pos(fingers[4].at(-1)??fingers[4][1]))};
  }
 };
}
