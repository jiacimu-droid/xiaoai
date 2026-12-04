import {makeResidentGaze} from './resident-gaze.mjs';
import {createWalkSurface} from './world-core.mjs';

const cast=Object.freeze({
 xiaohua:['小花','老街','n7','center'],
 xiaoyan:['黄晓烟','鸟居附近','n12','east'],
 ximen:['西门','贩卖机附近','vending_wait','new_street_surface'],
 yeyan:['叶言','地铁西口外','metro_mouth','new_street_vista'],
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)&&Math.abs(p.x)<250&&Math.abs(p.z)<150&&Math.abs(p.y)<5;
const key=id=>'town_resident_'+id;
const edgeGap=(p,a,b)=>{
 const x=b.x-a.x,z=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));
 return Math.hypot(p.x-a.x-x*t,p.z-a.z-z*t);
};
export function withResidents(manifest){
 if(manifest.residentPlan)return manifest;
 const layout=manifest?.layout,defs=manifest?.appearance?.residents;
 if(!Array.isArray(defs)||defs.length!==4||!layout?.terrain||!Array.isArray(layout.nodes)||!Array.isArray(layout.edges)||!Array.isArray(layout.chunks))return manifest;
 const base=createWalkSurface(layout.terrain),by=new Map(layout.nodes.map(n=>[n.id,n])),added=[],rects=[];
 const ids=new Set(),sites=[];
 for(const r of defs){
  const data=Object.hasOwn(cast,r?.id)?cast[r.id]:null;
  if(!data||ids.has(r.id)||r.anchor!==data[2]||r.url!=='models/resident-'+r.id+'.glb'||!point(r.p)||!point(r.meet)||
   !Number.isFinite(r.meet.yaw)||Math.abs(r.meet.yaw)>3.15||!layout.chunks.some(c=>c.id===data[3]))return manifest;
  const anchor=by.get(r.anchor),p=r.p,n={id:key(r.id),x:r.meet.x,y:r.meet.y,z:r.meet.z};
  if(!anchor||by.has(n.id)||distance(anchor,p)<1.45||distance(anchor,p)>4.35||
   Math.abs(p.y-anchor.y)>.24||distance(p,n)<1.12||distance(p,n)>1.42||Math.abs(p.y-n.y)>.18||
   !base.allowed(p.x,p.z)||!base.allowed(n.x,n.z)||!base.clearLine(anchor,n)||
   layout.edges.some(([x,z])=>!by.has(x)||!by.has(z)||edgeGap(p,by.get(x),by.get(z))<.91)||
   sites.some(o=>distance(o.p,p)<8))return manifest;
  ids.add(r.id);added.push(n);rects.push([p.x-.34,p.x+.34,p.z-.34,p.z+.34]);
  sites.push({id:r.id,name:data[0],area:data[1],chunk:data[3],url:r.url,
   p:{x:p.x,y:p.y,z:p.z},yaw:r.meet.yaw,meet:n,anchor:anchor.id});
 }
 const terrain={...layout.terrain,obstacles:[...(layout.terrain.obstacles??[]),...rects]},guarded=createWalkSurface(terrain);
 if(sites.some(r=>!guarded.clearLine(by.get(r.anchor),r.meet)))return manifest;
 return {...manifest,residentPlan:sites,layout:{...layout,terrain,nodes:[...layout.nodes,...added],
  edges:[...layout.edges,...sites.map(r=>[r.anchor,r.meet.id])]}};
}
export function nearbyResident(sites,player,visible){
 if(!point(player)||player.moving||player.target!==null)return null;
 return (sites??[]).filter(r=>visible?.includes(r.id)&&Math.abs(r.p.y-player.y)<.25&&
  distance(player,r.p)>=.59&&distance(player,r.p)<1.95&&distance(player,r.meet)<.92).sort((a,b)=>distance(a.p,player)-distance(b.p,player))[0]??null;
}
function disposeModel(root){
 root.removeFromParent();
 const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();
 root.traverse(o=>{
  if(o.geometry)geometries.add(o.geometry);
  if(o.skeleton)skeletons.add(o.skeleton);
  for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
   materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
  }
 });
 for(const g of geometries)g.dispose();for(const b of skeletons)b.dispose();
 for(const t of textures){t.dispose();t.source?.data?.close?.();}
 for(const m of materials)m.dispose();
}
export function stageResidents({THREE,scene,loader,plan,terrain}){
 if(!plan?.length)return null;
 const surface=terrain?createWalkSurface(terrain):null;
 let time=0,closed=false,inFlight=0;
 const all=plan.map(r=>({r,root:null,mixer:null,gaze:null,pending:false,desired:false,seen:0,retryAt:0}));
 const group=new THREE.Group();group.name='TownResidents';scene.add(group);
 function drop(slot){
  if(!slot.root)return;
  slot.gaze?.stop();slot.gaze=null;slot.mixer.stopAllAction();slot.mixer.uncacheRoot(slot.root);disposeModel(slot.root);
  slot.root=null;slot.mixer=null;
 }
 function load(slot){
  slot.pending=true;inFlight++;
  loader.loadAsync(slot.r.url).then(({scene:body,animations})=>{
   if(!body)return;
   const idle=animations?.find(c=>c.name==='Idle'&&c.duration>.2),{x,y,z}=slot.r.p;
   const box=new THREE.Box3().setFromObject(body);
   if(closed||!slot.desired||!idle||!Number.isFinite(box.max.y)||box.max.y>2.1||box.max.y<1.15){
    slot.retryAt=time+18;disposeModel(body);return;
   }
   body.name='Resident_'+slot.r.id;
   body.position.set(x,y,z);body.rotation.y=slot.r.yaw;
   body.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=false;}});
   group.add(body);
   const mixer=new THREE.AnimationMixer(body);mixer.clipAction(idle).play();
   mixer.setTime((all.indexOf(slot)*.63)%idle.duration);
   slot.root=body;slot.mixer=mixer;slot.gaze=makeResidentGaze({THREE,body,site:slot.r,surface});
  }).catch(()=>{slot.retryAt=time+18;}).finally(()=>{slot.pending=false;inFlight--;});
 }
 const visible=()=>all.filter(s=>s.desired&&s.root?.visible).map(s=>s.r.id);
 return {
  update(player,loaded,dt){
   if(closed)return;
   const elapsed=Number.isFinite(dt)&&dt>0?Math.min(dt,.10):0;time+=elapsed;
   const wanted=new Set(all.filter(s=>loaded.includes(s.r.chunk)&&distance(player,s.r.p)<(s.desired?23:18))
    .sort((a,b)=>distance(player,a.r.p)-distance(player,b.r.p)).slice(0,2));
   for(const s of all){
    s.desired=wanted.has(s);
    if(s.desired)s.seen=time;
    if(s.root){
     s.root.visible=s.desired;
     if(s.desired){
      s.gaze?.beforeIdle();s.mixer.update(elapsed);s.gaze?.afterIdle(player,elapsed);
     }else s.gaze?.stop();
     if(!s.desired&&time-s.seen>7)drop(s);
    }else if(s.desired&&!s.pending&&time>=s.retryAt&&inFlight<1)load(s);
   }
  },
  loaded:visible,
  greet(id,player){
   if(closed||nearbyResident(plan,player,visible())?.id!==id)return false;
   return all.find(s=>s.r.id===id)?.gaze?.greet(player)??false;
  },
  stopAttention(){for(const s of all)s.gaze?.stop();},
  dispose(){closed=true;for(const s of all)drop(s);group.removeFromParent();},
 };
}
