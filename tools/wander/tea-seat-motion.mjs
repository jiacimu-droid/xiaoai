// The map declares two measured seat corridors. These are not walkable
// surfaces: only this paired, bounded action may occupy their end points.
const names=['player','companion'];
const point=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const smooth=t=>{const n=Math.max(0,Math.min(1,t));return n*n*(3-2*n);};
export function readTeaSeats(layout,v=layout?.teaSeats,minimumGap=1.3){
 if(v?.version!==1||!Array.isArray(layout.nodes))return null;
 const ids=new Map(layout.nodes.map(n=>[n.id,n]));
 const pair={};
 for(const name of names){
  const slot=v[name],ready=ids.get(slot?.ready),spot=slot?.spot;
  if(!point(ready)||!point(spot)||!Number.isFinite(spot.yaw)||Math.abs(spot.yaw)>Math.PI||
     distance(ready,spot)>.95||Math.abs(ready.y-spot.y)>.14)return null;
  pair[name]={ready,spot};
 }
 if(pair.player.ready.id===pair.companion.ready.id||
    Math.min(...[pair.player.ready,pair.player.spot].flatMap(a=>[pair.companion.ready,pair.companion.spot].map(b=>distance(a,b))))<minimumGap)return null;
 return pair;
}
export function atSeatReady(actor,slot){
 return !!actor&&!!slot&&actor.node===slot.ready.id&&!actor.moving&&actor.target===null&&distance(actor,slot.ready)<.035;
}
export function teaSeatPose(from,to,phase,role,site='tea',together=false){
 const t=Math.max(0,Math.min(1,phase));
 const turn=smooth(t/.20);
 const f=Math.max(0,Math.min(1,(t-.20)/.80));
 const slide=smooth(f/.82);
 const d=Math.atan2(Math.sin(to.yaw-from.yaw),Math.cos(to.yaw-from.yaw));
 // Brief extra room for the observed garment at the measured table edge.
 const back=site==='tea'&&role==='companion'?.12*smooth((f-.34)/.21)*(1-smooth((f-.62)/.20)):0;
 return {x:from.x+(to.x-from.x)*slide-Math.sin(to.yaw)*back,y:from.y+(to.y-from.y)*slide,
   z:from.z+(to.z-from.z)*(site==='river'&&together?smooth((f-.36)/.64):slide)-Math.cos(to.yaw)*back,yaw:from.yaw+d*turn,fold:f};
}
