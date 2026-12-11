export const WALKING_RESIDENTS={
 xiaohua:'走呀。正好想看看，同一块布从阴影里走到灯下是什么颜色。',
 yeyan:'走一段可以。我不赶场，路过有意思的海报就停一下。',
};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const copy=({x,y,z})=>({x,y,z});

export function residentWalk(site,surface){
 let mode='follow',position=copy(site.p),trail=[copy(site.p),copy(site.meet)],cursor=1,yaw=site.yaw,moved=0;
 function step(player,companion,dt){
  moved=0;
  if(!mode)return;
  if(mode==='follow'){
   const last=trail.at(-1);
   if(gap(last,player)>.36&&surface.clearLine(last,player)){
    let earlier=-1;
    for(let i=cursor+2;i<trail.length;i++){
     if(gap(trail[i],player)<.24){earlier=i;break;}
    }
    if(earlier>=0)trail.length=earlier+1;
    else trail.push(copy(player));
   }
  }
  const next=trail[cursor];
  if(!next)return;
  const d=gap(position,next);
  if(mode==='follow'&&(gap(position,player)<1.65||cursor===trail.length-1))return;
  const amount=Math.min(d,dt*(gap(position,player)>4&&mode==='follow'?2.85:1.6));
  if(d>.001){
   const t=amount/d,candidate={
    x:position.x+(next.x-position.x)*t,y:position.y+(next.y-position.y)*t,z:position.z+(next.z-position.z)*t,
   };
   if([player,companion].some(p=>p&&gap(p,candidate)<.74&&gap(p,candidate)<gap(p,position)))return;
   yaw=Math.atan2(next.x-position.x,next.z-position.z);
   position=candidate;moved=amount;
  }
  if(d-amount<=.001){
   cursor+=mode==='follow'?1:-1;
   if(cursor<0){mode=null;yaw=site.yaw;}
  }
 }
 return {step,read:()=>({mode,position,yaw,moved}),dismiss(){
  if(mode==='follow'){mode='return';cursor=Math.max(0,cursor-1);}
 }};
}

export function bindResidentStride(T,root,id){
 const suffix=id==='xiaohua'?'01':'',bones=[];
 root.traverse(b=>{
  if(!b.isBone)return;
  for(const [side,dir] of [['L',1],['R',-1]])for(const [part,amp] of [['Thigh',.29],['Calf',.18],['UpperArm',-.12]]){
   if(b.name==='Bip01_'+side+'_'+part+suffix)bones.push({b,dir,amp,part,q:b.quaternion.clone()});
  }
 });
 const localAxis=new T.Vector3(),parent=new T.Quaternion(),offset=new T.Quaternion();
 let phase=0,layer=false;
 return {
  clear(){if(layer)for(const {b,q} of bones)b.quaternion.copy(q);layer=false;},
  draw(distance,yaw){
   if(distance<=0)return;
   phase=(phase+distance*6.5)%(Math.PI*2);
   root.updateMatrixWorld(true);
   for(const {b,dir,amp,part,q} of bones){
    q.copy(b.quaternion);
    const swing=Math.sin(phase)*dir;
    localAxis.set(Math.cos(yaw),0,-Math.sin(yaw)).applyQuaternion(b.parent.getWorldQuaternion(parent).invert());
    b.quaternion.premultiply(offset.setFromAxisAngle(localAxis,amp*(part==='Calf'?Math.max(0,-swing):swing)));
   }
   layer=true;
  }
 };
}

// A resident guiding a player may go around a stationary body, but never
// through it or a wall. Compare the full detour, not just its waypoints.
const PATROL_CLEARANCE=1.05;
function patrolDetour(from,to,surface,bodies){
 const span=gap(from,to);
 if(span<.35)return null;
 const safeLeg=(a,b)=>{
  if(!surface.clearLine(a,b))return false;
  const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
  return bodies.every(body=>{
   const t=len?Math.max(0,Math.min(1,((body.x-a.x)*dx+(body.z-a.z)*dz)/len)):0;
   return Math.hypot(a.x+t*dx-body.x,a.z+t*dz-body.z)>=PATROL_CLEARANCE;
  });
 };
 for(const width of [1.16,1.42])for(const side of [1,-1])for(const tail of [0,.65,1.1,1.6]){
  if(tail>=span-.35)continue;
  const f=1-tail/span,rx=from.x+(to.x-from.x)*f,rz=from.z+(to.z-from.z)*f;
  const ry=surface.heightAt?.(rx,rz)??(from.y+(to.y-from.y)*f);
  if(!Number.isFinite(ry)||Math.abs(ry-(from.y+(to.y-from.y)*f))>.21)continue;
  const rejoin={x:rx,y:ry,z:rz};
  const dx=-(to.z-from.z)*width*side/span,dz=(to.x-from.x)*width*side/span;
  const around=[from,rejoin].map(p=>{
   const x=p.x+dx,z=p.z+dz;
   const y=surface.heightAt?.(x,z)??p.y;
   return {x,y,z,valid:Number.isFinite(y)&&Math.abs(y-p.y)<=.21};
  });
  if(around.every(p=>p.valid)&&safeLeg(from,around[0])&&safeLeg(around[0],around[1])&&safeLeg(around[1],rejoin)&&safeLeg(rejoin,to))return tail?[...around,rejoin]:around;
 }
 return null;
}

