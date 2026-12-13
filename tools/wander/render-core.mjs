import {westCameraApproach} from './room-camera.mjs';
import {wardrobePortraitCrop} from './wardrobe-portrait.mjs';
import {EAST_BENCH,placeEastBench} from './east-bench.mjs';
import {createWetRoad} from './wet-road.mjs';
import {bindKissLips,makeLipMeeting} from './kiss-lips.mjs';
import {closeKissPhase,closeKissPlacement,makeCloseKissPose} from './close-kiss.mjs';
import {bindFallMotion} from './fall-motion.mjs';
import {comicCue,comicPhase,comicPlacement} from './comic-rehearsal.mjs';
import {bindSanemiFace} from './sanemi-face.mjs';
import {companionPerformance,offeredCompanionVisual} from './companion-performance.mjs';
import {createSpeechMotion} from './speech-motion.mjs';
import {bindFaceAttention} from './face-attention.mjs';
import {bindFaceExpression,expressionKind} from './face-expression.mjs';
import {bindDuetPose,createRiverDuet} from './river-duet.mjs';
import {createWalkSurface} from './world-core.mjs';
import {bindGreetingPose,createGreeting,gesturePhase,otherBody} from './greeting.mjs';
import {POSTCARDS,POSTCARD_CHUNK,postcardFrame} from './postcards.mjs';
import {conversationLens} from './residents.mjs';
import {bindPlayerHair} from './player-hair.mjs';
import {bindPlayerOutfit,bindPlayerAccessories} from './player-outfit.mjs';
import {bindMoonBrooch} from './moon-brooch.mjs';
import {batchStreetMeshes} from './street-batches.mjs';
import {bindOldStreetDetail,oldStreetBarrier} from './old-street-detail.mjs';
import {createLiveContact,streetAsphaltPads} from './live-contact.mjs';
import {MALL,MALL_ATELIER,mallRoomAt,inMall,atelierChaseEye,atelierEyeClear} from './mall.mjs';
import {buildSwatch} from './tea-swatch-scene.mjs';
import {swatchView,knownSwatch} from './tea-swatch.mjs';
import {shopMealId} from './corner-shop.mjs';
import {MEAL,mealAt} from './home-meal.mjs';
import {bindLoungeSip} from './lounge-sip.mjs';
import {bindHomeMeal} from './home-meal-pose.mjs';
import {SHOP,inShop,cornerShopOutsideEye,cornerShopSightClear} from './corner-shop.mjs';
import {BEDROOM,HOME_LOUNGE,inBedroom,inHomeLounge} from './home-bedroom.mjs';
import {fitBedroomAvatar,poseBedroomRest} from './home-bed-pose.mjs';
import {createUniformColors} from './uniform-colors.mjs';
import {createCasualColors} from './casual-colors.mjs';
import {HOME,inHome} from './home-room.mjs';
import {deskLook} from './desk-look.mjs';
import {bindParcelGrip} from './parcel-grip.mjs';
import {selectAvatarGait} from './companion-locomotion.mjs';
import {makeChaseOcclusion,fixedRoomNearest} from './chase-occlusion.mjs';
import {createBedShadowMotion,createShadowCadence} from './shadow-cadence.mjs';
import {teaDrinks} from './tea-drinks.mjs';
import {stopPlan} from './street-stop.mjs';
import {vendingItems} from './vending-items.mjs';
import {handholdStation,handholdState} from './handhold.mjs';
import {bindHoldingArms,createHandPose,isReviewedPairAvatar} from './hand-pose.mjs';
import {bindRelaxedHands,bindStandingArms,dialogueFacing} from './relaxed-hands.mjs';
import {bindWalkingLegs,createLegPose} from './leg-pose.mjs';
import {relaxForPhoto} from './photo-relax.mjs';
import {photoLens} from './photo-readback.mjs';
import {createPhotoContact} from './photo-contact.mjs';
import {teaRoomPlan,insideTeaRoom} from './tea-room.mjs';
import {bindTeaSeatPose} from './tea-seat-pose.mjs';
import {eastPlan,eastParked,eastPairLens} from './east-square.mjs';
import {arcadePlan,inArcade,arcadeParked} from './arcade.mjs';
import {tofuPlan,tofuWindow,tofuVisible} from './tofu-postcard.mjs';
import {SOUTH_FIXTURES,southPlan,southParked} from './south-lights.mjs';
import {createArcadeDisplay} from './arcade-display.mjs';
import {bindTeaCup,teaCupDuration,teaCupObjects,colorTeaCups} from './tea-cup-pose.mjs';
// Squared planar distance to the actual chunk footprint. Prefer the ground
// at the player's feet over a distant backdrop already in the camera radius.
function chunkDistance2(bounds,point){
  if(!bounds)return Infinity;
  const dx=Math.max(bounds.minX-point.x,0,point.x-bounds.maxX);
  const dz=Math.max(bounds.minZ-point.z,0,point.z-bounds.maxZ);
  return dx*dx+dz*dz;
}
// Wander render adapter. Inject a matching Three.js GLTFLoader (and optional configured decoders).
// Each load must own its model resources; do not share material/texture instances between loads.
// The host owns the renderer, lighting, requestAnimationFrame and resize lifecycle.
import {RECORD,inRecordShop,recordOutsideBoom} from './record-shop.mjs';
import {lockPackScenery,staticChunkBounds,createSceneryCuller} from './static-scenery.mjs';
import {embeddedMapImageKeys,createMapImagePool} from './shared-map-images.mjs';
import {isStreetscapeSource} from './authored-streetscape.mjs';
import {atPhotoDisplay,PHOTO_DISPLAY} from './home-wall-photo.mjs';

