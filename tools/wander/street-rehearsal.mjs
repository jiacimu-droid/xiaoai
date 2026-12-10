import {NEIGHBOR_KEY,readNeighbors} from './resident-stories.mjs';
import {createWalkSurface} from './world-core.mjs';

const meter=.1396, point=(suffix,x,z)=>Object.freeze({id:'street_rehearsal_'+suffix,x,y:meter,z});
export const REHEARSAL=Object.freeze({
 left:point('left',2.68,1.04),right:point('right',6.24,1.04),partner:point('partner',4.69,-.12),
 slate:Object.freeze({x:4.66,y:meter,z:-1.63}),
 // The tripod and its attached light share one checked ground footprint.
 equipment:Object.freeze([4.32,5.00,-1.95,-1.30]),
 camera:Object.freeze({
  left:Object.freeze({eye:[.70,2.61,3.84],aim:[4.01,.79,-.237]}),
  right:Object.freeze({eye:[7.48,3.30,3.60],aim:[5.197,.84,-.237]}),
 }),
});
export const REHEARSAL_KEY='wander-street-rehearsal-v1';
const titles=Object.freeze({lit:'街景和服装细节',wait:'仅供筹备会看的试片'});
export const rehearsalTitle=mode=>typeof mode==='string'&&Object.hasOwn(titles,mode)?titles[mode]:null;
const bit=m=>m==='lit'?1:m==='wait'?2:0;
export function readRehearsal(raw){
 if(raw===null)return {version:1,mask:0,last:null};
 if(typeof raw!=='string'||raw.length>95)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version!==1||!Number.isInteger(r.mask)||r.mask<0||r.mask>3||
   (r.mask===0?r.last!==null:!bit(r.last)||!(r.mask&bit(r.last))))return null;
  return {version:1,mask:r.mask,last:r.last};
 }catch{return null;}
}
export function rehearsalMode(storage){
 try{const v=readNeighbors(storage.getItem(NEIGHBOR_KEY)).ending;return bit(v)?v:null;}catch{return null;}
}
export const DEBRIEF_KEY='wander-street-rehearsal-debrief-v1';
const debriefLines=Object.freeze({
 lit:'那就按你们试过的：A 留街景，B 看袖口和鞋。我的名字写在「服装调整」下面，不用加到出镜名单。今天先记到这里。',
 wait:'A、B 都走过了，那我把试排意见夹进筹备本。只供筹备会看，叶言没同意公开。剪成片那天，再把那一段拿给他本人看。',
});
export function rehearsalDebrief(storage){
 try{
  const mode=rehearsalMode(storage);
  const saved=readRehearsal(storage.getItem(REHEARSAL_KEY));
  if(!mode||!saved||!(saved.mask&bit(mode)))return null;
  return {mode,line:debriefLines[mode],reported:storage.getItem(DEBRIEF_KEY)===mode};
 }catch{return null;}
}
export function receiveRehearsalDebrief(storage){
 const result=rehearsalDebrief(storage);
 if(!result||result.reported)return null;
 storage.setItem(DEBRIEF_KEY,result.mode);
 return {...result,reported:true};
}

const at=(a,p)=>!!a&&a.target===null&&!a.moving&&Math.hypot(a.x-p.x,a.z-p.z)<.47&&Math.abs(a.y-p.y)<.20;
export const atRehearsal=(v,side)=>at(v?.player,side==='right'?REHEARSAL.right:REHEARSAL.left);
export const atRehearsalPartner=v=>at(v?.companion,REHEARSAL.partner);
export const rehearsalReady=(v,side)=>atRehearsal(v,side)&&atRehearsalPartner(v);
export function rehearsalPreviewSide(state,view){
 const side=state?.side;
 return !state?.run&&(side==='left'||side==='right')&&rehearsalReady(view,side)?side:null;
}

export const inRehearsal=p=>!!p&&p.x>.42&&p.x<8.12&&p.z>-2.52&&p.z<2.71&&Math.abs(p.y-meter)<.23;

