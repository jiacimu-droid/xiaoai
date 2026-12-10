import {hudValue} from './hud-value.mjs';
import {HOME_LOUNGE,inBedroom,inHomeLounge} from './home-bedroom.mjs';
import {inHome} from './home-room.mjs';
import {createWalkSurface} from './world-core.mjs';
import {readTeaSeats,atSeatReady} from './tea-seat-motion.mjs';

const room=HOME_LOUNGE,[west,east,south,north]=room.sofa;
const nearX=east+.38,seatedX=west+.61;
const northPass={id:'river_home_sofa_north_pass',x:nearX,y:room.floor,z:16.59};
const spots=['player','companion'].map((role,i)=>{
 const z=i?north-.41:south+.41;
 return {role,ready:{x:nearX,y:room.floor,z,id:'river_home_sofa_'+role},
  spot:{x:seatedX,y:room.floor,z,yaw:Math.PI/2}};
});
export function homeSofaLayout(layout){
 if(!layout?.riverHomeLounge||!layout.bedroom||layout.homeSofaSeats)return layout;
 const nodes=new Map(layout.nodes.map(n=>[n.id,n])),surface=createWalkSurface(layout.terrain);
 const approach=nodes.get(room.points.player.id),northern=nodes.get(room.points.companion.id);
 if(!approach||!northern||nodes.has(northPass.id)||!surface.allowed(northPass.x,northPass.z)||spots.some(v=>nodes.has(v.ready.id)||!surface.allowed(v.ready.x,v.ready.z)||
     Math.abs(surface.heightAt(v.ready.x,v.ready.z)-room.floor)>.01||surface.allowed(v.spot.x,v.spot.z)))return layout;
 const links=[[approach,spots[0].ready],[spots[0].ready,spots[1].ready],[northern,northPass],[northPass,spots[1].ready]];
 if(links.some(([a,b])=>!surface.clearLine(a,b)||!surface.clearLine(b,a)))return layout;
 const next={...layout,nodes:[...layout.nodes,northPass,...spots.map(s=>s.ready)],edges:[...layout.edges,...links.map(([a,b])=>[a.id,b.id])],
  homeSofaSeats:Object.fromEntries([['version',1],...spots.map(s=>[s.role,{ready:s.ready.id,spot:s.spot}])])};
 return readTeaSeats(next,next.homeSofaSeats)?next:layout;
}
export function homeSofaOption(plan,player,companion){
 if(!inHomeLounge(player)||Math.hypot(player.x-nearX,player.z-(south+north)/2)>=2.45)return null;
 const still=p=>p?.target===null&&!p.moving;
 if(!still(player))return {label:player.target===plan.player.ready.id?'正在走到沙发旁':'停下后可以坐沙发',kind:null};
 if(!atSeatReady(player,plan.player))return {label:'走到沙发旁',kind:'player'};
 if(!still(companion))return {label:companion?.target===plan.companion.ready.id?'同伴正在走来':'等同伴走完这段路',kind:null};
 if(!atSeatReady(companion,plan.companion))return {
  label:inHomeLounge(companion)?'手动请同伴到另一侧':'手动请同伴来客厅',
  kind:'companion',
 };
 return {label:'一起坐沙发',kind:'sit'};
}
export const HOME_SOFA_INVITATION=Object.freeze([
 Object.freeze({id:'wait',label:'这次不坐沙发，留在原地'}),
 Object.freeze({id:'roam0',label:'愿意和玩家在河畔小屋客厅沙发一起坐；走到我的沙发一侧再坐下'}),
]);
const still=p=>!!p&&p.target===null&&!p.moving&&[p.x,p.y,p.z].every(Number.isFinite);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const atHome=p=>inHome(p)||inBedroom(p)||inHomeLounge(p);
export function homeSofaInviteReady(plan,view,meters){
 const {player,companion}=view??{};
 return atSeatReady(player,plan.player)&&still(companion)&&atHome(companion)&&
  Number.isFinite(meters)&&meters>=0;
}
export function homeSofaInviteDecision(plan,before,view,reply,meters){
 if(!homeSofaInviteReady(plan,view,meters)||!still(before?.player)||!still(before?.companion)||
    before.companion.node!==view.companion.node||gap(before.companion,view.companion)>.08||
    gap(before.player,view.player)>.08)return 'stale';
 return reply?.actionId==='roam0'?'accept':reply?.actionId==='wait'?'decline':'unknown';
}
export function homeSofaInviteTravel(plan,view){
 if(!atSeatReady(view?.player,plan.player)||!view?.companion)return 'left';
 const p=view.companion,target=plan.companion.ready.id;
 if(atSeatReady(p,plan.companion))return 'arrived';
 if(p.target===target)return 'walking';
 return p.target===null&&p.node===target&&p.moving&&gap(p,plan.companion.ready)<.40?'settling':'left';
}

