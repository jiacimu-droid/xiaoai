// East Square: real separate signs and a cooperative, local-only notebook clue.
export const EAST_KEY='wander-east-square-v1';
const EMPTY=Object.freeze({version:1,clues:0,done:false});
const spec={player:'WanderEastMoon',companion:'WanderEastLeaf'};
const point=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const dist=(a,b)=>point(a)&&point(b)?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
const near=(actor,node,r)=>dist(actor,node)<=r&&Math.abs(actor.y-node.y)<.25;
export const eastParked=(a,b)=>near(a,b,.62)&&!a.moving&&a.target===null;
export function eastPlan(m){
 const cfg=m?.appearance?.eastSquare;
 if(!cfg||!m?.layout?.chunks?.some(c=>c.id===cfg.chunk)||!Array.isArray(m.layout.nodes))return null;
 const nodes=new Map(m.layout.nodes.map(n=>[n.id,n]));
 const stops=['entrance','player','companion'].map(k=>nodes.get(cfg[k]));
 if(!stops.every(point)||new Set(stops.map(s=>s.id)).size!==3||dist(stops[1],stops[2])<2.1||dist(stops[0],stops[1])<7)return null;
 const anchors={};
 for(const [i,role] of ['player','companion'].entries()){
  const a=cfg.boards?.[role];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))return null;
  const b={name:spec[role],x:a[0],y:a[1],z:a[2]},r=dist(b,stops[1+i]);
  if(r<.55||r>1.8||b.y<stops[1+i].y+.55||b.y>stops[1+i].y+2)return null;
  anchors[role]=b;
 }
 return {chunk:cfg.chunk,entrance:stops[0],player:stops[1],companion:stops[2],boards:anchors};
}
export function parseEast(raw){
 let v;try{v=typeof raw==='string'?JSON.parse(raw):raw;}catch{return EMPTY;}
 return v?.version===1&&Number.isInteger(v.clues)&&v.clues>=0&&v.clues<=3&&typeof v.done==='boolean'&&(!v.done||v.clues===3)?{version:1,clues:v.clues,done:v.done}:EMPTY;
}
export function eastState(plan,view,{chapter,boardNames=[],record,focused=null}={}){
 if(!plan||chapter!==4||!point(view?.player)||!point(view?.companion))return null;
 const saved=parseEast(record),ready=Object.values(plan.boards).every(b=>boardNames.includes(b.name));
 const nearSquare=dist(view.player,plan.entrance)<7.4||dist(view.player,plan.player)<8.2||dist(view.player,plan.companion)<9;
 const playerAt=ready&&eastParked(view.player,plan.player),partnerAt=ready&&eastParked(view.companion,plan.companion);
 return {...saved,nearSquare,ready,playerAt,partnerAt,
  playerRead:nearSquare&&playerAt&&!saved.done&&!(saved.clues&1)&&focused==='player',
  partnerRead:nearSquare&&partnerAt&&!saved.done&&!(saved.clues&2)&&focused==='companion',
  canAsk:nearSquare&&ready&&!saved.done&&!(saved.clues&2)&&!partnerAt&&!view.companion.moving&&!view.player.moving,
  canAnswer:nearSquare&&ready&&playerAt&&partnerAt&&saved.clues===3&&!saved.done&&dist(view.player,view.companion)>1.9};
}
export function saveEast(storage,action,plan,view,context){
 const s=eastState(plan,view,context);
 if(!s)return null;
 const bit=action==='player'&&s.playerRead?1:action==='companion'&&s.partnerRead?2:0;
 if(!bit&&!(action==='moon-ginkgo'&&s.canAnswer))return null;
 const v={version:1,clues:s.clues|bit,done:action==='moon-ginkgo'};
 storage.setItem(EAST_KEY,JSON.stringify(v));return v;
}
export function eastInvite(plan,view,c){
 const s=eastState(plan,view,c);
 if(!s?.canAsk||view.player.target!==null||view.companion.target!==null||view.companion.x<117||view.companion.x>187)return null;
 return {node:plan.companion.id,from:{player:{...view.player},companion:{...view.companion}}};
}
export function eastReplyMatches(req,plan,view,c){
 const here=eastInvite(plan,view,c);
 return !!here&&req?.node===here.node&&['player','companion'].every(role=>dist(req.from?.[role],view[role])<.42);
}

// Arrival is emitted on the last interpolated frame, before animation idles.
export function eastPartnerArrived(plan,view,context,event){
 const s=eastState(plan,view,context),a=view?.companion,p=plan?.companion;
 return !!(s?.ready&&s.nearSquare&&event?.type==='arrived'&&event.role==='companion'&&event.node===p.id&&
  a?.node===p.id&&a.target===null&&near(a,p,.035));
}

export function eastPairLens(a,b){
 const gap=dist(a,b);if(!Number.isFinite(gap)||gap<1.8||gap>5.6)return null;
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2,z=(a.z+b.z)/2;
 // A true side angle keeps separate world positions separate in projection.
 return {eye:[x-(b.z-a.z)/gap*4.55,y+2.24,z+(b.x-a.x)/gap*4.55],aim:[x,y+.96,z]};
}
