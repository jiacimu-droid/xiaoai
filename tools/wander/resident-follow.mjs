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

/** A local free-walking route uses only checked ground segments. No phone or
 * model requests are needed to animate ordinary street movement. */
export function residentPatrol(site,points,surface){
 const lookAround=site.id==='xiaohua',theatre=site.id==='yeyan';
 const pace=lookAround?.94:theatre?1.18:1.15;
 let position=copy(site.p),yaw=site.yaw,index=1,direction=1,wait=3,moved=0,last=0,guiding=false;
 const end=points.length-1;
 const atLookout=()=>lookAround&&end>=3&&last===end&&wait>0&&gap(position,points[end])<.08;
 const canGuide=()=>lookAround&&end>=3&&!guiding&&!atLookout();
 return {
  step(player,companion,dt){
   moved=0;
   if(!Number.isFinite(dt)||dt<=0)return;
   if(guiding){
    if(!player||gap(player,position)>12){guiding=false;return;}
    // On the parallel sidewalk the player may reach the lookout first.
    if(gap(player,position)>4.1&&gap(player,points[end])>2.2||!surface.clearLine(position,player))return;
   }else if([player,companion].some(p=>p&&gap(p,position)<2.15))return;
   if(wait>0){wait=Math.max(0,wait-dt);return;}
   const next=points[index];if(!next)return;
   const d=gap(position,next),amount=Math.min(d,dt*pace);
   if(d>.001){
    const t=amount/d,candidate={x:position.x+(next.x-position.x)*t,y:position.y+(next.y-position.y)*t,z:position.z+(next.z-position.z)*t};
    if(!surface.clearLine(position,candidate)||[player,companion].some(p=>p&&gap(p,candidate)<1.05))return;
    yaw=Math.atan2(next.x-position.x,next.z-position.z);position=candidate;moved=amount;
   }
   if(d-amount<=.001){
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
   direction=1;guiding=true;wait=0;return true;
  },
  stopGuide(){guiding=false;},
  read:()=>({position,yaw,moved,guiding,atLookout:atLookout(),canGuide:canGuide()})
 };
}
