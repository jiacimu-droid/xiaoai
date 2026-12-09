// One collision-checked shared clock. The caller must have both participants'
 // affirmative consent to this particular walk before starting.
const ROLES=['player','companion'];
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function createPairMotion({surface,speed=.78,jog=false}){
 if(!surface||!Number.isFinite(speed)||(jog?speed!==3.1:speed<.45||speed>.95))throw new Error('Expected a measured pair lane');
 const bounds=jog?[1.50,1.90,16]:[.83,.97,10];
 let live=null;
 return {
  begin(lane,snapshot,authorized){
   if(!authorized||live||!ROLES.every(role=>{
    const t=lane?.[role],s=snapshot?.[role];
    return finite(t?.start)&&finite(t?.end)&&finite(s)&&!s.moving&&s.target===null&&
      length(s,t.start)<.025&&surface.allowed(s.x,s.z)&&surface.clearLine(s,t.end);
   }))return false;
   const tracks=Object.fromEntries(ROLES.map(role=>[role,{...lane[role],start:{x:snapshot[role].x,z:snapshot[role].z},end:{...lane[role].end}}]));
   const lengths=ROLES.map(role=>length(tracks[role].start,tracks[role].end));
   if(lengths[0]<1||lengths[0]>bounds[2]+.0001||Math.abs(lengths[0]-lengths[1])>.04)return false;
   const seenAt=t=>Object.fromEntries(ROLES.map(role=>{
    const {start,end}=tracks[role],x=start.x+(end.x-start.x)*t,z=start.z+(end.z-start.z)*t;
    return [role,{x,y:surface.heightAt(x,z),z,yaw:Math.atan2(end.x-start.x,end.z-start.z)}];
   }));
   const tests=Math.ceil(lengths[0]/.07);
   for(let k=0;k<=tests;k++){
    const pose=seenAt(k/tests);
    if(!ROLES.every(role=>Number.isFinite(pose[role].y))||
       Math.abs(pose.player.y-pose.companion.y)>.045||
       length(pose.player,pose.companion)<bounds[0]||length(pose.player,pose.companion)>bounds[1])return false;
   }
   live={seenAt,length:lengths[0],traveled:0};
   return true;
  },
  step(seconds,{visible=true,interrupted=false}={}){
   if(!live)return null;
   if(!visible||interrupted){live=null;return {kind:'cancelled'};}
   if(!Number.isFinite(seconds)||seconds<0)return null;
   live.traveled=Math.min(live.length,live.traveled+Math.min(.10,seconds)*speed);
   const u=live.traveled/live.length,poses=live.seenAt(u);
   const safe=ROLES.every(role=>surface.allowed(poses[role].x,poses[role].z)&&Number.isFinite(poses[role].y))&&
     Math.abs(poses.player.y-poses.companion.y)<=.045&&length(poses.player,poses.companion)>=bounds[0];
   if(!safe){live=null;return {kind:'blocked'};}
   const elapsed=live.traveled/speed,remaining=(live.length-live.traveled)/speed;
   if(u===1){live=null;return {kind:'arrived',poses,seconds:elapsed,remaining};}
   return {kind:'walking',poses,seconds:elapsed,remaining};
  },
  active(){return Boolean(live);},
 };
}

