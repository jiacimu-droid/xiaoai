import {createStreetSteps,stepSurface} from './street-steps.mjs';
import {wardrobePortraitCrop} from './wardrobe-portrait.mjs';
import {comicCue} from './comic-rehearsal.mjs';
import {postcardAt,postcardPlan} from './postcards.mjs';
import {atHomeVinyl,canStartHomeVinyl,homeListenReady,homeVinylRoom,HOME_VINYL_DESK,HOME_VINYL_LOUNGE} from './home-vinyl.mjs';
import {buildRecordDeck} from './record-deck-scene.mjs';
import {coveredStreetScene,memoirFrameGate} from './memoir-frame.mjs';
import {bindFrameBuffer,frameBudget} from './frame-budget.mjs';
import {buildMall} from './mall-scene.mjs';
import {atAtelierTable,atelierPairReady} from './neighborhood-economy.mjs';
import {inMall,mallShelter} from './mall.mjs';
import {REHEARSAL,createRehearsal,inRehearsal,rehearsalMode,rehearsalReady,rehearsalPreviewSide} from './street-rehearsal.mjs';
import {buildRehearsal} from './street-rehearsal-scene.mjs';
import {lockSceneryMatrices} from './static-scenery.mjs';
import {buildRecordShop} from './record-shop-scene.mjs';
import {createRecordAudio} from './record-audio.mjs';
import {recordRhythm} from './record-rhythm.mjs';
import {inRecordShop,knownRecord,recordReady,atRecordDeck} from './record-shop.mjs';
import {buildLostRoom,buildLoanUmbrella} from './lost-room-scene.mjs';
import {createLostRoom,insideLost,lostAt,sharedUmbrellaCenter} from './lost-room.mjs';
import {MEAL,mealAt} from './home-meal.mjs';
import {buildHomeMeal} from './home-meal-scene.mjs';
import {cornerSampleShot,cornerPackingFlavor,inShop,cornerShopShelter} from './corner-shop.mjs';
import {buildCornerShop} from './corner-shop-scene.mjs';
import {vendingCarry} from './vending-items.mjs';
import {stopPlan} from './street-stop.mjs';
import {RIVER_JOG,atJogPad,buildJogMarks} from './river-jog.mjs';
import {BEDROOM,HOME_LOUNGE,BEDROOM_KEY,atBedroom,cabinFurnitureBlocks,createBedroomRest,inBedroom,inHomeLounge,readBedroom} from './home-bedroom.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
import {atLoungeSwitch,LOUNGE_ROCKER} from './lounge-light.mjs';
import {loungeBookLook} from './lounge-book.mjs';
import {buildCottageFinish} from './cottage-materials.mjs';
import {createBedroomDecor} from './bedroom-decor.mjs';
import {bedroomWindowShot,createWindowCurtain,windowReady} from './bedroom-window.mjs';
import {createRiverTheatre,theatreMask} from './river-theatre.mjs';
import {buildRiverTheatre} from './river-theatre-scene.mjs';
import {stageResidents} from './residents.mjs';
import {atWarmPlate} from './street-errand.mjs';
import {makePlateProps} from './street-errand-props.mjs';
import {makeOpeningLetterProps} from './street-story.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import {homeSceneFacts,createHomeSight} from './home-scene-facts.mjs';
import {HOME,inHome} from './home-room.mjs';
import {atPhotoDisplay} from './home-wall-photo.mjs';
import {makeParcelProp} from './parcel-prop.mjs';
import {createWanderWorld,createWalkSurface} from "./world-core.mjs";
import {createWanderRenderer} from "./render-core.mjs";
import {validateWanderManifest} from "./manifest.mjs";
import {lightStudy,lightBlend,validLight,advanceLight,cottageShelter} from './lighting.mjs';
import {photoCrop,samePhotoPositions} from "./photo-readback.mjs";
import {teaRoomPlan,insideTeaRoom} from './tea-room.mjs';
import {createStreetSky} from './street-sky.mjs';
import {riverStarWindow,riverStarPick,STAR_AIM} from './river-stars.mjs';
import {skipPair} from './river-skips.mjs';
import {makeSkipsScene} from './river-skips-scene.mjs';
import {createStreetWeather,readWeather,validWeather,weatherCover,easeWeather,streetWeatherFact,rainGround,cottageRainView} from './street-weather.mjs';
import {buildRiverWalk,riverLamps} from './river-walk.mjs';
import {southPlan} from './south-lights.mjs';
import {arcadePlan,inArcade} from './arcade.mjs';

