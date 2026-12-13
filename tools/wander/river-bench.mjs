import {createWalkSurface} from './world-core.mjs';

const z=24.7,x=-49.88,floor=.05,yaw=Math.PI/2;
const pad=(id,dx,dz)=>Object.freeze({id:'river_bench_'+id,x:x+dx,y:floor,z:z+dz});
const ready={player:pad('you',.89,-.74),companion:pad('mate',.89,.74)};
const focus={player:Object.freeze({x:-49.66,y:floor,z:ready.player.z,yaw}),companion:Object.freeze({x:-49.72,y:floor,z:ready.companion.z,yaw})};
// Measured on the stock seated pair. Keep each actor's original seat depth,
// and leave the two existing walk-up marks and ordinary sitting pose intact.
const together=Object.freeze({
 player:Object.freeze({...focus.player,z:z-.2235}),
 companion:Object.freeze({...focus.companion,z:z+.2235}),
});
export const RIVER_BENCH=Object.freeze({x,z,floor,yaw,length:2.64,depth:.57,seatHeight:.378,
 ready:Object.freeze(ready),focus:Object.freeze(focus),together,
 box:Object.freeze([x-.285,x+.285,z-1.32,z+1.32]),
});
export function atBenchReady(actor,role){
 const p=ready[role];
 return !!actor&&!!p&&actor.node===p.id&&actor.target===null&&!actor.moving&&
  Math.hypot(actor.x-p.x,actor.y-p.y,actor.z-p.z)<.035;
}
export function nearRiverBench(actor){
 return !!actor&&[actor.x,actor.y,actor.z].every(Number.isFinite)&&Math.abs(actor.y-floor)<.23&&
  Math.hypot(actor.x-(x+.76),actor.z-z)<2.22;
}
export function riverBenchLayout(layout){
 if(!layout?.riverWalk||layout.riverBenchSeats||!Array.isArray(layout.nodes)||!Array.isArray(layout.edges))return layout;
 const all=new Map(layout.nodes.map(n=>[n.id,n])),west=all.get('river_west_2'),north=all.get('river_west_3');
 if(west?.x!==-49.1||west.z!==23||north?.x!==-49.1||north.z!==30||Object.values(ready).some(n=>all.has(n.id)))return layout;
 const terrain={...layout.terrain,obstacles:[...(layout.terrain.obstacles??[]),RIVER_BENCH.box]};
 const base=createWalkSurface(layout.terrain),s=createWalkSurface(terrain);
 for(const [i,j] of layout.edges){
  const a=all.get(i),b=all.get(j);
  if(!a||!b)return layout;
  if(Math.max(a.x,b.x)<x-.56||Math.min(a.x,b.x)>x+.56||Math.max(a.z,b.z)<z-1.60||Math.min(a.z,b.z)>z+1.60)continue;
  if(base.clearLine(a,b)&&!s.clearLine(a,b)||base.clearLine(b,a)&&!s.clearLine(b,a))return layout;
 }
 const links=[[west,ready.player],[ready.player,ready.companion],[ready.companion,north]];
 if(Object.values(ready).some(p=>!s.allowed(p.x,p.z)||Math.abs(s.heightAt(p.x,p.z)-floor)>.01)||
    !Object.values(focus).every(p=>base.heightAt(p.x,p.z)===floor&&!s.allowed(p.x,p.z))||
    links.some(([a,b])=>!s.clearLine(a,b)||!s.clearLine(b,a)))return layout;
 return {...layout,terrain,nodes:[...layout.nodes,...Object.values(ready)],
  edges:[...layout.edges,...links.map(([a,b])=>[a.id,b.id])],
  riverBenchSeats:{version:1,
   together:{version:1,player:{ready:ready.player.id,spot:together.player},companion:{ready:ready.companion.id,spot:together.companion}},
   player:{ready:ready.player.id,spot:focus.player},companion:{ready:ready.companion.id,spot:focus.companion}},
 };
}
