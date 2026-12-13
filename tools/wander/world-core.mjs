import {matchesSouthSurvey, southSolid, southRouteClear, southLaneId, southLaneOriginal, southLaneClear, sameSouthPoint} from './south-solid.mjs';
import {createPairMotion,createLedPairMotion,createHandAlignment,localHandLane,localHandStartMatches} from './pair-motion.mjs';
import {readTeaSeats,atSeatReady,teaSeatPose} from './tea-seat-motion.mjs';
// Index the actual clearance rectangles once per surface. Cells only reject
// out-of-range candidates; the exact open/closed edges still decide collision.
function indexClearance(rectangles, inset, inclusive){
 const cells=new Map(),wide=[],size=8;
 const contains=({left,right,bottom,top},x,z)=>inclusive
  ?x>=left&&x<=right&&z>=bottom&&z<=top
  :x>left&&x<right&&z>bottom&&z<top;
 const overlaps=(items,x,z)=>{
  for(const r of items)if(contains(r,x,z))return true;
  return false;
 };
 const linear=rectangles.length<=8;
 for(const [a,b,c,d] of rectangles){
  const r={left:a+inset,right:b-inset,bottom:c+inset,top:d-inset};
  if(r.left>r.right||r.bottom>r.top)continue;
  const x0=Math.floor(r.left/size),x1=Math.floor(r.right/size);
  const z0=Math.floor(r.bottom/size),z1=Math.floor(r.top/size);
  // Huge or unsafe coordinates never expand a pack into unbounded cells.
  if(linear||![x0,x1,z0,z1].every(Number.isSafeInteger)||(x1-x0+1)*(z1-z0+1)>96){
   wide.push(r);continue;
  }
  for(let x=x0;x<=x1;x++){
   let row=cells.get(x);
   if(!row){row=new Map();cells.set(x,row);}
   for(let z=z0;z<=z1;z++){
    const bucket=row.get(z);
    if(bucket)bucket.push(r);else row.set(z,[r]);
   }
  }
 }
 if(!cells.size)return (x,z)=>overlaps(wide,x,z);
 return (x,z)=>{
  const bucket=cells.get(Math.floor(x/size))?.get(Math.floor(z/size));
  return !!bucket&&overlaps(bucket,x,z)||overlaps(wide,x,z);
 };
}
// Shared collision samples for free movement and local map links.
export function createWalkSurface(terrain, permitted=()=>true) {
  const rectangles=r=>Array.isArray(r)?r.filter(v=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite)&&v[0]<v[1]&&v[2]<v[3]):[];
  const walkable=rectangles(terrain?.walkable), obstacles=rectangles(terrain?.obstacles);
  const radius=.26, hasSouthCollision=matchesSouthSurvey(terrain?.southStreetSurvey);
  const onGround=indexClearance(walkable,radius,true),hitsObstacle=indexClearance(obstacles,-radius,false);
  // A surveyed indoor annex shares the seamless street coordinate system.
  // Four adjacent floor/clearance samples are necessary, never bridge a hole.
  function survey(sample){
    if(!sample||![sample.x,sample.z,sample.step].every(Number.isFinite)||sample.step<.20||sample.step>.55||
      ![sample.width,sample.depth].every(n=>Number.isInteger(n)&&n>=2&&n<=196))return null;
    const size=sample.width*sample.depth;
    if(size>14000)return null;
    if(Array.isArray(sample.cm)&&sample.cm.length===size)return sample;
    // Optional run pairs store surveyed flat ground without growing the
    // manifest past the native ZIP reader's existing 128 KiB budget.
    const runs=sample.cmRuns;
    if(!Array.isArray(runs)||runs.length<2||runs.length%2||runs.length>2*size)return null;
    const cm=new Int16Array(size);let i=0;
    for(let k=0;k<runs.length;k+=2){
      const n=runs[k],y=runs[k+1];
      if(!Number.isInteger(n)||n<=0||i+n>size||(y!==null&&(!Number.isInteger(y)||Math.abs(y)>500)))return null;
      cm.fill(y===null?32767:y,i,i+n);i+=n;
    }
    return i===size?{...sample,cm}:null;
  }
  const surveys=[terrain?.sampled,terrain?.westSurvey,terrain?.eastSurvey,terrain?.farEastSurvey,terrain?.arcadeSurvey,terrain?.southPortSurvey,terrain?.tofuSurvey,terrain?.riverSurvey,terrain?.shopSurvey,terrain?.mallSurvey,terrain?.southStreetSurvey].map(survey).filter(Boolean);
  const validCm=y=>Number.isInteger(y)&&y>=-500&&y<=500;
  function sampleHeight(x,z,candidates=surveys){
    if(!Number.isFinite(x)||!Number.isFinite(z))return null;
    for(const sample of candidates){
      // Reject a distant survey by one axis before touching its rows.
      const u=(x-sample.x)/sample.step;
      if(u<0||u>=sample.width-1)continue;
      const v=(z-sample.z)/sample.step;
      if(v<0||v>=sample.depth-1)continue;
      const i=Math.floor(u),j=Math.floor(v);
      const k=j*sample.width+i,d=sample.cm;
      const a=d[k],b=d[k+1],c=d[k+sample.width],e=d[k+sample.width+1];
      if(!validCm(a)||!validCm(b)||!validCm(c)||!validCm(e))continue;
      if(Math.max(a,b,c,e)-Math.min(a,b,c,e)>15)continue;
      const p=u-i,q=v-j;
      return ((1-q)*(a+(b-a)*p)+q*(c+(e-c)*p))/100;
    }
    return null;
  }
  function allowed(x,z){
    if(!permitted(x,z)||hasSouthCollision&&southSolid(x,z))return false;
    if(hitsObstacle(x,z))return false;
    return onGround(x,z)||sampleHeight(x,z)!==null;
  }
  function clearLine(a,b){
    const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.10));
    for(let i=1;i<=steps;i++)if(!allowed(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false;
    return true;
  }
  const d=terrain?.deck;
  const usable=d&&[d.x,d.z,d.dx,d.dz].every(Number.isFinite)&&d.dx>=.05&&d.dx<=1&&d.dz>=.05&&d.dz<=1&&
    Number.isInteger(d.width)&&Number.isInteger(d.depth)&&d.width>=2&&d.depth>=2&&
    d.width*d.depth<=10000&&Array.isArray(d.cm)&&d.cm.length===d.width*d.depth;
  function heightWith(x,z,candidates){
    const found=sampleHeight(x,z,candidates);
    if(found!==null)return found;
    if(!usable||!Number.isFinite(x)||!Number.isFinite(z))return null;
    const u=(x-d.x)/d.dx,v=(z-d.z)/d.dz,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i+1>=d.width||j+1>=d.depth)return null;
    const k=j*d.width+i,m=d.cm;
    const a=m[k],b=m[k+1],c=m[k+d.width],e=m[k+d.width+1];
    if(!validCm(a)||!validCm(b)||!validCm(c)||!validCm(e))return null;
    const p=u-i,q=v-j;
    return ((1-q)*(a+(b-a)*p)+q*(c+(e-c)*p))/100;
  }
  const heightAt=(x,z)=>heightWith(x,z,surveys);
  // Local visual queries can reject distant surveys once per view window.
  // Preserve survey order, exact edges, bilinear heights and deck fallback.
  // Movement/collision keeps using the original unrestricted sample.
  function heightWindow(left,right,near,far){
    if(![left,right,near,far].every(Number.isFinite)||left>right||near>far)return heightAt;
    const candidates=surveys.filter(s=>s.x<=right&&s.z<=far&&
      s.x+(s.width-1)*s.step>=left&&s.z+(s.depth-1)*s.step>=near);
    if(candidates.length===surveys.length)return heightAt;
    return (x,z)=>heightWith(x,z,x>=left&&x<=right&&z>=near&&z<=far?candidates:surveys);
  }
  return {walkable,allowed,clearLine,heightAt,heightWindow};
}

