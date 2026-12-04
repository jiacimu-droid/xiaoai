import {BEDROOM as B,BEDROOM_KEY,atBedroom,inBedroom,readBedroom,changeBedroom} from './home-bedroom.mjs';
import {HOME,inHome} from './home-room.mjs';
import {decorSpot,saveDecor} from './bedroom-decor.mjs';
import {WINDOW,saveCurtain,windowReady} from './bedroom-window.mjs';

export function mountBedroom(doc,{runtime,walk,notice,storage=localStorage}){
 if(!runtime.status().bedroomReady)return null;
 const where=doc.querySelector('.chapterControls'),make=(id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;where.append(b);return b;
 };
 const enter=make('bedroomEnter','从客厅走进卧室'),rest=make('bedroomPlayer','去自己的床边'),
  other=make('bedroomCompanion','请同伴到另一张床边'),
  cabinet=make('bedroomFurniture','到床头柜边'),ornament=make('bedroomOrnament','去床头柜摆花瓶'),shade=make('bedroomCurtain','到窗边'),back=make('bedroomBack','回客厅');
 ornament.onclick=()=>{
  if(ornament.hidden||ornament.disabled||doc.hidden||!frame?.visible)return;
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
 let frame=null,record=readBedroom(null),pending=0,denied=0,goal=null,marker=null;
 try{record=readBedroom(storage.getItem(BEDROOM_KEY));}catch{}
 runtime.setBedroom(record);
 function diary(){memory.hidden=record.rested!==3;memory.textContent='河畔的家：我们在这里各自的床上休息过。';}
 diary();
 function act(role){
  if(doc.hidden||!frame?.visible)return;
  const v=runtime.snapshot(),s=runtime.status(),bit=role==='player'?1:2;
  if(!atBedroom(v[role],B.points[role])){
   if(!walk(role,B.points[role].id))notice('过道有点挤，先让一下再走。');
   return;
  }
  if(s.restBusy[role]){
   if(runtime.bedroomToggle(role))pending&=~bit;
   return;
  }
  if(runtime.bedroomToggle(role)){pending|=bit;denied&=~bit;}
  else notice('这个人物目前没法安全地躺到这张床上。');
 }
 enter.onclick=()=>{if(!enter.hidden&&frame?.visible&&!doc.hidden&&!walk('player',B.points.player.id))notice('卧室门还走不过去，先让一下。');};
 rest.onclick=()=>{if(!rest.hidden&&!rest.disabled)act('player');};
 other.onclick=()=>{if(!other.hidden&&!other.disabled)act('companion');};
 back.onclick=()=>{if(!back.hidden&&frame?.visible&&!doc.hidden&&!walk('player',HOME.points.player.id))notice('现在还过不去，过道让一让。');};
 cabinet.onclick=()=>{
  if(cabinet.hidden||cabinet.disabled||doc.hidden||!frame?.visible)return;
  const v=runtime.snapshot();
  if(!atBedroom(v.player,B.points.furnish)){if(!walk('player',B.points.furnish.id))notice('床头柜那边走不过去，先让一下。');return;}
  try{
   const result=changeBedroom(storage,{view:v,slot:record.cabinet==='south'?'north':'south'});
   if(!result){notice('先等同伴停好，再挪床头柜。');return;}
   record=result;runtime.setBedroom(record);
   notice('床头柜搬到'+(record.cabinet==='south'?'靠窗这张床':'另一张床')+'旁边了。下次回来还在。');
  }catch{notice('这次没存住，床头柜还在原处。');}
 };
 return {refresh(f){
  frame=f;goal=marker=null;
  const v=f.view,s=f.status,inside=inBedroom(v.player,-.025),lounge=inHome(v.player),
   active=f.visible&&f.chapter===4&&s.bedroomReady;
  doc.body.dataset.bedroom=inside?'inside':'outside';
  doc.body.dataset.bedroomCabinet=record.cabinet;
  doc.body.dataset.bedroomRest=String(s.resting);
  enter.hidden=!active||inside||!lounge;
  enter.disabled=!!v.player.target||v.player.moving;
  rest.hidden=other.hidden=cabinet.hidden=ornament.hidden=shade.hidden=back.hidden=!active||!inside;
  if(!active){pending=0;if(s.decoration)runtime.cancelDecor();if(s.curtain)runtime.cancelCurtain();return;}
  if(!inside)return;
  const here=atBedroom(v.player,B.points.player),there=atBedroom(v.companion,B.points.companion);
  rest.disabled=!s.restBusy.player&&(v.player.moving||!!v.player.target);
  rest.textContent=s.restBusy.player?'从床上起来':here?'在自己的床上躺一会儿':'走到自己的床边';
  other.disabled=v.companion.moving||!!v.companion.target;
  other.textContent=s.restBusy.companion?'请同伴起来':there?'请同伴在另一张床上休息':'请同伴走到另一张床边';
  cabinet.disabled=!!s.decoration||!!s.curtain||!!v.player.target||v.player.moving||s.restBusy.player;
  ornament.disabled=shade.disabled=cabinet.disabled;
  shade.textContent=s.curtain?'正在拉窗帘…':windowReady(v)?(record.curtain?'合上窗帘':'拉开窗帘'):'到窗边';
  if(s.curtain?.receipt){
   try{
    const changed=saveCurtain(storage,s.curtain.receipt,v,!doc.hidden&&active);
    if(changed){record=changed;runtime.finishCurtain(record);notice(record.curtain?'窗帘开了，外面的光进来了。':'窗帘合上了，台灯还亮着。');}
    else runtime.cancelCurtain();
   }catch{runtime.cancelCurtain();notice('没能保存，窗帘回到原来的位置。');}
  }
  const spot=decorSpot(record.cabinet);
  ornament.textContent=s.decoration?'正在整理花瓶…':atBedroom(v.player,spot,.30)?
    (record.ornament?'把青瓷花瓶收回抽屉':'取出青瓷花瓶摆上柜面'):'去床头柜摆花瓶';
  if(s.decoration?.receipt){
   try{
    const result=saveDecor(storage,s.decoration.receipt,v,!doc.hidden&&active);
    if(result){record=result;runtime.setBedroom(record);notice(record.ornament?'青瓷花瓶摆好了，下次回来还在。':'青瓷花瓶收回抽屉了。');}
    else runtime.cancelDecor();
   }catch{runtime.cancelDecor();notice('这次没存住，花瓶回到刚才的位置。');}
  }
  cabinet.textContent=atBedroom(v.player,B.points.furnish)?'把床头柜搬到'+(record.cabinet==='south'?'另一张床旁':'靠窗床旁'):'到床头柜边';
  const bits=s.resting&pending&~denied;
  if(bits)try{
   const r=changeBedroom(storage,{view:v,atRest:bits});if(r){record=r;pending&=~bits;diary();}
  }catch{denied|=bits;notice('这次休息没有存进纪念册。');}
  goal=s.resting===3?'你们在自己的床上休息。起身后可以回客厅或出门。':
   s.resting?'可以在这里休息一会儿。推摇杆会先起身。':'这里是你们的卧室。两张床各有自己的位置，床头柜可以挪。';
  if(v.player.target===spot.id)marker=spot;
  else if(v.player.target===B.points.furnish.id)marker=B.points.furnish;
  return inside;
 },goal:()=>goal,marker:()=>marker};
}