/** A local free-walking route uses only checked ground segments. No phone or
 * model requests are needed to animate ordinary street movement. */
export function residentPatrol(site,points,surface){
 const lookAround=site.id==='xiaohua',theatre=site.id==='yeyan';
 const pace=lookAround?.94:theatre?1.18:1.15;
 let position=copy(site.p),yaw=site.yaw,index=1,direction=1,wait=3,moved=0,last=0,guiding=false,detour=[],nextDetourAt=0,clock=0;
 const end=points.length-1,shelter=theatre&&site.shelter?.path;
 let dryIndex=0,dryTarget=null,inShelterRun=false;
 function stepShelter(player,companion,dt,rain){
  if(dryTarget===null){
   if(!rain&&dryIndex===0){
    inShelterRun=false;last=2;direction=-1;index=1;wait=.45;
    return;
   }
   if(rain&&dryIndex===shelter.length-1)return;
   dryTarget=dryIndex+(rain?1:-1);
  }
  const next=shelter[dryTarget],d=gap(position,next),amount=Math.min(d,dt*pace);
  if(d>.001){
   const t=amount/d,candidate={x:position.x+(next.x-position.x)*t,y:position.y+(next.y-position.y)*t,z:position.z+(next.z-position.z)*t};
   if(!surface.clearLine(position,candidate)||[player,companion].some(p=>p&&Math.abs(p.y-candidate.y)<.5&&
    gap(p,candidate)<PATROL_CLEARANCE&&gap(p,candidate)<gap(p,position)))return;
   yaw=Math.atan2(next.x-position.x,next.z-position.z);position=candidate;moved=amount;
  }
  if(d-amount<=.001){dryIndex=dryTarget;dryTarget=null;}
 }
 const atLookout=()=>lookAround&&end>=3&&last===end&&wait>0&&gap(position,points[end])<.08;
 const canGuide=()=>lookAround&&end>=3&&!guiding&&!atLookout();
 return {
  step(player,companion,dt,raining=false,shelterLoaded=false){
   moved=0;
   if(!Number.isFinite(dt)||dt<=0)return;
   clock+=dt;
   const wet=!!(raining&&shelter&&shelterLoaded);
   if(wet&&!inShelterRun&&gap(position,shelter[0])<.001){
    dryIndex=0;dryTarget=null;inShelterRun=true;
   }
   if(inShelterRun){
    // Finish the current small segment before changing course. No teleport
    // when weather flips or when a paused conversation releases the actor.
    stepShelter(player,companion,dt,raining);
    return;
   }
   if(guiding){
    if(!player||gap(player,position)>12){guiding=false;detour=[];return;}
    // On the parallel sidewalk the player may reach the lookout first.
    if(gap(player,position)>4.1&&gap(player,points[end])>2.2||!surface.clearLine(position,player))return;
   }else if(!wet&&[player,companion].some(p=>p&&gap(p,position)<2.15))return;
   if(wait>0&&!wet){wait=Math.max(0,wait-dt);return;}
   if(wet&&gap(position,points[last])<.001&&last!==2)index=last+(last<2?1:-1);
   const anchor=points[index],next=detour[0]??anchor;if(!next)return;
   const d=gap(position,next),amount=Math.min(d,dt*pace);
   if(d>.001){
    const t=amount/d,candidate={x:position.x+(next.x-position.x)*t,y:position.y+(next.y-position.y)*t,z:position.z+(next.z-position.z)*t};
    const bodies=[player,companion].filter(Boolean);
    const occupied=bodies.some(p=>gap(p,candidate)<PATROL_CLEARANCE);
    if(!surface.clearLine(position,candidate)||occupied){
     if(guiding&&occupied&&clock>=nextDetourAt){
      nextDetourAt=clock+.35;
      detour=patrolDetour(position,anchor,surface,bodies)??detour;
     }
     return;
    }
    yaw=Math.atan2(next.x-position.x,next.z-position.z);position=candidate;moved=amount;
   }
   if(d-amount<=.001){
    if(detour.length){detour.shift();return;}
    last=index;
    if(index===end||index===0){
     direction=-direction;wait=index===0?5:guiding?15:lookAround?8:theatre?5:7;
     guiding=false;
    }else wait=guiding?.25:lookAround?2.4:theatre?.9:1.2;
    index+=direction;
   }
  },
  startGuide(){
   if(!canGuide())return false;
   if(direction<0){
    // Reverse a partially traversed segment from its actual pose, not a teleport.
    const onLast=gap(position,points[last])<.08;
    index=onLast?Math.min(last+1,end):last;
   }
   direction=1;guiding=true;wait=0;detour=[];nextDetourAt=0;return true;
  },
  stopGuide(){guiding=false;detour=[];},
  read:()=>({position,yaw,moved,guiding,sheltered:inShelterRun&&gap(position,shelter.at(-1))<.08&&moved===0,atLookout:atLookout(),canGuide:canGuide()})
 };
}
