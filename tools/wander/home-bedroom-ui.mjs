import {hudValue} from './hud-value.mjs';
import {BEDROOM as B,HOME_LOUNGE,BEDROOM_KEY,atBedroom,inBedroom,inHomeLounge,readBedroom,changeBedroom} from './home-bedroom.mjs';
import {HOME,inHome} from './home-room.mjs';
import {decorSpot,saveDecor} from './bedroom-decor.mjs';
import {WINDOW,saveCurtain,windowReady} from './bedroom-window.mjs';

export function mountBedroom(doc,{runtime,walk,notice,flowers,storage=localStorage}){
 if(!runtime.status().bedroomReady)return null;
 const where=doc.querySelector('.chapterControls'),make=(id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;where.append(b);return b;
 };
 const enter=make('bedroomEnter','从客厅走进卧室'),rest=make('bedroomPlayer','躺下休息'),
  other=make('bedroomCompanion','让同伴躺下'),
  cabinet=make('bedroomFurniture','到床头柜边'),ornament=make('bedroomOrnament','去床头柜摆花瓶'),shade=make('bedroomCurtain','到窗边'),back=make('bedroomBack','回客厅'),
  clear=make('bedroomClearAisle','让同伴让开过道'),
  bouquet=make('bedroomBouquet','把小花插进青瓷瓶');
 // Keep the first-person view quiet. The three immediate actions stay on
 // the scene; infrequent furniture and companion controls share one popover.
 const options=make('bedroomOptions','卧室选项'),rack=doc.createElement('div'),panel=doc.createElement('section');
 rack.className='bedroomOptionsRack';panel.id='bedroomOptionsPanel';panel.hidden=true;
 panel.setAttribute('aria-label','卧室选项');
 options.setAttribute('aria-controls','bedroomOptionsPanel');options.setAttribute('aria-expanded','false');
 const group=(label,...controls)=>{
  const row=doc.createElement('div'),title=doc.createElement('strong');
  title.textContent=label;row.append(title,...controls);panel.append(row);
 };
 const style=doc.createElement('style');
 style.textContent=`
  .bedroomOptionsRack{position:relative;flex:0 0 auto}
  #bedroomOptionsPanel{position:absolute;z-index:3;right:0;bottom:calc(100% + 8px);
   width:min(232px,calc(100vw - 28px));max-height:min(235px,calc(100dvh - 100px));overflow:auto;
   overscroll-behavior:contain;pointer-events:auto;padding:9px 10px;border:1px solid #a98c66;
   border-radius:12px;background:#251e1df5;color:#f3e5ce;box-shadow:0 8px 24px #100e1470}
  #bedroomOptionsPanel>div{display:grid;gap:4px}
  #bedroomOptionsPanel>div+div{margin-top:8px;border-top:1px solid #b7926655;padding-top:7px}
  #bedroomOptionsPanel strong{font-size:11px;font-weight:600;color:#e7c69c;letter-spacing:.08em}
  .primary #bedroomOptionsPanel button{background:#f5e5ce;color:#30251d;text-align:left;
   border-color:transparent;min-height:40px;font-size:13px}
  .primary #bedroomOptions[aria-expanded=true]{background:#ede6f4;color:#342740}
 `;
 rack.append(options,panel,style);where.append(rack);
 group('同伴',other);
 group('床头柜',cabinet,ornament,bouquet);
 let optionsOpen=false;
 function setOptions(open){
  if(optionsOpen===open)return;
  optionsOpen=open;
  hudValue(panel,'hidden',!open);options.setAttribute('aria-expanded',String(open));
 }
 options.onclick=()=>{
  if(options.hidden||doc.hidden||!frame?.visible)return;
  setOptions(!optionsOpen);
 };
 rack.onkeydown=event=>{
  if(event.key==='Escape'&&optionsOpen){
   event.preventDefault();event.stopPropagation();setOptions(false);options.focus?.();
  }
 };
 bouquet.onclick=()=>{
  if(!optionsOpen||bouquet.hidden||bouquet.disabled||doc.hidden||!frame?.visible)return;
  const v=runtime.snapshot(),spot=decorSpot(record.cabinet),place=flowers?.place();
  if(!record.ornament||!['carried','bedroom'].includes(place)||presentedFlower!==place)return;
  if(!atBedroom(v.player,spot,.30)){if(!walk('player',spot.id))notice('床头柜那边走不过去，先让一下。');return;}
  try{
   if(!flowers.move(place==='bedroom'?'carried':'bedroom'))return;
   if(place==='carried')runtime.previewBedroomBouquet?.();
   notice(place==='bedroom'?'小花带在身上，可以插回书桌或茶几的铃兰瓶。':'小花插进青瓷瓶了。下次回卧室还在。');
  }catch{notice('这次没存住，小花仍留在原处。');}
 };
 ornament.onclick=()=>{
  if(!optionsOpen||ornament.hidden||ornament.disabled||doc.hidden||!frame?.visible)return;
  if(record.ornament&&flowers?.place()==='bedroom'){notice('先把小花取下，再把青瓷瓶放回抽屉。');return;}
  const v=runtime.snapshot(),spot=decorSpot(record.cabinet);
  if(!atBedroom(v.player,spot,.30)){if(!walk('player',spot.id))notice('床边有点挤，先让一下。');return;}
  if(!runtime.beginDecor())notice('抽屉前需要留一点空，等同伴让开再试。');
 };
 shade.onclick=()=>{
  if(shade.hidden||shade.disabled||doc.hidden||!frame?.visible)return;
  if(!windowReady(runtime.snapshot())){
   if(!walk('player',WINDOW.stand.id))notice('先让开一点，再到窗边。');
  }else if(!runtime.beginCurtain())notice('等手头这件事做完再拉窗帘。');
 };
 const memory=doc.createElement('p');doc.querySelector('#bookStory').prepend(memory);
 let retreat=null;
 let frame=null,record=readBedroom(null),pending=0,denied=0,goal=null,marker=null,queued=null,presentedFlower=null;
 try{record=readBedroom(storage.getItem(BEDROOM_KEY));}catch{}
 runtime.setBedroom(record);
 function diary(){memory.hidden=record.rested!==3;memory.textContent='河畔的家：我们在这里各自的床上休息过。';}
 diary();
 function toggle(role){
  const bit=role==='player'?1:2,s=runtime.status();
  if(s.restBusy[role]){
   if(runtime.bedroomToggle(role))pending&=~bit;
   return;
  }
  if(runtime.bedroomToggle(role)){pending|=bit;denied&=~bit;}
  else notice('这个人物目前没法安全地躺到这张床上。');
 }
 function act(role){
  if(doc.hidden||!frame?.visible)return;
  const v=runtime.snapshot();
  if(queued===role){
   // Only stop the exact bedside route this button queued. Manual movement
   // or a new navigation target must not be interrupted by a stale button.
   queued=null;
   if(v[role].target===B.points[role].id)runtime.command(role,{type:'halt'});
   notice(role==='player'?'先不躺下了。':'已取消这次去床边的路线。');
   return;
  }
  if(queued)return;
  if(atBedroom(v[role],B.points[role])){toggle(role);return;}
  if(walk(role,B.points[role].id))queued=role;
  else notice('床边有点挤，先让一下再走。');
 }
 function resumeRest(){
  if(!queued)return;
  const role=queued,pad=B.points[role],body=runtime.snapshot()[role];
  if(atBedroom(body,pad)){queued=null;toggle(role);}
  // World snaps to the final point before it clears the moving flag.
  // Wait for that single settle frame, but never follow unrelated input.
  else if(body.target!==pad.id&&!(body.target===null&&body.moving&&
    Math.hypot(body.x-pad.x,body.y-pad.y,body.z-pad.z)<.035)){queued=null;}
 }
 enter.onclick=()=>{if(!enter.hidden&&frame?.visible&&!doc.hidden&&!walk('player',B.points.player.id))notice('卧室门还走不过去，先让一下。');};
 function tapOwnBed(){
  if(rest.hidden||rest.disabled||doc.hidden||!frame?.visible)return false;
  act('player');return true;
 }
 rest.onclick=tapOwnBed;
 other.onclick=()=>{if(optionsOpen&&!other.hidden&&!other.disabled)act('companion');};
 back.onclick=()=>{
  if(back.hidden||back.disabled||!frame?.visible||doc.hidden)return;
  if(!walk('player',HOME_LOUNGE.points.rug.id))notice('通往客厅的过道有点挤，先让一让。');
 };
 clear.onclick=()=>{
  if(clear.hidden||clear.disabled||doc.hidden||!frame?.visible)return;
  const v=runtime.snapshot(),body=v.companion;
  if(retreat&&body.target===retreat){runtime.command('companion',{type:'halt'});retreat=null;return;}
  const points=[B.points.pulloutSouth,B.points.pulloutNorth,HOME.points.player]
   .filter(p=>Math.hypot(v.player.x-p.x,v.player.z-p.z)>.97);
  if(points.some(p=>atBedroom(body,p,.25))){notice('同伴已经在过道外了。');return;}
  const next=points.find(p=>walk('companion',p.id));
  if(next){retreat=next.id;return;}
  notice('同伴暂时绕不开。你先往后退一点，再让他让路。');
 };
 cabinet.onclick=()=>{
  if(!optionsOpen||cabinet.hidden||cabinet.disabled||doc.hidden||!frame?.visible)return;
  const v=runtime.snapshot();
  if(!atBedroom(v.player,B.points.furnish)){if(!walk('player',B.points.furnish.id))notice('床头柜那边走不过去，先让一下。');return;}
  try{
   const result=changeBedroom(storage,{view:v,slot:record.cabinet==='south'?'north':'south'});
   if(!result){notice('先等同伴停好，再挪床头柜。');return;}
   record=result;runtime.setBedroom(record);
   notice('床头柜搬到'+(record.cabinet==='south'?'靠窗这张床':'另一张床')+'旁边了。下次回来还在。');
  }catch{notice('这次没存住，床头柜还在原处。');}
 };
 return {tapOwnBed,refresh(f){
  frame=f;goal=marker=null;
  const v=f.view,s=f.status,inside=inBedroom(v.player,-.025),lounge=inHome(v.player)||inHomeLounge(v.player),
   active=f.visible&&!doc.hidden&&s.bedroomReady;
  hudValue(doc.body.dataset,'bedroom',inside?'inside':'outside');
  hudValue(doc.body.dataset,'bedroomCabinet',record.cabinet);
  hudValue(doc.body.dataset,'bedroomRest',String(s.resting));
  hudValue(enter,'hidden',!active||inside||!lounge||!!s.deskFocus);
  hudValue(enter,'disabled',!!v.player.target||v.player.moving);
  hudValue(clear,'hidden',!active||(!inside&&!lounge)||!inBedroom(v.companion,-.025));
  if(retreat&&v.companion.target!==retreat)retreat=null;
  hudValue(clear,'textContent',retreat?'停止让路':'让同伴让开过道');
  const showOptions=active&&inside&&!s.bouquetPreview;
  hudValue(rack,'hidden',!showOptions);hudValue(options,'hidden',!showOptions);
  if(!showOptions)setOptions(false);
  hudValue(rest,'hidden',hudValue(other,'hidden',hudValue(back,'hidden',!active||!inside)));
  hudValue(cabinet,'hidden',hudValue(ornament,'hidden',hudValue(shade,'hidden',!active||!inside)));
  hudValue(bouquet,'hidden',!active||!inside||!s.bouquetReady||!record.ornament||!['carried','bedroom'].includes(flowers?.place()));
  if(!active||!inside){queued=null;pending=0;if(s.decoration)runtime.cancelDecor();if(s.curtain)runtime.cancelCurtain();return;}
  resumeRest();
  hudValue(rest,'disabled',queued!==null?queued!=='player':!s.restBusy.player&&(v.player.moving||!!v.player.target));
  hudValue(rest,'textContent',queued==='player'?'取消去床边':s.restBusy.player?'从床上起来':'躺下休息');
  hudValue(other,'disabled',queued!==null?queued!=='companion':v.companion.moving||!!v.companion.target);
  hudValue(other,'textContent',queued==='companion'?'取消同伴去床边':s.restBusy.companion?'让同伴起来':'让同伴躺下');
  hudValue(cabinet,'disabled',!!s.decoration||!!s.curtain||!!v.player.target||v.player.moving||s.restBusy.player);
  hudValue(ornament,'disabled',hudValue(shade,'disabled',hudValue(bouquet,'disabled',cabinet.disabled)));
  presentedFlower=flowers?.place()??null;
  hudValue(bouquet,'textContent',!atBedroom(v.player,decorSpot(record.cabinet),.30)?'去床头花瓶旁':
   flowers?.place()==='bedroom'?'从青瓷瓶取下小花':'把小花插进青瓷瓶');
  hudValue(shade,'textContent',s.curtain?'正在拉窗帘…':windowReady(v)?(record.curtain?'合上窗帘':'拉开窗帘'):'到窗边');
  if(s.curtain?.receipt){
   try{
    const changed=saveCurtain(storage,s.curtain.receipt,v,!doc.hidden&&active);
    if(changed){record=changed;runtime.finishCurtain(record);notice(record.curtain?'窗帘开了，外面的光进来了。':'窗帘合上了，台灯还亮着。');}
    else runtime.cancelCurtain();
   }catch{runtime.cancelCurtain();notice('没能保存，窗帘回到原来的位置。');}
  }
  const spot=decorSpot(record.cabinet);
  hudValue(ornament,'textContent',s.decoration?'正在整理花瓶…':atBedroom(v.player,spot,.30)?
    (record.ornament?(flowers?.place()==='bedroom'?'先取下瓶里的花':'把青瓷花瓶收回抽屉'):'取出青瓷花瓶摆上柜面'):'去床头柜摆花瓶');
  if(s.decoration?.receipt){
   try{
    const result=saveDecor(storage,s.decoration.receipt,v,!doc.hidden&&active);
    if(result){record=result;runtime.setBedroom(record);notice(record.ornament?'青瓷花瓶摆好了，下次回来还在。':'青瓷花瓶收回抽屉了。');}
    else runtime.cancelDecor();
   }catch{runtime.cancelDecor();notice('这次没存住，花瓶回到刚才的位置。');}
  }
  hudValue(cabinet,'textContent',atBedroom(v.player,B.points.furnish)?'把床头柜搬到'+(record.cabinet==='south'?'另一张床旁':'靠窗床旁'):'到床头柜边');
  if(s.bouquetPreview&&active&&inside){
   for(const button of [clear,rest,other,back,cabinet,ornament,shade,bouquet])hudValue(button,'hidden',true);
  }
  const bits=s.resting&pending&~denied;
  if(bits)try{
   const r=changeBedroom(storage,{view:v,atRest:bits});if(r){record=r;pending&=~bits;diary();}
  }catch{denied|=bits;notice('这次休息没有存进纪念册。');}
  goal=s.resting===3?'你们在自己的床上休息。起身后可以回客厅或出门。':
   s.resting?'可以在这里休息一会儿。推摇杆会先起身。':'点自己的床或「躺下休息」就能休息。两张床各有自己的位置。';
  if(queued==='player'&&v.player.target===B.points.player.id)marker=B.points.player;
  else if(v.player.target===spot.id)marker=spot;
  else if(v.player.target===B.points.furnish.id)marker=B.points.furnish;
  return inside;
 },goal:()=>goal,marker:()=>marker};
}