const pointAt=(a,b,u)=>({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u});
function floorPair(surface,p,c){
 const py=surface.heightAt(p.x,p.z),cy=surface.heightAt(c.x,c.z);
 return Number.isFinite(py)&&Number.isFinite(cy)&&Math.abs(py-cy)<=.04&&
   surface.allowed(p.x,p.z)&&surface.allowed(c.x,c.z)&&surface.clearLine(p,c)?[py,cy]:null;
}
export function localHandStartMatches(lane,view){
 return Boolean(lane?.origins)&&ROLES.every(role=>{
  const a=view?.[role],o=lane.origins[role];
  return finite(a)&&finite(o)&&Number.isFinite(a.y)&&!a.moving&&!a.target&&length(a,o)<.07&&Math.abs(a.y-o.y)<.04;
 });
}
export function localHandLane(surface,view,{playerLeads=false}={}){
 const p=view?.player,c=view?.companion;
 if(!finite(p)||!finite(c)||p.moving||p.target||c.moving||c.target||!Number.isFinite(p.y)||!Number.isFinite(c.y)||
    Math.abs(p.y-c.y)>.055)return null;
 const gap=length(p,c);
 if(gap<.80||gap>3.05||!floorPair(surface,p,c))return null;
 const mx=(p.x+c.x)/2,mz=(p.z+c.z)/2,origins={player:{x:p.x,y:p.y,z:p.z},companion:{x:c.x,y:c.y,z:c.z}};
 const sideYaw=Math.atan2(c.z-p.z,p.x-c.x);
 const face=Number.isFinite(p.yaw)?p.yaw:sideYaw;
 // Score the actual open corridor, not the name of a waypoint. Prefer
 // direction of travel when there is room; retain shorter safe strolls.
 const yawOptions=[face,...Array.from({length:16},(_,i)=>sideYaw+i*Math.PI/8)];
 let best=null,bestScore=-Infinity;
 for(const yaw of yawOptions){
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  const sign=(c.x-p.x)*dz-(c.z-p.z)*dx>=0?1:-1;
  const px=dz*.44*sign,pz=-dx*.44*sign;
  const a={x:mx-px,z:mz-pz},b={x:mx+px,z:mz+pz};
  const shift=Math.max(length(a,p),length(b,c));
  if(shift>1.62||!surface.clearLine(p,a)||!surface.clearLine(c,b))continue;
  let valid=true;
  for(let i=1;i<=14;i++){
   const x=pointAt(p,a,i/14),z=pointAt(c,b,i/14),y=floorPair(surface,x,z);
   if(!y||length(x,z)<.80||Math.abs(y[0]-p.y)>.12||Math.abs(y[1]-c.y)>.12){valid=false;break;}
  }
  if(!valid)continue;
  const at=floorPair(surface,a,b);
  if(!at)continue;
  // Player-led steering checks every real step; it only needs a safe stance.
  // A fixed companion-led stroll still needs a real one-metre lane.
  for(const meters of playerLeads?[10,8,6,4,2.5,1.5,1,0]:[10,8,6,4,2.5,1.5,1]){
   const endP={x:a.x+dx*meters,z:a.z+dz*meters},endC={x:b.x+dx*meters,z:b.z+dz*meters};
   if(!surface.clearLine(a,endP)||!surface.clearLine(b,endC))continue;
   let pass=true,last=at;
   const samples=Math.ceil(meters/.19);
   for(let i=1;i<=samples;i++){
    const y=floorPair(surface,pointAt(a,endP,i/samples),pointAt(b,endC,i/samples));
    if(!y||Math.abs(y[0]-last[0])>.055||Math.abs(y[1]-last[1])>.055){pass=false;break;}
    last=y;
   }
   if(!pass)continue;
   const score=meters*.38+Math.cos(yaw-face)*1.15-shift*1.1;
   if(score>bestScore){bestScore=score;best={yaw:Math.atan2(dx,dz),origins,tracks:{player:{start:{...a,y:at[0]},end:endP},companion:{start:{...b,y:at[1]},end:endC}}};}
   break;
  }
 }
 return best;
}
export function createHandAlignment(surface){
 let live=null;
 return {
  begin(lane,view){
   if(live||!localHandStartMatches(lane,view))return false;
   const span=Math.max(...ROLES.map(role=>length(view[role],lane.tracks[role].start)));
   if(!Number.isFinite(span)||span>1.68||!ROLES.every(role=>surface.clearLine(view[role],lane.tracks[role].start)))return false;
   live={lane,duration:Math.max(.12,span/.88),t:0,before:Object.fromEntries(ROLES.map(role=>[role,{...view[role]}]))};return true;
  },
  step(dt){
   if(!live)return null;
   const a=live;a.t=Math.min(a.duration,a.t+Math.max(0,Math.min(.1,dt)));
   const u=a.t/a.duration;
   const poses=Object.fromEntries(ROLES.map(role=>{
    const start=a.before[role],end=a.lane.tracks[role].start,p=pointAt(start,end,u);
    const moving=u<1&&length(start,end)>.02,angle=moving?Math.atan2(end.x-start.x,end.z-start.z):a.lane.yaw;
    return [role,{...p,yaw:angle,moving}];
   }));
   const y=floorPair(surface,poses.player,poses.companion);
   if(!y||length(poses.player,poses.companion)<.80){live=null;return {kind:'blocked'};}
   poses.player.y=y[0];poses.companion.y=y[1];
   if(u===1)live=null;
   return {kind:u===1?'ready':'moving',poses};
  },
  clear(){const had=!!live;live=null;return had;},
  active:()=>!!live,
 };
}

