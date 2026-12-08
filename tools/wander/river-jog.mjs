import {createWalkSurface} from './world-core.mjs';

const roles=['player','companion'];
const point=(role,side,x,z)=>Object.freeze({id:`river_jog_${role}_${side}`,x,y:.05,z});
export const RIVER_JOG=Object.freeze({tracks:Object.freeze({
 player:Object.freeze({start:point('you','start',-45.76,17.6),finish:point('you','finish',-45.76,29.2)}),
 companion:Object.freeze({start:point('mate','start',-44.14,17.6),finish:point('mate','finish',-44.14,29.2)}),
})});
export const RIVER_JOG_KEY='wander-river-jog-v1';
const blank=Object.freeze({version:1,rounds:0});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const gap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
const track=role=>RIVER_JOG.tracks[role];
const still=a=>!!a&&!a.moving&&a.target===null;
const expected=11.6/3.1;
export function atJogPad(actor,role,side){
 const pad=track(role)?.[side];
 return still(actor)&&!!pad&&actor.node===pad.id&&gap(actor,pad)<.032;
}
// An optional exercise on the existing measured riverside paving, not a
// new map or a substitute for free movement. No obstacle or old edge changes.
export function riverJogLayout(layout){
 if(!layout?.riverWalk||layout.riverJog||!layout.riverBenchSeats)return layout;
 const p=track('player'),q=track('companion'),old=new Map(layout.nodes.map(n=>[n.id,n]));
 const a=old.get('river_path_1'),b=old.get('river_path_2'),c=old.get('river_path_3');
 if(a?.x!==-46.7||a.z!==16||b?.x!==-46.7||b.z!==23||c?.x!==-46.7||c.z!==30)return layout;
 const added=[p.start,p.finish,q.start,q.finish],s=createWalkSurface(layout.terrain);
 if(added.some(n=>old.has(n.id)))return layout;
 const links=[[a,p.start],[b,q.start],[c,p.finish],[b,q.finish],[p.start,p.finish],[q.start,q.finish]];
 const safe=n=>s.allowed(n.x,n.z)&&s.heightAt(n.x,n.z)===.05;
 if(links.some(([u,v])=>!safe(u)||!safe(v)||!s.clearLine(u,v)||!s.clearLine(v,u)))return layout;
 for(const role of roles){const {start,finish}=track(role);
  for(let i=0;i<=116;i++)for(const dx of [-.34,0,.34]){
   const x=start.x+dx,z=start.z+(finish.z-start.z)*i/116;
   if(!safe({x,z}))return layout;
  }
 }
 return {...layout,riverJog:true,nodes:[...layout.nodes,...added],
  edges:[...layout.edges,...links.map(([u,v])=>[u.id,v.id])]};
}
export function readJog(raw){
 if(typeof raw!=='string'||raw.length>160)return blank;
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&Number.isInteger(v.rounds)&&v.rounds>0&&v.rounds<=9999)
   return {version:1,rounds:v.rounds};
 }catch{}
 return blank;
}
const onFinishPads=view=>roles.every(role=>atJogPad(view?.[role],role,'finish'));
const validFinish=receipt=>receipt?.drawn===true&&Number.isFinite(receipt.seconds)&&Math.abs(receipt.seconds-expected)<=1e-5;
export function saveJog(storage,receipt,view,enabled){
 if(!enabled||!validFinish(receipt)||!onFinishPads(view))return null;
 const before=readJog(storage.getItem(RIVER_JOG_KEY)),next={version:1,rounds:Math.min(9999,before.rounds+1)};
 storage.setItem(RIVER_JOG_KEY,JSON.stringify(next));return next;
}
export function buildJogMarks(T){
 const group=new T.Group();group.name='RiverJogPavementMarks';
 const stripe=new T.BoxGeometry(.53,.005,.070);
 const pales=[new T.MeshStandardMaterial({color:0xacc9b8,roughness:.86}),
  new T.MeshStandardMaterial({color:0xe4d5ac,roughness:.86})];
 for(const role of roles)for(const side of ['start','finish']){
  const p=track(role)[side];
  for(const dz of side==='finish'?[-.12,0,.12]:[0]){
   const o=new T.Mesh(stripe,pales[role==='player'?0:1]);
   o.position.set(p.x,.054,p.z+dz);o.receiveShadow=true;group.add(o);
  }
 }
 group.visible=false;
 return {group,dispose(){group.removeFromParent();stripe.dispose();pales.forEach(m=>m.dispose());}};
}

