// Quiet indoor side quest; app dialogue and game ownership stay separate.
export const STATION_KEY='wander-station-west-v1';
export const emptyStation=Object.freeze({version:1,clues:0,done:false});
const validPoint=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const slot=(p)=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)?{x:p[0],y:p[1],z:p[2]}:null;
const planar=(a,b)=>validPoint(a)&&validPoint(b)?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
export function stationPlan(m){
 const def=m?.appearance?.metro,nodes=new Map((m?.layout?.nodes??[]).map(n=>[n?.id,n]));
 if(!def||!(m?.layout?.chunks??[]).some(c=>c?.id===def.chunk))return null;
 const named=['entrance','player','partner','exitPlayer','exitPartner'];
 const points=Object.fromEntries(named.map(k=>[k,nodes.get(def[k])]));
 const playerSign=slot(def.playerSign),partnerSign=slot(def.partnerSign);
 if(!Object.values(points).every(validPoint)||new Set(Object.values(points).map(p=>p.id)).size!==named.length||
    planar(points.exitPlayer,points.exitPartner)<.85||planar(points.player,points.partner)<2.5||
    planar(points.player,playerSign)>4||planar(points.partner,partnerSign)>4)return null;
 return {...points,chunk:def.chunk,playerSign,partnerSign};
}
export function parseStation(raw){
 let s;try{s=typeof raw==='string'?JSON.parse(raw):raw;}catch{return emptyStation;}
 if(s?.version!==1||!Number.isInteger(s.clues)||s.clues<0||s.clues>3||
  typeof s.done!=='boolean'||(s.done&&s.clues!==3))return emptyStation;
 return {version:1,clues:s.clues,done:s.done};
}
const parked=(a,b,r=.75)=>planar(a,b)<=r&&Math.abs(a.y-b.y)<.34&&!a.moving&&a.target===null;
export function stationState(plan,view,{chapter,loaded,record}={}){
 if(!plan||chapter!==4||!validPoint(view?.player)||!validPoint(view?.companion))return null;
 const saved=parseStation(record),ready=Array.isArray(loaded)&&loaded.includes(plan.chunk);
 const playerAt=ready&&parked(view.player,plan.player),partnerAt=ready&&parked(view.companion,plan.partner);
 const exitPlayer=ready&&parked(view.player,plan.exitPlayer),exitPartner=ready&&parked(view.companion,plan.exitPartner);
 return {...saved,ready,playerAt,partnerAt,exitPlayer,exitPartner,near:planar(view.player,plan.entrance)<8.3||planar(view.player,plan.player)<11||planar(view.player,plan.partner)<10,
   canPlayer:!saved.done&&!(saved.clues&1)&&playerAt,canPartner:!saved.done&&!(saved.clues&2)&&partnerAt,
   canFinish:!saved.done&&saved.clues===3&&exitPlayer&&exitPartner&&planar(view.player,view.companion)>.82};
}
export function saveStation(storage,action,plan,view,context){
 const s=stationState(plan,view,context);
 if(!s)return null;
 const bits=action==='player'&&s.canPlayer?1:action==='partner'&&s.canPartner?2:0;
 if(!bits&&!(action==='finish'&&s.canFinish))return null;
 const next={version:1,clues:s.clues|bits,done:action==='finish'};
 storage.setItem(STATION_KEY,JSON.stringify(next));
 return next;
}
