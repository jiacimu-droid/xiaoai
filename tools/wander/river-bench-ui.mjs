import {RIVER_BENCH,atBenchReady,nearRiverBench} from './river-bench.mjs';

export function mountRiverBench(doc,{runtime,walk,closeRoutes,notice}){
 const make=(parent,id,label)=>{
  const button=doc.createElement('button');
  Object.assign(button,{type:'button',id,textContent:label,hidden:true});
  doc.querySelector(parent).append(button);return button;
 };
 const route=make('.routeButtons','riverBenchRoute','河畔长椅');
 const action=make('.chapterControls','riverBenchAction','走到长椅旁');
 let frame=null;
 const listed=()=>frame?.visible&&frame.chapter===4&&frame.status.riverBenchOK&&!doc.hidden;
 const send=(role)=>{
  if(!walk(role,RIVER_BENCH.ready[role].id)){notice('长椅边现在走不过去，先让一步。');return false;}
  closeRoutes();return true;
 };
 route.onclick=()=>{if(listed()&&!route.hidden)send('player');};
 action.onclick=()=>{
  if(!listed()||action.hidden||action.disabled)return;
  const {player,companion}=runtime.snapshot();
  if(!nearRiverBench(player))return;
  if(!atBenchReady(player,'player'))send('player');
  else if(!atBenchReady(companion,'companion')){
   if(companion.target!==null||companion.moving||!nearEnough(companion))return;
   send('companion');
  }else if(!runtime.beginRiverBench())notice('这次还不能坐下。先确认两个人都停稳。');
 };
 const nearEnough=p=>Math.abs(p.y-RIVER_BENCH.floor)<.32&&Math.hypot(p.x-RIVER_BENCH.x,p.z-RIVER_BENCH.z)<8;
 return {refresh(f){
  frame=f;
  const phase=f.status.teaSeat?.site==='river'?f.status.teaSeat.kind:'idle';
  doc.body.dataset.riverBench=phase;
  const {player,companion}=f.view,local=nearRiverBench(player);
  route.hidden=!listed()||phase!=='idle';
  action.hidden=route.hidden||!local;
  if(action.hidden)return;
  const you=atBenchReady(player,'player'),mate=atBenchReady(companion,'companion');
  action.disabled=player.moving||player.target!==null||you&&(!nearEnough(companion)||companion.moving||companion.target!==null);
  action.textContent=!you?'走到长椅旁':mate?'并排坐下':
   nearEnough(companion)?'手动让同伴到长椅另一侧':'同伴还没走到附近';
 }};
}
