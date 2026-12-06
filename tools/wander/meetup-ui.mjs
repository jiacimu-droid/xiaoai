import {atMeetup,meetupComplete,meetupNames,meetupOptions,meetupTransit,meetupKey,readMeetups,sameMeetupOrigin,saveMeetup} from './meetup.mjs';

export function mountMeetup(doc,{sites,runtime,request,selection,canAsk,prepare,closeRoutes,notice,offerVoice,onArrive,
 storage=localStorage,now=()=>performance.now()}){
 const make=(where,id,label)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.hidden=true;b.textContent=label;doc.querySelector(where).append(b);return b;
 };
 const route=make('#routeAtlas .atlasActions','meetupRoute','问伙伴想去哪儿'),
  join=make('.chapterControls','meetupJoin','去和伙伴会合'),
  stop=make('.chapterControls','meetupStop','结束这段同游');
 const memoir=doc.createElement('p');doc.querySelector('#bookStory').prepend(memoir);
 let frame=null,run=null,owner=null,saved=[],goal=null,marker=null;
 function showBook(){
  memoir.hidden=!saved.length;
  memoir.textContent=saved.length?'伙伴先选了地方，我们后来在这里会合过：'+saved.map(k=>meetupNames[k]).join('、')+'。':'';
 }
 showBook();
 function cancel(message){
  const old=run;run=null;goal=marker=null;join.hidden=stop.hidden=true;
  if(!old)return;
  const v=runtime.snapshot();
  if(old.phase==='walking'&&v.companion.target===old.site.companion.id)runtime.command('companion',{type:'halt'});
  if(old.phase==='waiting'&&old.joined&&v.player.target===old.site.player.id)runtime.command('player',{type:'wait'});
  if(message)notice(message);
 }
 function eligible(){
  if(!frame?.visible||frame.chapter!==4||doc.hidden||!selection()?.id||!canAsk())return [];
  const v=runtime.snapshot();
  if(!sameMeetupOrigin(v,v))return [];
  return meetupOptions(sites,runtime.routeMeters);
 }
 const still=(r)=>run===r&&!doc.hidden&&frame?.visible&&frame.chapter===4&&selection()?.id===r.role;
 route.onclick=async()=>{
  if(route.hidden||route.disabled||run)return;
  const offered=eligible();if(offered.length<3)return;
  const {id:role,name}=selection();
  prepare();closeRoutes();
  const turn={phase:'asking',role,name,origin:runtime.snapshot()};
  run=turn;
  notice('先听听'+name+'今天想去哪儿。');
  try{
   const result=await request(role,turn.origin,offered.map(({id,label})=>({id,label})));
   if(!still(turn))return;
   if(!sameMeetupOrigin(turn.origin,runtime.snapshot())){cancel('你们的位置变了，这次先不出发。');return;}
   const choice=offered.find(o=>o.id===result?.actionId);
   if(!choice){cancel('这次没选出一个能走到的地方。');return;}
   const words=typeof result.speech==='string'?result.speech.trim().slice(0,130):'';
   if(!choice.site){
    if(!runtime.command('companion',{type:choice.id})){cancel('这次没能开始。');return;}
    cancel();
    if(words)offerVoice(role,result.voiceReceipt);
    notice(name+(words?'：'+words:choice.id==='wait'?'想先歇一会儿。':'想跟你一起走。'));
    return;
   }
   const site=choice.site,meters=runtime.routeMeters('companion',site.companion.id);
   const yours=runtime.routeMeters('player',site.player.id);
   if(!(meters>=1&&meters<=55&&Number.isFinite(meters)&&Number.isFinite(yours)&&yours<=55)||!runtime.command('companion',
       {type:'move',node:site.companion.id,requireClear:true})){cancel('去'+site.name+'的路暂时走不通。');return;}
   Object.assign(turn,{phase:'walking',site,words,receipt:result.voiceReceipt,position:turn.origin.companion,progress:now()});
   notice(name+'选了'+site.name+'，正在走过去。你可以自己慢慢来。');
  }catch(e){if(still(turn))cancel(e.message);}
 };
 join.onclick=()=>{
  const turn=run;
  if(join.hidden||join.disabled||turn?.phase!=='waiting'||!still(turn))return;
  const v=runtime.snapshot(),s=runtime.status();
  if(!atMeetup(v.companion,turn.site.companion)){cancel('同伴离开了会合点。');return;}
  if(meetupComplete(turn.site,v,s.loaded)){
   turn.failed=false;finish(turn,v,s.loaded);return;
  }
  if(v.player.moving||v.player.target!==null)return;
  if(atMeetup(v.player,turn.site.player))return;
  if(runtime.command('player',{type:'move',node:turn.site.player.id,requireClear:true}))turn.joined=true;
  else notice('有点挤，试着绕一步，再来会合。');
 };
 stop.onclick=()=>cancel('这段同游到这里啦。');
 function finish(turn,view,loaded){
  if(!still(turn))return;
  try{
   const result=saveMeetup(storage,turn.site,view,loaded,turn.role);
   if(!result)return;
   saved=result;showBook();cancel('你们在'+turn.site.name+'会合了。');
  }catch{
   if(!turn.failed)notice('你们已经碰面，但这次没存进纪念册。可以重试。');
   turn.failed=true;return;
  }
  // Clear the completed movement before opening the dialogue. A reload of
  // the memo is not a new arrival and never makes another model call.
  onArrive?.({site:turn.site,role:turn.role});
 }
 function refresh(f){
  frame=f; const r=run,v=f.view,key=meetupKey(selection()?.id);
  if(key!==owner){
   owner=key;saved=[];
   try{if(key)saved=readMeetups(storage.getItem(key));}catch{}
   showBook();
  }
  const choice=run||route.closest('[hidden]:not(#meetupRoute)')?[]:eligible();
  route.hidden=!f.visible||!selection()?.id||f.chapter!==4||!sites.length;
  route.disabled=!!run||choice.length<3;
  join.hidden=stop.hidden=true;goal=marker=null;
  doc.body.dataset.meetup=r?.phase??'idle';
  if(!r)return;
  if(!still(r)){cancel();return;}
  stop.hidden=false;
  if(r.phase==='asking'){
   if(!sameMeetupOrigin(r.origin,v)){cancel('你们的位置变了，这次先不出发。');return;}
   goal='在等'+r.name+'决定想去哪儿。';return;
  }
  if(r.phase==='walking'){
   if(atMeetup(v.companion,r.site.companion)){
    r.phase='waiting';r.waitStarted=now();
    if(r.words)offerVoice(r.role,r.receipt);
    notice(r.name+'到了'+r.site.name+'。'+(r.words?' '+r.name+'：'+r.words:' 可以过去找同伴。'));
   }else{
    if(!meetupTransit(v.companion,r.site.companion)){cancel('同伴没有走到，这段行程已结束。');return;}
    if(Math.hypot(v.companion.x-r.position.x,v.companion.z-r.position.z)>.07){
     r.position=v.companion;r.progress=now();
    }else if(!v.companion.moving&&now()-r.progress>12000){cancel('同伴在路上被挡住了，已经停下。');return;}
    goal=r.name+'正在走去'+r.site.name+'。';
    marker=r.site.player;
    return;
   }
  }
  if(!atMeetup(v.companion,r.site.companion)||now()-r.waitStarted>180000){cancel('这次没有会合，还可以再约。');return;}
  if(!r.failed&&meetupComplete(r.site,v,f.status.loaded)){finish(r,v,f.status.loaded);if(!run)return;}
  goal=r.failed?'人已到齐，纪念册没存住。':r.name+'在'+r.site.name+'等你。';
  marker=atMeetup(v.player,r.site.player)?null:r.site.player;
  join.hidden=false;
  join.disabled=!r.failed&&(!!v.player.target||v.player.moving||!marker);
  join.textContent=r.failed?'重试保存这次会合':'去和伙伴会合';
 }
 return {refresh,cancel,active:()=>!!run,goal:()=>goal,marker:()=>marker,done:()=>saved.length>0};
}