// Host supplies a configured GLTFLoader with its resource base and optional KTX2/Meshopt decoders.
// All model and decoder files must be packaged locally; no credentials or remote model calls here.
export async function mountWander({THREE,canvas,loader,manifest,lightProfile='amber',weatherProfile='dry',lanternStage=0,arcadeUnlocked=false,savedCheckpoint=null,onError=()=>{},onEvent=()=>{},onViewState=()=>{}}){
  validateWanderManifest(manifest);
  const tone=lightStudy(lightProfile),tea=teaRoomPlan(manifest),arcade=arcadePlan(manifest);
  const rest=createBedroomRest(),restCommands={};
  let bedroom=readBedroom(null),decorLens=false,decorFrame=null,bouquetPreviewUntil=0,loungeLightUntil=0,bookLens=null,loungeSwitchView=false;
  const decor=createBedroomDecor(),curtain=createWindowCurtain();
  let curtainFrame=null,curtainLens=false,curtainUntil=0;
  const cancelCurtain=()=>{curtain.cancel();curtainFrame=null;curtainLens=false;curtainUntil=0;};
  const cancelBedroomActions=()=>{cancelDecor();cancelCurtain();bouquetPreviewUntil=0;};
  const cancelDecor=()=>{decor.cancel();decorLens=false;decorFrame=null;};
  if(manifest.layout.bedroom){try{bedroom=readBedroom(localStorage.getItem(BEDROOM_KEY));}catch{}}
  const world=createWanderWorld(manifest.layout,{arcadeUnlocked,savedCheckpoint,
    routeJogOpen:point=>!roofOver(point),
    extraPermit:(x,z)=>!manifest.layout.bedroom||(!cabinFurnitureBlocks(bedroom.cabinet,x,z)&&!decor.blocks(x,z)),
  });
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power"});
  const memory=globalThis.navigator?.deviceMemory??4;
  const cadence=frameBudget({weak:memory<=3});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=tone.exposure;
  const shadows=memory>2;
  renderer.shadowMap.enabled=shadows;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene();
  const jogMarks=manifest.layout.riverJog?buildJogMarks(THREE):null;
  if(jogMarks)scene.add(jogMarks.group);
  let jogPending=false,jogReceipt=null;
  function stopRiverJog(){
    world.stopPairJog();
    jogReceipt=null;jogPending=false;
  }
  scene.background=new THREE.Color(tone.background);
  scene.fog=new THREE.Fog(tone.fog,24,83);
  const camera=new THREE.PerspectiveCamera(49,1,.10,135);
  const p=world.snapshot().player;
  camera.position.set(p.x-5,p.y+3.6,p.z+3);
  const hemi=new THREE.HemisphereLight(tone.sky,tone.ground,tone.hemi);
  const sun=new THREE.DirectionalLight(tone.key,tone.keyI);
  const rim=new THREE.DirectionalLight(tone.rim,tone.rimI);
  rim.position.set(1,5,10);
  sun.castShadow=shadows;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-17;sun.shadow.camera.right=17;
  sun.shadow.camera.top=17;sun.shadow.camera.bottom=-17;
  sun.shadow.camera.near=.2;sun.shadow.camera.far=51;
  sun.shadow.bias=-.00025;sun.shadow.normalBias=.025;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(hemi,sun,sun.target,rim);
  const sky=createStreetSky(THREE,tone);
  let starOn=false,starDrawn=false,lightMode=lightProfile;
  const starPoint=new THREE.Vector3(),skyForward=new THREE.Vector3();
  function stopRiverStars(){
    starOn=starDrawn=false;sky.uniforms.watch.value=sky.uniforms.watchProgress.value=0;
  }
  function canWatchStars(snapshot=world.snapshot()){
    return !closed&&!paused&&!recovering&&!contextLost&&riverStarWindow(snapshot,view.status(),lightMode,streetMode)&&
      activeTone.stars>.90;
  }
  function beginRiverStars(){
    if(!canWatchStars())return false;
    starOn=true;starDrawn=false;sky.uniforms.watch.value=1;sky.uniforms.watchProgress.value=0;return true;
  }
  function pickRiverStar(x,y){
    if(!starOn||!starDrawn||!canWatchStars())return -1;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return -1;
    const points=sky.uniforms.watchRays.value.map(ray=>{
      starPoint.copy(ray).multiplyScalar(85).add(camera.position).project(camera);
      return {x:rect.left+(starPoint.x+1)*rect.width/2,y:rect.top+(1-starPoint.y)*rect.height/2,
        visible:starPoint.z>-1&&starPoint.z<1&&Math.abs(starPoint.x)<=1&&Math.abs(starPoint.y)<=1};
    });
    return riverStarPick(points,x,y);
  }
  let rain=null,renderedStreetFloor=()=>null;
  scene.add(sky.mesh);
  const promenade=manifest.layout.riverWalk?buildRiverWalk(THREE,!!manifest.layout.riverBenchSeats,!!manifest.layout.mall):null;
  let skipping=null,skipActive=false;
  function canSkip(viewState=world.snapshot()){
    return !!promenade&&manifest.layout.riverSkips===true&&!closed&&!paused&&!recovering&&!contextLost&&
      view.viewReady()&&world.teaSeatStatus().kind==='idle'&&skipPair(viewState);
  }
  function stopRiverSkips(){
    skipActive=false;skipping?.reset();
  }
  function armRiverSkip(role,round=null){
    if(!canSkip())return false;
    if(!skipping){skipping=makeSkipsScene(THREE);scene.add(skipping.group);}
    skipActive=skipping.arm(role,round);return skipActive;
  }

  if(promenade){
    scene.add(promenade.group);
    // Water animates in its shader; the bridge, lights' meshes and ground
    // remain fixed. Visibility and material changes still work normally.
    lockSceneryMatrices(promenade.group);
  }
  let atelierLens=false,atelierClothDrawn=false;
  const readingRoom=manifest.layout.riverHome?buildHomeRoom(THREE,manifest.layout.bedroom):null;
  const mall=manifest.layout.mall?buildMall(THREE,readingRoom?.group,HOME.displaySpots.left):null;
  const counter=mall?.sample;
  if(mall)scene.add(mall.group);
  if(readingRoom)scene.add(readingRoom.group);
  const homeMeal=manifest.layout.homeMeal?buildHomeMeal(THREE):null;
  if(homeMeal)scene.add(homeMeal.group);
  const bedroomScene=manifest.layout.bedroom?buildBedroom(THREE):null;
  if(bedroomScene)readingRoom?.plant.setBedroomVase(bedroomScene.vaseMouth);
  const rehearsalScene=manifest.layout.streetRehearsal?buildRehearsal(THREE):null;
  const rehearsal=createRehearsal();
  let rehearsalPlan=null,rehearsalLens=false,rehearsalFrame=null;
  if(rehearsalScene)scene.add(rehearsalScene.group);
  function rehearsalLive(){
    return !closed&&!paused&&!contextLost&&!recovering&&!document.hidden&&!!rehearsalScene&&
      !!rehearsalPlan&&view.chunkLoaded('center')&&!renderer.getContext().isContextLost();
  }
  function stopRehearsal(reset=false){rehearsalLens=false;rehearsal.cancel(reset);}
  function canSaveRehearsal(receipt){
    const run=rehearsal.status().run;
    return !!receipt&&run?.receipt===receipt&&rehearsalLive()&&
      rehearsalMode(localStorage)===receipt.mode&&rehearsalReady(world.snapshot(),receipt.side);
  }
  function beginRehearsal(mode){
    if(!rehearsalLive()||rehearsalMode(localStorage)!==mode||!rehearsal.begin(mode,world.snapshot(),true))return false;
    rehearsalLens='run';return true;
  }
  function previewRehearsal(mode,on){
    if(!on){
      if(rehearsalLens==='preview')rehearsalLens=false;
      return true;
    }
    const state=rehearsal.status();
    if(!rehearsalLive()||rehearsalMode(localStorage)!==mode||state.run||photoTask||
       skipActive||starOn||view.handState()!=='idle'||!rehearsalPreviewSide(state,world.snapshot()))return false;
    rehearsalLens='preview';return true;
  }
  const recordScene=manifest.layout.recordShop?buildRecordShop(THREE):null;
  const recordAudio=recordScene?createRecordAudio():null;
  if(recordScene)scene.add(recordScene.group);
  const homeDeck=recordScene&&readingRoom?buildRecordDeck(THREE):null;
  if(homeDeck){
    const p=HOME_VINYL_DESK;homeDeck.group.name='HomeListeningDeck';
    homeDeck.group.position.set(p.x,p.y,p.z);homeDeck.group.scale.setScalar(p.scale);
    homeDeck.group.visible=false;readingRoom.group.add(homeDeck.group);
  }
  const homeAudio=homeDeck?createRecordAudio():null;
  let homeRecord=null,homeAudioVersion=0,homeBusy=false,homeClock=null,homePair=null,homeReceipt=null,homeLoanReceipt=null,homeDrawn=false;
  function stopHomeRecord(){
    homeReceipt=null;homeLoanReceipt=null;homePair=null;homeDrawn=false;
    if(!homeBusy)return;
    homeAudioVersion++;homeBusy=false;homeClock=null;homeAudio.stop();
    homeDeck.frame(null,homeRecord?.track);
  }
  function setHomeVinyl(record){
    if(!homeDeck)return;
    if(homeRecord?.track!==record?.track||homeRecord?.place!==record?.place||homeRecord?.serial!==record?.serial||homeVinylRoom(homeRecord)!==homeVinylRoom(record))stopHomeRecord();
    homeRecord=record;
    const lounge=homeVinylRoom(record)==='lounge';
    const p=lounge?HOME_VINYL_LOUNGE:HOME_VINYL_DESK;
    homeDeck.group.position.set(p.x,p.y,p.z);homeDeck.group.scale.setScalar(p.scale);
    homeDeck.group.visible=knownRecord(record?.track)&&record.place==='desk'&&(!lounge||manifest.layout.riverHomeLounge===true);
    homeDeck.frame(homeClock,record?.track);
  }
  const homeAudible=p=>!closed&&!paused&&!contextLost&&!recovering&&!document.hidden&&(homeVinylRoom(homeRecord)==='lounge'?manifest.layout.riverHomeLounge===true&&inHomeLounge(p,-.02):inHome(p,-.04));
  async function startHomeRecord(track,sharedId=null){
    if(!homeAudio||homeBusy||!canStartHomeVinyl(track,homeRecord,world.snapshot(),homeAudible(world.snapshot().player)))return false;
    if(sharedId!==null&&(!Number.isSafeInteger(sharedId)||sharedId<1||!homeListenReady(world.snapshot(),homeVinylRoom(homeRecord))))return false;
    homeReceipt=null;homeLoanReceipt=null;homeDrawn=false;homePair=sharedId;
    const version=++homeAudioVersion;homeBusy=true;
    const allowed=()=>version===homeAudioVersion&&homeAudible(world.snapshot().player)&&homeRecord?.place==='desk'&&homeRecord.track===track&&(homePair===null||homeListenReady(world.snapshot(),homeVinylRoom(homeRecord)));
    const starts=await homeAudio.start(track,allowed);
    if(version!==homeAudioVersion)return false;
    if(!starts||!allowed()||!(homeClock=homeAudio.clock())){stopHomeRecord();return false;}
    return true;
  }
  let recordStarting=false,recordVersion=0,recordFrame=null,recordReceipt=null,recordLast=null,recordLens=false,recordBeat=null,recordBlind=false,recordSolo=false;
  function stopRecord(){
    if(!recordStarting&&!recordFrame&&!recordReceipt)return;
    recordVersion++;recordStarting=false;recordFrame=null;recordReceipt=null;recordLens=false;recordBeat=null;recordBlind=false;recordSolo=false;recordAudio?.stop();
  }
  function canPlayRecord(snapshot=world.snapshot(),solo=recordSolo){
    return !closed&&!paused&&!contextLost&&!recovering&&!document.hidden&&(solo?atRecordDeck(snapshot):recordReady(snapshot))&&
      !renderer.getContext().isContextLost();
  }
  async function startRecord(track,mode='listen',offset=0){
    if(!recordAudio||!knownRecord(track)||recordStarting||recordFrame||recordReceipt||!canPlayRecord(world.snapshot(),mode==='solo'))return false;
    if(!['listen','rhythm','blind','solo'].includes(mode)||mode==='blind'&&![0,8].includes(offset))return false;
    const rev=++recordVersion;recordStarting=true;recordSolo=mode==='solo';
    const started=await recordAudio.start(track,()=>rev===recordVersion&&canPlayRecord(),mode==='blind'?offset:null);
    if(rev!==recordVersion)return false;
    recordStarting=false;
    if(!started||!canPlayRecord()){recordSolo=false;recordAudio.stop();return false;}
    recordFrame=recordAudio.clock();recordLens=!!recordFrame;recordBlind=!!recordFrame&&mode==='blind';
    recordBeat=recordFrame&&mode==='rhythm'?recordRhythm(track):null;
    if(!recordFrame){recordSolo=false;recordAudio.stop();}
    return !!recordFrame;
  }
  const cornerShop=manifest.layout.cornerShop?buildCornerShop(THREE,!!bedroomScene):null;
  const carriedDrinks=stopPlan(manifest)?vendingCarry(THREE,scene):null;
  let cornerOrder=null,packingFlavor=null,packingDrawn=false,sampleSide=null,sampleDrawn=false;
  const sampleAllowed=()=>!!cornerShop&&!closed&&!paused&&!contextLost&&!recovering&&!document.hidden&&
   !document.querySelector('dialog[open]')&&!residentConversationId&&world.teaSeatStatus().kind==='idle'&&
   view.handState()==='idle'&&!view.playerHandsBusy();
  function clearSample(){sampleSide=null;sampleDrawn=false;}
  function clearPacking(){
    clearSample();
    if(!packingFlavor)return;
    packingFlavor=null;packingDrawn=false;cornerShop?.setPacking(null);
  }
  const packingAllowed=(flavor,snapshot)=>!!cornerShop&&!closed&&!paused&&!recovering&&!contextLost&&!document.hidden&&
    !document.querySelector('dialog[open]')&&world.teaSeatStatus().kind==='idle'&&view.handState()==='idle'&&
    cornerPackingFlavor(cornerOrder,snapshot)===flavor&&!!flavor;
  function setPacking(flavor,mask=0){
    if(!packingAllowed(flavor,world.snapshot())){clearPacking();return false;}
    clearSample();
    if(packingFlavor!==flavor)packingDrawn=false;
    packingFlavor=flavor;cornerShop.setPacking(flavor,mask);return true;
  }
  let shopGiftLamp=null;
  if(cornerShop){scene.add(cornerShop.group,cornerShop.homeSnack);cornerShop.setCarryScene(scene);}
  if(cornerShop&&bedroomScene&&readingRoom){
    // Reuse the cottage's ceramic design. This standalone shop vase borrows
    // the shared mesh/material; the bedroom remains their sole resource owner.
    const source=bedroomScene.vaseMouth.parent,vase=new THREE.Group();
    vase.name='CornerShopGiftVase';vase.position.set(59.02,.952,21.07);vase.visible=false;
    for(const part of source.children)if(part.isMesh)vase.add(part.clone(false));
    // The shop ceiling strips are emissive; a short local pool lights
    // this arrangement without adding shadows or lighting the whole map.
    shopGiftLamp=new THREE.PointLight(0xffe5bd,1.12,1.12,2);
    shopGiftLamp.visible=false;shopGiftLamp.position.set(.06,.40,-.24);vase.add(shopGiftLamp);
    cornerShop.group.add(vase);readingRoom.plant.setShopVase(vase);
  }
  if(bedroomScene){scene.add(bedroomScene.group);bedroomScene.set(bedroom.cabinet);}
  function setBedroom(record){
    if(!bedroomScene||!Object.hasOwn(BEDROOM.slots,record?.cabinet))return false;
    cancelBedroomActions();bedroom=record;bedroomScene.set(record.cabinet);return true;
  }
  function clearBedroomRest(){
    for(const role of ['player','companion']){rest.stand(role,true);delete restCommands[role];}
  }
  const lostScene=manifest.layout.lostRoom?buildLostRoom(THREE,scene):null, lostRoom=createLostRoom();
  let lostLens=false,lostReady=false,lostTagOnly=false,lostCardLens=false;
  function lostAction(action,slot){
    if(!lostScene)return false;
    const out=lostRoom.room(action,slot,world.snapshot(),lostReady&&!closed&&!paused&&!contextLost);
    if(action==='inspect'&&out){lostLens=true;lostTagOnly=false;}
    if(action==='cancel'){lostLens=false;lostTagOnly=false;lostCardLens=false;}
    return out;
  }
  let theatreLens=false;
  const theatre=createRiverTheatre(),theatreScene=readingRoom?buildRiverTheatre(THREE,readingRoom.group):null;
  const residents=stageResidents({THREE,scene,loader,plan:manifest.residentPlan,terrain:manifest.layout.terrain});
  let residentConversationId=null,shopGiftFocus=false;
  const streetPlates=makePlateProps(THREE,scene,manifest.streetErrand);
  let plateLens=false,plateFramed=false,plateSearch=false;
  function closePlateLens(){plateLens=plateFramed=false;}
  let mealLens=false,mealFramed=false;
  function closeMealLens(){mealLens=mealFramed=false;}
  function canFramePlate(actor){
    return plateSearch&&!closed&&!paused&&!contextLost&&!recovering&&!document.hidden&&
      view.chunkLoaded(manifest.streetErrand.chunk)&&atWarmPlate(manifest.streetErrand,actor);
  }
  const openingLetter=makeOpeningLetterProps(THREE,scene,manifest.layout.nodes);
  let residentProbe=1,residentChunks=[];
  // Nearby fixtures contribute real warm light. A reusable pair bounds the
  // GPU work regardless of how many street fixtures are installed in the map.
  const lampPositions=(list,cap)=>Array.isArray(list)?list.slice(0,cap)
    .filter(xyz=>Array.isArray(xyz)&&xyz.length===3&&xyz.every(Number.isFinite)):[];
  const streetLamps=lampPositions(manifest.appearance?.lamps,48).map(position=>({position,indoor:false}));
  if(promenade)streetLamps.push(...riverLamps.filter(p=>!mall||p[2]!==23).map(position=>({position,indoor:false})));
  // Reuse the authored bulbs nearest the two actual starting lamp marks.
  // If an older pack does not contain two separate matches, leave its art alone.
  const lampNodes=new Map(manifest.layout.nodes.filter(n=>['s5','n9'].includes(n.id)).map(n=>[n.id,n]));
  const nearestLamp=node=>{
    let found,best=4.8;
    if(node)for(const lamp of streetLamps){
      const d=Math.hypot(lamp.position[0]-node.x,lamp.position[2]-node.z);
      if(d<best){found=lamp;best=d;}
    }
    return found;
  };
  const initialWest=nearestLamp(lampNodes.get('s5')),initialEast=nearestLamp(lampNodes.get('n9'));
  if(initialWest&&initialEast&&initialWest!==initialEast){initialWest.first=true;initialEast.first=true;}
  let firstLit=lanternStage===1||lanternStage===2;
  const hallLamps=lampPositions(manifest.appearance?.metro?.lights,20).map(position=>({position,indoor:true}));
  const teaLamps=lampPositions(manifest.appearance?.teaRoom?.lights,2).map(position=>({position,indoor:true,tea:true}));
  const eastLamps=lampPositions(manifest.appearance?.eastSquare?.lights,8).map(position=>({position,indoor:false}));
  const arcadeLamps=lampPositions(manifest.appearance?.arcade?.lights,3).map((position,i)=>({position,indoor:true,arcade:true,color:i?0x8de1c0:0xffb274}));
  const south=southPlan(manifest);
  const southLamps=(south?.lamps??[]).map((position,i)=>({position,indoor:true,south:true,bit:1<<i,color:0xffb76c}));
  let southMask=0;
  const fixtureDefs=[...streetLamps,...hallLamps,...teaLamps,...eastLamps,...arcadeLamps,...southLamps];
  const accents=Array.from({length:Math.min(2,fixtureDefs.length)},()=>{
    const light=new THREE.PointLight(0xffa84f,18,6.5,2);
    scene.add(light);
    return light;
  });
  const lightColors=['background','fog','upper','horizon','sky','ground','key','rim','outsideLamp'];
  const lightNums=['hemi','keyI','rimI','exposure','lampI','stars','cloud','water'];
  const palette=t=>Object.fromEntries([...lightColors.map(k=>[k,new THREE.Color(t[k])]),...lightNums.map(k=>[k,t[k]])]);
  let activeTone=palette(tone),fromTone=null,nextTone=null,lightElapsed=0;
  const blends=Object.fromEntries(lightColors.map(k=>[k,new THREE.Color()]));
  const targets={
    background:scene.background,fog:scene.fog.color,upper:sky.uniforms.upper.value,horizon:sky.uniforms.horizon.value,
    sky:hemi.color,ground:hemi.groundColor,key:sun.color,rim:rim.color
  };
  const metroRoof=manifest.appearance?.metro?.interior;
  const metroCovered=q=>Array.isArray(metroRoof)&&metroRoof.length===4&&metroRoof.every(Number.isFinite)&&
    q.x>=metroRoof[0]&&q.x<=metroRoof[1]&&q.z>=metroRoof[2]&&q.z<=metroRoof[3];
  function roofOver(q){
    return !!q&&Boolean(mall&&inMall(q)||inArcade(arcade,q)||tea&&insideTeaRoom(tea.interior,q)||
      readingRoom&&inHome(q)||bedroomScene&&(inBedroom(q)||inHomeLounge(q))||cornerShop&&inShop(q)||
      recordScene&&inRecordShop(q)||lostScene&&insideLost(q)||metroCovered(q));
  }
  let parkedUmbrella=false,borrowedUmbrella=false,umbrellaIntent=false,loanUmbrella=null,sharingUmbrella=false,shareSeconds=0;
  let umbrellaSurface;
  const resetUmbrellaShare=()=>{sharingUmbrella=false;shareSeconds=0;};
  function shareCenter(s){
    if(!umbrellaIntent||!s?.companion||roofOver(s.player)||roofOver(s.companion))return null;
    const a=s.player,b=s.companion;
    // Avoid querying the terrain every frame when the bodies are far apart.
    if(!a||Math.abs(a.x-b.x)>1.06||Math.abs(a.z-b.z)>1.06)return null;
    umbrellaSurface??=createWalkSurface(manifest.layout.terrain);
    return sharedUmbrellaCenter(a,b,umbrellaSurface.clearLine);
  }
  function weather(){
    if(!rain){
      const floorSurvey=createWalkSurface(manifest.layout.terrain);
      rain=createStreetWeather(THREE,{lowMemory:(globalThis.navigator?.deviceMemory??4)<=2,
        floorAt:rainGround(floorSurvey,(x,z)=>renderedStreetFloor(x,z)),
        // Account for the small inward slant of a streak at the roof edge.
        covered:q=>!!(readingRoom&&inHome(q,-.06))||roofOver(q),
        viewOutside:q=>!!readingRoom&&cottageRainView(q,HOME),
        localCover:q=>loanUmbrella?.dry(q)===true});
      scene.add(rain.mesh);
    }
    return rain;
  }
  let streetMode=readWeather(weatherProfile),cover=weatherCover(streetMode);
  if(streetMode==='drizzle')weather().select('drizzle');
  function selectWeather(mode){
    if(!validWeather(mode))return false;
    if(mode==='drizzle')weather().select(mode);
    else rain?.select('dry');
    streetMode=mode;
    if(mode!=='dry')stopRiverStars();
    return true;
  }
  let lastFocus="";
  function selectLight(next){
    if(!validLight(next))return false;
    fromTone={...activeTone};
    for(const k of lightColors)fromTone[k]=activeTone[k].clone();
    lightMode=next;if(next!=='evening')stopRiverStars();
    nextTone=palette(lightStudy(next));lightElapsed=0;return true;
  }
  function updateLight(dt){
    if(!nextTone)return;
    lightElapsed=advanceLight(lightElapsed,dt);
    const a=lightBlend(lightElapsed);
    for(const k of lightColors){
      const v=blends[k].copy(fromTone[k]).lerp(nextTone[k],a);
      if(targets[k])targets[k].copy(v);
      activeTone[k]=v;
    }
    for(const k of lightNums)activeTone[k]=fromTone[k]+(nextTone[k]-fromTone[k])*a;
    hemi.intensity=activeTone.hemi;sun.intensity=activeTone.keyI;rim.intensity=activeTone.rimI;
    renderer.toneMappingExposure=activeTone.exposure;
    for(const lamp of accents)if(!lamp.userData.indoor){
      lamp.color.copy(activeTone.outsideLamp);lamp.intensity=activeTone.lampI;
    }
    if(lightElapsed===1){fromTone=null;nextTone=null;}
  }
  readingRoom?.plant.setCarryScene(scene);
  let parcel=null,playerParcel=false;
  function setRelayParcel(state){
    playerParcel=state?.role==='player';
    if(state)parcel??=makeParcelProp(THREE,scene);
    parcel?.set(state);
  }
  function frameLighting(pose,snapshot,dt=0,elapsed){
    sky.uniforms.time.value=(sky.uniforms.time.value+dt)%780;
    if(jogMarks)jogMarks.group.visible=!!pose&&pose.x>-54&&pose.x<-39&&pose.z>12&&pose.z<35;
    const freeUmbrellaHand=borrowedUmbrella&&snapshot?.player&&!recovering&&!contextLost&&!paused&&
      !document.hidden&&!skipActive&&!homeBusy&&!playerParcel&&!view.cupBusy()&&!rest.busy('player')&&
      !decor.status()&&!curtain.state()&&view.handState()==='idle'&&world.teaSeatStatus().kind==='idle';
    const safeUmbrella=freeUmbrellaHand&&umbrellaIntent&&streetMode==='drizzle'&&!roofOver(snapshot.player);
    if(safeUmbrella){
      loanUmbrella??=buildLoanUmbrella(THREE,scene);
      const center=sharingUmbrella?shareCenter(snapshot):null;
      if(center&&loanUmbrella.frame(snapshot.player,view.parcelGrip,dt,center)){
        shareSeconds=Math.min(3,shareSeconds+Math.min(.10,Math.max(0,dt)));
      }else{
        resetUmbrellaShare();
        loanUmbrella.frame(snapshot.player,view.parcelGrip,dt);
      }
    }else{
      resetUmbrellaShare();
      if(parkedUmbrella&&readingRoom&&Math.abs(pose.x-HOME.umbrellaHook.x)<12&&Math.abs(pose.z-HOME.umbrellaHook.z)<12){
        loanUmbrella??=buildLoanUmbrella(THREE,scene);
        loanUmbrella.park(HOME.umbrellaHook);
      }else if(freeUmbrellaHand&&!view.playerHandsBusy()&&!readingRoom?.plant.carried()){
        loanUmbrella??=buildLoanUmbrella(THREE,scene);
        loanUmbrella.carry(snapshot.player,view.parcelGrip);
      }else if(!parkedUmbrella&&!borrowedUmbrella&&lostReady&&lostRoom.status().count===3&&insideLost(pose)){
        loanUmbrella??=buildLoanUmbrella(THREE,scene);
        loanUmbrella.counter();
      }else loanUmbrella?.hide();
    }
    rain?.frame(pose,dt);
    cover=easeWeather(cover,weatherCover(streetMode),dt);
    sky.uniforms.overcast.value=cover;
    sky.uniforms.stars.value=activeTone.stars*(1-.95*cover);
    sky.uniforms.cloud.value=activeTone.cloud+(1-activeTone.cloud)*cover;
    scene.fog.far=83-11*cover;
    sky.uniforms.haze.value.copy(scene.fog.color);
    promenade?.frame(pose,dt,activeTone.water,scene.fog.color,scene.fog.far);
    if(skipActive&&snapshot){
      if(canSkip(snapshot))skipping.frame(dt);
      else stopRiverSkips();
    }
    mall?.frame(pose);readingRoom?.frame({player:pose});homeMeal?.frame(pose);cornerShop?.frame(pose);
    if(shopGiftLamp)shopGiftLamp.visible=readingRoom.plant.shopGiftVisible()&&inShop(pose);
    if(rehearsalScene){
      if(snapshot)rehearsal.tick(snapshot,rehearsalLive(),dt);
      const state=rehearsal.status();
      rehearsalFrame=state.run?.id??null;
      rehearsalScene.frame(snapshot?.player??pose,state,rehearsalPlan);
    }
    if(homeBusy){
      if(!homeAudible(snapshot?.player??pose)||homePair!==null&&!homeListenReady(snapshot??world.snapshot(),homeVinylRoom(homeRecord)))stopHomeRecord();
      else if(homeClock){
        homeClock=homeAudio.clock();
        if(homeClock?.finished){
          const done=homePair!==null&&homeDrawn?Object.freeze({id:homePair,track:homeRecord.track,...(homeVinylRoom(homeRecord)==='lounge'?{room:'lounge'}:{})}):null;
          const check=homeDrawn&&homeDeck.group.visible?Object.freeze({
            serial:homeRecord.serial??0,track:homeRecord.track,room:homeVinylRoom(homeRecord),
          }):null;
          stopHomeRecord();homeReceipt=done;homeLoanReceipt=check;
        }else if(!homeClock)stopHomeRecord();
        else{homeDeck.frame(homeClock,homeRecord.track);homeDrawn=true;}
      }
    }
    if(recordScene){
      if((recordStarting||recordFrame||recordReceipt)&&!canPlayRecord(snapshot))stopRecord();
      if(recordFrame&&!recordReceipt){
        const frame=recordAudio.clock();
        if(frame)recordFrame=frame;else stopRecord();
      }
      recordScene.frame(snapshot?.player??pose,recordBlind&&recordFrame?{...recordFrame,track:'blind'}:recordFrame,recordLast,!!recordBeat&&!!recordFrame&&recordBeat.inspect(recordFrame.elapsed).open);
    }
    if(bedroomScene){
      decor.step(bedroom,snapshot,inBedroom(pose)&&!rest.busy('player'),dt);
      const d=decor.status();decorFrame=d?.id??null;
      curtain.step(bedroom,snapshot,inBedroom(pose)&&!rest.busy('player'),dt);
      const w=curtain.state();curtainFrame=w?.id??null;
      bedroomScene.frame(pose,bedroom.ornament,d,w?.ratio??(bedroom.curtain?1:0),activeTone,streetMode==='drizzle',dt);
    }
    streetPlates?.frame(pose,dt);openingLetter?.frame(pose);
    if(lostScene&&snapshot){
      lostReady=pose.x>134&&pose.x<147&&pose.z>16&&pose.z<25&&view.chunkLoaded('metro_hall');
      lostRoom.tick(snapshot,lostReady,dt);
      const lostState=lostRoom.status();
      if(!lostState.inspected)lostLens=false;
      if(!lostReady||!(lostAt(snapshot)&1))lostCardLens=false;
      lostScene.frame(pose,lostState,lostReady);
    }
    if(theatreScene){
      if(snapshot)theatre.tick(snapshot,elapsed);
      theatreScene.frame(pose,theatre.status(),dt);
    }
    if(parcel)parcel.update(snapshot,view.parcelGrip,dt);
    if(readingRoom?.plant.carried())readingRoom.plant.frameCarry(snapshot?.player,
      snapshot&&!recovering&&!contextLost&&!paused&&!playerParcel&&!safeUmbrella&&!skipActive?view.flowerGrip:null);
    // Receipts survive independently of the one free palm. An existing
    // food/drink carry takes precedence over showing the mall parcel.
    const umbrellaPlace=loanUmbrella?.placement();
    const freeGrip=snapshot&&!recovering&&!contextLost&&!paused&&!playerParcel&&
      !readingRoom?.plant.carried()&&umbrellaPlace!=='open'&&umbrellaPlace!=='hand'&&!skipActive&&!homeBusy&&
      !residentConversationId&&!loungeSwitchView&&!bookLens&&!lostLens&&!theatreLens&&!recordLens&&!rehearsalLens&&
      !atelierLens&&!curtainLens&&!decorLens?view.flowerGrip:null;
    const carryingFood=cornerShop?.frameCarry(snapshot?.player,freeGrip);
    const drinkCount=carriedDrinks?.frame(snapshot?.player,carryingFood?null:freeGrip);
    mall?.frameCloth(snapshot?.player,atelierLens==='cloth',carryingFood||drinkCount?null:freeGrip);
    const inGames=inArcade(arcade,pose);
    const shopShelter=Math.max(mall?mallShelter(pose):0,cornerShop?cornerShopShelter(pose):0);
    const insideTea=tea&&insideTeaRoom(tea.interior,pose);
    const insideCottage=readingRoom&&inHome(pose)||bedroomScene&&(inBedroom(pose)||inHomeLounge(pose));
    const shelter=insideTea?1:Math.max(shopShelter,
      cottageShelter(pose,readingRoom&&HOME,bedroomScene&&BEDROOM,bedroomScene&&HOME_LOUNGE,insideCottage));
    // Retain the binary shelter check for rain/gameplay. Overcast *light*
    // fades through shop doors alongside key light, not at the roof flag.
    const exteriorCloud=inGames||shopShelter===0&&roofOver(pose)?0:cover*(1-shelter);
    hemi.intensity=activeTone.hemi*(inGames?.77:1-.16*shelter)*(1-.10*exteriorCloud);
    sun.intensity=activeTone.keyI*(inGames?.15:1-.78*shelter)*(1-.41*exteriorCloud);
    rim.intensity=activeTone.rimI*(inGames?.30:1-.55*shelter)*(1-.20*exteriorCloud);
    const cellX=Math.round(pose.x/3)*3,cellZ=Math.round(pose.z/3)*3,key=cellX+":"+cellZ;
    if(key!==lastFocus){
      lastFocus=key;
      if(shadows){
        sun.target.position.set(cellX,0,cellZ);
        sun.position.set(cellX-11,17,cellZ-9);
        sun.shadow.needsUpdate=true;
        renderer.shadowMap.needsUpdate=true;
      }
      if(accents.length){
        const cost=({position:xyz})=>(xyz[0]-cellX)**2+(xyz[2]-cellZ)**2;
        const nearby=fixtureDefs.filter(a=>(!a.south||a.bit&southMask)&&(!a.first||firstLit)).sort((a,b)=>cost(a)-cost(b));
        accents.forEach((lamp,i)=>{
          const at=nearby[i];lamp.visible=!!at&&cost(at)<144;if(!at)return;
          lamp.position.fromArray(at.position);
          lamp.userData.indoor=at.indoor;
          if(at.indoor)lamp.color.setHex(at.color??0xffe3bf);else lamp.color.copy(activeTone.outsideLamp);
          lamp.intensity=at.south?8:at.arcade?17:at.tea?22:at.indoor?35:activeTone.lampI;lamp.distance=at.south?4.1:at.arcade?5.05:at.tea?5.2:at.indoor?8.8:6.5;
        });
      }
    }
  }
  sun.position.set(p.x-11,17,p.z-9);
  frameLighting(p);
  // A single reusable world-space navigation cue, not a light per objective.
  const markerGeometry=new THREE.TorusGeometry(.32,.033,8,26);
  const markerMaterial=new THREE.MeshBasicMaterial({color:0xffc77c,transparent:true,opacity:.82});
  const marker=new THREE.Mesh(markerGeometry,markerMaterial);
  marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
  let afterCup=null;
  const routeNodes=new Set(manifest.layout.nodes.map(n=>n.id));
  const forwardEvent=e=>{
    if(recovering||renderer.getContext().isContextLost())return;
    if(e.type==="tea-cups"&&afterCup){
      const move=afterCup.move;afterCup=null;
      if(move)world.command(move.role,move.cmd);
      else world.leaveTeaSeats();
    }
    onEvent(e);
  };
  const cottageFinish=readingRoom?buildCottageFinish(THREE,[readingRoom.surfaces,bedroomScene?.surfaces]):null;
  const districtDecor=cottageFinish?{
    needsSource:p=>promenade?.needsSource(p)||cottageFinish.needsSource(p)||readingRoom.plant.needsSource(p)||readingRoom.plant.needsGiftSource(p)||readingRoom.bottle.needsSource(p),
    bindSource(root){promenade?.bindSource(root);cottageFinish.bindSource(root);readingRoom.plant.bindSource(root);readingRoom.bottle.bindSource(root);},
  }:promenade;
  const photoProp=site=>site==='study'?readingRoom?.wallPhoto:site==='lounge'?bedroomScene?.loungePhoto:null;
  const shopGiftShot=p=>residentConversationId==='xiaoyan'&&!paused&&!recovering&&!contextLost&&!document.hidden&&
    !p.moving&&p.target===null&&inShop(p)&&readingRoom?.plant.shopGiftVisible()===true;
  const view=createWanderRenderer({THREE,renderer,scene,camera,loader,world,manifest,onError,onEvent:forwardEvent,frameLighting,roadWet:()=>streetMode==='drizzle',districtDecor,hasWallPhoto:site=>photoProp(site)?.visible()===true,hasDeskItem:(slot,id)=>(slot==='vinyl'||slot==='lounge-vinyl')?id==='home-vinyl'&&homeDeck?.group.visible===true&&(slot==='lounge-vinyl')===(homeVinylRoom(homeRecord)==='lounge'):slot==='ticket'?id==='station-ticket'&&readingRoom?.showsTicket('desk')===true:slot==='shelf-ticket'?id==='lounge-station-ticket'&&readingRoom?.showsTicket('lounge')===true:readingRoom?.showsKeepsake(slot,id)===true,streetLightLevel:()=>activeTone.lampI,bedroomRest:bedroomScene?rest:null,homeMeal,roomCamera:lostScene?.cameraBoom,
    residentFocus(player){
      if(!residentConversationId||!residents||paused||recovering||contextLost)return null;
      return shopGiftFocus&&shopGiftShot(player)?null:residents.dialogueTarget(residentConversationId,player);
    },frameTheatre(lens,snapshot){
    plateFramed=false;atelierClothDrawn=false;mealFramed=false;
    if(sampleSide!==null){
      const sample=sampleAllowed()&&cornerSampleShot(snapshot,sampleSide);
      if(sample&&cornerShop.group.visible){
        lens.position.set(...sample.eye);lens.lookAt(...sample.aim);sampleDrawn=true;return 'hidePlayer';
      }
      clearSample();
    }
    if(packingFlavor){
      if(packingAllowed(packingFlavor,snapshot)&&cornerShop.packingLens(lens)){packingDrawn=true;return true;}
      clearPacking();
    }
    if(shopGiftFocus){
      if(shopGiftShot(snapshot.player)){
        lens.position.set(59.43,1.33,20.52);
        lens.lookAt(59.00,1.096,21.07);return true;
      }
      shopGiftFocus=false;
    }
    if(starOn){
      if(canWatchStars(snapshot)){
        lens.position.set(snapshot.player.x+.62,snapshot.player.y+1.93,(snapshot.player.z+snapshot.companion.z)/2);
        skyForward.set(...STAR_AIM).add(lens.position);
        lens.lookAt(skyForward);starDrawn=true;return true;
      }
      stopRiverStars();
    }
    if(skipActive){
      if(canSkip(snapshot)){
        lens.position.set(-45.25,3.15,23.95);lens.lookAt(-34,-.64,23.95);return true;
      }
      stopRiverSkips();
    }
    if(counter&&counter.power!==null){
      if(photoTask||residentConversationId||paused||contextLost||recovering||document.hidden)counter.close();
      else {counter.focus(lens);return 'hidePlayer';}
    }
    if(atelierLens==='cloth'&&mall&&atAtelierTable(snapshot.player)){
      lens.position.set(-78.20,2.88,28.30);lens.lookAt(-78.20,.90,27.16);
      atelierClothDrawn=true;return 'hidePlayer';
    }
    if(atelierLens===true&&mall&&atelierPairReady(snapshot.player,snapshot.companion)){
      lens.position.set(-77.05,2.23,31.35);lens.lookAt(-77.08,1.04,27.52);return true;
    }
    atelierLens=false;
    if(rehearsalScene&&rehearsalLens){
      const current=rehearsal.status();
      const side=rehearsalLens==='preview'?rehearsalPreviewSide(current,snapshot):current.run?.side;
      if(side&&rehearsalLive()&&rehearsalReady(snapshot,side)){
        const camera=REHEARSAL.camera[side];lens.position.set(...camera.eye);lens.lookAt(...camera.aim);return true;
      }
      rehearsalLens=false;
    }
    if(recordScene&&recordLens&&recordFrame&&canPlayRecord(snapshot)){
      // Wide angle inside the shop, with the two mats and the moving
      // turntable in frame. The ordinary orbit/zoom controls take over.
      lens.position.set(-48.76,2.20,36.42);lens.lookAt(-46.55,1.02,38.95);return true;
    }
    if(lostScene&&lostCardLens&&lostReady&&lostScene.cardLens(lens,snapshot))return true;
    if(lostScene&&lostLens&&lostReady&&lostScene.lens(lens,snapshot,lostRoom.status(),lostTagOnly))return true;
    if(mealLens){
      if(!paused&&!contextLost&&!recovering&&homeMeal?.hasDishes()&&(mealAt(snapshot)&1)){
        const p=MEAL.plates.player;
        lens.position.set(p.x+.13,p.y+.46,p.z-.28);
        lens.lookAt(p.x,p.y-.02,p.z+.027);
        mealFramed=true;return 'hidePlayer';
      }
      closeMealLens();
    }
    if(plateLens){
      if(canFramePlate(snapshot.player)&&streetPlates.warmLens(lens)){plateFramed=true;return true;}
      closePlateLens();
    }
    if(decorLens&&decorFrame&&bedroomScene){bedroomScene.lens(lens);return true;}
    if(bedroomScene&&bedroom.ornament&&performance.now()<bouquetPreviewUntil){bedroomScene.bouquetLens(lens);return true;}
    if(curtainLens&&bedroomScene&&windowReady(snapshot)&&(curtainFrame!==null||performance.now()<curtainUntil)){
      if(bedroomScene.windowLens(lens,snapshot,curtainLens))return true;
      curtainLens=false;
    }
    if(bookLens){
      const shot=loungeBookLook(snapshot,bookLens.side);
      if(shot&&bedroomScene?.loungeBook.page!==null){
        bedroomScene.loungeBook.frame(performance.now());
        if(bookLens.puzzle){
          // Look down over the original tray, with the three slots left to
          // right. Reserve the right edge for the reader/keyboard controls.
          const [x,y,z]=shot.aim;
          lens.position.set(x+.55,y+1.05,z-.22);lens.lookAt(x-.12,y-.035,z-.22);
          bookLens.framed=true;
        }else{lens.position.set(...shot.eye);lens.lookAt(...shot.aim);}
        return true;
      }
      closeLoungeBook();
    }
    if(loungeSwitchView){
      if(atLoungeSwitch(snapshot.player)){
        lens.position.set(...LOUNGE_ROCKER.eye);lens.lookAt(...LOUNGE_ROCKER.point);return true;
      }
      loungeSwitchView=false;
    }
    if(loungeLightUntil){
      if(performance.now()<loungeLightUntil&&atLoungeSwitch(snapshot.player)){
        lens.position.set(-38.28,1.87,13.28);lens.lookAt(-35.50,1.20,15.36);return true;
      }
      loungeLightUntil=0;
    }
    if(!theatreLens||!theatre.status().active||theatreMask(snapshot)!==3)return false;
    lens.position.set(-41.30,1.91,8.58);lens.lookAt(-41.79,1.55,12.25);return true;
  },hasShadows:shadows});
  renderedStreetFloor=view.flatStreetHeight;
  function closeLoungeBook(){bookLens=null;bedroomScene?.loungeBook.choose(null,performance.now());}
  function firstLanterns(stage){
    const lit=stage===1||stage===2;
    if(lit!==firstLit){firstLit=lit;lastFocus="";}
  }
  function southLights(value){
    const mask=Number.isInteger(value)?value&7:0;
    if(mask===southMask)return;
    southMask=mask;lastFocus="";view.setSouthMask(mask);
  }
  function leaveTeaSeats(hard=false){
    if(!hard&&view.returnTeaCups()){
      afterCup={move:null};return true;
    }
    if(hard)cancelTeaCups();
    return world.leaveTeaSeats(hard);
  }
  function cancelTeaCups(){afterCup=null;view.cancelTeaCups();}
  function bedroomToggle(role){
    if(!bedroomScene||!['player','companion'].includes(role)||
      (world.teaSeatStatus()?.kind??'idle')!=='idle')return false;
    const snap=world.snapshot();
    if(!atBedroom(snap[role],BEDROOM.points[role])||!rest.busy(role)&&!view.fitHomeBed(role))return false;
    if(!rest.toggle(role,snap))return false;
    if(snap.companionMode==='follow')world.command('companion',{type:'wait'});
    delete restCommands[role];
    return true;
  }
  function beginHomeMeal(record,mask){
    if(!homeMeal||world.teaSeatStatus()?.kind!=='idle'||rest.busy('player')||rest.busy('companion'))return false;
    view.releaseHands(true);
    if(world.snapshot().companionMode==='follow')world.command('companion',{type:'wait'});
    return view.beginHomeMeal(record,mask);
  }
  function command(role,cmd){
    if(recovering||contextLost)return false;
    if(cmd&&(['move','follow','halt'].includes(cmd.type)||
       cmd.type==='drive'&&Math.hypot(cmd.x,cmd.z)>.01)){
      clearPacking();view.stopDuet();view.stopGreeting();view.swatchPreview(null);stopRecord();stopRehearsal();
      if(role==='player'||lostRoom.status().open)lostAction('cancel');
      if(role==='player'){counter?.close();cancelBedroomActions();view.showWallPhoto(false);view.inspectDesk(null);}
      if(homeMeal||bedroomScene){closeMealLens();view.cancelHomeMeal(role);}
    }
    if(bedroomScene&&rest.busy(role)&&cmd){
      if(cmd.type==='drive'&&Number.isFinite(cmd.x)&&Number.isFinite(cmd.z)){
        if(Math.hypot(cmd.x,cmd.z)<.01){if(restCommands[role]?.type==='drive')delete restCommands[role];return true;}
        restCommands[role]={...cmd};rest.stand(role);return true;
      }
      if(cmd.type==='move'||cmd.type==='follow'){
        restCommands[role]={...cmd};rest.stand(role);return true;
      }
      if(cmd.type==='wait'||cmd.type==='halt'){delete restCommands[role];rest.stand(role);return true;}
    }
    if(cmd?.type==="halt"&&afterCup?.move?.role===role){
      afterCup.move=null;
      return true;
    }
    if((role==="player"||role==="companion")&&cmd&&world.teaSeatStatus().kind==="seated"){
      const drive=cmd.type==="drive"&&Number.isFinite(cmd.x)&&Number.isFinite(cmd.z);
      if(afterCup&&(cmd.type==="wait"||(drive&&Math.hypot(cmd.x,cmd.z)<.01&&
        afterCup.move?.role===role&&afterCup.move.cmd.type==="drive"))){
        afterCup.move=null;return true;
      }
      const leaves=(drive&&Math.hypot(cmd.x,cmd.z)>=.01)||(cmd.type==="move"&&routeNodes.has(cmd.node))||
        (role==="companion"&&cmd.type==="follow");
      // Don't start putting down real cups for a destination that the
      // avatars cannot reach after standing. A valid route is still rechecked on departure.
      if(leaves&&cmd.type==='move'&&cmd.requireClear===true&&view.cupBusy()&&
        world.routeMeters(role,cmd.node)===null)return false;
      if(leaves&&view.returnTeaCups()){
        afterCup={move:{role,cmd:{...cmd}}};return true;
      }
    }
    if(cmd&&(['move','follow','halt','wait','run','walk'].includes(cmd.type)||
       cmd.type==='drive'&&Math.hypot(cmd.x,cmd.z)>.01)&&view.handState()==='positioning')view.releaseHands(true);
    return world.command(role,cmd);
  }
  const steps=createStreetSteps();
  const feetReady=()=>!paused&&!contextLost&&!recovering&&!closed&&!document.hidden&&view.viewReady();
  const stepMix={
    surface(){
      const p=feetPlayer;
      return stepSurface(readingRoom&&inHome(p)||bedroomScene&&(inBedroom(p)||inHomeLounge(p)),
        streetMode==='drizzle'&&!roofOver(p));
    },
    quiet:()=>recordStarting||!!recordFrame||homeBusy||!!document.querySelector('dialog[open]')||
      document.getElementById('listenRole')?.getAttribute('aria-pressed')==='true',
  };
  let feetPlayer=null;
  let closed=false,paused=false,raf=0,last=0,contextLost=false,recovering=false;
  const reader=memoirFrameGate(),book=document.getElementById('book'),atlas=document.getElementById('routeAtlas');
  const atlasIdle=()=>!recovering&&view.viewReady()&&!world.activeMovement()&&
    !view.cupBusy()&&!['aligning','releasing'].includes(view.handState())&&
    !recordStarting&&!recordFrame&&!homeBusy&&!skipActive&&rehearsalFrame===null&&
    decorFrame===null&&curtainFrame===null&&!afterCup;
  let photoTask=null,fastPhoto=true;
  const buffer=bindFrameBuffer(renderer,camera);
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    buffer.size(w,h,cadence.size(w,h,globalThis.devicePixelRatio||1));
  }
  function loop(t){
    if(closed||paused||contextLost||renderer.getContext().isContextLost())return;
    // Do not queue new GPU draws in front of the photograph's readback.
    // DOM/UI still paints, and we do not fast-forward physics afterwards.
    if(photoTask?.pendingGPU){cadence.reset();last=t;raf=requestAnimationFrame(loop);return;}
    const overlay=reader.frame(t,coveredStreetScene(book,atlas,atlasIdle));
    if(overlay.changed)cadence.reset();
    const decision=overlay.reading?overlay:cadence.frame(t);
    if(decision.changed&&!overlay.reading)buffer.scale(decision.scale);
    if(decision.draw){
      const dt=last===0?0:(t-last)/1000;
      updateLight(dt);
      if(residents){
        residentProbe+=dt;
        if(residentProbe>.25){residentProbe=0;residentChunks=view.loadedChunks();}
        const snap=world.snapshot();
        residents.update(snap.player,residentChunks,dt,snap.companion,residentConversationId,streetMode==='drizzle');
      }
      decorFrame=curtainFrame=null;view.frame(dt);
      if(steps.enabled()&&feetReady()){
        feetPlayer=world.snapshot().player;steps.frame(feetPlayer,dt,stepMix);
      }
      if(skipActive&&canSkip())skipping.drew();
      if(jogPending){
        const j=world.jogStatus(),s=world.snapshot();
        if(j.kind==='arrived'&&!recovering&&!contextLost&&view.viewReady()&&
           ['player','companion'].every(role=>atJogPad(s[role],role,'finish'))){
          jogReceipt={drawn:true,seconds:j.seconds};jogPending=false;
        }else if(j.kind!=='walking'){jogPending=false;}
      }
      if(rehearsalFrame!==null&&rehearsalLive())rehearsal.draw(rehearsalFrame);
      if(recordFrame?.finished&&!recordReceipt&&canPlayRecord()){
        recordReceipt={track:recordFrame.track,...(recordSolo?{solo:true}:{}),...(recordBlind?{blind:true}:{}),...(recordBeat?{hits:recordBeat.finish()}: {})};recordAudio.stop();
      }
      if(recovering&&!renderer.getContext().isContextLost()&&view.viewReady()){
        recovering=false;
        onViewState('ready');
      }
      if((decorFrame!==null||curtainFrame!==null)&&!contextLost&&!renderer.getContext().isContextLost()){
        if(decorFrame!==null)decor.draw(decorFrame);
        if(curtainFrame!==null)curtain.draw(curtainFrame);
      }
      if(bedroomScene)for(const role of ['player','companion']){
        if(restCommands[role]&&!rest.busy(role)){
          const move=restCommands[role];delete restCommands[role];world.command(role,move);
        }
      }
      last=t;
    }
    raf=requestAnimationFrame(loop);
  }
  const postcards=postcardPlan(manifest.layout);
  function captureScoutFrame(note){
    if(document.hidden||!view.viewReady()||residentConversationId!=='xiaohua'||
       view.handState()!=='idle'||world.teaSeatStatus().kind!=='idle'||rest.busy('player'))return null;
    const frame=residents?.scoutFrame(world.snapshot().player,note);
    return frame?residents.withScoutSubject(()=>takePhoto(frame,{direct:true})):null;
  }
  function captureStreetPostcard(id){
    const t=postcards?.find(p=>p.spec.id===id);
    if(!t||!postcardAt(world.snapshot().player,t)||document.hidden||view.handState()!=='idle'||
       world.teaSeatStatus().kind!=='idle'||rest.busy('player'))return null;
    // A small, explicitly requested still. Copy its pixels in the same
    // draw turn instead of waiting on a second asynchronous GPU operation.
    return takePhoto(view.authoredPostcard(id),{direct:true});
  }
  function takePhoto(frame,{retryAllowed,direct=false}={}){
    if(starOn||skipActive)return null;
    if(closed||paused||recovering||contextLost||!frame||photoTask)return null;
    const t=performance.now(),origin=retryAllowed?world.snapshot():null;
    const task=new AbortController();
    photoTask=task;
    function capture(){
      const marked=marker.visible;
      marker.visible=false;
      try{
        return view.capturePhoto(frame,(source,stats)=>{
          const full=frame.liveView===true||frame.wardrobePortrait===true;
          const crop=frame.wardrobePortrait===true?wardrobePortraitCrop(source.width,source.height):full&&source.width>=2&&source.height>=2?
            {x:0,y:0,w:source.width,h:source.height}:photoCrop(source.width,source.height);
          if(!crop)return null;
          const output=document.createElement('canvas');
          if(full){
            const scale=Math.min(1,(frame.wardrobeThumbnail===true?200:720)/Math.max(crop.w,crop.h));
            output.width=Math.round(crop.w*scale);output.height=Math.round(crop.h*scale);
          }else{
            output.width=Math.min(880,crop.w);
            output.height=Math.max(1,Math.round(output.width*9/16));
          }
          const ctx=output.getContext('2d',{alpha:false});
          if(!ctx)return null;
          const encode=(mode,submitMs)=>new Promise(resolve=>{
            // The visible game canvas is no longer involved in encoding.
            output.toBlob(blob=>{
              if(!blob||closed||contextLost||task.signal.aborted){resolve(null);return;}
              const reader=new FileReader();
              reader.onload=()=>resolve(task.signal.aborted?null:
                {url:reader.result,stats:{...stats,mode,submitMs,ms:performance.now()-t}});
              reader.onerror=reader.onabort=()=>resolve(null);
              reader.readAsDataURL(blob);
            },'image/jpeg',.84);
          });
          if(!direct&&fastPhoto&&typeof globalThis.createImageBitmap==='function'){
            try{
              // This same-task call takes ownership of the pixels from the shot,
              // before the WebGL canvas can discard its drawing buffer.
              const pending=createImageBitmap(source,crop.x,crop.y,crop.w,crop.h,{
                resizeWidth:output.width,resizeHeight:output.height,resizeQuality:'high',
              });
              const submitMs=performance.now()-t;
              task.pendingGPU=true;
              return pending.then(bitmap=>{
                task.pendingGPU=false;
                try{
                  if(task.signal.aborted)return null;
                  ctx.drawImage(bitmap,0,0);
                  return encode('bitmap',submitMs);
                }finally{bitmap.close?.();}
              },()=>{
                task.pendingGPU=false;
                if(task.signal.aborted)return null;
                fastPhoto=false;
                // The old WebGL buffer is no longer valid here. Re-render once
                // only if this is still the same shutter and the pair hasn't moved.
                if(!retryAllowed?.()||closed||paused||recovering||contextLost)return null;
                if(!samePhotoPositions(origin,world.snapshot()))return null;
                return capture();
              });
            }catch{fastPhoto=false;}
          }
          // Old WebViews still get the same shot, copied during its render turn.
          ctx.drawImage(source,crop.x,source.height-crop.y-crop.h,crop.w,crop.h,0,0,output.width,output.height);
          return encode('compat',performance.now()-t);
        });
      }
      finally{marker.visible=marked;}
    }
    let result;
    try{result=capture();}catch(error){result=Promise.reject(error);}
    let cancel;
    const stopped=new Promise(resolve=>{
      cancel=()=>resolve(null);
      if(task.signal.aborted)cancel();else task.signal.addEventListener('abort',cancel,{once:true});
    });
    const timeout=setTimeout(()=>{if(task.pendingGPU)fastPhoto=false;task.abort();},9000);
    return Promise.race([Promise.resolve(result),stopped]).finally(()=>{
      clearTimeout(timeout);task.signal.removeEventListener('abort',cancel);
      if(photoTask===task)photoTask=null;
    });
  }
  function stop(){cancelAnimationFrame(raf);last=0;reader.reset();cadence.reset();}
  function setPaused(value){
    if(closed)return;paused=!!value;if(paused){counter?.close();closeMealLens();clearPacking();closePlateLens();view.focusRainTable(false);steps.stop();view.resetFace();view.stopDuet();view.stopGreeting();stopHomeRecord();stopRiverSkips();residents?.stopXiaohuaGuide();atelierLens=false;view.inspectDesk(null);rain?.suspend();stopRiverJog();residents?.stopAttention();stopRecord();stopRehearsal(true);cancelBedroomActions();lostAction('cancel');view.swatchPreview(null);view.cancelHomeMeal();view.showWallPhoto(false);clearBedroomRest();theatre.arm(false);theatreLens=false;photoTask?.abort();view.releaseHands(true);view.inspectSign();view.inspectEast();view.lookSouth(false);view.leaveTeaFocus();leaveTeaSeats(true);}stop();
    if(!paused&&!contextLost)raf=requestAnimationFrame(loop);
  }
  function visibility(){setPaused(document.hidden);}
  function lost(e){
    e.preventDefault();
    if(closed||contextLost)return;
    contextLost=recovering=true;counter?.close();closeMealLens();clearPacking();closePlateLens();view.focusRainTable(false);steps.stop();view.resetFace();view.stopDuet();view.stopGreeting();stopHomeRecord();stopRiverSkips();residents?.stopXiaohuaGuide();atelierLens=false;view.inspectDesk(null);rain?.suspend();stopRiverJog();stop();residents?.stopAttention();stopRecord();stopRehearsal(true);
    cancelBedroomActions();lostAction('cancel');view.swatchPreview(null);view.cancelHomeMeal();
    view.showWallPhoto(false);clearBedroomRest();theatre.arm(false);theatreLens=false;photoTask?.abort();view.releaseHands(true);
    view.inspectSign();view.inspectEast();view.lookSouth(false);view.leaveTeaFocus();leaveTeaSeats(true);
    view.followCourseCompanion(false);world.interruptMotion();
    onViewState('lost');
  }
  function restored(){
    if(closed||!contextLost)return;
    contextLost=false;
    // Three.js has re-created its device resources. A restored event is not
    // a drawn frame. Leave controls shut until the first render has returned.
    renderer.shadowMap.needsUpdate=true;
    if(!paused){stop();raf=requestAnimationFrame(loop);}
  }
  const observer=new ResizeObserver(resize);
  function dispose(){
    if(closed)return;closed=true;steps.dispose();photoTask?.abort();stop();stopHomeRecord();homeAudio?.dispose();homeDeck?.dispose();recordAudio?.dispose();recordScene?.dispose();rehearsalScene?.dispose();observer.disconnect();
    document.removeEventListener("visibilitychange",visibility);
    canvas.removeEventListener("webglcontextlost",lost);
    canvas.removeEventListener("webglcontextrestored",restored);
    stopRiverSkips();skipping?.dispose();skipping=null;cancelTeaCups();view.dispose();parcel?.dispose();parcel=null;markerGeometry.dispose();markerMaterial.dispose();sky.dispose();rain?.dispose();promenade?.dispose();jogMarks?.dispose();mall?.dispose();theatreScene?.dispose();readingRoom?.dispose();homeMeal?.dispose();bedroomScene?.dispose();cottageFinish?.dispose();cornerShop?.dispose();carriedDrinks?.dispose();lostScene?.dispose();loanUmbrella?.dispose();residents?.dispose();streetPlates?.dispose();openingLetter?.dispose();sun.shadow.dispose();renderer.dispose();
  }
  try{
    resize();observer.observe(canvas);
    document.addEventListener("visibilitychange",visibility);
    canvas.addEventListener("webglcontextlost",lost);
    canvas.addEventListener("webglcontextrestored",restored);
    await view.start();visibility();
    const liveConversationScene=()=>!closed&&!paused&&!recovering&&!contextLost&&!document.hidden&&view.viewReady();
    function companionStreetWeather(){
      if(!liveConversationScene())return '';
      const {companion}=world.snapshot();
      if(companion&&shareSeconds>=.55&&sharingUmbrella&&loanUmbrella?.dry(companion))
        return '你和同行的人正在露天雨里共撑一把从西厅借来的公用伞。';
      return companion?streetWeatherFact(streetMode,roofOver(companion)):'';
    }
    function companionHomeFacts(){
      if(!liveConversationScene())return '';
      const rooms=[readingRoom?.group,bedroomScene?.group].filter(Boolean);
      if(!rooms.length)return '';
      const vinylVisible=homeDeck?.group.visible===true&&readingRoom?.group.visible===true;
      const vinylPosition=homeDeck?.group.position;
      return homeSceneFacts({view:world.snapshot(),
        ready:{study:!!readingRoom,bedroom:!!bedroomScene,lounge:!!bedroomScene&&manifest.layout.riverHomeLounge===true},
        photo:readingRoom?.wallPhoto.visible()===true,deskLamp:readingRoom?.deskLampObservation(),
        window:bedroomScene?.windowObservation(),stationTicket:readingRoom?.ticketObservation(),shelfTicket:readingRoom?.ticketObservation('lounge'),
        loungeLamp:bedroomScene?.loungeLampObservation(),loungeBook:bedroomScene?.loungeBookObservation(),
        loungePhoto:photoProp('lounge')?.visible()===true,
        vinyl:vinylVisible?{room:homeVinylRoom(homeRecord),point:[vinylPosition.x,vinylPosition.y+.07,vinylPosition.z],
          spinning:!!homeClock&&!homeClock.finished}:null,
        clearRay:createHomeSight(THREE,rooms)});
    }
    function showLoungeBook(page,puzzle=null){
      if(page===null){closeLoungeBook();return true;}
      if(!bedroomScene||!liveConversationScene())return false;
      const shot=loungeBookLook(world.snapshot(),bookLens?.side);
      if(!shot||!bedroomScene.loungeBook.choose(page,performance.now()))return false;
      if(puzzle)bedroomScene.loungeBook.setPuzzle(puzzle);
      bookLens={...shot,puzzle:puzzle!==null,framed:false};loungeLightUntil=0;return true;
    }
    const loungeRay=new THREE.Raycaster(),loungeNdc=new THREE.Vector2();
    function pickLoungePiece(x,y){
      if(!bookLens?.puzzle||!bookLens.framed||!liveConversationScene()||
         !bedroomScene?.group.visible||![x,y].every(Number.isFinite))return null;
      const r=canvas.getBoundingClientRect();
      if(r.width<=0||r.height<=0||x<r.left||x>r.right||y<r.top||y>r.bottom||
         !loungeBookLook(world.snapshot(),bookLens.side))return null;
      loungeRay.setFromCamera(loungeNdc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),camera);
      return bedroomScene.loungeBook.hitPiece(loungeRay,bedroomScene.group);
    }
    function selectLoungePiece(id){
      if(bookLens?.puzzle)bedroomScene?.loungeBook.selectPiece(id);
    }
    let gestureSurface=null;
    function startGreeting(role,kind){
      if(!liveConversationScene()||photoTask||loungeLightUntil>performance.now()||loungeSwitchView||bookLens||starOn||skipActive||
        theatreLens||lostLens||rehearsalLens||recordLens||atelierLens||curtainLens||decorLens||performance.now()<bouquetPreviewUntil||
        view.arcadeFocused()||view.status().vendingFocus||loanUmbrella?.visible())return false;
      gestureSurface??=createWalkSurface(manifest.layout.terrain);
      return view.beginGreeting(role,kind,(a,b,motion)=>{
        if(!gestureSurface.clearLine(a,b))return false;
        if(!comicCue(motion)&&!['wave','shrug','cheer','blowKiss'].includes(motion))return true;
        const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
        // Keep the swept arm inside the current walkable opening.
        return [-1,1].every(side=>gestureSurface.clearLine(a,
          {x:a.x+(side*dz*.65+dx*.22)/d,z:a.z+(-side*dx*.65+dz*.22)/d}));
      });
    }
    function startRiverDuet(){
      if(!liveConversationScene()||photoTask||loungeLightUntil>performance.now()||loungeSwitchView||bookLens||starOn||skipActive||
        theatreLens||lostLens||rehearsalLens||recordLens||atelierLens||curtainLens||decorLens||performance.now()<bouquetPreviewUntil||
        view.arcadeFocused()||view.status().vendingFocus||loanUmbrella?.visible())return false;
      return view.beginDuet();
    }
    return {command,startRiverDuet,stopRiverDuet:view.stopDuet,duetTimeline:view.duetTimeline,pickLoungePiece,selectLoungePiece,startGreeting,canGesture:view.canGesture,closeKissReady:view.closeKissReady,stopGreeting:view.stopGreeting,captureStreetPostcard,captureScoutFrame,companionHomeFacts,companionStreetWeather,showLoungeBook,residentLocations:()=>residents?.locations()??[],
     startXiaohuaGuide:()=>!closed&&!paused&&!contextLost&&!recovering&&!document.hidden&&residents?.startXiaohuaGuide(world.snapshot().player)===true,
     stopXiaohuaGuide:()=>residents?.stopXiaohuaGuide(),
    residentRoute:id=>!closed&&!paused&&!recovering&&!contextLost&&!document.hidden?
      residents?.guide(id,manifest.layout.nodes,node=>world.routePreview('player',node))??null:null,
    pendingRoute(role){
      const restMove=restCommands[role],cupMove=afterCup?.move;
      if(restMove?.type==="move")return {node:restMove.node,phase:"stand"};
      if(cupMove?.role===role&&cupMove.cmd.type==="move")return {node:cupMove.cmd.node,phase:"cups"};
      const node=world.queuedMove(role);
      return node?{node,phase:"stand"}:null;
    },
    pickOwnTeaDrink(x,y){
      return liveConversationScene()&&!residentConversationId&&!photoTask&&!rest.busy('player')&&!rest.busy('companion')?
        view.pickOwnTeaDrink(x,y):null;
    },
    pickMetroSign(x,y){
      return liveConversationScene()&&!residentConversationId&&!rest.busy('player')&&!rest.busy('companion')&&view.pickMetroSign(x,y);
    },
    pickResident(x,y){
      if(!residents||!liveConversationScene()||residentConversationId||sampleSide!==null||photoTask||loungeSwitchView||bookLens||
         starOn||skipActive||theatreLens||lostLens||rehearsalLens||recordLens||atelierLens||curtainLens||decorLens||
         loungeLightUntil>performance.now()||bouquetPreviewUntil>performance.now()||packingFlavor||
         view.arcadeFocused()||view.playerHandsBusy()||view.handState()!=='idle')return null;
      const status=view.status();
      if(status.deskFocus||status.wallPhotoFocus||status.vendingFocus||status.drinkTableFocus||status.eastFocus||
         status.southFocus||status.swatchSide||status.teaSeat?.kind!=='idle'||status.teaFocus||
         status.teaCupBusy||rest.busy('player')||rest.busy('companion'))return null;
      const r=canvas.getBoundingClientRect(),{player,companion}=world.snapshot();
      return r.width>0&&r.height>0?residents.pick(player,companion,camera,
        (x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height):null;
    },
    nearbyResident:(player,id)=>!closed&&!paused&&!recovering&&!contextLost&&!document.hidden?
      residents?.nearby(player,id)??null:null,
    followingResident:()=>residents?.following()??null,
    focusResident(id){if(id!==residentConversationId)shopGiftFocus=false;residentConversationId=id??null;},
    inspectShopGift(){
      const p=world.snapshot().player;
      if(closed||!shopGiftShot(p)||residents?.nearby(p,'xiaoyan')?.id!=='xiaoyan')return false;
      shopGiftFocus=!shopGiftFocus;return true;
    },
    focusedResident:()=>residentConversationId,
    setFramePreference(mode){cadence.setPreference(mode);},
    stepAudio:{supported:steps.supported,enabled:steps.enabled,busy:steps.busy,
      start:()=>steps.start(feetReady),stop:steps.stop},
    inviteResident:id=>!closed&&!paused&&!recovering&&!contextLost&&!document.hidden&&
      (residents?.lead(id,world.snapshot().player)??false),
    dismissResident:()=>residents?.dismiss(),
    residentVisuals:id=>residents?.visualOptions(id,world.snapshot().player)??[],
    playResidentVisual(id,kind){
      return !paused&&!closed&&!recovering&&!contextLost&&!document.hidden&&residentConversationId===id&&
       (residents?.playVisual(id,kind,world.snapshot().player)??false);
    },
    greetResident(id,cue='hello'){
      return !closed&&!paused&&!recovering&&!contextLost&&!document.hidden&&
        (residents?.greet(id,world.snapshot().player,cue)??false);
    },beginRehearsal,previewRehearsal,stopRehearsal,canSaveRehearsal,setRehearsalMode(mode){rehearsalPlan=mode;},
    acceptRehearsal(receipt){
      if(!canSaveRehearsal(receipt))return false;
      const accepted=rehearsal.ack(receipt,world.snapshot(),true);
      if(accepted)rehearsalLens=false;return accepted;
    },startRecord,stopRecord,setHomeVinyl,startHomeRecord,stopHomeRecord,takeHomeLoanReceipt(){const receipt=homeLoanReceipt;homeLoanReceipt=null;return receipt;},pickHomeVinyl(x,y){
      if(!homeDeck?.group.visible||view.status().deskFocus!=='home-vinyl')return null;
      const snapshot=world.snapshot();
      if(!homeAudible(snapshot.player)||!atHomeVinyl(snapshot,homeVinylRoom(homeRecord)))return null;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0?homeDeck.pick(camera,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height):null;
    },homeVinylStatus:()=>({ready:!!homeDeck,loungeReady:!!homeDeck&&!!bedroomScene&&manifest.layout.riverHomeLounge===true,busy:homeBusy,playing:!!homeClock,receipt:homeReceipt}),recordBeatCue(){
      if(!recordBeat||recordReceipt||paused||contextLost||recovering||document.hidden)return null;
      const now=recordAudio.clock();
      return now&&!now.finished?recordBeat.inspect(now.elapsed):null;
    },tapRecordBeat(){
      if(!recordBeat||recordReceipt||!canPlayRecord())return false;
      const now=recordAudio.clock();
      return !!now&&!now.finished&&recordBeat.tap(now.elapsed);
    },setLastRecord(key){recordLast=knownRecord(key)?key:null;},beginDecor(){
      if(!bedroomScene||curtain.state()||!decor.start(bedroom,world.snapshot(),!closed&&!paused&&!contextLost&&!rest.busy('player')))return false;
      decorLens=true;return true;
    },previewBedroomBouquet(){
      if(bedroomScene&&bedroom.ornament&&!closed&&!paused&&!contextLost&&!recovering)bouquetPreviewUntil=performance.now()+2600;
    },cancelDecor,beginCurtain(){
      const here=world.snapshot();
      if(!bedroomScene||decor.status()||!curtain.start(bedroom,here,!closed&&!paused&&!contextLost&&!rest.busy('player')))return false;
      curtainLens=bedroomWindowShot(here)?.side??false;curtainUntil=0;return true;
    },cancelCurtain,finishCurtain(record){
      const keep=curtainLens;
      if(!setBedroom(record))return false;
      if(keep){curtainLens=keep;curtainUntil=performance.now()+1600;}return true;
    },pickOwnBed(x,y){
      if(!bedroomScene||closed||paused||contextLost||recovering||!inBedroom(world.snapshot().player,-.025))return false;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0&&bedroomScene.pickOwnBed(camera,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height);
    },lostAction,lostCount:n=>{lostLens=false;lostTagOnly=false;return lostRoom.set(n);},
    prepareLostNotice:()=>lostScene?.prepareCard()===true,
    setLostNotice(on){if(on!==true)lostCardLens=false;return lostScene?.setCard(on)===true;},
    showLostNotice(on){
      if(on!==true){lostCardLens=false;return true;}
      if(!lostReady||!liveConversationScene()||!(lostAt(world.snapshot())&1)||!lostScene?.cardVisible())return false;
      lostLens=false;lostCardLens=true;return true;
    },
    lostNoticeVisible:()=>lostScene?.cardVisible()===true,
    lostNoticeFocused:()=>lostCardLens,
    showLostTag(on){
      const s=lostRoom.status();
      if(!lostReady||closed||paused||contextLost||recovering||!s.inspected||s.slot!==null)return false;
      lostLens=true;lostTagOnly=on===true;return true;
    },
    pickLostSlot(x,y){
      const s=lostRoom.status();
      if(!lostReady||closed||paused||contextLost||recovering||!lostLens||lostTagOnly||!s.open||s.slot!==null)return null;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0?lostScene.pickSlot(camera,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height):null;
    },setLoanUmbrella(on,park=false){
      parkedUmbrella=on===true&&park===true;
      borrowedUmbrella=on===true&&!parkedUmbrella;
      umbrellaIntent=false;resetUmbrellaShare();loanUmbrella?.hide();
    },toggleLoanUmbrella(){
      if(!borrowedUmbrella||closed||paused||contextLost||recovering)return false;
      umbrellaIntent=!umbrellaIntent;
      if(!umbrellaIntent){resetUmbrellaShare();loanUmbrella?.hide();}
      return umbrellaIntent;
    },umbrellaShareStatus(){
      return {offered:sharingUmbrella,seconds:shareSeconds,near:loanUmbrella?.visible()===true&&!!shareCenter(world.snapshot())};
    },toggleUmbrellaShare(){
      if(sharingUmbrella){resetUmbrellaShare();return false;}
      if(closed||paused||recovering||contextLost||streetMode!=='drizzle'||!loanUmbrella?.visible()||!shareCenter(world.snapshot()))return false;
      sharingUmbrella=true;return true;
    },swatchPreview:view.swatchPreview,setRainTable:view.setRainTable,
    rainTableFocus:on=>view.focusRainTable(on===true&&!closed&&!paused&&!recovering&&!contextLost),
    rainTableFocused:view.rainTableFocused,rainTableReady:view.rainTableReady,
    rainTableDrawn:()=>!closed&&!paused&&!recovering&&!contextLost?view.rainTableDone():null,
    captureSwatch(side){return takePhoto(view.swatchFrame(side));},setUniformColor:view.setUniformColor,setCasualColor:view.setCasualColor,wardrobePreview:view.wardrobePreview,turnWardrobe:view.turnWardrobe,wardrobeDetail:view.wardrobeDetail,playerHairStyles:view.playerHairStyles,playerHairOptions:view.playerHairOptions,setPlayerHair:view.setPlayerHair,playerOutfits:view.playerOutfits,setPlayerOutfit:view.setPlayerOutfit,playerBrooch:view.playerBrooch,setPlayerBrooch:view.setPlayerBrooch,playerAccessories:view.playerAccessories,setPlayerAccessory:view.setPlayerAccessory,setRoutePace:(node,pace)=>!closed&&!paused&&!recovering&&!contextLost&&world.setRoutePace(node,pace),routeMeters:world.routeMeters,followingMeters:world.followingMeters,routePreview:world.routePreview,routeBlockedSeconds:world.routeBlockedSeconds,followCourseCompanion:view.followCourseCompanion,setCompanionConversation:view.setCompanionConversation,companionVisuals:view.companionVisuals,playCompanionVisual:view.playCompanionVisual,companionVoiceLevel:view.companionVoiceLevel,canCompanionVoiceLevel:view.canCompanionVoiceLevel,setRelayParcel,setVending(record){view.setVending(record);carriedDrinks?.set(record);},inspectVending:view.inspectVending,pickVending:view.pickVending,inspectDrinkTable:view.inspectDrinkTable,snapshot:world.snapshot,checkpoint:world.checkpoint,unlockArcade:world.unlockArcade,arcadeFrame:view.setArcadeFrame,firstLanterns,southLights,lookSouth:view.lookSouth,arcadeFocus:view.setArcadeFocus,arcadeFocused:view.arcadeFocused,pickArcade:view.pickArcade,beginTeaSeats:view.beginTeaSeats,beginHomeSofa(){
      return !closed&&!paused&&!contextLost&&!recovering&&!!bedroomScene&&world.teaSeatStatus().kind==='idle'&&
        !rest.busy('player')&&!rest.busy('companion')&&view.beginHomeSofa();
    },beginEastBench(){
      return !closed&&!paused&&!contextLost&&!recovering&&!document.hidden&&world.teaSeatStatus().kind==='idle'&&
        !rest.busy('player')&&!rest.busy('companion')&&view.beginEastBench();
    },beginRiverBench(together=false){
      const site=world.teaSeatStatus();
      return !closed&&!paused&&!contextLost&&!recovering&&!!promenade&&site.kind==="idle"&&!rest.busy("player")&&!rest.busy("companion")&&view.beginRiverBench(together);
    },beginRiverJog(){
      if(closed||paused||contextLost||recovering||!manifest.layout.riverJog||jogPending||jogReceipt||
         !view.jogRigReady()||world.teaSeatStatus().kind!=='idle'||view.handState()!=='idle'||
         rest.busy('player')||rest.busy('companion'))return false;
      const s=world.snapshot();
      if(!['player','companion'].every(role=>atJogPad(s[role],role,'start')))return false;
      if(!world.beginPairJog(Object.fromEntries(Object.entries(RIVER_JOG.tracks).map(([role,t])=>[role,{start:t.start,end:t.finish}]))))return false;
      jogPending=true;return true;
    },stopRiverJog,riverJogState:()=>({active:jogPending,receipt:jogReceipt}),clearRiverJogReceipt(){jogReceipt=null;},
    armRiverSkip,stopRiverSkips,riverSkipsActive:()=>skipActive,
    throwRiverSkip:(role,power)=>skipActive&&canSkip()&&skipping.shoot(role,power),
    riverSkipResult:()=>skipActive?skipping.result():null,
    canWatchStars,beginRiverStars,stopRiverStars,pickRiverStar,riverStarsActive:()=>starOn,
    setRiverStarStep(step){if(starOn&&Number.isInteger(step)&&step>=0&&step<=3)sky.uniforms.watchProgress.value=step;},
    setTableTasting:view.setTableTasting,beginTeaCups:view.beginTeaCups,beginVendingSip:view.beginVendingSip,cancelTeaCups,leaveTeaSeats,setTeaPicture:view.setTeaPicture,inspectTeaFrame:view.inspectTeaFrame,leaveTeaFocus:view.leaveTeaFocus,orbit(...q){counter?.close();closeMealLens();loungeSwitchView=false;lostCardLens=false;clearPacking();closePlateLens();if(starOn||skipActive)return;atelierLens=theatreLens=lostLens=decorLens=curtainLens=recordLens=rehearsalLens=false;bouquetPreviewUntil=loungeLightUntil=0;closeLoungeBook();view.orbit(...q);},zoom(...q){counter?.close();closeMealLens();loungeSwitchView=false;lostCardLens=false;clearPacking();closePlateLens();if(starOn||skipActive)return;atelierLens=theatreLens=lostLens=decorLens=curtainLens=recordLens=rehearsalLens=false;bouquetPreviewUntil=loungeLightUntil=0;closeLoungeBook();view.zoom(...q);},inspectSign:view.inspectSign,inspectEast:view.inspectEast,status:()=>({...view.status(),recovering,loungeBook:bedroomScene?.loungeBook.page??null,theatre:theatre.status(),lostRoom:!!lostScene,lostReady,umbrellaOutside:!roofOver(world.snapshot().player),umbrellaIntent,umbrellaOpen:loanUmbrella?.visible()===true,umbrellaPlacement:loanUmbrella?.placement()??null,lostState:lostRoom.status(),homeReady:!!readingRoom,loungeTicketRoute:manifest.layout.riverLoungeTicketRoute===true,loungeTicketReady:!!readingRoom&&!!bedroomScene&&manifest.layout.riverHomeLounge===true,plantReady:readingRoom?.plant.ready()===true,bouquetReady:readingRoom?.plant.bouquetReady()===true,shopGiftReady:readingRoom?.plant.shopGiftReady()===true,bouquetPreview:performance.now()<bouquetPreviewUntil,bottleReady:readingRoom?.bottle.ready()===true,mallReady:!!mall,hasCounterSample:!!counter,counterPower:counter?.power??null,mealReady:!!homeMeal,bedroomReady:!!bedroomScene,decoration:decor.status(),curtain:curtain.state(),cornerShopReady:!!cornerShop,cornerTakeaway:cornerShop?.carryVisible()===true,carriedVendingCans:carriedDrinks?.count()??0,rehearsalReady:!!rehearsalScene,rehearsal:{...rehearsal.status(),preview:rehearsalLens==='preview'},recordShopReady:!!recordScene,recordSound:{busy:!recordReceipt&&(recordStarting||!!recordFrame),track:recordFrame?.track,receipt:recordReceipt,rhythm:recordBeat&&recordFrame?recordBeat.inspect(recordFrame.elapsed):null},resting:rest.complete(),restBusy:{player:rest.busy("player"),companion:rest.busy("companion")},residents:residents?.loaded()??[]}),armTheatre(on,kind){theatreLens=on===true;theatre.arm(on,kind);},trimTheatre:sail=>theatre.trim(sail,world.snapshot()),setLoungeLight:mode=>bedroomScene?.setLoungeLight(mode),
    pickWallPhoto(site,x,y){
      if(!liveConversationScene()||!atPhotoDisplay(world.snapshot(),site)||loungeSwitchView||bookLens||
         photoTask||residentConversationId||starOn||skipActive||view.playerHandsBusy()||view.handState()!=='idle'||rest.busy('player'))return false;
      const status=view.status();
      if(status.deskFocus||status.wallPhotoSite&&status.wallPhotoSite!==site)return false;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0&&photoProp(site)?.pick(camera,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height)===true;
    },
    tryCounterLamp(on){
      if(on===null){counter?.close();return true;}
      if(!counter||!liveConversationScene()||residentConversationId||photoTask||atelierLens||
         view.handState()!=='idle'||view.playerHandsBusy())return false;
      return counter.set(world.snapshot().player,on);
    },
    closeLoungeSwitch(){loungeSwitchView=false;},
    loungeSwitchFocused:()=>loungeSwitchView,
    inspectLoungeSwitch(){
      if(!bedroomScene||!liveConversationScene()||!atLoungeSwitch(world.snapshot().player))return false;
      closeLoungeBook();loungeLightUntil=0;loungeSwitchView=true;return true;
    },
    pickLoungeSwitch(x,y){
      if(!bedroomScene||!loungeSwitchView||!liveConversationScene()||!atLoungeSwitch(world.snapshot().player))return false;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0&&bedroomScene.pickLoungeSwitch(camera,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height);
    },
    previewLoungeLight(){if(bedroomScene&&liveConversationScene()&&atLoungeSwitch(world.snapshot().player))loungeLightUntil=performance.now()+2600;},
    setBedsideGift:r=>bedroomScene?.setGift(r),setStreetPlates(state){
      plateSearch=!!streetPlates&&state?.phase==='search'&&!(state.mask&1);
      if(!plateSearch)closePlateLens();
      streetPlates?.set(state);
    },closePlateLens,focusStreetPlate(){
      if(!canFramePlate(world.snapshot().player))return false;
      plateLens=true;plateFramed=false;return true;
    },streetPlateFocus:()=>plateLens,
    pickStreetPlate(x,y){
      if(!plateLens||!plateFramed||!canFramePlate(world.snapshot().player))return false;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0&&streetPlates.pickWarm(camera,
        (x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height);
    },setOpeningLetter:(stage,index)=>openingLetter?.show(stage,index),setBedroom,beginHomeMeal,cancelHomeMeal(){closeMealLens();view.cancelHomeMeal();},
    focusHomeMeal(on){
      if(on!==true){closeMealLens();return true;}
      if(closed||paused||contextLost||recovering||!homeMeal?.hasDishes()||!(mealAt(world.snapshot())&1))return false;
      mealLens=true;mealFramed=false;return true;
    },
    homeMealFocused:()=>mealLens,
    pickHomeMeal(x,y,empty=false){
      if(!mealLens||!mealFramed||closed||paused||contextLost||recovering||!(mealAt(world.snapshot())&1))return null;
      const r=canvas.getBoundingClientRect();
      return r.width>0&&r.height>0?homeMeal.pick(camera,(x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height,empty):null;
    },setHomeMeal:r=>homeMeal?.set(r),setCornerShop:record=>cornerShop?.set(record),setCornerShift:record=>cornerShop?.setShift(record),setCornerOrder(record){
      clearPacking();cornerOrder=record;cornerShop?.setOrder(record);
    },inspectSampleShelf(){
      if(!sampleAllowed())return false;
      const shot=cornerSampleShot(world.snapshot());
      if(!shot)return false;
      clearPacking();sampleSide=shot.side;return true;
    },clearSample,sampleShelfOpen:()=>sampleSide!==null,pickShopSample(x,y){
      if(!sampleDrawn||sampleSide===null||!sampleAllowed()||!cornerSampleShot(world.snapshot(),sampleSide))return null;
      const r=canvas.getBoundingClientRect();
      return r.width>0&&r.height>0?cornerShop.pickSample(camera,(x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height):null;
    },setPacking,clearPacking,packingFlavor:()=>packingFlavor,pickPacking(x,y){
      if(!packingDrawn||!packingAllowed(packingFlavor,world.snapshot()))return null;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0?cornerShop.pickServing(camera,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height):null;
    },focusAtelierCloth(on){
      if(!on){if(atelierLens==='cloth')atelierLens=false;atelierClothDrawn=false;return true;}
      if(!mall||!liveConversationScene()||!atAtelierTable(world.snapshot().player))return false;
      atelierClothDrawn=false;atelierLens='cloth';return true;
    },atelierClothFocused:()=>atelierLens==='cloth',pickAtelierCloth(x,y){
      if(atelierLens!=='cloth'||!atelierClothDrawn||!liveConversationScene()||!atAtelierTable(world.snapshot().player))return null;
      const rect=canvas.getBoundingClientRect();
      return rect.width>0&&rect.height>0?mall.pickCloth(camera,(x-rect.left)*2/rect.width-1,1-(y-rect.top)*2/rect.height):null;
    },bedroomToggle,setHomeLamp:on=>readingRoom?.set(on),setHomeKeepsake:id=>readingRoom?.setKeepsake(id),setAtelierOrder:record=>mall?.setAtelierOrder(record),setAtelierLighting(tone,preview=false){
      atelierLens=preview&&!closed&&!paused&&!contextLost&&!recovering;
      mall?.setAtelierLighting(tone);
    },beginLoungeSip(portion){
      if(!bedroomScene||!readingRoom||!liveConversationScene()||photoTask||residentConversationId||
         loungeSwitchView||bookLens||decor.status()||curtain.state()||loungeLightUntil>performance.now())return null;
      return view.beginLoungeSip(portion,readingRoom.loungeCup());
    },cancelLoungeSip:view.cancelLoungeSip,
    pickDeskControl(x,y,ownCup=false){
      if(!readingRoom||!liveConversationScene())return null;
      const target=view.deskTouchTarget();
      if(!target)return null;
      const r=canvas.getBoundingClientRect();
      return r.width>0&&r.height>0&&readingRoom.pickDeskControl(target.slot,target.id,camera,
        (x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height,ownCup)?target:null;
    },inspectDesk:(slot,id)=>
      !closed&&!paused&&!contextLost&&!recovering&&view.inspectDesk(slot,id),setHomeTicket:on=>readingRoom?.setTicket(on),showHomeTicket:on=>readingRoom&&view.showHomeTicket(on),prepareWallPhoto:(record,site='study')=>photoProp(site)?.prepare(record)??Promise.resolve(null),clearWallPhoto:(site='study')=>{view.showWallPhoto(false);photoProp(site)?.clear();},showWallPhoto:view.showWallPhoto,selectLight,selectWeather,weatherStatus:()=>({...rain?.status(),mode:streetMode,count:rain?.status().count??0,inside:rain?.status().inside??false,cover}),nearbyHandWalk(options){
      if(closed||paused||recovering||contextLost||world.teaSeatStatus().kind!=='idle'||rest.busy('player')||rest.busy('companion'))return null;
      const p=world.snapshot().player;
      // Furnished cottage rooms are drawn directly, not through outdoor GLB chunks.
      const indoor=!!(readingRoom&&inHome(p)||bedroomScene&&(inBedroom(p)||inHomeLounge(p)));
      return view.nearbyHandWalk(indoor,options);
    },captureWardrobePortrait({thumbnail=false}={}){
      if(document.hidden||!view.viewReady())return null;
      return takePhoto({wardrobePortrait:true,wardrobeThumbnail:thumbnail===true},{direct:true});
    },captureLivePhoto(){
      if(document.hidden||!view.viewReady())return null;
      return takePhoto({liveView:true},{direct:true});
    },localHandStartMatches:world.localHandStartMatches,beginHands:view.beginHands,releaseHands:view.releaseHands,takePhoto,mark(point){marker.visible=Boolean(point);if(point)marker.position.set(point.x,point.y+.10,point.z);},setPaused,dispose};
  }catch(error){dispose();throw error;}
}


