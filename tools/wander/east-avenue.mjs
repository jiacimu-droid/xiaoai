import {createWalkSurface} from './world-core.mjs';

export const EAST_AVENUE=Object.freeze({id:'east_avenue_end',label:'东口长街'});
const approach='east_test_1_16',returnTo='east_test_1_17';
const lane=[
 ['east_avenue_n0',165.425,34.8],['east_avenue_n1',171.1,34.72],['east_avenue_n2',175.6,34.6],
 ['east_avenue_n3',180.1,34.6],['east_avenue_n4',184.6,34.6],['east_avenue_n5',189.1,34.6],
 [EAST_AVENUE.id,190.65,35.55],['east_avenue_s5',189.8,36.65],['east_avenue_s4',185.35,36.72],
 ['east_avenue_s3',180.85,36.72],['east_avenue_s2',176.35,36.72],['east_avenue_s1',171.85,36.72],
 ['east_avenue_s0',168.7,36.72],
];

export function eastAvenueLayout(layout){
 const s=layout?.terrain?.farEastSurvey;
 if(!s||s.x!==159.3||s.z!==20||s.step!==.35||s.width!==94||s.depth!==112||
    !Array.isArray(s.cmRuns)||s.cmRuns.length!==1356||
    !layout.chunks?.some(c=>c.id==='east_candidate'&&c.url==='models/arcade-east.glb'&&
      c.minX<=165&&c.maxX>=191&&c.minZ<=34&&c.maxZ>=38)||
    !Array.isArray(layout.nodes)||!Array.isArray(layout.edges))return layout;
 const by=new Map(layout.nodes.map(n=>[n.id,n])),from=by.get(approach),to=by.get(returnTo);
 if(from?.x!==165.425||from.z!==35.575||to?.x!==167.175||to.z!==37.325||
    lane.some(([id])=>by.has(id))||layout.destinations?.some?.(p=>p?.id===EAST_AVENUE.id)||
    !layout.edges.some(([a,b])=>(a===approach&&b===returnTo)||(a===returnTo&&b===approach)))return layout;
 const walk=createWalkSurface(layout.terrain);
 const nodes=lane.map(([id,x,z])=>({id,x,y:walk.heightAt(x,z),z}));
 const path=[from,...nodes,to];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  if(!walk.allowed(a.x,a.z)||!walk.allowed(b.x,b.z)||!walk.clearLine(a,b))return layout;
  for(const r of [-.33,.33]){
   const x=-dz*r/len,z=dx*r/len;
   const start={x:a.x+x,z:a.z+z},end={x:b.x+x,z:b.z+z};
   if(!walk.allowed(start.x,start.z)||!walk.allowed(end.x,end.z)||!walk.clearLine(start,end))return layout;
  }
 }
 return {...layout,eastAvenue:true,nodes:[...layout.nodes,...nodes],
  edges:[...layout.edges,...path.slice(1).map((b,i)=>[path[i].id,b.id])],
  destinations:[...(Array.isArray(layout.destinations)?layout.destinations:[]),EAST_AVENUE]};
}