// Static index for the repeated nearest-waypoint lookup during physical
// motion. Keep the original 3-D distance and manifest tie order; coordinate
// samples, collision and the route graph are still authoritative.
export function indexWanderWaypoints(nodes){
 const ordered=Array.from(nodes,(node,order)=>({node,order}));
 function build(rows,byX){
  if(rows.length<=7)return {rows};
  const axis=byX?'x':'z';
  rows.sort((a,b)=>a.node[axis]-b.node[axis]||a.order-b.order);
  const i=rows.length>>1,pivot=rows[i];
  return {axis,pivot,low:build(rows.slice(0,i),!byX),high:build(rows.slice(i+1),!byX)};
 }
 const tree=build(ordered,true);
 function nearest(p){
  let best=null,meters=Infinity,rank=Infinity;
  function visit(row){
   const n=row.node;
   const distance=Math.hypot(p.x-n.x,p.y-n.y,p.z-n.z);
   if(distance<meters||distance===meters&&row.order<rank){
    best=n;meters=distance;rank=row.order;
   }
  }
  function search(branch){
   if(branch.rows){for(const q of branch.rows)visit(q);return;}
   const delta=p[branch.axis]-branch.pivot.node[branch.axis];
   const first=delta<0?branch.low:branch.high,other=delta<0?branch.high:branch.low;
   search(first);
   if(Math.abs(delta)<=meters){visit(branch.pivot);search(other);}
  }
  search(tree);return best;
 }
 nearest.within=function(p,radius,visit){
  const border=radius+.000000001;
  function search(branch){
   if(branch.rows){
    for(const q of branch.rows)check(q);
    return;
   }
   const delta=p[branch.axis]-branch.pivot.node[branch.axis];
   if(delta<=border)search(branch.low);
   if(Math.abs(delta)<=border)check(branch.pivot);
   if(delta>=-border)search(branch.high);
  }
  function check({node,order}){
   const dx=node.x-p.x,dz=node.z-p.z;
   const distance=Math.hypot(dx,dz);
   if(distance<=radius)visit(node,order,dx,dz,distance);
  }
  search(tree);
 };
 return nearest;
}
// Wander shared simulation v0.1 — engine-independent, metres, Y-up.
// Input: exported navigation graph and GLB chunk bounds. No placeholder geometry.
// The renderer and each app's AI adapter must call this module; not an app entry point.
export function createWanderWorld(layout,{arcadeUnlocked=false,savedCheckpoint=null,extraPermit=()=>true,routeJogOpen=()=>false}={}) {
  const finite = Number.isFinite;
  const box=b=>Array.isArray(b)&&b.length===4&&b.every(finite)&&b[0]<b[1]&&b[2]<b[3];
  const arcadeGate=box(layout.arcadeGate)?layout.arcadeGate:null;
  const arcadeTraffic=box(layout.arcadeTraffic)?layout.arcadeTraffic:null;
  const inside=([x0,x1,z0,z1],x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
  let arcadeAccess=!!arcadeGate&&arcadeUnlocked===true;
  function unlockArcade(){if(!arcadeGate)return false;arcadeAccess=true;return true;}
  const locked=(x,z)=>arcadeGate&&!arcadeAccess&&inside(arcadeGate,x,z);
  function routeIsLocked(a,b){
    if(!arcadeGate||arcadeAccess)return false;
    if(locked(a.x,a.z)||locked(b.x,b.z))return true;
    if(Math.min(a.x,b.x)>arcadeGate[1]||Math.max(a.x,b.x)<arcadeGate[0]||
      Math.min(a.z,b.z)>arcadeGate[3]||Math.max(a.z,b.z)<arcadeGate[2])return false;
    const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.13);
    for(let j=1;j<n;j++)if(locked(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n))return true;
    return false;
  }
  const nodes = new Map();
  if (!Array.isArray(layout.nodes) || !layout.nodes.length) throw new Error("Missing navigation nodes");
  const originalSouthLane=layout.nodes.find(n=>n.id===southLaneId);
  const hasSouthCollision=matchesSouthSurvey(layout.terrain?.southStreetSurvey);
  const reviseSouthLane=hasSouthCollision&&sameSouthPoint(originalSouthLane,southLaneOriginal);
  for (const original of layout.nodes) {
    const n=reviseSouthLane&&original.id===southLaneId?{...original,...southLaneClear}:original;
    if (typeof n.id !== "string" || !n.id || nodes.has(n.id) || ![n.x,n.y,n.z].every(finite)) throw new Error("Invalid node");
    nodes.set(n.id, {id:n.id,x:n.x,y:n.y,z:n.z,neighbors:[]});
  }
  const get = id => {const n=nodes.get(id); if(!n)throw new Error("Unknown navigation node: "+id);return n;};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const nearestWaypoint=indexWanderWaypoints(nodes.values());
  for (const edge of layout.edges || []) {
    if(!Array.isArray(edge)||edge.length!==2||edge[0]===edge[1])throw new Error("Invalid navigation edge");
    const a=get(edge[0]),b=get(edge[1]);
    const d=distance(a,b);
    if(d<=0)throw new Error("Zero length navigation edge");
    if(hasSouthCollision&&!southRouteClear(a,b))continue;
    a.neighbors.push([b.id,d]); b.neighbors.push([a.id,d]);
  }
  const chunks=(layout.chunks||[]).map(c=>{
    if(typeof c.id!=="string"||!c.id||typeof c.url!=="string"||!c.url.endsWith(".glb")||![c.minX,c.maxX,c.minZ,c.maxZ].every(finite)||c.minX>c.maxX||c.minZ>c.maxZ)throw new Error("Invalid scene chunk");
    const localRadius=Number.isFinite(c.loadRadius)&&c.loadRadius>=14?c.loadRadius:Infinity;
    return {...c,localRadius};
  });
  if(new Set(chunks.map(c=>c.id)).size!==chunks.length)throw new Error("Duplicate scene chunk");
  function path(start,end,blocked=null) {
    get(start);get(end);
    const costs=new Map([[start,0]]),prev=new Map(),open=new Set([start]);
    while(open.size){
      let at=null;
      for(const id of open)if(at===null||costs.get(id)<costs.get(at))at=id;
      open.delete(at);
      if(at===end){const p=[];while(at!==start){p.unshift(at);at=prev.get(at);}return p;}
      for(const [id,w] of get(at).neighbors){if(routeIsLocked(get(at),get(id))||blocked?.(get(at),get(id)))continue;const cost=costs.get(at)+w;if(cost<(costs.get(id)??Infinity)){costs.set(id,cost);prev.set(id,at);open.add(id);}}
    }
    return null;
  }
  // Free motion only on authored ground footprints; buildings and map borders
  // block the capsule. Discrete substeps prevent tunnelling even off the path graph.
  const {walkable,allowed,clearLine,heightAt}=createWalkSurface(layout.terrain,(x,z)=>!locked(x,z)&&extraPermit(x,z));
  function reachableEntries(a){
    return [...nodes.values()].map(n=>({n,d:distance(a,n)}))
      .sort((u,v)=>u.d-v.d).map(({n})=>n);
  }
  // This single-file porch merges with the city without changing follow
  // behavior elsewhere. A follower gives the doorway to the player;
  // entering together is a separate explicit direction.
  const teaTraffic=layout.teaTraffic;
  const traffic=teaTraffic&&box(teaTraffic.zone)?teaTraffic:null;
  const within=([x0,x1,z0,z1],a)=>a.x>=x0&&a.x<=x1&&a.z>=z0&&a.z<=z1;
  const roles=["player","companion"];
  const spacing=walkable.length?.8:0;
  // Checkpoints store authored standing waypoints, not unfinished actions,
  // arbitrary transforms, or transient sitting/holding poses.
  const origin=JSON.stringify(roles.map(role=>{
    const n=get(layout.spawn[role]),p=reviseSouthLane&&n.id===southLaneId?southLaneOriginal:n;
    return [n.id,p.x,p.y,p.z];
  }));
  const separated=(a,b)=>a.id!==b.id&&Math.hypot(a.x-b.x,a.z-b.z)>=Math.max(.8,spacing);
  // Reachability is topology-only; compute once per spawn and gate state,
  // instead of running weighted pathfinding for every autosave candidate.
  let reachabilityGate=null;
  const checkpointReachability=new Map();
  function checkpointReachable(role){
    if(reachabilityGate!==arcadeAccess){checkpointReachability.clear();reachabilityGate=arcadeAccess;}
    if(!checkpointReachability.has(role)){
      const start=get(layout.spawn[role]),seen=new Set(),queue=[];
      if(!locked(start.x,start.z)){seen.add(start.id);queue.push(start);}
      for(let i=0;i<queue.length;i++)for(const [id] of queue[i].neighbors){
        const n=get(id);
        if(!seen.has(id)&&!routeIsLocked(queue[i],n)){seen.add(id);queue.push(n);}
      }
      checkpointReachability.set(role,seen);
    }
    return checkpointReachability.get(role);
  }
  const safeNode=(role,n)=>!!n&&!locked(n.x,n.z)&&
    (!walkable.length||allowed(n.x,n.z))&&checkpointReachable(role).has(n.id);
  let restored=null;
  if(savedCheckpoint?.version===1&&savedCheckpoint.origin===origin){
    const positions=roles.map(role=>{
      const saved=savedCheckpoint[role],n=nodes.get(saved?.node);
      if(!n||![saved.x,saved.y,saved.z,saved.yaw].every(finite)||
        (!sameSouthPoint(saved,n)&&!(reviseSouthLane&&n.id===southLaneId&&sameSouthPoint(saved,southLaneOriginal)))||
        Math.abs(saved.yaw)>Math.PI+1e-6||
        !safeNode(role,n))return null;
      return {n,yaw:saved.yaw};
    });
    if(positions.every(Boolean)&&separated(positions[0].n,positions[1].n))
      restored=Object.fromEntries(roles.map((role,i)=>[role,positions[i]]));
  }
  const actors={};
  for(const role of roles){
    const n=restored?.[role].n??get(layout.spawn[role]);
    actors[role]={node:n.id,x:n.x,y:n.y,z:n.z,yaw:restored?.[role].yaw??0,route:[],animation:"idle",moving:false,speed:1.65,drive:null,offPath:false,yieldTarget:null,blockedByActor:false,routeBlocked:0,lastDetour:""};
  }
  const otherActor=role=>actors[role==="player"?"companion":"player"];
  const parked=other=>spacing&&!other.moving&&!other.drive&&!other.route.length&&!other.yieldTarget;
  function keepClear(other){
    return (u,v)=>{
      const dx=v.x-u.x,dz=v.z-u.z,length2=dx*dx+dz*dz;
      if(length2<1e-9)return false;
      const t=Math.max(0,Math.min(1,((other.x-u.x)*dx+(other.z-u.z)*dz)/length2));
      return Math.hypot(other.x-u.x-t*dx,other.z-u.z-t*dz)<spacing+.10;
    };
  }
  function detourIfBlocked(role){
    const a=actors[role],other=otherActor(role),dest=a.route.at(-1);
    if(!a.blockedByActor||a.drive||typeof dest!=="string"||a.offPath||typeof a.route[0]==="object"||!parked(other))return;
    const key=dest+":"+Math.round(other.x*4)+":"+Math.round(other.z*4);
    if(a.lastDetour===key)return;
    a.lastDetour=key;
    // Backtrack only along the edge already traversed; do not move the
    // stationary avatar or cut across a wall to a closer-looking waypoint.
    const start=get(a.node);
    if(start.id===dest||!clearLine(a,start))return;
    const alternate=path(start.id,dest,keepClear(other));
    if(!alternate?.length||alternate[0]===a.route[0])return;
    a.route=distance(a,start)>.00001?[start.id,...alternate]:alternate;
    a.routeBlocked=0;
  }
  function occupied(role,x,z){
    const other=actors[role==="player"?"companion":"player"], me=actors[role];
    const next=Math.hypot(x-other.x,z-other.z), current=Math.hypot(me.x-other.x,me.z-other.z);
    return spacing>0&&next<spacing&&next<=current+1e-7;
  }
  function reachBeforeOther(role,dest,amount,d){
    if(!spacing)return amount;
    const a=actors[role],o=actors[role==="player"?"companion":"player"];
    const vx=(dest.x-a.x)/d,vz=(dest.z-a.z)/d,dx=a.x-o.x,dz=a.z-o.z;
    const c=dx*dx+dz*dz-spacing*spacing,b=dx*vx+dz*vz,vv=vx*vx+vz*vz;
    if(b>=0||vv<1e-9)return amount;
    if(c<=0)return 0;
    const discr=b*b-vv*c;
    if(discr<0)return amount;
    return Math.max(0,Math.min(amount,(-b-Math.sqrt(discr))/vv-.0001));
  }
  let mode=restored&&savedCheckpoint.mode!=="follow"?"wait":"follow";
  const surface={allowed,clearLine,heightAt};
  let handFloorAt=null;
  const handSurface={allowed,clearLine,heightAt:(x,z)=>heightAt(x,z)??handFloorAt?.(x,z)??null};
  const pair=createPairMotion({surface:handSurface}),jog=createPairMotion({surface,jog:true,speed:3.1});
  const ledPair=createLedPairMotion(handSurface),alignment=createHandAlignment(handSurface);
  let alignmentState='idle';
  function stageHandWalk(lane){
   if(seated||pair.active()||ledPair.active()||jog.active()||!Object.values(actors).every(parked)||!alignment.begin(lane,snapshot()))return false;
   mode='independent';alignmentState='moving';return true;
  }
  function stopHandAlignment(){
   const was=alignment.clear();
   if(was)for(const a of Object.values(actors)){a.moving=false;a.animation='idle';}
   alignmentState='idle';return was;
  }
  function advanceHandAlignment(dt){
   const step=alignment.step(dt);if(!step)return false;
   alignmentState=step.kind;
   for(const [role,a] of Object.entries(actors)){
    const pose=step.poses?.[role];
    if(pose){Object.assign(a,pose);a.offPath=true;}
    else a.moving=false;
    a.gaitRate=a.moving?.56:1;a.animation=a.moving?'walk':'idle';
   }
   return true;
  }
  let pairState={kind:"idle"},jogState={kind:"idle"};
  function beginPairJog(lane){
    if(!layout.riverJog||seated||pair.active()||ledPair.active()||!Object.values(actors).every(parked)||
       !jog.begin(lane,snapshot(),true))return false;
    mode="independent";jogState={kind:"walking",seconds:0};return true;
  }
  function stopPairJog(){
    if(!jog.step(0,{interrupted:true}))return false;
    jogState={kind:"cancelled"};
    for(const a of Object.values(actors)){a.moving=false;a.animation="idle";}
    return true;
  }
  function beginPairWalk(lane,leaderYaw=null){
    const steered=Number.isFinite(leaderYaw);
    if(seated||jog.active()||pair.active()||ledPair.active()||!Object.values(actors).every(parked)||
       !(steered?ledPair.begin(snapshot(),leaderYaw):pair.begin(lane,snapshot(),true)))return false;
    mode="independent";pairState={kind:"walking",seconds:0,remaining:steered?0:Infinity,steered};return true;
  }
  function stopPairWalk(){
    if(!ledPair.clear()&&!pair.step(0,{interrupted:true}))return false;
    pairState={kind:"cancelled"};
    for(const a of Object.values(actors)){a.moving=false;a.animation="idle";}
    return true;
  }
  function advancePair(dt){
    const isJog=jog.active(),step=(isJog?jog:ledPair.active()?ledPair:pair).step(dt);if(!step)return false;
    const nextState={kind:step.kind,seconds:step.seconds??0,remaining:step.remaining??0,steered:step.steered===true,blocked:step.blocked===true};
    if(isJog)jogState=nextState;else pairState=nextState;
    for(const [role,a] of Object.entries(actors)){
      if(step.poses){
        Object.assign(a,step.poses[role]);a.offPath=true;a.gaitRate=1;
        const closest=nearestWaypoint(a);
        if(closest)a.node=closest.id;
      }
      a.moving=step.kind==="walking"&&dt>0&&step.moving!==false;
      a.animation=a.moving?(isJog?"run":"walk"):"idle";
    }
    return true;
  }
  const seatSites={tea:readTeaSeats(layout),river:readTeaSeats(layout,layout.riverBenchSeats??null),sofa:readTeaSeats(layout,layout.homeSofaSeats??null),eastBench:readTeaSeats(layout,layout.eastBenchSeats??null,.97)};
  let seated=null;
  function beginTeaSeats(site="tea",together=false){
    let teaSeats=Object.hasOwn(seatSites,site)?seatSites[site]:null;
    if(together){
      if(together!==true||site!=="river"||!teaSeats)return false;
      const near=readTeaSeats(layout,layout.riverBenchSeats?.together??null,.445);
      if(!near||!["player","companion"].every(role=>{
        const seat=teaSeats[role],spot=near[role].spot,side=role==="player"?1:-1;
        return near[role].ready.id===seat.ready.id&&spot.x===seat.spot.x&&spot.y===seat.spot.y&&spot.yaw===seat.spot.yaw&&
          Math.abs((spot.z-seat.spot.z)*side-.5165)<.0001;
      }))return false;
      teaSeats=near;
    }
    if(seated||jog.active()||pairState.kind==="walking"||!teaSeats)return false;
    const view=snapshot(),roles=Object.keys(actors);
    if(!roles.every(role=>parked(actors[role])&&atSeatReady(view[role],teaSeats[role])&&allowed(view[role].x,view[role].z)))return false;
    seated={site,together,slots:teaSeats,phase:0,direction:1,from:view,after:null};
    mode="wait";return true;
  }
  function leaveTeaSeats(hard=false){
    if(!seated)return false;
    if(!hard){seated.direction=-1;return true;}
    const restore=seated;seated=null;
    for(const role of Object.keys(actors)){
      const {x,y,z,yaw,node}=restore.from[role];
      Object.assign(actors[role],{x,y,z,yaw,node,animation:"idle",moving:false,drive:null,offPath:false});
    }
    return true;
  }
  function advanceTeaSeats(dt){
    if(!seated)return false;
    seated.phase=Math.max(0,Math.min(1,seated.phase+seated.direction*dt/(seated.direction>0?1.30:1.10)));
    if(seated.direction<0&&seated.phase===0){
      const next=seated.after;leaveTeaSeats(true);
      if(next)command(next.role,next.action);
      return true;
    }
    for(const role of Object.keys(actors)){
      const {fold,...pose}=teaSeatPose(seated.from[role],seated.slots[role].spot,seated.phase,role,seated.site,seated.together);
      Object.assign(actors[role],pose,{animation:"idle",moving:false});
    }
    return true;
  }
  function teaSeatStatus(){
    if(!seated)return {kind:"idle",fold:0};
    const f=Math.max(0,Math.min(1,(seated.phase-.20)/.80));
    return {kind:seated.direction<0?"rising":seated.phase===1?"seated":"lowering",fold:f,site:seated.site,...(seated.together?{together:true}:{})};
  }
  function queuedMove(role){
    const queued=seated?.after;
    return queued?.role===role&&queued.action.type==="move"?queued.action.node:null;
  }
  const routePoint=step=>typeof step==="string"?get(step):step;
  // One bounded, local reconnection when the nearest graph entries are all
  // around a corner. This never adds edges or changes authored destinations.
  function aroundCorner(actor,entries,blocked,maxCells=18){
    const step=.34,half=maxCells,reach=step*half,width=2*half+1;
    const starts=entries.filter(n=>Math.hypot(n.x-actor.x,n.z-actor.z)<=reach+2.1&&Math.abs(n.y-actor.y)<=.25);
    if(!starts.length||!allowed(actor.x,actor.z))return null;
    const cells=new Map(),queue=[],parent=new Map(),visited=new Set();
    function cell(i,j){
      if(Math.abs(i)>half||Math.abs(j)>half||Math.hypot(i,j)*step>reach+.001)return null;
      const key=(i+half)*width+j+half;
      if(!cells.has(key)){
        const x=actor.x+i*step,z=actor.z+j*step,y=heightAt(x,z)??actor.y;
        cells.set(key,allowed(x,z)&&Math.abs(y-actor.y)<=.25?{x,y,z,i,j,key}:null);
      }
      return cells.get(key);
    }
    const valid=(a,b)=>Math.abs(a.y-b.y)<=.16&&clearLine(a,b)&&(!blocked||!blocked(a,b));
    const start=cell(0,0);if(!start)return null;
    queue.push(start);visited.add(start.key);
    for(let k=0;k<queue.length&&k<720;k++){
      const q=queue[k];
      if(k>0)for(const entry of starts){
        if(Math.hypot(entry.x-q.x,entry.z-q.z)>2.1||!valid(q,entry))continue;
        const reverse=[];let at=q;
        while(at.key!==start.key){reverse.push(at);at=parent.get(at.key);}
        // Collapse straight stretches, rechecking the exact swept corridor.
        const points=reverse.reverse(),smooth=[];
        let from=actor;
        for(let i=0;i<points.length;){
          let last=i;
          for(let j=i+1;j<points.length;j++){if(!valid(from,points[j]))break;last=j;}
          from=points[last];smooth.push({x:from.x,y:from.y,z:from.z});i=last+1;
        }
        return {entry,smooth};
      }
      for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
        const n=cell(q.i+di,q.j+dj);
        if(!n||visited.has(n.key)||!valid(q,n))continue;
        visited.add(n.key);parent.set(n.key,q);queue.push(n);
      }
    }
    return null;
  }
  const events=[];
  // Both avatars reverse the seated animation before either one walks.
  // Preview and collision planning must start at those original floor positions.
  const planningActor=role=>seated&&seated.from[role]
    ?{...actors[role],...seated.from[role],offPath:false}:actors[role];
  function planRoute(role,dest,requireClear=false){
    const a=planningActor(role),target=nodes.get(dest);
    if(!a||!target)return null;
    // Manual companion moves within the home need the same real escape paths
    // as the player; otherwise a cabinet corner can strand the companion.
    const [west,east,south,north]=layout.bedroomRecoveryBounds??[];
    const bedroomDetour=role==='companion'&&requireClear&&layout.bedroom&&
      a.x>=west&&a.x<=east&&a.z>=south&&a.z<=north&&
      /^(?:bedroom_|river_hut_|river_lounge_)/.test(dest);
    // An actor partway along a surveyed edge can turn along that same edge.
    const mid=(a.route.length||!walkable.length)&&distance(a,get(a.node))>0.00001;
    const other=planningActor(role==='player'?'companion':'player'),avoid=keepClear(other);
    // A following companion already yields to the player in tick(). Do not
    // mistake this temporary moving obstacle for a disconnected street.
    const canYield=role==="player"&&mode==="follow";
    if(requireClear&&!canYield&&spacing&&Math.hypot(target.x-other.x,target.z-other.z)<spacing)return null;
    const stationary=parked(other);
    // Try visible road entries in distance order, not just the nearest node.
    const offGraph=walkable.length&&(a.offPath||typeof a.route[0]==="object");
    const previous=get(a.node), next=!offGraph&&mid?get(a.route[0]??a.node):previous;
    const twoEnds=(role==="player"||bedroomDetour)&&walkable.length&&!offGraph&&mid&&previous.neighbors.some(([id])=>id===next.id)&&
      Math.abs(distance(a,previous)+distance(a,next)-distance(previous,next))<.00001;
    const entries=offGraph?reachableEntries(a):twoEnds?[next,previous]:[next];
    function find(avoidActor){
      // Reverse reachability avoids repeated weighted searches from dead ends.
      const seen=new Set([dest]),queue=[target];
      for(let i=0;i<queue.length;i++)for(const [id] of queue[i].neighbors){
        const n=get(id);
        if(!seen.has(id)&&!routeIsLocked(queue[i],n)&&!(avoidActor&&avoid(queue[i],n))){
          seen.add(id);queue.push(n);
        }
      }
      let best=null,bestCost=Infinity;
      for(const entry of entries){
        const join=offGraph||a.offPath||mid;
        if(!seen.has(entry.id))continue;
        if(offGraph&&!clearLine(a,entry))continue;
        if(avoidActor&&join&&avoid(a,entry))continue;
        const p=path(entry.id,dest,avoidActor?avoid:null);
        if(p===null)continue;
        const steps=join?[entry.id,...p]:p;
        if(!twoEnds)return steps;
        // The cost includes the remaining partial edge in either direction.
        let from=a,cost=0;
        for(const id of steps){const to=get(id);cost+=distance(from,to);from=to;}
        if(cost<bestCost-.00001){best=steps;bestCost=cost;}
      }
      if(best)return best;
      if(offGraph&&(role==="player"||bedroomDetour)){
        const joined=aroundCorner(a,entries.filter(n=>seen.has(n.id)),avoidActor?avoid:null);
        if(joined){
          const p=path(joined.entry.id,dest,avoidActor?avoid:null);
          if(p!==null)return [...joined.smooth,joined.entry.id,...p];
        }
      }
      return null;
    }
    const clear=find(stationary);
    if(clear||!stationary)return clear;
    const naive=(!requireClear||canYield||role==='player')?find(false):null;
    if(!requireClear||canYield||role!=='player'||!naive?.length)return naive;
    // A waiting companion may block the only graph edge across a wide floor.
    // Keep the normal itinerary on both sides; patch just the blocked portion
    // with a small, collision-checked local walk. Never move the companion or
    // call this on each frame. A real one-person doorway remains closed.
    let entry=a,first=-1,last=-1;
    for(let i=0;i<naive.length;i++){
      const end=routePoint(naive[i]);
      if(avoid(entry,end)){if(first<0)first=i;last=i;}
      entry=end;
    }
    if(first<0)return null;
    const start=first?routePoint(naive[first-1]):a;
    const exits=naive.slice(last,last+4).filter(id=>typeof id==='string').map(get);
    const detour=aroundCorner(start,exits,avoid,11);
    if(!detour)return null;
    const join=naive.indexOf(detour.entry.id,last);
    return [...naive.slice(0,first),...detour.smooth,...naive.slice(join)];
  }
  function routePreview(role,dest){
    const actor=planningActor(role);
    const plan=actor?.route.at(-1)===dest?actor.route:planRoute(role,dest,true);
    if(plan===null)return null;
    return [actor,...plan.map(routePoint)].map(({x,y,z})=>({x,y,z}));
  }
  function routeLength(start,plan){
    let previous=start,meters=0;
    for(const id of plan){
      const next=routePoint(id);meters+=distance(previous,next);previous=next;
    }
    return meters;
  }
  function routeMeters(role,dest){
    const plan=planRoute(role,dest,true);
    return plan===null?null:routeLength(planningActor(role),plan);
  }
  // The itinerary already being followed, not a speculative replan. Read
  // only when drawing the navigation status, including any actual detour.
  function followingMeters(role,dest){
    const a=actors[role];
    return a&&typeof dest==='string'&&a.route.at(-1)===dest?routeLength(a,a.route):null;
  }
  function route(role,dest,requireClear=false){
    const plan=planRoute(role,dest,requireClear);
    if(plan===null)return false;
    const a=actors[role];
    a.drive=null;a.yieldTarget=null;a.lastDetour="";
    a.offPath=false;
    a.route=plan;a.routeBlocked=0;a.routePace=null;
    return true;
  }
  function stop(role){
    const a=actors[role];a.drive=null;a.yieldTarget=null;a.routePace=null;
    if(a.route.length&&distance(a,get(a.node))>0.00001)a.route=a.route.slice(0,1);
    else a.route=[];
  }
  function command(role,cmd){
    if(!actors[role]||!cmd||typeof cmd.type!=="string")return false;
    if(seated){
      if(cmd.type==="halt"){
        if(seated.after?.role===role)seated.after=null;
        return true;
      }
      if(cmd.type==="drive"){
        if(!finite(cmd.x)||!finite(cmd.z))return false;
        if(Math.hypot(cmd.x,cmd.z)<.01){
          if(seated.after?.role===role&&seated.after.action.type==="drive")seated.after=null;
          return true;
        }
        seated.after={role,action:{type:"drive",x:cmd.x,z:cmd.z}};
      }else if(cmd.type==="move"&&nodes.has(cmd.node)){
        if(cmd.requireClear===true&&planRoute(role,cmd.node,true)===null)return false;
        seated.after={role,action:{type:"move",node:cmd.node,requireClear:cmd.requireClear===true}};
      }
      else if(cmd.type==="follow"&&role==="companion")seated.after={role,action:{type:"follow"}};
      else if(cmd.type==="wait")seated.after=null;
      else if(cmd.type==="run"||cmd.type==="walk"){actors[role].speed=cmd.type==="run"?3.1:1.65;return true;}
      else return false;
      return leaveTeaSeats();
    }
    if(cmd.type==="drive"&&ledPair.active())return role==="player"&&ledPair.drive(cmd.x,cmd.z);
    if(cmd.type==="drive"&&walkable.length){
      if(!finite(cmd.x)||!finite(cmd.z))return false;
      const a=actors[role],n=Math.hypot(cmd.x,cmd.z);
      if(n<.01){a.drive=null;return true;}
      stopPairWalk();stopPairJog();
      a.drive={x:cmd.x/Math.max(n,1),z:cmd.z/Math.max(n,1)};
      a.yieldTarget=null;
      a.route=[];a.routePace=null;a.offPath=true;
      if(role==="companion")mode="independent";
      return true;
    }
    if(cmd.type==="move"){
      if(!nodes.has(cmd.node))return false;
      stopPairWalk();stopPairJog();
      const ok=route(role,cmd.node,cmd.requireClear===true);
      if(ok&&role==="companion")mode="independent";
      return ok;
    }
    if(cmd.type==="follow"&&role==="companion"){stopPairWalk();stopPairJog();mode="follow";return true;}
    if(cmd.type==="halt"){
      stopPairWalk();stopPairJog();
      const a=actors[role];
      a.route=[];a.drive=null;a.routePace=null;a.yieldTarget=null;a.moving=false;a.animation="idle";
      a.offPath=distance(a,get(a.node))>.00001;if(role==="companion")mode="wait";
      return true;
    }
    if(cmd.type==="wait"){stopPairWalk();stopPairJog();stop(role);if(role==="companion")mode="wait";return true;}
    if(cmd.type==="run"||cmd.type==="walk"){stopPairWalk();stopPairJog();actors[role].speed=cmd.type==="run"?3.1:1.65;return true;}
    return false;
  }
  function setRoutePace(node,pace){
    const p=actors.player;
    if(seated||p.drive||p.route.at(-1)!==node||typeof node!=="string"||
       (pace!=="walk"&&pace!=="jog"))return false;
    p.routePace={node,pace};return true;
  }
  function routeSpeed(a){
    const choice=a.routePace;
    if(!choice||a.route.at(-1)!==choice.node||a.drive)return a.speed;
    if(choice.pace!=="jog"||!walkable.length||!routeJogOpen(a))return 1.65;
    const dest=routePoint(a.route[0]);
    const dx=dest.x-a.x,dz=dest.z-a.z,d=Math.hypot(dx,dz);
    // Slow at each real turn and at the final stopping point. Never run
    // across a narrow edge or a discontinuous sampled floor.
    if(d<1.15||Math.abs(dest.y-a.y)>.16)return 1.65;
    const ux=dx/d,uz=dz/d;
    for(const forward of [.38,1.03]){
      const point={x:a.x+ux*forward,y:a.y+(dest.y-a.y)*forward/d,z:a.z+uz*forward};
      if(!routeJogOpen(point))return 1.65;
      for(const offset of [-.48,0,.48]){
        const x=point.x-uz*offset,z=point.z+ux*offset,h=heightAt(x,z);
        if(!allowed(x,z)||(h===null?Math.abs(dest.y-a.y)>.08:Math.abs(h-point.y)>.095))return 1.65;
      }
    }
    return 3.1;
  }
  function advance(role,dt){
    const a=actors[role],pace=routeSpeed(a);let budget=pace*dt;
    a.moving=false;a.blockedByActor=false;a.gaitRate=1;
    if(a.yieldTarget){
      const dx=a.yieldTarget.x-a.x,dz=a.yieldTarget.z-a.z,d=Math.hypot(dx,dz);
      if(d<.05){a.yieldTarget=null;a.drive=null;}
      else{const speed=Math.min(1,d/Math.max(.001,budget));a.drive={x:dx/d*speed,z:dz/d*speed};}
    }
    if(a.drive){
      const startX=a.x,startZ=a.z,wasRunning=a.animation==='run';
      const length=Math.hypot(a.drive.x,a.drive.z)*budget;
      const count=Math.max(1,Math.ceil(length/.08));
      const dx=a.drive.x*budget/count,dz=a.drive.z*budget/count;
      for(let i=0;i<count;i++){
        if(dx&&allowed(a.x+dx,a.z)){if(!occupied(role,a.x+dx,a.z)){a.x+=dx;a.moving=true;}else a.blockedByActor=true;}
        if(dz&&allowed(a.x,a.z+dz)){if(!occupied(role,a.x,a.z+dz)){a.z+=dz;a.moving=true;}else a.blockedByActor=true;}
      }
      if(a.moving){
        const movedX=a.x-startX,movedZ=a.z-startZ,actual=Math.hypot(movedX,movedZ)/dt;
        // Run is a speed ceiling, not an animation lock. A small nudge or
        // wall slide can still be a walk. Keep a small hysteresis band so
        // the two animation clips do not restart at a shaky thumb boundary.
        const sprint=a.speed>2&&actual>(wasRunning?1.90:2.15);
        a.animation=sprint?'run':'walk';
        a.gaitRate=Math.min(1.28,actual/(sprint?3.1:1.65));
        a.yaw=Math.atan2(movedX,movedZ);
        const surveyedY=heightAt(a.x,a.z);
        if(surveyedY!==null)a.y=surveyedY;
      }else a.animation='idle';
      const best=nearestWaypoint(a);
      if(best)a.node=best.id;
      return;
    }
    const initialBudget=budget;
    while(a.route.length&&budget>0){
      const dest=routePoint(a.route[0]),d=distance(a,dest);
      if(d>0.000001){
        const amount=reachBeforeOther(role,dest,Math.min(d,budget),d);
        if(amount<=.000001){a.blockedByActor=true;break;}
        const t=amount/d;
        a.yaw=Math.atan2(dest.x-a.x,dest.z-a.z);
        a.x+=(dest.x-a.x)*t;a.y+=(dest.y-a.y)*t;a.z+=(dest.z-a.z)*t;
        budget-=amount;a.moving=true;
      }
      if(distance(a,dest)<0.000001){
        a.x=dest.x;a.y=dest.y;a.z=dest.z;a.route.shift();
        if(dest.id){a.node=dest.id;a.offPath=false;}
        else a.offPath=true;
        if(!a.route.length&&dest.id)events.push({type:"arrived",role,node:a.node});
      }else break;
    }
    const paced=!!a.routePace;
    if(!a.route.length)a.routePace=null;
    // A collision-limited step must not show a full-speed sprint.
    const sprint=pace>2&&(!paced||initialBudget-budget>2.15*dt);
    a.animation=a.moving?(sprint?"run":"walk"):"idle";
    if(a.moving&&paced&&dt>0)a.gaitRate=Math.min(1.28,(initialBudget-budget)/dt/(sprint?3.1:1.65));
    // Only actual physics steps against another body count as a route jam.
    // Rendering, asset loads and WebView pauses do not advance this clock.
    if(dt>0)a.routeBlocked=a.route.length&&a.blockedByActor&&!a.moving?a.routeBlocked+dt:0;
  }
  const routeBlockedSeconds=role=>actors[role]?.route.length?actors[role].routeBlocked:0;
  function stepAside(p,c){
    if(c.yieldTarget)return true;
    const next=p.route.length?routePoint(p.route[0]):null;
    const vx=next?next.x-p.x:p.drive?.x??0,vz=next?next.z-p.z:p.drive?.z??0;
    const norm=Math.hypot(vx,vz);
    if(norm<.01)return false;
    // If the shoulder is blocked by a real wall, also try a diagonal
    // retreat. Every candidate must have a continuous, walkable corridor.
    for(const width of [1.65,1.2,1.0])for(const bias of [0,.45,.85,-.45,-.85])for(const side of [1,-1]){
      const landing={x:c.x+(-vz*side+vx*bias)/norm*width,z:c.z+(vx*side+vz*bias)/norm*width};
      // An endpoint can be clear while its first step points into the player.
      // At contact such a yielding motion can never start; try the other side.
      if((c.x-p.x)*(landing.x-c.x)+(c.z-p.z)*(landing.z-c.z)<-1e-6||
        !clearLine(c,landing)||Math.hypot(p.x-landing.x,p.z-landing.z)<spacing+.25)continue;
      c.route=[];c.offPath=true;c.yieldTarget=landing;
      return true;
    }
    return false;
  }
  function tick(seconds){
    if(!finite(seconds)||seconds<0)throw new Error("Invalid frame time");
    // A suspended WebView must not simulate hours of missed frames.
    const dt=Math.min(seconds,0.1);
    if(advanceTeaSeats(dt)||advanceHandAlignment(dt)||advancePair(dt))return;
    const p=actors.player,c=actors.companion;
    const walkingHome=mode==="follow"&&(traffic&&within(traffic.zone,p)||arcadeTraffic&&within(arcadeTraffic,p));
    if(walkingHome){
      // Hold on the present side of the gate. Routing to another outside
      // waypoint can itself run through the shared throat and deadlock.
      if(!c.yieldTarget&&(c.route.length||c.drive)){
        c.offPath=distance(c,get(c.node))>.00001;
        c.route=[];c.drive=null;
      }
    }
    advance("player",dt);
    const yielding=mode==="follow"&&spacing&&(c.yieldTarget||p.blockedByActor&&stepAside(p,c));
    if(mode==="follow"&&!walkingHome&&!yielding){
      const separation=distance(p,c);
      // No goal is consumed while the companion is already within range.
      // When apart, query only the local authored waypoints that can score.
      if(separation>2.4){
        let goal=p.node;
        if(spacing){
          const forwardX=Math.sin(p.yaw),forwardZ=Math.cos(p.yaw);
          let score=Infinity,rank=Infinity;goal=null;
          nearestWaypoint.within(p,4.25,(n,order,dx,dz,d)=>{
           if(d<1.05)return;
           const fit=Math.abs(d-2.15)+Math.abs(dx*forwardX+dz*forwardZ)*.55+.04*distance(c,n);
           if(fit<score||fit===score&&order<rank){score=fit;goal=n.id;rank=order;}
          });
        }
        if(goal&&c.route.at(-1)!==goal&&c.node!==goal)route("companion",goal);
      }else if(!spacing&&separation<1.1)stop("companion");
    }
    advance("companion",dt);
    detourIfBlocked("player");
    if(mode==="independent"||(mode==="follow"&&layout.terrain?.sampled))detourIfBlocked("companion");
  }
  // Carry a short, slow render frame through the existing collision engine,
  // not through one large movement. A big gap (background/frozen WebView)
  // still advances at most one ordinary frame. Paired and seated animations
  // keep their original world/animation timing and ownership.
  function tickRoamFrame(seconds,ordinary=true){
    if(!finite(seconds)||seconds<0)throw new Error("Invalid frame time");
    const moving=roles.some(role=>{const a=actors[role];return a.drive||a.route.length||a.yieldTarget;});
    const catchUp=ordinary&&moving&&!seated&&!pair.active()&&!jog.active()&&seconds<.45;
    const elapsed=Math.min(seconds,catchUp?.25:.10);
    const steps=elapsed<=.1?1:Math.ceil(elapsed/.085);
    for(let i=0;i<steps;i++)tick(elapsed/steps);
    return elapsed;
  }
  // On-screen navigation must leave the covered-scene cap as soon as a
  // command is queued, before the first movement frame has been rendered.
  function activeMovement(){
    return !!(seated&&(seated.phase<1||seated.direction<0)||alignmentState==='moving'||
      pair.active()||ledPair.active()||jog.active()||roles.some(role=>{
        const a=actors[role];return a.moving||a.drive||a.route.length||a.yieldTarget;
      }));
  }
  let checkpointStamp=null,checkpointMemo=null;
  function checkpoint(){
    if(seated||pair.active()||ledPair.active()||jog.active()||roles.some(role=>{const a=actors[role];return a.moving||a.drive||a.route.length||a.yieldTarget;}))return null;
    const stamp=JSON.stringify([arcadeAccess,mode,...roles.map(role=>{const a=actors[role];return [a.x,a.y,a.z,a.yaw]})]);
    if(stamp===checkpointStamp)return checkpointMemo;
    checkpointStamp=stamp;checkpointMemo=null;
    // Snap only to a nearby surveyed, reachable waypoint; never save through
    // a wall or across a floor-height change. Retain the last safe pair if
    // there is no suitable candidate at the current free-roaming position.
    const candidates=roles.map(role=>{
      const a=actors[role];
      return [...nodes.values()].map(n=>({n,d:distance(a,n)}))
        .filter(({n,d})=>d<=2.0&&Math.abs(a.y-n.y)<=.20&&
          (walkable.length?clearLine(a,n):d<=.00001))
        .sort((u,v)=>u.d-v.d).slice(0,8).filter(({n})=>safeNode(role,n));
    });
    let best=null;
    for(const p of candidates[0])for(const c of candidates[1]){
      if(separated(p.n,c.n)&&(!best||p.d+c.d<best.cost))best={p:p.n,c:c.n,cost:p.d+c.d};
    }
    if(!best)return null;
    const item=(role,n)=>({node:n.id,x:n.x,y:n.y,z:n.z,yaw:actors[role].yaw});
    return checkpointMemo={version:1,origin,mode:mode==="follow"?"follow":"wait",player:item("player",best.p),companion:item("companion",best.c)};
  }
  // GPU interruption must not finish the current waypoint offscreen or
  // replay an arrival that the player never saw.
  function interruptMotion(){
    stopPairWalk();stopPairJog();
    mode="wait";
    for(const role of roles){
      const a=actors[role];
      a.route=[];a.drive=null;a.routePace=null;a.yieldTarget=null;a.moving=false;a.animation="idle";
      a.blockedByActor=false;a.routeBlocked=0;a.lastDetour="";a.gaitRate=1;
      a.offPath=walkable.length>0&&distance(a,get(a.node))>.00001;
    }
    events.length=0;
  }
  function snapshot(){
    const copy=a=>({node:a.node,x:a.x,y:a.y,z:a.z,yaw:a.yaw,animation:a.animation,gaitRate:a.gaitRate??1,moving:a.moving,target:typeof a.route.at(-1)==="string"?a.route.at(-1):null});
    return {player:copy(actors.player),companion:copy(actors.companion),companionMode:mode};
  }
  function visibleChunksFrom(focus,radius=40){
    if(!finite(radius)||radius<0)throw new Error("Invalid chunk radius");
    const points=focus.filter(a=>a&&finite(a.x)&&finite(a.z));
    return chunks.filter(c=>points.some(a=>Math.hypot(Math.max(c.minX-a.x,0,a.x-c.maxX),Math.max(c.minZ-a.z,0,a.z-c.maxZ))<=Math.min(radius,c.localRadius))).map(c=>({id:c.id,url:c.url}));
  }
  function visibleChunks(radius=40){return visibleChunksFrom(Object.values(actors),radius);}
  function drainEvents(){return events.splice(0);}
  return {setHandFloor:fn=>{handFloorAt=typeof fn==='function'?fn:null;},
    localHandWalk:options=>Object.values(actors).every(parked)?localHandLane(handSurface,snapshot(),options):null,
    localHandStartMatches:lane=>Object.values(actors).every(parked)&&localHandStartMatches(lane,snapshot()),
    stageHandWalk,stopHandAlignment,handAlignmentState:()=>alignmentState,unlockArcade,arcadeIsOpen:()=>arcadeAccess,command,setRoutePace,routeMeters,followingMeters,routePreview,routeBlockedSeconds,queuedMove,tick,tickRoamFrame,snapshot,activeMovement,checkpoint,interruptMotion,visibleChunks,visibleChunksFrom,drainEvents,beginTeaSeats,leaveTeaSeats,teaSeatStatus,beginPairWalk,stopPairWalk,beginPairJog,stopPairJog,jogStatus:()=>({...jogState}),pairStatus:()=>({...pairState})};
}
