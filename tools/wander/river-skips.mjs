import {createWalkSurface} from './world-core.mjs';

const point=(role,z)=>Object.freeze({id:'river_skips_'+role,x:-43.25,y:.05,z});
export const SKIP_PADS=Object.freeze({player:point('player',22.86),companion:point('companion',25.01)});
export const SKIP_KEY='wander-river-skips-v1';
export const SKIP_WATER=-.88;
const target=(x,z,power)=>Object.freeze({x,z,power});
export const SKIP_TARGETS=Object.freeze({player:target(-33.2,22.86,.50),companion:target(-29.60,25.01,.82)});
export function skipLayout(layout){
 if(!layout?.riverWalk||layout.riverSkips)return layout;
 const by=new Map(layout.nodes.map(n=>[n.id,n]));
 const a=by.get('river_path_2'),b=by.get('river_path_3');
 if(a?.x!==-46.7||a.z!==23||b?.x!==-46.7||b.z!==30)return layout;
 const {player,companion}=SKIP_PADS,ground=createWalkSurface(layout.terrain);
 const survey=[[a,player],[a,companion],[b,companion],[player,companion]];
 if([player,companion].some(p=>by.has(p.id)||!ground.allowed(p.x,p.z)||Math.abs(ground.heightAt(p.x,p.z)-p.y)>.015)||
    survey.some(([from,to])=>!ground.clearLine(from,to)||!ground.clearLine(to,from)))return layout;
 return {...layout,riverSkips:true,nodes:[...layout.nodes,player,companion],
  edges:[...layout.edges,...survey.map(([from,to])=>[from.id,to.id])]};
}
export function nearSkipBank(p,range=5.8){
 return !!p&&Math.abs(p.y-.05)<.22&&Math.hypot(p.x+44.1,p.z-23.8)<range;
}
export function atSkipPad(p,role){
 const pad=Object.hasOwn(SKIP_PADS,role)?SKIP_PADS[role]:null;
 return !!p&&!!pad&&!p.moving&&p.target===null&&Math.hypot(p.x-pad.x,p.y-pad.y,p.z-pad.z)<.089;
}
export const skipPair=view=>atSkipPad(view?.player,'player')&&atSkipPad(view?.companion,'companion');
export function skipCharge(ms){
 const phase=Math.max(0,Number.isFinite(ms)?ms:0)%2200/1100;
 return phase<=1?phase:2-phase;
}
// Three progressively smaller pairs of targets. The two lanes stay clear
// and the original untimed two-shot practice and record remain independent.
const stages=[[.40,.74,1.0],[.72,.45,.86],[.54,.88,.74]];
export const SKIP_CHALLENGE_KEY='wander-river-six-skips-v1';
export const SKIP_CHALLENGE_ROUNDS=stages.length;
export function skipTarget(role,round=null){
 if(!Object.hasOwn(SKIP_TARGETS,role))return null;
 if(round===null)return {...SKIP_TARGETS[role],radius:1.12};
 if(!Number.isInteger(round)||!stages[round])return null;
 const p=stages[round][role==='player'?0:1];
 return {power:p,x:-38.84+p*11.28,z:SKIP_TARGETS[role].z,radius:stages[round][2]};
}
export function skipShot(role,power,round=null){
 if(!Object.hasOwn(SKIP_TARGETS,role)||!Number.isFinite(power)||power<0||power>1)return null;
 const q=skipTarget(role,round);if(!q)return null;
 const first=-38.84,last=first+Math.max(.12,power*11.28);
 return {role,round,hit:Math.abs(last-q.x)<=q.radius,z:q.z,
  points:[[-41.96,1.24],[first,SKIP_WATER],
   [first+(last-first)*.62,SKIP_WATER],[last,SKIP_WATER]]};
}
const empty=Object.freeze({version:1,plays:0,best:0,last:0});
export function readSkips(raw){
 if(raw===null||raw===undefined)return empty;
 if(typeof raw!=='string'||raw.length>100)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version===1&&Number.isInteger(r.plays)&&r.plays>=1&&r.plays<=1000000&&
     [r.best,r.last].every(n=>Number.isInteger(n)&&n>=0&&n<=2)&&r.best>=r.last)
   return {version:1,plays:r.plays,best:r.best,last:r.last};
 }catch{}
 return null;
}
export function saveSkips(storage,proof){
 if(!Array.isArray(proof)||proof.length!==2||
    proof.some((e,i)=>e?.role!==(i===0?'player':'companion')||e.drawn!==true||e.round!==undefined||typeof e.hit!=='boolean'))
  return null;
 const prior=readSkips(storage.getItem(SKIP_KEY));
 if(!prior||prior.plays>=1000000)return null;
 const last=proof.filter(e=>e.hit).length;
 const next={version:1,plays:prior.plays+1,best:Math.max(prior.best,last),last};
 storage.setItem(SKIP_KEY,JSON.stringify(next));return next;
}

export function readSkipChallenge(raw){
 if(raw===null||raw===undefined)return {version:1,plays:0,best:0,last:0};
 if(typeof raw!=='string'||raw.length>100)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&Number.isInteger(v.plays)&&v.plays>=1&&v.plays<=1000000&&
     [v.best,v.last].every(n=>Number.isInteger(n)&&n>=0&&n<=SKIP_CHALLENGE_ROUNDS*2)&&v.best>=v.last)
   return {version:1,plays:v.plays,best:v.best,last:v.last};
 }catch{}
 return null;
}
export function saveSkipChallenge(storage,proof){
 if(!Array.isArray(proof)||proof.length!==SKIP_CHALLENGE_ROUNDS*2||proof.some((r,i)=>
    r?.role!==(i%2?'companion':'player')||r.round!==Math.floor(i/2)||r.drawn!==true||typeof r.hit!=='boolean'))return null;
 const prior=readSkipChallenge(storage.getItem(SKIP_CHALLENGE_KEY));
 if(!prior||prior.plays>=1000000)return null;
 const last=proof.filter(r=>r.hit).length,next={version:1,plays:prior.plays+1,best:Math.max(prior.best,last),last};
 storage.setItem(SKIP_CHALLENGE_KEY,JSON.stringify(next));return next;
}
