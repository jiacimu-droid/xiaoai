import {createWalkSurface} from './world-core.mjs';
import {matchesSouthSurvey} from './south-solid.mjs';

export const SOUTH_LANE_WALK = Object.freeze({id:'south_rear_court',label:'南街后巷'});
const entryId='south_lane_6';
const forkId='south_rear_fork';
const coords=[
 [forkId,157.8,65.4], ['south_rear_west_1',157.4,69], ['south_rear_west_2',156.8,74],
 ['south_rear_west_3',153.9,74.8], ['south_rear_west_4',149.4,75.2], ['south_rear_west_5',147,77.5],
 [SOUTH_LANE_WALK.id,145.5,79.2], ['south_rear_inner_1',148.3,79.6], ['south_rear_inner_2',151,79.5],
 ['south_rear_inner_3',153,81], ['south_rear_inner_4',154,84.5], ['south_rear_turn',157.3,86],
 ['south_rear_east_1',158.7,83], ['south_rear_east_2',159,79], ['south_rear_east_3',158.9,75],
 ['south_rear_east_4',159.15,70], ['south_rear_east_5',159.15,67],
];

// Navigation only: the road, curb and building backs come from the existing
// south-street GLB. No unmeasured shortcut across a wall, floor seam, or facade.
export function southLaneLoop(layout){
 if(!matchesSouthSurvey(layout?.terrain?.southStreetSurvey)||
    !layout.chunks?.some(c=>c.id==='south_street'&&c.url==='models/south-street.glb'&&
      c.minX<=145&&c.maxX>=160&&c.minZ<=63&&c.maxZ>=87)||
    !Array.isArray(layout.nodes)||!Array.isArray(layout.edges))return layout;
 const original=layout.nodes.find(n=>n.id===entryId);
 if(!original||original.x!==157.05||original.y!==.09||original.z!==63.24)return layout;
 const registered=new Set(layout.nodes.map(n=>n.id));
 if(coords.some(([id])=>registered.has(id))||layout.destinations?.some?.(p=>p?.id===SOUTH_LANE_WALK.id))return layout;

 const surface=createWalkSurface(layout.terrain);
 const nodes=coords.map(([id,x,z])=>({id,x,y:surface.heightAt(x,z),z}));
 if(nodes.some(n=>!Number.isFinite(n.y)||!surface.allowed(n.x,n.z)))return layout;
 const pairs=[[original,nodes[0]],...nodes.map((n,i)=>[n,nodes[(i+1)%nodes.length]])];
 for(const [a,b] of pairs){
  if(!surface.clearLine(a,b))return layout;
  // Keep navigable floor either side as well as under the route center.
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  for(const offset of [-.29,.29]){
   const x=-dz/d*offset,z=dx/d*offset;
   if(!surface.allowed(a.x+x,a.z+z)||!surface.clearLine({x:a.x+x,z:a.z+z},{x:b.x+x,z:b.z+z}))return layout;
  }
 }
 return {...layout,southRearLoop:true,nodes:[...layout.nodes,...nodes],
  edges:[...layout.edges,...pairs.map(([a,b])=>[a.id,b.id])],
  destinations:[...(Array.isArray(layout.destinations)?layout.destinations:[]),SOUTH_LANE_WALK]};
}
