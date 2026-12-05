import {RIVER_BENCH} from './river-bench.mjs';

export const RIVER_PHOTO_KEY='wander-river-portrait-v1';

export function riverPortraitFrame(snapshot,status){
 const seat=status?.teaSeat;
 if(status?.ready!==true||status.recovering||seat?.site!=='river'||seat.kind!=='seated'||seat.fold!==1)return null;
 const {player,companion}=snapshot??{};
 for(const [role,p] of Object.entries({player,companion})){
  const q=RIVER_BENCH.focus[role];
  if(!p||p.moving||p.target!==null||![p.x,p.y,p.z].every(Number.isFinite)||
     Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.045)return null;
 }
 const x=(player.x+companion.x)*.5,z=(player.z+companion.z)*.5,y=RIVER_BENCH.floor;
 return {eye:{x:x+3.65,y:y+1.43,z:z+.69},aim:{x:x+.02,y:y+.70,z},riverSeated:true};
}