// A consented player-led stroll has no automatic destination or timeout.
// Rotate about the leader; the follower keeps the same hand and side.
export function createLedPairMotion(surface){
 let live=null;
 const wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function step(seconds){
  if(!live)return null;
  const dt=Math.min(.10,Math.max(0,seconds));
  const {p,c,speed}=live,amount=Math.hypot(live.x,live.z);
  let moved=false,blocked=false;
  if(dt>0&&amount>=.01){
   const desired=Math.atan2(live.x,live.z),delta=wrapped(desired-p.yaw);
   const yaw=p.yaw+Math.sign(delta)*Math.min(Math.abs(delta),.92*dt);
   const stride=Math.abs(wrapped(desired-yaw))<.13?dt*speed*Math.min(1,amount):0;
   const nextP={x:p.x+Math.sin(yaw)*stride,z:p.z+Math.cos(yaw)*stride,yaw};
   const nextC={x:nextP.x+live.side*Math.cos(yaw),z:nextP.z-live.side*Math.sin(yaw),yaw};
   const middleP=pointAt(p,nextP,.5),halfYaw=(p.yaw+yaw)/2;
   const middleC={x:middleP.x+live.side*Math.cos(halfYaw),z:middleP.z-live.side*Math.sin(halfYaw)};
   const mid=floorPair(surface,middleP,middleC),end=floorPair(surface,nextP,nextC);
   if(mid&&end&&[p,c].every((from,i)=>{
    const to=i?nextC:nextP,half=i?middleC:middleP;
    return Math.abs(mid[i]-from.y)<.04&&Math.abs(end[i]-mid[i])<.04&&
      surface.clearLine(from,half)&&surface.clearLine(half,to);
   })){
    nextP.y=end[0];nextC.y=end[1];live.p=nextP;live.c=nextC;
    moved=stride>.0001;
    if(moved)live.seconds+=dt;
   }else blocked=true;
  }
  // At rest don't advance the foot cycle or drag either participant.
  const posing=moved?Math.min(1,live.blend+dt/.26):Math.max(0,live.blend-dt/.18);
  live.blend=posing;
  return {kind:'walking',steered:true,moving:moved,blocked,seconds:live.seconds,
   remaining:posing*.24,poses:{player:live.p,companion:live.c}};
 }
 return {
  begin(view,yaw){
   const p=view?.player,c=view?.companion;
   if(live||!Number.isFinite(yaw)||!ROLES.every(role=>finite(view?.[role])&&!view[role].moving&&view[role].target===null))return false;
   const side=(c.x-p.x)*Math.cos(yaw)-(c.z-p.z)*Math.sin(yaw);
   const forward=(c.x-p.x)*Math.sin(yaw)+(c.z-p.z)*Math.cos(yaw);
   const floor=floorPair(surface,p,c);
   if(!floor||Math.abs(side)<.825||Math.abs(side)>.975||Math.abs(forward)>.026)return false;
   live={p:{x:p.x,y:floor[0],z:p.z,yaw},c:{x:c.x,y:floor[1],z:c.z,yaw},
    side,speed:.78,x:0,z:0,seconds:0,blend:0};
   return true;
  },
  drive(x,z){if(!live||![x,z].every(Number.isFinite))return false;live.x=x;live.z=z;return true;},
  step,active:()=>Boolean(live),clear(){const had=Boolean(live);live=null;return had;},
 };
}
