import {createLegPose} from './leg-pose.mjs';

const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function fallMotion(elapsed,contact,end){
 if(![elapsed,contact,end].every(Number.isFinite)||elapsed<=contact||elapsed>=end)return null;
 const t=elapsed-contact,remaining=end-elapsed;
 // Knees yield before the torso rotates; the recovery holds a crouch
 // a little after the torso is upright instead of reversing the fall.
 const build=ease((t-.045)/.29),release=ease(remaining/.56);
 const down=ease((t-.27)/.46)*ease((remaining-.22)/1.03);
 const crouch=build*release;
 return {crouch,down,tilt:1.49*down,asym:ease((t-.19)/.55)*ease(remaining/.85)};
}

export function bindFallMotion(T,root,legs){
 if(!legs?.every(l=>l?.[2]))return null;
 const ik=createLegPose(T);
 const q=()=>new T.Quaternion(),v=()=>new T.Vector3(),pos=b=>b.getWorldPosition(v());
 const probe=v();
 const sampled=[];
 root.traverse(o=>{
  if(!o.isSkinnedMesh||!o.geometry?.attributes?.position)return;
  const n=o.geometry.attributes.position.count;
  if(!n)return;
  const step=Math.max(1,Math.floor(n/52));
  for(let i=0;i<n;i+=step)sampled.push([o,i]);
 });
 if(sampled.length<24)return null;
 const nodes=[...new Set(legs.flat())];
 const base=nodes.map(node=>({node,p:node.position.clone(),q:node.quaternion.clone()}));
 const savedRoot={p:v(),q:q()};
 let active=false;
 function restore(){
  if(!active)return;
  for(const e of base){e.node.position.copy(e.p);e.node.quaternion.copy(e.q);}
  root.position.copy(savedRoot.p);root.quaternion.copy(savedRoot.q);
  root.updateMatrixWorld(true);active=false;
 }
 function apply(phase,axis,ground){
  if(active||!phase||!Number.isFinite(ground))return null;
  active=true;
  for(const e of base){e.p.copy(e.node.position);e.q.copy(e.node.quaternion);}
  savedRoot.p.copy(root.position);savedRoot.q.copy(root.quaternion);
  root.updateMatrixWorld(true);
  const hipCenter=pos(legs[0][0]).lerp(pos(legs[1][0]),.5);
  const hipLocal=root.worldToLocal(hipCenter.clone());
  const floor=ground+.025;
  const standingHeight=hipCenter.y-floor;
  const hipTarget=hipCenter.clone();
  hipTarget.y=floor+standingHeight*(1-.38*phase.crouch-.40*phase.down);
  root.quaternion.premultiply(q().setFromAxisAngle(axis,phase.tilt));
  root.updateMatrixWorld(true);
  root.position.add(hipTarget.sub(root.localToWorld(hipLocal.clone())));
  root.updateMatrixWorld(true);
  const forward=new T.Vector3(0,0,1).applyQuaternion(root.quaternion);
  let legsPosed=0;
  for(const [i,l] of legs.entries()){
   const H=pos(l[0]),F=pos(l[2]);
   const fold=phase.crouch*(i===0?.22:.16)+phase.down*(i===0?.24:.13);
   const target=H.clone().lerp(F,1-fold).addScaledVector(forward,
    phase.crouch*(i===0?.19:.16)+phase.down*(i===0?.11:.19));
   if(ik.solve(l,target,forward))legsPosed++;
  }
  root.updateMatrixWorld(true);
  let lowest=Infinity;
  for(const [mesh,i] of sampled){
   if(!mesh.visible)continue;
   mesh.getVertexPosition(i,probe).applyMatrix4(mesh.matrixWorld);
   if(Number.isFinite(probe.y))lowest=Math.min(lowest,probe.y);
  }
  // Let feet settle during the yield; once down, anchor the rendered
  // silhouette to the actual terrain rather than a fixed pivot height.
  const correction=Number.isFinite(lowest)?Math.max(-.47,Math.min(.42,floor-lowest)):0;
  const lock=Math.max(phase.down,ease(phase.crouch/.55)*.80);
  root.position.y+=correction*lock;
  root.updateMatrixWorld(true);
  const bend=legs.map(l=>{
   const h=pos(l[0]),k=pos(l[1]),f=pos(l[2]);
   return Math.PI-h.sub(k).angleTo(f.sub(k));
  });
  return {legsPosed,bend,edgeClearance:Number.isFinite(lowest)?lowest+correction*lock-ground:null};
 }
 return {apply,restore};
}
