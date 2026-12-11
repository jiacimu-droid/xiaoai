import {createRecipeKeepsake,RECIPE_KEEPSAKE_TITLE} from './recipe-keepsake.mjs';
import {inShop} from './corner-shop.mjs';
import {createUmbrellaStory,UMBRELLA_STORY_TITLE} from './umbrella-neighbors.mjs';
import {closingSongAtCounter,closingSongPlayer} from './closing-song.mjs';
import {createRecordAudio} from './record-audio.mjs';
import {RECORD_TRACKS} from './record-shop.mjs';
import {RECORD_BEATS,RECORD_RHYTHM_KEY,readRecordRhythm} from './record-rhythm.mjs';
import {rehearsalDebrief,receiveRehearsalDebrief} from './street-rehearsal.mjs';
import {readScoutFrame,saveScoutFrame,SCOUT_FRAME_KEY} from './scout-frame.mjs';
import {wallPhotoObjectURL} from './home-wall-photo.mjs';
import {mountSceneDialogue} from './scene-dialogue.mjs';
import {mountPosterProgramme} from './poster-programme-ui.mjs';
import {SCOUT_NOTE_KEY,scoutShotChoices,readScoutNote,saveScoutNote} from './resident-stories.mjs';
import {WALKING_RESIDENTS} from './resident-follow.mjs';
import {NEIGHBOR_KEY,OLD_NEIGHBOR_KEY,NIGHT_MAP_TITLE,neighbors,heardResidentOpening,readNeighbors,residentConversation,
 changeNeighbors,nightMapNext,nightMapNotes,WRAP_UP_KEY,WRAP_UP_TITLE,readWrapUp,wrapUpChoices,advanceWrapUp,wrapUpNext,wrapUpMemo} from './resident-stories.mjs';

