import {createRainAudio} from '../../wander/street-rain-audio.mjs';
import {mountStreetCamera} from '../../wander/street-camera.mjs';
import {acceptedCloseKiss} from '../../wander/close-kiss.mjs';
import {comicChoices,comicCue} from '../../wander/comic-rehearsal.mjs';
import {mountRiverDuet} from '../../wander/river-duet-ui.mjs';
import {createCottageSpeechBarrier} from '../../wander/home-scene-facts.mjs';
import {homeSofaLayout,mountHomeSofa} from '../../wander/home-sofa.mjs';
import {mountClearHud} from '../../wander/clear-hud.mjs';
import {mountWinterMemoir} from '../../wander/winter-memoir.mjs';
import {mountWanderMenu,readWanderPrefs,WANDER_PREFS} from '../../wander/wander-menu.mjs';
import {createClosingSong} from '../../wander/closing-song.mjs';
import {postcardLayout,postcardPlan} from '../../wander/postcards.mjs';
import {mountPostcards} from '../../wander/postcards-ui.mjs';
import {BENCH_STORY_NAME,createBenchStory} from '../../wander/bench-story.mjs';
import {RIVER_PHOTO_KEY,SOFA_PHOTO_KEY,riverPortraitFrame,sofaPortraitFrame} from '../../wander/river-portrait.mjs';
import {mountRiverStars} from '../../wander/river-stars-ui.mjs';
import {skipLayout} from '../../wander/river-skips.mjs';
import {mountRiverSkips} from '../../wander/river-skips-ui.mjs';
import {observeProgrammeFrame} from '../../wander/poster-programme.mjs';
import {wallPhotoChoices} from '../../wander/home-wall-photo.mjs';
import {mallLayout,inMall,MALL,MALL_NAME} from '../../wander/mall.mjs';
import {mountMiniMap} from '../../wander/minimap.mjs';
import {atlasArrivalText,atlasPlaces,indoorDirections,memoirPhotoPlace,mountRouteAtlas} from '../../wander/route-atlas.mjs';
import {mountNeighborhood} from '../../wander/neighborhood-ui.mjs';
import {riverBenchLayout} from '../../wander/river-bench.mjs';
import {createRainStory} from '../../wander/weather-story.mjs';
import {mountRainStory} from '../../wander/weather-story-ui.mjs';
import {WEATHER_KEY,readWeather,weatherLabel,nextWeather} from '../../wander/street-weather.mjs';
import {RIVER_JOG,riverJogLayout,mountRiverJog} from '../../wander/river-jog.mjs';
import {mountRiverBench} from '../../wander/river-bench-ui.mjs';
import {southLaneLoop,SOUTH_LANE_WALK} from '../../wander/south-lane-loop.mjs';
import {eastBenchLayout,mountEastBench} from '../../wander/east-bench.mjs';
import {mountStreetFold} from '../../wander/street-fold.mjs';
import {mountBookshopNote} from '../../wander/bookshop-note-ui.mjs';
import {mountEastPicnic} from '../../wander/east-picnic.mjs';
import {eastAvenueLayout,EAST_AVENUE} from '../../wander/east-avenue.mjs';
import {REHEARSAL,rehearsalLayout} from '../../wander/street-rehearsal.mjs';
import {mountStreetRehearsal} from '../../wander/street-rehearsal-ui.mjs';
import {RECORD,recordLayout} from '../../wander/record-shop.mjs';
import {mountRecordShop} from '../../wander/record-shop-ui.mjs';
import {LOST,insideLost,lostLayout} from '../../wander/lost-room.mjs';
import {mountLostRoom} from '../../wander/lost-room-ui.mjs';
import {swatchLayout} from '../../wander/tea-swatch.mjs';
import {mountTeaSwatch} from '../../wander/tea-swatch-ui.mjs';
import {homeMealLayout} from '../../wander/home-meal.mjs';
import {mountHomeMeal} from '../../wander/home-meal-ui.mjs';
import {SHOP,shopLayout} from '../../wander/corner-shop.mjs';
import {mountCornerShop} from '../../wander/corner-shop-ui.mjs';
import {meetupPlaces,meetupComplete} from '../../wander/meetup.mjs';
import {mountMeetup} from '../../wander/meetup-ui.mjs';
import {HOME_LOUNGE,bedroomLayout,canOpenBedroomScene,inBedroom,inHomeLounge} from '../../wander/home-bedroom.mjs';
import {mountBedsideGift} from '../../wander/bedside-gift-ui.mjs';
import {mountBedroom} from '../../wander/home-bedroom-ui.mjs';
import {mountRiverTheatre} from '../../wander/river-theatre-ui.mjs';
import {mountGameConversations} from '../../wander/game-conversations.mjs';
import {readScoutFrame} from '../../wander/scout-frame.mjs';
import {wardrobePortraitChoice} from '../../wander/wardrobe-portrait.mjs';
import {isLookPhotoStorageKey,wardrobeLookPhotoChoices} from '../../wander/wardrobe-looks.mjs';
import {mountUniformColors} from '../../wander/uniform-colors.mjs';
import {withHashiraResidents} from '../../wander/hashira-residents.mjs';
import {withResidents} from '../../wander/residents.mjs';
import {withStreetErrand} from '../../wander/street-errand.mjs';
import {mountStreetErrand} from '../../wander/street-errand-ui.mjs';
import {mountResidents} from '../../wander/residents-ui.mjs';
import {HOME,homeLayout,inHome} from '../../wander/home-room.mjs';
import {mountHomeRoom} from '../../wander/home-room-ui.mjs';
import {tofuPlan} from '../../wander/tofu-postcard.mjs';
import {mountTofuPostcard} from '../../wander/tofu-postcard-ui.mjs';
import {RELAY_CHOICES} from '../../wander/parcel-invite.mjs';
import {orienteerPlan,orienteerLayout} from '../../wander/south-orienteer.mjs';
import {mountOrienteer} from '../../wander/south-orienteer-ui.mjs';
import {relayPlan,relayLayout} from '../../wander/parcel-relay.mjs';
import {mountParcelRelay} from '../../wander/parcel-ui.mjs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mountWander} from '../../wander/runtime.mjs';
import {createLanternWalk} from '../../wander/puzzle.mjs';
import {firstWalk,mountFirstWalkHud,openingPairDeparture} from '../../wander/first-walk.mjs';
import {roleOptions,enactRoleChoice,makeRoleRequests} from '../../wander/role-bridge.mjs';
import {riverLayout} from '../../wander/river-walk.mjs';
import {roamLandmarks,roamOptions,roamReplyFits,enactRoamChoice} from '../../wander/free-roam.mjs';
import {makeWanderVoice} from '../../wander/voice-controls.mjs';
import {mountActivityBoard} from '../../wander/activity-board.mjs';
import {createWanderMemory} from '../../wander/street-memory.mjs';
import {createStreetStory,openingNotes,storyText} from '../../wander/street-story.mjs';
import {MAIL_KEY,MAIL_NOTE_LIMIT,mailPlan,mailState,parseMail,fileMail} from '../../wander/street-mail.mjs';
import {DRINKS,STOP_KEY,stopPlan,stopState,parseStopRecord,redeemStamp,collectDrink,STOP_ROLES,setDrinksDisplay,drinkDisplay,finishVendingSip} from '../../wander/street-stop.mjs';
import {photoPlan,photoLayout,photoState,photoFrame,photoRecord,parsePhoto,PHOTO_KEY} from '../../wander/street-photo.mjs';
import {nextStreetPlan,nextStreetOpportunity,nearNextStreet} from '../../wander/next-street.mjs';
import {handholdStation,handholdState,createHandholdInvitation,createHandLeadInput,HOLD_ALTERNATIVES,WALK_ALTERNATIVES} from '../../wander/handhold.mjs';
import {STATION_KEY,emptyStation,parseStation,stationPlan,stationState,saveStation} from '../../wander/station.mjs';
import {stationOpportunity,stationChoices,stationReplyFits} from '../../wander/station-role.mjs';
import {lightKey,lightLabels,nextLight,savedLight,LIGHT_CLOCK_KEY,readLightClock,phoneLight} from '../../wander/lighting.mjs';
import {TEA_ROOM_KEY,teaRoomPlan,teaRoomState,insideTeaRoom,parseTeaPhoto,installTeaPhoto,teaLocalConversationAllowed,teaConversationFacts} from '../../wander/tea-room.mjs';
import {teaPlayerReady,teaInvitation,teaChoices,teaReplyMatches,enactTeaChoice,confirmTeaArrival} from '../../wander/tea-role.mjs';
import {readTeaSeats,atSeatReady} from '../../wander/tea-seat-motion.mjs';
import {TEA_BOOK,TEAS,TASTING_ACTIONS,mountTeaTasting,parseTeaBook,teaPairTitle,teaOrderResult,writeTeaTasting} from '../../wander/tea-tasting.mjs';
import {EAST_KEY,eastPlan,eastState,eastInvite,eastReplyMatches,eastPartnerArrived,parseEast,saveEast} from '../../wander/east-square.mjs';
import {ARCADE_KEY,ARCADE_ICONS,arcadePlan,arcadeState,readArcade,createArcadePair,arcadeReceipt,ARCADE_SEQUENCE_KEY,arcadeSequenceLength,createArcadeSequence,sequenceReceipt} from '../../wander/arcade.mjs';
import {southPlan} from '../../wander/south-lights.mjs';
import {mountSouthStreet} from '../../wander/south-light-ui.mjs';
import {stickVector,cameraDrive} from '../../wander/touch-drive.mjs';
async function playLocalStreet(){
 
const $=s=>document.querySelector(s),canvas=$('#view'),controls=[...document.querySelectorAll('button')];
controls.forEach(b=>b.disabled=true);
const base=window.location.pathname.startsWith('/assets/wander/')?'/wanderpack/':'./';
const key='wander-lantern-v1';
let lastStage=0;try{lastStage=Number(localStorage.getItem(key)||0);}catch{}
const puzzle=createLanternWalk(lastStage);
const storyKey='wander-pocket-letter-v1';
let save={};try{save=JSON.parse(localStorage.getItem(storyKey)||'{}')||{};}catch{}
let actor='player',running=false,manualLight='amber',phoneClock=false;
try{manualLight=savedLight(localStorage.getItem(lightKey));phoneClock=readLightClock(localStorage.getItem(LIGHT_CLOCK_KEY));}catch{}
let lighting=phoneClock?phoneLight():manualLight;
let streetWeather='dry';
try{streetWeather=readWeather(localStorage.getItem(WEATHER_KEY));}catch{}
const config=await fetch(base+'manifest.json').then(r=>{
 if(!r.ok)throw new Error('没有找到资源包');
 return r.json();
}).then(manifest=>{
 const layout=[postcardLayout,southLaneLoop,eastAvenueLayout,eastBenchLayout,riverLayout,riverBenchLayout,riverJogLayout,skipLayout,homeLayout,bedroomLayout,homeSofaLayout,shopLayout,homeMealLayout,recordLayout,mallLayout]
  .reduce((street,extend)=>extend(street),manifest.layout);
 return [withResidents,withHashiraResidents,withStreetErrand,rehearsalLayout,swatchLayout,lostLayout]
  .reduce((pack,extend)=>extend(pack),{...manifest,layout});
}).catch(e=>{$('#fault').hidden=false;$('#fault').textContent=e.message;return null});
if(config)try{
 const cottageWallBetween=createCottageSpeechBarrier(config.layout);
 const story=createStreetStory(config.layout.nodes,save.progress);
 const photo=photoPlan(config.layout);
 const metro=stationPlan(config),tea=teaRoomPlan(config),teaSeats=readTeaSeats(config.layout);
 const stop=stopPlan(config),mail=mailPlan(config),nextStreet=nextStreetPlan(config),east=eastPlan(config),arcade=arcadePlan(config);
 const handStations={hold:handholdStation(config),walk:handholdStation(config,"walk")},invitation=createHandholdInvitation();
 const nodes=new Map(config.layout.nodes.map(n=>[n.id,n]));
 const roamPlaces=roamLandmarks({...config,layout:{...config.layout,destinations:[
  ...(config.layout.destinations??[]),
  ...(config.layout.mall?[{id:MALL.lobby.id,label:MALL_NAME}]:[]),
  ...(config.layout.riverHome?[{id:'river_hut_reader',label:'河畔小屋'}]:[]),
 ]}});
 let loader=new GLTFLoader();
 loader.setPath(base);
 const native=makeRoleRequests(window.WanderRoleNative);
 let southUI=null,parcelUI=null,orienteerUI=null,tofuUI=null;
 const storefront=tofuPlan(config),parcelPlan=relayPlan(config);
 const course=orienteerPlan(config);
 let duetUI=null,eastBenchUI=null;
 let kissOffer=null;
 const kissWaiting='等同伴自己回答…';
 let requestGeneration=0, awaiting=false, arrival=null, stationPending=null,teaPending=null,teaManualFallback=false;
 let roamTurn=null,meetupUI=null,mealUI=null,recordUI=null,lostUI=null,chatMeetingInvite=null;
 let viewState='ready',handleViewState=null;
 let seatOffer=null,seatTravel=null,seatLine=null,seatManual=false;
 let eastPending=null,eastIntent=false,eastFallback=false,eastRecord=parseEast(null);
 try{eastRecord=parseEast(localStorage.getItem(EAST_KEY));}catch{}
 let sequenceSaved=readArcade(null);
 try{sequenceSaved=readArcade(localStorage.getItem(ARCADE_SEQUENCE_KEY));}catch{}
 let arcadeSaved=readArcade(null),arcadeGame=null,arcadeWait=null,arcadeLocal=false,arcadeIntent=false,lastArcadeVisual='';
 try{arcadeSaved=readArcade(localStorage.getItem(ARCADE_KEY));}catch{}
 let cupInvite=null,cupPlay=null,teaMoment=false;
 const teaMomentKey='wander-shared-tea-v1';
 try{teaMoment=localStorage.getItem(teaMomentKey)==='1';}catch{}
 const session=String(Date.now())+'-'+Math.random().toString(36).slice(2,9);
 const memory=createWanderMemory(session);
 function invalidateCompanion(){
  eastBenchUI?.cancel();
  cancelCloseKissOffer();
  duetUI?.cancel();
  clearRoam();meetupUI?.cancel();mealUI?.cancel();recordUI?.clearInvite();lostUI?.cancelInvite();southUI?.interrupt();parcelUI?.interrupt();requestGeneration++;teaPending=null;stationPending=null;clearSeatPrep();cupInvite=null;cupPlay=null;runtime.cancelTeaCups();
  eastPending=null;runtime.inspectEast();dropArcade();
  if((arrival?.tea||arrival?.east)&&runtime.snapshot().companion.target===arrival.node)runtime.command('companion',{type:'wait'});
  arrival=null;memory.cancelAction();voice.clear();cancelHands(true);
 }
 const speech=$('#roleSpeech'),listen=$('#listenRole'),voiceStatus=$('#voiceStatus');
 const voice=makeWanderVoice(native,session,({available,playing,status})=>{
  listen.hidden=!available;
  listen.textContent=playing?'停止语音':'听这句';
  listen.setAttribute('aria-pressed',String(playing));
  voiceStatus.hidden=!status;voiceStatus.textContent=status;
 });
 function roleNotice(message){speech.hidden=false;speech.textContent=message;}
 function cancelCloseKissOffer(){
  if(!kissOffer)return;
  kissOffer=null;
  // We only own the pending prompt, not any later status or other dialogue.
  if(speech.textContent===kissWaiting){speech.hidden=true;speech.textContent='';}
 }
 const checkpointKey='wander-standing-checkpoint-v1';
 let savedCheckpoint=null,lastCheckpoint='',lastCheckpointProbe=0;
 try{lastCheckpoint=localStorage.getItem(checkpointKey)||'';savedCheckpoint=JSON.parse(lastCheckpoint||'null');}catch{}
 const runtime=await mountWander({THREE,canvas,loader,lightProfile:lighting,weatherProfile:streetWeather,lanternStage:lastStage,arcadeUnlocked:eastRecord.done,savedCheckpoint,manifest:{...config,layout:relayLayout(orienteerLayout(photoLayout(config.layout,photo),course),parcelPlan)},
  onError:({id,error})=>{$('#fault').hidden=false;$('#fault').textContent=id+'：'+error;},
  onViewState:state=>{viewState=state;handleViewState?.(state);},
  onEvent:e=>{
   if(e.type==='tea-cups'){finishCupPlay(e);return;}
   if(e.type==='arrived'&&e.role==='companion'&&roamTurn?.node===e.node){
    const turn=roamTurn;roamTurn=null;stopRoam.hidden=true;
    if(turn.role===select.value&&!document.hidden){
     if(turn.words)voice.offer(turn.role,turn.voiceReceipt);
     roleNotice(turn.name+'到了'+turn.place+'。'+(turn.words?' '+turn.name+'：'+turn.words:''));
    }
    return;
   }
   if(e.type==='arrived'&&e.role==='companion'&&arrival?.node===e.node){
    const line=arrival;arrival=null;
    if(line.east){
     const {view,side}=read();
     if(line.role===select.value&&!document.hidden&&eastPartnerArrived(east,view,eastCtx(side?.index),e)){
      if(line.words)voice.offer(line.role,line.voiceReceipt);
      roleNotice(line.roleName+'已走到另一块牌前。'+(line.words?' '+line.roleName+'：'+line.words:''));
     }
     return;
    }
    if(line.tea){
     const {view,side}=read();
     if(line.role===select.value&&confirmTeaArrival(tea,view,teaContext(side?.index),e)){
      if(line.words)voice.offer(line.role,line.voiceReceipt);
      roleNotice(line.roleName+'已经走到茶桌另一侧。'+(line.words?' '+line.roleName+'：'+line.words:''));
     }
     return;
    }
    memory.observe(e);
    if(line.station&&line.words)voice.offer(line.role,line.voiceReceipt);
    roleNotice((line.words?line.roleName+'：'+line.words+' · ':'')+line.roleName+'已到'+line.label.replace(/^(走到|去|到)/,'').split('，')[0]+'。');
   }
  },
 });
 const select=$('#gameRole'),stopRoam=$('#stopFreeRoam');
 let askCompanion;
 function clearRoam(){
  if(!roamTurn)return;
  const snap=runtime.snapshot();
  if((roamTurn.node&&snap.companion.target===roamTurn.node)||
     (roamTurn.follow&&snap.companionMode==='follow'))runtime.command('companion',{type:'halt'});
  roamTurn=null;stopRoam.hidden=true;
 }
 function canRoam(status){
  return viewState==='ready'&&actor==='player'&&status.ready&&status.loaded.length>0&&status.teaSeat.kind==='idle'&&
   ['idle','unreachable',undefined].includes(status.handStatus)&&!seatTravel&&!arcadeGame&&!document.hidden;
 }
 stopRoam.onclick=()=>{
  if(!roamTurn)return;
  invalidateCompanion();roleNotice('已结束这一段自由探索。');updateHUD();
 };
 listen.onclick=()=>voice.toggle(select.value);
 const remember=$('#rememberStory'),memoryStatus=$('#memoryStatus');
 const action=$('#storyAction'),help=$('#storyHelp'),journal=$('#journal'),book=$('#book'),vending=$('#vending'),envelope=$('#envelope');
 const read=()=>{const view=runtime.snapshot(),stage=puzzle.step(view);return {view,stage,side:story.inspect(view,stage)};};
 const firstStep=({view,stage,side})=>firstWalk(view,stage,side,nodes);
 const {guide,title:guideTitle,move:guideMove,local:guideLocal,explore}=mountFirstWalkHud(document);
 let guideState=null;
 function takeFirstStep(manual=false){
  if(!guideState||book.open||vending.open||envelope.open||document.hidden)return;
  const current=read(),step=firstStep(current);
  if(step?.kind!=='walk'||step.role!==guideState.role||step.node!==guideState.node)return;
  if(step.role==='companion'&&select.value&&!manual){
   askCompanion?.({guideNode:step.node});updateHUD();return;
  }
  stopDrive();showRoutes(false);
  const pair=openingPairDeparture(current.view,current.stage,current.side,nodes,!!select.value&&!manual);
  if(step.role==='companion')invalidateCompanion();
  if(!runtime.command(step.role,{type:'move',node:step.node})){
   roleNotice(step.role==='player'?'这里暂时走不到标记，换个位置再试。':'同伴暂时走不到，先离开狭窄的位置再试。');
  }else if(pair&&step.role==='player'&&step.node===pair.player){
   invalidateCompanion();
   const sent=runtime.command('companion',{type:'move',node:pair.companion});
   roleNotice(sent?'你们一起出发了，到街尾各找半张信纸。':'你先出发。同伴暂时走不过来，到了还可以再试。');
  }
  updateHUD();
 }
 guideMove.onclick=()=>takeFirstStep();
 guideLocal.onclick=()=>takeFirstStep(true);
 const teaContext=chapter=>({chapter,loaded:runtime.status().loaded,visible:!document.hidden});
 const eastCtx=chapter=>{const s=runtime.status();return {chapter,boardNames:s.eastBoards,record:eastRecord,focused:s.eastFocus};};
 const eastView=(p=read())=>runtime.status().teaSeat.site==='eastBench'?null:eastState(east,p.view,eastCtx(p.side?.index));
 const eastRoute=$('#eastRoute'),eastWalk=$('#eastWalk'),eastHelp=$('#eastHelp'),eastRead=$('#eastRead'),eastProof=$('#eastProof');
 const eastAnswer=$('#eastAnswer'),eastError=$('#eastError');
 function eastMove(who,target){
  stopDrive();cancelHands(true);runtime.inspectEast();stopMetroGlance();
  if(who==='companion')invalidateCompanion();
  if(runtime.command(who,{type:'move',node:target.id})){eastIntent=true;showRoutes(false);}
  else roleNotice('现在走不到那里。先往空旷一点的地方走。');
  updateHUD();
 }
 eastRoute.onclick=()=>{
  if(!eastView())return;
  invalidateCompanion();runtime.command('companion',{type:'wait'});eastMove('player',east.entrance);
 };
 eastWalk.onclick=()=>{if(eastView()?.nearSquare)eastMove('player',east.player);};
 async function eastAsk(){
  const p=read(),context=eastCtx(p.side?.index),state=eastView(p);
  if(awaiting||!state?.nearSquare||!state.canAsk)return;
  const role=select.value;
  if(!role||eastFallback){eastMove('companion',east.companion);return;}
  if(!eastInvite(east,p.view,context)){roleNotice('同伴还没走到车站这边。可以先手动请对方跟过来。');eastFallback=true;updateHUD();return;}
  stopDrive();invalidateCompanion();const fresh=read(),offer=eastInvite(east,fresh.view,eastCtx(fresh.side?.index));
  if(!offer)return;
  const g=requestGeneration,roleName=select.selectedOptions[0].textContent;
  eastPending=offer;awaiting=true;roleNotice('等同伴自己决定要不要去看另一块牌。');updateHUD();
  const compact=q=>({node:q.node,x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100});
  try{
   const result=await native.call({type:'choose',role,session,stage:fresh.stage,chapter:fresh.side.index,voiceForeground:true,
    interaction:'east',player:compact(fresh.view.player),companion:compact(fresh.view.companion),
    options:[{id:'wait',label:'先不去'},{id:'eastread',label:'走到东广场第二块牌前'}]});
   const n=read();
   if(g!==requestGeneration||role!==select.value||!eastPending||document.hidden||!eastReplyMatches(offer,east,n.view,eastCtx(n.side?.index)))return;
   const words=typeof result.speech==='string'?result.speech.trim().slice(0,130):'';
   if(result.actionId==='eastread'){
    if(runtime.command('companion',{type:'move',node:offer.node})){
     arrival={east:true,node:offer.node,role,roleName,words,voiceReceipt:result.voiceReceipt};
     roleNotice(roleName+'正在走去另一块牌。');
    }else roleNotice('这次走不过去，没记成到达。');
   }else if(result.actionId==='wait'){
    if(words)voice.offer(role,result.voiceReceipt);
    roleNotice(words?roleName+'：'+words:roleName+'这次先不过去。');
   }else roleNotice('没有收到明确的路线选择。');
  }catch(e){if(g===requestGeneration){eastFallback=true;roleNotice(e.message);}}
  finally{if(eastPending===offer)eastPending=null;awaiting=false;updateHUD();}
 }
 eastHelp.onclick=eastAsk;
 eastRead.onclick=()=>{
  const p=read(),s=eastView(p),ctx=eastCtx(p.side?.index);
  if(!s?.nearSquare||s.done)return;
  const role=s.playerAt&&!(s.clues&1)?'player':s.partnerAt&&!(s.clues&2)?'companion':null;
  if(!role)return;
  if(ctx.focused!==role){stopDrive();runtime.inspectEast(role);updateHUD();return;}
  try{
   const change=saveEast(localStorage,role,east,p.view,ctx);
   if(change){eastRecord=change;runtime.inspectEast();roleNotice(role==='player'?'你在第一块牌上看见了月亮。':'同伴在另一块牌上看见了银杏。');}
  }catch{roleNotice('这段没存下来，可以留在牌前再试。');}
  updateHUD();
 };
 eastProof.onclick=()=>{
  const s=eastView();if(s?.done){showBook('story');return;}
  if(s?.canAnswer){eastError.textContent='';eastAnswer.showModal();}
 };
 $('#eastCancel').onclick=()=>eastAnswer.close();
 for(const btn of eastAnswer.querySelectorAll('[data-answer]'))btn.onclick=()=>{
  const fresh=read(),state=eastView(fresh);
  if(!state?.canAnswer){eastAnswer.close();return;}
  try{
   const change=saveEast(localStorage,btn.dataset.answer,east,fresh.view,eastCtx(fresh.side?.index));
   if(!change){eastError.textContent='这对记号对不上。想想你们各自看到了什么。';return;}
   eastRecord=change;runtime.unlockArcade();eastAnswer.close();roleNotice('认出来了！东广场的明信片已经收进纪念册。');showBook('story');
  }catch{eastError.textContent='这回没有存住，保留两条线索，再试一次。';}
  updateHUD();
 };
 const arcadeRoute=$('#arcadeRoute'),arcadeEnter=$('#arcadeEnter'),arcadeEscort=$('#arcadeEscort'),arcadeExit=$('#arcadeExit');
 const arcadeStart=$('#arcadeStart'),arcadePanel=$('#arcadePanel'),arcadeAsk=$('#arcadeAsk'),arcadePractice=$('#arcadePractice');
 const sequenceStart=document.createElement('button');sequenceStart.id='arcadeSequenceStart';sequenceStart.type='button';
 sequenceStart.textContent='灯序挑战';sequenceStart.hidden=true;arcadeStart.after(sequenceStart);
 const arcadeBack=$('#arcadeBack'),arcadeNext=$('#arcadeNext'),arcadeText=$('#arcadeText');
 const lookLeft=$('#arcadeLookLeft'),lookRight=$('#arcadeLookRight'),lensStatus=$('#arcadeLensStatus');
 let lensLabel=null;
 function lookCabinet(side){
  const v=currentArcade();
  if(!v||!arcView()?.canPlay||document.hidden)return;
  if(v.kind==='sequence'){
   if(side==='right'&&arcadeGame.reveal()){runtime.arcadeFocus('right');updateHUD();}
   return;
  }
  const active=runtime.arcadeFocused();
  runtime.arcadeFocus(side===active?null:side);updateHUD();
 }
 lookLeft.onclick=()=>lookCabinet('left');lookRight.onclick=()=>lookCabinet('right');
 const leftKeys=[...arcadePanel.querySelectorAll('[data-arc-left]')],rightKeys=[...arcadePanel.querySelectorAll('[data-arc-right]')];
 function arcView(p=read()){
  return arcadeState(arcade,p.view,eastRecord.done,runtime.status().loaded,p.side?.index);
 }
 function showArcade(v){
  const frame=v?{kind:v.kind,phase:v.phase,cursor:v.cursor,round:v.round,done:v.done,left:v.pickedLeft,right:v.pickedRight,feedback:v.feedback,leftRow:v.left,rightRow:v.right}:null;
  const key=JSON.stringify(frame);
  if(lastArcadeVisual!==key){lastArcadeVisual=key;runtime.arcadeFrame(frame);}
 }
 function currentArcade(){
  if(!arcadeGame)return null;
  const {left,right,leftRow,rightRow,...v}=arcadeGame.snapshot();
  return {...v,left:leftRow,right:rightRow,pickedLeft:left,pickedRight:right};
 }
 function dropArcade(){
  if(!arcadeGame&&!arcadeWait)return;
  arcadeGame=null;arcadeWait=null;arcadeLocal=false;runtime.arcadeFocus(null);showArcade(null);
 }
 function arcMove(who,dest){
  stopDrive();runtime.inspectEast();stopMetroGlance();invalidateCompanion();
  if(!runtime.command(who,{type:'move',node:dest.id}))roleNotice('这会儿走不过去。先给窄门让一点儿位置。');
  else showRoutes(false);
  updateHUD();
 }
 arcadeRoute.onclick=()=>{
  const s=arcView();if(!s)return;
  arcadeIntent=true;runtime.command('companion',{type:'wait'});arcMove('player',arcade.exitPlayer);
 };
 arcadeEnter.onclick=()=>{
  const s=arcView();if(!s?.unlocked||!s.ready||arcadeGame)return;
  runtime.command('companion',{type:'wait'});arcMove('player',arcade.player);
 };
 arcadeEscort.onclick=()=>{
  const s=arcView();if(!s?.unlocked||!s.ready||!s.playerAt||arcadeGame)return;
  arcMove('companion',arcade.companion);
 };
 arcadeExit.onclick=()=>{
  const s=arcView();if(!s?.unlocked)return;
  if(s.inside)arcMove('player',arcade.exitPlayer);
  else if(s.partnerInside)arcMove('companion',arcade.exitCompanion);
 };
 arcadeStart.onclick=()=>{
  const s=arcView();if(!s?.canPlay||arcadeGame||awaiting||document.hidden)return;
  stopDrive();cancelHands(true);runtime.inspectEast();voice.clear();
  arcadeGame=createArcadePair(Date.now());arcadeLocal=!select.value;
  roleNotice('找出两台屏幕上都有的图案，每人按自己这台对应的键。');updateHUD();
 };
 sequenceStart.onclick=()=>{
  if(!arcView()?.canPlay||arcadeGame||awaiting||document.hidden)return;
  stopDrive();cancelHands(true);runtime.inspectEast();voice.clear();
  arcadeGame=createArcadeSequence(Date.now());arcadeLocal=true;
  runtime.arcadeFocus('left');
  // Keep the controls and existing speech dock from occupying the same screen.
  $('#dismissSpeech').click();updateHUD();
 };
 arcadeBack.onclick=()=>{dropArcade();voice.clear();roleNotice('这局先收起来，之前的纪念票还在。');updateHUD();};
 arcadePractice.onclick=()=>{
  if(!arcadeGame||arcadeLocal||!arcView()?.canPlay)return;
  arcadeLocal=true;arcadeWait=null;roleNotice('现在是自己操作两边，不让角色替你选。');updateHUD();
 };
 function pressArcade(side,idx,token){
  const s=arcView();
  if(!s?.canPlay||!arcadeGame||document.hidden||!arcadeGame.press(side,idx,token))return false;
  updateHUD();return true;
 }
 leftKeys.forEach((b,i)=>b.onclick=()=>pressArcade('left',i));
 rightKeys.forEach((b,i)=>b.onclick=()=>{if(arcadeLocal)pressArcade('right',i);});
 arcadeAsk.onclick=async()=>{
  const game=arcadeGame,v=currentArcade(),s=arcView();
  if(!game||!v||!s?.canPlay||v.done||v.feedback||v.pickedRight!==null||arcadeLocal||awaiting||document.hidden)return;
  const role=select.value;if(!role)return;
  const g=requestGeneration,part=read(),w={game,turn:v.turn,role,g};arcadeWait=w;awaiting=true;voice.clear();updateHUD();
  const compact=q=>({node:q.node,x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100});
  try{
   const r=await native.call({type:'choose',interaction:'arcade',role,session,voiceForeground:true,
    stage:part.stage,chapter:part.side?.index,player:compact(part.view.player),companion:compact(part.view.companion),
    arcade:{round:v.round+1,left:v.left,right:v.right,selected:v.pickedLeft},
    options:[{id:'wait',label:'先不按'},...v.right.map((symbol,i)=>({id:'arc'+i,label:ARCADE_ICONS[symbol]}))]});
   if(arcadeWait!==w||arcadeGame!==game||g!==requestGeneration||select.value!==role||!arcView()?.canPlay||document.hidden)return;
   const speech=typeof r.speech==='string'?r.speech.trim().slice(0,130):'';
   if(r.actionId==='wait'){
    roleNotice(speech||'同伴这轮先不按。你可以等一等，或自己操作两台。');
    if(speech)voice.offer(role,r.voiceReceipt);
   }else if(/^arc[0-2]$/.test(r.actionId)&&pressArcade('right',Number(r.actionId[3]),w.turn)){
    roleNotice((select.selectedOptions[0]?.textContent||'同伴')+'实际按下了右台的「'+ARCADE_ICONS[v.right[Number(r.actionId[3])]]+'」。'+(speech?' '+speech:''));
    if(speech)voice.offer(role,r.voiceReceipt);
   }else roleNotice('没有执行有效的按键，保留这轮。');
  }catch(e){if(arcadeWait===w&&g===requestGeneration)roleNotice(e.message);}
  finally{if(arcadeWait===w)arcadeWait=null;awaiting=false;updateHUD();}
 };
 arcadeNext.onclick=()=>{
  if(!arcadeGame||!arcView()?.canPlay||document.hidden)return;
  const before=arcadeGame.snapshot();if(!before.done&&!arcadeGame.advance())return;
  const v=arcadeGame.snapshot();
  if(v.kind==='sequence'){
   if(v.done){
    try{
     const saved=sequenceReceipt(localStorage,v);
     if(saved){sequenceSaved=saved;dropArcade();roleNotice('灯序挑战完成，成绩已记入纪念册。');showBook('story');}
    }catch{roleNotice('这一局还没存住，点「保存灯序成绩」再试。');}
   }else runtime.arcadeFocus('left');
   updateHUD();return;
  }
  if(v.done){
   try{
    const saved=arcadeReceipt(localStorage,readArcade(localStorage.getItem(ARCADE_KEY)),v);
    if(saved){arcadeSaved=saved;dropArcade();voice.clear();roleNotice(config.layout.cornerShop?'两台灯都亮了。纪念票留在纪念册，也攒了一张暖灯便利店体验券。':'两台灯都亮了。纪念票已放进纪念册。');showBook('story');}
   }catch{roleNotice('这次还没存住，保留结算，点一次再存。');}
  }else roleNotice(before.feedback==='miss'?'再看一眼，两台又换了一排图案。':'第一组灯光接上了，继续找下一组。');
  updateHUD();
 };
 const seatButton=$('#teaSeat'),seatStand=$('#teaStand'),seatDialog=$('#teaSeatConsent');
 const cupButton=$('#teaCup'),cupSelf=$('#teaCupSelf');
 const coldSip=document.createElement('button');coldSip.type='button';coldSip.id='teaColdSip';coldSip.hidden=true;
 cupSelf.after(coldSip);
 coldSip.onclick=()=>{
  if(coldSip.hidden||awaiting||cupPlay||!cupHere()||!runtime.status().vendingSipReady||document.querySelector('dialog[open]'))return;
  stopDrive();
  const id=runtime.beginVendingSip();
  if(id===null){roleNotice('这次没端稳，饮品还留在托盘里。');return;}
  cupPlay={id,kind:'vending',myDrink:stopRecord.myDrink,friendDrink:stopRecord.friendDrink,shared:false};
  voice.clear();roleNotice('你伸手去拿自己的'+DRINKS[stopRecord.myDrink].title+'。');updateHUD();
 };

 const tasting=mountTeaTasting(document,cupButton,$('#bookStory'));
 let teaBook=parseTeaBook(null),lastOwnTea=null;
 try{teaBook=parseTeaBook(localStorage.getItem(TEA_BOOK));}catch{}
 tasting.render(teaBook);runtime.setTableTasting(teaBook.last);
 function cupHere(){
  const {view,stage,side}=read(),status=runtime.status();
  return !document.hidden&&stage===2&&side?.index===4&&status.teaCupReady&&
    status.teaSeat.kind==='seated'&&!status.teaCupBusy?{view,stage,chapter:side.index}:null;
 }
 function playCups(shared,line=null,pair=null){
  if(!cupHere())return false;
  const id=runtime.beginTeaCups(shared,pair);
  if(id===null){roleNotice('这次没能安全端起茶杯。');return false;}
  cupPlay={id,shared,line,tasting:pair};voice.clear();
  roleNotice(shared&&pair?(line?line.name+'选了'+TEAS[pair.companion].name+'，':'')+'你们伸手去端各自的杯子。':shared?'两人正伸手去端各自的杯子。':'你伸手去端自己的茶杯。');
  return true;
 }
 function finishCupPlay(e){
  if(cupPlay?.id!==e.id)return;
  const play=cupPlay,{shared,line}=play;cupPlay=null;
  if(play.kind==='vending'){
   if(!e.completed||document.hidden){
    if(!document.hidden)roleNotice('饮品放回托盘了，先留着下次喝。');
    return;
   }
   const {view,side}=read(),status=runtime.status();
   try{
    const saved=finishVendingSip(localStorage,{play,event:e,view,
     seated:side?.index===4&&status.teaSeat.site==='tea'&&status.teaSeat.kind==='seated',
     loaded:status.loaded.includes(tea?.chunk)});
    if(!saved)return;
    stopRecord=saved;runtime.setVending(saved);
    roleNotice('你喝了一口'+DRINKS[saved.myDrink].title+'。同伴那罐还好好地留在原处。');
   }catch{roleNotice('没能记下这一口，饮品仍保留原样。');}
   return;
  }
  if(!e.completed){if(!document.hidden)roleNotice('先把杯子放回桌上了。');return;}
  let note=shared?'你们一起喝了茶，把杯子放回桌上。':'你喝完茶，把杯子放回桌上。';
  if(shared&&!teaMoment){
   try{localStorage.setItem(teaMomentKey,'1');teaMoment=true;note+='纪念册里留下了这段小事。';}catch{}
  }
  if(play.tasting){
   try{
    const recorded=writeTeaTasting(localStorage,play,e);
    if(recorded){
     teaBook=recorded.book;runtime.setTableTasting(teaBook.last);tasting.render(teaBook);
     note=recorded.added?'新茶谱：'+teaPairTitle(teaBook.last)+'。已放进纪念册。':'又尝了一次 '+teaPairTitle(teaBook.last)+'。';
    }
   }catch{note+=' 这次茶谱没保存，可以再试。';}
  }
  if(line?.role===select.value&&line.words){voice.offer(line.role,line.receipt);note+=' '+line.name+'：'+line.words;}
  roleNotice(note);
 }
 function drinkOwnTea(){
  if(!cupHere()||awaiting||cupPlay||document.querySelector('dialog[open]'))return false;
  const started=playCups(false,null,lastOwnTea?{solo:true,player:lastOwnTea}:null);
  updateHUD();return started;
 }
 cupSelf.onclick=drinkOwnTea;
 function pickOwnTeaDrink(x,y){
  if(!cupHere()||awaiting||cupPlay||actor!=='player'||isMoving()||viewState!=='ready'||
     $('#chrome').classList.contains('clean')||document.querySelector('dialog[open]'))return null;
  return runtime.pickOwnTeaDrink(x,y);
 }
 cupButton.onclick=()=>{
  if(!cupHere()||awaiting||cupPlay)return;
  stopDrive();tasting.open(!!select.value,teaBook);
 };
 tasting.go.onclick=async()=>{
  const scope=cupHere();if(!scope||awaiting||cupPlay)return;
  const pair=tasting.chosen();
  if(!tasting.menu.open||!pair)return;
  tasting.menu.close();lastOwnTea=pair.player;
  const role=select.value;if(!role){playCups(true,null,pair);updateHUD();return;}
  const g=requestGeneration;
  const ticket={role,g,myTea:pair.player};
  cupInvite=ticket;awaiting=true;voice.clear();roleNotice('在等同伴点自己的茶…');updateHUD();
  const place=p=>({node:p.node,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100});
  try{
   const data=await native.call({type:'choose',role,session,stage:scope.stage,chapter:scope.chapter,
    voiceForeground:true,interaction:'tea',teaPhase:'tasting',playerTea:ticket.myTea,
    player:place(scope.view.player),companion:place(scope.view.companion),options:TASTING_ACTIONS});
   if(g!==requestGeneration||select.value!==role||!cupHere()||cupInvite!==ticket)return;
   const words=typeof data.speech==='string'?data.speech.trim().slice(0,130):'',name=select.selectedOptions[0].textContent;
   const order=teaOrderResult(ticket.myTea,data);
   if(order?.kind==='drink')playCups(true,{role,name,words,receipt:data.voiceReceipt},order.pair);
   else if(order?.kind==='declined'){
    if(words)voice.offer(role,data.voiceReceipt);
    roleNotice(words?name+'：'+words:name+'这次先不喝。');
   }else roleNotice('没有收到明确的选茶结果，茶杯还在桌上。');
  }catch(e){if(g===requestGeneration&&cupInvite===ticket)roleNotice(e.message);}
  finally{if(cupInvite===ticket)cupInvite=null;awaiting=false;updateHUD();}
 };
 function clearSeatPrep(){
  seatOffer=null;seatLine=null;
  if(seatDialog?.open)seatDialog.close();
  if(seatTravel&&teaSeats){
   const v=runtime.snapshot();
   for(const who of ['player','companion'])
    if(v[who].target===teaSeats[who].ready.id)runtime.command(who,{type:'wait'});
  }
  seatTravel=null;
 }
 function seatOfferHere(){
  const {view,stage,side}=read(),status=runtime.status();
  const t=teaRoomState(tea,view,teaContext(side?.index));
  return !document.hidden&&stage===2&&teaSeats&&status.teaSeatOK&&status.teaSeat.kind==='idle'&&t?.ready&&t.player&&t.partner?{view,stage,chapter:side.index}:null;
 }
 function startSeatPrep(line=null){
  if(!seatOfferHere())return false;
  seatOffer=null;seatLine=line;seatTravel={step:'player'};
  if(runtime.command('player',{type:'move',node:teaSeats.player.ready.id})){
   roleNotice('先分别走到两张坐垫旁。');return true;
  }
  clearSeatPrep();roleNotice('现在走不到坐垫旁。');return false;
 }
 async function requestSeat(){
  if(awaiting||seatTravel||!seatOfferHere())return;
  stopDrive();showRoutes(false);invalidateCompanion();runtime.leaveTeaFocus?.();
  const scope=seatOfferHere();if(!scope)return;
  const role=select.value,g=requestGeneration;
  if(!role||seatManual){seatOffer={manual:true};seatDialog.showModal();return;}
  seatOffer={manual:false};awaiting=true;seatButton.disabled=true;
  roleNotice('在等同伴自己决定想不想坐一会儿…');
  const place=p=>({node:p.node,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100});
  try{
   const result=await native.call({type:'choose',role,session,stage:scope.stage,chapter:scope.chapter,
    voiceForeground:true,interaction:'tea',teaPhase:'seat',player:place(scope.view.player),companion:place(scope.view.companion),
    options:[{id:'wait',label:'先不坐'},{id:'teaseat',label:'在茶桌另一边坐一会儿'}]});
   if(g!==requestGeneration||select.value!==role||!seatOfferHere()||!seatOffer)return;
   const words=typeof result.speech==='string'?result.speech.trim().slice(0,130):'';
   const roleName=select.selectedOptions[0].textContent;
   if(result.actionId==='teaseat'){
    startSeatPrep({role,roleName,words,voiceReceipt:result.voiceReceipt});
   }else if(result.actionId==='wait'){
    if(words)voice.offer(role,result.voiceReceipt);
    roleNotice(words?roleName+'：'+words:roleName+'这次先不坐。');
   }else roleNotice('没有收到明确的入座选择。');
  }catch(e){if(g===requestGeneration){seatManual=true;roleNotice(e.message);}}
  finally{if(g===requestGeneration)seatOffer=null;awaiting=false;updateHUD();}
 }
 seatButton.onclick=requestSeat;
 seatStand.onclick=()=>{seatLine=null;voice.clear();runtime.leaveTeaSeats();updateHUD();};
 $('#teaSeatYes').onclick=()=>{seatDialog.close();if(seatOffer?.manual)startSeatPrep();updateHUD();};
 $('#teaSeatNo').onclick=()=>{clearSeatPrep();roleNotice('这次先不坐。');updateHUD();};
 seatDialog.addEventListener('cancel',()=>{seatOffer=null;});
 async function askTea(offer,view,stage,chapter){
  invalidateCompanion();awaiting=true;
  const revision=requestGeneration,role=select.value,roleName=select.selectedOptions[0].textContent;
  teaPending=offer;teaManualFallback=false;
  const compact=p=>({node:p.node,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100});
  roleNotice('在等同伴自己决定要不要来…');
  try{
   const result=await native.call({type:'choose',role,session,stage,chapter,voiceForeground:true,
    interaction:'tea',teaPhase:'visit',player:compact(view.player),companion:compact(view.companion),
    options:teaChoices(offer).map(({id,label})=>({id,label}))});
   if(revision!==requestGeneration||role!==select.value)return;
   const fresh=read();
   if(fresh.stage!==stage||!teaReplyMatches(offer,tea,fresh.view,teaContext(fresh.side?.index))){
    roleNotice('茶间情况变了，没执行之前的邀请。');return;
   }
   const accepted=enactTeaChoice(runtime,offer,result);
   if(!accepted){roleNotice('当前地图没有接受这个行动。');return;}
   const words=typeof result.speech==='string'?result.speech.trim().slice(0,130):'';
   if(accepted.node){
    arrival={node:accepted.node,role,roleName,words,voiceReceipt:result.voiceReceipt,tea:true};
    roleNotice(roleName+'决定过来，正在往茶间走。');
   }else{
    if(words)voice.offer(role,result.voiceReceipt);
    roleNotice(words?roleName+'：'+words:roleName+'先在原处等一会儿。');
   }
  }catch(e){if(revision===requestGeneration){teaManualFallback=true;roleNotice(e.message);}}
  finally{awaiting=false;if(teaPending===offer)teaPending=null;updateHUD();}
 }
 const handWalk=$('#holdWalk'),handAction=$('#holdAction'),strollWalk=$('#strollWalk'),strollAction=$('#strollAction'),
   handStatus=$('#handStatus'),consent=$('#holdConsent');
 const leadHands=document.createElement('button');leadHands.type='button';leadHands.id='companionLeads';
 leadHands.textContent='请同伴牵我走';leadHands.hidden=true;$('#follow').after(leadHands);
 $('#follow').textContent='牵手，我来带路';
 const handLeadInput=createHandLeadInput();
 let handNote='',localOffer=null,pendingIntent=null,pendingLane=null,pendingLeader='player',lastOutcome=null;
 function hands(v,chapter,s=runtime.status(),intent='hold'){
  return handholdState(handStations[intent],v,chapter,s.loaded,intent==='walk'?s.walkRigReady:s.handRigReady);
 }
 function cancelHands(hard=false){
  invitation.cancel();localOffer=null;pendingIntent=null;pendingLane=null;handNote='';
  if(consent.open)consent.close();
  runtime.releaseHands(hard);
 }
 function showHandNote(text){handNote=text;handStatus.hidden=!text;handStatus.textContent=text;}
 function approachHands(intent){
  const {view,side}=read(),status=runtime.status(),s=hands(view,side?.index,status,intent);
  if(!s?.nearby||!(intent==='walk'?status.walkRigReady:status.handRigReady))return;
  stopDrive();cancelHands(true);mailIntent=false;stopIntent=false;
  const whose=s.player?'companion':'player';
  if(whose==='companion')invalidateCompanion();
  if(!runtime.command(whose,{type:'move',node:handStations[intent][whose].id}))showHandNote('这会儿走不到并排的位置。');
  showRoutes(false);updateHUD();
 }
 handWalk.onclick=()=>approachHands('hold');
 strollWalk.onclick=()=>approachHands('walk');
 function confirmHands(token,mode,role,choice,intent){
  const {view,side}=read();
  const lane=pendingLane,leader=pendingLeader;
  const outcome=invitation.settle(token,{mode,role,action:choice,intent,
   ready:!document.hidden&&(lane?runtime.localHandStartMatches(lane):!!hands(view,side?.index,runtime.status(),intent)?.ready)});
  if(outcome!=='stale'){pendingIntent=null;pendingLane=null;}
  if(outcome==='accept'){
   if(runtime.beginHands(intent,lane,intent==='walk'?leader:null))showHandNote(lane?'正在各自走到并肩的位置…':intent==='walk'?'先牵好，再慢慢走…':'两人正在靠近手掌…');
   else showHandNote('这次没能牵到手。');
  }else if(outcome==='decline'){
   showHandNote(mode==='role'?(intent==='walk'?'同伴这次不想牵手散步。':'同伴这次不想牵手。'):'这次先不牵手。');
  }else if(outcome==='invalid')showHandNote('这次没有收到明确回应。');
  updateHUD();
  return outcome;
 }
 function finishLocal(yes){
  const token=localOffer,intent=pendingIntent;localOffer=null;consent.close();
  if(token!==null)confirmHands(token,'local','',yes?(intent==='walk'?'walkhands':'holdhands'):'wait',intent);
 }
 $('#holdAccept').onclick=()=>finishLocal(true);
 $('#holdDecline').onclick=()=>finishLocal(false);
 consent.addEventListener('cancel',()=>{localOffer=null;pendingIntent=null;pendingLane=null;invitation.cancel();updateHUD();});
 async function inviteHands(intent,lane=null,leader='player'){
  const status=runtime.status(),phase=status.handStatus;
  if(invitation.pending()||['held','positioning','aligning','walking'].includes(phase)){cancelHands(false);updateHUD();return;}
  const {view,stage,side}=read();
  if(awaiting||!(lane?runtime.localHandStartMatches(lane):hands(view,side?.index,status,intent)?.ready))return;
  if(leader==='companion'&&(!window.WanderRoleNative||!select.value))return;
  stopDrive();showRoutes(false);invalidateCompanion();pendingIntent=intent;pendingLane=lane;pendingLeader=leader;
  const role=select.value;
  if(!window.WanderRoleNative||!role){
   localOffer=invitation.issue('local','',intent);
   $('#holdTitle').textContent=intent==='walk'?'要牵着手，由你带路吗？':'要并肩牵一会儿手吗？';
   $('#holdText').textContent=intent==='walk'?'双方确认后，你用摇杆带路。松开摇杆会一起停下，点「松手」才结束。':'由你分别操控两个人。走开时会松手。';
   consent.showModal();updateHUD();return;
  }
  const token=invitation.issue('role',role,intent),revision=requestGeneration;
  awaiting=true;
  showHandNote('在等同伴自己决定…');updateHUD();
  const compact=p=>({node:p.node,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100});
  try{
   const result=await native.call({type:'choose',interaction:intent==='walk'?'handwalk':'handhold',role,session,stage,chapter:side?.index??-1,
     ...(intent==='walk'?{handLeader:leader}:{}),player:compact(view.player),companion:compact(view.companion),options:intent==='walk'?WALK_ALTERNATIVES:HOLD_ALTERNATIVES});
   if(revision!==requestGeneration||role!==select.value)return;
   const outcome=confirmHands(token,'role',role,result.actionId,intent);
   if(outcome!=='accept'&&outcome!=='decline')return;
   const words=typeof result.speech==='string'?result.speech.trim().slice(0,130):'';
   if(words){roleNotice(select.selectedOptions[0].textContent+'：'+words);voice.offer(role,result.voiceReceipt);}
  }catch(e){
   if(revision===requestGeneration&&invitation.pending()==='role'){invitation.cancel();pendingIntent=null;pendingLane=null;showHandNote(e.message);}
  }finally{awaiting=false;updateHUD();}
 }
 handAction.onclick=()=>inviteHands('hold');
 strollAction.onclick=()=>inviteHands('walk');

 const companionUrl=config.actors.companion.url;
 const body=companionUrl==='models/companion.glb'?'万叶':companionUrl==='avatars/sanemi.glb'?'不死川实弥':'';
 const aliases=body==='万叶'?['万叶','枫原万叶','萬葉','楓原萬葉']:body==='不死川实弥'?
  ['不死川实弥','不死川实彌','不死川実弥','不死川實彌','实弥']:[];
 const bodyKey='wander-role-for-body-v1:'+companionUrl;
 if(window.WanderRoleNative){
  select.hidden=false;
  select.append(new Option(body?'绑定'+body+'的 App 角色':'选择同行角色',''));
  native.call({type:'roster'}).then(data=>{
   const matching=[];
   for(const role of (data.roles||[]).slice(0,80)){
    if(typeof role.id!=='string'||!role.id||typeof role.name!=='string')continue;
    const opt=document.createElement('option');opt.value=role.id;opt.textContent=role.name.slice(0,80);select.append(opt);
    if(aliases.includes(role.name.trim()))matching.push(role.id);
   }
   if(data.defaultRole){
    const option=[...select.options].find(o=>o.value===data.defaultRole);
    if(option){option.dataset.builtin='true';select.value=option.value;select.disabled=true;return;}
   }
   let bound=null;try{bound=localStorage.getItem(bodyKey);}catch{}
   if(bound!==null){if([...select.options].some(o=>o.value===bound))select.value=bound;}
   else if([...select.options].some(o=>o.value===data.suggestedRole))select.value=data.suggestedRole;
   else if(matching.length===1)select.value=matching[0];

   if(data.meetingInvitation){
    chatMeetingInvite=data.meetingInvitation;
    meetupUI?.showInvitation(chatMeetingInvite);
   }else if(data.meetingInvitationUnavailable)roleNotice('这份见面邀请已处理、已失效，或原角色不可用。');
   else if(select.options.length===1)roleNotice('还没有可供选择的应用角色。');
  }).catch(e=>roleNotice(e.message));
  select.onchange=()=>{
   runtime.stopGreeting();portraitEpoch++;
   try{localStorage.setItem(bodyKey,select.value);}catch{}

   invalidateCompanion();seatManual=false;eastFallback=false;if(runtime.status().teaSeat.kind!=='idle')runtime.leaveTeaSeats();teaManualFallback=false;speech.hidden=true;speech.textContent='';
   if(!remember.disabled){memory.clear();remember.hidden=true;memoryStatus.hidden=true;}
  };
  askCompanion=async({guideNode=null}={})=>{
   if(awaiting||seatTravel||runtime.status().teaSeat.kind!=='idle'||!select.value)return;
   const {view,stage,side}=read(),chapter=side?.index??null;
   if(guideNode){
    const step=firstStep({view,stage,side});
    if(step?.kind!=='walk'||step.role!=='companion'||step.node!==guideNode)return;
   }
   const ctx=teaContext(chapter),localTea=teaRoomState(tea,view,ctx);
   if(stage===2&&localTea?.indoors){
    const offer=teaInvitation(tea,view,ctx);
    if(!offer){roleNotice(!localTea.ready?'等茶间加载好再问。':!localTea.player?'先在相框旁停好，再邀请同伴。':
     localTea.partner?'同伴已在茶桌旁，不用再邀请。':'同伴正在走，等这段结束再问。');return;}
    await askTea(offer,view,stage,chapter);return;
   }
   const metroHere=stage===2?metroView({view,side}):null;
   const metroOffer=stationOpportunity(metro,view,metroHere);
   if(metroHere?.near&&!metroOffer){
    roleNotice(!metroHere.ready?'站厅还在加载，等一下再问同伴。':
      metroHere.done?'西口的车票已经收好了，可以一起自由走走。':
      '同伴已经到位或正在走。不用再问一次，等到标记再继续。');
    return;
   }
   invalidateCompanion();awaiting=true;
   const revision=++requestGeneration, role=select.value, roleName=select.selectedOptions[0].textContent;
   const byStop=nearStop(view,chapter);
   const byMail=nearMail(view,chapter);
   const mailTarget=byMail?.player&&!byMail.partner&&!byMail.filed?mail.partner.id:null;
   const stopTarget=byStop?.player&&byStop.hasStamp&&!byStop.partner?stop.partner.id:null;
   const nextTarget=nextStreetOpportunity(nextStreet,view,chapter)?nextStreet.meeting.id:null;
   const ticket=metroOffer?{offer:metroOffer,origin:view.player}:null;
   stationPending=ticket;
   let offered=metroOffer?stationChoices(metroOffer):roleOptions(stage,config.layout.nodes,config.layout.destinations||[],
    chapter===4&&!photo&&!stopTarget&&!mailTarget&&!nextTarget?null:chapter,stopTarget,mailTarget,nextTarget);
   if(guideNode){
    // Keep declining possible, and never offer the player's occupied lamp.
    const candidate=offered.find(x=>x.node===guideNode)||
      (stage===1&&guideNode==='n12'?{id:'gate',node:guideNode,label:'走到鸟居路边与玩家会合'}:null);
    if(!candidate){awaiting=false;return;}
    offered=[{id:'wait',label:'暂时原地等待'},candidate];
   }
   const compact=p=>({node:p.node,x:Math.round(p.x*10)/10,z:Math.round(p.z*10)/10});
   try{
    const result=await native.call({type:'choose',role,session,stage,chapter,voiceForeground:!!metroOffer&&!document.hidden,
     ...(metroOffer?{interaction:'station',stationPhase:metroOffer.phase}:{}),player:compact(view.player),companion:compact(view.companion),options:offered.map(({id,label})=>({id,label}))});
    if(revision!==requestGeneration||role!==select.value)return;
    const fresh=read();
    if(metroOffer){
     const current=stationOpportunity(metro,fresh.view,metroView(fresh));
     if(!stationReplyFits(ticket,fresh.view,current,!document.hidden)){
      roleNotice('站里情况变了，没让同伴走旧路线。');return;
     }
    }
    const freshMail=!metroOffer&&mailTarget?nearMail(fresh.view,chapter):null;
    const activeGuide=guideNode?firstStep(fresh):null;
    if(stage!==fresh.stage||chapter!==(fresh.side?.index??null)||
      (guideNode&&(document.hidden||activeGuide?.kind!=='walk'||activeGuide.role!=='companion'||activeGuide.node!==guideNode))||
      (!metroOffer&&mailTarget&&(!freshMail?.player||freshMail.partner||freshMail.filed))||
      (!metroOffer&&stopTarget&&!nearStop(fresh.view,chapter)?.player)||
      (!metroOffer&&nextTarget&&!mailTarget&&!stopTarget&&!nextStreetOpportunity(nextStreet,fresh.view,chapter))){roleNotice('现在的位置或进度变了，请让角色重选下一步。');return;}
    if(stationPending===ticket)stationPending=null;
    const accepted=enactRoleChoice(runtime,result,offered);
    if(!accepted){roleNotice('角色的动作没被当前地图接受，没有替他执行。');return;}
    const words=typeof result.speech==='string'?result.speech.trim().slice(0,130):'';
    const stationWalking=!!metroOffer&&!!accepted.node;
    if(words&&!stationWalking)voice.offer(role,result.voiceReceipt);
    if(accepted.node){
     arrival={node:accepted.node,label:accepted.label,roleName,words,station:stationWalking,role,voiceReceipt:result.voiceReceipt};
     if(!metroOffer)memory.track({chapter,stage,role,node:accepted.node,action:accepted.id,receipt:result.receipt});
    }
    roleNotice((words&&!stationWalking?roleName+'：'+words+' · ':'')+(accepted.node?roleName+'已选路线，正在前往':accepted.label));
   }catch(e){if(revision===requestGeneration)roleNotice(e.message);}
   finally{awaiting=false;if(stationPending===ticket)stationPending=null;}
  };
 }
 // Older packs have no extension controls. New destinations are declared
 // by the local map and must refer to nodes verified by the game.
 const ids=new Set(config.layout.nodes.map(n=>n.id));
 const places=new Map(metro?[[metro.entrance.id,'地铁西口外']]:[]);
 for(const r of config.residentPlan??[])places.set(r.meet.id,r.area+' · '+r.name);
 const routeButtons=$('.routeButtons');
 if(Array.isArray(config.layout.destinations)&&routeButtons){
  const listed=config.layout.destinations.filter(p=>p?.id!==SOUTH_LANE_WALK.id&&p?.id!==EAST_AVENUE.id).slice(0,config.layout.riverWalk?5:4);
  if(config.layout.southRearLoop)listed.push(SOUTH_LANE_WALK);
  if(config.layout.eastAvenue)listed.push(EAST_AVENUE);
  for(const item of listed){
   if(!item||typeof item.label!=='string'||item.label.trim().length===0||item.label.length>12||!ids.has(item.id)||places.has(item.id))continue;
   places.set(item.id,item.label.trim());
   const b=document.createElement('button');
   b.textContent=item.label.trim();
   b.dataset.node=item.id;
   routeButtons.append(b);
   controls.push(b);
  }
 }
 controls.forEach(b=>b.disabled=false);

 const storySaveError=document.createElement('p');
 storySaveError.className='hint';
 storySaveError.setAttribute('role','status');
 storySaveError.hidden=true;
 action.closest('#firstGuide').append(storySaveError);
 action.onclick=event=>{
  if(document.hidden){event.preventDefault();return;}
  const {view,stage}=read();
  const failedSave="这一步没能保存，线索和进度都还在原处，可以再试一次。";
  let next;
  try{next=story.advance(view,stage,record=>localStorage.setItem(storyKey,JSON.stringify(record)));}
  catch{
   event.preventDefault();
   storySaveError.textContent=failedSave;storySaveError.hidden=false;
   return;
  }
  if(!next){event.preventDefault();return;}
  storySaveError.hidden=true;
  // Return to the street to reveal the new clue or open the completed book;
  // otherwise the task dialog's backdrop covers the story text.
  const taskDialog=$('#wanderTasks');
  if(taskDialog?.open)taskDialog.close();
  $('#storyLine').hidden=false;$('#storyLine').textContent=storyText[next.index-1];
  if(next.index===4){
   if(memory.settle({index:next.index,saved:true,view,role:select.value})){
    remember.hidden=false;remember.textContent='让'+select.selectedOptions[0].textContent+'记住这一页';
   }
   stopDrive();journal.hidden=false;showBook('story');
  }
  updateHUD();
 };
 help.onclick=()=>{
  const {side}=read();
  if(!side?.needsPartner)return;
  invalidateCompanion();
  if(!runtime.command('companion',{type:'move',node:side.partnerNode}))roleNotice('同伴现在走不到那个落脚点。');
 };
 const photoAction=$('#photoAction'),photoHelp=$('#photoHelp'),photoRoute=$('#photoRoute');
 const teaRoute=$('#teaRoute'),teaHelp=$('#teaHelp'),teaSet=$('#teaSet'),teaExit=$('#teaExit'),teaLook=$('#teaLook'),teaMessage=$('#teaMessage');
 teaRoute.textContent='去茶间配杯茶';
 const photoPanel=$('#bookPhoto'),photoImage=$('#photoImage'),showPhoto=$('#showPhoto'),showStory=$('#showStory');
 const stopAction=$('#stopAction'),stopHelp=$('#stopHelp'),stopRoute=$('#stopRoute'),stopPanel=$('#bookStop'),showStop=$('#showStop');
 const myDrink=$('#myDrink'),friendDrink=$('#friendDrink'),tradeStatus=$('#tradeStatus');
 const mailAction=$('#mailAction'),mailHelp=$('#mailHelp'),mailRoute=$('#mailRoute'),mailNote=$('#mailNote');
 const mailPanel=$('#bookMail'),showMail=$('#showMail'),mailImage=$('#mailImage'),mailNotice=$('#mailNotice');
 let photoUrl=null,album=null,shooting=false,stopIntent=false,stopRecord=null;
 let riverPhoto=null,riverPhotoUrl=null,portraitBusy=false,portraitEpoch=0,portraitReady=null;
 let sofaPhoto=null,sofaPhotoUrl=null;
 const benchStory=config.layout.riverBenchSeats&&config.residentPlan?.some(p=>p.id==='yeyan')&&
  config.residentPlan.some(p=>p.id==='ximen'&&p.zone==='mall')?
  createBenchStory(localStorage):null;
 const riverShutter=document.createElement('button'),showRiverPhoto=document.createElement('button');
 const benchStoryShutter=document.createElement('button');
 Object.assign(benchStoryShutter,{type:'button',id:'benchStoryShutter',textContent:'给叶言拍一张',hidden:true});
 $('.chapterControls').append(benchStoryShutter);
 Object.assign(riverShutter,{type:'button',id:'riverPortrait',textContent:'拍一张河畔合影',hidden:true});
 Object.assign(showRiverPhoto,{type:'button',id:'showRiverPhoto',textContent:'看河畔合影',hidden:true});
 $('.chapterControls').append(riverShutter);showPhoto.after(showRiverPhoto);
 const showSofaPhoto=document.createElement('button');
 Object.assign(showSofaPhoto,{type:'button',id:'showSofaPhoto',textContent:'看客厅合影',hidden:true});
 showRiverPhoto.after(showSofaPhoto);
 try{riverPhoto=parsePhoto(localStorage.getItem(RIVER_PHOTO_KEY));}catch{}
 try{sofaPhoto=parsePhoto(localStorage.getItem(SOFA_PHOTO_KEY));}catch{}

 let mailIntent=false,mailRecord=null,mailUrl=null;
 let teaUrl=null,teaRecord=null;
 mailNote.maxLength=MAIL_NOTE_LIMIT;
 try{mailRecord=parseMail(localStorage.getItem(MAIL_KEY));}catch{}
 const jpegUrl=jpeg=>URL.createObjectURL(new Blob([Uint8Array.from(atob(jpeg),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
 function nearMail(view,chapter){
  return mailState(mail,view,{chapter,album,record:mailRecord,loaded:runtime.status().loaded});
 }
 function moveToMail(who){
  stopDrive();stopIntent=false;mailIntent=true;
  if(who==='companion')invalidateCompanion();
  const target=who==='player'?mail.player.id:mail.partner.id;
  if(runtime.command(who,{type:'move',node:target}))showRoutes(false);
  else roleNotice('现在走不到老屋门前。');
  updateHUD();
 }
 mailRoute.onclick=()=>{
  const {view,side}=read();if(nearMail(view,side?.index))moveToMail(actor);
 };
 mailHelp.onclick=()=>{
  const {view,side}=read(),state=nearMail(view,side?.index);
  if(state?.player&&!state.partner&&!state.filed)moveToMail('companion');
 };
 mailAction.onclick=()=>{
  stopDrive();showRoutes(false);
  const {view,side}=read(),state=nearMail(view,side?.index);
  if(state?.filed&&state.nearby){showBook('mail');return;}
  if(!state?.canFile||book.open||vending.open||envelope.open||shooting)return;
  mailNotice.hidden=true;envelope.showModal();
 };
 $('#leaveEnvelope').onclick=()=>envelope.close();
 $('#fileEnvelope').onclick=()=>{
  if(!envelope.open)return;
  const {view,side}=read();
  mailNotice.hidden=false;
  try{
   const result=fileMail({storage:localStorage,plan:mail,view,chapter:side?.index,album,
    loaded:runtime.status().loaded,note:mailNote.value});
   if(!result.record){mailNotice.textContent='请两个人一起在信箱旁停好。';return;}
   mailRecord=result.record;mailIntent=false;envelope.close();mailNote.value='';updateHUD();showBook('mail');
  }catch{mailNotice.textContent='刚才没存住，照片和便笺都还在，可以再试一次。';}
 };
 try{album=parsePhoto(localStorage.getItem(PHOTO_KEY));}catch{}
 try{teaRecord=parseTeaPhoto(localStorage.getItem(TEA_ROOM_KEY));}catch{}
 function showTeaFrame(){
  if(!tea||!teaRecord)return;
  try{
   const url=jpegUrl(teaRecord.jpeg);
   if(runtime.setTeaPicture(url)){
    if(teaUrl)URL.revokeObjectURL(teaUrl);
    teaUrl=url;
   }else URL.revokeObjectURL(url);
  }catch{roleNotice('这张照片没能显示在相框里。');}
 }
 showTeaFrame();
 function sendToTea(who,leave=false){
  const {view,side}=read();
  if(!teaRoomState(tea,view,{chapter:side?.index}))return;
  stopDrive();if(seatTravel||seatOffer)invalidateCompanion();
  if(who==='companion')invalidateCompanion();
  const target=leave?(who==='companion'?tea.partnerExit:tea.exit):(who==='companion'?tea.partner:tea.player);
  if(runtime.command(who,{type:'move',node:target.id}))showRoutes(false);
  else roleNotice('现在走不到那里，先沿原路挪到门旁。');
  updateHUD();
 }
 teaRoute.onclick=()=>{swatchUI?.pause();sendToTea('player');};
 teaHelp.onclick=()=>{
  const {view,side}=read(),s=teaRoomState(tea,view,{chapter:side?.index});
  if(s?.player&&!s.partner)sendToTea('companion');
 };
 teaExit.onclick=()=>{
  const {view,side}=read(),s=teaRoomState(tea,view,{chapter:side?.index});
  if(!s?.near)return;
  if(s.indoors)sendToTea('player',true);
  else if(insideTeaRoom(tea.interior,view.companion))sendToTea('companion',true);
 };
 teaLook.onclick=()=>{stopDrive();runtime.inspectTeaFrame();updateHUD();};
 teaSet.onclick=()=>{
  const {view,side}=read();const status=runtime.status();
  if(document.hidden||book.open||vending.open||envelope.open||consent.open||shooting)return;
  try{
   const record=installTeaPhoto({storage:localStorage,plan:tea,view,chapter:side?.index,loaded:status.loaded,album,frameReady:status.teaFrameReady});
   if(!record)return;
   teaRecord=record;teaMessage.hidden=true;showTeaFrame();updateHUD();
  }catch{teaMessage.hidden=false;teaMessage.textContent='这次没有存住，原相框和纪念册的照片都没改。';}
 };
 try{stopRecord=parseStopRecord(localStorage.getItem(STOP_KEY));}catch{}
 runtime.setVending(stopRecord);
 const tableAction=document.createElement('button');tableAction.type='button';tableAction.hidden=true;
 tableAction.id='arrangeDrinks';tableAction.setAttribute('aria-haspopup','dialog');
 const takeToRoom=document.createElement('button');takeToRoom.type='button';takeToRoom.hidden=true;
 takeToRoom.textContent='带去茶间';
 $('#teaLook').after(tableAction);$('#showStop').after(takeToRoom);
 const heldForTable=()=>stopRecord?.version===2&&stopRecord.picked===3;
 const placedDrinks=()=>drinkDisplay(stopRecord);
 const displayLabel={table:'木桌',cabinet:'相框旁小柜'};
 const teaDisplayName=()=>displayLabel[placedDrinks()]??'';
 const placement=document.createElement('dialog');placement.id='teaPlacement';
 placement.innerHTML='<small>西边茶间 · 摆放饮品</small><h2>想把两罐留在哪里？</h2><p id="placementCurrent" aria-live="polite"></p><div class="bookNav"><button type="button" id="placeTable">木桌</button><button type="button" id="placeCabinet">相框旁小柜</button><button type="button" id="packDrinks">收回</button><button type="button" id="closePlacement">返回</button></div>';
 placement.setAttribute('aria-labelledby','placementHeading');
 placement.querySelector('h2').id='placementHeading';
 const decor=document.createElement('style');
 decor.textContent='#teaPlacement{width:min(370px,90vw);max-height:88dvh;overflow:auto;padding:12px 15px;border:1px solid #ccb181;border-radius:14px;background:#f2e6d2;color:#30271d}#teaPlacement::backdrop{background:#1524299c}#teaPlacement h2{margin:3px 0;font-size:18px}#teaPlacement p{font-size:13px;margin:7px 0 11px}#teaPlacement button{background:#fff8e9;color:#30271d;border-color:#ad8c5e}#teaPlacement button[disabled]{opacity:.44}';
 document.head.append(decor);document.body.append(placement);tableAction.setAttribute('aria-controls',placement.id);
 function afterTableChange(message){teaMessage.hidden=false;teaMessage.textContent=message;}
 function placementScope(){
  if(document.hidden||book.open||vending.open||envelope.open||consent.open||shooting||tasting.menu.open)return null;
  const {view,side}=read(),status=runtime.status();
  const room=teaRoomState(tea,view,{chapter:side?.index,loaded:status.loaded});
  return heldForTable()&&room?.player&&room.indoors&&room.ready&&status.teaSeat.kind==='idle'&&!status.teaCupBusy&&status.drinkTableReady?
   {view,chapter:side?.index,loaded:status.loaded,ready:status.drinkTableSlots}:null;
 }
 tableAction.onclick=()=>{
  const scope=placementScope();if(!scope||placement.open)return;
  stopDrive();
  const current=placedDrinks();
  $('#placementCurrent').textContent=current?'现在放在'+teaDisplayName()+'。选个地方，两罐一起换过去。':'这一趟带回的两罐饮品还拿在手上。';
  $('#placeTable').disabled=current==='table';
  $('#placeCabinet').hidden=!scope.ready.includes('cabinet');
  $('#placeCabinet').disabled=current==='cabinet';
  $('#packDrinks').hidden=!current;
  placement.showModal();
 };
 function placeDrinks(slot){
  const scope=placementScope();if(!placement.open||!scope)return;
  try{
   const result=setDrinksDisplay({storage:localStorage,plan:tea,...scope,slot});
   if(!['placed','moved','packed'].includes(result.status))return;
   stopRecord=result.record;runtime.setVending(stopRecord);placement.close();stopDrive();
   runtime.inspectDrinkTable(slot!==null);
   if(slot){teaMessage.hidden=true;teaMessage.textContent='';}
   else afterTableChange('两罐都收回了，还可以摆到别处。');
  }catch{placement.close();afterTableChange('这次没存住，饮品的位置没变。可以再试。');}
  updateHUD();
 }
 $('#placeTable').onclick=()=>placeDrinks('table');
 $('#placeCabinet').onclick=()=>placeDrinks('cabinet');
 $('#packDrinks').onclick=()=>placeDrinks(null);
 $('#closePlacement').onclick=()=>placement.close();
 takeToRoom.onclick=()=>{if(book.open&&tea&&heldForTable()&&!placedDrinks()){book.close();sendToTea('player');}};
 const pickup=document.createElement('section');
 pickup.id='drinkPickup';pickup.hidden=true;pickup.setAttribute('aria-label','贩卖机取货口');
 pickup.innerHTML='<p role="status"></p><div><button type="button"></button><button type="button"></button><button type="button">稍后回来</button></div>';
 const pickupMessage=pickup.querySelector('p');
 const [takeMine,takeFriend,leavePickup]=pickup.querySelectorAll('button');
 const pickupStyle=document.createElement('style');
 pickupStyle.textContent=`
 #drinkPickup {position:fixed;z-index:10;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);max-width:94vw;width:max-content;padding:6px 9px;border-radius:13px;background:#232924ec;color:#fff3dc;text-align:center}
 #drinkPickup p{margin:1px 0 5px;font-size:13px} #drinkPickup div{display:flex;gap:5px;justify-content:center;flex-wrap:wrap}
 #drinkPickup button{padding:5px 9px;min-height:38px;background:#383e36;border-color:#cbae7e;color:#fff3dc}
 body[data-vending-focus="true"] .hud{visibility:hidden}
 `;
 document.head.append(pickupStyle);document.body.append(pickup);
 let pickupTap=null;
 function focusPickup(on){
  pickupTap=null;
  if(!on)runtime.inspectVending(false);
  else{stopMetroGlance();stopDrive();cancelHands(true);runtime.inspectVending(true);}
  updatePickup(runtime.status());
 }
 function updatePickup({vendingFocus,vendingCount,vendingPicks}){
  const focus=!!vendingFocus;
  document.body.dataset.vendingFocus=String(focus);
  document.body.dataset.vendingCount=String(vendingCount);
  pickup.hidden=!focus;
  if(!focus)return;
  for(const [i,button] of [takeMine,takeFriend].entries()){
   button.hidden=!!(stopRecord.picked&(1<<i));
   button.disabled=!(vendingPicks&(1<<i));
   button.textContent=(i?'替同伴留':'收好')+DRINKS[i?stopRecord.friendDrink:stopRecord.myDrink].title;
  }
 }
 function takeDrink(role){
  if(document.hidden||!runtime.status().vendingFocus)return;
  const {view,side}=read(),v=runtime.status();
  try{
   const result=collectDrink({storage:localStorage,plan:stop,snapshot:view,chapter:side?.index,loaded:v.loaded,
    pickupReady:!!(v.vendingPicks&(1<<STOP_ROLES.indexOf(role))),role});
   if(result.status!=='picked')return;
   stopRecord=result.record;runtime.setVending(stopRecord);
   if(stopRecord.picked===3){focusPickup(false);stopIntent=false;showBook('stop');}
   else pickupMessage.textContent='还剩一罐。走开也会留着。';
  }catch{pickupMessage.textContent='刚才没存住，饮品还在。可以再拿一次。';}
  updateHUD();
 }
 takeMine.onclick=()=>takeDrink('player');takeFriend.onclick=()=>takeDrink('companion');
 leavePickup.onclick=()=>focusPickup(false);
 addEventListener('keydown',event=>{if(event.key==='Escape'&&runtime.status().vendingFocus)focusPickup(false);});
 function openPickup(){
  pickupMessage.textContent='点取货口里的饮品，或用下方按钮收好。';
  focusPickup(true);
 }

 function nearStop(view,chapter){
  return stopState(stop,view,{chapter,photo:!!album,record:stopRecord,loaded:runtime.status().loaded});
 }
 const photoMap=document.createElement('button');
 photoMap.type='button';photoMap.id='bookPhotoMap';photoMap.textContent='在地图上看这里';photoMap.hidden=true;
 photoPanel.append(photoMap);
 let photoPlace=null;
 photoMap.onclick=()=>{
  if(!book.open||photoPanel.hidden||!photoPlace||document.hidden)return;
  const id=photoPlace.id;
  book.close();
  atlas.open(id);
 };
 const winterMemoir=mountWinterMemoir(document,showBook);
 function showBook(page){
  const written=read().side?.index===4;
  $('#bookFirstPage').hidden=!written;$('#bookUnwritten').hidden=written;
  const first=$('#bookFirstPage');
  let evidence=$('#bookOpeningClues');
  if(written&&!evidence){
   evidence=document.createElement('details');evidence.id='bookOpeningClues';
   const title=document.createElement('summary');title.textContent='翻看原来的信纸';
   const list=document.createElement('ol');
   for(const clue of openingNotes(3)){
    const entry=document.createElement('li');entry.textContent=clue;list.append(entry);
   }
   evidence.append(title,list);first.append(evidence);
  }
  takeToRoom.hidden=page!=='stop'||!tea||!heldForTable()||placedDrinks();
  $('#bookTeaMoment').hidden=!teaMoment;
  $('#bookEastSquare').hidden=!eastRecord.done;
  let sequenceScore=$('#bookArcadeSequence');
  if(!sequenceScore){sequenceScore=document.createElement('p');sequenceScore.id='bookArcadeSequence';$('#bookArcade').after(sequenceScore);}
  sequenceScore.hidden=!sequenceSaved.plays;
  sequenceScore.textContent=sequenceSaved.plays?'街机 · 灯序挑战：完成 '+sequenceSaved.plays+' 局，最好的一局错按 '+sequenceSaved.best+' 次。':'';
  $('#bookArcade').hidden=!arcadeSaved.plays;
  if(arcadeSaved.plays)$('#bookArcade').textContent='双人街机票 · 同频灯格：'+arcadeSaved.plays+' 局，最好的一局错配 '+arcadeSaved.best+' 次。';
  const riverside=page==='river-photo',atHome=page==='sofa-photo';
  let picture=page==='photo'||riverside||atHome;
  const showReceipt=page==='stop'&&!!stopRecord;
  const showLetter=page==='mail'&&!!mailRecord;
  const showMetro=page==='station'&&metroRecord.done;
  if(showMetro&&ticketNote){
   const place=houseUI?.ticketPlace();
   const loungeOK=runtime.status().loungeTicketReady;
   ticketNote.textContent=!houseUI?'一张双人车票留在这里。下次也在西口见。':place==='desk'?
    '双人车票放在河畔小屋的书桌上。':place==='lounge'?
    (loungeOK?'双人车票放在临水客厅的书架上。':'车票留在客厅书架；当前地图没有这间客厅。'):
    '双人车票在纪念册里，可以摆上书桌，或放在客厅书架的相框旁。';
   carryTicket.hidden=!houseUI||place==='lounge'&&!loungeOK;
   carryTicket.textContent=place==='lounge'?'去临水客厅看车票':place==='desk'?'去书桌看车票':'把车票带去小屋';
  }
  if(showLetter){
   if(!mailUrl){try{mailUrl=jpegUrl(mailRecord.jpeg);}catch{}}
   if(mailUrl&&mailImage.getAttribute('src')!==mailUrl)mailImage.src=mailUrl;
   $('#bookMailNote').textContent=mailRecord.note||'给以后再走到这里的我们。';
  }
  const selectedPhoto=atHome?sofaPhoto:riverside?riverPhoto:album;
  if(picture&&selectedPhoto){
   try{
    const url=atHome?(sofaPhotoUrl??=jpegUrl(selectedPhoto.jpeg)):riverside?(riverPhotoUrl??=jpegUrl(selectedPhoto.jpeg)):(photoUrl??=jpegUrl(selectedPhoto.jpeg));
    if(photoImage.getAttribute('src')!==url)photoImage.src=url;
    photoPanel.querySelector('small').textContent=atHome?'纪念册 · 在家的一刻':riverside?'纪念册 · 河畔小记':'纪念册 · 第 02 页';
    photoPanel.querySelector('h2').textContent=atHome?'客厅沙发的合影':riverside?'河畔长椅的合影':'街灯旁的合影';
    photoPanel.querySelector('figcaption').textContent=atHome?'回家了，我们在临水客厅坐了一会儿。':riverside?'我们在河边坐了一会儿。':'走到街灯下，一起拍一张留给以后的我们。';
    photoImage.alt=atHome?'两个人坐在临水客厅沙发上的合影':riverside?'两个人并排坐在河畔长椅上的合影':'两人在街灯旁的实景合影';
   }catch{picture=false;}
  }
  const show=!!(picture&&selectedPhoto&&(atHome?sofaPhotoUrl:riverside?riverPhotoUrl:photoUrl));
  photoPlace=show?memoirPhotoPlace(page,mappedPlaces):null;
  photoMap.hidden=!photoPlace;
  $('#bookStory').hidden=show||showReceipt||showLetter||showMetro;photoPanel.hidden=!show;stopPanel.hidden=!showReceipt;mailPanel.hidden=!showLetter;metroBook.hidden=!showMetro;showStation.hidden=showMetro||!metroRecord.done;
  if(showReceipt){
   $('#bookMyDrink').textContent=DRINKS[stopRecord.myDrink].title;
   $('#bookFriendDrink').textContent=DRINKS[stopRecord.friendDrink].title;
   if(stopRecord.version===2){
    $('#bookMyDrink').closest('dl').nextElementSibling.textContent=stopRecord.picked===3?
     (placedDrinks()?'饮品在西边茶间的'+teaDisplayName()+'上。':'两罐都已取出。可以带去西边茶间。')+
      (stopRecord.playerDrank?'你已经喝过自己的那罐；同伴那罐仍留着。':''):
     '还有饮品没取。在贩卖机前可以回来拿，不用再花漫游章。';
    for(const [i,id] of ['bookMyDrink','bookFriendDrink'].entries()){
     const line=$('#'+id);
     if(!(stopRecord.picked&(1<<i))){line.textContent+=' · 待领取';}
    }
   }
  }
  showStory.hidden=!show&&!showReceipt&&!showLetter&&!showMetro;showMail.hidden=showLetter||!mailRecord;showPhoto.hidden=show&&!riverside&&!atHome||!album;showRiverPhoto.hidden=show&&riverside||!riverPhoto;showSofaPhoto.hidden=show&&atHome||!sofaPhoto;showStop.hidden=showReceipt||!stopRecord;
  book.classList.toggle('photo',show||showLetter);
  if(!book.open)book.showModal();
  winterMemoir?.sync(show?page:showReceipt?'stop':showLetter?'mail':showMetro?'station':'story',{
   story:read().side?.index===4,photo:!!album,'river-photo':!!riverPhoto,'sofa-photo':!!sofaPhoto,stop:!!stopRecord,mail:!!mailRecord,station:metroRecord.done,
  });
 }
 journal.onclick=()=>{cancelHands(true);stopDrive();showBook('story');};
 showPhoto.onclick=()=>showBook('photo');
 showRiverPhoto.onclick=()=>showBook('river-photo');
 showSofaPhoto.onclick=()=>showBook('sofa-photo');
 const portraitLabel=site=>site==='sofa'?'拍一张客厅合影':'拍一张河畔合影';
 if(benchStory){
  const section=document.createElement('section'),title=document.createElement('h3');
  const picture=document.createElement('img'),caption=document.createElement('p');
  title.textContent=BENCH_STORY_NAME;section.id='benchStoryMemo';section.tabIndex=-1;
  picture.alt='在河畔长椅拍下的两人合影';picture.style.width='100%';picture.style.maxWidth='320px';picture.style.borderRadius='8px';
  section.append(title,picture,caption);$('#bookStory').append(section);
  let currentPhoto=null,url=null;
  const refresh=state=>{
   section.hidden=state.stage==='idle';picture.hidden=!state.photo;
   if(state.photo&&currentPhoto!==state.photo.jpeg){
    try{
     const next=jpegUrl(state.photo.jpeg);
     if(url)URL.revokeObjectURL(url);
     picture.src=url=next;currentPhoto=state.photo.jpeg;
    }catch{picture.hidden=true;}
   }
   caption.textContent=state.stage==='asked'?'叶言想要河畔长椅的照片。到河边坐下，用「给叶言拍一张」。':benchStory.memo();
  };
  benchStory.watch(refresh);refresh(benchStory.state());
  addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url);},{once:true});
 }
 function seatedPortrait(){
  if(document.hidden)return null;
  const snapshot=runtime.snapshot(),status=runtime.status(),site=status.teaSeat?.site;
  const frame=site==='sofa'?sofaPortraitFrame(snapshot,status,config.layout):riverPortraitFrame(snapshot,status);
  return frame?{site,frame}:null;
 }
 function currentSeatedPortrait(){
  return document.querySelector('dialog[open]')?null:seatedPortrait();
 }
 async function captureSeatedPortrait({role=null,expectedSite=null,assignment=false}={}){
  const identityAtStart=select.value;
  const valid=()=>(!role||select.value===role)&&(!assignment||select.value===identityAtStart&&benchStory?.state().stage==='asked');
  const requested=currentSeatedPortrait();
  if(portraitBusy||shooting||!requested||!valid()||expectedSite&&requested.site!==expectedSite)return;
  const {site}=requested,turn=portraitEpoch;
  portraitBusy=true;riverShutter.disabled=benchStoryShutter.disabled=true;
  const shutter=assignment?benchStoryShutter:riverShutter;
  shutter.textContent='正在拍摄…';
  try{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const capture=currentSeatedPortrait();
   if(turn!==portraitEpoch||!valid()||capture?.site!==site)return;
   const photo=await runtime.takePhoto(capture.frame,{retryAllowed:()=>
    turn===portraitEpoch&&valid()&&currentSeatedPortrait()?.site===site});
   if(turn!==portraitEpoch||!valid()||currentSeatedPortrait()?.site!==site)return;
   const entry=photoRecord(photo?.url);
   if(!entry)throw new Error('没有生成合影');
   if(assignment){
    if(!benchStory.addPhoto(entry,site==='river'&&capture.frame.riverSeated===true))throw new Error('故事合影没有保存');
    showBook('story');
    const proof=$('#benchStoryMemo');
    book.scrollTop+=proof.getBoundingClientRect().top-book.getBoundingClientRect().top-10;
    proof.focus({preventScroll:true});
    return;
   }
   if(site==='sofa'){
    localStorage.setItem(SOFA_PHOTO_KEY,JSON.stringify(entry));
    if(sofaPhotoUrl)URL.revokeObjectURL(sofaPhotoUrl);
    sofaPhotoUrl=null;sofaPhoto=entry;
   }else{
    localStorage.setItem(RIVER_PHOTO_KEY,JSON.stringify(entry));
    if(riverPhotoUrl)URL.revokeObjectURL(riverPhotoUrl);
    riverPhotoUrl=null;riverPhoto=entry;
   }
   showBook(site==='sofa'?'sofa-photo':'river-photo');
  }catch(e){
   roleNotice(e?.name==='QuotaExceededError'?'手机暂时没有空间，已有合影没有改动。':'没能保存这张合影，已有合影没有改动。');
  }finally{
   portraitBusy=false;riverShutter.disabled=benchStoryShutter.disabled=false;
   riverShutter.textContent=portraitLabel(site);
   benchStoryShutter.textContent='给叶言拍一张';
  }
 }
 riverShutter.onclick=()=>{void captureSeatedPortrait();};
 benchStoryShutter.onclick=()=>{if(!benchStoryShutter.hidden)void captureSeatedPortrait({expectedSite:'river',assignment:true});};

 const riverStars=mountRiverStars(document,{runtime,canvas,notice:roleNotice});
 showStory.onclick=()=>showBook('story');
 showStop.onclick=()=>showBook('stop');
 showMail.onclick=()=>showBook('mail');
 function notes(){
  $('#myDrinkNote').textContent=DRINKS[myDrink.value]?.line||'';
  $('#friendDrinkNote').textContent=DRINKS[friendDrink.value]?.line||'';
 }
 for(const select of [myDrink,friendDrink]){
  for(const [id,drink] of Object.entries(DRINKS))select.add(new Option(drink.title,id));
  select.onchange=notes;
 }
 friendDrink.value='peach';notes();
 function moveToStop(who){
  stopDrive();mailIntent=false;stopIntent=true;
  if(who==='companion')invalidateCompanion();
  const target=who==='player'?stop.player.id:stop.partner.id;
  if(runtime.command(who,{type:'move',node:target}))showRoutes(false);
  else roleNotice('现在走不到贩卖机旁。');
  updateHUD();
 }
 stopRoute.onclick=()=>{
  const {view,side}=read();if(!nearStop(view,side?.index))return;
  moveToStop(actor);
 };
 stopHelp.onclick=()=>{
  const {view,side}=read(),status=nearStop(view,side?.index);
  if(status?.player&&status.hasStamp&&!status.partner)moveToStop('companion');
 };
 stopAction.onclick=()=>{
  stopDrive();showRoutes(false);
  const {view,side}=read(),status=nearStop(view,side?.index);
  if(status?.waiting&&status.nearby&&runtime.status().vendingReady){
   if(status.canPick)openPickup();else moveToStop('player');
   return;
  }
  if(status?.spent&&status.nearby){showBook('stop');return;}
  if(!status?.canTrade||book.open||shooting||vending.open||envelope.open)return;
  tradeStatus.hidden=true;
  $('#vendingTitle').textContent='两份街角饮品';
  $('#vendingTitle').nextElementSibling.textContent='合影得到的漫游章，可以给你们各换一份。';
  vending.showModal();
 };
 $('#leaveVending').onclick=()=>vending.close();
 $('#tradeDrinks').onclick=()=>{
  if(!vending.open)return;
  const {view,side}=read();
  tradeStatus.hidden=false;
  try{
   const result=redeemStamp({storage:localStorage,plan:stop,snapshot:view,chapter:side?.index,photo:!!album,
     loaded:runtime.status().loaded,myDrink:myDrink.value,friendDrink:friendDrink.value,pickup:runtime.status().vendingReady});
   if(!result.record){tradeStatus.textContent=result.status==='choose'?'请先选好两瓶。':'两个人要在贩卖机旁停好，才能兑换。';return;}
   stopRecord=result.record;stopIntent=false;vending.close();runtime.setVending(stopRecord);
   if(stopRecord.version===2&&stopRecord.picked!==3)openPickup();
   else showBook('stop');
   updateHUD();
  }catch{tradeStatus.textContent='刚才没存住，漫游章还在。可以再试一次。';}
 };
 function currentPhoto(){
  const {view,side}=read();
  return {view,state:photoState(photo,view,side?.index,runtime.status().loaded)};
 }
 photoRoute.onclick=()=>{
  if(!currentPhoto().state)return;
  stopIntent=false;mailIntent=false;cancelHands(true);stopDrive();if(actor==='companion')invalidateCompanion();
  const id=actor==='player'?photo.player.id:photo.partner.id;
  if(runtime.command(actor,{type:'move',node:id}))showRoutes(false);
  else roleNotice('现在走不到这个合影位。');
 };
 photoHelp.onclick=()=>{
  const {state}=currentPhoto();
  if(!state?.player||state.partner)return;
  stopDrive();invalidateCompanion();
  if(!runtime.command('companion',{type:'move',node:photo.partner.id}))roleNotice('同伴现在走不到合影位。');
 };
 photoAction.onclick=async()=>{
  if(shooting)return;
  stopDrive();showRoutes(false);
  if(!currentPhoto().state?.canShoot)return;
  shooting=true;photoAction.disabled=true;photoAction.textContent='正在拍摄…';
  try{
   // Let the shutter state paint before the single GPU readback.
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(document.hidden)return;
   const {view,state}=currentPhoto();
   if(!state?.canShoot)return;

   const shot=await runtime.takePhoto(photoFrame(view.player,view.companion),{retryAllowed:()=>
    !document.hidden&&!document.querySelector('dialog[open]')&&currentPhoto().state?.canShoot});
   if(document.hidden)return;
   const entry=photoRecord(shot?.url);
   if(!entry)throw Error('没能拍到画面，请等街景加载好再拍。');
   localStorage.setItem(PHOTO_KEY,JSON.stringify(entry));
   if(photoUrl){URL.revokeObjectURL(photoUrl);photoUrl=null;}
   album=entry;
   if(performance.mark){try{performance.mark('wander-photo-capture',{detail:shot.stats});}catch{}}
   showBook('photo');
  }catch(e){roleNotice(e?.name==='QuotaExceededError'?'手机暂时没有空间保存合影，已保留上一张。':'这张合影没有保存成功，请稍后重拍。');}
  finally{shooting=false;photoAction.disabled=false;photoAction.textContent='拍下合影';}
 };

 remember.onclick=async()=>{
  const facts=memory.offer(select.value);
  if(!facts||remember.disabled)return;
  remember.disabled=true;memoryStatus.hidden=false;memoryStatus.textContent='正在保存这段共同经历…';
  try{
   const result=await native.call(facts);
   if(result.saved!==true)throw Error('角色记忆尚未确认写入');
   memory.clear();remember.hidden=true;
   memoryStatus.textContent='已写入参与角色的共同经历。';
  }catch(e){
   memoryStatus.textContent=e.message;
   if(!memory.offer(select.value)){memory.clear();remember.hidden=true;}
  }finally{remember.disabled=false;}
 };
 $('#closeBook').onclick=()=>book.close();
 let pinch=null,cameraYaw=inMall(runtime.snapshot().player)?Math.PI/2:-1.02;
 let point=null,stickId=null,stickOrigin=null,manual=false;
 const keys=new Map(),points=new Map(),stick=$('#stick'),thumb=$('#stickThumb');
 let analog={x:0,z:0};
 const separation=()=>{const [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):null;};
 const isMoving=()=>Math.hypot(analog.x,analog.z)>.01||keys.size>0;
 function applyDrive(handState){
  let x=analog.x,z=analog.z;for(const [dx,dz] of keys.values()){x+=dx;z+=dz;}
  const active=Math.hypot(x,z)>.01;
  const player=actor==='player';
  const leadMode=handLeadInput.mode(handState??(player?runtime.status():null),player,active);
  if(leadMode==='wait')return;
  if(leadMode==='lead'){
   if(active||manual)runtime.command('player',{type:'drive',...cameraDrive(x,z,cameraYaw)});
   manual=active;return;
  }
  if(active&&!manual){cancelCloseKissOffer();duetUI?.cancel();eastBenchUI?.cancel();stopGuidance();recordUI?.clearInvite();lostUI?.cancelInvite();parcelUI?.cancelChoice();stopMetroGlance();stopIntent=false;mailIntent=false;cancelHands(true);if(actor==='companion'||teaPending||arrival?.tea||seatTravel||seatOffer)invalidateCompanion();}
  if(active||manual)runtime.command(actor,{type:'drive',...cameraDrive(x,z,cameraYaw)});
  manual=active;
 }
 function stopDrive(){
  const id=stickId;stickId=null;stickOrigin=null;analog={x:0,z:0};keys.clear();thumb.style.transform='';stick.dataset.active='false';
  if(id!==null&&stick.hasPointerCapture(id))stick.releasePointerCapture(id);
  applyDrive();
 }
 runtime.orbit(cameraYaw,-.06);
 // A stick finger never enters this pointer map, so the other hand can orbit
 // during movement, and a third finger can pinch without commandeering the stick.
 let mealPlateTap=null;
 let cabinetTap=null,bedTap=null,lostTap=null,plateTap=null,vinylTap=null,parcelFoodTap=null,lightTap=null,deskPropTap=null,residentTap=null,metroSignTap=null,teaDrinkTap=null,clothTap=null;
 canvas.onpointerdown=e=>{
  if(runtime.status().vendingFocus){
   if(e.isPrimary&&e.button===0){pickupTap={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}
   else pickupTap=null;
   return;
  }
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  const side=runtime.arcadeFocused(),view=side?currentArcade():null;
  mealPlateTap=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
    !$('#chrome').classList.contains('clean')&&mealUI?.pick(e.clientX,e.clientY)?
    {id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  const target=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
    !$('#chrome').classList.contains('clean')?neighborhood?.pickDeskControl(e.clientX,e.clientY):null;
  deskPropTap=target?{id:e.pointerId,x:e.clientX,y:e.clientY,target}:null;
  const slot=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
    !$('#chrome').classList.contains('clean')?lostUI?.pickSlot(e.clientX,e.clientY):null;
  lostTap=Number.isInteger(slot)?{id:e.pointerId,x:e.clientX,y:e.clientY,slot}:null;
  plateTap=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
    !$('#chrome').classList.contains('clean')&&streetUI?.pick(e.clientX,e.clientY)?
    {id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  bedTap=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
   !$('#chrome').classList.contains('clean')&&!document.querySelector('dialog[open]')&&
   runtime.pickOwnBed(e.clientX,e.clientY)?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  const vinyl=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
    !$('#chrome').classList.contains('clean')?houseUI?.pickVinyl(e.clientX,e.clientY):null;
  vinylTap=vinyl?{id:e.pointerId,x:e.clientX,y:e.clientY,part:vinyl}:null;
  const wallTarget=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&viewState==='ready'&&
    !$('#chrome').classList.contains('clean')?
    (houseUI?.pickLoungeSwitch(e.clientX,e.clientY)?'switch':houseUI?.pickWallPhoto(e.clientX,e.clientY)):null;
  lightTap=wallTarget?{id:e.pointerId,x:e.clientX,y:e.clientY,target:wallTarget}:null;
  const serving=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
    !$('#chrome').classList.contains('clean')?
    shopUI?.pickPacking(e.clientX,e.clientY)??shopUI?.pickSample(e.clientX,e.clientY):null;
  parcelFoodTap=Number.isInteger(serving)||serving==='kelp'||serving==='salmon'?
    {id:e.pointerId,x:e.clientX,y:e.clientY,serving}:null;
  const sign=!side&&e.isPrimary&&points.size===0?pickMetroClue(e.clientX,e.clientY):null;
  metroSignTap=sign?{id:e.pointerId,x:e.clientX,y:e.clientY,sign}:null;
  const drink=!side&&e.isPrimary&&points.size===0?pickOwnTeaDrink(e.clientX,e.clientY):null;
  teaDrinkTap=drink?{id:e.pointerId,x:e.clientX,y:e.clientY,drink}:null;
  const cloth=!side&&e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&
    viewState==='ready'&&!$('#chrome').classList.contains('clean')?neighborhood?.pickAtelierCloth(e.clientX,e.clientY):null;
  clothTap=cloth?{id:e.pointerId,x:e.clientX,y:e.clientY,cloth}:null;
  const resident=!clothTap&&!teaDrinkTap&&!metroSignTap&&!side&&!deskPropTap&&!lostTap&&!plateTap&&!bedTap&&!vinylTap&&!lightTap&&!parcelFoodTap&&
    e.isPrimary&&points.size===0&&!isMoving()&&actor==='player'&&viewState==='ready'&&
    !$('#chrome').classList.contains('clean')&&!document.querySelector('dialog[open]')?
    runtime.pickResident(e.clientX,e.clientY):null;
  residentTap=resident?{id:e.pointerId,x:e.clientX,y:e.clientY,resident}:null;
  cabinetTap=side&&view&&points.size===0?{side,game:arcadeGame,turn:view.turn,id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  point=points.size===1?points.get(e.pointerId):null;
  pinch=separation();
 };
 canvas.onpointermove=e=>{
  if(runtime.status().vendingFocus){
   if(pickupTap&&Math.hypot(e.clientX-pickupTap.x,e.clientY-pickupTap.y)>9)pickupTap=null;
   return;
  }
  if(!points.has(e.pointerId))return;
  if(lostTap&&Math.hypot(e.clientX-lostTap.x,e.clientY-lostTap.y)>9)lostTap=null;
  if(plateTap&&Math.hypot(e.clientX-plateTap.x,e.clientY-plateTap.y)>9)plateTap=null;
  if(bedTap&&Math.hypot(e.clientX-bedTap.x,e.clientY-bedTap.y)>9)bedTap=null;
  if(clothTap){
   if(clothTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-clothTap.x,e.clientY-clothTap.y)<=9)return;
   clothTap=null;
  }
  if(teaDrinkTap){
   if(teaDrinkTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-teaDrinkTap.x,e.clientY-teaDrinkTap.y)<=9)return;
   teaDrinkTap=null;
  }
  if(metroSignTap){
   if(metroSignTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-metroSignTap.x,e.clientY-metroSignTap.y)<=9)return;
   metroSignTap=null;
  }
  if(residentTap){
   if(residentTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-residentTap.x,e.clientY-residentTap.y)<=9)return;
   residentTap=null;
  }
  if(deskPropTap){
   if(deskPropTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-deskPropTap.x,e.clientY-deskPropTap.y)<=9)return;
   deskPropTap=null;
  }
  if(lightTap){
   if(lightTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-lightTap.x,e.clientY-lightTap.y)<=9)return;
   lightTap=null;
  }
  if(mealPlateTap){
   if(mealPlateTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-mealPlateTap.x,e.clientY-mealPlateTap.y)<=9)return;
   mealPlateTap=null;
  }
  if(parcelFoodTap){
   if(parcelFoodTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-parcelFoodTap.x,e.clientY-parcelFoodTap.y)<=9)return;
   parcelFoodTap=null;
  }
  if(vinylTap){
   if(vinylTap.id===e.pointerId&&points.size===1&&Math.hypot(e.clientX-vinylTap.x,e.clientY-vinylTap.y)<=9)return;
   vinylTap=null;
  }
  if(currentArcade()?.kind==='sequence'){
   // Leave the memory camera on the machine for this phase. Dragging
   // cancels an accidental touch but cannot expose the other screen.
   if(cabinetTap&&Math.hypot(e.clientX-cabinetTap.x,e.clientY-cabinetTap.y)>9)cabinetTap=null;
   return;
  }
  if(cabinetTap){
   if(Math.hypot(e.clientX-cabinetTap.x,e.clientY-cabinetTap.y)<=9)return;
   cabinetTap=null;runtime.arcadeFocus(null);updateHUD();
  }else if(points.size>1&&runtime.arcadeFocused()){runtime.arcadeFocus(null);updateHUD();}
  const next={x:e.clientX,y:e.clientY};points.set(e.pointerId,next);
  if(points.size>1){const d=separation();if(pinch!==null&&d!==null)runtime.zoom(Math.max(-1.5,Math.min(1.5,(pinch-d)*.014)));pinch=d;return;}
  if(point){const turn=(point.x-next.x)*.008;cameraYaw=(cameraYaw+turn)%(2*Math.PI);runtime.orbit(turn,(next.y-point.y)*.008);if(isMoving())applyDrive();}
  point=next;
 };
 const endCamera=e=>{if(!points.delete(e.pointerId))return;point=points.size===1?points.values().next().value:null;pinch=separation();};
 canvas.onpointerup=e=>{
  if(runtime.status().vendingFocus){
   const tap=pickupTap;pickupTap=null;
   if(tap?.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=9){
    const role=runtime.pickVending(e.clientX,e.clientY);
    if(role)takeDrink(role);
   }
   return;
  }
  const mealPlate=mealPlateTap;mealPlateTap=null;
  const tap=cabinetTap,bed=bedTap,found=lostTap,plate=plateTap,vinyl=vinylTap,food=parcelFoodTap,wall=lightTap,prop=deskPropTap,person=residentTap,sign=metroSignTap,drink=teaDrinkTap,cloth=clothTap;
  cabinetTap=null;bedTap=null;lostTap=null;plateTap=null;vinylTap=null;parcelFoodTap=null;lightTap=null;deskPropTap=null;residentTap=null;metroSignTap=null;teaDrinkTap=null;clothTap=null;
  const wasSingle=points.size===1;endCamera(e);
  if(mealPlate&&wasSingle&&mealPlate.id===e.pointerId&&Math.hypot(e.clientX-mealPlate.x,e.clientY-mealPlate.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     mealUI?.tap(e.clientX,e.clientY)){updateHUD();return;}
  if(cloth&&wasSingle&&cloth.id===e.pointerId&&Math.hypot(e.clientX-cloth.x,e.clientY-cloth.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     neighborhood?.tapAtelierCloth(cloth.cloth,e.clientX,e.clientY)){updateHUD();return;}
  if(drink&&wasSingle&&drink.id===e.pointerId&&Math.hypot(e.clientX-drink.x,e.clientY-drink.y)<=9&&
     pickOwnTeaDrink(e.clientX,e.clientY)===drink.drink){
   if(drink.drink==='tea')drinkOwnTea();else coldSip.click();
   return;
  }
  if(sign&&wasSingle&&sign.id===e.pointerId&&Math.hypot(e.clientX-sign.x,e.clientY-sign.y)<=9&&
     pickMetroClue(e.clientX,e.clientY)===sign.sign){recordMetroStep(read(),sign.sign);return;}
  if(prop&&wasSingle&&prop.id===e.pointerId&&Math.hypot(e.clientX-prop.x,e.clientY-prop.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     neighborhood?.tapDeskControl(prop.target,e.clientX,e.clientY)){updateHUD();return;}
  if(wall&&wasSingle&&wall.id===e.pointerId&&Math.hypot(e.clientX-wall.x,e.clientY-wall.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     (wall.target==='switch'?houseUI?.tapLoungeSwitch(e.clientX,e.clientY):
      houseUI?.tapWallPhoto(wall.target,e.clientX,e.clientY))){updateHUD();return;}
  if(food&&wasSingle&&food.id===e.pointerId&&Math.hypot(e.clientX-food.x,e.clientY-food.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     (typeof food.serving==='number'?shopUI?.tapPacking(food.serving,e.clientX,e.clientY):
      shopUI?.tapSample(food.serving,e.clientX,e.clientY))){updateHUD();return;}
  if(vinyl&&wasSingle&&vinyl.id===e.pointerId&&Math.hypot(e.clientX-vinyl.x,e.clientY-vinyl.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     houseUI?.tapVinyl(vinyl.part,e.clientX,e.clientY)){updateHUD();return;}
  if(found&&wasSingle&&found.id===e.pointerId&&Math.hypot(e.clientX-found.x,e.clientY-found.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     lostUI?.pickSlot(e.clientX,e.clientY)===found.slot){
   lostUI.chooseSlot(found.slot);return;
  }
  if(plate&&wasSingle&&plate.id===e.pointerId&&Math.hypot(e.clientX-plate.x,e.clientY-plate.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     streetUI?.warmTap(e.clientX,e.clientY)){updateHUD();return;}
  if(bed&&wasSingle&&bed.id===e.pointerId&&Math.hypot(e.clientX-bed.x,e.clientY-bed.y)<=9&&
     !isMoving()&&viewState==='ready'&&!document.hidden&&!document.querySelector('dialog[open]')&&
     actor==='player'&&!$('#chrome').classList.contains('clean')){
   bedroomUI?.tapOwnBed();return;
  }
  if(person&&wasSingle&&person.id===e.pointerId&&Math.hypot(e.clientX-person.x,e.clientY-person.y)<=9&&
     !isMoving()&&viewState==='ready'&&actor==='player'&&!$('#chrome').classList.contains('clean')&&
     !document.querySelector('dialog[open]')&&runtime.pickResident(e.clientX,e.clientY)===person.resident&&
     residentUI?.greet(person.resident)){updateHUD();return;}
  if(!tap||arcadeGame!==tap.game||tap.id!==e.pointerId||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>9||
     (tap.side==='right'&&!arcadeLocal))return;
  const key=runtime.pickArcade(tap.side,e.clientX,e.clientY);
  if(key!==null)pressArcade(tap.side,key,tap.turn);
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{mealPlateTap=null;cabinetTap=null;pickupTap=null;bedTap=null;lostTap=null;plateTap=null;vinylTap=null;parcelFoodTap=null;lightTap=null;deskPropTap=null;residentTap=null;metroSignTap=null;teaDrinkTap=null;clothTap=null;endCamera(e);};
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(!runtime.status().vendingFocus)runtime.zoom(Math.max(-2,Math.min(2,e.deltaY*.006)))},{passive:false});
 stick.onpointerdown=e=>{
  if(e.button!==0||stickId!==null||book.open||vending.open||envelope.open||consent.open)return;
  const rect=stick.getBoundingClientRect(),radius=Math.max(15,rect.width*.34);
  stickId=e.pointerId;stickOrigin={x:e.clientX,y:e.clientY,radius};
  stick.setPointerCapture(stickId);stick.dataset.active='true';
 };
 stick.onpointermove=e=>{
  if(e.pointerId!==stickId)return;
  const {x,y,radius}=stickOrigin, dx=e.clientX-x,dz=e.clientY-y;
  analog=stickVector(dx,dz,radius);
  thumb.style.transform='translate('+analog.x*radius+'px,'+analog.z*radius+'px)';
  applyDrive();
 };
 const releaseStick=e=>{
  if(e.pointerId!==stickId)return;
  stickId=null;stickOrigin=null;analog={x:0,z:0};thumb.style.transform='';stick.dataset.active='false';
  applyDrive();
 };
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=releaseStick;
 const metroRoute=$('#metroRoute'),metroWalk=$('#metroWalk'),metroHelp=$('#metroHelp'),metroProof=$('#metroProof');
 const metroBook=$('#bookStation'),showStation=$('#showStation'),metroMessage=$('#metroMessage');
 let metroRecord=emptyStation,metroIntent=false,metroGlance=null;
 try{metroRecord=parseStation(localStorage.getItem(STATION_KEY));}catch{}
 function metroView(p=read()){
  return stationState(metro,p.view,{chapter:p.side?.index,loaded:runtime.status().loaded,record:metroRecord});
 }
 function pickMetroClue(x,y){
  if(!metroGlance||document.hidden||isMoving()||viewState!=='ready'||actor!=='player'||
     $('#chrome').classList.contains('clean')||document.querySelector('dialog[open]'))return null;
  const ms=metroView();
  if(!ms?.near||ms.done||!(metroGlance==='player'?ms.canPlayer:ms.canPartner))return null;
  return runtime.pickMetroSign(x,y)?metroGlance:null;
 }
 function stopMetroGlance(){
  if(metroGlance){metroGlance=null;runtime.inspectSign();}
 }
 function metroMove(who,dest){
  if(!dest)return;
  stopMetroGlance();
  stopDrive();cancelHands(true);stopIntent=false;mailIntent=false;
  if(who==='companion')invalidateCompanion();
  if(!runtime.command(who,{type:'move',node:dest.id})){
   metroMessage.textContent='这会儿走不到那里。试试先沿路退到空旷处。';metroMessage.hidden=false;return;
  }
  metroMessage.hidden=true;showRoutes(false);updateHUD();
 }
 metroRoute.onclick=()=>{
  const state=metroView();if(!state)return;
  metroIntent=true;invalidateCompanion();runtime.command('companion',{type:'wait'});
  metroMove('player',metro.entrance);
 };
 metroWalk.onclick=()=>{
  const state=metroView();if(!state||!state.near||state.done)return;
  metroIntent=true;metroMove('player',state.clues===3?metro.exitPlayer:metro.player);
 };
 metroHelp.onclick=()=>{
  const state=metroView();if(!state||!state.near||state.done)return;
  metroIntent=true;metroMove('companion',state.clues===3?metro.exitPartner:metro.partner);
 };
 metroProof.onclick=()=>{
  const p=read(),state=metroView(p);
  if(!state||!state.near)return;
  if(state.done){showBook('station');return;}
  const step=state.canFinish?'finish':state.canPlayer?'player':state.canPartner?'partner':null;
  if(!step)return;
  if(step!=='finish'&&metroGlance!==step){
   const at=step==='player'?metro.player:metro.partner;
   stopDrive();cancelHands(true);
   if(runtime.inspectSign(at,step==='player'?metro.playerSign:metro.partnerSign)){
    metroGlance=step;updateHUD();
   }
   return;
  }
  recordMetroStep(p,step);
 };
 function recordMetroStep(p,step){
  if(document.hidden)return;
  try{
   const result=saveStation(localStorage,step,metro,p.view,{chapter:p.side?.index,loaded:runtime.status().loaded,record:metroRecord});
   if(!result)return;
   metroRecord=result;metroMessage.hidden=true;stopMetroGlance();
   if(result.done){houseUI?.stationCompleted();showBook('station');}
  }catch{metroMessage.textContent='这次没存住。站位和线索保留着，可以再试一次。';metroMessage.hidden=false;}
  updateHUD();
 }
 const ticketNote=metroBook.querySelector('p:last-of-type'),carryTicket=document.createElement('button');
 carryTicket.type='button';carryTicket.hidden=true;carryTicket.id='carryStationTicket';metroBook.append(carryTicket);
 carryTicket.onclick=()=>{
  if(carryTicket.hidden||!metroRecord.done||document.hidden)return;
  if(!houseUI||!runtime.status().homeReady)return;
  const shelf=houseUI.ticketPlace()==='lounge';
  if(shelf&&!runtime.status().loungeTicketReady)return;
  book.close();updateHUD();
  const lounge=runtime.status().loungeTicketRoute?HOME_LOUNGE.shelf:HOME_LOUNGE.points.rug;
  if(!guideTo(shelf?{id:lounge.id,name:'河畔小屋 · 临水客厅'}:{id:HOME.points.lamp.id,name:'河畔小屋书桌'}))
   roleNotice('去小屋的路暂时被挡住了，可以挪一步再试。');
 };
 showStation.onclick=()=>showBook('station');
 const lightButton=$('#lightProfile');
 const clockButton=document.createElement('button');clockButton.type='button';clockButton.id='lightClock';
 let clockMinute=null;
 const showLight=()=>{
  const label=lightLabels[lighting];
  lightButton.textContent='光线：'+label;
  lightButton.disabled=phoneClock;
  $('#cityLight').textContent='· 东京'+label;
  clockButton.textContent=phoneClock?'随手机时间：开':'随手机时间：关';
  clockButton.setAttribute('aria-pressed',String(phoneClock));
 };
 function setLight(set){
  if(set!==lighting&&runtime.selectLight(set))lighting=set;
  showLight();
 }
 function syncLight(force=false){
  if(!phoneClock||document.hidden)return;
  const now=Date.now(),minute=Math.floor(now/60000);
  if(!force&&minute===clockMinute)return;
  clockMinute=minute;
  setLight(phoneLight(new Date(now)));
 }
 lightButton.onclick=()=>{
  if(phoneClock)return;
  manualLight=nextLight(manualLight);setLight(manualLight);
  try{localStorage.setItem(lightKey,manualLight);}catch{}
 };
 clockButton.onclick=()=>{
  const next=!phoneClock;
  try{localStorage.setItem(LIGHT_CLOCK_KEY,next?'phone':'manual');}
  catch{roleNotice('光线设置没存住，保持原状。');return;}
  phoneClock=next;
  if(next)syncLight(true);else setLight(manualLight);
 };
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncLight(true);});
 showLight();
 const rainAudio=createRainAudio(),rainButton=document.createElement('button');
 rainButton.type='button';rainButton.id='wanderRainSound';rainButton.hidden=!rainAudio.supported;
 $('#lightProfile').after(rainButton);
 function rainScope(weather=runtime.weatherStatus(),status=runtime.status()){
  return {active:!document.hidden&&viewState==='ready'&&status.ready&&status.loaded.length>0&&
   !status.recovering&&weather.mode==='drizzle',
   inside:weather.inside,quiet:rainAudio.busy()&&(status.recordSound?.busy||runtime.homeVinylStatus().busy||
    document.querySelector('.sceneConversation[open]')!==null||listen.getAttribute('aria-pressed')==='true')};
 }
 function paintRain(scope){
  const playing=rainAudio.playing(),label=playing?'环境雨声：开':scope.active?'环境雨声：关':'环境雨声：小雨时可开';
  if(rainButton.textContent!==label){rainButton.textContent=label;rainButton.setAttribute('aria-pressed',String(playing));}
  rainButton.disabled=!scope.active&&!rainAudio.busy();
 }
 let rainRequest=0;
 const stopRain=()=>{rainRequest++;rainAudio.stop();paintRain(rainScope());};
 rainButton.onclick=async()=>{
  if(rainAudio.busy()){stopRain();return;}
  if(!rainScope().active)return;
  const request=++rainRequest;
  const ok=await rainAudio.start(()=>rainScope());
  if(request!==rainRequest)return;
  if(!ok&&rainScope().active)roleNotice('没能播放环境雨声，游戏和对白不受影响。');
  paintRain(rainScope());
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRain();});
 paintRain(rainScope());
 const stepButton=document.createElement('button');
 stepButton.type='button';stepButton.id='wanderStepSound';stepButton.hidden=!runtime.stepAudio.supported;
 rainButton.after(stepButton);
 function paintSteps(){
  const enabled=runtime.stepAudio.enabled(),label=enabled?'走路音效：开':'走路音效：关';
  if(stepButton.textContent!==label){stepButton.textContent=label;stepButton.setAttribute('aria-pressed',String(enabled));}
 }
 stepButton.onclick=async()=>{
  if(runtime.stepAudio.busy())runtime.stepAudio.stop();
  else if(!await runtime.stepAudio.start()&&!document.hidden&&viewState==='ready')
   roleNotice('没能打开走路音效。');
  paintSteps();
 };
 paintSteps();
 const weatherButton=document.createElement('button');
 weatherButton.type='button';weatherButton.id='streetWeather';lightButton.after(weatherButton);
 const paintWeather=()=>{
  weatherButton.textContent='天气：'+weatherLabel(streetWeather);
  weatherButton.setAttribute('aria-label','天气：'+weatherLabel(streetWeather)+'，点击切换');
 };
 paintWeather();
 weatherButton.onclick=()=>{
  if(document.hidden||viewState!=='ready'||!runtime.status().ready)return;
  const next=nextWeather(streetWeather);
  try{localStorage.setItem(WEATHER_KEY,next);}catch{roleNotice('天气没存住，保持原来的天气。');return;}
  if(runtime.selectWeather(next)){
   streetWeather=next;paintWeather();
   if(next!=='drizzle')stopRain();else paintRain(rainScope());
   roleNotice(next==='drizzle'?'街上下起了小雨。':next==='cloudy'?'云慢慢遮住了天空。':'街上放晴了。');
  }
 };

 const routes=$('#routes'),toggle=$('#routesToggle');
 const routeToast=$('#routeToast'),routeText=$('#routeText'),cancelRoute=$('#cancelRoute');
 const routePace=document.createElement('button');routePace.type='button';routePace.id='routePace';
 routePace.hidden=true;routePace.textContent='跑过去';routePace.style.whiteSpace='nowrap';
 routePace.setAttribute('aria-label','在开阔平路跑过去');
 routeToast.style.flexWrap='wrap';routeToast.insertBefore(routePace,cancelRoute);
 routePace.onclick=()=>{
  const trip=guidedRoute;
  if(!trip||routePace.hidden||document.hidden||document.querySelector('dialog[open]'))return;
  const next=trip.jog?'walk':'jog';
  if(!runtime.setRoutePace(trip.point.id,next))return;
  trip.jog=next==='jog';
  routePace.textContent=trip.jog?'改走路':'跑过去';
  routePace.setAttribute('aria-label',trip.jog?'改回走路':'在开阔平路跑过去');
  routePace.setAttribute('aria-pressed',String(trip.jog));
 };
 let guidedRoute=null,arrivalToastTimer=null;
 function showRoutes(show){routes.hidden=!show;}
 function stopGuidance(){
  if(!guidedRoute)return;
  const {id}=guidedRoute.point;
  guidedRoute=null;routeToast.hidden=true;routePace.hidden=true;
  const player=runtime.snapshot().player;
  if(player.target===id||runtime.pendingRoute('player')?.node===id)runtime.command('player',{type:'halt'});
 }
 function guideTo(place,landingId=null,liveResident=false,retried=false){
  if(!landingId&&place.roaming){
   const live=runtime.residentRoute(place.residentId);
   if(live){landingId=live.id;liveResident=true;}
  }
  const point=nodes.get(landingId??place.id);
  if(!point||viewState!=='ready'||document.hidden||!runtime.status().ready)return false;
  duetUI?.cancel();
  if(actor!=='player')document.querySelector('[data-role="player"]').click();
  orienteerUI?.pause();parcelUI?.pause();tofuUI?.pause();stopMetroGlance();stopDrive();cancelHands(true);
  if(!runtime.command('player',{type:'move',node:point.id,requireClear:true}))return false;
  showRoutes(false);
  clearTimeout(arrivalToastTimer);
  const meters=runtime.followingMeters('player',point.id)??runtime.routeMeters('player',point.id);
  guidedRoute={place,point,liveResident,retried,progress:performance.now(),measureAt:-Infinity,jog:false,
   long:Number.isFinite(meters)&&meters>=15};
  routePace.hidden=!guidedRoute.long;routePace.textContent='跑过去';
  routePace.setAttribute('aria-label','在开阔平路跑过去');routePace.setAttribute('aria-pressed','false');
  routePace.disabled=runtime.snapshot().player.target!==point.id;
  routeText.textContent='前往'+guidanceName(guidedRoute);routeToast.hidden=false;cancelRoute.hidden=false;
  return true;
 }
 function guidanceName({place,point,liveResident}){
  if(place.roaming)return place.name+(liveResident?'附近':'常去的街区');
  return place.name+(point.id===place.id?'':'旁边');
 }
 function guidanceStatus(player){
  if(!guidedRoute)return;
  const {place,point,progress,retried,liveResident}=guidedRoute;
  const pending=runtime.pendingRoute('player');
  const destination=guidanceName(guidedRoute);
  if(pending?.node===point.id){
   routePace.disabled=true;
   const title=(pending.phase==='cups'?'放好茶杯后前往':'起身后前往')+destination;
   if(routeText.textContent!==title)routeText.textContent=title;
   guidedRoute.progress=performance.now();guidedRoute.measureAt=-Infinity;
   return;
  }
  if(player.target===point.id){
   routePace.disabled=false;
   const now=performance.now();
   if(now-guidedRoute.measureAt>=400){
    guidedRoute.measureAt=now;
    const distance=runtime.followingMeters('player',point.id);
    const remaining=Number.isFinite(distance)?' · 剩约 '+Math.max(1,Math.ceil(distance))+' 米':'';
    const title='前往'+destination+remaining;
    if(routeText.textContent!==title)routeText.textContent=title;
   }
   if(player.moving)guidedRoute.progress=now;
   if(runtime.routeBlockedSeconds('player')>6.2){
    stopGuidance();roleNotice('前往'+place.name+'的路上遇到阻挡，已停下。');
   }
  }else if(!player.moving&&player.target===null&&player.node===point.id&&Math.hypot(player.x-point.x,player.z-point.z)<.38){
   if(point.id===MALL.lobby.id){
    const toward=Math.PI/2,turn=Math.atan2(Math.sin(toward-cameraYaw),Math.cos(toward-cameraYaw));
    cameraYaw=toward;runtime.orbit(turn,0);
   }
   const found=place.residentId&&runtime.nearbyResident(player,place.residentId);
   if(place.roaming&&!found&&!retried){
    const next=runtime.residentRoute(place.residentId);
    if(next&&next.id!==point.id&&guideTo(place,next.id,true,true))return;
   }
   guidedRoute=null;
   routeText.textContent=atlasArrivalText(place,point.id,!!found,liveResident);
   cancelRoute.hidden=true;routePace.hidden=true;
   saveStandingCheckpoint(runtime.status(),true);
   if(typeof place.fold==='string')streetFold?.arrive(place);
   arrivalToastTimer=setTimeout(()=>{arrivalToastTimer=null;if(!guidedRoute)routeToast.hidden=true;},3200);
  }else if(performance.now()-progress>1000||player.target){
   guidedRoute=null;routeToast.hidden=true;routePace.hidden=true;
  }
 }
 cancelRoute.onclick=stopGuidance;
 $('#closeRouteControls').onclick=()=>showRoutes(false);
 const mappedPlaces=atlasPlaces(config.layout,config.residentPlan);
 let gameMenu=null;
 const atlas=mountRouteAtlas(document,{
  layout:config.layout,places:mappedPlaces,runtime,walk:guideTo,navigating:()=>guidedRoute,
  stopNavigation(expected){
   if(guidedRoute!==expected||document.hidden)return false;
   stopGuidance();return true;
  },
  greet:id=>residentUI?.greet(id)===true,
  prepare(mode){orienteerUI?.pause();stopMetroGlance();stopDrive();showRoutes(false);gameMenu?.close();if(mode==='controls')gameMenu?.open();},
 });
 toggle.onclick=()=>atlas.open();
 const postcardUI=mountPostcards(document,{plan:postcardPlan(config.layout),runtime,canvas,notice:roleNotice,
  stop(){stopDrive();stopMetroGlance();stopGuidance();}});
 const activityRolePort=window.WanderRoleNative?{
   role:()=>select.value,
   available:()=>!awaiting&&!roamTurn&&!arrival&&!arcadeGame&&!seatTravel&&!meetupUI?.active()&&
     actor==='player'&&!document.hidden&&viewState==='ready',
   async ask(role,world,options,activity){
    const {stage,side}=read();
    if(awaiting||roamTurn||arrival||arcadeGame||seatTravel||meetupUI?.active()||document.querySelector('dialog[open]')||
       actor!=='player'||document.hidden||viewState!=='ready'||stage!==2||side?.index!==4||select.value!==role)
     throw Error('等两人停好再问同伴。');
    const listen=activity?.interaction==='homeListen',duet=activity?.interaction==='riverduet';
    const at=({node,x,y,z})=>listen||duet?{node,x,y,z}:{node,x,z};
    awaiting=true;
    try{return await native.call({type:'choose',interaction:duet?'riverduet':listen?'homeListen':'roam',...(listen?{track:activity.track}:{}),role,session,stage,chapter:side.index,
     player:at(world.player),companion:at(world.companion),voiceForeground:true,options});}
    finally{awaiting=false;}
   },
   clearVoice:()=>voice.clear(),
   offerVoice:(role,receipt)=>voice.offer(role,receipt),
  }:null;
 duetUI=config.layout.riverJog?mountRiverDuet(document,{
  runtime,rolePort:activityRolePort,notice:roleNotice,cancelGuidance:stopGuidance,
  canAsk:()=>activityRolePort?.available()===true&&!isMoving()&&!conversations?.isOpen,
 }):null;
 let streetCamera=null,wardrobePhoto=wardrobePortraitChoice(localStorage),scoutFrame=readScoutFrame(localStorage);
 let lookFrames=wardrobeLookPhotoChoices(localStorage);
 const refreshLookFrames=()=>{lookFrames=wardrobeLookPhotoChoices(localStorage);};
 window.addEventListener('storage',e=>{
  if(e.storageArea===localStorage&&isLookPhotoStorageKey(e.key))refreshLookFrames();
 });
 const programmeFrame=config.layout.riverHome&&postcardUI?observeProgrammeFrame(window,localStorage):()=>null;
 const houseUI=config.layout.riverHome?mountHomeRoom(document,{
  runtime,notice:roleNotice,rolePort:activityRolePort,photos:()=>{
   const programme=programmeFrame();
   return [...wallPhotoChoices(sofaPhoto,riverPhoto,album),...(programme?[programme]:[]),
    ...(postcardUI?.choices()??[]),...(streetCamera?.photoChoices()??[]),...(wardrobePhoto?[wardrobePhoto]:[]),...lookFrames,...(scoutFrame?[scoutFrame]:[])];
  },
  pause(){parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();streetUI?.pause();},
  walk(role,id){
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);metroIntent=false;
   if(role==='companion')invalidateCompanion();return runtime.command(role,{type:'move',node:id});
  },
 }):null;
 const bedroomUI=mountBedroom(document,{
  runtime,notice:roleNotice,flowers:{place:()=>neighborhood.flowerPlace(),move:p=>neighborhood.moveFlowers(p)},
  walk(role,id){
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);metroIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
 });
 const closingSong=runtime.status().recordShopReady&&config.residentPlan?.some(p=>p.id==='ximen')?createClosingSong(localStorage):null;
 recordUI=mountRecordShop(document,{
  runtime,notice:roleNotice,clearNotice(){speech.hidden=true;speech.textContent='';},
  rolePort:activityRolePort,closingSong,
  returnForClosingSong:()=>residentUI?.navigate(config.residentPlan.find(r=>r.id==='ximen')),
  pauseOthers(){invalidateCompanion();streetUI?.pause();houseUI?.pause();theatreUI?.pause();shopUI?.pause();
   tofuUI?.pause();parcelUI?.pause();orienteerUI?.pause();stopDrive();showRoutes(false);},
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);metroIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
 });
 const outfits=mountUniformColors(document,runtime,localStorage,choice=>{wardrobePhoto=choice;},refreshLookFrames);
 const conversations=window.WanderRoleNative?mountGameConversations(document,{native,session,stopDrive,roleSelect:select,companionVoiceLevel:runtime.companionVoiceLevel,canCompanionVoiceLevel:runtime.canCompanionVoiceLevel,companionVisuals:runtime.companionVisuals,playCompanionVisual:runtime.playCompanionVisual,residents:config.residentPlan?.filter(p=>!p.visitor||p.id==='hashira_sanemi')}):null;
 const talkPartner=$('#talkPartner'),messageHint=$('#messageHint');
 const bedroomStory=document.createElement('button');bedroomStory.type='button';bedroomStory.id='bedroomStory';
 bedroomStory.textContent='和同伴聊聊此刻';bedroomStory.hidden=true;$('.chapterControls').prepend(bedroomStory);
 let messageHintTimer;
 function tellWhereToMessage(words){
  clearTimeout(messageHintTimer);
  messageHint.textContent=words;messageHint.hidden=false;
  messageHintTimer=setTimeout(()=>{messageHint.hidden=true;},3300);
 }
 $('#apiPotion').onclick=()=>conversations?conversations.openSettings():tellWhereToMessage('请在应用里打开角色 API 来选择模型和绑定角色。');

 $('#bookPotion').onclick=()=>{stopDrive();showRoutes(false);showBook('story');};
 function canTalkToPartner(role){
  const snapshot=runtime.snapshot(),{player,companion}=snapshot,status=runtime.status();
  return viewState==='ready'&&!document.hidden&&select.value===role&&!!role&&!status.vendingFocus&&
   teaLocalConversationAllowed(tea,snapshot,status)&&!cottageWallBetween(snapshot)&&Math.hypot(player.x-companion.x,player.y-companion.y,player.z-companion.z)<5.0;
 }
 function messageCompanion(arrival){
  const role=select.value;
  if(!conversations||!canTalkToPartner(role)||arrival?.role&&arrival.role!==role)return false;
  showRoutes(false);
  const site=seatedPortrait()?.site;
  const opened=conversations.open({speaker:'companion',role,name:select.selectedOptions[0].textContent,
   arrival,current:()=>canTalkToPartner(role),onClose:()=>runtime.setCompanionConversation(false),
   localAction:site?{label:portraitLabel(site),
    available:()=>select.value===role&&!portraitBusy&&!shooting&&seatedPortrait()?.site===site,
    run:()=>{void captureSeatedPortrait({role,expectedSite:site});}
   }:tea?{label:'邀同伴坐一会儿',
    available:()=>select.value===role&&!seatManual&&!awaiting&&!seatTravel&&!!seatOfferHere(),
    run:()=>{if(select.value===role)void requestSeat();}
   }:null,choices:()=>{
    const status=runtime.status(),{companion}=runtime.snapshot();
    return canRoam(status)&&!awaiting&&!companion.moving&&!companion.target
     ?roamOptions(roamPlaces,runtime.routeMeters).filter(choice=>choice.id!=='wait'):[];
   },enact(choice,words){
    if(!canTalkToPartner(role)||!canRoam(runtime.status()))return false;
    invalidateCompanion();
    if(!enactRoamChoice(runtime,[choice],choice.id))return false;
    const name=select.selectedOptions[0].textContent;
    roamTurn=choice.node?{name,role,node:choice.node,place:choice.place,position:runtime.snapshot().companion,lastProgress:performance.now()}:{name,role,follow:true};
    stopRoam.hidden=false;roleNotice(name+'：'+words);return true;
   },scene:()=>{
    const snapshot=runtime.snapshot(),{companion}=snapshot,status=runtime.status(),seat=status.teaSeat;
    const at=seat?.site==='river'&&seat.kind==='seated'?'河畔长椅。你们正并排坐着看河面':seat?.site==='sofa'&&seat.kind==='seated'?'河畔小屋的临水客厅。你们正并排坐在沙发上':seat?.site==='eastBench'&&seat.kind==='seated'?'东口长街。你们正坐在街边的红木长椅上':places.get(companion.node)??'东京街区';
    const grounded=teaConversationFacts(tea,snapshot,status)||runtime.companionHomeFacts();
    return (grounded||at+'。你的三维形象'+(body||select.selectedOptions[0].textContent)+'和玩家在附近。')+
     (grounded&&seat?.site==='sofa'&&seat.kind==='seated'?'你们正并排坐在沙发上。':'')+
     runtime.companionStreetWeather()+
     (outfits.label()&&(!grounded||grounded.includes('玩家也在这间房。'))?'玩家现在穿着'+outfits.label()+'。':'');
   }});
  if(opened)runtime.setCompanionConversation(true);
  return opened;
 }
 const bedroomSceneHere=role=>canTalkToPartner(role)&&canOpenBedroomScene(runtime.snapshot(),runtime.status());
 bedroomStory.onclick=()=>{
  const role=select.value;
  if(bedroomStory.hidden||bedroomStory.disabled||document.querySelector('dialog[open]'))return;
  if(!role){conversations?.openSettings();return;}
  if(!bedroomSceneHere(role))return;
  const point=({x,y,z})=>({x,y,z}),snap=runtime.snapshot();
  messageCompanion({id:'bedroom',role,positions:{player:point(snap.player),companion:point(snap.companion)},
   current:()=>bedroomSceneHere(role)});
 };
 talkPartner.onclick=()=>{
  if(document.querySelector('dialog[open]:not(.sceneConversation)'))return;
  messageHint.hidden=true;
  gameMenu?.close();
  if(!conversations){tellWhereToMessage('可以在应用里给角色发消息。');return;}
  if(residentUI?.dialog.open){
   residentUI.message();
   return;
  }
  if(messageCompanion()||residentUI?.message(true))return;
  if(select.value&&cottageWallBetween(runtime.snapshot())){tellWhereToMessage('你们之间隔着墙。走到门口或同一间房，就能和同伴说话。');return;}
  tellWhereToMessage(select.value?'走到同伴或街坊身边，就可以发消息。':'靠近一位街坊，或在「角色连接」选择同行角色。');
 };
 const neighborhood=mountNeighborhood(document,{
  runtime,sites:config.residentPlan??[],walk:guideTo,stopDrive,outfits,notice:roleNotice,
  clothControls:()=>actor==='player'&&!isMoving()&&viewState==='ready'&&!$('#chrome').classList.contains('clean'),
  openResident:person=>residentUI?.navigate(person),
  walkCompanion(id){
   const {teaSeat,restBusy}=runtime.status();
   if(teaSeat.kind!=='idle'||restBusy.companion||runtime.routeMeters('companion',id)===null)return false;
   stopDrive();stopGuidance();cancelHands(true);invalidateCompanion();
   return runtime.command('companion',{type:'move',node:id,requireClear:true});
  },
 });
 const rainStory=tea&&config.residentPlan?.some(p=>p.id==='xiaohua')?createRainStory(localStorage):null;
 const teaRainWalk=point=>guideTo({id:point.id,name:point.id===tea.street.id?'西边茶间街口':'西边茶间茶桌'});
 const rainStoryUI=mountRainStory(document,{plan:tea,story:rainStory,runtime,walk:teaRainWalk,notice:roleNotice,
  returnToTailor:()=>residentUI?.navigate(config.residentPlan.find(r=>r.id==='xiaohua'))});
 const residentUI=mountResidents(document,{
  plan:config.residentPlan,runtime,neighborhood,notice:roleNotice,closeRoutes:()=>showRoutes(false),
  rehearsal:{available:()=>!!rehearsalUI,start:()=>{updateHUD();return rehearsalUI?.start()===true;}},
  pauseMovement(){stopDrive();stopMetroGlance();cancelHands(true);},
  benchStory,benchStoryWalk:()=>guideTo({id:'river_bench_you',name:'河畔长椅'}),
  programmeWalk:postcardUI&&((spec)=>guideTo({id:spec.node,name:spec.label})),
  closingSong,recordWalk:()=>guideTo({id:RECORD.points.foyer.id,name:'河畔唱片铺'}),
  rainStory,rainWalk:toBench=>teaRainWalk(toBench?tea.player:tea.street),
  onScoutFrame:choice=>{scoutFrame=choice;},
  scoutWalk:point=>guideTo({id:point.id,name:'老街取景点旁'}),
  stopScoutWalk:()=>{if(guidedRoute?.point.id==='town_tailor_lookout')stopGuidance();},
  openBook:()=>showBook('story'),openSwatch:tea&&(()=>{updateHUD();$('#swatchRoute')?.click();}),online:conversations,
  directions:{suggest:()=>indoorDirections(mappedPlaces,runtime.snapshot().player,id=>runtime.routePreview('player',id)),
   open:id=>atlas.open(id)},
  walk(id){
   const place=mappedPlaces.find(p=>p.id===id&&p.resident);
   return !!place&&guideTo(place);
  },
 });
 const streetUI=mountStreetErrand(document,{
  plan:config.streetErrand,runtime,notice:roleNotice,closeRoutes:()=>showRoutes(false),
  pauseOthers(){parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();houseUI?.pause();},
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);metroIntent=false;stopIntent=false;mailIntent=false;
   if(role==='companion')invalidateCompanion();
   return runtime.command(role,{type:'move',node:id});
  },
 });
 const theatreUI=mountRiverTheatre(document,{
  runtime,notice:roleNotice,rolePort:activityRolePort,closeRoutes:()=>showRoutes(false),
  pauseOthers(){streetUI?.pause();houseUI?.pause();parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();},
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();cancelHands(true);stopMetroGlance();metroIntent=false;stopIntent=false;mailIntent=false;
   if(role==='companion')invalidateCompanion();else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id});
  },
 });
 meetupUI=window.WanderRoleNative?mountMeetup(document,{
  sites:meetupPlaces(config),runtime,notice:roleNotice,closeRoutes:()=>{if(atlas.dialog.open)atlas.dialog.close();showRoutes(false);},
  selection:()=>select.value?{id:select.value,name:select.selectedOptions[0].textContent}:null,
  canAsk:()=>!awaiting&&!roamTurn&&!arrival&&canRoam(runtime.status())&&!theatreUI.active()&&!conversations?.isOpen,
  prepare(){
   invalidateCompanion();stopDrive();stopMetroGlance();streetUI?.pause();houseUI?.pause();
   parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();
   if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
  },
  async request(role,world,options){
   const {stage,side}=read();
   if(stage!==2||side?.index!==4||document.hidden||role!==select.value)throw Error('先在街上停好再问。');
   const at=p=>({node:p.node,x:p.x,z:p.z});
   awaiting=true;
   try{return await native.call({type:'choose',interaction:'roam',role,session,stage,chapter:side.index,
    player:at(world.player),companion:at(world.companion),voiceForeground:true,options});}
   finally{awaiting=false;}
  },
  offerVoice:(role,receipt)=>voice.offer(role,receipt),
  chooseInvitedRole(id){
   const option=[...select.options].find(o=>o.value===id&&!o.dataset.builtin);
   if(!option)return null;
   // Invitation-specific binding is not a change to the user's default.
   select.value=id;return option.textContent;
  },
  canArrive:role=>!document.querySelector('dialog[open]')&&canTalkToPartner(role),
  onArrive({site,role,meetingInvitationId}){
   messageCompanion({id:site.id,role,meetingInvitationId,current:()=>canTalkToPartner(role)&&
    meetupComplete(site,runtime.snapshot(),runtime.status().loaded)});
  },
 }):null;
 if(chatMeetingInvite)meetupUI?.showInvitation(chatMeetingInvite);
 const shopUI=mountCornerShop(document,{
  runtime,notice:roleNotice,rolePort:activityRolePort,recordChanged:next=>mealUI?.sync(next),
  onWalletChanged:()=>neighborhood.refreshWallet(),
  arcadeOffer:()=>arcade&&(eastRecord.done?
   {label:'去双人街机赢体验券',go:()=>arcadeRoute.click()}:
   east?{label:'先去东广场解锁街机',go:()=>eastRoute.click()}:null),
  pauseOthers(){
   meetupUI?.cancel();theatreUI.pause();parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();
   streetUI?.pause();houseUI?.pause();
  },
  walk(role,id){
   stopDrive();cancelHands(true);stopMetroGlance();metroIntent=false;stopIntent=false;mailIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   // The full shop-to-home trip needs the same progress, stop and arrival
   // checkpoint as map navigation. Arrival does not place the food.
   if(role==='player'&&id===SHOP.points.home.id)return guideTo({id,name:'河畔小屋书桌'});
   if(runtime.command(role,{type:'move',node:id,requireClear:true})){showRoutes(false);return true;}
   return false;
  }
 });
 const giftUI=mountBedsideGift(document,{
  runtime,notice:roleNotice,hasShopHistory:()=>shopUI?.done()===true,
  pauseOthers(){invalidateCompanion();recordUI?.pause();shopUI?.pause();theatreUI.pause();houseUI?.pause();
   parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();streetUI?.pause();},
  walk(id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);
   if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command('player',{type:'move',node:id,requireClear:true});
  },
 });
 mealUI=mountHomeMeal(document,{
  runtime,notice:roleNotice,
  recordChanged(next){runtime.setHomeMeal(next);shopUI?.sync(next);},
  selection:()=>select.value?{id:select.value,name:select.selectedOptions[0].textContent}:null,
  available:()=>!!window.WanderRoleNative&&!awaiting&&!roamTurn&&!meetupUI?.active()&&!arrival&&!arcadeGame&&!seatTravel,
  walk(role,id,approved=false){
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);metroIntent=false;
   if(role==='companion'&&!approved)invalidateCompanion();
   else if(role==='player'&&runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
  async request(role,snap,mealChoice){
   const {stage,side}=read();
   if(document.hidden||awaiting||role!==select.value||stage!==2||side?.index!==4)throw Error('角色或位置变了。');
   const pos=p=>({node:p.node,x:p.x,z:p.z});
   awaiting=true;
   try{return await native.call({type:'choose',interaction:'homeMeal',role,session,stage,chapter:side.index,voiceForeground:true,
    player:pos(snap.player),companion:pos(snap.companion),mealChoice,options:[{id:'wait',label:'先不吃'},{id:'homeMeal',label:'吃自己那半份饭团'}]});}
   finally{awaiting=false;}
  }
 });
 const swatchUI=config.residentPlan?.length===4?mountTeaSwatch(document,{
  runtime,tea,layby:config.swatchLayby,unlocked:()=>residentUI?.done()===true,notice:roleNotice,closeRoutes:()=>showRoutes(false),
  pauseOthers(){
   invalidateCompanion();meetupUI?.cancel();theatreUI.pause();shopUI?.pause();mealUI?.cancel();
   streetUI?.pause();houseUI?.pause();parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();
  },
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);metroIntent=false;stopIntent=false;mailIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  }
 }):null;
 select.addEventListener("change",()=>swatchUI?.pause());
 lostUI=mountLostRoom(document,{
  runtime,rolePort:activityRolePort,notice:message=>{voice.clear();roleNotice(message);},closeRoutes:()=>showRoutes(false),
  pauseOthers(){
   invalidateCompanion();meetupUI?.cancel();theatreUI.pause();swatchUI?.pause();shopUI?.pause();
   streetUI?.pause();houseUI?.pause();parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();
  },
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);metroIntent=false;stopIntent=false;mailIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  }
 });
 const rehearsalUI=mountStreetRehearsal(document,{
  runtime,notice:roleNotice,dismissNotice(words){if(speech.textContent===words){speech.hidden=true;speech.textContent='';}},
  pauseOthers(){invalidateCompanion();recordUI?.pause();theatreUI.pause();swatchUI?.pause();shopUI?.pause();
   streetUI?.pause();houseUI?.pause();parcelUI?.pause();orienteerUI?.pause();tofuUI?.pause();showRoutes(false);},
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);metroIntent=false;stopIntent=false;mailIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
 });
 const homeSofaUI=config.layout.homeSofaSeats?mountHomeSofa(document,{
  layout:config.layout,runtime,notice:roleNotice,remember:()=>saveStandingCheckpoint(runtime.status(),true),
  rolePort:activityRolePort,canStage:()=>canRoam(runtime.status())&&!conversations?.isOpen,
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
 }):null;
 select.addEventListener('change',()=>homeSofaUI?.cancel());
 const riverSkips=config.layout.riverSkips?mountRiverSkips(document,{
  runtime,notice:roleNotice,
  prepare(){stopDrive();stopMetroGlance();invalidateCompanion();cancelHands(true);showRoutes(false);},
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);
   metroIntent=stopIntent=mailIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
 }):null;
 const picnic=mountEastPicnic(document,{layout:config.layout,runtime,notice:roleNotice,storage:localStorage,role:()=>select.value,
  walk(id){
   stopDrive();stopMetroGlance();cancelHands(true);showRoutes(false);
   if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command('player',{type:'move',node:id,requireClear:true});
  },
 });
 const bookshop=mountBookshopNote(document,{runtime,storage:localStorage,notice:roleNotice,
  walk(id){
   if(book.open)book.close();
   stopGuidance();
   if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return guideTo({id,name:id===SHOP.points.till.id?'暖灯便利店柜台':'临水客厅的茶几'});
  },
 });
 eastBenchUI=mountEastBench(document,{
  layout:config.layout,runtime,notice:roleNotice,rolePort:activityRolePort,
  canOpen:()=>canRoam(runtime.status())&&!isMoving()&&!conversations?.isOpen,
  prepare(){stopDrive();stopGuidance();stopMetroGlance();invalidateCompanion();showRoutes(false);},
  walk(role,id){
   stopDrive();stopMetroGlance();cancelHands(true);
   metroIntent=stopIntent=mailIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
 });
 select.addEventListener('change',()=>eastBenchUI?.cancel());
 const riverBenchUI=config.layout.riverBenchSeats?mountRiverBench(document,{
  runtime,notice:message=>{voice.clear();roleNotice(message);},closeRoutes:()=>showRoutes(false),
  dismissNotice(words){if(speech.textContent===words){speech.hidden=true;speech.textContent='';}},
  rolePort:activityRolePort,canStage:()=>canRoam(runtime.status())&&!conversations?.isOpen,
  riverNoteUnlocked:()=>shopUI?.hasOrderLetter('river-crew')===true,
  walk(role,id){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);
   metroIntent=stopIntent=mailIntent=false;
   if(role==='companion')invalidateCompanion();
   else if(runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   return runtime.command(role,{type:'move',node:id,requireClear:true});
  },
 }):null;
 select.addEventListener('change',()=>riverBenchUI?.cancel());
 const riverJogUI=config.layout.riverJog?mountRiverJog(document,{
  runtime,notice:roleNotice,closeRoutes:()=>showRoutes(false),
  rolePort:activityRolePort,canStage:()=>canRoam(runtime.status())&&!conversations?.isOpen,
  walk(role,node){
   if(actor!=='player')document.querySelector('[data-role="player"]').click();
   stopDrive();stopMetroGlance();cancelHands(true);invalidateCompanion();
   if(role==='player'&&runtime.snapshot().companionMode==='follow')runtime.command('companion',{type:'wait'});
   metroIntent=stopIntent=mailIntent=false;
   return runtime.command(role,{type:'move',node,requireClear:true});
  },
  beforeRun(){stopDrive();stopMetroGlance();invalidateCompanion();showRoutes(false);},
 }):null;
 // Exact launch destinations of the fixed routes. Multi-step activities
 // whose first stop depends on progress don't get a guessed distance.
 const activityDestinations={
  riverJogRoute:RIVER_JOG.tracks.player.start,recordShopRoute:RECORD.points.foyer,
  rehearsalRoute:REHEARSAL.left,lostRoute:LOST.points.player,
  homeRoute:HOME.points.player,theatreRoute:HOME.points.player,theatreWindRoute:HOME.points.player,
  homeVisit:HOME.points.player,mall:MALL.lobby,cornerShopRoute:SHOP.points.inside,
  photoRoute:photo?.player,teaRoute:tea?.player,metroRoute:metro?.entrance,
  eastRoute:east?.entrance,arcadeRoute:arcade?.exitPlayer,
  stopRoute:stop?.player,mailRoute:mail?.player,
 };
 const streetFold=mountStreetFold(document,{layout:config.layout,residents:config.residentPlan,runtime,
  notice:roleNotice,storage:localStorage,walk:guideTo,chapter:()=>read().side?.index,
  canPlay:status=>canRoam(status)&&!awaiting&&!conversations?.isOpen&&!theatreUI.active(),
 });
 const activityBoard=mountActivityBoard(document,{menu:explore,distanceFor(route,walkNode){
  const target=walkNode??activityDestinations[route]?.id;
  return target&&nodes.has(target)?runtime.routeMeters('player',target):null;
 },read(){
  const {side}=read(),status=runtime.status();
  const available=Object.fromEntries(['lostRoute','swatchRoute','photoRoute','teaRoute','metroRoute','eastRoute','arcadeRoute','southRoute','stopRoute','mailRoute','parcelRoute','orientRoute','tofuRoute','homeRoute','platesRoute','nightMapRoute','theatreRoute','theatreWindRoute','cornerShopRoute','recordShopRoute','rehearsalRoute','riverJogRoute'].map(id=>{
   const button=document.getElementById(id);
   return [id,!!button&&(!button.hidden||id==='southRoute'&&!!southUI||id==='mailRoute'&&!!mail||id==='tofuRoute'&&!!storefront)&&!button.disabled];
  }));
  return {ready:status.ready&&status.loaded.length>0,jobs:!!config.residentPlan?.length,commission:neighborhood.currentCommission(),streetFold:streetFold?.activity(),picnicStory:picnic?.activity(),bookshopStory:bookshop?.activity(),programmeStory:residentUI?.programmeProgress(),pendingShopCheckout:shopUI?.pendingCheckout(),pendingShopWork:shopUI?.pendingWork(),carrySnack:shopUI?.pendingCarry(),pendingHomeMeal:status.mealReady?mealUI?.pending():null,mall:status.mallReady,home:status.homeReady,main:!!guideState||!!side,chapter:side?.index,hint:guideState?.hint??$('#goal').textContent,available,
   earned:{lost:!!lostUI?.done(),swatch:!!swatchUI?.done(),photo:!!album,tea:!!teaBook.last,metro:metroRecord.done,east:eastRecord.done,arcade:arcadeSaved.plays>0,
    south:!!southUI?.hasSaved(),stop:!!stopRecord,mail:!!mailRecord,parcel:!!parcelUI?.done(),orient:!!orienteerUI?.done(),tofu:!!tofuUI?.done(),home:!!houseUI?.shared(),plates:!!streetUI?.done(),nightMap:!!residentUI?.done(),theatre:theatreUI.done(),theatreWind:theatreUI.windDone(),cornerShop:!!shopUI?.done(),recordShop:!!recordUI?.done(),rehearsal:!!rehearsalUI?.done(),riverJog:!!riverJogUI?.done()}};
 },pickMain(){
  const target=[guideMove,guideLocal,action].find(b=>!b.hidden&&!b.disabled);
  if(hud.open())target?.focus();
 },goTo(id,jobId){
  if(id==='streetFold'){streetFold?.open();return;}
  if(id==='posterProgrammeStory'){residentUI?.continueProgramme(jobId);return;}
  if(id==='bookshopStory'){bookshop?.goStage(jobId,()=>showBook('story'));return;}
  if(id==='eastPicnicStory'){picnic?.goStage(jobId,()=>showBook('story'));return;}
  if(id==='jobRecipient'){neighborhood.continueCommission(jobId);return;}
  if(id==='jobs'){neighborhood.openJobs();return;}
  if(id==='mall'||id==='homeVisit'){atlas.open(id==='mall'?MALL.lobby.id:HOME.points.player.id);return;}
  const shopWork=id==='cornerShopWork',mealResume=id==='homeMealResume';
  const control=document.getElementById(id);
  if(!shopWork&&!mealResume&&(!control||control.hidden||control.disabled))return;
  if(actor!=='player')document.querySelector('[data-role="player"]').click();
  if(id!=='parcelRoute')parcelUI?.pause();
  if(id!=='orientRoute')orienteerUI?.pause();
  if(id!=='tofuRoute')tofuUI?.pause();
  if(id!=='homeRoute')houseUI?.pause();
  if(id!=='platesRoute')streetUI?.pause();
  if(id!=='theatreRoute'&&id!=='theatreWindRoute')theatreUI.pause();
  if(id!=='cornerShopRoute'&&!shopWork)shopUI?.pause();
  if(id!=='recordShopRoute')recordUI?.pause();
  if(id!=='rehearsalRoute')rehearsalUI?.pause();
  if(id!=='swatchRoute')swatchUI?.pause();
  if(id!=='lostRoute')lostUI?.pause();
  // Closing the activity sheet is synchronous but outing controls cache the
  // last HUD sample, where an open dialogue still blocks their route.
  updateHUD();
  if(shopWork)shopUI?.resumeWork(jobId);else if(mealResume)mealUI?.resume(jobId);else control.click();
 }});
 $('#activityPotion').onclick=explore.onclick=()=>{orienteerUI?.pause();stopMetroGlance();stopDrive();showRoutes(false);activityBoard.open();};
 const hud=mountClearHud(document,{talk:talkPartner,activities:explore,openActivities:()=>activityBoard.open(),
  openMap:home=>atlas.open(home?'river_hut_reader':undefined),
  prepare(){closeStreetDialogue();gameMenu?.close();orienteerUI?.pause();stopMetroGlance();stopDrive();showRoutes(false);}
 });
 const minimap=mountMiniMap(document,{layout:config.layout,places:mappedPlaces,open:id=>atlas.open(guidedRoute?.place.id??id),dock:hud.dock,
  remainingRoute:id=>runtime.routePreview('player',id),residents:()=>runtime.residentLocations()});
 const jar=$('#hideHud'),potionMenu=$('#potionMenu');
 let jarTimer=null,jarHeld=false;
 function showPotions(show){
  potionMenu.hidden=!show;$('#chrome').classList.toggle('wander-menu-open',show);jar.setAttribute('aria-expanded',String(show));
  jar.setAttribute('aria-label',show?'收起漫游菜单':'展开漫游菜单');
 }
 function cleanScreen(){
  closeStreetDialogue();stopDrive();showRoutes(false);showPotions(false);$('#chrome').classList.add('clean');
  runtime.mark(null);$('#restore').hidden=false;$('#restore').focus();
 }
 jar.onpointerdown=()=>{jarHeld=false;jarTimer=setTimeout(()=>{jarHeld=true;cleanScreen();},560);};
 const releaseJar=()=>{clearTimeout(jarTimer);jarTimer=null;};
 jar.onpointerup=jar.onpointercancel=jar.onpointerleave=releaseJar;
 jar.oncontextmenu=e=>e.preventDefault();
 jar.onkeydown=e=>{if(e.key==='Escape'){showPotions(false);showRoutes(false);}if(e.key===' '&&e.shiftKey){e.preventDefault();cleanScreen();}};
 function closeStreetDialogue(){
  if(residentUI?.dialog.open)residentUI.dialog.close();
  conversations?.close();
  messageHint.hidden=true;
 }
 jar.onclick=()=>{
  if(!jarHeld){
   showRoutes(false);
   if(potionMenu.hidden){closeStreetDialogue();stopDrive();}
   showPotions(potionMenu.hidden);
  }
  jarHeld=false;
 };
 $('#restore').onclick=()=>{$('#chrome').classList.remove('clean');$('#restore').hidden=true;jarHeld=false;jar.focus();updateHUD();};
 let wanderPrefs=readWanderPrefs(null);
 try{wanderPrefs=readWanderPrefs(localStorage.getItem(WANDER_PREFS));}catch{}
 lightButton.after(clockButton);
 gameMenu=mountWanderMenu(document,{runtime,voice:{setEnabled(on){voice.setEnabled(on);conversations?.setVoiceEnabled(on);},setAutoplay(on){conversations?.setAutoplay(on);}},outfits,prefs:wanderPrefs,prepare(){closeStreetDialogue();stopDrive();showRoutes(false);},
  closeMenu:()=>showPotions(false),clean:cleanScreen});

 const streetCameraAllowed=(status=runtime.status())=>viewState==='ready'&&!document.hidden&&!document.querySelector('dialog[open]')&&
   !runtime.arcadeFocused()&&status.ready&&!status.vendingFocus&&!riverSkips?.active()&&!riverStars.active();
 streetCamera=mountStreetCamera(document,{runtime,isAllowed:streetCameraAllowed,layout:config.layout,
  visit:point=>guideTo({id:point.id,name:'拍摄地'}),
  prepare(){cleanScreen();$('#restore').hidden=true;},
  restore(){$('#chrome').classList.remove('clean');$('#restore').hidden=true;jarHeld=false;jar.focus();},
 });

 $('#dismissResident').onclick=()=>{runtime.dismissResident();$('#dismissResident').hidden=true;};
 const speechDock=$('#speechDock');
 function syncSpeech(){
  const hidden=!Array.from(speechDock.querySelectorAll('p,button:not(#dismissSpeech),span')).some(el=>!el.hidden);
  if(speechDock.hidden!==hidden)speechDock.hidden=hidden;
 }
 const speechObserver=new MutationObserver(syncSpeech);
 speechObserver.observe(speechDock,{subtree:true,attributes:true,attributeFilter:['hidden']});
 $('#dismissSpeech').onclick=()=>{
  cancelCloseKissOffer();
  if(runtime.status().greeting==='closeKiss')runtime.stopGreeting();
  for(const el of speechDock.querySelectorAll('p,span'))el.hidden=true;
  voice.clear();
 };
 syncSpeech();
 for(const b of controls){
  if(b.dataset.role)b.onclick=()=>{cancelCloseKissOffer();duetUI?.cancel();runtime.stopGreeting();cancelHands(true);stopDrive();if(b.dataset.role==='companion'){recordUI?.clearInvite();lostUI?.cancelInvite();if(roamTurn||meetupUI?.active())invalidateCompanion();}actor=b.dataset.role;$('.drive-label').textContent=actor==='player'?'自由移动':'控制同伴';for(const other of controls.filter(x=>x.dataset.role))other.setAttribute('aria-pressed',String(other===b));};
  if(b.dataset.node)b.onclick=()=>{duetUI?.cancel();stopMetroGlance();metroIntent=false;stopIntent=false;mailIntent=false;cancelHands(true);stopDrive();if(actor==='companion'){invalidateCompanion();}if(runtime.command(actor,{type:'move',node:b.dataset.node==='n12'&&actor==='companion'?'s12':b.dataset.node}))showRoutes(false);};
 }
 function startHandWalk(leader){
  const lane=handStations.walk,{view,side}=read(),status=runtime.status();
  if(['held','positioning','aligning','walking'].includes(status.handStatus)||invitation.pending()){
   cancelHands(false);showRoutes(false);updateHUD();return;
  }
  if(!status.walkRigReady){roleNotice('目前的这套人物模型还不支持牵手动作，换回默认人物就可以试。');return;}
  const local=runtime.nearbyHandWalk({playerLeads:leader==='player'});
  if(local){inviteHands('walk',local,leader);return;}
  if(!lane||!hands(view,side?.index,status,'walk')?.nearby){
   const far=Math.hypot(view.player.x-view.companion.x,view.player.z-view.companion.z)>3.05;
   const moving=view.player.moving||view.companion.moving||view.player.target!==null||view.companion.target!==null;
   roleNotice(far?'先走到同伴身边，停稳了再试。':moving?'先让两个人都停稳，再邀请牵手。':leader==='companion'?'附近没有找到可安全并肩走完的一小段路线，可以换个方向，或由你带路。':'附近还没有找到两人可以安全并肩站立的位置；请稍微调整站位再试。');return;
  }
  const spots=hands(view,side?.index,status,'walk');
  if(spots?.ready){inviteHands('walk',null,leader);return;}
  if(leader==='companion'){roleNotice('这里站不开。和同伴走到近处的平路，再请他牵你走。');return;}
  if(!spots?.player){
   if(!guideTo({...lane.player,name:'灯下牵手散步起点'}))roleNotice('灯下起点现在走不到。也可以和同伴靠近，在另一段平路上发出邀请。');
   return;
  }
  if(!spots.companion){approachHands('walk');return;}
  roleNotice('两人已经到起点，等人物和路面加载好再邀请。');
 }
 $('#follow').onclick=()=>startHandWalk('player');
 leadHands.onclick=()=>{if(!leadHands.hidden&&!leadHands.disabled)startHandWalk('companion');};
 const wheel=$('#sprint'),motion=$('#motionChoices');
 const restOption=document.createElement('button');
 restOption.type='button';restOption.dataset.motion='rest';restOption.hidden=true;motion.append(restOption);
 const socialOptions=['wave','nod'].map((id,i)=>{
  const b=document.createElement('button');b.type='button';b.dataset.motion=id;
  b.textContent=i?'点头示意':'挥手打招呼';b.hidden=true;
  b.style.right='145px';b.style.bottom=i?'51px':'1px';
  motion.append(b);return b;
 });
 const expressionTray=document.createElement('div');expressionTray.id='motionExpressionTray';motion.append(expressionTray);
 const kissInviteOption=document.createElement('button');
 kissInviteOption.type='button';kissInviteOption.dataset.motion='closeKiss';kissInviteOption.textContent='邀请亲亲';
 expressionTray.append(kissInviteOption);
 const kissPosition=()=>{
  const {player,companion}=runtime.snapshot();
  return [player,companion].map(a=>[a.x,a.y,a.z,a.node]).flat().join('|');
 };
 async function inviteCloseKiss(){
  if(actor!=='player'||kissOffer||awaiting||document.hidden||isMoving()||document.querySelector('dialog[open]'))return;
  const role=select.value;
  if(!role||!window.WanderRoleNative){roleNotice('先绑定同伴角色，再邀请他亲亲。');return;}
  if(runtime.status().greeting||!runtime.closeKissReady()){roleNotice('在平坦的地方面对面站稳、靠近一点再邀请。');return;}
  const offer={role,position:kissPosition()};kissOffer=offer;awaiting=true;
  roleNotice(kissWaiting);
  const current=()=>kissOffer===offer&&select.value===role&&!document.hidden&&!isMoving()&&!document.querySelector('dialog[open]')&&
   offer.position===kissPosition()&&!runtime.status().greeting&&runtime.closeKissReady();
  try{
   const reply=await native.call({type:'gameChat',session,speaker:'companion',role,voiceForeground:true,
    message:'可以亲一下吗？',recent:[],options:[],visuals:['closeKiss'],
    scene:'你和玩家站在街区面对面。玩家发出亲吻邀请；还没有发生任何接触。'});
   if(!current())return;
   const words=typeof reply?.speech==='string'?reply.speech.trim().slice(0,160):'';
   if(acceptedCloseKiss(reply)){
    if(!runtime.startGreeting('player','closeKiss')){roleNotice('这个位置对不上，先不亲。');return;}
    if(words){roleNotice(words);voice.offer(role,reply.voiceReceipt);}
    else{speech.hidden=true;speech.textContent='';}
   }else{
    roleNotice(words||'同伴这次没有答应。');
    if(words)voice.offer(role,reply.voiceReceipt);
   }
  }catch(e){if(current())roleNotice(e.message);}
  finally{if(kissOffer===offer)cancelCloseKissOffer();awaiting=false;}
 }
 const expressionOptions=[['blowKiss','飞吻'],['smile','微笑'],['brow','挑眉'],['pout','抿嘴皱眉'],['surprise','惊讶'],['coverLaugh','捂嘴笑'],['happy','开心笑'],['sad','失落'],['shy','害羞'],['shrug','摊手'],['cheer','庆祝']].map(([id,label])=>{
  const b=document.createElement('button');b.type='button';b.dataset.motion=id;b.textContent=label;b.hidden=true;
  expressionTray.append(b);return b;
 });
 const comicToggle=document.createElement('button');comicToggle.type='button';comicToggle.dataset.motion='comicMenu';comicToggle.textContent='近身互动';expressionTray.append(comicToggle);
 const comicPad=document.createElement('div');comicPad.id='motionComicPad';comicPad.hidden=true;motion.append(comicPad);
 const comicNote=document.createElement('span');comicNote.textContent='近身动作 · 手部对位';comicPad.append(comicNote);
 for(const [id,label] of comicChoices){
  const b=document.createElement('button');b.type='button';b.dataset.motion=id;b.textContent=label;comicPad.append(b);
 }
 const gestures=[...motion.querySelectorAll('[data-motion]')];
 let wheelPointer=null,wheelTimer=null,held=false,choice=null;
 function highlight(option){
  choice=option;
  gestures.forEach(button=>button.toggleAttribute('data-preview',button===option));
 }
 function hideMotionChoices(){
  highlight(null);motion.hidden=true;comicPad.hidden=true;expressionTray.hidden=false;
  wheel.setAttribute('aria-expanded','false');
 }
 function showMotionChoices(){
  const bed=$('#bedroomPlayer');
  restOption.hidden=!bed||bed.hidden||bed.disabled;
  if(!restOption.hidden)restOption.textContent=bed.textContent;
  const supported=runtime.canGesture(actor)&&runtime.canGesture(actor==='player'?'companion':'player');
  for(const b of socialOptions)b.hidden=!supported;
  for(const b of expressionOptions)b.hidden=!supported||!runtime.canGesture(actor,b.dataset.motion);
  for(const option of comicPad.querySelectorAll('button'))option.hidden=!runtime.canGesture(actor,option.dataset.motion);
  kissInviteOption.hidden=!runtime.canGesture(actor,'closeKiss');
  comicToggle.hidden=!comicPad.querySelector('button:not([hidden])');
  motion.hidden=false;wheel.setAttribute('aria-expanded','true');
 }
 function gait(type){
  running=type==='run';wheel.textContent=running?'跑步':'走路';
  wheel.setAttribute('aria-pressed',String(running));wheel.setAttribute('aria-label','移动方式：'+wheel.textContent);
  for(const role of ['player','companion'])runtime.command(role,{type});
 }
 function takeMotion(type){
  if(type==='closeKiss'){hideMotionChoices();void inviteCloseKiss();return;}
  if(type==='comicMenu'){
   if(actor!=='player')return;
   highlight(null);expressionTray.hidden=true;comicPad.hidden=false;comicPad.querySelector('button:not([hidden])')?.focus();return;
  }
  if(comicCue(type)){
   if(actor==='player'&&!document.hidden&&!document.querySelector('dialog[open]')&&!isMoving()&&!runtime.startGreeting('player',type))
    roleNotice('靠近同伴、面对面站稳，身后要有空地。');
  }else if(type==='rest'){
   const bed=$('#bedroomPlayer');if(bed&&!bed.hidden&&!bed.disabled)bed.click();
  }else if(type==='wave'||type==='nod'||expressionOptions.some(b=>b.dataset.motion===type)){
   if(!document.hidden&&!document.querySelector('dialog[open]')&&!isMoving()){
    if(!runtime.startGreeting(actor,type))roleNotice(type==='wave'?'靠近同伴、两人停稳后再试。挥手要给手臂留点位置。':'靠近同伴，两人停稳后再试。');
   }
  }else gait(type);
  hideMotionChoices();
 }
 wheel.onkeydown=e=>{
  if(e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();showMotionChoices();gestures.find(button=>!button.closest('[hidden]'))?.focus();}
  if(e.key==='Escape')hideMotionChoices();
 };
 wheel.onpointerdown=e=>{
  if(e.button!==0)return;
  wheelPointer={id:e.pointerId,x:e.clientX,y:e.clientY};held=false;
  wheel.setPointerCapture(e.pointerId);
  wheelTimer=setTimeout(()=>{showMotionChoices();held=true;},430);
 };
 wheel.onpointermove=e=>{
  if(wheelPointer?.id!==e.pointerId||Math.hypot(e.clientX-wheelPointer.x,e.clientY-wheelPointer.y)<12)return;
  if(!held){clearTimeout(wheelTimer);showMotionChoices();held=true;}
  let closest=null,gap=49;
  for(const option of gestures){
   if(option.hidden||option.closest('[hidden]'))continue;
   const {x,y,width,height}=option.getBoundingClientRect();
   const near=Math.hypot(e.clientX-x-width/2,e.clientY-y-height/2);
   if(near<gap){closest=option;gap=near;}
  }
  highlight(closest);
 };
 wheel.onpointerup=e=>{
  if(wheelPointer?.id!==e.pointerId)return;
  wheelPointer=null;clearTimeout(wheelTimer);
  if(held&&choice)takeMotion(choice.dataset.motion);
 };
 wheel.onpointercancel=()=>{
  wheelPointer=null;clearTimeout(wheelTimer);hideMotionChoices();
 };
 wheel.onclick=()=>{
  if(held){held=false;return;}
  if(!motion.hidden){hideMotionChoices();return;}
  gait(running?'walk':'run');
 };
 motion.addEventListener('keydown',e=>{
  if(e.key==='Escape'){hideMotionChoices();wheel.focus();}
 });
 for(const option of gestures)option.onclick=()=>{takeMotion(option.dataset.motion);wheel.focus();};
 document.addEventListener('pointerdown',e=>{
  if(!motion.hidden&&!motion.contains(e.target)&&!wheel.contains(e.target))hideMotionChoices();
 },{passive:true});
 $('#zoomIn').onclick=()=>runtime.zoom(-.9);$('#zoomOut').onclick=()=>runtime.zoom(.9);
 const compass={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
 addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.querySelector('.sceneConversation[open]')&&!document.querySelector('dialog[open]:not(.sceneConversation)')){
   e.preventDefault();closeStreetDialogue();
  }
 });
 addEventListener('keydown',e=>{if(compass[e.key]&&!e.repeat&&!document.querySelector('dialog[open]')&&!runtime.status().vendingFocus&&!book.open&&!vending.open&&!envelope.open&&!consent.open&&!tasting.menu.open&&!placement.open&&!residentUI?.dialog.open&&!conversations?.isOpen&&!activityBoard.dialog.open&&!e.target?.matches?.('select,input,textarea,[contenteditable]')){e.preventDefault();keys.set(e.key,compass[e.key]);applyDrive();}});
 addEventListener('keyup',e=>{if(keys.delete(e.key))applyDrive();});
 addEventListener('blur',stopDrive);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelCloseKissOffer();duetUI?.cancel();portraitEpoch++;stopGuidance();recordUI?.pause();mealUI?.cancel();meetupUI?.cancel();streetUI?.pause();houseUI?.pause();tofuUI?.pause();parcelUI?.pause();orienteerUI?.pause();runtime.followCourseCompanion(false);focusPickup(false);if(tasting.menu.open)tasting.menu.close();if(placement.open)placement.close();if(residentUI?.dialog.open)residentUI.dialog.close();conversations?.close();if(roamTurn||stationPending||teaPending||arrival?.tea||seatOffer||seatTravel||seatLine||cupInvite||cupPlay||eastPending||arrival?.east||arcadeGame||arcadeWait||southUI?.isOpen())invalidateCompanion();stopMetroGlance();cancelHands(true);voice.clear();stopDrive();points.clear();point=null;pinch=null;cabinetTap=null;deskPropTap=null;residentTap=null;metroSignTap=null;
  // Android can kill a background WebView before pagehide; save only the
  // safe standing checkpoint after the existing interruption has stopped motion.
  saveStandingCheckpoint(runtime.status(),true);
 }});
 southUI=mountSouthStreet({plan:southPlan(config),runtime,read,unlocked:()=>eastRecord.done,select,native,session,voice,roleNotice,
  beforeWalk(){stopDrive();cancelHands(true);runtime.inspectEast();stopMetroGlance();},
  hideRoutes:()=>showRoutes(false),openBook(){showBook('story');}});
 parcelUI=mountParcelRelay({doc:document,plan:parcelPlan,runtime,read,hideRoutes:()=>showRoutes(false),notice:roleNotice,
  roleChoice:window.WanderRoleNative?{
   role:()=>select.value||null,
   async choose(role,view){
    const {stage,side}=read();
    if(awaiting||document.hidden||role!==select.value||stage!==2||side?.index!==4)throw Error('本轮已取消');
    const position=p=>({node:p.node,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100});
    awaiting=true;
    try{return await native.call({type:'choose',role,session,stage,chapter:side.index,voiceForeground:true,
     player:position(view.player),companion:position(view.companion),options:RELAY_CHOICES});}
    finally{awaiting=false;}
   }
  }:null,walk(who,id){
  stopDrive();cancelHands(true);stopMetroGlance();runtime.leaveTeaFocus?.();focusPickup(false);
  if(who==='companion')invalidateCompanion();else runtime.command('companion',{type:'wait'});
  return runtime.command(who,{type:'move',node:id});
 }});
 orienteerUI=mountOrienteer({doc:document,plan:course,runtime,read,notice:roleNotice,
  unlocked:()=>!!southUI?.hasSaved(),hideRoutes:()=>{parcelUI?.pause();showRoutes(false);},
  hold(){stopDrive();invalidateCompanion();runtime.command('player',{type:'wait'});runtime.command('companion',{type:'wait'});},
  lead(role){
   document.querySelector('[data-role="'+role+'"]').click();
   const towardsStreet=2.82,delta=Math.atan2(Math.sin(towardsStreet-cameraYaw),Math.cos(towardsStreet-cameraYaw));
   cameraYaw=towardsStreet;runtime.orbit(delta,0);
  },
  walk(role,id){stopDrive();return runtime.command(role,{type:'move',node:id});}
 });
 tofuUI=mountTofuPostcard({doc:document,plan:storefront,runtime,read,notice:roleNotice,
  unlocked:()=>eastRecord.done&&!!southUI?.hasSaved(),hideRoutes:()=>{orienteerUI?.pause();parcelUI?.pause();showRoutes(false);},
  walk(role,id){stopDrive();stopMetroGlance();cancelHands(true);if(role==='player')runtime.command('companion',{type:'wait'});else invalidateCompanion();return runtime.command(role,{type:'move',node:id});}
 });
 // Keep stable labels out of repeated DOM writes; compute the final
 // instruction and arrival text before publishing each of them once.
 function hudText(node,text){
  if(node.textContent!==text)node.textContent=text;
 }
 let seenComicMiss=0;
 // Reflected form attributes and data-* emit a DOM mutation even when the
 // value is unchanged. Keep gameplay/arrival polling, but only publish deltas.
 function hudFlag(node,key,value){
  const next=Boolean(value);
  if(node[key]!==next)node[key]=next;
 }
 function hudDatum(key,value){
  const next=String(value),data=document.body.dataset;
  if(data[key]!==next)data[key]=next;
 }
 function updateHUD(){
  if(document.hidden||viewState!=='ready')return;
  syncLight();
  const snap=runtime.snapshot(),status=runtime.status(),stage=puzzle.step(snap);
  const dialogOpen=document.querySelector('dialog[open]');
  if(kissOffer&&(dialogOpen||select.value!==kissOffer.role||snap.player.moving||snap.companion.moving||
    snap.player.target||snap.companion.target||kissOffer.position!==kissPosition()))cancelCloseKissOffer();
  const gestureCovered=status.greeting&&dialogOpen;
  if(status.comicMiss>seenComicMiss){
   seenComicMiss=status.comicMiss;
   if(!dialogOpen&&listen.hidden)roleNotice('这次动作没对上，双方没有触碰。站稳后可以再试。');
  }
  if(gestureCovered)runtime.stopGreeting();
  const playing=gestureCovered?'':status.greeting??'';
  if((document.body.dataset.greeting??'')!==playing)hudDatum('greeting',playing);
  if(handLeadInput.needsReplay(status))applyDrive(status);
  if(roamTurn?.node){
   const turn=roamTurn,body=snap.companion,now=performance.now();
   if(body.target!==turn.node){
    roamTurn=null;hudFlag(stopRoam,'hidden',true);roleNotice(turn.name+'的这段探索已经中断。');
   }else if(Math.hypot(body.x-turn.position.x,body.y-turn.position.y,body.z-turn.position.z)>.08){
    turn.position=body;turn.lastProgress=now;
   }else if(now-turn.lastProgress>4000){
    clearRoam();roleNotice(turn.name+'在路上被挡住，已经停下。');
   }
  }else if(roamTurn?.follow&&snap.companionMode!=='follow'){
   roamTurn=null;hudFlag(stopRoam,'hidden',true);
  }
  guidanceStatus(snap.player);
  minimap.refresh(snap.player,guidedRoute?.point.id,status.residents,guidedRoute?.place.id,snap.companion);
  if(status.loaded.length)hud.ready();
  if(stage!==lastStage){lastStage=stage;runtime.firstLanterns(stage);try{localStorage.setItem(key,String(stage));}catch{}}
  const part=story.inspect(snap,stage);
  runtime.setOpeningLetter?.(stage,part?.index);
  const inActualHome=(status.homeReady&&inHome(snap.player))||
   (status.bedroomReady&&(inBedroom(snap.player,-.025)||inHomeLounge(snap.player,-.025)));
  hud.opening(stage===0&&status.loaded.length>0&&!inActualHome);
  hud.storyNotes(openingNotes(part?.index));
  guideState=firstStep({view:snap,stage,side:part});
  const atMall=status.mallReady&&inMall(snap.player);
  hudFlag(guide,'hidden',!guideState||atMall);
  if(guideState){
   if(guideTitle.textContent!==guideState.title)guideTitle.textContent=guideState.title;
   const canMove=guideState.kind==='walk',invite=canMove&&guideState.role==='companion'&&!!select.value;
   hudFlag(guideMove,'hidden',!canMove);hudFlag(guideMove,'disabled',!status.loaded.length||(invite&&awaiting));
   const departure=canMove&&guideState.role==='player'&&openingPairDeparture(snap,stage,part,nodes,false);
   const manualPair=departure&&!!select.value;
   hudFlag(guideLocal,'hidden',!invite&&!manualPair);hudFlag(guideLocal,'disabled',!status.loaded.length);
   const localVerb=manualPair?'手动一起去街尾':'自己操作同伴';
   if(guideLocal.textContent!==localVerb)guideLocal.textContent=localVerb;
   const verb=departure&&!manualPair?'一起去街尾':guideState.role==='companion'?(invite?(awaiting?'正在等同伴回答…':'问同伴要不要过去'):'让同伴走到'+guideState.place):'走到'+guideState.place;
   if(guideMove.textContent!==verb)guideMove.textContent=verb;
  }
  const hs=hands(snap,part?.index,status),ws=hands(snap,part?.index,status,'walk'),phase=status.handStatus;
  if(invitation.pending()&&!(pendingLane?runtime.localHandStartMatches(pendingLane):(pendingIntent==='walk'?ws:hs)?.ready))cancelHands(true);
  const busyHands=invitation.pending()||['held','positioning','aligning','walking'].includes(phase);
  const focus=invitation.pending()?pendingIntent:status.handMode;
  hudFlag(leadHands,'hidden',!select.value||!window.WanderRoleNative||!status.walkRigReady||!!busyHands);
  hudFlag(leadHands,'disabled',!!awaiting||actor!=='player');
  hudFlag(handWalk,'hidden',!hs?.nearby||!status.handRigReady||!!busyHands||(hs.player&&hs.companion)||!!ws?.ready);
  hudText(handWalk,hs?.player?'让同伴站到旁边':'到灯下并肩位');
  hudFlag(strollWalk,'hidden',!ws?.nearby||!status.walkRigReady||!!busyHands||(ws.player&&ws.companion)||!!hs?.ready);
  hudText(strollWalk,ws?.player?'请同伴到散步位':'去散步起点');
  hudFlag(handAction,'hidden',busyHands?focus!=='hold':!hs?.ready);
  hudFlag(strollAction,'hidden',busyHands?focus!=='walk':!ws?.ready);
  const handControlsDisabled=phase==='releasing'||(awaiting&&!busyHands);
  hudFlag(handAction,'disabled',handControlsDisabled);hudFlag(strollAction,'disabled',handControlsDisabled);
  hudText(handAction,phase==='held'?'松手':busyHands?'取消牵手':'邀请牵手');
  hudText(strollAction,phase==='walking'?'松手停下':busyHands?'取消散步':'邀请牵手散步');
  if(status.walkOutcome!==lastOutcome){
   lastOutcome=status.walkOutcome;
   if(lastOutcome==='arrived')showHandNote('这一小段路，一起走完啦。');
   if(lastOutcome==='blocked')showHandNote('前面没走通，你们停下了。');
   if(lastOutcome==='cancelled')showHandNote('已经松手，可以各自走了。');
  }
  if(phase==='positioning')showHandNote('正在各自走到并肩的位置…');
  else if(phase==='held')showHandNote('你们正在牵手。');
  else if(phase==='walking')showHandNote(status.playerLeadsHands
   ?status.handPathBlocked?'这里并肩过不去。还牵着手，换个方向试试。':'牵着手呢。推摇杆带路，停下来也不会松手。'
   :'同伴正牵着你往前走。推摇杆或点「松手停下」可结束。');
  else if(phase==='unreachable'&&!status.walkOutcome)showHandNote('这次站姿没有牵到，可以重新站好。');
  else if(phase==='idle'&&['你们正在牵手。','两人正在靠近手掌…','先牵好，再慢慢走…','同伴正牵着你往前走。推摇杆或点「松手停下」可结束。','牵着手呢。推摇杆带路，停下来也不会松手。','这里并肩过不去。还牵着手，换个方向试试。'].includes(handNote))showHandNote('');
  hudFlag(handStatus,'hidden',!handNote||(!hs?.nearby&&!ws?.nearby&&!busyHands&&!lastOutcome));
  hudDatum('hands',phase??'idle');
  hudDatum('walkOutcome',status.walkOutcome??'');
  if(['held','walking'].includes(phase)&&Number.isFinite(status.handGap)&&Number.isFinite(status.palmGap)){
   hudDatum('wristGap',String(status.handGap));hudDatum('palmGap',String(status.palmGap));
  }else{delete document.body.dataset.wristGap;delete document.body.dataset.palmGap;}
  const posing=photoState(photo,snap,part?.index,status.loaded);
  const stopStatus=stopState(stop,snap,{chapter:part?.index,photo:!!album,record:stopRecord,loaded:status.loaded});
  const mailStatus=mailState(mail,snap,{chapter:part?.index,album,record:mailRecord,loaded:status.loaded});
  const mailOn=!!mailStatus&&(mailStatus.nearby||(mailIntent&&!stopStatus?.nearby))&&!posing?.player;
  const stopOn=!mailOn&&!!stopStatus&&(stopIntent||stopStatus.nearby)&&!posing?.canShoot&&!posing?.player;
  hudFlag(mailRoute,'hidden',!mailStatus);
  hudFlag(mailAction,'hidden',!mailOn||!(mailStatus?.canFile||(mailStatus?.filed&&mailStatus.nearby)));
  if(!mailAction.hidden)hudText(mailAction,mailStatus.filed?'读留存的信':'给未来留封信');
  hudFlag(mailHelp,'hidden',!mailOn||!mailStatus?.player||mailStatus.filed||mailStatus.partner);
  const mailGoal=mailStatus?.filed?'那封信已收进纪念册。':!mailStatus?.player?'去老屋门前，找墙上的信箱。':
   !mailStatus.partner?'在信箱前等同伴到旁边。':!mailStatus.ready?'等门前街景载入。':'都到了，把这张合影留给未来的你们。';
  hudFlag(stopRoute,'hidden',!stopStatus);
  hudFlag(stopAction,'hidden',!stopOn||!(stopStatus?.canTrade||(stopStatus?.spent&&stopStatus.nearby)));
  updatePickup(status);
  if(!stopAction.hidden)hudText(stopAction,stopStatus.waiting&&status.vendingReady?'去取饮品':stopStatus.spent?'看小票':'挑饮品');
  hudFlag(stopHelp,'hidden',!stopOn||!stopStatus?.player||!stopStatus.hasStamp||stopStatus.partner);
  const stopGoal=!stopStatus?'':stopStatus.waiting?'饮品在贩卖机取货口，走开也会留着。':stopStatus.spent?'两瓶饮品的小票已经收进纪念册。':
    !stopStatus.hasStamp?'先在街灯下留一张合影，就有一枚漫游章。':
    !stopStatus.player?'去贩卖机前的小圈。':!stopStatus.partner?'你到了，等同伴站到旁边。':
    !stopStatus.ready?'都到齐了，等贩卖机加载好。':'都到了，给你们挑两瓶饮品吧。';
  const ag=arcadeState(arcade,snap,eastRecord.done,status.loaded,part?.index);
  const arcadeOn=!!ag&&ag.near&&(ag.inside||ag.partnerInside||(eastRecord.done||arcadeIntent)&&Math.hypot(snap.player.x-arcade.entry.x,snap.player.z-arcade.entry.z)<3.5);
  if(arcadeGame&&!ag?.canPlay){dropArcade();roleNotice('有人离开了台前，这局先结束，不计入纪念票。');}
  const av=currentArcade();showArcade(av);
  hudFlag(arcadeRoute,'hidden',!ag);
  hudFlag(arcadeEnter,'hidden',!arcadeOn||!ag.unlocked||!ag.ready||ag.playerAt||!!av);
  hudFlag(arcadeEscort,'hidden',!arcadeOn||!ag.unlocked||!ag.ready||!ag.playerAt||ag.partnerAt||!!av);
  hudFlag(arcadeExit,'hidden',!arcadeOn||!ag.unlocked||!(ag.inside||ag.partnerInside)||!!av);
  hudText(arcadeExit,ag?.inside?'走出街机房':'请同伴走出来');
  hudFlag(arcadeStart,'hidden',!arcadeOn||!ag.canPlay||!!av);
  hudFlag(sequenceStart,'hidden',!arcadeOn||!ag.canPlay||!!av);
  const sequence=av?.kind==='sequence',preview=sequence&&av.phase==='preview';
  hudFlag(lookLeft,'hidden',sequence);hudFlag(lookRight,'hidden',sequence&&!preview);
  if(sequence)hudText(lookRight,'记好了，切到右台');
  hudFlag(leftKeys[0].parentElement,'hidden',sequence&&!preview);
  hudFlag(rightKeys[0].parentElement,'hidden',preview);
  hudText(arcadeStart,arcadeSaved.plays?'再玩一局':'开始同频灯格');
  hudFlag(arcadePanel,'hidden',!av);hudFlag(arcadeAsk,'hidden',!av||arcadeLocal||av.pickedRight!==null||!!av.feedback||av.done);
  hudFlag(arcadeAsk,'disabled',awaiting);hudFlag(arcadePractice,'hidden',!av||arcadeLocal||av.done);
  hudFlag(arcadeNext,'hidden',!av||!av.feedback&&!av.done);
  hudText(arcadeNext,av?.done||av?.feedback==='hit'&&av.round===2?'保存双人纪念票':av?.feedback==='miss'?'换一排再试':'下一轮');
  if(sequence){
   hudText(arcadeNext,av.done||av.feedback==='hit'&&av.round===2?'保存灯序成绩':av.feedback==='miss'?'换一组灯序再试':'看下一组灯序');
   const length=arcadeSequenceLength(av.round),title='灯序 '+Math.min(av.round+1,3)+' / 3 · ';
   hudText(arcadeText,title+(av.done?'挑战完成。':preview?'从左到右记下 '+length+' 个图案，不限时。':
    av.feedback==='hit'?'这一组全对！':av.feedback==='miss'?'顺序没对上。':'已按对 '+av.cursor+' / '+length+'，继续按下一个。'));
   for(const [i,b] of leftKeys.entries()){
    hudText(b,preview&&av.left[i]!=null?(i+1)+' · '+ARCADE_ICONS[av.left[i]]:'');
    hudFlag(b,'disabled',true);hudFlag(b,'hidden',!preview||av.left[i]==null);b.setAttribute('aria-pressed','false');
   }
   for(const [i,b] of rightKeys.entries()){
    hudText(b,preview?'':ARCADE_ICONS[av.right[i]]);
    hudFlag(b,'hidden',preview);hudFlag(b,'disabled',av.phase!=='input');b.setAttribute('aria-pressed',String(av.pickedRight===i));
   }
  }else if(av){
   hudText(arcadeText,av.done?'三组灯都接通了。':av.feedback==='miss'?'这两格不一样。':av.feedback==='hit'?'两台灯接上啦！':'第 '+(av.round+1)+' / 3 轮，找两台都有的图案。');
   for(const [i,b] of leftKeys.entries()){
    hudText(b,ARCADE_ICONS[av.left[i]]);hudFlag(b,'disabled',av.pickedLeft!==null||!!av.feedback||av.done);
    b.setAttribute('aria-pressed',String(av.pickedLeft===i));
   }
   for(const [i,b] of rightKeys.entries()){
    hudText(b,ARCADE_ICONS[av.right[i]]);hudFlag(b,'disabled',av.pickedRight!==null||!!av.feedback||av.done);hudFlag(b,'hidden',!arcadeLocal);
    b.setAttribute('aria-pressed',String(av.pickedRight===i));
   }
  }
  const arcadeGoal=!ag?.unlocked?'先找齐东广场的两块牌，收好明信片会开门。':
   !ag.ready?'店里正在亮灯。':sequence?'先记住灯序，再在右台还原。':av?'按自己台面上和对方重复的那个图案。':
   !ag.playerAt?'穿过玻璃门，到左边街机前。':!ag.partnerAt?'左台到了，再请同伴去右台。':'两台都有人，可以一起打灯格。';
  hudDatum('arcadeUnlocked',String(!!ag?.unlocked));
  hudDatum('arcadeInside',String(!!ag?.inside));
  hudDatum('arcadeRound',av?String(av.round+1):'idle');
  const cabinetView=runtime.arcadeFocused();
  const lensMode=sequence?(preview?'sequence-preview':'sequence-input'):cabinetView==='right'&&!arcadeLocal?'watch':cabinetView??'pair';
  if(lensLabel!==lensMode){
   lensLabel=lensMode;
   hudDatum('arcadeFocus',cabinetView??'pair');
   lookLeft.setAttribute('aria-pressed',String(cabinetView==='left'));lookRight.setAttribute('aria-pressed',String(cabinetView==='right'));
   if(!sequence){
    hudText(lookLeft,cabinetView==='left'?'返回双人视角':'看左台');hudText(lookRight,cabinetView==='right'?'返回双人视角':'看右台');
   }
   hudFlag(lensStatus,'hidden',!cabinetView);
   if(cabinetView)hudText(lensStatus,sequence?(preview?'看左台，准备好再切换。':'点右台屏幕上的图案，或用按键。'):lensMode==='watch'?'这是同伴的台。可以看，按哪格由同伴选。':'点机器屏幕上的图案，或用下方按钮。');
  }
  hudDatum('arcadeMatch',av?.feedback??'none');
  hudDatum('arcadePlays',String(arcadeSaved.plays));
  const es=status.teaSeat.site==='eastBench'?null:eastState(east,snap,eastCtx(part?.index));
  const eastOn=!!es&&(es.nearSquare||eastIntent&&snap.player.target===east.entrance.id)&&!busyHands&&!arcadeOn;
  if(eastPending&&!eastReplyMatches(eastPending,east,snap,eastCtx(part?.index)))invalidateCompanion();
  if(arrival?.east&&!es?.nearSquare)invalidateCompanion();
  if(eastAnswer.open&&!es?.canAnswer) eastAnswer.close();
  const readEast=es?.playerAt&&!(es.clues&1)?'player':es?.partnerAt&&!(es.clues&2)?'companion':null;
  hudFlag(eastRoute,'hidden',!es);
  hudFlag(eastWalk,'hidden',!eastOn||!es.nearSquare||es.done||es.playerAt);
  hudFlag(eastHelp,'hidden',!eastOn||!es.nearSquare||!es.canAsk);
  hudFlag(eastHelp,'disabled',awaiting);
  hudText(eastHelp,select.value&&!eastFallback?'问同伴要不要看另一块':'请同伴去另一块牌');
  hudFlag(eastRead,'hidden',!eastOn||!es.nearSquare||!readEast||es.done);
  hudText(eastRead,readEast===status.eastFocus?'记下这块牌':readEast==='player'?'看看第一块牌':'看看同伴找到的牌');
  hudFlag(eastProof,'hidden',!eastOn||!es.nearSquare||!(es.done||es.canAnswer));
  hudText(eastProof,es?.done?'翻看东广场明信片':'拼一拼两块牌的记号');
  const eastGoal=es?.done?'你们的东广场明信片已存好。':!es?.nearSquare?'沿地铁里的通路走到东口。':
   !es?.ready?'先走过东口，等广场载入。':es.clues===3?'两块牌都读过了，站在各自牌前拼起记号。':
   es.clues===1?'你看到了月亮。等同伴读另一块牌。':es.clues===2?'同伴看到了银杏。去看看你那一块。':'找两块深蓝色街牌。你和同伴可以分头去。';
  const eastMark=eastOn&&!es.done?(!es.nearSquare?east.entrance:!es.playerAt?east.player:!es.partnerAt?east.companion:null):null;
  hudDatum('eastFocus',status.eastFocus??'idle');
  hudDatum('eastClues',String(es?.clues??0));
  hudDatum('eastDone',String(!!es?.done));
  const ms=stationState(metro,snap,{chapter:part?.index,loaded:status.loaded,record:metroRecord});
  if(stationPending&&!stationReplyFits(stationPending,snap,stationOpportunity(metro,snap,ms))){
   invalidateCompanion();roleNotice('站里情况变了，没让同伴走旧路线。');
  }
  const metroOn=!!ms&&(ms.near||metroIntent)&&!posing?.player&&!busyHands&&!es?.nearSquare;
  hudFlag(metroRoute,'hidden',!ms);
  hudFlag(metroWalk,'hidden',!metroOn||!ms.near||ms.done||ms.canPlayer||(ms.clues===3?ms.exitPlayer:!!(ms.clues&1)));
  hudText(metroWalk,ms?.clues===3?'回到自己的出口位':'走到黄色出口牌下');
  hudFlag(metroHelp,'hidden',!metroOn||!ms.near||ms.done||ms.canPartner||(ms.clues===3?ms.exitPartner:!!(ms.clues&2)));
  hudText(metroHelp,ms?.clues===3?'请同伴到另一出口位':'请同伴去看另一块牌');
  hudFlag(metroProof,'hidden',!metroOn||!ms.near||!(ms.canPlayer||ms.canPartner||ms.canFinish||ms.done));
  if(metroGlance&&(!metroOn||(metroGlance==='player'?!ms.canPlayer:!ms.canPartner)))stopMetroGlance();
  hudText(metroProof,ms?.done?'翻看西口车票':ms?.canFinish?'收好双人车票':ms?.canPlayer?(metroGlance==='player'?'记下黄色出口牌':'抬头看黄色出口牌'):(metroGlance==='partner'?'记下同伴旁的指示牌':'看看同伴找到的指示牌'));
  const metroGoal=metroGlance==='player'?'出口 A1–6，黄色的那块。':metroGlance==='partner'?'同伴看到的是洗手间的牌。这个方向不是出口。':ms?.done?'你们一起找到了西口。车票已经夹进纪念册。':!ms?.near?'沿街继续走，前面有地铁西口。':
    !ms.ready?'正加载站厅，沿左边的亮门框往里走。':ms.clues===3?'黄色牌指向出口，同伴排除了另一条岔路。回西口，在门外分别停好。':
    ms.clues===1?'你找到了出口牌。再请同伴去里面看另一块指示牌。':
    ms.clues===2?'同伴排除了洗手间的方向。去黄色出口牌下面，记住方向。':'分头找两块导视牌。先实际走到牌下，再记下它。';
  const metroMark=metroOn&&!ms.near&&metroIntent?metro.entrance:metroOn&&ms.near&&!ms.done?(ms.clues===3?(ms.exitPlayer?(ms.exitPartner?null:metro.exitPartner):metro.exitPlayer):
   !(ms.clues&1)?metro.player:metro.partner):null;
  const tripOn=nearNextStreet(nextStreet,snap.player,part?.index);
  const tripGoal=tripOn&&Math.hypot(snap.player.x-nextStreet.landmark.x,snap.player.z-nextStreet.landmark.z)<2.6
    ?'到了灯下路口。想回去时，可以沿来路走回旧街。':'顺着路灯走，前面是第二条街的路口。';
  const ts=teaRoomState(tea,snap,{chapter:part?.index,loaded:status.loaded,album});
  if(seatOffer&&!seatOfferHere()){invalidateCompanion();roleNotice('人已走开，取消刚才的入座邀请。');}
  if(seatTravel&&(!ts?.indoors||!ts.ready||!status.teaSeatOK||part?.index!==4))clearSeatPrep();
  if(seatTravel?.step==='player'){
   if(atSeatReady(snap.player,teaSeats.player)){
    seatTravel.step='companion';
    if(!runtime.command('companion',{type:'move',node:teaSeats.companion.ready.id})){
     clearSeatPrep();roleNotice('同伴暂时走不到另一块坐垫。');
    }
   }else if(snap.player.target!==teaSeats.player.ready.id&&!snap.player.moving){
    clearSeatPrep();roleNotice('没走到坐垫旁，这次先不坐。');
   }
  }else if(seatTravel?.step==='companion'){
   if(!atSeatReady(snap.player,teaSeats.player)){clearSeatPrep();roleNotice('你离开了坐垫旁。');}
   else if(atSeatReady(snap.companion,teaSeats.companion)){
    if(runtime.beginTeaSeats()){
     seatTravel=null;roleNotice('两个人正在各自坐下。');
    }else{clearSeatPrep();roleNotice('这次不能安全坐下。');}
   }else if(snap.companion.target!==teaSeats.companion.ready.id&&!snap.companion.moving){
    clearSeatPrep();roleNotice('没走到同伴的坐垫旁。');
   }
  }
  const sitting=status.teaSeat.kind!=='idle';
  hudFlag(seatButton,'hidden',!(ts?.player&&ts.partner&&ts.ready&&status.teaSeatOK&&!sitting&&!seatTravel));
  hudFlag(seatButton,'disabled',awaiting||!!seatOffer);
  hudText(seatButton,seatManual?'手动安排入座':'一起坐一会儿');
  hudFlag(seatStand,'hidden',!sitting);
  hudFlag(seatStand,'disabled',status.teaSeat.kind==='rising');
  hudText(seatStand,status.teaSeat.kind==='rising'?'正在起身…':'起身');
  hudDatum('teaSeat',status.teaSeat.kind);
  hudDatum('teaCup',status.teaCupBusy?'playing':'idle');
  hudDatum('teaCupPhase',status.teaCupPhase);
  if(cupInvite&&status.teaSeat.kind!=='seated')invalidateCompanion();
  hudFlag(cupButton,'hidden',!status.teaCupReady);
  hudFlag(cupSelf,'hidden',!status.teaCupReady||!select.value);
  hudFlag(coldSip,'hidden',!status.vendingSipReady||stopRecord?.playerDrank===true||!DRINKS[stopRecord?.myDrink]);
  hudFlag(coldSip,'disabled',awaiting||!!cupPlay);
  if(!coldSip.hidden)hudText(coldSip,'喝'+DRINKS[stopRecord.myDrink].title);
  hudFlag(cupButton,'disabled',awaiting||status.teaCupBusy);
  hudFlag(cupSelf,'disabled',awaiting||status.teaCupBusy);
  if(cupButton.textContent!=='一起配茶')cupButton.textContent='一起配茶';
  if(status.teaSeat.kind==='seated'){
   if(seatLine){
    const {role,roleName,words,voiceReceipt}=seatLine;seatLine=null;
    if(role===select.value&&words){voice.offer(role,voiceReceipt);roleNotice(roleName+'：'+words);}
   }else if($('#roleSpeech').textContent==='两个人正在各自坐下。')roleNotice('两个人都坐好了。');
  }
  if(status.teaSeat.kind==='rising'&&seatLine){seatLine=null;voice.clear();}

  if((teaPending&&!teaReplyMatches(teaPending,tea,snap,teaContext(part?.index)))||
     (arrival?.tea&&!teaPlayerReady(tea,snap,teaContext(part?.index)))){
   invalidateCompanion();roleNotice('茶间情况变了，已收回之前的邀请。');
  }
  const teaOn=!!ts?.near&&!busyHands;
  hudFlag(teaRoute,'hidden',!ts);
  hudText(teaRoute,heldForTable()&&!placedDrinks()?'带饮品去茶间':'去茶间配杯茶');
  hudFlag(tableAction,'hidden',!heldForTable()||sitting||!teaOn||!ts?.player||!status.drinkTableReady);
  hudText(tableAction,placedDrinks()?'换个摆放位置':'摆放带回的饮品');
  if(placement.open&&!placementScope())placement.close();
  hudDatum('drinkTable',status.drinkTableVisible?'placed':status.drinkTableReady?'empty':'unavailable');
  hudDatum('drinkTableFocus',String(status.drinkTableFocus));
  hudDatum('carriedVendingCans',String(status.carriedVendingCans));
  if(!teaOn)hudFlag(teaMessage,'hidden',true);
  if(!ts?.indoors)teaManualFallback=false;
  hudFlag(teaHelp,'hidden',!teaOn||!ts?.player||ts.partner||!!select.value&&!teaManualFallback);
  hudText(teaHelp,teaManualFallback?'手动指路（不调用模型）':'请同伴到茶桌另一侧');
  hudFlag(teaSet,'hidden',sitting||!teaOn||!ts?.canFrame||!status.teaFrameReady||teaRecord?.jpeg===album?.jpeg);
  hudText(teaSet,teaRecord?'换上这次的合影':'把合影放进相框');
  hudFlag(teaLook,'hidden',sitting||!teaOn||!ts?.player||!status.teaPhotoVisible);
  hudText(teaLook,status.teaFocus?'返回街景视角':'看看相框');
  hudFlag(teaExit,'hidden',!teaOn||!ts.indoors&&!insideTeaRoom(tea.interior,snap.companion));
  hudText(teaExit,ts?.indoors?'走出茶间':'请同伴出来');
  const teaGoal=!tableAction.hidden?(placedDrinks()?'两罐饮品在'+teaDisplayName()+'上。':'给带回的两罐饮品找个位置。'):sitting?(status.teaSeat.kind==='seated'?(status.teaCupBusy?(status.teaCupPhase==='returning'?'先把饮品放好，再起身。':cupPlay?.kind==='vending'?'喝自己的冰饮。':'在茶桌旁喝一口茶。'):(status.teaCupReady?(select.value?'点自己的杯子可以先喝，也可以邀请同伴各选一杯。':'点自己的杯子可以先喝，也可以给两人配茶。'):'坐在茶桌旁。按「起身」或推摇杆可继续走。')):'等这段坐下或起身的动作走完。'):seatTravel?'两个人先走到各自的坐垫旁。':!ts?.indoors?'穿过打开的院门，前面亮着灯的是茶间。门窄，同伴先在外面让路。':
   !ts.player?'沿茶桌左侧走到相框旁的标记。':
   !ts.partner?'你到茶桌旁了，接下来请同伴到另一侧。':
   status.teaSeatOK?'两个人都到了。可以坐下来一起配茶，也可以在相框摆张合影。':
   teaRecord&&status.teaPhotoVisible?'相框里留着这张合影，下次回来也在。':
   !album?'可先在街灯下拍合影，再带回来摆进相框。':
   !status.teaFrameReady?'在加载茶间的实体相框。':'你们都到了，可以把合影放进相框。';
  hudDatum('teaInside',String(!!ts?.indoors));
  hudDatum('teaPicture',String(!!status.teaPhotoVisible));
  hudDatum('teaFocus',String(!!status.teaFocus));
  const teaMark=teaOn&&ts.indoors&&!ts.player?tea.player:teaOn&&ts.indoors&&!ts.partner?tea.partner:null;
  let goalText=teaOn?teaGoal:arcadeOn?arcadeGoal:eastOn?eastGoal:metroOn?metroGoal:mailOn?mailGoal:stopOn?stopGoal:tripOn?tripGoal:posing?(posing.player?(posing.partner?(posing.ready?'都到齐了。拍一张吧。':'都到齐了，等街景加载好就能拍。'):'你到位了，等同伴站到旁边。'):(album?'可再去街灯下合影，或翻开纪念册。':'往新街深处走。街灯下有两个合影位。')):(guideState?.hint??part?.label??puzzle.label(stage));
  hudFlag($('#activityPotion'),'disabled',!status.ready||!status.loaded.length||!!arcadeGame||!!southUI?.isOpen());
  hudFlag(photoRoute,'hidden',!posing);
  hudFlag(photoAction,'hidden',!posing?.canShoot);
  hudFlag(photoHelp,'hidden',!posing?.player||posing.partner);
  hudFlag(action,'hidden',!part?.canAct);
  if(!action.hidden&&action.textContent!==part.verb)action.textContent=part.verb;
  hudFlag(help,'hidden',!part?.needsPartner||!!guideState);
  hudFlag(journal,'hidden',part?.index!==4&&!sofaPhoto);
  parcelUI?.refresh(!sitting&&!arcadeOn&&!southUI?.isOpen()&&!status.vendingFocus,{view:snap,chapter:part?.index,loaded:status.loaded});
  if(parcelUI?.goal())goalText=parcelUI.goal();
  orienteerUI?.refresh(!sitting&&!arcadeOn&&!southUI?.isOpen()&&!status.vendingFocus&&!book.open,
    {view:snap,chapter:part?.index,loaded:status.loaded,selection:actor,yaw:cameraYaw});
  runtime.followCourseCompanion(!!orienteerUI?.active()&&actor==='companion');
  if(orienteerUI?.goal())goalText=orienteerUI.goal();
  tofuUI?.refresh(!sitting&&!arcadeOn&&!southUI?.isOpen()&&!status.vendingFocus&&!book.open,{view:snap,chapter:part?.index,status});
  if(tofuUI?.goal())goalText=tofuUI.goal();
  const ordinaryStreet=!sitting&&!arcadeOn&&!status.vendingFocus&&!book.open&&!document.hidden;
  riverSkips?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen&&
   !$('#chrome').classList.contains('clean')});
  riverBenchUI?.refresh({view:snap,status,chapter:part?.index,
   visible:ordinaryStreet&&!riverSkips?.active()&&!document.querySelector('dialog[open]'),
   audioVisible:part?.index===4&&status.ready&&!arcadeOn&&!status.vendingFocus&&!status.recovering&&!riverSkips?.active()&&
    !riverStars.active()&&!conversations?.isOpen&&!document.querySelector('dialog[open]')});
  eastBenchUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&actor==='player'&&!$('#chrome').classList.contains('clean')});
  picnic?.refresh({view:snap,status,chapter:part?.index,
   visible:actor==='player'&&!arcadeOn&&!conversations?.isOpen&&!$('#chrome').classList.contains('clean')},
   shopUI?.hasOrderLetter('riverside-picnic')===true);
  bookshop?.refresh({view:snap,status,chapter:part?.index,
   visible:ordinaryStreet&&actor==='player'&&!conversations?.isOpen&&!document.querySelector('dialog[open]')&&
    !$('#chrome').classList.contains('clean')},shopUI?.hasOrderLetter('book-count')===true);
  const jogCanPlan=ordinaryStreet&&!southUI?.isOpen()&&!conversations?.isOpen&&!$('#chrome').classList.contains('clean');
  duetUI?.refresh({view:snap,status,chapter:part?.index,visible:jogCanPlan&&actor==='player'});
  if(duetUI&&document.body.dataset.riverDuet!==(status.riverDuet?'playing':'idle'))hudDatum('riverDuet',status.riverDuet?'playing':'idle');
  riverJogUI?.refresh({view:snap,status,chapter:part?.index,canPlan:jogCanPlan,
   visible:jogCanPlan&&!document.querySelector('dialog[open]')});
  if(status.teaSeat.site==='eastBench')goalText=
   status.teaSeat.kind==='seated'?'在东口歇一会儿。按「起身」就能继续逛。':'等两个人坐稳或起身。';
  if(status.teaSeat.site==='river')goalText=
   status.teaSeat.kind==='seated'?(status.teaSeat.together?'肩靠着肩，一起看水面。想走时，点「起身」。':'在河畔歇一会儿。想继续走时，随时可以起身。'):
   status.teaSeat.kind==='lowering'?'两个人正在各自坐下。':'先起身，再继续走。';
  theatreUI.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!southUI?.isOpen(),
   blocked:!!document.querySelector('dialog[open]')});
   homeSofaUI?.refresh(ordinaryStreet&&!theatreUI.active()&&!document.querySelector('dialog[open]'),status,part?.index);
  hudDatum('homeSofa',status.teaSeat.site==='sofa'?status.teaSeat.kind:'idle');
  const eastBenchTalk=status.teaSeat.site==='eastBench'&&status.teaSeat.kind==='seated'&&!book.open&&!document.hidden;
  const benchTalk=status.teaSeat.site==='river'&&status.teaSeat.kind==='seated'&&!book.open&&!document.hidden;
  const sofaTalk=status.teaSeat.site==='sofa'&&status.teaSeat.kind==='seated'&&!book.open&&!document.hidden;
  const portraitSite=document.querySelector('dialog[open]')?null:
   benchTalk&&riverPortraitFrame(snap,status)?'river':
   sofaTalk&&sofaPortraitFrame(snap,status,config.layout)?'sofa':null;
  riverStars.refresh(portraitSite==='river'&&!portraitBusy&&!shooting&&!conversations?.isOpen&&
   !$('#chrome').classList.contains('clean'));
  if(portraitReady&&portraitReady!==portraitSite)portraitEpoch++;
  portraitReady=riverStars.active()?null:portraitSite;
  hudFlag(riverShutter,'hidden',!portraitReady);
  const portraitControlsDisabled=portraitBusy||shooting;
  hudFlag(riverShutter,'disabled',portraitControlsDisabled);hudFlag(benchStoryShutter,'disabled',portraitControlsDisabled);
  hudFlag(benchStoryShutter,'hidden',portraitReady!=='river'||benchStory?.state().stage!=='asked');
  if(portraitSite&&!portraitBusy&&riverShutter.textContent!==portraitLabel(portraitSite))
   hudText(riverShutter,portraitLabel(portraitSite));

  neighborhood.refresh({view:snap,status,visible:ordinaryStreet&&!theatreUI.active()});
  const following=runtime.followingResident(),dismissResident=$('#dismissResident');
  hudFlag(dismissResident,'hidden',!following);
  if(following){
   const text='和'+config.residentPlan.find(r=>r.id===following).name+'道别';
   if(dismissResident.textContent!==text)dismissResident.textContent=text;
  }
  hudFlag(talkPartner,'hidden',!status.ready||!(ordinaryStreet||benchTalk||sofaTalk||eastBenchTalk)||theatreUI.active()||riverSkips?.active());
  conversations?.refresh();
  postcardUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!theatreUI.active()&&
    !riverSkips?.active()&&!conversations?.isOpen&&!$('#chrome').classList.contains('clean')});
  houseUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!theatreUI.active()});
  residentUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet});
  streetUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet});
  bedroomUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen&&!theatreUI.active()});
  bedroomStory.hidden=!ordinaryStreet||!!conversations?.isOpen||theatreUI.active()||
   !conversations||!canOpenBedroomScene(snap,status)||actor!=='player';
  hudText(bedroomStory,select.value?'和同伴聊聊此刻':'绑定角色，开启剧情');
  hudFlag(bedroomStory,'disabled',!!awaiting||!!document.querySelector('dialog[open]'));
  rehearsalUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen&&
   !theatreUI.active(),blocked:!!document.querySelector('dialog[open]')});
  recordUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen,
   blocked:!!document.querySelector('dialog[open]')});
  meetupUI?.refresh({view:snap,status,chapter:part?.index,
   visible:!sitting&&!arcadeOn&&!status.vendingFocus&&!document.hidden&&!southUI?.isOpen()&&!theatreUI.active()&&!conversations?.isOpen,
   menu:!!document.querySelector('dialog[open]')});
  shopUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen});
  giftUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen&&!theatreUI.active()&&!shopUI?.working()});
  mealUI?.refresh({view:snap,status,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen&&!theatreUI.active()});
  swatchUI?.refresh({view:snap,chapter:part?.index,visible:ordinaryStreet&&!conversations?.isOpen&&
   !southUI?.isOpen()&&!theatreUI.active()&&!document.querySelector('dialog[open]')&&
   !$('#chrome').classList.contains('clean')});
  if(swatchUI?.goal()&&ts?.near){
   for(const b of [teaHelp,teaSet,teaExit,teaLook,tableAction,seatButton])hudFlag(b,'hidden',true);
  }
  lostUI?.refresh({chapter:part?.index,ticket:metroRecord.done,visible:ordinaryStreet&&
   !document.querySelector('dialog[open]')&&!$('#chrome').classList.contains('clean')});
  if(lostUI?.goal()&&insideLost(snap.player))hudFlag(metroProof,'hidden',true);
  const weatherState=runtime.weatherStatus();
  const ambient=rainScope(weatherState,status);if(rainAudio.busy())rainAudio.update(ambient);paintRain(ambient);paintSteps();
  rainStoryUI?.refresh({view:snap,status,weather:weatherState,visible:part?.index===4&&ordinaryStreet&&
   !conversations?.isOpen&&!$('#chrome').classList.contains('clean')});
  if(runtime.rainTableFocused()){
   for(const b of [teaHelp,teaSet,teaExit,teaLook,tableAction,seatButton])hudFlag(b,'hidden',true);
  }
  hudDatum('streetWeather',weatherState.mode);
  hudDatum('streetRain',weatherState.count?'falling':weatherState.inside?'sheltered':'none');
  const optionalGoal=theatreUI.goal()??riverJogUI?.goal()??lostUI?.goal()??rehearsalUI?.goal()??rainStoryUI?.goal()??swatchUI?.goal()??mealUI?.goal()??giftUI?.goal()??shopUI?.goal()??recordUI?.goal()??bedroomUI?.goal()??meetupUI?.goal()??streetUI?.goal()??houseUI?.goal();
  if(atMall)goalText=MALL_NAME+' · 衣饰、饰品、家居';
  else if(optionalGoal)goalText=optionalGoal;
  hudText($('#goal'),goalText);
  runtime.mark(sitting||atMall||$('#chrome').classList.contains('clean')?null:arcadeOn?(av?null:!ag.playerAt?arcade.player:!ag.partnerAt?arcade.companion:null):guidedRoute?.point??riverJogUI?.marker()??lostUI?.marker()??rehearsalUI?.marker()??swatchUI?.marker()??mealUI?.marker()??giftUI?.marker()??shopUI?.marker()??recordUI?.marker()??bedroomUI?.marker()??theatreUI.marker()??meetupUI?.marker()??streetUI?.marker()??houseUI?.marker()??residentUI?.scoutMarker()??tofuUI?.marker()??orienteerUI?.marker()??parcelUI?.marker()??teaMark??eastMark??metroMark??(!strollWalk.hidden&&ws?.nearby?(ws.player?handStations.walk.companion:handStations.walk.player):!handWalk.hidden&&hs?.nearby?(hs.player?handStations.hold.companion:handStations.hold.player):mailOn?(mailStatus.filed||mailStatus.canFile?null:mailStatus.player?mail.partner:mail.player):stopOn?(stopStatus.spent||stopStatus.canTrade?null:stopStatus.player?stop.partner:stop.player):
    posing?(posing.canShoot?null:posing.player?photo.partner:photo.player):nodes.get(guideState?.node??part?.node)));
  hudDatum('chapter',String(part?.index??-1));
  let statusText=status.ready&&status.loaded.length>0?'':'正在载入三维街区…';
  hudDatum('stage',String(stage));
  const here=places.get(snap.player.node);
  if(here&&snap.player.target===null&&!snap.player.moving&&
     (snap.player.node!==SOUTH_LANE_WALK.id||status.loaded.includes('south_street'))&&
     (snap.player.node!==EAST_AVENUE.id||status.loaded.includes('east_candidate'))){
   statusText='已到达：'+here;
   hudDatum('landmark',snap.player.node);
  }else delete document.body.dataset.landmark;
  hudText($('#status'),statusText);
  hudDatum('ready',String(status.ready&&status.loaded.length>0));
  southUI?.refresh({view:snap,stage,side:part});
  streetCamera.refresh(streetCameraAllowed(status));
  saveStandingCheckpoint(status);
 }
 function saveStandingCheckpoint(status=runtime.status(),force=false){
  if(viewState!=='ready'||!status.ready||!status.loaded.length||
    !['idle','unreachable',undefined].includes(status.handStatus)||
    status.teaSeat?.kind&&status.teaSeat.kind!=='idle'||status.teaCupBusy)return;
  const now=performance.now();
  if(!force&&now-lastCheckpointProbe<3000)return;
  lastCheckpointProbe=now;
  try{
   const checkpoint=runtime.checkpoint();if(!checkpoint)return;
   const serialized=JSON.stringify(checkpoint);
   if(serialized!==lastCheckpoint){localStorage.setItem(checkpointKey,serialized);lastCheckpoint=serialized;}
  }catch{/* Storage denial leaves the previous valid checkpoint intact. */}
 }
 // Keep the normal HUD exactly as-is. The transient status is available
 // even in cinema mode and does not overwrite real GLB/asset failures.
 const recovery=document.createElement('dialog');
 recovery.id='wanderRenderRecovery';recovery.setAttribute('aria-label','三维画面恢复');
 recovery.textContent='三维画面暂时中断，正在恢复。人物已停下，已有进度保留。若一直不恢复，可退出游戏再进入。';
 document.body.append(recovery);
 recovery.addEventListener('cancel',e=>e.preventDefault());
 function blockWhileLost(e){
  if(viewState==='ready')return;
  e.preventDefault();e.stopImmediatePropagation();
 }
 for(const type of ['keydown','click','pointerdown','wheel']){
  document.addEventListener(type,blockWhileLost,{capture:true,passive:false});
 }
 handleViewState=state=>{
  if(state==='lost'){
   stopRain();
   streetCamera.exit();document.body.dataset.ready='false';
   stopGuidance();invalidateCompanion();streetUI?.pause();houseUI?.pause();tofuUI?.pause();parcelUI?.pause();
   orienteerUI?.pause();lostUI?.pause();swatchUI?.pause();recordUI?.pause();rehearsalUI?.pause();conversations?.close();
   stopMetroGlance();focusPickup(false);stopDrive();
   points.clear();point=null;pinch=null;cabinetTap=null;deskPropTap=null;residentTap=null;metroSignTap=null;
   for(const dialog of document.querySelectorAll('dialog[open]'))if(dialog!==recovery)dialog.close();
   if(!recovery.open)recovery.showModal();
  }else{
   if(recovery.open)recovery.close();
   updateHUD();
  }
 };
 if(viewState!=='ready')handleViewState(viewState);
 const painter=setInterval(updateHUD,250);updateHUD();
 addEventListener('pagehide',()=>{rainAudio.dispose();clearInterval(painter);saveStandingCheckpoint(runtime.status(),true);cancelHands(true);voice.clear();if(photoUrl)URL.revokeObjectURL(photoUrl);if(riverPhotoUrl)URL.revokeObjectURL(riverPhotoUrl);if(sofaPhotoUrl)URL.revokeObjectURL(sofaPhotoUrl);if(mailUrl)URL.revokeObjectURL(mailUrl);if(teaUrl)URL.revokeObjectURL(teaUrl);native.close();runtime.dispose();},{once:true});
}catch(e){$('#fault').hidden=false;$('#fault').textContent='加载失败：'+e.message;}
}
playLocalStreet();