export function mountHomeSofa(doc,{layout,runtime,walk,notice,remember,rolePort,canStage}){
 const plan=readTeaSeats(layout,layout.homeSofaSeats);
 if(!plan)return null;
 const button=doc.createElement('button');Object.assign(button,{id:'homeSofaAction',type:'button',hidden:true});
 doc.querySelector('.chapterControls').append(button);
 let allowed=false,chapter=null,offer=null;
 const target=plan.companion.ready.id;
 function cancel(message){
  const prev=offer;offer=null;
  if(prev?.walking&&runtime.snapshot().companion.target===target)
   runtime.command('companion',{type:'halt'});
  if(prev&&message)notice(message);
 }
 function recordSit(){
  remember?.();
  if(!runtime.beginHomeSofa()){notice('这次没能坐下，请先站稳在沙发两侧。');return false;}
  return true;
 }
 function permitted(status=runtime.status()){
  return !doc.hidden&&allowed&&chapter===4&&status.ready&&!status.recovering&&status.homeSofaOK&&
   status.teaSeat.kind==='idle'&&!status.restBusy?.companion&&!doc.querySelector('dialog[open]')&&canStage?.()===true;
 }
 const validOffer=t=>offer===t&&rolePort.role()===t.role&&permitted()&&atSeatReady(runtime.snapshot().player,plan.player);
 const meters=mate=>atSeatReady(mate,plan.companion)?0:runtime.routeMeters('companion',target);
 function arrive(){
  offer=null;
  if(recordSit())notice('同伴已经走到沙发另一侧。');
 }
 async function invite(role,view){
  if(offer||!rolePort.available()||!permitted())return;
  if(!homeSofaInviteReady(plan,view,meters(view.companion))){notice('同伴还没站到能走来客厅的位置。');return;}
  const own={role,walking:false};offer=own;button.textContent='取消邀请';
  notice('问同伴要不要在客厅坐一会儿…');
  try{
   const reply=await rolePort.ask(role,view,HOME_SOFA_INVITATION);
   if(!validOffer(own))return;
   const now=runtime.snapshot();
   const answer=homeSofaInviteDecision(plan,view,now,reply,meters(now.companion));
   if(answer==='decline'){cancel('同伴这次没有选择坐沙发。');return;}
   if(answer!=='accept'){cancel('这次没有收到可执行的入座选择。');return;}
   if(atSeatReady(now.companion,plan.companion)){arrive();return;}
   if(!runtime.command('companion',{type:'move',node:target,requireClear:true})){
    cancel('同伴答应了，但目前走不到沙发另一侧。');return;
   }
   own.walking=true;button.textContent='取消等候';
   notice('同伴答应了，正在走到沙发另一侧。');
  }catch{
   if(validOffer(own))cancel('这次没问到答复，两个人都没有坐下。');
  }finally{
   if(offer===own&&!own.walking)offer=null;
  }
 }
 button.onclick=()=>{
  if(doc.hidden||!allowed)return;
  if(offer){cancel('已取消这次沙发邀请。');return;}
  const view=runtime.snapshot(),action=homeSofaOption(plan,view.player,view.companion);
  if(!action?.kind)return;
  const role=rolePort?.role();
  if(action.kind!=='player'&&role){void invite(role,view);return;}
  if(action.kind==='sit'){recordSit();return;}
  if(!walk(action.kind,plan[action.kind].ready.id))notice('沙发前的过道暂时走不过去，先让一步。');
 };
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancel();});
 doc.defaultView.addEventListener('pagehide',()=>cancel());
 return {cancel,refresh(visible,status,part){
  allowed=!!visible&&status.homeSofaOK&&status.teaSeat.kind==='idle';chapter=part;
  if(!allowed){cancel();hudValue(button,'hidden',true);return;}
  const {player,companion}=runtime.snapshot(),view={player,companion};
  if(offer){
   if(!validOffer(offer))cancel();
   else if(offer.walking){
    const phase=homeSofaInviteTravel(plan,view);
    if(phase==='arrived'){arrive();hudValue(button,'hidden',true);return;}
    if(phase==='left'||(runtime.routeBlockedSeconds?.('companion')??0)>2.5)
     cancel('同伴没到沙发旁，这次没有坐下。');
   }else if(!homeSofaInviteReady(plan,view,0))cancel();
  }
  const state=homeSofaOption(plan,player,companion);
  hudValue(button,'hidden',!state&&!offer);
  if(button.hidden)return;
  const ask=rolePort?.role()&&state?.kind&&state.kind!=='player';
  let label=state?.label??'停下后可以坐沙发',enabled=!!state?.kind;
  if(offer){label=offer.walking?'取消等候':'取消邀请';enabled=true;}
  else if(ask){
   enabled=permitted(status)&&rolePort.available()&&homeSofaInviteReady(plan,view,0);
   label=!still(companion)||!atHome(companion)?'同伴还没回到小屋':'问同伴要不要一起坐沙发';
  }
  hudValue(button,'disabled',!enabled);
  if(button.textContent!==label)hudValue(button,'textContent',label);
 }};
}
