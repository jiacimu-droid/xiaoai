import {matchesSouthSurvey} from './south-solid.mjs';
export const ORIENTEER_KEY='wander-south-orienteer-v1';
const names=['灯町西口','第一处转角','住宅门前','靠街转角','最后一盏路灯'];
const points=[
 ['orient_weststart',140.3,63,.17],
 ['orient_firstturn',135.1,64.2,.17],
 ['orient_frontturn',132.6,64.2,.17],
 ['orient_doorstep',132.6,68.1,.17],
 ['orient_friendstart',134.1,68.35,.17],
 ['orient_friendbend',135.1,66.65,.17],
 ['orient_friendlane',136.75,64.75,.17],
 ['orient_end',140.3,64.4,.17],
].map(([id,x,z,y])=>Object.freeze({id,x,y,z}));
export function orienteerPlan(config){
 const l=config?.layout,chunk='south_street';
 const entry=l?.nodes?.find(n=>n.id==='south_finishA_3');
 if(!matchesSouthSurvey(l?.terrain?.southStreetSurvey)||entry?.x!==145.78||entry.z!==62.55||
    !l.chunks?.some(c=>c.id===chunk&&c.url==='models/south-street.glb'))return null;
 const [start,a,b,door,friend,c,d,end]=points;
 return {chunk,entry:entry.id,starts:{player:start,companion:friend},
  stages:[[a,names[1]],[b,'沿原街向住宅转弯'],[door,names[2]],[c,names[3]],[d,'回到灯町那条街'],[end,names[4]]]};
}
export function orienteerLayout(layout,plan){
 if(!plan||points.some(p=>layout.nodes.some(n=>n.id===p.id)))return layout;
 const [start,a,b,door,friend,c,d,end]=points;
 const edges=[[plan.entry,start.id],[start.id,a.id],[a.id,b.id],[b.id,door.id],
   [door.id,friend.id],[friend.id,c.id],[c.id,d.id],[d.id,end.id],[end.id,start.id],[a.id,d.id]];
 return {...layout,nodes:[...layout.nodes,...points],edges:[...layout.edges,...edges]};
}
const metres=(p,n)=>Math.hypot(p?.x-n?.x,p?.z-n?.z);
export const orienteerAt=(p,n,r=.48)=>Math.abs(p?.y-n?.y)<.24&&metres(p,n)<=r;
const empty=()=>({version:1,rounds:0,best:0});
const validBest=n=>Number.isSafeInteger(n)&&n>=1000&&n<=3600000;
export function readOrienteer(raw){
 let v;try{v=typeof raw==='string'?JSON.parse(raw):raw;}catch{}
 return v?.version===1&&Number.isSafeInteger(v.rounds)&&v.rounds>0&&v.rounds<=999999&&validBest(v.best)?
 {version:1,rounds:v.rounds,best:v.best}:empty();
}
export function createOrienteer(plan,record){
 let state='setup',index=0,started=0,spent=0,pending=0;
 function begin(view,clock){
  if(state!=='setup'||!Number.isFinite(clock)||!['player','companion'].every(k=>orienteerAt(view[k],plan.starts[k])&&!view[k].moving&&!view[k].target))return false;
  state='leg';index=0;spent=0;started=clock;return true;
 }
 function handover(view,clock){
  if(state!=='handover'||!Number.isFinite(clock)||!orienteerAt(view.companion,plan.starts.companion,.64)||view.companion.moving||view.companion.target)return false;
  state='leg';started=clock;return true;
 }
 function observe(view,role,clock,loaded){
  if(state!=='leg'||!loaded||!Number.isFinite(clock)||clock<started||
      role!==(index<3?'player':'companion')||view[role]?.target||
      !orienteerAt(view[role],plan.stages[index][0],.58))return false;
  index++;
  if(index===3||index===6){
   spent+=clock-started;
   if(index===3)state='handover';
   else{state='receipt';pending=Math.round(spent);}
  }
  return true;
 }
 function save(storage){
  if(state!=='receipt'||!validBest(pending))return null;
  const next={version:1,rounds:Math.min(999999,record.rounds+1),best:record.best?Math.min(record.best,pending):pending};
  storage.setItem(ORIENTEER_KEY,JSON.stringify(next));record=next;state='done';return next;
 }
 function restart(){state='setup';index=0;started=spent=pending=0;}
 return {begin,handover,observe,save,restart,state:()=>({state,index,spent,pending,record})};
}