export function mountResidents(doc,{plan,runtime,walk,notice,closeRoutes,pauseMovement,openBook,openSwatch,online,neighborhood,directions,benchStory,benchStoryWalk,recordWalk,closingSong,rainStory,rainWalk,programmeWalk,scoutWalk,stopScoutWalk,onScoutFrame,rehearsal,storage=localStorage}){
 if(!plan?.length)return null;
 const keepsake=plan.some(p=>p.id==='xiaoyan')?createRecipeKeepsake(storage):null;
 const recipeMemo=keepsake?doc.createElement('section'):null;
 if(recipeMemo){recipeMemo.id='recipeKeepsakeMemo';doc.querySelector('#bookStory').append(recipeMemo);}
 function paintRecipes(){
  if(!recipeMemo)return;
  const cards=keepsake.cards();
  recipeMemo.hidden=!cards.length;recipeMemo.replaceChildren();
  if(!cards.length)return;
  add('h3',recipeMemo,RECIPE_KEEPSAKE_TITLE);
  const recipes=add('dl',recipeMemo);
  for(const card of cards){add('dt',recipes,card.title);add('dd',recipes,card.steps);}
 }
 paintRecipes();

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
 let frame,active=null,record=readNeighbors(null),wrap=readWrapUp(null),scouting=false,scoutMarker=null,scoutCapture=null;
 const stopScout=button('先不跟了',doc.querySelector('.chapterControls'));
 stopScout.id='stopTailorScout';stopScout.hidden=true;
 const approach=button('走到取景点旁',stopScout.parentElement);
 approach.id='approachTailorScout';approach.hidden=true;
 approach.onclick=()=>{
  const place=cast.get('xiaohua')?.scoutStop;
  if(!scouting||!place||approach.hidden||!street()||doc.querySelector('dialog[open]'))return;
  if(!scoutWalk?.(place))notice('这会儿旁边不通，可以沿人行道自己跟上。');
 };
 function finishScout(){
  scouting=false;scoutMarker=null;stopScout.hidden=approach.hidden=true;runtime.stopXiaohuaGuide?.();
 }
 stopScout.onclick=()=>{stopScoutWalk?.();finishScout();};
 try{record=readNeighbors(storage.getItem(NEIGHBOR_KEY));wrap=readWrapUp(storage.getItem(WRAP_UP_KEY));}catch{}

 const {dialog,name,actions,panel,line,show,refreshLine}=mountSceneDialogue(doc,{
  id:'residentTalk',titleId:'residentTalkName',lineId:'residentTalkLine',choices:true,readable:true,
 });
 const programme=programmeWalk&&cast.has('yeyan')?mountPosterProgramme(doc,{storage,go:programmeWalk,notice,openBook}):null;
 const progress=add('p',panel);progress.className='talkProgress';
 const error=add('p',panel);error.className='talkError';error.hidden=true;error.setAttribute('role','status');
 const closingAudio=closingSong&&cast.get('ximen')?.zone==='mall'?createRecordAudio():null;
 const atClosingCounter=()=>dialog.open&&active?.id==='ximen'&&
  doc.querySelector('dialog[open]')===dialog&&storyAvailable()&&!online?.isOpen&&
  !runtime.status().recovering&&closingSongAtCounter(runtime.snapshot(),active)&&nearby('ximen')?.id==='ximen';
 const closingPlayer=closingAudio?closingSongPlayer({audio:closingAudio,here:atClosingCounter,onFinish(track){
  try{
   const words=closingSong.afterListen(track);
   if(words){error.hidden=true;runtime.greetResident?.("ximen","story");render(active,words);line.focus({preventScroll:true});}
  }catch{error.hidden=false;error.textContent='唱片听完了，但这次没存进纪念册。';}
 }}):null;
 if(closingPlayer){
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)closingPlayer.stop();});
  doc.defaultView.addEventListener('pagehide',e=>{closingPlayer.stop();if(!e.persisted)closingAudio.dispose();});
 }
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  scoutCapture=null;closingPlayer?.stop();
  programme?.cancel();
  const former=active;active=null;
  if(!former||!online?.isTalkingTo(former.id))runtime.focusResident?.(null);
 });

 const umbrella=cast.has('yeyan')&&cast.get('xiaoyan')?.zone==='food'?createUmbrellaStory(storage):null;
 const umbrellaMemo=umbrella?add('p',doc.querySelector('#bookStory')):null;
 if(umbrellaMemo)umbrellaMemo.id='umbrellaNeighborMemo';
 function paintUmbrella(){
  if(!umbrellaMemo)return;
  const words=umbrella.memo();
  umbrellaMemo.hidden=!words;umbrellaMemo.textContent=words?UMBRELLA_STORY_TITLE+' · '+words:'';
 }
 paintUmbrella();
 const scoutMemo=add('p',doc.querySelector('#bookStory'));scoutMemo.id='tailorScoutMemo';
 const scoutAlbum=add('figure',doc.querySelector('#bookStory'));scoutAlbum.id='tailorScoutAlbum';scoutAlbum.hidden=true;
 scoutAlbum.style.cssText='margin:8px 0 14px;max-width:30rem';
 const scoutImg=add('img',scoutAlbum);scoutImg.alt='小花衣服在老街的取景参考';scoutImg.style.cssText='width:100%;border-radius:8px;display:block';
 const scoutCaption=add('figcaption',scoutAlbum);
 let scoutUrl=null;
 function paintScoutAlbum(choice){
  if(scoutUrl)URL.revokeObjectURL(scoutUrl);scoutUrl=null;scoutAlbum.hidden=true;scoutImg.removeAttribute('src');
  if(!choice)return;
  try{scoutUrl=wallPhotoObjectURL(choice.record);scoutImg.src=scoutUrl;
   scoutCaption.textContent=choice.note==='seam'?'袖口 · 取景参考（照片）':'衣摆 · 取景参考（照片，不是跟拍片段）';
   scoutAlbum.hidden=false;
  }catch{}
 }
 paintScoutAlbum(readScoutFrame(storage));
 doc.defaultView?.addEventListener('pagehide',e=>{scoutCapture=null;if(!e.persisted&&scoutUrl)URL.revokeObjectURL(scoutUrl);});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)scoutCapture=null;});
 function refreshScoutMemo(){
  let result=null;try{result=readScoutNote(storage.getItem(SCOUT_NOTE_KEY));}catch{}
  scoutMemo.hidden=!result;scoutMemo.textContent=result?'老街取景便笺 · '+result.note:'';
  return result;
 }
 refreshScoutMemo();
 const memo=add('section',doc.querySelector('#bookStory'));memo.id='nightMapMemo';
 doc.querySelector('#bookStory').prepend(memo);
 add('h3',memo,NIGHT_MAP_TITLE);
 const notes=add('ul',memo),ending=add('p',memo),debrief=add('p',memo);
 const wrapMemo=add('p',memo);wrapMemo.id='residentWrapUpMemo';
 debrief.id='rehearsalDebriefMemo';
 try{
  const old=readNeighbors(storage.getItem(OLD_NEIGHBOR_KEY));
  if(old.ending)add('p',doc.querySelector('#bookStory'),
   '旧街坊手记 · 留给晚归人的地图：'+(old.ending==='wait'?'走散了，就在西口外等。':'沿着亮灯的路走。'));
 }catch{}
 function renderMemo(){
  memo.hidden=!record.ending;
  notes.replaceChildren();
  const report=rehearsalDebrief(storage);
  debrief.hidden=!report?.reported||memo.hidden;
  debrief.textContent=debrief.hidden?'':'回到老街 · 小花：'+report.line;
  const slip=report?.reported&&!memo.hidden?wrapUpMemo(wrap):null;
  wrapMemo.hidden=!slip;wrapMemo.textContent=slip?WRAP_UP_TITLE+' · '+slip:'';
  if(memo.hidden){ending.textContent='';return;}
  for(const note of nightMapNotes(record))add('li',notes,note);
  ending.textContent='这次选的试拍方案：'+neighbors.xiaohua.endings[record.ending].ask+'。';
 }
 renderMemo();

 const street=()=>frame?.visible&&!doc.hidden;
 const storyAvailable=()=>street()&&frame.chapter===4;
 function move(person){
  if(!street()||!person)return;
  const at=runtime.residentLocations().find(r=>r.id===person.id);
  if(at?.roaming&&runtime.followingResident()===person.id){notice(person.name+'现在在你附近走动，等停下再打招呼。');return;}
  if(walk(person.meet.id)){closeRoutes();list.hidden=true;}
  else notice('现在走不到'+person.name+'身边，先到宽一点的地方。');
 }
 for(const person of plan){
  const chip=button(person.name+' · '+person.area,list);chip.dataset.residentRoute=person.id;
  chip.onclick=()=>{if(storyAvailable())navigate(person);};
 }
 route.onclick=()=>{if(storyAvailable())list.hidden=!list.hidden;};
 function nearby(id=runtime.focusedResident?.()??null){
  return street()&&runtime.nearbyResident(runtime.snapshot().player,id);
 }
 function navigate(person){
  if(!person)return;
  if(nearby(person.id)?.id===person.id)open(person);
  else move(person);
 }
 const pendingRehearsal=()=>storyAvailable()&&!!record.ending&&
  rehearsal?.available()&&!rehearsalDebrief(storage);
 story.onclick=()=>{
  if(!storyAvailable())return;
  if(record.ending){
   const report=rehearsalDebrief(storage);
   if(report&&!report.reported){navigate(cast.get('xiaohua'));return;}
   if(pendingRehearsal()){rehearsal.start();return;}
   const next=wrapUpNext(wrap,report?.reported===true);
   if(next){navigate(cast.get(next));return;}
   renderMemo();closeRoutes();openBook();return;
  }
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
 function render(person,reply=null,restartChoices=false){
  closingPlayer?.stop();
  if(person.visitor){
   name.textContent=person.name;line.textContent=reply??person.line;refreshLine();
   progress.hidden=true;actions.replaceChildren();
   if(online)button('发消息',actions).onclick=()=>message();
   const bye=button('回到街上',actions);bye.onclick=()=>dialog.close();
   return;
  }
  const talk=residentConversation(record,person.id,storyAvailable());
  const report=storyAvailable()?rehearsalDebrief(storage):null;
  const needsRehearsal=person.id==='xiaohua'&&pendingRehearsal();
  const showWrap=report?.reported===true;
  const wrapNext=cast.get(wrapUpNext(wrap,showWrap));
  name.textContent=person.name;line.textContent=reply??talk.intro;refreshLine();
  const hasStory=storyAvailable()&&record.started;
  const next=hasStory&&cast.get(nightMapNext(record));
  const opening=heardResidentOpening(record,person.id);
  progress.hidden=false;
  const closingProgress=person.id==='ximen'&&storyAvailable()&&closingSong?
   (closingSong.memo()?'打烊唱片已记进纪念册。':closingSong.guidance().replace('回去找西门','可以选一首了')):'';
  progress.textContent=closingProgress||(wrapNext?WRAP_UP_TITLE+' · '+(wrap.stage?'下一位 '+wrapNext.name:'找小花选一件收尾的事'):
   showWrap&&wrapUpMemo(wrap)?WRAP_UP_TITLE+' · 便笺已记下':
   needsRehearsal?'试拍方案已定 · 下一步去老街试 A、B 机位。':
   person.id==='xiaohua'&&report&&!report.reported?'两处机位已试完 · 把结果告诉小花。':
   record.ending?'试拍方案已收进纪念册。':
   next?nightMapNotes(record).length+' / 3 项确认 · 下一位 '+next.name:'初见话题 '+opening.length+' / 5');
  const scroll=restartChoices?0:actions.scrollTop;
  actions.replaceChildren();
  // Keep the in-person film task and its next stop above optional small talk.
  // Already answered questions remain available to reread further down.
  const primary=talk.choices.filter(choice=>choice.id==='start'||choice.id==='lit'||choice.id==='wait'||
   choice.id==='clue'&&!nightMapNotes(record).includes(neighbors[person.id].clue.note));
  function drawTalkChoice(choice){
   const b=button(choice.ask,actions);
   if(choice.id!=='everyday')b.dataset.story='';
   b.dataset.residentAction=choice.id;
   if(opening.some(o=>o.ask===choice.ask))b.setAttribute('aria-label',choice.ask+'（已聊过）');
   b.onclick=()=>{
    if(!dialog.open||active?.id!==person.id||nearby(person.id)?.id!==person.id){if(dialog.open)dialog.close();return;}
    try{
     error.hidden=true;
     if(save(person,choice.id)){
      render(person,choice.reply,primary.includes(choice));
      if(choice.id==='clue'||choice.id==='lit'||choice.id==='wait'||choice.id==='start')runtime.greetResident?.(person.id,'story');
      line.focus({preventScroll:true});
     }else render(person);
    }catch{error.textContent='这句话还没存进纪念册，可以再试一次。';error.hidden=false;}
   };
  }
  for(const choice of primary)drawTalkChoice(choice);
  if(next&&next.id!==person.id){
   const go=button('去找'+next.name,actions);go.dataset.residentNext=next.id;
   go.onclick=()=>{
    if(!dialog.open||!storyAvailable()||active?.id!==person.id||nearby(person.id)?.id!==person.id)return;
    dialog.close();move(next);
   };
  }
  if(needsRehearsal){
   const b=button('去老街试 A、B 机位',actions);
   b.dataset.residentAction='rehearsal-start';b.dataset.story='';
   b.onclick=()=>{
    if(!dialog.open||!pendingRehearsal()||active?.id!==person.id||nearby(person.id)?.id!==person.id)return;
    dialog.close();rehearsal.start();
   };
  }
  if(person.id==='xiaohua'&&report&&!report.reported){
    const handoff=button('把两处走位结果告诉小花',actions);
    handoff.dataset.residentAction='rehearsal-debrief';
    handoff.onclick=()=>{
     if(doc.hidden||!dialog.open||!storyAvailable()||active?.id!==person.id||nearby(person.id)?.id!==person.id)return;
     try{
      const received=receiveRehearsalDebrief(storage);
      if(received)doc.dispatchEvent(new Event('wander-rehearsal-debrief'));
      error.hidden=true;renderMemo();render(person,received?.line,true);line.focus({preventScroll:true});
     }catch{error.textContent='这段回访没有存住，可以再试一次。';error.hidden=false;}
    };
  }
  if(online){
   const chat=button('和'+person.name+'自由聊天',actions);
   chat.dataset.residentChat=person.id;
   chat.onclick=()=>{if(dialog.open&&active?.id===person.id)message();};
  }
  const umbrellaHere=()=>storyAvailable()&&dialog.open&&doc.querySelector('dialog[open]')===dialog&&
   !runtime.status().recovering&&active?.id===person.id&&nearby(person.id)?.id===person.id;
  const umbrellaPlace=()=>person.id!=='xiaoyan'||Boolean(inShop(runtime.snapshot().player));
  if(umbrella&&storyAvailable()&&umbrellaPlace()){
   const choice=umbrella.choice(person.id);
   if(choice){
    const b=button(choice.ask,actions);b.dataset.residentAction=choice.id;b.dataset.story='';
    b.onclick=()=>{
     if(!umbrellaHere()||!umbrellaPlace())return;
     try{
      const words=umbrella.talk(choice.id,{person:person.id,nearby:true,foreground:true,insideFoodShop:umbrellaPlace()});
      if(!words)return;
      paintUmbrella();doc.dispatchEvent(new Event('wander-umbrella-neighbor-note'));
      error.hidden=true;render(person,words,true);line.focus({preventScroll:true});
     }catch{error.hidden=false;error.textContent='口信没能存住，可以再说一次。';}
    };
   }
   const stage=umbrella.state(),recipient=umbrella.next();
   if((stage===1||stage===2)&&recipient&&recipient!==person.id&&['yeyan','xiaoyan'].includes(person.id)){
    const contact=cast.get(recipient);
    if(contact){
     const b=button('找'+contact.name+' · 银杏伞的口信',actions);b.dataset.residentAction='umbrella-walk';
     b.onclick=()=>{
      if(!umbrellaHere()||umbrella.state()!==stage||umbrella.next()!==recipient)return;
      dialog.close();navigate(contact);
     };
    }
   }
  }
  if(programme&&storyAvailable())programme.choices(actions,person,{
   there:()=>dialog.open&&storyAvailable()&&active?.id===person.id&&nearby()?.id===person.id,
   reply:words=>{error.hidden=true;render(person,words);line.focus({preventScroll:true});},
   leave:()=>dialog.close(),
   goTailor:cast.has('xiaohua')?()=>navigate(cast.get('xiaohua')):null,
  });
  const atRecipeCounter=()=>Boolean(storyAvailable()&&person.id==='xiaoyan'&&inShop(runtime.snapshot().player));
  if(keepsake&&atRecipeCounter()){
   for(const choice of keepsake.choices(person.id)){
    const b=button(choice.ask,actions);b.dataset.residentAction=choice.id;b.dataset.story='';
    b.onclick=()=>{
     if(!dialog.open||active?.id!==person.id||nearby()?.id!==person.id||!atRecipeCounter())return;
     try{
      const response=keepsake.talk(person.id,choice.id,true);
      if(response){paintRecipes();error.hidden=true;render(person,response);line.focus({preventScroll:true});}
     }catch{error.hidden=false;error.textContent='食谱还没存好，可以再和岑灯说一次。';}
    };
   }
  }
  if(benchStory&&storyAvailable()){
   const there=()=>dialog.open&&storyAvailable()&&active?.id===person.id&&nearby()?.id===person.id;
   for(const choice of benchStory.choices(person.id)){
    const b=button(choice.ask,actions);b.dataset.residentAction=choice.id;b.dataset.story='';
    b.onclick=()=>{
     if(!there())return;
     try{
      const response=benchStory.talk(person.id,choice.id);
      if(response){error.hidden=true;render(person,response);line.focus({preventScroll:true});}
     }catch{error.hidden=false;error.textContent='这段故事没存住，可以再试一次。';}
    };
   }
   if((person.id==='yeyan'||person.id==='ximen')&&benchStory.state().stage==='asked'){
    const b=button('沿河走到那张长椅',actions);b.dataset.residentAction='bench-walk';
    b.onclick=()=>{
     if(!there())return;
     dialog.close();
     if(!benchStoryWalk?.())notice('现在走不到河畔长椅，可以从地图换个近一点的起点。');
    };
   }
  }
  if(person.id==='ximen'&&closingSong&&storyAvailable()){
   const there=()=>dialog.open&&storyAvailable()&&active?.id===person.id&&nearby()?.id===person.id;
   for(const choice of closingSong.choices(person.id)){
    const b=button(choice.ask,actions);b.dataset.residentAction=choice.id;b.dataset.story='';
    b.onclick=()=>{
     if(!there())return;
     try{
      const response=closingSong.talk(person.id,choice.id);
      if(response){error.hidden=true;render(person,response);line.focus({preventScroll:true});}
     }catch{error.hidden=false;error.textContent='这段没存住，原来的试听进度还在。';}
    };
   }
   const s=closingSong.state();
   if(s.stage==='done'&&closingPlayer&&closingSongAtCounter(runtime.snapshot(),person)){
    const play=button('在百货听《'+RECORD_TRACKS[s.ending].name+'》',actions);
    play.dataset.residentAction='closing-song-play';
    play.onclick=async()=>{
     if(!atClosingCounter())return;
     if(closingPlayer.busy()){closingPlayer.stop();return;}
     error.hidden=true;
     const started=await closingPlayer.play(s.ending);
     if(!started&&atClosingCounter()&&!closingPlayer.busy()&&play.isConnected){
      error.hidden=false;error.textContent='唱片没播起来，可以再点一次。';
     }
    };
    actions.prepend(play);
   }
   if(s.stage==='asked'&&s.heard!==3){
    const b=button('和同伴去唱片铺试听',actions);b.dataset.residentAction='closing-song-walk';
    b.onclick=()=>{
     if(!there())return;
     dialog.close();
     if(!recordWalk?.())notice('唱片铺那边暂时走不过去，可以沿河换个近一点的起点。');
    };
   }
  }
  if(person.id==='ximen'&&storyAvailable()&&recordWalk&&runtime.status().recordShopReady){
   const current=()=>dialog.open&&storyAvailable()&&active?.id===person.id&&nearby()?.id===person.id;
   const b=button('唱片铺那张拍点纸条是你留的吗？',actions);b.dataset.residentAction='record-note';
   b.onclick=()=>{
    if(!current())return;
    let score=readRecordRhythm(null);
    try{score=readRecordRhythm(storage.getItem(RECORD_RHYTHM_KEY));}catch{}
    const words=score.train>0?
     '《末班之前》你对上了 '+score.train+'/'+RECORD_BEATS+' 拍。头几下如果觉得挤，不怪你。我把以前车站检票机的声音记了下来，故意留了两个挨着的拍点。':
     score.glow>0?'《河面微光》是 '+score.glow+'/'+RECORD_BEATS+' 拍，你听出来了吧？它比较松。《末班之前》有两处挨得很近，我以前总在那儿抢拍。':
     '是。拍完商店街那条片子，我才发现剪太齐了，人走路又不是每步都正好一样。唱机边有两首，先试《河面微光》，再听《末班之前》哪儿故意挤了一下。';
    render(person,words);line.focus({preventScroll:true});
    const go=button('沿河去唱片铺',actions);go.dataset.residentAction='record-walk';actions.prepend(go);
    go.onclick=()=>{
     if(!current())return;
     dialog.close();
     if(!recordWalk())notice('唱片铺那边暂时走不过去，可以沿河换个近一点的起点。');
    };
   };
  }
  if(person.id==='xiaohua'&&rainStory&&storyAvailable()){
   const current=()=>dialog.open&&storyAvailable()&&active?.id===person.id&&nearby()?.id===person.id;
   for(const item of rainStory.choices(person.id)){
    const b=button(item.ask,actions);b.dataset.residentAction=item.id;b.dataset.story='';
    b.onclick=()=>{
     if(!current())return;
     try{
      const words=rainStory.talk(person.id,item.id);
      if(words){error.hidden=true;render(person,words);line.focus({preventScroll:true});}
     }catch{error.hidden=false;error.textContent='这一段没存住，可以再试一次。';}
    };
   }
   const rain=rainStory.state(),toBench=rain.stage==='done'&&(rain.table??0)<2;
   if(toBench||['asked','outside'].includes(rain.stage)){
    const go=button(toBench?'回茶桌处理衣料':'走到西边茶间街口',actions);go.dataset.residentAction='rain-walk';
    go.onclick=()=>{
     if(!current())return;
     dialog.close();
     if(!rainWalk?.(toBench))notice('茶间那边暂时走不过去，可以从西边的地图入口换条路。');
    };
   }
  }
  if(person.id==='xiaohua'){
   const here=nearby(person.id),note=refreshScoutMemo();
   if(here?.atLookout===true&&!note){
    for(const shot of scoutShotChoices){
     const b=button(shot.ask,actions);b.dataset.scoutShot=shot.id;
     b.onclick=()=>{
      if(!dialog.open||active?.id!==person.id)return;
      try{
       const saved=saveScoutNote(storage,nearby(person.id),shot.id);
       if(saved){render(person,saved.line+' 先留一张取景参考，给我看看画面到哪儿。');line.focus({preventScroll:true});}
      }catch{error.hidden=false;error.textContent='没存住取景便笺，可以再试一次。';}
     };
    }
   }else if(here?.atLookout===true&&note&&!readScoutFrame(storage)){
    const b=button('拍一张取景照',actions);b.dataset.scoutCapture='';actions.prepend(b);
    b.onclick=async()=>{
     const valid=()=>dialog.open&&!doc.hidden&&active?.id==='xiaohua'&&nearby('xiaohua')?.atLookout===true;
     if(scoutCapture||!valid())return;
     const ticket={};scoutCapture=ticket;b.disabled=true;
     try{
      const selected=storage.getItem(SCOUT_NOTE_KEY);
      if(storage.getItem(SCOUT_FRAME_KEY)!==null){error.hidden=false;error.textContent='原来的照片暂时读不了，不会覆盖。';return;}
      const result=await runtime.captureScoutFrame?.(selected);
      if(scoutCapture!==ticket||!valid())return;
      const saved=saveScoutFrame(storage,selected,result?.url);
      if(!saved){error.hidden=false;error.textContent='没拍到。停在小花对面，等画面齐了再拍。';return;}
      paintScoutAlbum(saved);onScoutFrame?.(saved);finishScout();
      render(person,'嗯，脸不在画面里。先把这张收进纪念册，下次回来就知道从哪里取景。');
      line.focus({preventScroll:true});
     }catch{if(scoutCapture===ticket&&valid()){error.hidden=false;error.textContent='这张没存住，原来的取景便笺还在。';}}
     finally{if(scoutCapture===ticket)scoutCapture=null;b.disabled=false;}
    };
   }else if(!readScoutFrame(storage)&&here?.canGuide&&!here.walking&&runtime.startXiaohuaGuide){
    const go=button('跟小花去街角看取景',actions);go.dataset.scoutGuide='';
    go.onclick=()=>{
     if(!dialog.open||active?.id!==person.id||nearby(person.id)?.id!==person.id)return;
     if(runtime.startXiaohuaGuide()){
      scouting=true;dialog.close();notice('小花沿老街往前走。从旁边跟上，别挡在她前面。她停下后再聊。');
     }
    };
   }
  }
  for(const choice of talk.choices)if(!primary.includes(choice))drawTalkChoice(choice);
  for(const choice of wrapUpChoices(wrap,person.id,showWrap)){
   const b=button(choice.ask,actions);b.dataset.story='';b.dataset.residentAction=choice.id;
   b.onclick=()=>{
    if(!dialog.open||!storyAvailable()||active?.id!==person.id||nearby()?.id!==person.id)return;
    try{
     const latest=readWrapUp(storage.getItem(WRAP_UP_KEY));
     const current=rehearsalDebrief(storage);
     const earned=advanceWrapUp(latest,person.id,choice.id,current?.reported===true);
     if(!earned){wrap=latest;render(person);return;}
     storage.setItem(WRAP_UP_KEY,JSON.stringify(earned));
     wrap=earned;error.hidden=true;renderMemo();render(person,choice.reply);
     const next=wrapUpNext(wrap,true);
     if(next&&next!==person.id)actions.querySelector('[data-wrap-next]')?.focus({preventScroll:true});
     else line.focus({preventScroll:true});
    }catch{error.textContent='这张便笺还没存下，可以再试一次。';error.hidden=false;}
   };
  }
  if(wrapNext&&wrapNext.id!==person.id){
   const go=button('去找'+wrapNext.name,actions);go.dataset.wrapNext=wrapNext.id;
   go.onclick=()=>{
    if(!dialog.open||!storyAvailable()||active?.id!==person.id||nearby()?.id!==person.id)return;
    dialog.close();move(wrapNext);
   };
  }
  for(const choice of neighborhood?.residentChoices(person)??[]){
   const b=button(choice.ask,actions);b.dataset.residentAction=choice.id;
   b.onclick=()=>{
    if(active?.id!==person.id||nearby()?.id!==person.id)return;
    try{const reply=choice.run();error.hidden=true;render(person,reply);}
    catch{error.textContent='账本没存下来，请再试一次。';error.hidden=false;}
   };
  }
  const bound=online?.boundRole(person.id);
  if(runtime.followingResident()===person.id){
   button('在这里道别',actions).onclick=()=>{
    if(nearby()?.id!==person.id)return;
    runtime.dismissResident();dialog.close();notice(person.name+'正沿来路往回走。');
   };
  }else if(!bound&&mayFollow(person)){
   button('要不要一起走？',actions).onclick=()=>{
    if(active?.id!==person.id||nearby()?.id!==person.id)return;
    if(runtime.inviteResident(person.id)){dialog.close();notice(person.name+'：'+WALKING_RESIDENTS[person.id]);}
    else{error.textContent='这里暂时走不开，过一会儿再邀请。';error.hidden=false;}
   };
  }
  if(record.ending){
   if(person.id==='xiaohua'&&report?.reported){
    const again=button('再聊聊走位结果',actions);
    again.dataset.residentAction='rehearsal-debrief-recall';
    again.onclick=()=>{
     if(!doc.hidden&&dialog.open&&storyAvailable()&&active?.id===person.id&&nearby()?.id===person.id){
      const current=rehearsalDebrief(storage);
      if(current?.reported){render(person,current.line);line.focus({preventScroll:true});}
     }
    };
   }
   if(typeof openSwatch==='function'){
    const next=button('带同伴去茶间试灯',actions);next.dataset.residentSwatch='';
    next.onclick=()=>{if(active?.id===person.id&&nearby()?.id===person.id){dialog.close();openSwatch();}};
   }
   button('翻开纪念册',actions).onclick=()=>{dialog.close();openBook();};
  }
  if(directions&&storyAvailable()){
   const ask=button('这附近哪里能进去逛？',actions);
   ask.dataset.residentAction='ask-directions';
   ask.onclick=()=>{
    const current=()=>!doc.hidden&&dialog.open&&active?.id===person.id&&nearby()?.id===person.id;
    if(!current())return;
    const tip=directions.suggest();
    render(person,tip?.line??'这里暂时没有能走到的店。你往街上走走，再看看地图吧。');
    line.focus({preventScroll:true});
    if(!tip)return;
    const see=button('看路线 · '+tip.name,actions);see.dataset.residentAction='show-directions';
    actions.prepend(see);
    see.onclick=()=>{
     if(!current())return;
     dialog.close();directions.open(tip.id);
    };
   };
  }
  actions.scrollTop=scroll;line.scrollTop=0;
 }
 function mayFollow(person){
  const here=nearby();
  return here?.id===person.id&&!here.walking&&!here.guiding&&!runtime.followingResident()&&Object.hasOwn(WALKING_RESIDENTS,person.id);
 }
 function message(nearbyAllowed=false){
  const here=nearby(),person=dialog.open?active:nearbyAllowed?here:null;
  if(!person||here?.id!==person.id)return false;
  if(person.visitor){
   const greeted=dialog.open;
   if(!online){if(!dialog.open)open(person);return true;}
   const bound=person.id==='hashira_sanemi'?online.boundRole(person.id):null;
   pauseMovement();closeRoutes();
   if(dialog.open)dialog.close();
   const opened=online.open({speaker:'visitor',person:person.id,role:bound?.value,
    name:person.name,seed:[{reply:person.line}],
    current:()=>nearby(person.id)?.id===person.id,
    scene:()=>person.area+'。你与玩家正在这里面对面聊天。',
    visuals:()=>person.id==='hashira_sanemi'?runtime.residentVisuals?.(person.id)??[]:[],
    performVisual:kind=>runtime.playResidentVisual?.(person.id,kind),
    onClose:()=>runtime.focusResident?.(null),
   });
   if(opened){runtime.focusResident?.(person.id);if(!greeted)runtime.greetResident?.(person.id);}
   return opened;
  }
  if(!online)return false;
  const bound=online.boundRole(person.id);
  const opening=heardResidentOpening(record,person.id);
  if(dialog.open)dialog.close();
  const opened=online.open({speaker:'resident',person:person.id,role:bound?.value,
   name:bound?person.name+' · '+bound.textContent:person.name,persona:neighbors[person.id].persona,seed:bound?[]:opening,
   current:()=>nearby(person.id)?.id===person.id&&online.boundRole(person.id)?.value===bound?.value,
   choices:()=>bound&&mayFollow(person)?[{id:'follow',label:'跟着玩家同行'}]:[],
   enact(choice,words){
    if(choice.id!=='follow'||!mayFollow(person)||!runtime.inviteResident(person.id))return false;
    notice(bound.textContent+'：'+words);return true;
   },
   scene:()=>person.area+'。'+(!record.started?'尚未接下试拍委托。':record.ending?
    '试拍方案已记录：'+neighbors.xiaohua.endings[record.ending].ask:'玩家已确认：'+nightMapNotes(record).join('；')),
   onClose:()=>runtime.focusResident?.(null),
  });
  if(opened)runtime.focusResident?.(person.id);
  return opened;
 }
 function open(person){
  if(!person||dialog.open||doc.querySelector('dialog[open]')||nearby(person.id)?.id!==person.id)return;
  pauseMovement();closeRoutes();scoutCapture=null;active=person;error.hidden=true;
  // Render the first greeting before marking the introduction as heard.
  const here=nearby(person.id);
  const intro=here?.atLookout&&!refreshScoutMemo()?'就这里。别拍脸，我想先知道衣服在镜头里是什么样。你想拍袖口，还是跟着走动的衣摆？':
   person.id==='yeyan'&&here?.sheltered?'在这儿躲一会儿吧。借来的戏服最怕湿，肩章掉了还得赔。对了，我叫叶言。':
   person.visitor?person.line:residentConversation(record,person.id,storyAvailable()).intro;
  if(!person.visitor)try{save(person,'hello');}catch{}
  render(person,intro);actions.scrollTop=0;show();
  runtime.focusResident?.(person.id);runtime.greetResident?.(person.id);line.focus({preventScroll:true});
  return true;
 }
 greet.onclick=()=>{const person=nearby();if(person)open(person);};

 const programmeMeet=()=>runtime.residentRoute('yeyan')?.id??cast.get('yeyan')?.meet.id;
 function programmeProgress(){
  const tailor=runtime.residentRoute('xiaohua')?.id??cast.get('xiaohua')?.meet.id;
  return storyAvailable()?programme?.activity(programmeMeet(),tailor)??null:null;
 }
 function continueProgramme(step){
  const fresh=programmeProgress();if(!fresh||fresh.step!==step||doc.querySelector('dialog[open]'))return false;
  if(step==='album')return programme.openMemo();
  if(step==='meet'||step==='compare'){navigate(cast.get('yeyan'));return true;}
  if(step==='tailor'){navigate(cast.get('xiaohua'));return true;}
  if(!programme.goPhoto(step)){notice('现在走不到那面海报，可以从地图找老街。');return false;}
  return true;
 }
 return {dialog,navigate,message,programmeProgress,continueProgramme,scoutMarker:()=>scoutMarker,greet:id=>open(cast.get(id))===true,done:()=>!!record.ending,refresh(nextFrame){
  frame=nextFrame;
  if(scouting){
   const live=street()&&frame.status.residents?.includes('xiaohua')&&runtime.residentLocations().find(r=>r.id==='xiaohua');
   if(!live||!(live.guiding||live.atLookout))finishScout();
   else {
    scoutMarker=live.p;stopScout.hidden=false;
    const p=frame.view.player,spot=live.scoutStop;
    approach.hidden=!spot||!scoutWalk||p.target===spot.id||Math.hypot(p.x-spot.x,p.z-spot.z)<.55;
   }
  }
  route.hidden=story.hidden=!storyAvailable();
  if(route.hidden||doc.querySelector('#routes').hidden)list.hidden=true;
  const person=street()&&runtime.nearbyResident(frame.view.player,runtime.focusedResident?.()??null);
  greet.hidden=!person;
  if(person){
   const label='和'+person.name+(!person.visitor&&residentConversation(record,person.id,false).known?'聊聊':'打招呼');
   if(greet.textContent!==label)greet.textContent=label;
  }
  if(active&&dialog.open&&person?.id!==active.id)dialog.close();
  closingPlayer?.update();
  const play=actions.querySelector('[data-resident-action="closing-song-play"]');
  if(play){
   const track=RECORD_TRACKS[closingSong.state().ending];
   const label=closingPlayer.busy()?'停止播放 · '+track.name:'在百货听《'+track.name+'》';
   if(play.textContent!==label)play.textContent=label;
   play.disabled=!atClosingCounter();
  }
  doc.body.dataset.residents=(frame.status.residents??[]).join(',');
 }};
}
