import {hudValue} from './hud-value.mjs';
import {ORIENTEER_KEY,readOrienteer,createOrienteer,orienteerAt} from './south-orienteer.mjs';
export function mountOrienteer({doc,plan,runtime,read,walk,hold,lead,hideRoutes,notice,unlocked}){
 if(!plan)return null;
 const el=(tag,text,parent,id)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;parent.append(e);return e;};
 const button=(text,p,id)=>{const b=el('button',text,p,id);b.type='button';return b;};
 const route=button('南街双人定向',doc.querySelector('#routes .routeButtons'),'orientRoute');
 route.hidden=true;
 const panel=el('section',null,doc.querySelector('.primary'),'orientPanel');panel.hidden=true;panel.setAttribute('aria-label','南街双人定向');
 doc.querySelector('.primary').prepend(panel);
 const tip=el('p',null,panel,'orientHint'),actions=el('div',null,panel);
 const next=button('准备出发',actions,'orientNext'),exit=button('退出本轮',actions,'orientExit');
 el('style',`
 #orientPanel{background:#203238ef;color:#ffe7b9;border:1px solid #b69a68;border-radius:9px;padding:5px 7px;max-width:min(219px,42vw);text-align:right}
 #orientPanel p{margin:0 0 5px;font-size:12px}
 #orientPanel div{display:flex;justify-content:flex-end;gap:5px;flex-wrap:wrap}#orientPanel button{min-height:28px;padding:4px 7px}#orientNext{background:#e9c888;color:#30271c;font-weight:700}
 `,doc.head);
 let active=false,mark=null,dynamicGoal=null,currentButton=null,checked=false;
 let storage;try{storage=localStorage;}catch{}
 let rec;try{rec=storage?.getItem(ORIENTEER_KEY);}catch{}
 const game=createOrienteer(plan,readOrienteer(rec));
 const secs=n=>(n/1000).toFixed(1)+' 秒';
 function need(v){
  if(!orienteerAt(v.companion,plan.starts.companion)||v.companion.moving||v.companion.target)return 'companion';
  if(!orienteerAt(v.player,plan.starts.player)||v.player.moving||v.player.target)return 'player';
  return null;
 }
 function go(role){
  if(!walk(role,plan.starts[role].id))notice('先往空处移一步，再去起点。');
 }
 function save(){
  try{const r=game.save(storage);if(r)notice('两个人都跑完啦。最好成绩 '+secs(r.best)+'。');}
  catch{notice('成绩没写进去，先别退出，点「重试保存」。');}
 }
 function pause(){
  if(!active)return;
  active=false;game.restart();mark=null;currentButton=null;dynamicGoal=null;panel.hidden=true;checked=false;
 }
 route.onclick=()=>{
  if(!unlocked()||read().side?.index!==4)return;
  active=true;checked=false;hideRoutes();hold();game.restart();const role=need(read().view);if(role)go(role);
 };
 exit.onclick=()=>{pause();hold();};
 next.onclick=()=>{
  if(!active||!currentButton||!runtime.status().loaded.includes(plan.chunk)&&['begin','handover'].includes(currentButton))return;
  const v=read().view,t=performance.now();
  switch(currentButton){
   case 'player':case 'companion':go(currentButton);break;
   case 'begin':hold();lead('player');game.begin(v,t);break;
   case 'handover':hold();lead('companion');game.handover(v,t);break;
   case 'receipt':save();break;
   case 'restart':{game.restart();const role=need(v);if(role)go(role);break;}
  }
 };
 function direction(from,to,yaw){
  const dx=to.x-from.x,dz=to.z-from.z,range=Math.hypot(dx,dz);
  if(range<.75)return ' · 就在附近';
  const x=dx*Math.cos(yaw)-dz*Math.sin(yaw),z=dx*Math.sin(yaw)+dz*Math.cos(yaw);
  const heading=['前','右前','右','右后','后','左后','左','左前'][(Math.round(Math.atan2(x,-z)*4/Math.PI)+8)%8];
  return ' · '+heading+'方约 '+Math.round(range)+' 米';
 }
 function refresh(ok,{view,chapter,loaded,selection,yaw}){
  hudValue(route,'hidden',chapter!==4||!unlocked());
  if(active&&(!ok||route.hidden)){pause();return;}
  hudValue(panel,'hidden',!active);mark=null;dynamicGoal=null;
  if(!active)return;
  const have=loaded.includes(plan.chunk);
  game.observe(view,selection,performance.now(),have);
  const {state,index,pending,record}=game.state();
  if(state==='receipt'&&!checked){checked=true;save();}
  if(state!=='receipt')checked=false;
  const current=game.state().state;
  let label='',text='',op=null;
  if(current==='setup'){
   const role=need(view);mark=role?plan.starts[role]:null;op=role??'begin';
   label=role==='companion'?'带同伴去住宅起点':role==='player'?'去灯町西口':'我先出发';
   text='先站到各自的起点。两段都用摇杆找路，不会自动走。';
  }else if(current==='leg'){
   const role=index<3?'你':'同伴';mark=plan.stages[index][0];
   text=role+' · 第 '+(index%3+1)+' / 3 个地标：'+plan.stages[index][1]+direction(view[index<3?'player':'companion'],mark,yaw);
   if(!have)text='等待南街加载，再继续找地标。';
  }else if(current==='handover'){
   op='handover';label='由我操作同伴出发';mark=plan.starts.companion;text='你到了住宅门前。把下一段交给同伴，换一条路回灯町。';
   if(!orienteerAt(view.companion,plan.starts.companion,.64)||view.companion.moving||view.companion.target){op='companion';label='让同伴回准备点';}
  }else if(current==='receipt'){op='receipt';label='重试保存';text='两段都已到终点，本轮 '+secs(pending)+'。';}
  else{op='restart';label='再跑一轮';text='两人走完整条街了 · 本轮 '+secs(pending)+' · 最好 '+secs(game.state().record.best);}
  dynamicGoal='南街双人定向 · '+(current==='leg'?(index<3?'去程':'返程'):current==='done'?'本轮完成':current==='handover'?'交棒':current==='receipt'?'记录成绩':'各就位');
  if(tip.textContent!==text)hudValue(tip,'textContent',text);
  currentButton=op;hudValue(next,'hidden',!op);if(label&&next.textContent!==label)hudValue(next,'textContent',label);
  hudValue(panel.dataset,'phase',current);hudValue(panel.dataset,'marker',mark?.id??'');
 }
 return {refresh,pause,active:()=>active,done:()=>game.state().record.rounds>0,marker:()=>mark,goal:()=>dynamicGoal};
}