export function createWanderRenderer({THREE,renderer,scene,camera,loader,world,manifest,onError=()=>{},onEvent=()=>{},frameLighting=()=>{},roadWet=()=>false,districtDecor=null,streetLightLevel=()=>0,frameTheatre=()=>false,hasWallPhoto=()=>false,hasDeskItem=()=>false,residentFocus=()=>null,bedroomRest=null,homeMeal=null,roomCamera=null,hasShadows=false,radius=42,maxConcurrent=2,unloadDelay=8}) {
  if(!THREE||!renderer||!scene||!camera||!loader||!world)throw new Error("Missing renderer dependency");
  if(!manifest?.actors?.player||!manifest?.actors?.companion)throw new Error("Two character assets are required");
  const validUrl=url=>typeof url==="string"&&/^[A-Za-z0-9_./-]+\.glb$/i.test(url)&&!url.startsWith("/")&&!url.split("/").some(p=>p===".."||p==="."||p==="");
  const disposed=new WeakSet(),wetRoad=createWetRoad(THREE,roadWet());
  function disposeTree(root){
    const release=o=>{if(o&&typeof o.dispose==="function"&&!disposed.has(o)){disposed.add(o);o.dispose();}};
    root.traverse(o=>{
      release(o.geometry);release(o.skeleton);
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m)continue;
        for(const value of Object.values(m))if(value?.isTexture)release(value);
        release(m);
      }
    });
  }
  // This loader decodes a fresh ImageBitmap per GLB image with the shared
  // Three.js loader cache off. GPU texture disposal alone does not close it.
  function ownMapImages(gltf){
    if(typeof ImageBitmap==="undefined"||THREE.Cache?.enabled!==false||
       gltf.parser?.textureLoader?.isImageBitmapLoader!==true)return null;
    const images=new Set(),materials=new Set();
    gltf.scene.traverse(o=>{
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m||materials.has(m))continue;
        materials.add(m);
        for(const t of Object.values(m))if(t?.isTexture&&t.image instanceof ImageBitmap)images.add(t.image);
      }
    });
    return images;
  }
  const mapImagePool=createMapImagePool();
  let retainedDonor=null,donorBound=false;
  const closeMapImages=mapImagePool.release;
  const classicMap=(id,url)=>['west','center','east'].includes(id)&&url===`models/district_${id}.glb`;
  function removeChunkRoot(rec){
    if(!rec.root)return;
    rec.oldStreet?.dispose();wetRoad.release(rec.root);scene.remove(rec.root);disposeTree(rec.root);
    closeMapImages(rec.images);rec.images=null;rec.root=null;
    if(hasShadows)renderer.shadowMap.needsUpdate=true;
  }
  function flagShadows(root, actor){
    if(!hasShadows)return;
    root.traverse(node=>{
      if(!node.isMesh)return;
      node.receiveShadow=true;
      const materials=Array.isArray(node.material)?node.material:[node.material];
      node.castShadow=actor||materials.some(m=>m&&!m.transparent);
    });
    renderer.shadowMap.needsUpdate=true;
  }
  const records=new Map(),actors=new Map();
  const sceneryCull=!hasShadows&&THREE.Frustum?createSceneryCuller(THREE):null;
  function flatStreetHeight(x,z){
    for(const r of records.values())for(const [a,b,c,d,h] of r.contactFloors??[]){
      if(x>=a-.012&&x<=b+.012&&z>=c+.08&&z<=d-.08)return h;
    }
    return null;
  }
  world.setHandFloor?.(flatStreetHeight);
  const liveContact=!hasShadows?createLiveContact(THREE,scene,manifest.layout.terrain,flatStreetHeight):null;
  const shadowCadence=hasShadows?createShadowCadence():null;
  const bedShadowMotion=hasShadows&&bedroomRest?createBedShadowMotion():null;
  const chunkBounds=new Map(manifest.layout.chunks.map(c=>[c.id,c]));
  const stations={hold:handholdStation(manifest),walk:handholdStation(manifest,"walk")};
  const handPose=createHandPose(THREE),legPose=createLegPose(THREE);
  let localWalk=null;
  let handPhase="idle",handMode="hold",handMix=0,handTime=0,handGap=null,palmGap=null,walkOutcome=null,playerLeads=false;
  const canPose=()=>Boolean(handPose&&actors.get("player")?.handRig?.arms&&actors.get("companion")?.handRig?.arms);
  const canWalk=()=>Boolean(legPose&&canPose()&&actors.get("player")?.handRig?.legs&&actors.get("companion")?.handRig?.legs);
  const participants=(snap,mode=handMode)=>handholdState(stations[mode],snap,4,
    records.get(stations[mode]?.chunk)?.status==="loaded"?[stations[mode].chunk]:[],mode==="walk"?canWalk():canPose());
  function nearbyHandWalk(indoorReady=false,options){
    if(closed||!canWalk()||!['idle','unreachable'].includes(handPhase))return null;
    const p=world.snapshot().player;
    if(!indoorReady&&![...records.values()].some(r=>r.status==='loaded'&&r.chunk&&p.x>=r.chunk.minX&&p.x<=r.chunk.maxX&&p.z>=r.chunk.minZ&&p.z<=r.chunk.maxZ))return null;
    return world.localHandWalk?.(options);
  }
  function beginHands(intent="hold",lane=null,leader=null){
    if(closed||(world.teaSeatStatus?.().kind??"idle")!=="idle"||!["hold","walk"].includes(intent)||
       ["held","positioning","aligning","walking"].includes(handPhase))return false;
    if(lane){
      if(intent!=='walk'||!canWalk()||!world.stageHandWalk?.(lane))return false;
    }else if(!participants(world.snapshot(),intent)?.ready)return false;
    localWalk=lane;playerLeads=intent==="walk"&&leader==="player";
    handPose.reset();legPose?.clearFrame();handMode=intent;handPhase=lane?"positioning":"aligning";handMix=0;
    handTime=0;handGap=null;palmGap=null;walkOutcome=null;return true;
  }
  function releaseHands(hard=false){
    if(!handPose)return;
    if(world.stopPairWalk?.()||world.stopHandAlignment?.())walkOutcome="cancelled";
    handGap=null;palmGap=null;
    if(!hard&&handMix>.001&&["held","aligning","walking"].includes(handPhase)){
      handPhase="releasing";return;
    }
    handPhase="idle";handMix=0;handTime=0;localWalk=null;playerLeads=false;handPose.reset();legPose?.clearFrame();
  }
  let closed=false,ready=false,time=0,active=0,initialTileStarted=false;
  const vending=stopPlan(manifest);
  let vendingOrder=null,vendingFocus=false,vendingFramed=false,tableFocus=false;
  const getVending=()=>records.get(vending?.id)?.vending;
  const vendingAt=(p)=>vending&&p&&!p.moving&&p.target===null&&Math.hypot(p.x-vending.player.x,p.z-vending.player.z)<.53;
  const getTable=()=>records.get(tea?.chunk)?.drinkTable;
  function setVending(order){vendingOrder=order;getVending()?.set(order);getTable()?.set(order);}
  const tableAt=p=>p&&!p.moving&&p.target===null&&tea&&Math.hypot(p.x-tea.player.x,p.z-tea.player.z)<.42;
  function inspectDrinkTable(on){
    tableFocus=!!(on&&getTable()&&tableAt(world.snapshot().player));
    if(tableFocus)teaFocus=null;
    return tableFocus;
  }
  function inspectVending(on){
    vendingFocus=!!(on&&vendingOrder?.version===2&&vendingOrder.picked!==3&&getVending()&&vendingAt(world.snapshot().player));
    vendingFramed=false;
    return vendingFocus;
  }
  function pickVending(clientX,clientY){
    if(!vendingFramed||!vendingFocus||!vendingAt(world.snapshot().player))return null;
    return getVending()?.pick(camera,renderer.domElement.getBoundingClientRect(),clientX,clientY)??null;
  }
  let cameraYaw=0,cameraPitch=.43,cameraDistance=5.05,glance=null,seatLens=null,seatChatShift=0,homeTicketUntil=0,wallPhotoFocus=false,deskFocus=null,renderedDeskFocus=null;
  const hall=manifest.appearance?.metro?.chunk;
  const westEntrance=manifest.layout.nodes.find(n=>n.id===manifest.appearance?.metro?.entrance);
  let pairedArcade=false,arcadeFramingSuppressed=false,arcadeFocus=null,renderedArcadeFocus=null;
  function setArcadeFocus(side){
    if(side===null){arcadeFocus=renderedArcadeFocus=null;arcadeFramingSuppressed=false;return true;}
    if(!pairedArcade||!arcadeDisplay||!['left','right'].includes(side))return false;
    glance=null;eastFocus=null;teaFocus=null;arcadeFocus=side;renderedArcadeFocus=null;
    return true;
  }
  function pickArcade(side,clientX,clientY){
    if(!pairedArcade||side!==arcadeFocus||side!==renderedArcadeFocus)return null;
    const s=renderer.domElement.getBoundingClientRect();
    if(s.width<=0||s.height<=0)return null;
    return arcadeDisplay.pick(camera,side==='left'?0:1,(clientX-s.left)*2/s.width-1,1-(clientY-s.top)*2/s.height);
  }
  const arcade=arcadePlan(manifest),arcadeDisplay=arcade&&THREE.CanvasTexture?createArcadeDisplay(THREE,scene,arcade):null;
  const south=southPlan(manifest),tofu=tofuPlan(manifest);
  let tofuRestricted=false;
  const avenueChunk=manifest.layout.eastAvenue?'east_candidate':null;
  const originalCenter=manifest.layout.chunks?.some(c=>c.id==="center"&&c.url==="models/district_center.glb");
  const outdoorChase=(south||avenueChunk||originalCenter)&&makeChaseOcclusion(THREE);
  let southMask=0,southFocus=false;
  const southMeshes=()=>records.get(south?.chunk)?.southMeshes;
  const southNames=()=>Object.keys(southMeshes()??{});
  function setSouthMask(value){
    const next=Number.isInteger(value)?value&7:0;southMask=next;
    const rec=records.get(south?.chunk);if(!rec?.southMeshes||rec.southPaint===next)return;
    rec.southPaint=next;
    for(let i=0;i<3;i++){
      const m=rec.southMeshes[SOUTH_FIXTURES[i+2]]?.material;
      if(m?.emissive){m.emissive.setHex(0xffb76c);m.emissiveIntensity=next&1<<i?2.50:.06;}
    }
  }
  function lookSouth(on){
    const snap=world.snapshot();
    southFocus=!!on&&!!south&&southNames().length===5&&southParked(snap.player,south.left)&&southParked(snap.companion,south.right);
    return southFocus;
  }
  const east=eastPlan(manifest);let eastFocus=null,pairedEast=false,eastFramingSuppressed=false;
  const eastNames=()=>Object.keys(records.get(east?.chunk)?.eastBoards??{});
  function inspectEast(role){
    if(!role){eastFocus=null;return false;}
    const anchor=east?.boards?.[role];
    const board=anchor&&records.get(east.chunk)?.eastBoards?.[anchor.name];
    if(!board||!eastParked(world.snapshot()[role],east[role]))return false;
    glance=null;teaFocus=null;eastFocus=role;return true;
  }
  const tea=teaRoomPlan(manifest);
  const seatMap=!!tea&&manifest.layout.teaSeats?.version===1;
  const seatRigs=()=>["player","companion"].every(role=>{
    const a=actors.get(role);
    return !!(a?.legs&&a.arms&&Math.abs(a.root.scale.x-1)<.001&&Math.abs(a.yawOffset)<.001);
  });
  const canSeat=()=>seatMap&&seatRigs();
  const canEastBench=()=>manifest.layout.eastBenchSeats?.version===1&&
    records.get(EAST_BENCH.chunk)?.eastBenchReal===true&&seatRigs();
  function beginEastBench(){
    return !!(canEastBench()&&ready&&handPhase==='idle'&&!mealPlay&&world.beginTeaSeats?.('eastBench'));
  }
  const canRiverBench=()=>manifest.layout.riverBenchSeats?.version===1&&seatRigs();
  const canHomeSofa=()=>manifest.layout.homeSofaSeats?.version===1&&seatRigs();
  function beginHomeSofa(){
    return !!(canHomeSofa()&&ready&&handPhase==='idle'&&!mealPlay&&world.beginTeaSeats?.('sofa'));
  }
  function beginRiverBench(together=false){
    return !!(canRiverBench()&&ready&&handPhase==="idle"&&world.beginTeaSeats?.("river",together));
  }
  function beginTeaSeats(){
    return !!(canSeat()&&records.get(tea.chunk)?.status==="loaded"&&handPhase==="idle"&&world.beginTeaSeats?.());
  }
  let teaCups=null,cupRun=null,cupSerial=0,tableTasting=null;
  const canCup=()=>world.teaSeatStatus?.().site==="tea"&&world.teaSeatStatus().kind==="seated"&&!!teaCups&&
    ["player","companion"].every(role=>actors.get(role)?.seatAtRest);
  function finishTeaCups(completed){
    if(!cupRun)return;
    const {layers,id,shared,kind,vending}=cupRun;cupRun=null;
    colorTeaCups(teaCups,tableTasting);
    for(const a of layers)a.reset();
    vending?.restore();
    if(hasShadows)renderer.shadowMap.needsUpdate=true;
    onEvent({type:"tea-cups",id,completed,shared,...(kind?{kind}:{})});
  }
  function setTableTasting(recipe){
    tableTasting=recipe;if(!cupRun)colorTeaCups(teaCups,recipe);
  }
  const teaObjectRay=new THREE.Raycaster(),teaObjectNdc=new THREE.Vector2();
  function pickOwnTeaDrink(x,y){
    if(closed||cupRun||!canCup()||teaFocus||swatchSide||tableFocus||vendingFocus||
       !Number.isFinite(x)||!Number.isFinite(y))return null;
    const room=records.get(tea?.chunk);
    if(room?.status!=='loaded'||!room.root?.visible)return null;
    const r=renderer.domElement.getBoundingClientRect();
    if(r.width<=0||r.height<=0||x<r.left||x>r.right||y<r.top||y>r.bottom)return null;
    teaObjectRay.setFromCamera(teaObjectNdc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),camera);
    const hit=teaObjectRay.intersectObject(room.root,true).find(({object})=>{
      for(let o=object;o;o=o.parent)if(!o.visible)return false;
      return true;
    })?.object;
    if(!hit)return null;
    if(room.drinkTable?.ownsUnopenedCan(hit))return 'can';
    const own=teaCups.player.o;
    for(let o=hit;o&&o!==room.root;o=o.parent)if(o===own)return 'tea';
    return null;
  }
  function beginTeaCups(shared,tasting=null){
    if(closed||cupRun||!canCup())return null;
    const roles=shared?["player","companion"]:["player"];
    const layers=roles.map(role=>bindTeaCup(THREE,actors.get(role),teaCups[role]));
    if(layers.some(l=>!l))return null;
    colorTeaCups(teaCups,tasting??tableTasting);
    cupRun={layers,id:++cupSerial,seconds:0,shared};return cupSerial;
  }
  function beginVendingSip(){
    if(closed||cupRun||!canCup())return null;
    const vending=getTable()?.take(teaCups.player);
    if(!vending)return null;
    const pose=bindTeaCup(THREE,actors.get("player"),vending.sealed);
    if(!pose){vending.restore();return null;}
    const layer={reset:pose.reset,at(t){
      const step=t-.38;
      if(step<=0){pose.reset();vending.ready(t/.38);return true;}
      if(step<teaCupDuration)vending.ready(1);
      return pose.at(step);
    }};
    cupRun={layers:[layer],id:++cupSerial,seconds:0,shared:false,kind:'vending',vending,duration:teaCupDuration+.38};
    return cupSerial;
  }
  function cancelTeaCups(){finishTeaCups(false);}
  function returnTeaCups(){
    if(!cupRun)return false;
    cupRun.direction??=cupRun.seconds<(cupRun.duration??teaCupDuration)*.5?-1:1;
    return true;
  }
  let teaPicture=null,teaFocus=null,swatchSide=null,swatchDrawn=null,swatchCamera=null;
  let rainTable=null,rainTableFocus=false,rainTableDrawn=null,rainTablePlaced=null;
  const swatch=()=>records.get(tea?.chunk)?.swatch;
  function canSwatch(snap=world.snapshot()){
    return swatchView(tea,snap,4,{loaded:records.get(tea?.chunk)?.status==='loaded'?[tea.chunk]:[],
      swatchReady:!!swatch(),teaSeat:world.teaSeatStatus(),handStatus:handPhase,vendingFocus})?.canShoot===true;
  }
  function setRainTable(next){
    const end=next?.ending,step=next?.step;
    const value=(end==='keep'||end==='move')&&Number.isInteger(step)&&step>=0&&step<=2?{end,step}:null;
    if(value?.end!==rainTable?.end||value?.step!==rainTable?.step)rainTableDrawn=null;
    rainTable=value;if(!value)rainTableFocus=false;
  }
  function canRainTable(snap=world.snapshot()){
    const p=snap.player,seat=world.teaSeatStatus(),n=tea?.player;
    return !!n&&!!swatch()&&p.target===null&&!p.moving&&
      Math.hypot(p.x-n.x,p.y-n.y,p.z-n.z)<=.59&&insideTeaRoom(tea.interior,p)&&
      seat.kind==='idle'&&handPhase==='idle'&&!vendingFocus&&!mealPlay&&!wardrobeView;
  }
  function focusRainTable(value){
    rainTableDrawn=null;
    if(value!==true||!rainTable||!ready||closed||!canRainTable()){rainTableFocus=false;return false;}
    swatchPreview(null);teaFocus=null;tableFocus=false;rainTableFocus=true;return true;
  }
  function swatchPreview(side){
    if(!knownSwatch(side)||!ready||closed||!canSwatch()){
      if(swatchSide){swatch()?.set(swatchSide,false);swatchSide=swatchDrawn=null;rainTablePlaced=null;}
      return false;
    }
    rainTableFocus=false;rainTableDrawn=null;
    if(swatchSide!==side)swatchDrawn=null;
    teaFocus=null;tableFocus=false;swatchSide=side;
    return true;
  }
  function swatchFrame(side){
    return swatchDrawn===side&&swatchSide===side&&canSwatch()?swatch()?.frame(side):null;
  }
  function withoutActors(render){
    const shown=[...actors.values()].map(({root})=>[root,root.visible]);
    try{for(const [root] of shown)root.visible=false;return render();}
    finally{for(const [root,wasVisible] of shown)root.visible=wasVisible;}
  }
  const occlusion=(hall||tea)&&THREE.Raycaster&&THREE.Vector3?{
    ray:new THREE.Raycaster(),head:new THREE.Vector3(),line:new THREE.Vector3(),hits:[]
  }:null;
  const errors=new Map();
  const greeting=createGreeting();
  const hasDuet=manifest.layout.riverJog===true;
  let duet=null;
  const eyeTargets=[new THREE.Vector3(),new THREE.Vector3()],lowerGazeTarget=new THREE.Vector3();
  const duetActors=['player','companion'];
  const duetYaw={player:Math.PI/2,companion:-Math.PI/2};
  let duetLocked=false;
  const duetClock={serial:0,phase:"idle",elapsed:0};
  function stopDuet(){
    if(duetClock.phase==="active")duetClock.phase="cancelled";
    if(!duet?.active()&&!duetLocked)return;
    duet?.cancel();duetLocked=false;
    for(const role of duetActors)actors.get(role)?.duetPose?.reset();
  }
  function duetPossible(s){
    return hasDuet&&ready&&!closed&&!residentFocus(s.player)&&!courseFollow&&!companionConversation&&handPhase==='idle'&&
      !mealPlay&&!cupRun&&!wardrobeView&&world.teaSeatStatus?.().kind==='idle'&&
      duetActors.every(role=>actors.get(role)?.duetPose&&!bedroomRest?.amount(role));
  }
  function beginDuet(){
    const s=world.snapshot();
    if(!duetPossible(s))return false;
    duet??=createRiverDuet(createWalkSurface(manifest.layout.terrain));
    if(!duet.begin(s))return false;
    duetClock.serial++;duetClock.phase="active";duetClock.elapsed=0;
    stopGreeting();deskFocus=null;wallPhotoFocus=false;teaFocus=null;homeTicketUntil=0;eastFocus=null;
    southFocus=false;tableFocus=false;swatchPreview(null);
    return true;
  }
  let closeKissRig=null,lipMeeting=null;
  function prepareCloseKiss(s){
    if(!canGesture('player','closeKiss'))return null;
    visualSurface??=createWalkSurface(manifest.layout.terrain);
    return closeKissPlacement(s.player,s.companion,visualSurface);
  }
  const canGesture=(role,kind)=>{
    if(kind==='blowKiss')return !!actors.get(role)?.expression&&!!actors.get(role)?.greetingPose?.blownKissReady;
    if(kind==='closeKiss'){
      const a=actors.get('player'),b=actors.get('companion');
      return role==='player'&&!!a?.greetingPose&&!!b?.greetingPose&&!!a.kissLips&&!!b.kissLips&&!!a?.expression&&!!b?.kissLegs&&!!a?.legs&&!!(b.face?.mood||b.sanemiFace);
    }
    if(comicCue(kind)){
      const companion=actors.get('companion');
      return role==='player'&&!!actors.get('player')?.greetingPose&&!!companion?.greetingPose&&
        (kind!=='comicTap'||!!companion.fallMotion);
    }
    return expressionKind(kind)?!!actors.get(role)?.expression:!!actors.get(role)?.greetingPose;
  };
  function stopGreeting(){
    greeting.cancel();lipMeeting?.restore();lipMeeting=null;closeKissRig?.restore();closeKissRig=null;
    for(const a of actors.values()){a.fallMotion?.restore();a.expression?.restore();a.greetingPose?.restore();}
  }
  function beginGreeting(role,kind,clear){
    const s=world.snapshot();
    if(duet?.active()||!ready||closed||!canGesture(role,kind)||!canGesture(otherBody(role))||companionConversation||
       courseFollow||residentFocus(s.player)||handPhase!=='idle'||mealPlay||cupRun||wardrobeView||
       world.teaSeatStatus?.().kind!=='idle'||bedroomRest?.amount('player')||bedroomRest?.amount('companion'))return false;
    let contactPlan=null;
    if(comicCue(kind)){
      visualSurface??=createWalkSurface(manifest.layout.terrain);
      contactPlan=comicPlacement(s.player,s.companion,kind,visualSurface,!!actors.get('companion')?.sanemiFace);
      if(!contactPlan)return false;
    }
    const kissPlan=kind==='closeKiss'?prepareCloseKiss(s):null;
    if(kind==='closeKiss'&&!kissPlan)return false;
    if(!greeting.begin(role,kind,s,clear))return false;
    if(kissPlan){
      closeKissRig=makeCloseKissPose(THREE,['player','companion'].map(id=>{
        const a=actors.get(id);
        return {root:a.root,legs:id==='player'?a.legs:a.kissLegs,landmarks:a.greetingPose.kissLandmarks,head:a.greetingPose.head,arms:a.greetingPose.arms};
      }));
      lipMeeting=makeLipMeeting(THREE,actors.get('player').kissLips,actors.get('companion').kissLips);
      if(!closeKissRig||!lipMeeting){stopGreeting();return false;}
      greeting.current().kissPlan=kissPlan;
    }
    if(contactPlan)greeting.current().contactPlan=contactPlan;
    // A focused object camera would hide the gesture. Reset only those lenses.
    swatchPreview(null);deskFocus=null;wallPhotoFocus=false;homeTicketUntil=0;
    teaFocus=null;eastFocus=null;southFocus=false;tableFocus=false;
    return true;
  }
  let photoContact=null;
  function report(id,error){if(closed)return;errors.set(id,String(error?.message??error));onError({id,error:errors.get(id)});}
  async function loadActor(role,config){
    if(!validUrl(config.url))throw new Error("Invalid character GLB path: "+role);
    if(!Number.isFinite(config.scale??1)||(config.scale??1)<=0)throw new Error("Invalid character scale");
    const gltf=await loader.loadAsync(config.url);
    const root=gltf.scene;
    if(closed){disposeTree(root);return;}
    const mixer=new THREE.AnimationMixer(root),actions=new Map();
    try{
      const gait=selectAvatarGait(THREE,root,config,gltf.animations.find(c=>c.name===config.clips?.idle));
      for(const state of ["idle","walk","run"]){
        const name=config.clips?.[state];
        const clip=gltf.animations.find(c=>c.name===name);
        if(!clip)throw new Error(role+" missing animation "+state+": "+name);
        if(gait&&!config.customAvatar&&state==="walk")actions.set("pairWalk",mixer.clipAction(clip));
        actions.set(state,mixer.clipAction(gait?.[state]??clip));
      }
      root.scale.setScalar(config.scale??1);
      scene.add(root);
      flagShadows(root,true);
      const stock=!config.customAvatar&&config.url===`models/${role}.glb`;
      const arms=config.customAvatar?null:bindHoldingArms(root,role);
      const legs=!config.customAvatar&&(legPose||seatMap)?bindWalkingLegs(root,role):null;
      let handRig={root,arms,legs};
      if(isReviewedPairAvatar(config)){
        const rig=config.url==="avatars/shinobu.glb"?"shinobu":"hashira";
        const customArms=bindHoldingArms(root,rig),customLegs=bindWalkingLegs(root,rig);
        root.updateMatrixWorld(true);
        const ankles=customLegs?.map(l=>root.worldToLocal(l[2].getWorldPosition(new THREE.Vector3())));
        if(customArms&&ankles?.every((p,i)=>p.x*(i?1:-1)>.055&&Math.abs(p.x)<.29&&p.y>.045&&p.y<.19&&Math.abs(p.z)<.2)){
          handRig={root,arms:customArms,legs:customLegs,ankles,wideReach:config.url==="avatars/tengen.glb"};
          // At the duet speed it needs planted IK steps, not its solo walk clip.
          const idle=gait?.idle??gltf.animations.find(c=>c.name===config.clips?.idle);
          actions.set("pairWalk",mixer.clipAction(idle.clone()));
        }
      }
      const sanemi=role==='companion'&&config.customAvatar&&config.url==='avatars/sanemi.glb'&&(config.scale??1)===1&&(config.yawOffset??0)===0;
      const height=new THREE.Box3().setFromObject(root).max.y;
      actors.set(role,{root,role,mixer,actions,height,hair:role==='player'?bindPlayerHair(THREE,root,config):null,outfit:role==='player'?bindPlayerOutfit(root,config):null,accessories:role==='player'?bindPlayerAccessories(root,config):null,brooch:role==='player'?bindMoonBrooch(THREE,root,config):null,uniformColor:role==='player'?createUniformColors(root,config):null,casualColor:role==='player'?createCasualColors(root,config):null,calibratedGait:!!gait,
        jogRig:(role==='player'&&config.url==='models/player.glb'&&!config.customAvatar&&!!bindWalkingLegs(root,role)||
                role==='companion'&&!!gait)&&(config.scale??1)===1,
        face:stock&&(config.scale??1)===1&&(config.yawOffset??0)===0?bindFaceAttention(THREE,root,role):null,
        expression:stock&&(config.scale??1)===1&&(config.yawOffset??0)===0?bindFaceExpression(THREE,root,role):null,
        relaxedHands:stock?bindRelaxedHands(THREE,root,role):null,
        duetPose:stock&&hasDuet&&(config.scale??1)===1&&(config.yawOffset??0)===0?bindDuetPose(THREE,{root,arms,legs}):null,
        greetingPose:sanemi?bindGreetingPose(THREE,root,bindHoldingArms(root,'hashira'),'sanemi'):
         stock&&(config.scale??1)===1&&(config.yawOffset??0)===0?bindGreetingPose(THREE,root,arms,role):null,
        kissLips:sanemi?bindKissLips(THREE,root,'sanemi'):stock&&(config.scale??1)===1&&(config.yawOffset??0)===0?bindKissLips(THREE,root,role):null,
        sanemiFace:sanemi?bindSanemiFace(THREE,root):null,
        kissLegs:sanemi?bindWalkingLegs(root,'hashira'):legs,
        fallMotion:role==='companion'&&(stock||sanemi)?bindFallMotion(THREE,root,sanemi?bindWalkingLegs(root,'hashira'):legs):null,
        standingArms:stock?bindStandingArms(THREE,root,arms,gltf.animations.find(c=>c.name===config.clips?.idle),role,config.yawOffset??0):null,
        grip:bindParcelGrip(THREE,root),state:null,yawOffset:config.yawOffset??0,arms,legs,handRig});
    }catch(e){mixer.stopAllAction();mixer.uncacheRoot(root);disposeTree(root);throw e;}
  }
  let mealPlay=null,mealReceipt=null;
  function cancelHomeMeal(role){
    if(mealPlay?.sip&&role==='companion')return;
    if(mealPlay)for(const r of mealPlay.runs)r.overlay.reset();
    mealPlay=null;mealReceipt=null;
  }
  // Share only the existing standing-pose lock and lifecycle reset. A sip
  // never creates a bite receipt, changes a meal or commands the companion.
  function beginLoungeSip(portion,cup){
    const snap=world.snapshot(),a=actors.get('player'),p=snap.player;
    if(!ready||closed||!a?.arms||!cup||mealPlay||cupRun||wardrobeView||handPhase!=='idle'||
       companionConversation||residentFocus(p)||courseFollow||greeting.current()||duet?.active()||
       bedroomRest?.busy('player')||bedroomRest?.busy('companion')||world.teaSeatStatus()?.kind!=='idle'||
       !hasDeskItem('lounge','teaTray')||!deskLook(snap,'lounge')||document.hidden)return null;
    a.relaxedHands?.clear();a.standingArms?.clear();a.standingArms?.reset();
    a.face?.restore();a.expression?.restore();
    const yaw=a.root.rotation.y;
    a.root.position.set(p.x,p.y,p.z);a.root.rotation.set(0,Math.PI+a.yawOffset,0);
    a.mixer.stopAllAction();const idle=a.actions.get('idle');idle.reset().play();idle.time=.07;a.mixer.update(0);a.state='idle';
    a.root.updateMatrixWorld(true);
    const sip=bindLoungeSip(THREE,a,cup,portion,snap);
    if(!sip){a.root.rotation.y=yaw;return null;}
    deskFocus=null;wallPhotoFocus=false;homeTicketUntil=0;
    mealPlay={mask:1,sip,runs:[{role:'player',overlay:sip}]};
    return sip.id;
  }
  function cancelLoungeSip(id){
    if(mealPlay?.sip&&mealPlay.sip.id===id)cancelHomeMeal();
  }
  function beginHomeMeal(record,mask){
    const snap=world.snapshot();
    if(!homeMeal||mealPlay||record.stage!=='plated'||![1,2,3].includes(mask)||
       (mealAt(snap)&mask)!==mask||(record.bites&mask)!==0)return false;
    const runs=[];
    for(const [i,role] of ['player','companion'].entries()){
      if(!(mask&(1<<i)))continue;
      const a=actors.get(role),portion=homeMeal.parts[role],p=snap[role];
      const spot=MEAL[role];
      if(!a||!portion?.visible||Math.hypot(p.x-spot.x,p.z-spot.z)>.08)return false;
      a.relaxedHands?.clear();a.standingArms?.clear();a.standingArms?.reset();
      a.root.position.set(p.x,p.y,p.z);a.root.rotation.set(0,a.yawOffset,0);
      a.mixer.stopAllAction();const idle=a.actions.get('idle');idle.reset().play();idle.time=.07;a.mixer.update(0);a.state='idle';
      a.root.updateMatrixWorld(true);
      const overlay=bindHomeMeal(THREE,a,portion);
      if(!overlay){runs.forEach(q=>q.overlay.reset());return false;}
      runs.push({role,overlay});
    }
    mealReceipt=null;mealPlay={mask,mealId:shopMealId(record),choice:record.choice,garnish:record.garnish??null,before:record.bites,runs,elapsed:0};
    return true;
  }
  function fitHomeBed(role){
    const a=actors.get(role);
    if(!a||!bedroomRest)return false;
    a.bedFit=fitBedroomAvatar(THREE,a.root,a.yawOffset,role);
    return !!a.bedFit;
  }
  function syncActor(role,pose,dt,facing,dropGoal=0,seat={kind:"idle",fold:0},paired=false,dialogueYaw=null,motionDt=dt,holdIdle=false){
    const a=actors.get(role);if(!a)return;
    a.fallMotion?.restore();
    if(a.beforeBedroom!==undefined){a.root.rotation.set(0,a.beforeBedroom,0);delete a.beforeBedroom;}
    if(seat.kind==="seated"&&a.seatAtRest)return;
    a.seatOverlay?.restore();a.seatOverlay=null;
    a.seatAtRest=seat.kind==="seated";
    if(seat.kind!=="idle"){
      a.drop=0;a.root.position.set(pose.x,pose.y,pose.z);a.root.rotation.y=pose.yaw;
      if(!a.seatIdle){
        a.mixer.stopAllAction();
        const idle=a.actions.get("idle");idle.reset().play();idle.time=.07;a.mixer.update(0);
        a.seatIdle=true;a.state="idle";
      }
      if(seat.fold>0){
        a.seatOverlay=bindTeaSeatPose(THREE,a,seat.site,seat.together);
        if(!a.seatOverlay){world.leaveTeaSeats?.(true);return;}
        a.seatOverlay.fold(seat.fold);
      }
      return;
    }
    a.seatIdle=false;
    a.drop=(a.drop??0)+(dropGoal-(a.drop??0))*Math.min(1,dt*13);
    if(a.drop<.0001)a.drop=0;
    // The opening street's navigation center is under the visible asphalt.
    // Correct only the normal presentation pose, not the collision graph or
    // the partner-contact scenes that already calibrate their own footing.
    const asphalt=facing==null&&!mealPlay&&!bedroomRest?.amount(role)?flatStreetHeight(pose.x,pose.z):null;
    const deltaY=asphalt===null?0:asphalt-pose.y;
    const visual=deltaY>.013&&deltaY<.13?deltaY+.012:0;
    a.footing=(a.footing??0)+(visual-(a.footing??0))*Math.min(1,dt*12);
    a.root.position.set(pose.x,pose.y-a.drop+(facing!=null?0:a.footing),pose.z);
    const target=(facing??dialogueYaw??pose.yaw)+a.yawOffset;
    const delta=Math.atan2(Math.sin(target-a.root.rotation.y),Math.cos(target-a.root.rotation.y));
    a.root.rotation.y+=delta*Math.min(1,dt*12);
    const state=paired&&pose.animation==="walk"&&a.actions.has("pairWalk")?"pairWalk":pose.animation;
    if(a.state!==state){
      const next=a.actions.get(state)||a.actions.get("idle"),prev=a.actions.get(a.state);
      const gaitShift=(state==="walk"||state==="run")&&(a.state==="walk"||a.state==="run")&&a.calibratedGait;
      next.reset().play();
      if(gaitShift&&prev)next.time=(prev.time/prev.getClip().duration)%1*next.getClip().duration;
      if(prev&&prev!==next)next.crossFadeFrom(prev,.2,false);
      a.state=state;
    }
    if(state==="walk"||state==="run"){
      const rate=Math.max(.08,pose.gaitRate??1);
      a.gaitRate=(a.gaitRate??1)+(rate-(a.gaitRate??1))*(1-Math.exp(-dt*14));
      a.actions.get(state).setEffectiveTimeScale(a.gaitRate);
    }else a.gaitRate=1;
    if(!holdIdle&&!bedroomRest?.amount(role)&&!mealPlay?.runs.some(r=>r.role===role))a.mixer.update(state==='walk'||state==='run'?motionDt:dt);
    return Math.abs(delta)>.008;
  }
  function applyTeaPicture(rec){
    if(!teaPicture||!rec?.teaFrame||rec.displayed===teaPicture||rec.loadingPicture===teaPicture)return;
    const source=teaPicture;
    rec.loadingPicture=source;
    new THREE.TextureLoader().load(source,texture=>{
      if(rec.loadingPicture===source)rec.loadingPicture=null;
      if(closed||records.get(rec.id)!==rec||teaPicture!==source){texture.dispose();return;}
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.flipY=false;
      // Keep the two faces comfortably inside the in-world frame, not a
      // fullscreen overlay. The authored rectangle has its own UV mapping.
      texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
      const old=rec.teaFrame.material;
      const art=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
      rec.teaFrame.material=art;
      if(rec.displayed){old.map?.dispose();old.dispose();}
      rec.displayed=source;
    },undefined,()=>{
      if(rec.loadingPicture===source)rec.loadingPicture=null;
      if(records.get(rec.id)===rec&&teaPicture===source)onError({id:'tea-photo',error:'相框里的照片没读出来'});
    });
  }
  function setTeaPicture(source){
    if(typeof source!=='string'||!source.startsWith('blob:')||!tea||closed)return false;
    teaPicture=source;applyTeaPicture(records.get(tea.chunk));return true;
  }
  function loadChunk(rec){
    rec.status="loading";active++;
    Promise.resolve().then(()=>loader.loadAsync(rec.url)).then(async gltf=>{
      const images=ownMapImages(gltf);
      const keys=!closed&&records.get(rec.id)===rec&&classicMap(rec.id,rec.url)?
        await embeddedMapImageKeys(gltf.scene,gltf.parser,images).catch(()=>null):null;
      if(closed||records.get(rec.id)!==rec){disposeTree(gltf.scene);closeMapImages(images);return;}
      if(!rec.wanted&&time-rec.lastWanted>=unloadDelay){
        // A decode cannot be canceled safely. Do not install a late chunk
        // now behind the camera; it can be requested again when needed.
        records.delete(rec.id);disposeTree(gltf.scene);closeMapImages(images);return;
      }
      mapImagePool.own(images,keys);
      rec.root=gltf.scene;rec.status="loaded";scene.add(rec.root);
      if(rec.id===EAST_BENCH.chunk&&rec.url===EAST_BENCH.url&&manifest.layout.eastBenchSeats)
        rec.eastBenchReal=placeEastBench(THREE,rec.root);
      if(!donorBound&&districtDecor&&isStreetscapeSource(rec.id,rec.url)){
        // Cottage scenery retains texture clones of this donor even after the
        // original chunk leaves the streaming window; those images stay live.
        donorBound=true;retainedDonor=images;
        districtDecor.bindSource(rec.root);
      }else rec.images=images;
      flagShadows(rec.root,false);
      rec.contactFloors=streetAsphaltPads(THREE,rec.id,rec.url,rec.root);
      if(rec.id===POSTCARD_CHUNK){
        rec.root.updateWorldMatrix(true,true);
        rec.postcards=new Map(POSTCARDS.map(p=>[p.id,postcardFrame(THREE,rec,p.id)]));
      }
      batchStreetMeshes(THREE,rec.id,rec.url,gltf);
      wetRoad.bind(rec.id,rec.url,rec.root);
      const fixed=lockPackScenery(rec.id,rec.url,gltf);
      if(fixed&&sceneryCull)
        rec.boundsForDraw=staticChunkBounds(THREE,rec.id,rec.root);
      rec.oldStreet=bindOldStreetDetail(THREE,rec.id,rec.url,rec.root);
      if(rec.oldStreet&&outdoorChase)rec.outdoorSolids=outdoorChase.makeIndex(rec.root,oldStreetBarrier);
      if(rec.id===vending?.id){
        rec.vending=vendingItems(THREE,rec.root,vending);
        rec.vending?.set(vendingOrder);
      }
      if(rec.id===south?.chunk&&south.lamps.length===3&&south.panels.length===2){
        rec.root.updateMatrixWorld(true);rec.southMeshes={};
        SOUTH_FIXTURES.forEach((name,i)=>{
          const obj=rec.root.getObjectByName(name), anchor=i<2?south.panels[i]:south.lamps[i-2];
          if(!obj?.isMesh||Array.isArray(obj.material))return;
          const v=obj.getWorldPosition(new THREE.Vector3());
          if(Math.hypot(v.x-anchor[0],v.y-anchor[1],v.z-anchor[2])>.25)return;
          // The glTF glass material is intentionally shared. Give each
          // fixture a private copy and let chunk disposal release it.
          if(i>=2) obj.material=obj.material.clone();
          rec.southMeshes[name]=obj;
        });
        setSouthMask(southMask);
      }
      if(rec.id===east?.chunk){
        rec.root.updateMatrixWorld(true);rec.eastBoards={};
        for(const b of Object.values(east.boards)){
          const obj=rec.root.getObjectByName(b.name);
          if(!obj?.isMesh)continue;
          const v=obj.getWorldPosition(new THREE.Vector3());
          if(Math.hypot(v.x-b.x,v.y-b.y,v.z-b.z)<.16)rec.eastBoards[b.name]=obj;
        }
      }
      if((rec.id===south?.chunk||rec.id===tofu?.chunk||rec.id===avenueChunk)&&outdoorChase)rec.outdoorSolids=outdoorChase.makeIndex(rec.root);
      if(rec.id===tofu?.chunk){
        rec.tofuSign=false;
        rec.root.traverse(o=>{if(o.isMesh&&o.name===tofu.display)rec.tofuSign=true;});
      }
      if((rec.id===hall||rec.id===tea?.chunk||rec.id===arcade?.chunk)&&occlusion){
        rec.cameraSolids=[];
        rec.root.traverse(o=>{
          if(o.isMesh&&!o.material?.transparent){
            o.geometry?.computeBoundingSphere?.();rec.cameraSolids.push(o);
          }
        });
        rec.root.updateMatrixWorld(true);
        if(fixed&&rec.id!==tea?.chunk)rec.roomNearest=fixedRoomNearest(THREE,rec.cameraSolids);
        if(rec.id===tea?.chunk){
          teaCups=teaCupObjects(THREE,rec.root,manifest.layout.teaSeats);
          colorTeaCups(teaCups,tableTasting);
          rec.drinkTable=teaDrinks(THREE,rec.root,tea);
          rec.drinkTable?.set(vendingOrder);
          if(manifest.residentPlan?.length===4)rec.swatch=buildSwatch(THREE,rec.root);
          const frame=rec.root.getObjectByName(tea.frame);
          if(frame?.isMesh&&!Array.isArray(frame.material)){rec.teaFrame=frame;applyTeaPicture(rec);}
        }
      }
    }).catch(e=>{
      if(!closed&&records.get(rec.id)===rec){rec.status="failed";rec.retryAt=time+10;report(rec.id,e);}
    }).finally(()=>{active--;if(!closed)pump();});
  }
  function pump(){
    if(closed)return;
    // Match available decode slots to current position, not manifest order
    // or the order chunks happened to enter the streaming radius.
    while(active<maxConcurrent&&(ready||!initialTileStarted)){
      let next;
      for(const rec of records.values()){
        if(!rec.wanted||(rec.status!=="queued"&&!(rec.status==="failed"&&time>=rec.retryAt)))continue;
        if(!next||rec.playerDistance<next.playerDistance||
          (rec.playerDistance===next.playerDistance&&rec.cameraDistance<next.cameraDistance))next=rec;
      }
      if(!next)break;
      if(!ready)initialTileStarted=true;
      loadChunk(next);
    }
  }
  function updateChunks(player=world.snapshot().player,initial=false){
    // Rendering follows the player and current camera. The companion's
    // complete navigation/terrain remains resident in the simulation.
    tofuRestricted=!!tofu&&tofuWindow(player,tofuRestricted);
    const wanted=new Map(tofuVisible(world.visibleChunksFrom(initial?[player]:[player,camera.position],radius),tofuRestricted).map(c=>[c.id,c]));
    // The room is authored over the west annex and has no separate GLB.
    // Keep its established exterior anchor while inside, so a cold start
    // here has a rendered neighborhood before controls are enabled.
    if(manifest.layout.mallAtelier&&mallRoomAt(player)===MALL_ATELIER&&!wanted.has('tea_outside')){
      const anchor=chunkBounds.get('tea_outside');
      if(anchor?.url==='models/tea-outside.glb')wanted.set(anchor.id,anchor);
    }
    if(districtDecor?.needsSource(player)&&!tofuRestricted&&!wanted.has('center')){
      const donor=chunkBounds.get('center');
      if(isStreetscapeSource(donor?.id,donor?.url))wanted.set(donor.id,donor);
    }
    for(const [id,c] of wanted){
      let rec=records.get(id);
      if(!rec){
        if(!validUrl(c.url)){report(id,new Error("Invalid chunk GLB path"));continue;}
        rec={id,url:c.url,chunk:chunkBounds.get(id),status:"queued",wanted:true,lastWanted:time};records.set(id,rec);
      }
      rec.wanted=true;rec.lastWanted=time;
      rec.playerDistance=chunkDistance2(rec.chunk,player);
      rec.cameraDistance=chunkDistance2(rec.chunk,camera.position);
    }
    for(const [id,rec] of records){
      if(wanted.has(id))continue;
      rec.wanted=false;
      if(!tofuRestricted&&rec.status!=="queued"&&time-rec.lastWanted<unloadDelay)continue;
      if(rec.id===tea?.chunk){cancelTeaCups();teaCups=null;swatchPreview(null);rec.swatch?.dispose();rainTablePlaced=null;}
      removeChunkRoot(rec);
      records.delete(id);errors.delete(id);
    }
    pump();
  }
  async function start(){
    if(closed)throw new Error("Renderer closed");
    if(ready)return;
    if(start.promise)return start.promise;
    start.promise=(async()=>{
      const characters=Promise.allSettled(["player","companion"].map(role=>loadActor(role,manifest.actors[role])));
      // Overlap exactly one nearby tile with the actor setup. Do not load
      // scenery around an unpositioned camera, and do not block controls on
      // a missing or slow tile. Normal streaming resumes with its old cap.
      updateChunks(world.snapshot().player,true);
      const results=await characters;
      if(closed)return;
      const failed=results.find(r=>r.status==="rejected");
      if(failed){report("characters",failed.reason);dispose();throw failed.reason;}
      ready=true;updateChunks();
    })();
    return start.promise;
  }
  let wardrobeView=false,wardrobeAngle=0,wardrobeClose=false,wardrobeCamera=null;
  const wardrobeBackdrop=new THREE.Color(0x292630);
  let wardrobeLights=null;
  function fittingLights(x,y,z,yaw){
    wardrobeLights??={fill:new THREE.AmbientLight(0xfff9f3,1.0),key:new THREE.DirectionalLight(0xfffaf4,1.45)};
    const {fill,key}=wardrobeLights;
    key.position.set(x+Math.sin(yaw-.5)*2.4,y+3,z+Math.cos(yaw-.5)*2.4);
    key.target.position.set(x,y+1,z);
    return [fill,key,key.target];
  }

  function wardrobePreview(on){
    if(!on){if(wardrobeView&&renderer.shadowMap)renderer.shadowMap.needsUpdate=true;wardrobeView=false;return true;}
    if(closed||!ready||!actors.has('player')||world.teaSeatStatus?.().kind!=='idle'||
      bedroomRest?.busy('player')||handPhase!=='idle'||mealPlay)return false;
    wardrobeAngle=0;wardrobeClose=false;wardrobeView=true;return true;
  }
  function turnWardrobe(){
    if(!wardrobeView)return false;
    wardrobeAngle=(wardrobeAngle+1)%4;return true;
  }
  function wardrobeDetail(on){
    if(!wardrobeView||typeof on!=='boolean'&&on!=='brooch')return false;
    wardrobeClose=on;return true;
  }
  function drawWardrobe(snap,portrait=false,thumbnail=false){
    const actor=actors.get('player')?.root;
    if(!wardrobeView||!actor||!actor.visible||world.teaSeatStatus?.().kind!=='idle'||
      bedroomRest?.busy('player')||handPhase!=='idle'||mealPlay)return false;
    wardrobeCamera??=new THREE.PerspectiveCamera(34,1,.05,10);
    const el=renderer.domElement,w=el.width,h=el.height;
    if(!w||!h)return false;
    const wide=w>=h;
    if(portrait){
      const crop=wardrobePortraitCrop(w,h);
      if(!crop)return false;
      // Project the 4:5 frame into the exact crop of the WebGL framebuffer.
      // Tall screens no longer cut off the head/feet on centered cropping.
      wardrobeCamera.setViewOffset(crop.w,crop.h,-crop.x,-crop.y,w,h);
    }
    else wardrobeCamera.setViewOffset(w,h,wide?Math.round(w*.23):0,wide?0:Math.round(h*.255),w,h);
    const p=snap.player,yaw=actor.rotation.y+(thumbnail?0:wardrobeAngle)*Math.PI/2,base=actors.get('player')?.height??1.65;
    const close=!!wardrobeClose&&!thumbnail,pin=wardrobeClose==='brooch'&&!portrait&&!thumbnail;
    // This clip is fitted at the stock avatar's chest, not at its face.
    const range=pin?(wide?1.06:1.43):portrait?(close?1.33:Math.max(3.14,1.98*base)):
      (wardrobeClose?(wide?1.17:1.78):(wide?3.14:5.75));
    wardrobeCamera.position.set(p.x+Math.sin(yaw)*range,p.y+(pin?1.17:close?base*.87:1.12),p.z+Math.cos(yaw)*range);
    wardrobeCamera.lookAt(p.x,p.y+(pin?1.137:close?base*.86:.86),p.z);
    const hide=scene.children.filter(o=>o!==actor&&o.visible);
    const studio=fittingLights(p.x,p.y,p.z,yaw);
    const background=scene.background;scene.background=wardrobeBackdrop;
    const shadow=renderer.shadowMap?.autoUpdate;
    if(renderer.shadowMap)renderer.shadowMap.autoUpdate=false;
    try{
      for(const o of hide)o.visible=false;
      scene.add(...studio);
      renderer.render(scene,wardrobeCamera);return true;
    }finally{
      scene.remove(...studio);
      for(const o of hide)o.visible=true;
      scene.background=background;
      if(renderer.shadowMap)renderer.shadowMap.autoUpdate=shadow;
    }
  }
  let companionConversation=false;
  let visual=null,visualSurface=null;
  function companionVisuals(){
    const s=world.snapshot(),a=actors.get('companion'),p=s.player,b=s.companion;
    if(closed||!ready||!a?.greetingPose||!p||!b||p.moving||b.moving||p.target||b.target||
       handPhase!=='idle'||mealPlay||cupRun||wardrobeView||world.teaSeatStatus?.().kind!=='idle'||
       bedroomRest?.amount('player')||bedroomRest?.amount('companion'))return [];
    const dx=p.x-b.x,dz=p.z-b.z,gap=Math.hypot(dx,dz);
    if(gap<.85||gap>3.3||Math.abs(p.y-b.y)>.18)return [];
    visualSurface??=createWalkSurface(manifest.layout.terrain);
    if(!visualSurface.clearLine(b,p))return [];
    const list=a.face?.mood||a.sanemiFace?['smile','sad','nod','curious','surprise','happy','shy']:[];
    if(list.length&&gap>=1.12)list.push('coverLaugh');
    if(gap>=1.24&&[-1,1].every(side=>visualSurface.clearLine(b,
         {x:b.x+(side*dz*.65+dx*.22)/gap,z:b.z+(-side*dx*.65+dz*.22)/gap}))){list.unshift('wave');if(a.face?.mood||a.sanemiFace){list.push('shrug','cheer');if(a.greetingPose.blownKissReady)list.push('blowKiss');}}
    return list;
  }
  function playCompanionVisual(id){
    if(!companionConversation||document.hidden||!offeredCompanionVisual(companionVisuals(),id))return false;
    visual={id,elapsed:0};return true;
  }
  const spokenPose=createSpeechMotion(()=>performance.now());
  const canCompanionVoiceLevel=()=>!!actors.get("companion")?.face?.speech;
  function companionVoiceLevel(level){if(companionConversation)spokenPose.receive(level);}
  function resetFace(){
    if(visual)actors.get('companion')?.greetingPose?.restore();
    visual=null;spokenPose.reset();
    for(const a of actors.values()){a.face?.cancel();a.face?.speech?.(0);a.face?.mood?.(null,0);a.sanemiFace?.neutral();}
  }
  function setCompanionConversation(value){
    const next=value===true;
    if(next!==companionConversation)resetFace();
    companionConversation=next;
    if(next){stopGreeting();stopDuet();}
  }
  let courseFollow=false;
  function followCourseCompanion(value){courseFollow=value===true;}
  let residentCamera=null;
  function frame(seconds){
    if(closed||!ready)return;
    const dt=Number.isFinite(seconds)?Math.min(Math.max(0,seconds),.1):0;
    time+=dt;
    const ordinary=(handPhase==="idle"||handPhase==="unreachable")&&!mealPlay&&!cupRun&&
      !bedroomRest?.amount("player")&&!bedroomRest?.amount("companion");
    const motionDt=world.tickRoamFrame?world.tickRoamFrame(Number.isFinite(seconds)?Math.max(0,seconds):0,ordinary):dt;
    if(!world.tickRoamFrame)world.tick(dt);
    const snap=world.snapshot();bedroomRest?.step(snap,dt);
    if(duetLocked)for(const role of duetActors)actors.get(role)?.duetPose?.restore();
    lipMeeting?.restore();closeKissRig?.restore();handPose?.clearFrame();legPose?.clearFrame();
    actors.get("player")?.hair?.clear();
    for(const a of actors.values()){a.face?.restore();a.expression?.restore();a.greetingPose?.restore();a.relaxedHands?.clear();a.standingArms?.clear();}
    const station=localWalk??stations[handMode],pair=world.pairStatus?.()??{kind:"idle"};
    if(handPhase==='positioning'){
      const state=world.handAlignmentState?.();
      if(state==='ready')handPhase='aligning';
      else if(state!=='moving'){releaseHands(true);handPhase='unreachable';walkOutcome='blocked';}
    }
    if(handPhase==="walking"&&pair.kind!=="walking"){
      walkOutcome=pair.kind==="arrived"?"arrived":pair.kind==="blocked"?"blocked":"cancelled";
      releaseHands(walkOutcome!=="arrived");
    }
    let activeHands=["aligning","held","walking","releasing"].includes(handPhase);
    const endingWalk=handMode==="walk"&&handPhase==="releasing";
    const stillPaired=!snap.player.moving&&!snap.companion.moving&&
      Math.hypot(snap.player.x-snap.companion.x,snap.player.z-snap.companion.z)<.98;
    if(activeHands&&handPhase!=="walking"&&!(endingWalk&&stillPaired)){
      const linedUp=localWalk?['player','companion'].every(role=>!snap[role].moving&&
        Math.hypot(snap[role].x-station.tracks[role].start.x,snap[role].z-station.tracks[role].start.z)<.024):participants(snap)?.ready;
      if(!linedUp){releaseHands(true);activeHands=false;}
    }
    const handYaw=playerLeads&&(handPhase==="walking"||handPhase==="releasing")?snap.player.yaw:station?.yaw;
    const sink=handPhase==="walking"?.039*Math.min(1,pair.seconds/.26,pair.remaining/.24):0;
    const seat=world.teaSeatStatus?.()??{kind:"idle",fold:0};
    if(cupRun&&seat.kind!=="seated")cancelTeaCups();
    const residentSpeaker=residentFocus(snap.player);
    const canFace=companionConversation&&!residentSpeaker&&!activeHands&&seat.kind==="idle"&&!mealPlay&&!bedroomRest?.amount("companion");
    const wave=greeting.current()?greeting.step(snap,handPhase==='idle'&&!residentSpeaker&&!companionConversation&&
      !courseFollow&&!wardrobeView&&seat.kind==='idle'&&!mealPlay&&!cupRun&&!bedroomRest?.amount('player')&&!bedroomRest?.amount('companion'),dt):null;
    if(duet?.active()&&(!duetPossible(snap)||document.hidden||document.querySelector('dialog[open]')))stopDuet();
    const dancing=duet?.active()===true;
    const dancePlayer=dancing?duetYaw.player:undefined,danceMate=dancing?duetYaw.companion:undefined;
    const look=canFace?dialogueFacing(snap.companion,snap.player):null;
    const waveLook=wave?dialogueFacing(snap.companion,snap.player):null;
    const plan=wave?.contactPlan,pre=plan?comicPhase(wave.kind,wave.elapsed,wave.hitAt??null):null;
    const kissPlan=wave?.kissPlan,kiss=kissPlan?closeKissPhase(wave.elapsed):null;
    let stagedPlayer=snap.player,stagedBuddy=snap.companion;
    if(kiss){
      const walking=wave.elapsed<.92||wave.elapsed>2.81;
      for(const [role,side] of [['player',1],['companion',-1]]){
        const pose=snap[role],offset=kissPlan.advance*kiss.walk*side;
        const stagger=kissPlan.stagger*kiss.walk*side;
        const x=pose.x+kissPlan.x*offset+kissPlan.z*stagger,z=pose.z+kissPlan.z*offset-kissPlan.x*stagger;
        const staged={...pose,x,z,y:visualSurface.heightAt(x,z)??pose.y,animation:walking?'walk':'idle',gaitRate:.65};
        if(role==='player')stagedPlayer=staged;else stagedBuddy=staged;
      }
    }else if(pre){
      const approaching=wave.elapsed<.62||wave.elapsed>comicCue(wave.kind).end-.69;
      const retreating=wave.hitAt!==undefined&&wave.kind==='comicPush'&&
        (wave.elapsed-wave.hitAt<.48||wave.elapsed>comicCue(wave.kind).end-.70);
      stagedPlayer={...snap.player,x:snap.player.x+plan.x*plan.advance*pre.close,z:snap.player.z+plan.z*plan.advance*pre.close,animation:approaching?'walk':snap.player.animation,gaitRate:.72};
      stagedBuddy={...snap.companion,x:snap.companion.x+plan.x*plan.retreat*pre.slide,z:snap.companion.z+plan.z*plan.retreat*pre.slide,animation:retreating?'walk':snap.companion.animation,gaitRate:1.06};
    }
    const playerLook=!activeHands&&seat.kind==="idle"&&!mealPlay&&!bedroomRest?.amount("player")?
      dialogueFacing(snap.player,residentSpeaker??(look===null?null:snap.companion)):null;
    syncActor("player",stagedPlayer,dt,mealPlay?.sip?Math.PI:mealPlay?.mask&1?0:activeHands?handYaw:null,sink,seat,handPhase==="walking",dancePlayer??(wave?dialogueFacing(snap.player,snap.companion):playerLook),motionDt,duetLocked);
    const companionTurning=syncActor("companion",stagedBuddy,dt,mealPlay?.mask&2?0:activeHands?handYaw:null,sink,seat,handPhase==="walking",danceMate??waveLook??look,motionDt,duetLocked);
    if(bedroomRest)for(const role of ['player','companion']){
      const amount=bedroomRest.amount(role),a=actors.get(role);
      if(amount>0&&a?.bedFit){
        a.beforeBedroom=a.root.rotation.y;
        poseBedroomRest(THREE,a,snap[role],amount);
      }
    }
    if(mealPlay?.sip){
      if(document.hidden||document.querySelector('dialog[open]')||residentSpeaker||companionConversation||
         wardrobeView||seat.kind!=='idle'||handPhase!=='idle'||!hasDeskItem('lounge','teaTray')||
         !mealPlay.sip.pose(dt,snap))cancelHomeMeal();
    }else if(mealPlay){
      if((mealAt(snap)&mealPlay.mask)!==mealPlay.mask)cancelHomeMeal();
      else{
        mealPlay.elapsed=Math.min(MEAL.duration,mealPlay.elapsed+dt);
        if(!mealPlay.runs.every(r=>r.overlay.pose(mealPlay.elapsed)))cancelHomeMeal();
        else if(mealPlay.elapsed===MEAL.duration&&!mealReceipt)
          mealReceipt={rendered:true,mask:mealPlay.mask,mealId:mealPlay.mealId,before:mealPlay.before,choice:mealPlay.choice,garnish:mealPlay.garnish};
      }
    }
    const movingCups=!!cupRun||!!mealPlay?.sip;
    if(cupRun){
      const back=cupRun.direction;
      const t=cupRun.seconds+=dt*(back?2.8*back:1);
      if(!cupRun.layers.every(a=>a.at(t)))finishTeaCups(false);
      else if(t>=(cupRun.duration??teaCupDuration)||(back===-1&&t<=0))finishTeaCups(!back);
    }
    if(activeHands){
      const player=actors.get("player"),companion=actors.get("companion");
      const facing=[player,companion].every(a=>Math.abs(Math.sin((a.root.rotation.y-handYaw-a.yawOffset)*.5))<.075);
      handTime+=dt;
      if(handPhase==="releasing")handMix=Math.max(0,handMix-dt*5);
      else if(facing)handMix=Math.min(1,handMix+dt*4.3);
      if(handPhase==="walking")legPose.apply(player.handRig,companion.handRig,snap,pair.seconds,pair.remaining,handYaw);
      let pose=null;
      if(handMix>0&&facing)pose=handPose.apply(player.handRig,companion.handRig,handMix,handYaw);
      if(handPhase==="releasing"&&handMix===0)releaseHands(true);
      else if(handPhase!=="releasing"){
        if(pose?.contact){
          handGap=pose.wristGap;palmGap=pose.palmGap;
          if(handPhase==="aligning"){
            if(handMode==="walk"){
              if(world.beginPairWalk?.(station.tracks,playerLeads?station.yaw:null))handPhase="walking";
              else{releaseHands(true);handPhase="unreachable";walkOutcome="blocked";}
            }else handPhase="held";
          }
        }else if(handPhase==="walking"||handPhase==="held"||handTime>1.35){
          const walking=handMode==="walk";releaseHands(true);handPhase="unreachable";
          if(walking)walkOutcome="blocked";
        }
      }
    }
    // Pair contacts/cups/meals/bed animations own their original authored hands.
    const canRelax=!activeHands&&seat.kind==="idle"&&!mealPlay&&!cupRun;
    for(const [role,a] of actors){
      if(canRelax&&!bedroomRest?.amount(role)){
        a.standingArms?.apply(a.state,dt);a.relaxedHands?.apply(a.state);
      }else a.standingArms?.reset();
    }
    if(dancing){
      const aligned=duetActors.every(role=>Math.abs(Math.sin((actors.get(role).root.rotation.y-duetYaw[role])*.5))<.014);
      const dance=duet.step(aligned?dt:0,snap,true);
      if(!dance){stopDuet();}
      else if(dance.finished){
        duetClock.elapsed=dance.elapsed;duetClock.phase="finished";stopDuet();
      }
      else if(aligned){
        // Both idle mixes are saved before the scripted motion layer starts.
        // The anchor and facing stay fixed for all eight counts.
        duetLocked=true;
        for(const role of duetActors)actors.get(role).root.rotation.y=duetYaw[role];
        if(!duetActors.every(role=>actors.get(role).duetPose.pose(dance.pose,duetYaw[role])))stopDuet();
        else duetClock.elapsed=dance.elapsed;
      }
    }
    const performingExpression=wave&&expressionKind(wave.kind);
    const staged=pre;
    let playerGazeLower=0,companionGazeLower=0;
    if(staged){
      const a=actors.get('player'),b=actors.get('companion');
      const target=b.greetingPose.comicTarget(wave.kind);
      const touch=a.greetingPose.apply(staged.lead,wave.kind,a.root.rotation.y,false,{target,reach:staged.reach});
      if(wave.hitAt===undefined&&staged.impactOpen&&staged.reach>.72&&
         Number.isFinite(touch?.gap)&&touch.gap<=.046){wave.hitAt=wave.elapsed;wave.hitGap=touch.gap;}
      b.greetingPose.apply(staged.reaction,wave.kind,b.root.rotation.y,true);
      if(staged.body&&b.fallMotion){
        const axis=new THREE.Vector3(plan.z,0,-plan.x);
        const floor=visualSurface.heightAt(stagedBuddy.x,stagedBuddy.z)??stagedBuddy.y;
        b.fallMotion.apply(staged.body,axis,floor);
      }
    }else if(wave&&!kiss){
      const phase=gesturePhase(wave.kind,wave.elapsed),a=actors.get(wave.role),b=actors.get(otherBody(wave.role));
      if(performingExpression){
        if(Math.abs(Math.sin((a.root.rotation.y-dialogueFacing(snap.player,snap.companion))*.5))<.16)
          {a.expression.apply(wave.kind,wave.kind==='blowKiss'?phase.pucker:phase.weight);if(wave.kind==='sad')playerGazeLower=phase.gaze;if(wave.kind==='blowKiss'||wave.kind==='sad'||wave.kind==='coverLaugh'||wave.kind==='surprise'||wave.kind==='happy'||wave.kind==='shy'||wave.kind==='shrug'||wave.kind==='cheer')a.greetingPose.apply(phase,wave.kind,a.root.rotation.y);}
      }else{
        a.greetingPose.apply(phase,wave.kind,a.root.rotation.y);
        b.greetingPose.apply(phase,wave.kind,b.root.rotation.y,true);
      }
    }
    const liveVisual=actors.get('companion');
    liveVisual?.face?.mood?.(null,0);liveVisual?.sanemiFace?.neutral();
    if(kiss&&kiss.lean>.001){
      const ready=['player','companion'].every(id=>{
        const other=otherBody(id),a=actors.get(id);
        return Math.abs(Math.sin((a.root.rotation.y-dialogueFacing(snap[id],snap[other]))*.5))<.065;
      });
      const pose=ready?closeKissRig?.apply(kiss,kissPlan):null;
      if(pose){
        actors.get('player').expression.apply('blowKiss',kiss.pucker);
        liveVisual?.face?.mood?.('blowKiss',kiss.pucker);
        liveVisual?.sanemiFace?.apply('blowKiss',kiss.pucker);
        const lip=pose.near&&kiss.meet>0?lipMeeting?.apply(kissPlan,kiss.meet):null;
        if(kiss.contact&&lip?.touched&&wave.hitAt===undefined)wave.hitAt=wave.elapsed;
      }
    }
    if(staged?.reaction.weight>.001){
      liveVisual?.face?.mood?.('surprise',staged.reaction.weight);
      liveVisual?.sanemiFace?.apply('surprise',staged.reaction.weight);
    }
    if(visual){
      if(!canFace||look===null||document.hidden||snap.player.moving||snap.companion.moving||
         snap.player.target||snap.companion.target)visual=null;
      else if(Math.abs(Math.sin((liveVisual.root.rotation.y-look)*.5))<.15){
        const pose=companionPerformance(visual.id,visual.elapsed+=dt);
        if(!pose)visual=null;
        else{
          if(visual.id==='sad')companionGazeLower=pose.gaze;
          liveVisual.greetingPose.apply(pose,visual.id,liveVisual.root.rotation.y);
          const faceWeight=visual.id==='blowKiss'?pose.pucker:pose.weight;
          liveVisual.face?.mood?.(visual.id,faceWeight);
          liveVisual.sanemiFace?.apply(visual.id,faceWeight);
        }
      }
    }
    // Aim at the other real eye line, not at the camera or a dialogue label.
    // Sample both actors before moving either so a frame cannot feed itself.
    const seatedContact=companionConversation&&!residentSpeaker&&seat.kind==='seated'&&
      (seat.site==='sofa'||seat.site==='river'||seat.site==='eastBench')&&actors.get('player')?.seatAtRest&&actors.get('companion')?.seatAtRest&&
      !wardrobeView&&!activeHands&&!mealPlay&&!cupRun&&!document.hidden;
    const contact=(wave||look!==null&&playerLook!==null||duetLocked||seatedContact)&&
      !snap.player.moving&&!snap.companion.moving&&!wardrobeView&&
      !activeHands&&!mealPlay&&!cupRun&&!bedroomRest?.amount('player')&&!bedroomRest?.amount('companion');
    const faces=contact&&actors.get('player')?.face&&actors.get('companion')?.face;
    if(faces){
      const a=actors.get('player').face,b=actors.get('companion').face;
      a.eyesAt(eyeTargets[0]);b.eyesAt(eyeTargets[1]);
      const lowered=(target,amount)=>{
        if(!amount)return target;
        lowerGazeTarget.copy(target);lowerGazeTarget.y-=.36*amount;return lowerGazeTarget;
      };
      a.apply(lowered(eyeTargets[1],playerGazeLower),dt,seatedContact===true);
      b.apply(lowered(eyeTargets[0],companionGazeLower),dt,seatedContact===true);
    }else for(const a of actors.values())a.face?.cancel();
    actors.get("companion")?.face?.speech?.(spokenPose.frame(dt,(seatedContact||canFace&&look!==null&&playerLook!==null)&&
      !snap.player.moving&&!snap.companion.moving&&!document.hidden));
    actors.get("player")?.hair?.apply();
    const p=courseFollow?snap.companion:snap.player,h=1.23-seat.fold*.47;
    frameLighting(p,snap,dt,seconds);
    wetRoad.frame(roadWet(),dt);
    const oldStreet=records.get("center")?.oldStreet;
    oldStreet?.setLight(streetLightLevel());
    const bedMoving=bedShadowMotion?.(bedroomRest.amount("player"),bedroomRest.amount("companion"));
    if(shadowCadence?.(dt,{
      changing:snap.player.moving||snap.companion.moving||movingCups||companionTurning||bedMoving||!!wave||dancing||
        activeHands&&handPhase!=="held"||seat.kind==="lowering"||seat.kind==="rising",
      urgent:renderer.shadowMap.needsUpdate,
    }))renderer.shadowMap.needsUpdate=true;
    const inTea=tea&&insideTeaRoom(tea.interior,p);
    const inGames=arcade&&inArcade(arcade,p),arcadeRecord=records.get(arcade?.chunk);
    arcadeDisplay?.present(arcadeRecord?.status==='loaded',world.arcadeIsOpen?.());
    const room=inGames?arcadeRecord:inTea?records.get(tea.chunk):hall?records.get(hall):null;
    const zone=inGames?arcade.room:inTea?tea.interior:manifest.appearance?.metro?.interior;
    const eastDoor=east&&p.x>149.5&&p.x<154.9&&p.z>20.8&&p.z<24.8;
    const indoors=room?.cameraSolids?.length&&(eastDoor||Array.isArray(zone)&&zone.length===4&&zone.every(Number.isFinite)&&
      p.x>zone[0]&&p.x<zone[1]&&p.z>zone[2]&&p.z<zone[3]);
    const bedroom=manifest.layout.bedroom&&inBedroom(p,-.035);
    const largeLounge=manifest.layout.riverHomeLounge&&inHomeLounge(p,-.035);
    const shop=manifest.layout.cornerShop&&inShop(p,-.035);
    const recordRoom=manifest.layout.recordShop&&inRecordShop(p,-.037);
    const hut=manifest.layout.riverHome&&inHome(p,.07)||bedroom||largeLounge||shop||recordRoom;
    const hutBox=recordRoom?RECORD:shop?SHOP:largeLounge?HOME_LOUNGE:bedroom?BEDROOM:HOME;
    const department=manifest.layout.mall&&mallRoomAt(p);
    const pitch=department?Math.min(cameraPitch,.25):hut?Math.min(cameraPitch,.26):indoors?Math.min(cameraPitch,inTea?.29:.36):cameraPitch;
    const distance=department?Math.min(cameraDistance,department===MALL?4.55:2.55):hut?Math.min(cameraDistance,largeLounge?3.5:2.38):indoors?Math.min(cameraDistance,inTea?3.0:4.2):cameraDistance;
    let tx=p.x+Math.sin(cameraYaw)*Math.cos(pitch)*distance;
    let ty=p.y+h+Math.sin(pitch)*distance;
    let tz=p.z+Math.cos(cameraYaw)*Math.cos(pitch)*distance;
    let blend=1-Math.exp(-dt*10);
    const onAvenue=avenueChunk&&p.x>=164.8&&p.x<=191.5&&p.z>=33.3&&p.z<=37.8;
    const oldCenter=oldStreet&&p.x>-10&&p.x<10&&Math.abs(p.z)<5.4;
    const outdoorRecord=records.get(oldCenter?"center":onAvenue?avenueChunk:tofu&&p.x<119.1?tofu.chunk:south?.chunk);
    const westNear=room?.status==='loaded'&&room.cameraSolids?.length&&westCameraApproach(p,room.chunk,westEntrance);
    if(indoors||westNear){
      const {head,line,ray,hits}=occlusion;
      head.set(p.x,p.y+h,p.z);
      line.set(tx-p.x,ty-head.y,tz-p.z).normalize();
      ray.set(head,line);ray.near=.12;ray.far=distance;
      const nearest=()=>{
        if(room.roomNearest)return room.roomNearest(ray);
        hits.length=0;ray.intersectObjects(room.cameraSolids,false,hits);
        return hits[0]?.distance??null;
      };
      const hit=nearest();
      if(hit!==null){
        const good=Math.max(.27,hit-.22);
        tx=head.x+line.x*good;ty=head.y+line.y*good;tz=head.z+line.z*good;
        // Don't ease through a nearby wall while the player crosses a doorway.
        blend=1;
      }else if(westNear&&blend<1){
        const q=camera.position;
        line.set(q.x+(tx-q.x)*blend-head.x,q.y+(ty-q.y)*blend-head.y,q.z+(tz-q.z)*blend-head.z);
        const length=line.length();
        if(length>.12){
          ray.set(head,line.multiplyScalar(1/length));ray.far=length;
          // The old eye may still be on the other side of a jamb even
          // when the new desired eye is clear. Do not show that tween.
          if(nearest()!==null)blend=1;
        }
      }
    }else if(outdoorRecord?.status==="loaded"&&outdoorRecord.outdoorSolids?.length&&
      p.x>=outdoorRecord.chunk.minX&&p.x<=outdoorRecord.chunk.maxX&&
      p.z>=outdoorRecord.chunk.minZ&&p.z<=outdoorRecord.chunk.maxZ){
      const solids=outdoorRecord.outdoorSolids,eyeY=p.y+h;
      const clipped=outdoorChase.clip(solids,p.x,eyeY,p.z,tx,ty,tz);
      if(clipped){tx=clipped.x;ty=clipped.y;tz=clipped.z;blend=1;}
      else if(blend<1&&((camera.position.x-tx)**2+(camera.position.y-ty)**2+(camera.position.z-tz)**2)>.0004){
        // Check where easing actually puts the eye as the actor rounds a
        // corner. A safe destination does not make the interpolated eye safe.
        const q=camera.position;
        const during=outdoorChase.clip(solids,p.x,eyeY,p.z,
          q.x+(tx-q.x)*blend,q.y+(ty-q.y)*blend,q.z+(tz-q.z)*blend);
        if(during){tx=during.x;ty=during.y;tz=during.z;blend=1;}
      }
    }
    if(department===MALL_ATELIER){
      const q=camera.position,head=p.y+h;
      const fit=atelierChaseEye(p,head,cameraYaw,pitch,distance,q);
      tx=fit.x;ty=fit.y;tz=fit.z;
      if(mallRoomAt({...q,y:p.y})!==department||
         !atelierEyeClear(p,head,q.x+(tx-q.x)*blend,q.y+(ty-q.y)*blend,q.z+(tz-q.z)*blend))blend=1;
    }else if(department){
      const inset=.45;
      tx=Math.max(department.west+inset,Math.min(department.east-inset,tx));
      tz=Math.max(department.south+inset,Math.min(department.north-inset,tz));
      if(mallRoomAt({...camera.position,y:p.y})!==department)blend=1;
    }else if(hut){
      const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
      // The living room's real timber corner posts project farther in than
      // its walls. Keep the eye and its near plane clear at diagonal angles.
      const inset=hutBox===HOME?HOME.cameraInset:.20;
      tx=clamp(tx,hutBox.west+inset,hutBox.east-inset);
      const northEdge=hutBox.north-(hutBox===HOME?HOME.cameraNorthInset:inset);
      tz=clamp(tz,hutBox.south+inset,northEdge);
      if(hutBox===HOME&&camera.position.z>northEdge+.01)blend=1;
      ty=clamp(ty,1.43,(recordRoom?RECORD.ceiling:HOME.ceiling)-.24);
      if(!(recordRoom?inRecordShop:shop?inShop:largeLounge?inHomeLounge:bedroom?inBedroom:inHome)({x:camera.position.x,z:camera.position.z,y:HOME.floor},inset-.01))blend=1;
    }else if(manifest.layout.riverHome&&p.x<HOME.west+.07&&p.x>HOME.west-3.1&&
      p.z>HOME.doorSouth-.36&&p.z<HOME.doorNorth+.36){
      // Do not ease through the bookcase wall when exiting the actual door.
      tx=Math.min(tx,HOME.west-.22);
      if(camera.position.x>HOME.west-.18)blend=1;
    }
    if(!shop&&manifest.layout.cornerShop&&Math.abs(p.y-SHOP.floor)<.3&&
      p.x>SHOP.west-5&&p.x<SHOP.east+5&&p.z>SHOP.south-6&&p.z<SHOP.north+5){
      const head=p.y+h,q=camera.position;
      const safe=cornerShopOutsideEye(p,head,tx,ty,tz);
      if(safe){tx=safe.x;ty=safe.y;tz=safe.z;}
      // The trajectory from the indoor lens can pass through the awning
      // even when both the chase destination and the actor are outside.
      if(blend<1&&!cornerShopSightClear(p,head,q.x+(tx-q.x)*blend,
        q.y+(ty-q.y)*blend,q.z+(tz-q.z)*blend))blend=1;
    }
    if(!recordRoom&&manifest.layout.recordShop&&p.z<RECORD.south&&p.z>RECORD.south-3.2&&
      p.x>RECORD.west-.37&&p.x<RECORD.east+.37){
      // Stay on the street side of the real glazing on approach and exit.
      tz=Math.min(tz,RECORD.south-.96);
      if(camera.position.z>RECORD.south-.89)blend=1;
    }
    if(!recordRoom&&manifest.layout.recordShop&&p.x>RECORD.west-6&&p.x<RECORD.east+6&&
       p.z>RECORD.south-6&&p.z<RECORD.north+6&&!inRecordShop(p,0)){
      const head=p.y+h,q=camera.position;
      const f=recordOutsideBoom(p.x,head,p.z,tx,ty,tz);
      if(f<1){tx=p.x+(tx-p.x)*f;ty=head+(ty-head)*f;tz=p.z+(tz-p.z)*f;blend=1;}
      else if(blend<1&&recordOutsideBoom(p.x,head,p.z,q.x+(tx-q.x)*blend,q.y+(ty-q.y)*blend,
        q.z+(tz-q.z)*blend)<1)blend=1;
    }
    const localCam=roomCamera&&room?.status==='loaded'&&
      p.x>134&&p.x<148&&p.z>15&&p.z<26&&p.y<.8;
    if(localCam){
      const headY=p.y+h,q=camera.position;
      // Compose the normal hall ray with the authored room and test the
      // actual interpolated eye. A safe target can still ease through a wall.
      const k=roomCamera(p.x,headY,p.z,tx,ty,tz);
      if(k<1){tx=p.x+(tx-p.x)*k;ty=headY+(ty-headY)*k;tz=p.z+(tz-p.z)*k;blend=1;}
      else if(blend<1&&roomCamera(p.x,headY,p.z,q.x+(tx-q.x)*blend,q.y+(ty-q.y)*blend,
        q.z+(tz-q.z)*blend)<1)blend=1;
    }
    camera.position.x+=(tx-camera.position.x)*blend;
    camera.position.y+=(ty-camera.position.y)*blend;
    camera.position.z+=(tz-camera.position.z)*blend;
    camera.lookAt(p.x,p.y+h,p.z);
    if(duet?.active()){
      camera.position.set(-46.04,1.65,32.78);
      camera.lookAt(-44.95,.92,29.22);
    }
    // Conversation text occupies the lower edge of the viewport. Leave
    // it space without zooming into either face or changing the photo lens.
    seatChatShift+=((seatedContact?.64:0)-seatChatShift)*(1-Math.exp(-9*dt));
    if(seat.site==="sofa"){
      seatLens??={yaw:cameraYaw,pitch:cameraPitch,distance:cameraDistance};
      const {player,companion}=manifest.layout.homeSofaSeats;
      const x=(player.spot.x+companion.spot.x)/2,z=(player.spot.z+companion.spot.z)/2;
      const pan=Math.sin(cameraYaw-seatLens.yaw)*.58;
      const range=Math.max(-.36,Math.min(.30,(cameraDistance-seatLens.distance)*.16));
      const tilt=Math.max(-.15,Math.min(.22,cameraPitch-seatLens.pitch));
      camera.position.set(x+3.28+range,1.63+tilt,z+.43+pan);
      camera.lookAt(x+.15,1.03+(1-seat.fold)*.27-seatChatShift,z);
    }else if(seat.site==="eastBench"){
      seatLens??={yaw:cameraYaw,pitch:cameraPitch,distance:cameraDistance};
      const {x,z,ground}=EAST_BENCH;
      const pan=Math.sin(cameraYaw-seatLens.yaw)*.80;
      const zoom=Math.max(-.22,Math.min(.58,(cameraDistance-seatLens.distance)*.18));
      const tilt=Math.max(-.18,Math.min(.28,cameraPitch-seatLens.pitch));
      camera.position.set(x+2.05+pan,ground+1.30+tilt,z-2.85-zoom);
      camera.lookAt(x-.16,ground+.84+(1-seat.fold)*.22-seatChatShift,z-.10);
    }else if(seat.site==="river"){
      seatLens??={yaw:cameraYaw,pitch:cameraPitch,distance:cameraDistance};
      const u=manifest.layout.riverBenchSeats.player.spot,v=manifest.layout.riverBenchSeats.companion.spot;
      const x=(u.x+v.x)/2,z=(u.z+v.z)/2;
      const pan=Math.max(-.55,Math.min(.55,Math.sin(cameraYaw-seatLens.yaw)*.9));
      const zoom=Math.max(-.42,Math.min(.65,(cameraDistance-seatLens.distance)*.18));
      const tilt=Math.max(-.18,Math.min(.30,cameraPitch-seatLens.pitch));
      if(seat.together){
        // Start on the bank, behind both shoulders. The normal drag can
        // swing to either profile, without a second view or render pass.
        const angle=.16+Math.max(-2.24,Math.min(2.24,cameraYaw-seatLens.yaw));
        // Stay inside the near rail in the rear view, ease back on the sides.
        const radius=1.42+.56*(1-Math.cos(angle))+zoom;
        camera.position.set(x-Math.cos(angle)*radius,u.y+1.41+tilt,z+Math.sin(angle)*radius);
        camera.lookAt(x+.11,u.y+1.04+(1-seat.fold)*.19-seatChatShift,z);
      }else{
        camera.position.set(x+3.1+zoom,u.y+1.42+tilt,z+1.24+pan);
        camera.lookAt(x+.08,u.y+.75+(1-seat.fold)*.23-seatChatShift,z);
      }
    }else if(inTea&&seat.kind!=="idle"&&room?.status==="loaded"){
      // Use a checked camera inside the little room, not the outside chase
      // camera, which can see the wall from its back face at cushion height.
      seatLens??={yaw:cameraYaw,pitch:cameraPitch,distance:cameraDistance};
      const dots=manifest.layout.teaSeats, u=dots.player.spot, v=dots.companion.spot;
      const x=(u.x+v.x)/2,z=(u.z+v.z)/2,y=(u.y+v.y)/2;
      const pan=Math.sin(cameraYaw-seatLens.yaw)*.43;
      const tilt=Math.max(-.15,Math.min(.27,cameraPitch-seatLens.pitch));
      const zoom=Math.max(-.15,Math.min(.16,(cameraDistance-seatLens.distance)*.07));
      camera.position.set(x-1.50+pan,y+1.42+tilt,z+1.23+zoom);
      camera.lookAt(x+.15,y+.57+(1-seat.fold)*.22,z-.20);
    }else seatLens=null;
    if(glance&&!inTea&&room?.status==='loaded'){
      const {eye,sign}=glance;
      camera.position.set(eye.x,eye.y+1.87,eye.z);
      camera.lookAt(sign.x,sign.y,sign.z);
    }
    updateChunks(p);
    for(const e of world.drainEvents())onEvent(e);
    if(teaFocus){
      if(snap.player.moving||!inTea||!records.get(tea.chunk)?.displayed)teaFocus=null;
      else{
        const p=teaFocus;
        camera.position.set(p.x-.18,p.y+.15,p.z+.93);
        camera.lookAt(p.x,p.y,p.z);
      }
    }
    pairedEast=!!(east&&eastNames().length===2&&eastParked(snap.player,east.player)&&eastParked(snap.companion,east.companion));
    if(!pairedEast)eastFramingSuppressed=false;
    if(pairedEast&&!eastFocus&&!eastFramingSuppressed){
      // A settled two-person moment uses a clear near-side composition.
      // As soon as either moves, ordinary chase-camera/joystick axes return.
      const lens=eastPairLens(p,snap.companion);
      if(lens){camera.position.fromArray(lens.eye);camera.lookAt(...lens.aim);}
    }
    pairedArcade=!!(inGames&&arcadeRecord?.status==='loaded'&&arcadeParked(p,arcade.player)&&arcadeParked(snap.companion,arcade.companion));
    if(!pairedArcade)setArcadeFocus(null);
    if(pairedArcade&&!arcadeFramingSuppressed){
      // Side-by-side at work, not two bodies in the same view corridor.
      camera.position.set(174.58,2.12,45.06);
      camera.lookAt(177.15,1.20,45.08);
    }
    // If a tight doorway shortens the boom into the body, render its POV
    // momentarily instead of filling the display with the back of its head.
    let readingActor=(localCam||westNear)&&camera.position.distanceToSquared({
      x:p.x,y:p.y+h,z:p.z,
    })<.88**2?actors.get(courseFollow?'companion':'player')?.root:null;
    if(eastFocus){
      const spot=snap[eastFocus],anchor=east.boards[eastFocus];
      if(snap.player.moving||!eastParked(spot,east[eastFocus])||!eastNames().includes(anchor.name))eastFocus=null;
      else{
        // First-person read. Do not draw the camera owner's face around
        // its own eyes; leave the other person and the real board visible.
        const dx=anchor.x-spot.x,dz=anchor.z-spot.z;
        camera.position.set(spot.x+dx*.12,spot.y+1.47,spot.z+dz*.12);
        camera.lookAt(anchor.x,anchor.y+.14,anchor.z);
        readingActor=actors.get(eastFocus)?.root;
      }
    }
    renderedArcadeFocus=null;
    if(pairedArcade&&arcadeFocus){
      arcadeDisplay.aim(camera,arcadeFocus==='left'?0:1);
      readingActor=actors.get(arcadeFocus==='left'?'player':'companion')?.root;
      renderedArcadeFocus=arcadeFocus;
    }
    if(southFocus&&lookSouth(true)){
      // Fixed wall-facing near view; no change to the movement axes.
      const x=(south.left.x+south.right.x)/2;
      camera.position.set(x+1.14,2.38,south.left.z-3.42);
      camera.lookAt(x,1.63,south.left.z+.88);
      readingActor=null;
    }
    const vend=getVending();
    vend?.frame(dt);
    vendingFramed=false;
    if(vendingFocus){
      if(!vend||!vendingAt(snap.player))inspectVending(false);
      else{vend.aim(camera);readingActor=actors.get('player')?.root;vendingFramed=true;}
    }
    if(tableFocus){
      const table=getTable();
      if(!tableAt(snap.player)||!table||seat.kind!=='idle')tableFocus=false;
      else if(!vendingFocus){table.aim(camera);readingActor=null;}
    }
    if(homeTicketUntil){
      if(time>=homeTicketUntil||!inHome(p)||p.moving||p.target!==null)homeTicketUntil=0;
      else{
        const t=HOME.ticket;
        camera.position.set(t.x-.06,t.y+.49,t.z-.88);
        camera.lookAt(t.x,t.y+.145,t.z+.03);
        readingActor=actors.get('player')?.root;
      }
    }
    if(wallPhotoFocus){
      if(!hasWallPhoto(wallPhotoFocus)||!atPhotoDisplay(snap,wallPhotoFocus)||
        residentSpeaker||look!==null||seat.kind!=='idle'||mealPlay||handPhase!=='idle')wallPhotoFocus=false;
      else{
        const lens=PHOTO_DISPLAY[wallPhotoFocus].lens;
        camera.position.set(...lens.eye);
        camera.lookAt(...lens.aim);
        readingActor=actors.get('player')?.root;
      }
    }
    renderedDeskFocus=null;
    if(deskFocus){
      const shot=deskLook(snap,deskFocus.slot,deskFocus.side);
      if(!shot||!hasDeskItem(deskFocus.slot,deskFocus.id)||residentSpeaker||look!==null||
         seat.kind!=='idle'||mealPlay||handPhase!=='idle')deskFocus=null;
      else{
        camera.position.set(...shot.eye);camera.lookAt(...shot.aim);
        renderedDeskFocus=deskFocus;readingActor=actors.get('player')?.root;
      }
    }
    if(bedroom&&bedroomRest&&(bedroomRest.busy('player')||bedroomRest.busy('companion'))){
      camera.position.set(-38.66,2.14,10.48);
      camera.lookAt(-36.50,.56,10.42);readingActor=null;
    }
    if(mealPlay?.sip){
      readingActor=mealPlay.sip.frame(camera)?actors.get('player').root:null;
    }else if(mealPlay){
      camera.position.set(-40.98,1.93,9.02);
      camera.lookAt(-40.99,1.10,11.65);readingActor=null;
    }
    const roomFrame=frameTheatre(camera,snap);
    if(roomFrame){readingActor=roomFrame==='hidePlayer'?actors.get('player')?.root:null;renderedDeskFocus=null;}
    if(swatchSide&&!canSwatch(snap))swatchPreview(null);
    rainTableDrawn=null;
    if(rainTableFocus&&!canRainTable(snap))rainTableFocus=false;
    if(!swatchSide&&swatch()&&rainTable&&insideTeaRoom(tea.interior,snap.player)){
      const key=rainTable.end+':'+rainTable.step;
      if(rainTablePlaced!==key){swatch().setRain(rainTable.end,rainTable.step);rainTablePlaced=key;}
      if(rainTableFocus){
        const shot=swatch().frame('left');
        swatchCamera??=new THREE.PerspectiveCamera(36,1,.10,110);
        swatchCamera.aspect=camera.aspect;swatchCamera.fov=photoLens(camera.aspect);swatchCamera.updateProjectionMatrix();
        swatchCamera.position.set(shot.eye.x,shot.eye.y,shot.eye.z);swatchCamera.lookAt(shot.aim.x,shot.aim.y,shot.aim.z);
        withoutActors(()=>renderer.render(scene,swatchCamera));
        rainTableDrawn=rainTable.end+':'+rainTable.step;renderedDeskFocus=null;return;
      }
    }else if(rainTablePlaced&&!swatchSide){swatch()?.set('left',false);rainTablePlaced=null;}
    if(swatchSide){
      const shot=swatch()?.frame(swatchSide);
      if(shot){
        swatch().set(swatchSide,true);
        swatchCamera??=new THREE.PerspectiveCamera(36,1,.10,110);
        swatchCamera.aspect=camera.aspect;swatchCamera.fov=photoLens(camera.aspect);swatchCamera.updateProjectionMatrix();
        swatchCamera.position.set(shot.eye.x,shot.eye.y,shot.eye.z);swatchCamera.lookAt(shot.aim.x,shot.aim.y,shot.aim.z);
        withoutActors(()=>renderer.render(scene,swatchCamera));swatchDrawn=swatchSide;renderedDeskFocus=null;return;
      }
    }
    if(liveContact){
      const visible=seat.kind==='idle'&&!inGames&&!eastFocus&&!southFocus&&!vendingFramed&&!tableFocus&&!swatchSide&&!homeTicketUntil&&!wallPhotoFocus&&!deskFocus;
      liveContact.present([snap.player,snap.companion],actor=>visible&&
        [...records.values()].some(r=>r.status==='loaded'&&r.chunk&&
          actor.x>=r.chunk.minX&&actor.x<=r.chunk.maxX&&actor.z>=r.chunk.minZ&&actor.z<=r.chunk.maxZ)&&
        !(manifest.layout.riverHome&&inHome(actor))&&!(manifest.layout.bedroom&&inBedroom(actor))&&
        !(manifest.layout.riverHomeLounge&&inHomeLounge(actor))&&
        !(manifest.layout.mall&&inMall(actor))&&!(manifest.layout.cornerShop&&inShop(actor))&&
        !(manifest.layout.recordShop&&inRecordShop(actor))&&
        !(tea&&insideTeaRoom(tea.interior,actor))&&!inArcade(arcade,actor));
    }
    let finalCamera=camera;
    const speaker=residentSpeaker??(look!==null?{...snap.companion,height:actors.get('companion')?.height}:null);
    if(speaker){
      const shot=conversationLens(snap.player,speaker,camera.aspect);
      // Dedicated upper-body dialogue lens: no orbit/chase controls can overwrite it.
      residentCamera??=new THREE.PerspectiveCamera(49,1,.08,110);
      if(residentCamera.aspect!==camera.aspect||residentCamera.fov!==shot.fov){
        residentCamera.aspect=camera.aspect;residentCamera.fov=shot.fov;residentCamera.updateProjectionMatrix();
      }
      residentCamera.position.fromArray(shot.eye);
      residentCamera.lookAt(...shot.aim);
      finalCamera=residentCamera;readingActor=actors.get('player')?.root;
    }
    if(performingExpression&&!speaker){
      const a=actors.get('player'),b=actors.get('companion');
      if(a?.face&&b?.face){
        // The player explicitly selected this reaction. Frame their actual face
        // from the standing partner's side, not a synthetic portrait overlay.
        a.face.eyesAt(eyeTargets[0]);b.face.eyesAt(eyeTargets[1]);
        const aim=eyeTargets[0],eye=eyeTargets[1];
        const reach=aim.distanceTo(eye),ratio=Math.min(1,(wave.kind==='blowKiss'?1.27:.86)/reach);
        residentCamera??=new THREE.PerspectiveCamera(49,1,.08,110);
        const fov=camera.aspect<.78?43:38;
        if(residentCamera.aspect!==camera.aspect||residentCamera.fov!==fov){
          residentCamera.aspect=camera.aspect;residentCamera.fov=fov;residentCamera.updateProjectionMatrix();
        }
        eye.lerp(aim,1-ratio);aim.y-=.077;
        residentCamera.position.copy(eye);residentCamera.lookAt(aim);
        finalCamera=residentCamera;readingActor=b.root;
      }
    }
    if((staged||kiss)&&!speaker){
      // Select a clear side once. Keep both bodies in shot until the rehearsal
      // finishes instead of changing the regular chase camera.
      const a=snap.player,b=snap.companion;
      if(wave.stageEye===undefined){
        const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),x=(a.x+b.x)/2,z=(a.z+b.z)/2;
        const mid={x,z};
        visualSurface??=createWalkSurface(manifest.layout.terrain);
        wave.stageEye=null;
        if(kiss){
          // Cameras do not need to stand on the navigation mesh. Check actual
          // loaded walls once before choosing a profile view for both faces.
          const parts=[...records.values()].filter(r=>r.status==='loaded'&&r.root).map(r=>r.root);
          const h=(a.y+b.y)/2;
          const aim=new THREE.Vector3(x,h+1.34,z);
          const ray=new THREE.Raycaster(),hits=[],line=new THREE.Vector3();
          function blocked(from,to){
            line.copy(to).sub(from);ray.far=line.length();ray.set(from,line.normalize());hits.length=0;
            ray.intersectObjects(parts,true,hits);
            return hits.some(hit=>{
              const m=Array.isArray(hit.object.material)?hit.object.material[hit.face?.materialIndex??0]:hit.object.material;
              return hit.object.visible&&m?.visible!==false&&!m?.transparent;
            });
          }
          outer: for(const radius of [2.28,1.95,1.62])for(const side of [1,-1]){
            const e={x:x+side*dz/d*radius,z:z-side*dx/d*radius};
            const eye=new THREE.Vector3(e.x,h+1.62,e.z);
            if(parts.length&&!blocked(aim,eye)&&!blocked(eye,aim)){wave.stageEye=e;break outer;}
          }
        }else for(const radius of [2.85,2.45,2.10])for(const side of [1,-1]){
          const e={x:x+side*dz/d*radius-dx/d*.25,z:z-side*dx/d*radius-dz/d*.25};
          if(!wave.stageEye&&visualSurface.clearLine(mid,e))wave.stageEye=e;
        }
      }
      if(wave.stageEye){
        residentCamera??=new THREE.PerspectiveCamera(49,1,.08,110);
        const kissClose=kiss?.lean??0;
        residentCamera.aspect=camera.aspect;
        residentCamera.fov=(camera.aspect<1.2?54:44)-4*kissClose;
        residentCamera.updateProjectionMatrix();
        const midX=(stagedPlayer.x+stagedBuddy.x)/2,midZ=(stagedPlayer.z+stagedBuddy.z)/2,height=(a.y+b.y)/2;
        const zoom=kissClose*.43;
        residentCamera.position.set(wave.stageEye.x+(midX-wave.stageEye.x)*zoom,height+(kiss?1.62:1.58),wave.stageEye.z+(midZ-wave.stageEye.z)*zoom);
        residentCamera.lookAt(midX,height+(kiss?1.10+.28*kissClose:.91),midZ);
        finalCamera=residentCamera;readingActor=null;
      }
    }
    if(drawWardrobe(snap))return;
    const visible=readingActor?.visible;
    if(readingActor)readingActor.visible=false;
    const soften=finalCamera===camera?oldStreet:null;
    try{
      soften?.beforeMainCamera(camera.position);
      // Normal draw only. Keeping the roots out of this traversal must not
      // change picking, streaming, shadows, or independently framed photos.
      sceneryCull?.hide(finalCamera,records.values());
      if(finalCamera!==camera)renderedDeskFocus=null;
      renderer.render(scene,finalCamera);
      if(mealPlay?.sip&&(roomFrame||finalCamera!==camera||!mealPlay.sip.rendered(camera)))cancelHomeMeal();
    }finally{
      sceneryCull?.restore();
      soften?.afterMainCamera();
      if(readingActor)readingActor.visible=visible;
    }
  }
  function orbit(dx,dy){if(Number.isFinite(dx)&&Number.isFinite(dy)){if(rainTableFocus)focusRainTable(false);if(expressionKind(greeting.current()?.kind))stopGreeting();swatchPreview(null);deskFocus=null;homeTicketUntil=0;wallPhotoFocus=false;teaFocus=null;eastFocus=null;southFocus=false;tableFocus=false;if(pairedEast)eastFramingSuppressed=true;if(pairedArcade)arcadeFramingSuppressed=true;cameraYaw+=dx;cameraPitch=Math.max(.1,Math.min(1.2,cameraPitch+dy));}}
  function zoom(delta){if(Number.isFinite(delta)){if(rainTableFocus)focusRainTable(false);if(expressionKind(greeting.current()?.kind))stopGreeting();swatchPreview(null);deskFocus=null;homeTicketUntil=0;wallPhotoFocus=false;teaFocus=null;eastFocus=null;southFocus=false;tableFocus=false;if(pairedEast)eastFramingSuppressed=true;if(pairedArcade)arcadeFramingSuppressed=true;cameraDistance=Math.max(2.8,Math.min(12,cameraDistance+delta));}}
  function inspectTeaFrame(){
    tableFocus=false;
    if(teaFocus){teaFocus=null;return false;}
    const actor=world.snapshot().player,r=tea&&records.get(tea.chunk);
    if(!r?.displayed||actor.moving||!insideTeaRoom(tea.interior,actor))return false;
    const pos=r.teaFrame.getWorldPosition(new THREE.Vector3());
    if(Math.hypot(pos.x-actor.x,pos.z-actor.z)>2.4)return false;
    teaFocus=pos;return true;
  }
  function leaveTeaFocus(){teaFocus=null;}
  function inspectDesk(slot,id){
    deskFocus=null;
    const shot=id&&hasDeskItem(slot,id)&&deskLook(world.snapshot(),slot);
    if(!ready||closed||!shot||
       (world.teaSeatStatus?.()?.kind??'idle')!=='idle'||mealPlay||handPhase!=='idle'||
       bedroomRest?.busy('player')||bedroomRest?.busy('companion'))return false;
    wallPhotoFocus=false;homeTicketUntil=0;deskFocus={slot,id,side:shot.side};return true;
  }
  function deskTouchTarget(){
    if(!deskFocus||renderedDeskFocus!==deskFocus||!['lantern','teaTray','cookbook','windowPlant'].includes(deskFocus.id)||closed||!ready||
       companionConversation||residentFocus(world.snapshot().player)||
       !hasDeskItem(deskFocus.slot,deskFocus.id)||!deskLook(world.snapshot(),deskFocus.slot,deskFocus.side)||
       (world.teaSeatStatus?.()?.kind??'idle')!=='idle'||mealPlay||handPhase!=='idle'||
       bedroomRest?.busy('player')||bedroomRest?.busy('companion'))return null;
    return deskFocus;
  }
  function showWallPhoto(open,site='study'){
    if(open)deskFocus=null;
    wallPhotoFocus=false;
    if(open===true&&Object.hasOwn(PHOTO_DISPLAY,site)&&hasWallPhoto(site)&&atPhotoDisplay(world.snapshot(),site)&&
      (world.teaSeatStatus?.()?.kind??'idle')==='idle'&&!mealPlay){
      homeTicketUntil=0;wallPhotoFocus=site;
      return true;
    }
    return false;
  }
  function showHomeTicket(displayed){
    if(displayed)deskFocus=null;
    homeTicketUntil=0;wallPhotoFocus=false;
    const p=world.snapshot().player,s=HOME.points.lamp;
    if(displayed===true&&manifest.layout.riverHome&&inHome(p)&&!p.moving&&p.target===null&&Math.hypot(p.x-s.x,p.z-s.z)<.55)
      homeTicketUntil=time+2.6;
  }
  // The draw loop needs individual flags, not the full HUD snapshot.
  const chunkLoaded=id=>records.get(id)?.status==="loaded";
  const loadedChunks=()=>{
    const loaded=[];
    for(const record of records.values())if(record.status==="loaded")loaded.push(record.id);
    return loaded;
  };
  const jogRigReady=()=>actors.get("player")?.jogRig===true&&actors.get("companion")?.jogRig===true;
  function status(){return {riverDuet:duet?.active()===true,duetRig:duetActors.every(role=>!!actors.get(role)?.duetPose),greeting:greeting.current()?.kind??null,comicMiss:greeting.missSerial(),swatchReady:!!swatch(),swatchSide,swatchDrawn,wallPhotoFocus:!!wallPhotoFocus,wallPhotoSite:wallPhotoFocus||null,deskFocus:deskFocus?.id??null,mealBusy:!!mealPlay&&!mealPlay.sip,mealReceipt,loungeSip:mealPlay?.sip?.status()??null,tofuSign:!!records.get(tofu?.chunk)?.tofuSign,ready,closed,drinkTableReady:!!getTable(),vendingSipReady:canCup()&&!!getTable()?.readyToSip&&!cupRun,drinkTableVisible:!!getTable()?.visible,drinkTableSlots:getTable()?.slots??[],drinkTableSlot:getTable()?.slot??null,drinkTableFocus:tableFocus,vendingReady:!!getVending(),vendingFocus,vendingCount:getVending()?.count()??0,vendingPicks:getVending()?.picks()??0,loading:active,loaded:loadedChunks(),errors:Object.fromEntries(errors),teaSeatOK:canSeat(),riverBenchOK:canRiverBench(),eastBenchOK:canEastBench(),homeSofaOK:canHomeSofa(),teaCupReady:canCup(),teaCupBusy:!!cupRun,eastBoards:eastNames(),eastFocus,southFixtures:southNames(),southFocus,teaCupPhase:!cupRun?"idle":cupRun.direction?"returning":cupRun.seconds<.82?"reaching":cupRun.seconds<1.86?"lifting":cupRun.seconds<2.34?"sipping":"placing",teaSeat:world.teaSeatStatus?.()??{kind:"idle",fold:0},teaFrameReady:!!records.get(tea?.chunk)?.teaFrame,teaPhotoVisible:!!records.get(tea?.chunk)?.displayed,teaFocus:!!teaFocus,handStatus:handPhase,handMode,playerLeadsHands:playerLeads,handPathBlocked:playerLeads&&world.pairStatus?.().blocked===true,handRigReady:canPose(),walkRigReady:canWalk(),jogRigReady:jogRigReady(),handGap,palmGap,walkOutcome};}
  function capturePhoto(frame,copy){
    if(closed||!ready||!frame||typeof copy!=="function")return null;
    if(frame.wardrobePortrait===true){
      if(!drawWardrobe(world.snapshot(),true,frame.wardrobeThumbnail===true))return null;
      const {calls,triangles}=renderer.info.render;
      return copy(renderer.domElement,{calls,triangles});
    }
    // For free framing use the actual live camera and pose. The paused
    // copy callback owns pixels before the next render; no actor is moved.
    if(frame.liveView===true){
      renderer.render(scene,camera);
      const {calls,triangles}=renderer.info.render;
      return copy(renderer.domElement,{calls,triangles});
    }
    const seatedSite=frame.seatSite||(frame.riverSeated?'river':null);
    if(seatedSite){
      const seat=world.teaSeatStatus?.();
      if(seat?.site!==seatedSite||seat.kind!=='seated'||seat.fold!==1||
         actors.size!==2||![...actors.values()].every(a=>a.seatAtRest))return null;
    }
    const shot=new THREE.PerspectiveCamera(photoLens(camera.aspect),camera.aspect,.10,110);
    shot.position.set(frame.eye.x,frame.eye.y,frame.eye.z);
    shot.lookAt(frame.aim.x,frame.aim.y,frame.aim.z);
    const poses=frame.stillLife?[]:[...actors.values()].map(a=>[a,a.root.rotation.y]);
    const restore=[];
    const stats={},oldContact=liveContact?.mesh.visible;
    if(liveContact)liveContact.mesh.visible=false;
    try{
      // Keep composed seated portraits as before, without importing an
      // in-progress conversation glance. Live photos keep the current pose.
      if(seatedSite)for(const [a] of poses)a.face?.restore();
      // Gaze at the lens only for this captured frame; do not rotate physics actors.
      if(handPhase==="idle"&&!seatedSite)for(const [a] of poses){
        const liveArm=a.standingArms?.active();
        if(liveArm)a.standingArms.clear();
        a.root.rotation.y=Math.atan2(frame.eye.x-a.root.position.x,frame.eye.z-a.root.position.z)+a.yawOffset;
        const finish=relaxForPhoto(THREE,a);
        restore.push(()=>{finish();if(liveArm)a.standingArms.apply(a.state,0);});
      }
      if(!frame.stillLife&&!hasShadows&&THREE.InstancedMesh&&THREE.Raycaster){
        photoContact??=createPhotoContact(THREE,scene);
        const meshes=[];
        const locations=poses.map(([a])=>a.root.position);
        for(const r of records.values()){
          if(r.status!=="loaded"||!r.root||!r.chunk||!locations.some(p=>
            p.x>=r.chunk.minX-.32&&p.x<=r.chunk.maxX+.32&&p.z>=r.chunk.minZ-.32&&p.z<=r.chunk.maxZ+.32))continue;
          r.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
        }
        photoContact.show(locations,meshes);
      }
      if(hasShadows)renderer.shadowMap.needsUpdate=true;
      if(frame.stillLife)withoutActors(()=>renderer.render(scene,shot));else renderer.render(scene,shot);
      const r=renderer.info.render;
      stats.calls=r.calls;stats.triangles=r.triangles;
      return copy(renderer.domElement,stats);
    }finally{
      photoContact?.hide();
      if(liveContact)liveContact.mesh.visible=oldContact;
      for(const [a,yaw] of poses)a.root.rotation.y=yaw;
      for(const reset of restore)reset();
      if(hasShadows)renderer.shadowMap.needsUpdate=true;
    }
  }
  function dispose(){
    cancelTeaCups();teaCups=null;
    if(closed)return;stopGreeting();stopDuet();releaseHands(true);cancelHomeMeal();closed=true;ready=false;
    for(const rec of records.values()){rec.swatch?.dispose();removeChunkRoot(rec);}
    closeMapImages(retainedDonor);retainedDonor=null;
    records.clear();arcadeDisplay?.dispose();liveContact?.dispose();photoContact?.dispose();photoContact=null;
    for(const a of actors.values()){a.mixer.stopAllAction();a.mixer.uncacheRoot(a.root);scene.remove(a.root);disposeTree(a.root);}
    actors.clear();
  }
  function inspectSign(eye,sign){
    const point=a=>a&&[a.x,a.y,a.z].every(Number.isFinite);
    glance=roomReady()&&point(eye)&&point(sign)&&Math.hypot(eye.x-sign.x,eye.z-sign.z)<4?{eye,sign}:null;
    return !!glance;
  }
  const metroRay=new THREE.Raycaster(),metroNdc=new THREE.Vector2();
  // Match the original hall billboards, not an invisible screen-space target.
  function pickMetroSign(clientX,clientY){
    const rec=records.get(hall);
    if(!glance||rec?.status!=='loaded'||!rec.root?.visible||
       ![clientX,clientY].every(Number.isFinite))return false;
    const r=renderer.domElement.getBoundingClientRect();
    if(r.width<=0||r.height<=0||clientX<r.left||clientX>r.right||clientY<r.top||clientY>r.bottom)return false;
    const {eye,sign}=glance;
    if(camera.position.distanceToSquared(new THREE.Vector3(eye.x,eye.y+1.87,eye.z))>1e-7)return false;
    const aim=camera.getWorldDirection(new THREE.Vector3());
    if(aim.dot(new THREE.Vector3(sign.x,sign.y,sign.z).sub(camera.position).normalize())<.9999)return false;
    const authored=manifest.appearance.metro,near=a=>Array.isArray(a)&&Math.hypot(a[0]-sign.x,a[1]-sign.y,a[2]-sign.z)<.01;
    const name=near(authored.playerSign)?'Object1284485002':near(authored.partnerSign)?'Object1284487001':null;
    if(!name)return false;
    metroRay.setFromCamera(metroNdc.set((clientX-r.left)*2/r.width-1,1-(clientY-r.top)*2/r.height),camera);
    const top=metroRay.intersectObject(rec.root,true).find(hit=>{
      for(let o=hit.object;o;o=o.parent)if(!o.visible)return false;
      return true;
    });
    const obj=top?.object;
    if(!obj)return false;
    // GLTFLoader may strip the dot from each Blender duplicate suffix.
    for(let o=obj;o&&o!==rec.root;o=o.parent)if(o.name.replace(/\./g,'')===name)return true;
    return false;
  }
  const roomReady=()=>!!hall&&records.get(hall)?.status==='loaded';
  const authoredPostcard=id=>{
    const rec=records.get(POSTCARD_CHUNK);
    return rec?.status==='loaded'?rec.postcards?.get(id)??null:null;
  };
  const parcelGrip=(role,target)=>actors.get(role)?.grip?.(target)===true;
  const flowerGrip=target=>!closed&&!document.hidden&&handPhase==='idle'&&world.teaSeatStatus().kind==='idle'&&
    !cupRun&&!mealPlay&&!wardrobeView&&!swatchSide&&!tableFocus&&!vendingFocus&&!duet?.active()&&!greeting.current()&&
    !bedroomRest?.busy('player')&&actors.get('player')?.grip?.(target,.008)===true;
  return {start,frame,resetFace,companionVisuals,playCompanionVisual,companionVoiceLevel,canCompanionVoiceLevel,beginDuet,stopDuet,duetTimeline:()=>duetClock,beginGreeting,stopGreeting,canGesture,closeKissReady:()=>!!prepareCloseKiss(world.snapshot()),authoredPostcard,flatStreetHeight,swatchPreview,swatchFrame,setRainTable,focusRainTable,rainTableDone:()=>rainTableDrawn,rainTableFocused:()=>rainTableFocus,rainTableReady:canRainTable,beginHomeMeal,cancelHomeMeal,beginLoungeSip,cancelLoungeSip,fitHomeBed,wardrobePreview,turnWardrobe,wardrobeDetail,playerHairStyles:()=>!!actors.get("player")?.hair,playerHairOptions:()=>actors.get("player")?.hair?.options()??[],setPlayerHair:id=>actors.get("player")?.hair?.select(id)===true,playerOutfits:()=>!!actors.get('player')?.outfit,setPlayerOutfit(id){
    const a=actors.get('player');if(a?.outfit?.(id)!==true)return false;
    a.brooch?.style(id);return true;
  },playerBrooch:()=>actors.get('player')?.brooch?.supported()===true,setPlayerBrooch:on=>actors.get('player')?.brooch?.set(on)===true,playerAccessories:()=>actors.get('player')?.accessories?.state()??{},setPlayerAccessory:(id,on)=>actors.get('player')?.accessories?.set(id,on)===true,setUniformColor:id=>actors.get("player")?.uniformColor?.(id)===true,setCasualColor:id=>actors.get("player")?.casualColor?.(id)===true,showHomeTicket,showWallPhoto,inspectDesk,deskTouchTarget,parcelGrip,flowerGrip,followCourseCompanion,setCompanionConversation,orbit,zoom,status,chunkLoaded,loadedChunks,viewReady:()=>ready,cupBusy:()=>!!cupRun,handState:()=>handPhase,playerHandsBusy:()=>!!greeting.current()||duet?.active()===true||!!(mealPlay?.mask&1),jogRigReady,setVending,inspectVending,pickVending,inspectDrinkTable,lookSouth,setSouthMask,setArcadeFocus,pickArcade,arcadeFocused:()=>arcadeFocus,setArcadeFrame:frame=>arcadeDisplay?.set(frame),inspectSign,pickMetroSign,inspectEast,beginTeaSeats,beginEastBench,beginRiverBench,beginHomeSofa,setTableTasting,beginTeaCups,beginVendingSip,pickOwnTeaDrink,cancelTeaCups,returnTeaCups,inspectTeaFrame,leaveTeaFocus,setTeaPicture,capturePhoto,nearbyHandWalk,beginHands,releaseHands,dispose};
}




