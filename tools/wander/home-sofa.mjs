import {HOME_LOUNGE,inHomeLounge} from './home-bedroom.mjs';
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
export function mountHomeSofa(doc,{layout,runtime,walk,notice,remember}){
 const plan=readTeaSeats(layout,layout.homeSofaSeats);
 if(!plan)return null;
 const button=doc.createElement('button');Object.assign(button,{id:'homeSofaAction',type:'button',hidden:true});
 doc.querySelector('.chapterControls').append(button);
 let allowed=false;
 function current(){
  const {player,companion}=runtime.snapshot();
  return homeSofaOption(plan,player,companion);
 }
 button.onclick=()=>{
  if(doc.hidden||!allowed)return;
  const action=current();
  if(!action?.kind)return;
  if(action.kind==='sit')remember?.();
  const ok=action.kind==='sit'?runtime.beginHomeSofa():walk(action.kind,plan[action.kind].ready.id);
  if(!ok)notice('沙发前的过道暂时走不过去，先让一步。');
 };
 return {refresh(visible,status){
  allowed=!!visible&&status.homeSofaOK&&status.teaSeat.kind==='idle';
  const state=allowed?current():null;button.hidden=!state;
  if(!state)return;
  button.disabled=!state.kind;
  if(button.textContent!==state.label)button.textContent=state.label;
 }};
}
