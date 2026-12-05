// One collision-checked shared clock. The caller must have both participants'
 // affirmative consent to this particular walk before starting.
const ROLES=['player','companion'];
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function createPairMotion({surface,speed=.78,jog=false}){
 if(!surface||!Number.isFinite(speed)||(jog?speed!==3.1:speed<.45||speed>.95))throw new Error('Expected a measured pair lane');
 const bounds=jog?[1.50,1.90,16]:[.83,.97,8];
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
   if(lengths[0]<1||lengths[0]>bounds[2]||Math.abs(lengths[0]-lengths[1])>.04)return false;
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