export function mountRiverJog(doc,{runtime,walk,notice,closeRoutes,beforeRun,storage=localStorage}){
 const make=(sel,id,text)=>{
  const b=doc.createElement('button');Object.assign(b,{type:'button',id,textContent:text,hidden:true});
  doc.querySelector(sel).append(b);return b;
 };
 const route=make('.routeButtons','riverJogRoute','河畔并肩跑');
 const activity=make('.chapterControls','riverJogAction','去起跑线');
 const log=doc.createElement('p');doc.querySelector('#bookStory').prepend(log);
 let frame=null,goal=null,marker=null,focus=false,wasRunning=false,pendingSave=null;
 let saved=blank;
 try{saved=readJog(storage.getItem(RIVER_JOG_KEY));}catch{}
 const paint=()=>{
  log.hidden=!saved.rounds;
  log.textContent=saved.rounds?'河畔并肩跑 · 两个人跑完 '+saved.rounds+' 次。':'';
 };
 paint();
 const ready=()=>frame?.chapter===4&&frame.status.jogRigReady&&!frame.status.recovering&&!doc.hidden;
 const allowed=()=>ready()&&!!frame.visible;
 const commitFinish=(receipt,view)=>{
  let next;
  try{next=saveJog(storage,receipt,view,true);}
  catch{
   pendingSave=receipt;
   notice('这次跑完了，但纪念册还没存下。在终点可以重试。');
   return;
  }
  if(!next)return;
  pendingSave=null;saved=next;paint();
  notice('两个人都跑到河畔终点了，已记进纪念册。');
 };
 const near=p=>!!p&&Math.abs(p.y-.05)<.25&&dist(p,track('player').start)<3.05;
 const go=(role)=>{
  if(!walk(role,track(role).start.id)){notice('起跑线旁现在过不去，挪一步再试。');return false;}
  closeRoutes();return true;
 };
 route.onclick=()=>{if(allowed()&&!route.hidden&&!route.disabled){focus=go('player');}};
 activity.onclick=()=>{
  if(!allowed()||activity.hidden||activity.disabled)return;
  if(runtime.riverJogState().active){runtime.stopRiverJog();focus=false;notice('停在步道上了，这次不计入纪念册。');return;}
  const current=runtime.snapshot();
  if(pendingSave){
   if(onFinishPads(current)){commitFinish(pendingSave,current);if(!pendingSave){activity.hidden=true;goal=null;}}
   else pendingSave=null;
   return;
  }
  const {player,companion}=current;
  if(!near(player)||!atJogPad(player,'player','start')){focus=go('player');return;}
  if(!atJogPad(companion,'companion','start')){focus=go('companion');return;}
  beforeRun();
  if(runtime.beginRiverJog()){focus=true;wasRunning=true;notice('从两条起跑线一起出发。');}
  else notice('还不能开跑。等两个人站稳，或者先结束正在进行的动作。');
 };
 return {refresh(f){
  frame=f;goal=marker=null;
  const s=runtime.riverJogState(),enabled=allowed();
  // The activity sheet is itself a dialog. Keep the outing listed while it
  // is open, but do not let the underlying scene button run behind it.
  route.hidden=!ready()||!(f.canPlan??f.visible);route.disabled=s.active||!still(f.view.player);
  activity.hidden=true;activity.disabled=false;
  if(pendingSave&&!onFinishPads(f.view))pendingSave=null;
  // A foreground panel can open after the finish frame and before the
  // HUD samples it. Keep that witnessed finish without permitting a new
  // run behind the panel or saving during background/context loss.
  if(s.receipt&&ready()){
   if(validFinish(s.receipt)&&onFinishPads(f.view))commitFinish(s.receipt,f.view);
   runtime.clearRiverJogReceipt();wasRunning=false;focus=false;
  }
  doc.body.dataset.riverJog=s.active?'running':pendingSave?'unsaved':saved.rounds?'recorded':'idle';
  if(!enabled){
   if(s.active||s.receipt&&!ready())runtime.stopRiverJog();
   wasRunning=false;focus=false;return;
  }
  if(pendingSave){
   activity.hidden=false;activity.textContent='重试保存跑步记录';
   goal='已经一起跑到了终点，纪念册还没存下。';
   return;
  }
  if(s.active){activity.hidden=false;activity.textContent='停下跑步';goal='两个人沿不同的线一起跑，想停随时停。';return;}
  if(wasRunning){wasRunning=false;focus=false;}
  if(!near(f.view.player)){if(focus&&still(f.view.player))focus=false;return;}
  const {player,companion}=f.view;
  if(!focus){
   // A player who found the start on foot can join in directly. Do not
   // replace their active task/waypoint until they take the invitation.
   if(still(player)){activity.hidden=false;activity.textContent='河畔并肩跑';}
   return;
  }
  const you=atJogPad(player,'player','start'),mate=atJogPad(companion,'companion','start');
  activity.hidden=false;activity.disabled=!still(player)||you&&!still(companion);
  activity.textContent=!you?'走到自己那条线':!mate?'手动让同伴去另一条线':'开始并肩跑';
  goal=!you?'先到河畔的浅绿起跑线。':!mate?'同伴要在另一条线站好，两个人才一起跑。':'两个人都在起跑线上了。';
  marker=!you?track('player').start:!mate?track('companion').start:null;
 },goal:()=>goal,marker:()=>marker,done:()=>saved.rounds>0};
}
