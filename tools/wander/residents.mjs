import {scoutComposition} from './scout-frame.mjs';
import {bindSanemiFace} from './sanemi-face.mjs';
import {bindHoldingArms} from './hand-pose.mjs';
import {bindGreetingPose} from './greeting.mjs';
import {companionPerformance,offeredCompanionVisual} from './companion-performance.mjs';
import {WALKING_RESIDENTS,residentWalk,residentPatrol,bindResidentStride} from './resident-follow.mjs';
import {makeResidentGaze} from './resident-gaze.mjs';
import {createWalkSurface} from './world-core.mjs';
import {inMall} from './mall.mjs';
import {inShop} from './corner-shop.mjs';

const cast=Object.freeze({
 xiaohua:['小花','老街','n7','center'],
 xiaoyan:['岑灯','鸟居附近','n12','east'],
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
// Move the two workers to real, reachable points inside their shops.
// Asset-pack IDs and story IDs remain unchanged.
function workerSite(r,layout,by,base,sites){
 const zone=r.id==='xiaohua'?'mall':r.id==='xiaoyan'?'food':null;
 if(!zone||zone==='mall'&&!layout.mall||zone==='food'&&!layout.cornerShop)return null;
 const anchors=zone==='mall'?['mall_fashion','mall_lobby','mall_home','mall_jewelry']:['corner_shop_till','corner_shop_guest','corner_shop_aisle','corner_shop_inside'];
 const inside=zone==='mall'?inMall:inShop;
 for(const id of anchors){
  const a=by.get(id);if(!a)continue;
  for(const d of [2.3,2.7,1.85,3.1])for(let i=0;i<24;i++){
   const angle=i*Math.PI/12,dx=Math.cos(angle),dz=Math.sin(angle);
   const p={x:a.x+d*dx,y:a.y,z:a.z+d*dz};
   const meet={id:r.meet.id,x:p.x-1.25*dx,y:p.y,z:p.z-1.25*dz};
   if(!inside(p)||!inside(meet)||!base.allowed(p.x,p.z)||!base.allowed(meet.x,meet.z)||
    !base.clearLine(a,meet)||!base.clearLine(p,meet)||
    layout.edges.some(([x,z])=>edgeGap(p,by.get(x),by.get(z))<.91)||
    sites.some(o=>o.id!==r.id&&distance(o.p,p)<2.1))continue;
   const footprint=[p.x-.34,p.x+.34,p.z-.34,p.z+.34];
   const guarded=createWalkSurface({...layout.terrain,obstacles:[...(layout.terrain.obstacles??[]),footprint]});
   if(!guarded.clearLine(a,meet))continue;
   return {...r,zone,p,meet,anchor:id,yaw:Math.atan2(meet.x-p.x,meet.z-p.z),area:zone==='mall'?'雾汀百货':'街角食品饮品店'};
  }
 }
 return null;
}
// Surveyed West Exit pedestrian route and a dry siding clear of the main
// walking lanes. Full guard keeps older or custom station packs unchanged.
const westShelterIds=['metro_mouth','metro_tile_58_14','metro_exit_you','metro_tile_63_14',
 'metro_tile_67_16','metro_separate','metro_tile_71_14','metro_tile_75_13'];
export function westResidentShelter(layout,metro,nodes,surface){
 if(metro?.chunk!=='metro_hall'||!layout.chunks.some(c=>c.id==='metro_hall')||
    metro.entrance!==westShelterIds[0]||!Array.isArray(metro.interior)||metro.interior.length!==4||
    !metro.interior.every(Number.isFinite))return null;
 const [w,e,s,n]=metro.interior,stop={x:129.225,y:.31,z:10.225};
 if(stop.x<w+.5||stop.x>e-.5||stop.z<s+.5||stop.z>n-.5)return null;
 const path=[...westShelterIds.map(id=>nodes.get(id)),stop];
 if(path.some((p,i)=>!point(p)||!surface.allowed(p.x,p.z)||Math.abs((surface.heightAt(p.x,p.z)??Infinity)-p.y)>.07||
   (i>0&&(distance(p,path[i-1])>2.25||!surface.clearLine(path[i-1],p)||!surface.clearLine(p,path[i-1])))))return null;
 // A waiting body must stay out of the route used by players traversing the hall.
 if(layout.edges.some(([a,b])=>{
  const u=nodes.get(a),v=nodes.get(b);
  return !u||!v||edgeGap(stop,u,v)<1.10;
 }))return null;
 return {chunk:metro.chunk,path};
}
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
 const tailorStreet=sites.find(r=>r.id==='xiaohua');
 for(let i=0;i<sites.length;i++){
  const placed=workerSite(sites[i],layout,by,base,sites);
  if(!placed)continue;
  sites[i]=placed;added[i]=placed.meet;
  const p=placed.p;rects[i]=[p.x-.34,p.x+.34,p.z-.34,p.z+.34];
 }
 // Waypoint IDs/coordinates are location history; NPC IDs/GLB URLs
 // are identity. Preserve both previous meet points for existing saves.
 const links=sites.map(r=>[r.anchor,r.meet.id]);
 const mall=sites.findIndex(r=>r.id==='xiaohua'&&r.zone==='mall'),street=sites.findIndex(r=>r.id==='ximen');
 const meetId='town_resident_xiaohua_street';
 const swapped=mall>=0&&street>=0&&!!tailorStreet&&!by.has(meetId);
 if(swapped){
  const shopSite=sites[mall],streetSite=sites[street],p=tailorStreet.p;
  // She returns to her original old-street neighborhood, including the
  // existing lantern errand. The historical vending waypoint stays valid.
  const relocated={...tailorStreet,meet:{...tailorStreet.meet,id:meetId}};
  sites[mall]=relocated;
  sites[street]={...shopSite,id:streetSite.id,name:streetSite.name,url:streetSite.url};
  added.push(relocated.meet);links.push([relocated.anchor,meetId]);
  rects[street]=[p.x-.34,p.x+.34,p.z-.34,p.z+.34];
 }
 const terrain={...layout.terrain,obstacles:[...(layout.terrain.obstacles??[]),...rects]},guarded=createWalkSurface(terrain);
 if(sites.some(r=>!guarded.clearLine(by.get(r.anchor),r.meet)))return manifest;
 const walkers=swapped?['xiaohua','yeyan']:['ximen','yeyan'];
 for(const r of sites.filter(r=>!r.zone&&walkers.includes(r.id))){
  const anchor=by.get(r.anchor),clear=createWalkSurface({...terrain,obstacles:terrain.obstacles.filter(o=>
   !(o[0]===r.p.x-.34&&o[1]===r.p.x+.34&&o[2]===r.p.z-.34&&o[3]===r.p.z+.34))});
  if(!clear.clearLine(r.p,r.meet)||!clear.clearLine(r.meet,anchor))continue;
  const route=[r.p,r.meet,anchor];
  if(swapped){
   // Join a handful of neighboring sidewalk waypoints rather than pacing
   // back and forth in front of the meet mark. Ordinary collisions still apply.
   const limit=r.id==='xiaohua'?7.6:9.2,queue=[{last:anchor,tail:[],walked:0}];
   let best=queue[0],reach=0;
   for(let i=0;i<queue.length&&i<85;i++){
    const q=queue[i];
    if(q.tail.length>=6)continue;
    for(const edge of layout.edges.filter(e=>e.includes(q.last.id))){
     const other=by.get(edge.find(id=>id!==q.last.id));
     if(!other||other===anchor||q.tail.includes(other))continue;
     const length=distance(q.last,other);
     if(length<.24||q.walked+length>limit||Math.abs(other.y-q.last.y)>.21||!clear.clearLine(q.last,other))continue;
     const candidate={last:other,tail:[...q.tail,other],walked:q.walked+length};
     queue.push(candidate);
     const farther=distance(r.p,other);
     if(farther>reach){best=candidate;reach=farther;}
    }
   }
   route.push(...best.tail);
  }
  for(const edge of (route.length===3?layout.edges.filter(e=>e.includes(r.anchor)):[])){
   const other=by.get(edge[0]===r.anchor?edge[1]:edge[0]);if(!other)continue;
   const d=distance(anchor,other);if(d<2)continue;
   const t=Math.min(1,5/d),end={x:anchor.x+(other.x-anchor.x)*t,y:anchor.y+(other.y-anchor.y)*t,z:anchor.z+(other.z-anchor.z)*t};
   if(clear.clearLine(anchor,end)){route.push(end);break;}
  }
  r.patrol=route;
  if(r.id==='yeyan'&&anchor.id===westShelterIds[0]){
   const shelter=westResidentShelter(layout,manifest.appearance.metro,by,clear);
   if(shelter)r.shelter=shelter;
  }
  // Give the player a parallel approach beside the surveyed old-street stop,
  // not an overlapping waypoint on the resident's path.
  const end=route.at(-1),side=by.get('s9'),id='town_tailor_lookout';
  if(r.id==='xiaohua'&&end?.id==='n9'&&end.x===7&&end.z===0&&side?.x===7&&side.z===2.34&&!by.has(id)){
   const p={id,x:7,z:1.35,y:guarded.heightAt(7,1.35)??end.y};
   if(guarded.allowed(p.x,p.z)&&guarded.clearLine(side,p)&&clear.clearLine(p,end)){
    r.scoutStop=p;added.push(p);links.push([side.id,id]);
   }
  }
 }
 return {...manifest,residentPlan:sites,layout:{...layout,terrain,nodes:[...layout.nodes,...added],
  edges:[...layout.edges,...links]}};
}
export function nearbyResident(sites,player,visible,preferredId=null,canFace=()=>true){
 if(!point(player)||player.moving||player.target!==null)return null;
 return (sites??[]).filter(r=>(preferredId===null||r.id===preferredId)&&visible?.includes(r.id)&&Math.abs(r.p.y-player.y)<.25&&
  distance(player,r.p)>=.59&&distance(player,r.p)<1.95&&!r.moving&&!r.guiding&&(r.roaming||distance(player,r.meet)<.92)&&canFace(r,player)).sort((a,b)=>distance(a.p,player)-distance(b.p,player))[0]??null;
}
// Only consider authored, reachable landings where the real conversation
// radius and sight rules will pass. Leave comfortable room for patrols.
export function residentLanding(person,nodes,preview,clearSight){
 if(!person?.roaming||person.walking||!point(person.p))return null;
 const candidates=[];
 for(const n of nodes){
  if(!point(n)||Math.abs(n.y-person.p.y)>=.21)continue;
  const gap=distance(person.p,n);
  if(gap>=.88&&gap<=1.80&&clearSight(n))candidates.push({n,gap});
 }
 candidates.sort((a,b)=>Math.abs(a.gap-1.36)-Math.abs(b.gap-1.36));
 for(const {n} of candidates){
  const path=preview(n.id);
  if(path?.length)return {id:n.id,path};
 }
 return null;
}
// Use the speaker's model height, not the player's eye height, to frame head to waist.
export function conversationLens(player,speaker,aspect=1){
 const height=Number.isFinite(speaker.height)?Math.max(1.15,Math.min(2.65,speaker.height)):1.72;
 const dx=player.x-speaker.x,dz=player.z-speaker.z;
 const distance=Math.max(.30,Math.hypot(dx,dz));
 const aimY=speaker.y+height*.73;
 const eyeY=speaker.y+height*.87;
 // Keep the face above the bottom dialogue panel and include the shoulders/waist.
 // A narrow viewport also needs enough horizontal room for the shoulders.
 const span=Math.max(height*.72,height*.42/Math.max(.35,aspect));
 const fov=Math.max(20,Math.min(105,2*Math.atan(span/(2*distance))*180/Math.PI));
 return {eye:[player.x,eyeY,player.z],aim:[speaker.x,aimY,speaker.z],fov};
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
// Selection uses authored anchors, not animated poses. At a fixed location
// and chunk set the chosen slots are already a fixed point of the 18/23m
// retain rule; animation, guiding, loads and expiry still tick independently.
export function residentDrawSelection(all){
 let x,z,previousOut,chunks=[],first=null,second=null,ready=false;
 return (player,loaded,outing)=>{
  const sameChunks=chunks.length===loaded.length&&chunks.every((id,i)=>id===loaded[i]);
  if(ready&&player.x===x&&player.z===z&&previousOut===outing&&sameChunks)return;
  ready=true;x=player.x;z=player.z;previousOut=outing;
  if(!sameChunks)chunks=loaded.slice();
  first=second=null;
  let near=Infinity,next=Infinity;
  for(const s of all){
   const r=s.r;
   if(s===outing||!((r.visitor||r.zone==='mall')?loaded.length>0:r.zone==='food'?
      loaded.includes('new_street_surface')||loaded.includes('new_street_facades'):loaded.includes(r.chunk)||!!r.shelter&&loaded.includes(r.shelter.chunk)))continue;
   const d=distance(player,r.p);
   if(!(d<(s.desired?23:18)))continue;
   if(d<near){second=first;next=near;first=s;near=d;}
   else if(d<next){second=s;next=d;}
  }
  for(const s of all)s.desired=s===outing||s===first||!outing&&s===second;
 };
}

// A nearby foreground body can cover the target even if both feet
// are on the same walkable patch. Keep the normal greeting control as a fallback.
export function residentRayOccluded(ray,distance,bodies){
 const {origin:o,direction:d}=ray;
 const flat=d.x*d.x+d.z*d.z;
 if(flat<.001)return false;
 return bodies.some(body=>{
  if(!point(body))return false;
  const t=((body.x-o.x)*d.x+(body.z-o.z)*d.z)/flat;
  if(t<=.12||t>=distance-.14)return false;
  const y=o.y+d.y*t-body.y;
  return y>=.10&&y<=1.77&&Math.hypot(o.x+d.x*t-body.x,o.z+d.z*t-body.z)<.34;
 });
}

// The camera is allowed above the sidewalk edge. Do not confuse a
// missing pedestrian floor sample with a wall blocking the view.
function residentSightBlocked(a,b,obstacles,own){
 for(const rect of obstacles){
  if(rect.length<4||rect.every((v,i)=>v===own[i]))continue;
  let near=0,far=1;
  for(const [coord,lo,hi] of [['x',rect[0],rect[1]],['z',rect[2],rect[3]]]){
   const d=b[coord]-a[coord],p=a[coord];
   if(Math.abs(d)<.00001){if(p<lo||p>hi){near=1;far=0;break;}continue;}
   const u=(lo-p)/d,v=(hi-p)/d;
   near=Math.max(near,Math.min(u,v));far=Math.min(far,Math.max(u,v));
  }
  if(near<=far)return true;
 }
 return false;
}

export function stageResidents({THREE,scene,loader,plan,terrain}){
 if(!plan?.length)return null;
 const surface=terrain?createWalkSurface(terrain):null;
 let time=0,closed=false,inFlight=0,outing=null;
 const all=plan.map(r=>({r,root:null,mixer:null,gaze:null,pending:false,desired:false,seen:0,retryAt:0}));
 const group=new THREE.Group();group.name='TownResidents';scene.add(group);
 const selectDraw=residentDrawSelection(all),touchRay=new THREE.Raycaster(),touchPoint=new THREE.Vector2();
 function drop(slot){
  if(!slot.root)return;
  slot.gaze?.stop();slot.gaze=null;slot.mixer.stopAllAction();slot.mixer.uncacheRoot(slot.root);disposeModel(slot.root);
  slot.root=null;slot.mixer=null;slot.stride=null;slot.sanemi=null;slot.performance=null;
 }
 function localSurface(slot){
  if(!terrain)return null;
  const p=slot.r.p;
  // Visitors have a different standing footprint; only ignore this person's
  // own obstacle for sight and their own movement, not for player movement.
  const own=slot.r.standingCollider??[p.x-.34,p.x+.34,p.z-.34,p.z+.34];
  return slot.surface??=createWalkSurface({...terrain,obstacles:(terrain.obstacles??[]).filter(o=>
   !(o[0]===own[0]&&o[1]===own[1]&&o[2]===own[2]&&o[3]===own[3]))});
 }
 function clearTalk(slot,from,player){
  if(!terrain)return true;
  const last=slot.talkSight;
  if(last&&last.x===from.x&&last.z===from.z&&last.px===player.x&&last.pz===player.z)return last.clear;
  const clear=localSurface(slot).clearLine(from,player);
  slot.talkSight={x:from.x,z:from.z,px:player.x,pz:player.z,clear};
  return clear;
 }
 function talkYaw(slot,pose,player,speaker){
  if(speaker!==slot.r.id||pose.moved>0||!point(player)||player.moving||player.target!==null||
    Math.abs(player.y-pose.position.y)>=.25)return null;
  const dx=player.x-pose.position.x,dz=player.z-pose.position.z,d2=dx*dx+dz*dz;
  if(d2<.59**2||d2>=1.95**2||!clearTalk(slot,pose.position,player))return null;
  return Math.atan2(dx,dz);
 }
 function load(slot){
  slot.pending=true;inFlight++;
  loader.loadAsync(slot.r.url).then(({scene:body,animations})=>{
   if(!body)return;
   const idle=animations?.find(c=>c.name===(slot.r.visitor?'idle':'Idle')&&c.duration>.2),{x,y,z}=slot.r.p;
   const box=new THREE.Box3().setFromObject(body);
   if(closed||!slot.desired||!idle||!Number.isFinite(box.max.y)||box.max.y>(slot.r.visitor?2.65:2.1)||box.max.y<1.15){
    slot.retryAt=time+18;disposeModel(body);return;
   }
   body.name='Resident_'+slot.r.id;
   body.position.set(x,y,z);body.rotation.y=slot.r.yaw;
   body.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=false;}});
   group.add(body);
   const mixer=new THREE.AnimationMixer(body);mixer.clipAction(idle).play();
   mixer.setTime((all.indexOf(slot)*.63)%idle.duration);
   slot.root=body;slot.mixer=mixer;slot.height=box.max.y;
   if(Object.hasOwn(WALKING_RESIDENTS,slot.r.id)||slot.r.patrol)slot.stride=bindResidentStride(THREE,body,slot.r.id);
   if(slot.r.patrol&&terrain){
    slot.patrol??=residentPatrol(slot.r,slot.r.patrol,localSurface(slot));
    const pose=slot.patrol.read();body.position.set(pose.position.x,pose.position.y,pose.position.z);body.rotation.y=pose.yaw;
   }
   slot.gaze=makeResidentGaze({THREE,body,site:slot.r,surface:localSurface(slot)});
   if(slot.r.id==='hashira_sanemi'&&slot.r.url==='avatars/sanemi.glb'){
    const arms=bindHoldingArms(body,'hashira');
    const pose=bindGreetingPose(THREE,body,arms,'sanemi'),face=bindSanemiFace(THREE,body);
    if(pose)slot.sanemi={pose,face};
   }
  }).catch(()=>{slot.retryAt=time+18;}).finally(()=>{slot.pending=false;inFlight--;});
 }
 const visible=()=>all.filter(s=>s.desired&&s.root?.visible).map(s=>s.r.id);
 function location(s){
  const now=s.walk?.read()??s.patrol?.read();
  return now?{...s.r,p:now.position,yaw:now.yaw,roaming:true,walking:!!s.walk,moving:now.moved>0,
   area:now.sheltered?'地铁西厅避雨处':s.r.area,sheltered:now.sheltered===true,
   guiding:now.guiding===true,atLookout:now.atLookout===true,canGuide:now.canGuide===true}:s.r;
 }
 const locations=()=>all.map(location);
 const byId=new Map(all.map(s=>[s.r.id,s]));
 // Use the same physical segment for the prompt, the camera and the resident
 // turning toward you. Their own standing collider is not a wall between you.
 function nearby(player,id=null){
  if(closed)return null;
  return nearbyResident(locations(),player,visible(),id,(r,p)=>clearTalk(byId.get(r.id),r.p,p));
 }
 function pick(player,companion,camera,x,y){
  if(closed||!point(player)||player.moving||player.target!==null||!camera||
     !Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return null;
  let selected=null,best=Infinity;
  const present=visible();
  camera.updateMatrixWorld();
  touchRay.setFromCamera(touchPoint.set(x,y),camera);
  for(const slot of all){
   if(!slot.root||!present.includes(slot.r.id))continue;
   const r=nearbyResident([location(slot)],player,present,slot.r.id,(s,p)=>clearTalk(slot,s.p,p));
   if(!r)continue;
   const eye=touchRay.ray.origin;
   const q=slot.r.p,own=slot.r.standingCollider??[q.x-.34,q.x+.34,q.z-.34,q.z+.34];
   if(residentSightBlocked(eye,r.p,terrain?.obstacles??[],own))continue;
   slot.root.updateWorldMatrix(true,true);
   const hit=touchRay.intersectObject(slot.root,true).find(h=>{
    for(let o=h.object;o&&o!==slot.root;o=o.parent)if(!o.visible)return false;
    const m=Array.isArray(h.object.material)?h.object.material[h.face?.materialIndex??0]:h.object.material;
    return m?.visible!==false&&m?.opacity!==0;
   });
   if(hit&&hit.distance<best&&!residentRayOccluded(touchRay.ray,hit.distance,[player,companion])){
    selected=slot.r.id;best=hit.distance;
   }
  }
  return selected;
 }
 return {
  locations,nearby,pick,
  scoutFrame(player,note){
   return scoutComposition(nearby(player,'xiaohua'),player,note);
  },
  withScoutSubject(draw){
   const s=byId.get('xiaohua');
   if(!s?.root?.visible||!s.patrol?.read().atLookout)return null;
   const hidden=all.filter(o=>o!==s&&o.root?.visible).map(o=>o.root);
   try{for(const mesh of hidden)mesh.visible=false;return draw();}
   finally{for(const mesh of hidden)mesh.visible=true;}
  },
  visualOptions(id,player){
   const h=nearby(player,id),s=byId.get(id);
   if(!h||!s?.sanemi||h.moving||player.moving||player.target!==null)return [];
   const list=s.sanemi.face?['smile','sad','nod','curious','surprise','happy','shy']:['nod'];
   const dx=player.x-h.p.x,dz=player.z-h.p.z,gap=Math.hypot(dx,dz);
   const walk=localSurface(s);
   if(s.sanemi.face&&gap>=1.12)list.push('coverLaugh');
   if(gap>=1.24&&walk&&[-1,1].every(side=>walk.clearLine(h.p,
      {x:h.p.x+(side*dz*.65+dx*.22)/gap,z:h.p.z+(-side*dx*.65+dz*.22)/gap}))){list.unshift('wave');if(s.sanemi.face)list.push('shrug','cheer','blowKiss');}
   return list;
  },
  playVisual(id,kind,player){
   if(!offeredCompanionVisual(this.visualOptions(id,player),kind))return false;
   const s=byId.get(id);s.performance={kind,time:0};return true;
  },
  guide(id,nodes,preview){
   const slot=byId.get(id);
   if(closed||!slot?.desired||!slot.root?.visible||!slot.patrol||slot.walk)return null;
   const person=location(slot);
   const landing=residentLanding(person,nodes,preview,n=>localSurface(slot)?.clearLine(person.p,n)??false);
   return landing&&person.sheltered?{...landing,area:person.area}:landing;
  },
  dialogueTarget(id,player){
   const person=nearby(player,id);
   if(!person)return null;
   const slot=byId.get(id);
   return {...person.p,height:slot?.height};
  },
  following:()=>outing?.walk.read().mode==='follow'?outing.r.id:null,
  startXiaohuaGuide(player){
   const s=byId.get('xiaohua');
   if(closed||outing||!s?.patrol||s.walk||nearby(player,'xiaohua')?.id!=='xiaohua')return false;
   return s.patrol.startGuide();
  },
  stopXiaohuaGuide(){byId.get('xiaohua')?.patrol?.stopGuide();},
  lead(id,player){
   const here=nearby(player,id);
   if(closed||outing||here?.guiding||here?.id!==id||!Object.hasOwn(WALKING_RESIDENTS,id)||!terrain)return false;
   const slot=byId.get(id),clear=localSurface(slot);
   // Start at the current patrol pose, not the resident's original stand.
   // The suspended patrol resumes from this same point after walking back.
   slot.gaze?.stop();
   slot.walk=residentWalk({...slot.r,p:here.p,yaw:here.yaw,meet:player},clear);
   outing=slot;return true;
  },
  dismiss(){outing?.walk.dismiss();},
  update(player,loaded,dt,companion,speaker,raining=false){
   if(closed)return;
   const elapsed=Number.isFinite(dt)&&dt>0?Math.min(dt,.10):0;time+=elapsed;
   if(outing){
    outing.walk.step(player,companion,outing.r.id===speaker?0:elapsed);
    const pose=outing.walk.read();
    if(!pose.mode){outing.root.position.set(pose.position.x,pose.position.y,pose.position.z);outing.walk=null;outing=null;}
   }
   selectDraw(player,loaded,outing);
   for(const s of all){
    const here=s.desired;
    if(!here&&s.patrol?.read().guiding)s.patrol.stopGuide();
    if(here)s.seen=time;
    if(s.root){
     // Hidden rigs stay cached for the original grace period, but Three
     // must not visit their bones each frame merely because they are cached.
     if(here&&!s.root.parent){s.root.visible=true;group.add(s.root);}
     if(s.desired){
      s.sanemi?.face?.neutral();s.sanemi?.pose?.restore();
      s.stride?.clear();s.gaze?.beforeIdle();s.mixer.update(elapsed);
      const motion=s.walk??s.patrol;
      if(!s.walk)s.patrol?.step(player,companion,s.r.id===speaker?0:elapsed,
       raining,s.r.shelter&&loaded.includes(s.r.shelter.chunk));
      const pose=motion?.read()??{position:s.r.p,yaw:s.r.yaw,moved:0};
      if(motion)s.root.position.set(pose.position.x,pose.position.y,pose.position.z);
      const talk=talkYaw(s,pose,player,speaker);
      if(talk!==null||s.turning){
       const delta=(talk??pose.yaw)-s.root.rotation.y;
       const error=Math.atan2(Math.sin(delta),Math.cos(delta));
       s.root.rotation.y+=error*(1-Math.exp(-12*elapsed));
       s.turning=talk!==null||Math.abs(error)>.012;
      }else s.root.rotation.y=pose.yaw;
      if(motion)s.stride?.draw(pose.moved,pose.yaw);
      if(s.performance){
       if(talk===null||!s.sanemi)s.performance=null;
       else if(Math.abs(Math.sin((talk-s.root.rotation.y)*.5))<.15){
        const cue=s.performance,k=companionPerformance(cue.kind,cue.time+=elapsed);
        if(!k)s.performance=null;
        else{s.sanemi.pose.apply(k,cue.kind,s.root.rotation.y);s.sanemi.face?.apply(cue.kind,cue.kind==='blowKiss'?k.pucker:k.weight);}
       }
      }
      // The actual current pose matters for residents who patrol or rotate
      // toward the camera. Speaking is not a reason to suppress their face.
      if(s.gaze){
       s.gazeFrame??={};
       s.gazeFrame.position=pose.position;s.gazeFrame.yaw=s.root.rotation.y;s.gazeFrame.talking=talk!==null;
       s.gaze.afterIdle(pose.moved>0||s.walk&&pose.mode!=='follow'?null:player,elapsed,s.gazeFrame);
      }
     }else if(s.root.parent===group){
      s.gaze?.stop();s.sanemi?.pose?.restore();s.sanemi?.face?.neutral();s.performance=null;
      s.root.visible=false;group.remove(s.root);
     }
     if(!s.desired&&time-s.seen>7)drop(s);
    }else if(s.desired&&!s.pending&&time>=s.retryAt&&inFlight<1)load(s);
   }
  },
  loaded:visible,
  greet(id,player,cue='hello'){
   const here=nearby(player,id),slot=byId.get(id);
   if(here?.id!==id||here.moving||!slot?.root||player.moving||player.target!==null)return false;
   if(slot.sanemi&&cue==='hello'){
    const available=this.visualOptions(id,player);
    if(available.includes('wave'))return this.playVisual(id,'wave',player);
    // A small head cue starts immediately in tight spaces; no hand swing.
   }
   return slot.gaze?.greet(player,{position:here.p,yaw:slot.root.rotation.y,talking:true},cue)??false;
  },
  stopAttention(){for(const s of all){s.gaze?.stop();s.sanemi?.pose?.restore();s.sanemi?.face?.neutral();s.performance=null;}},
  dispose(){closed=true;for(const s of all)drop(s);group.removeFromParent();},
 };
}
