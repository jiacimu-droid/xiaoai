import {createWalkSurface} from './world-core.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finitePoint=n=>n&&[n.x,n.z].every(Number.isFinite);
const inside=(n,c)=>n.x>=c.minX&&n.x<=c.maxX&&n.z>=c.minZ&&n.z<=c.maxZ;

export function nextStreetPlan(m){
 const l=m?.layout,d=m?.appearance?.nextStreet;
 if(d?.chunk!=='next_street_join'||!l?.terrain)return null;
 const entry=l.nodes?.find(n=>n.id===d.entry),meeting=l.nodes?.find(n=>n.id===d.meeting),landmark=l.nodes?.find(n=>n.id===d.landmark);
 if(![entry,meeting,landmark].every(finitePoint))return null;
 const bridge=l.chunks?.find(c=>c.id===d.chunk&&c.url==='models/new_street_join.glb');
 const far=l.chunks?.find(c=>c.id==='new_street_vista');
 if(!bridge||!far||!inside(meeting,far)||!inside(landmark,far)||distance(entry,landmark)<10||
    distance(meeting,landmark)<1.5||distance(meeting,landmark)>4.0)return null;
 const {allowed}=createWalkSurface(l.terrain);
 if(![entry,meeting,landmark].every(n=>allowed(n.x,n.z)))return null;
 return {entry,meeting,landmark};
}

export function nearNextStreet(plan,p,chapter){
 if(!plan||chapter!==4||!finitePoint(p))return false;
 const span=distance(plan.entry,plan.landmark);
 const along=((p.x-plan.entry.x)*(plan.landmark.x-plan.entry.x)+(p.z-plan.entry.z)*(plan.landmark.z-plan.entry.z))/span;
 const off=Math.abs((p.x-plan.entry.x)*(plan.landmark.z-plan.entry.z)-(p.z-plan.entry.z)*(plan.landmark.x-plan.entry.x))/span;
 return along>=-5&&along<=span+5&&off<5;
}

export function nextStreetOpportunity(plan,snapshot,chapter){
 const c=snapshot?.companion;
 return nearNextStreet(plan,snapshot?.player,chapter)&&finitePoint(c)&&distance(c,plan.meeting)>.70;
}
