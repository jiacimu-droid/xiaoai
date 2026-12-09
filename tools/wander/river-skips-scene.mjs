import {SKIP_WATER,skipTarget,skipShot} from './river-skips.mjs';

// Transient 3D effects on the existing river plane; no extra landmark assets.
export function makeSkipsScene(T){
 const group=new T.Group();group.name='RiverSkippingEffects';group.visible=false;
 const geometry=new T.RingGeometry(.91,1,44),pebbleShape=new T.SphereGeometry(.083,9,6);
 const pebbleMat=new T.MeshStandardMaterial({color:0x999ba1,roughness:.9});
 const pebble=new T.Mesh(pebbleShape,pebbleMat);pebble.scale.set(1,.47,.8);pebble.visible=false;
 group.add(pebble);
 function ring(color){
  const mat=new T.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new T.Mesh(geometry,mat);mesh.rotation.x=-Math.PI/2;mesh.visible=false;group.add(mesh);
  return mesh;
 }
 const guide=ring(0xffdf91),splashes=Array.from({length:3},()=>ring(0xdbf6ff));
 const segments=[.30,.28,.24];
 let role=null,round=null,shot=null,elapsed=0,visible=false,receipt=null;
 function arm(who,stage=null){
  const p=skipTarget(who,stage);if(!p)return false;
  role=who;round=stage;shot=null;elapsed=0;visible=false;receipt=null;group.visible=true;pebble.visible=false;
  splashes.forEach(r=>{r.visible=false;});
  guide.position.set(p.x,SKIP_WATER+.016,p.z);
  guide.scale.setScalar(p.radius);guide.material.opacity=.9;guide.visible=true;
  return true;
 }
 function throwStone(next){
  if(!next||next.role!==role||next.round!==round||shot)return false;
  shot=next;elapsed=0;visible=false;receipt=null;return true;
 }
 function frame(dt){
  if(!group.visible||!shot||receipt)return;
  elapsed+=Math.max(0,Math.min(.10,Number.isFinite(dt)?dt:0));
  const {points,z}=shot;
  let tStart=0;
  pebble.visible=false;
  for(let i=0;i<segments.length;i++){
   const duration=segments[i],age=elapsed-tStart-duration;
   const r=splashes[i],p=points[i+1];
   r.visible=age>=0&&age<.80;
   if(r.visible){
    r.position.set(p[0],SKIP_WATER+.025+i*.002,z);
    r.scale.setScalar(.11+age*1.75);r.material.opacity=(1-age/.80)*.86;
   }
   if(elapsed>=tStart&&elapsed<tStart+duration){
    const k=(elapsed-tStart)/duration,from=points[i];
    pebble.position.set(from[0]+(p[0]-from[0])*k,from[1]+(p[1]-from[1])*k+4*k*(1-k)*[.30,.31,.18][i],z);
    pebble.visible=true;
   }
   tStart+=duration;
  }
  if(elapsed>1.42&&visible)receipt={role:shot.role,hit:shot.hit,drawn:true,...(round===null?{}:{round})};
 }
 // Invoked after view.frame, so a suspended screen supplies no receipt.
 function drew(){
  if(!group.visible||!shot)return;
  if(splashes.some(r=>r.visible))visible=true;
 }
 function reset(){
  role=shot=receipt=null;visible=false;group.visible=false;
 }
 return {group,arm,throwStone,shoot:(who,power)=>throwStone(skipShot(who,power,round)),frame,drew,reset,result:()=>receipt,
  dispose(){group.removeFromParent();geometry.dispose();pebbleShape.dispose();pebbleMat.dispose();
   for(const x of [guide,...splashes])x.material.dispose();}};
}
