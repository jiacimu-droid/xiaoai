import {nearbyResident} from './residents.mjs';
import {NEIGHBOR_KEY,OLD_NEIGHBOR_KEY,NIGHT_MAP_TITLE,neighbors,heardResidentOpening,readNeighbors,residentConversation,
 changeNeighbors,nightMapNext,nightMapNotes} from './resident-stories.mjs';

export function mountResidents(doc,{plan,runtime,walk,notice,closeRoutes,pauseMovement,openBook,openSwatch,online,storage=localStorage}){
 if(!plan?.length)return null;
 function add(tag,parent,text){
  const e=doc.createElement(tag);e.textContent=text??'';parent.append(e);return e;
 }
 function button(text,parent){
  const b=add('button',parent,text);b.type='button';return b;
 }
 const deck=doc.querySelector('.routeButtons'),list=add('div',deck.parentElement);
 list.className='routeButtons';list.hidden=true;list.setAttribute('aria-label','街坊位置');
 const route=button('认识街坊',deck);route.id='residentRoute';route.hidden=true;
 const story=button(NIGHT_MAP_TITLE,deck);story.id='nightMapRoute';story.hidden=true;
 const greet=button('向街坊打招呼',doc.querySelector('.chapterControls'));greet.id='greetResident';greet.hidden=true;
 greet.setAttribute('aria-haspopup','dialog');
 const cast=new Map(plan.map(p=>[p.id,p]));
 let frame,active=null,record=readNeighbors(null);
 try{record=readNeighbors(storage.getItem(NEIGHBOR_KEY));}catch{}

 add('style',doc.head,`
 #residentTalk{box-sizing:border-box;width:min(465px,92vw);max-height:90dvh;overflow:auto;
  padding:clamp(12px,3dvh,22px);border:1px solid #c9ae80;border-radius:13px;background:#f3e7d2;color:#30271c}
 #residentTalk::backdrop{background:#151a2699}
 #residentTalk h2{font-size:22px;margin:3px 0 7px}
 #residentTalk p{line-height:1.5;margin:7px 0 12px}
 #residentTalk .talkActions{display:flex;flex-wrap:wrap;gap:6px}
 #residentTalk button{white-space:normal;background:#fbf1df;color:#382e24;border-color:#ae9875}
 #residentTalk button[data-story]{background:#465746;color:#fff5df;border-color:#465746}
 #residentTalk .talkProgress{font-size:12px;color:#675440}
 #residentTalk .talkError{font-size:13px;color:#8e332a}
 `);
 const dialog=add('dialog',doc.body);dialog.id='residentTalk';
 dialog.setAttribute('aria-labelledby','residentTalkName');
 const place=add('small',dialog);place.className='ticketHeader';
 const name=add('h2',dialog);name.id='residentTalkName';
 const line=add('p',dialog);line.id='residentTalkLine';line.setAttribute('aria-live','polite');
 const progress=add('p',dialog);progress.className='talkProgress';
 const error=add('p',dialog);error.className='talkError';error.hidden=true;error.setAttribute('role','status');
 const actions=add('div',dialog);actions.className='talkActions';
 const close=button('回到街上',dialog);close.autofocus=true;close.style.marginTop='8px';
 close.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{if(!dialog.open)active=null;});

 const memo=add('section',doc.querySelector('#bookStory'));memo.id='nightMapMemo';
 doc.querySelector('#bookStory').prepend(memo);
 add('h3',memo,NIGHT_MAP_TITLE);
 const notes=add('ul',memo),ending=add('p',memo);
 try{
  const old=readNeighbors(storage.getItem(OLD_NEIGHBOR_KEY));
  if(old.ending)add('p',doc.querySelector('#bookStory'),
   '旧街坊手记 · 留给晚归人的地图：'+(old.ending==='wait'?'走散了，就在西口外等。':'沿着亮灯的路走。'));
 }catch{}
 function renderMemo(){
  memo.hidden=!record.ending;
  notes.replaceChildren();
  if(memo.hidden){ending.textContent='';return;}
  for(const note of nightMapNotes(record))add('li',notes,note);
  ending.textContent='这次选的试拍方案：'+neighbors.xiaohua.endings[record.ending].ask+'。';
 }
 renderMemo();

 const street=()=>frame?.visible&&!doc.hidden;
 const storyAvailable=()=>street()&&frame.chapter===4;
 function move(person){
  if(!street()||!person)return;
  if(walk(person.meet.id)){closeRoutes();list.hidden=true;}
  else notice('现在走不到'+person.name+'身边，先到宽一点的地方。');
 }
 for(const person of plan){
  const chip=button(person.name+' · '+person.area,list);chip.dataset.residentRoute=person.id;
  chip.onclick=()=>{if(storyAvailable())move(person);};
 }
 route.onclick=()=>{if(storyAvailable())list.hidden=!list.hidden;};
 function nearby(){
  const status=runtime.status(),view=runtime.snapshot();
  return street()&&nearbyResident(plan,view.player,status.residents);
 }
 function navigate(person){
  if(!person)return;
  if(nearby()?.id===person?.id)open(person);
  else move(person);
 }
 story.onclick=()=>{
  if(!storyAvailable())return;
  if(record.ending){closeRoutes();openBook();return;}
  navigate(cast.get(nightMapNext(record)));
 };
 function save(person,action){
  const latest=readNeighbors(storage.getItem(NEIGHBOR_KEY));
  const next=changeNeighbors(latest,person.id,action,storyAvailable());
  if(!next){record=latest;return false;}
  const data=JSON.stringify(next);
  if(data!==JSON.stringify(latest))storage.setItem(NEIGHBOR_KEY,data);
  record=next;renderMemo();return true;
 }
 function render(person,reply=null){
  const talk=residentConversation(record,person.id,storyAvailable());
  place.textContent=person.area+' · '+neighbors[person.id].role;
  name.textContent=person.name;line.textContent=reply??talk.intro;
  const hasStory=storyAvailable()&&record.started;
  const next=hasStory&&cast.get(nightMapNext(record));
  progress.hidden=!hasStory;
  const opening=heardResidentOpening(record,person.id);
  progress.hidden=false;
  progress.textContent=record.ending?'试拍方案已收进纪念册。':
   next?nightMapNotes(record).length+' / 3 项确认 · 下一位 '+next.name:'初见话题 '+opening.length+' / 5';
  actions.replaceChildren();
  for(const choice of talk.choices){
   const b=button(choice.ask,actions);
   if(choice.id!=='everyday')b.dataset.story='';
   b.dataset.residentAction=choice.id;
   if(opening.some(o=>o.ask===choice.ask))b.setAttribute('aria-label',choice.ask+'（已聊过）');
   b.onclick=()=>{
    if(active?.id!==person.id||nearby()?.id!==person.id){dialog.close();return;}
    try{
     error.hidden=true;
     if(save(person,choice.id)){
      render(person,choice.reply);
      line.tabIndex=-1;line.focus();
     }else render(person);
    }catch{error.textContent='这句话还没存进纪念册，可以再试一次。';error.hidden=false;}
   };
  }
  if(online&&opening.length===5){
   const more=button('继续自由聊',actions);more.dataset.residentFreeChat='';
   more.onclick=()=>{
    if(active?.id!==person.id||nearby()?.id!==person.id)return;
    dialog.close();
    online.open({speaker:'resident',person:person.id,name:person.name,persona:neighbors[person.id].persona,seed:opening,
     current:()=>nearby()?.id===person.id,
     scene:()=>person.area+'。'+(!record.started?'尚未接下试拍委托。':record.ending?
      '试拍方案已记录：'+neighbors.xiaohua.endings[record.ending].ask:'玩家已确认：'+nightMapNotes(record).join('；'))});
   };
  }
  if(next&&next.id!==person.id){
   const go=button('去找'+next.name,actions);go.dataset.residentNext=next.id;
   go.onclick=()=>{dialog.close();move(next);};
  }
  if(record.ending){
   if(typeof openSwatch==='function'){
    const next=button('带同伴去茶间试灯',actions);next.dataset.residentSwatch='';
    next.onclick=()=>{if(active?.id===person.id&&nearby()?.id===person.id){dialog.close();openSwatch();}};
   }
   button('翻开纪念册',actions).onclick=()=>{dialog.close();openBook();};
  }
 }
 function open(person){
  if(!person||dialog.open||doc.querySelector('dialog[open]')||nearby()?.id!==person.id)return;
  pauseMovement();closeRoutes();active=person;error.hidden=true;
  // Render the first greeting before marking the introduction as heard.
  const intro=residentConversation(record,person.id,storyAvailable()).intro;
  try{save(person,'hello');}catch{}
  render(person,intro);runtime.greetResident?.(person.id);dialog.showModal();
 }
 greet.onclick=()=>{const person=nearby();if(person)open(person);};

 return {dialog,done:()=>!!record.ending,refresh(nextFrame){
  frame=nextFrame;
  route.hidden=story.hidden=!storyAvailable();
  if(route.hidden||doc.querySelector('#routes').hidden)list.hidden=true;
  const person=street()&&nearbyResident(plan,frame.view.player,frame.status.residents);
  greet.hidden=!person;
  if(person)greet.textContent='和'+person.name+(residentConversation(record,person.id,false).known?'聊聊':'打招呼');
  if(active&&dialog.open&&person?.id!==active.id)dialog.close();
  doc.body.dataset.residents=(frame.status.residents??[]).join(',');
 }};
}
