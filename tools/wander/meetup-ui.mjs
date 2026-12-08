import {atMeetup,meetupComplete,meetupNames,meetupOptions,meetupRoute,meetupTransit,meetupKey,readMeetups,sameMeetupOrigin,saveMeetup} from './meetup.mjs';

const MAP_ROUTE_REFRESH_MS=250;

export function mountMeetup(doc,{sites,runtime,request,selection,canAsk,prepare,closeRoutes,notice,offerVoice,onArrive,canArrive=()=>true,chooseInvitedRole,
 storage=localStorage,now=()=>performance.now()}){
 const make=(where,id,label)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.hidden=true;b.textContent=label;doc.querySelector(where).append(b);return b;
 };
 const atlas=doc.querySelector('#routeAtlas');
 const route=make('#routeAtlas .atlasActions','meetupRoute','问伙伴想去哪儿'),
  join=make('.chapterControls','meetupJoin','去和伙伴会合'),
  stop=make('.chapterControls','meetupStop','结束这段同游'),
  fromInvite=make('.chapterControls','meetupFromChat','查看见面邀请');
 const invitePanel=doc.createElement('dialog');
 invitePanel.id='meetupChatCard';invitePanel.className='wander-sheet';invitePanel.setAttribute('aria-labelledby','meetupChatTitle');
 doc.body.append(invitePanel);
 const heading=doc.createElement('h2'),detail=doc.createElement('p'),invitationWords=doc.createElement('p'),note=doc.createElement('p');
 heading.id='meetupChatTitle';heading.textContent='聊天里的见面邀请';note.setAttribute('role','status');
 const actions=doc.createElement('div');actions.className='bookNav';
 const accept=doc.createElement('button'),later=doc.createElement('button');
 accept.type=later.type='button';accept.textContent='前往会合';later.textContent='稍后再去';
 actions.append(accept,later);invitePanel.append(heading,detail,invitationWords,note,actions);
 later.onclick=()=>invitePanel.close();
 const memoir=doc.createElement('p');doc.querySelector('#bookStory').prepend(memoir);
 let frame=null,run=null,owner=null,saved=[],goal=null,marker=null,chatInvite=null;
 let nextRouteRead=0,routeAvailable=false;
 function showInvitation(data){
  if(!data||typeof data.id!=='string'||!data.id||typeof data.role!=='string'||!data.role)return false;
  chatInvite={id:data.id,role:data.role,site:sites.find(p=>p.id===data.site)};
  detail.textContent='原邀约地点：'+String(data.location??'').slice(0,100);
  if(chatInvite.site&&chatInvite.site.name!==data.location)detail.textContent+='。3D 会合点：'+chatInvite.site.name;
  invitationWords.textContent=String(data.message??'').slice(0,500);
  accept.disabled=!chatInvite.site;
  note.textContent=chatInvite.site?'两人都到位才算赴约。':'这处旧地点还没有对应的 3D 会合点，邀请仍保留。';
  fromInvite.hidden=false;
  return true;
 }
 fromInvite.onclick=()=>{if(chatInvite&&!run&&!doc.hidden&&!doc.querySelector('dialog[open]'))invitePanel.showModal();};
 accept.onclick=()=>{
  const invite=chatInvite,site=invite?.site;
  if(!site||run||!frame?.visible||doc.hidden||!canAsk()){note.textContent='请先停下当前活动。';return;}
  const view=runtime.snapshot();
  if(!sameMeetupOrigin(view,view)){note.textContent='两人先停稳，再前往会合。';return;}
  const meters=runtime.routeMeters('companion',site.companion.id),yours=runtime.routeMeters('player',site.player.id);
  if(!Number.isFinite(meters)||meters<0||meters>55||!Number.isFinite(yours)||yours<0||yours>55){
   note.textContent='这里离会合点太远，往'+site.name+'附近走走再试。';return;
  }
  const role=chooseInvitedRole?.(invite.role);
  if(!role){note.textContent='原来邀请你的角色已经不可用。';return;}
  prepare();invitePanel.close();closeRoutes();
  if(!atMeetup(view.companion,site.companion)&&(!runtime.command('companion',{type:'move',node:site.companion.id,requireClear:true}))){
   notice('去'+site.name+'的路暂时走不通，邀请仍保留。');return;
  }
  run={phase:'walking',role:invite.role,name:role,site,invite,position:view.companion,progress:now()};
  notice(role+'会在'+site.name+'等你。');
 };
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
 function canCheckRoutes(){
  return !!atlas?.open&&!run&&!!frame?.visible&&frame.chapter===4&&!doc.hidden&&!!selection()?.id&&sites.length>0&&canAsk();
 }
 function eligible(v){
  return sameMeetupOrigin(v,v)?meetupOptions(sites,runtime.routeMeters,v):[];
 }
 const still=(r)=>run===r&&!doc.hidden&&frame?.visible&&(r.invite||frame.chapter===4)&&selection()?.id===r.role;
 route.onclick=async()=>{
  if(route.hidden||route.disabled||!canCheckRoutes())return;
  // The visible button can lag a route obstruction. Revalidate before asking
  // the role; the UI's bounded refresh is never permission to start a request.
  const offered=eligible(runtime.snapshot());
  if(offered.length<3){routeAvailable=false;route.disabled=true;return;}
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
   const site=choice.site;
   const route=meetupRoute(site,runtime.routeMeters,runtime.snapshot());
   if(!route||!route.waitingHere&&!runtime.command('companion',{type:'move',node:site.companion.id,requireClear:true})){
    cancel('去'+site.name+'的路暂时走不通。');return;
   }
   Object.assign(turn,{phase:'walking',site,words,receipt:result.voiceReceipt,position:turn.origin.companion,progress:now()});
   if(route.waitingHere)waitAtSite(turn,true);
   else notice(name+'选了'+site.name+'，正在走过去。你可以自己慢慢来。');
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
  if(!still(turn)||!canArrive(turn.role))return;
  if(turn.invite){
   if(!meetupComplete(turn.site,view,loaded))return;
   chatInvite=null;fromInvite.hidden=true;cancel('你们在'+turn.site.name+'会合了。');
   onArrive?.({site:turn.site,role:turn.role,meetingInvitationId:turn.invite.id});
   return;
  }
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
 function waitAtSite(turn,alreadyThere=false){
  turn.phase='waiting';turn.waitStarted=now();
  if(turn.words)offerVoice(turn.role,turn.receipt);
  const where=alreadyThere?'就在':'到了';
  notice(turn.name+where+turn.site.name+'。'+(turn.words?' '+turn.name+'：'+turn.words:' 可以过去找同伴。'));
 }
 function refresh(f){
  frame=f; const r=run,v=f.view,key=meetupKey(selection()?.id);
  if(key!==owner){
   owner=key;saved=[];
   try{if(key)saved=readMeetups(storage.getItem(key));}catch{}
   showBook();
  }
  route.hidden=!atlas?.open||!f.visible||!selection()?.id||f.chapter!==4||!sites.length;
  fromInvite.hidden=!chatInvite||!!run||!f.visible;
  // Closed dialogs aren't [hidden]. Never run path searches for an unseen map
  // from the per-frame refresh; while open only update button affordance.
  if(!canCheckRoutes()||!sameMeetupOrigin(v,v)){
   nextRouteRead=0;routeAvailable=false;
  }else{
   const ms=now();
   if(ms>=nextRouteRead){
    routeAvailable=eligible(v).length>=3;
    nextRouteRead=ms+MAP_ROUTE_REFRESH_MS;
   }
  }
  route.disabled=!routeAvailable;
  join.hidden=stop.hidden=true;goal=marker=null;
  doc.body.dataset.meetup=r?.phase??'idle';
  if(!r)return;
  if(!still(r)){cancel();return;}
  // Real movement can finish while the map or book is in front. Do not
  // consume the arrival or speak behind the menu; check both bodies again.
  if(f.menu&&r.phase!=='asking')return;
  stop.hidden=false;
  if(r.phase==='asking'){
   if(!sameMeetupOrigin(r.origin,v)){cancel('你们的位置变了，这次先不出发。');return;}
   goal='在等'+r.name+'决定想去哪儿。';return;
  }
  if(r.phase==='walking'){
   if(atMeetup(v.companion,r.site.companion)){
    waitAtSite(r);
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
 return {refresh,cancel,showInvitation,active:()=>!!run,goal:()=>goal,marker:()=>marker,done:()=>saved.length>0};
}
