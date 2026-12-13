import {RIVER_BENCH,atBenchReady} from './river-bench.mjs';

export const RIVER_BENCH_INVITATION=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不坐，留在原地'}),
 Object.freeze({id:'follow',label:'跟上玩家，一起走'}),
 Object.freeze({id:'roam0',label:'和玩家在河畔长椅并排坐一会儿；若还不在长椅旁，先走到另一侧'}),
]);
// Only the separate, explicit invitation can offer the close pose. The
// companion may choose ordinary seating instead, even at the same bench.
export const RIVER_LEAN_INVITATION=Object.freeze([
 RIVER_BENCH_INVITATION[0],RIVER_BENCH_INVITATION[1],
 Object.freeze({id:'roam0',label:'愿意坐一会，但想留出一点空位，不靠肩'}),
 Object.freeze({id:'roam1',label:'接受靠肩邀请，走到长椅旁，肩靠肩安静地一起看河面'}),
]);
const valid=a=>a&&typeof a.node==='string'&&[a.x,a.y,a.z].every(Number.isFinite);
const parked=a=>!!valid(a)&&a.target===null&&!a.moving;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const nearBenchMate=a=>!!valid(a)&&Math.abs(a.y-RIVER_BENCH.floor)<.32&&Math.hypot(a.x-RIVER_BENCH.x,a.z-RIVER_BENCH.z)<8;
export function canInviteBench(v,meters){
 return !!v&&atBenchReady(v.player,'player')&&parked(v.companion)&&nearBenchMate(v.companion)&&
   Number.isFinite(meters)&&meters>=0&&meters<=12;
}
export function resolveBenchInvite(origin,v,reply,meters,together=false){
 if(!canInviteBench(v,meters)||!parked(origin?.companion)||
    origin.companion.node!==v.companion.node||gap(origin.companion,v.companion)>.08)return 'stale';
 if(reply?.actionId==='follow')return 'follow';
 if(together===true&&reply?.actionId==='roam1')return 'lean';
 return reply?.actionId==='roam0'?'accept':reply?.actionId==='wait'?'decline':'unknown';
}
export function benchInviteTravel(v){
 if(!atBenchReady(v?.player,'player')||!valid(v?.companion))return 'left';
 const mate=v.companion,pad=RIVER_BENCH.ready.companion;
 if(atBenchReady(mate,'companion'))return 'arrived';
 if(mate.target===pad.id)return 'travel';
 return mate.target===null&&mate.node===pad.id&&mate.moving&&gap(mate,pad)<.45?'settling':'left';
}