export function rehearsalLayout(manifest){
 if(manifest?.residentPlan?.length!==4||!manifest.streetErrand||manifest.layout?.streetRehearsal)return manifest;
 const l=manifest.layout,q=REHEARSAL,by=new Map(l.nodes.map(n=>[n.id,n])),a=by.get('n8'),b=by.get('n9');
 if(!l.chunks.some(c=>c.id==='center'&&c.url==='models/district_center.glb')||!a||!b||
    Math.hypot(a.x-3,a.y-.055,a.z)>.011||Math.hypot(b.x-7,b.y-.055,b.z)>.011||
    [q.left,q.right,q.partner].some(p=>by.has(p.id)))return manifest;
 const terrain={...l.terrain,obstacles:[...(l.terrain.obstacles??[]),q.equipment]};
 const before=createWalkSurface(l.terrain),after=createWalkSurface(terrain),baseEdges=l.edges;
 for(const [i,j] of baseEdges){
  const u=by.get(i),v=by.get(j),[x0,x1,z0,z1]=q.equipment;
  if(Math.max(u.x,v.x)<x0-.26||Math.min(u.x,v.x)>x1+.26||Math.max(u.z,v.z)<z0-.26||Math.min(u.z,v.z)>z1+.26)continue;
  if(before.clearLine(u,v)&&!after.clearLine(u,v)||before.clearLine(v,u)&&!after.clearLine(v,u))return manifest;
 }
 for(const n of [q.left,q.right,q.partner])by.set(n.id,n);
 const links=[[a.id,q.left.id],[a.id,q.partner.id],[b.id,q.right.id],[q.left.id,q.right.id]];
 if([q.left,q.right,q.partner].some(p=>!after.allowed(p.x,p.z))||
    links.some(([u,v])=>!after.clearLine(by.get(u),by.get(v))||!after.clearLine(by.get(v),by.get(u))))return manifest;
 return {...manifest,layout:{...l,streetRehearsal:true,terrain,nodes:[...l.nodes,q.left,q.right,q.partner],edges:[...baseEdges,...links]}};
}

// Two actual blocking marks, no recording and no autonomous or spoken claim
// by either actor. A hardware frame must witness the slate before a receipt.
export function createRehearsal(){
 let side='left',run=null,nonce=0,mode=null;
 const cancel=(reset=false)=>{run=null;if(reset){side='left';mode=null;}};
 function begin(theme,view,live){
  if(!live||run||!bit(theme)||side==='right'&&mode!==theme||!rehearsalReady(view,side))return false;
  mode=theme;run={id:++nonce,side,mode,elapsed:0,receipt:null};return true;
 }
 function tick(view,live,dt){
  if(!live||!inRehearsal(view?.player)){cancel(true);return;}
  if(!run)return;
  if(!rehearsalReady(view,run.side)){cancel();return;}
  run.elapsed=Math.min(1.76,run.elapsed+(Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0));
 }
 function draw(id){
  if(run?.id!==id||run.elapsed<1.76||run.receipt)return false;
  run.receipt=Object.freeze({id,mode:run.mode,side:run.side});return true;
 }
 function ack(receipt,view,live){
  if(!live||!run||run.receipt!==receipt||!rehearsalReady(view,run.side))return false;
  side=run.side==='left'?'right':'left';if(side==='left')mode=null;
  run=null;return true;
 }
 const status=()=>({side,mode,run:run?{...run}:null});
 return {begin,tick,draw,ack,cancel,status};
}
export function saveRehearsal(storage,receipt,view,active){
 if(!active||receipt?.side!=='right'||!bit(receipt.mode)||rehearsalMode(storage)!==receipt.mode||!rehearsalReady(view,'right'))return null;
 const old=readRehearsal(storage.getItem(REHEARSAL_KEY));if(!old)return null;
 const r={version:1,mask:old.mask|bit(receipt.mode),last:receipt.mode};
 storage.setItem(REHEARSAL_KEY,JSON.stringify(r));return r;
}
