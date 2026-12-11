import * as T from '../live2d/node_modules/three/build/three.module.js';
import {buildMall} from './mall-scene.mjs';
import {SHOP} from './corner-shop.mjs';
import {deskLook} from './desk-look.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasPlaces} from './route-atlas.mjs';
import {HOME} from './home-room.mjs';
import {MALL,MALL_ATELIER,mallLayout,mallCounter} from './mall.mjs';
import {ECONOMY_KEY,economyAction,gardenCanClip,gardenFlowerPlace,readEconomy} from './neighborhood-economy.mjs';
import {residentWalk} from './resident-follow.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

function saveStore(){
 const data=new Map();
 return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
}
const west={id:'river_west_2',x:-49.1,z:23,y:.05};
const other={...west,id:'other',z:25};
const river={riverWalk:true,nodes:[west,other],edges:[[other.id,west.id]],chunks:[],
 spawn:{player:west.id,companion:other.id},terrain:{walkable:[[-51,-42,13.25,32]]}};

test('the mall is a seamless branch of the walk graph with a door and three physical counters',()=>{
 assert.equal(mallLayout({...river,riverWalk:false}).mall,undefined);
 const layout=mallLayout(river),world=createWanderWorld(layout),ground=createWalkSurface(layout.terrain);
 assert.equal(layout.mall,true);
 assert.equal(mallLayout(layout),layout);
 assert.equal(ground.allowed(MALL.east-.1,19),false);
 assert.equal(ground.allowed(MALL.east-.1,23),true);
 for(const id of ['lobby','fashion','jewelry','home']){
  const route=world.routePreview('player',MALL[id].id);
  assert.ok(route.length>1);
  assert.ok(world.command('player',{type:'move',node:MALL[id].id,requireClear:true}));
  for(let n=0;n<300;n++)world.tick(.1);
  assert.equal(world.snapshot().player.node,MALL[id].id);
  if(id!=='lobby')assert.equal(mallCounter(world.snapshot().player),id);
 }
 const places=atlasPlaces(layout);
 const foyer=places.findIndex(place=>place.id===MALL.lobby.id);
 assert.ok(foyer>=0);
 for(const [i,id] of ['fashion','jewelry','home'].entries()){
  assert.deepEqual(places[foyer+1+i],{
   id:MALL[id].id,name:'百货 · '+MALL.counters[i].name+'柜台',
   description:places[foyer+1+i].description,point:MALL[id],resident:false,indoorParent:MALL.lobby.id,
  });
 }
 assert.equal(atlasPlaces({...layout,mall:false}).some(p=>p.indoorParent===MALL.lobby.id),false);
 assert.equal(world.routePreview('player','no-such-node'),null);
});

test('a delivery pays once and visiting a matching counter spends the same saved balance',()=>{
 const storage=saveStore();
 const act=(action,id,person,placement={})=>economyAction(storage,{action,id,person,...placement});
 assert.equal(readEconomy(storage).coins,0);
 assert.equal(act('deliver','swatches','xiaoyan'),null);
 assert.equal(act('accept','swatches','ximen'),null);
 assert.equal(act('accept','swatches','xiaohua').job,'swatches');
 assert.equal(act('accept','swatches','xiaohua'),null);
 assert.equal(act('deliver','swatches','xiaohua'),null);
 assert.equal(act('deliver','swatches','xiaoyan').coins,24);
 assert.equal(act('deliver','swatches','xiaoyan'),null);
 assert.equal(act('buy','lantern',null,{mallReady:true,player:MALL.home}),null);
 assert.equal(act('buy','vase',null,{mallReady:true,player:MALL.jewelry}),null);
 assert.equal(act('buy','vase',null,{mallReady:true,player:{...MALL.home,moving:true}}),null);
 assert.equal(act('buy','vase',null,{mallReady:true,player:MALL.home}).coins,6);
 assert.equal(act('buy','vase',null,{mallReady:true,player:MALL.home}),null);
 assert.equal(act('display','vase',null,{homeReady:true,player:MALL.home}),null);
 assert.equal(act('display','vase',null,{homeReady:true,player:HOME.points.lamp}).display,'vase');
 assert.deepEqual(readEconomy(storage),{version:1,coins:6,job:null,deliveries:1,owned:['vase'],display:'vase'});
 const original=storage.getItem(ECONOMY_KEY);
 assert.throws(()=>economyAction({...storage,setItem:()=>{throw Error('quota');}},{
  action:'display',id:null,player:HOME.points.lamp,homeReady:true
 }),/quota/);
 assert.equal(storage.getItem(ECONOMY_KEY),original);
});

test('invited residents follow a continuous trail and return to their original site when dismissed',()=>{
 const site={p:{x:0,y:0,z:0},meet:{x:1.2,y:0,z:0},yaw:Math.PI/2};
 const wall=createWalkSurface({walkable:[[-2,11,-4,5]],obstacles:[[4,5,-4,1]]});
 const walk=residentWalk(site,wall);
 const companion={x:0,z:3};
 const tick=(x,z,n)=>{for(let i=0;i<n;i++)walk.step({x,y:0,z},companion,.05);};
 tick(8,0,30);
 assert.equal(walk.read().position.x,0);
 for(const [x,z] of [[2,0],[3,0],[3,1],[3,2],[4,2],[5,2],[6,2],[7,2],[8,2]])tick(x,z,13);
 assert.ok(walk.read().position.x>5);
 assert.ok(wall.allowed(walk.read().position.x,walk.read().position.z));
 walk.dismiss();
 for(let n=0;n<220;n++)tick(8,2,1);
 assert.deepEqual(walk.read().position,site.p);
 assert.equal(walk.read().mode,null);
});

test('returning a commission is scoped to the recorded job, pays nothing, and leaves shopping and display intact',()=>{
 const storage=saveStore();
 const act=(action,id,person,more={})=>economyAction(storage,{action,id,person,...more});
 act('accept','swatches','xiaohua');
 act('deliver','swatches','xiaoyan');
 act('buy','vase',null,{mallReady:true,player:MALL.home});
 act('display','vase',null,{homeReady:true,player:HOME.points.lamp});
 const afterShopping=readEconomy(storage);
 act('accept','tickets','yeyan');
 const withTickets=storage.getItem(ECONOMY_KEY);
 assert.equal(act('return','swatches',null),null);
 assert.throws(()=>economyAction({...storage,setItem:()=>{throw Error('quota');}},{action:'return',id:'tickets'}),/quota/);
 assert.equal(storage.getItem(ECONOMY_KEY),withTickets);
 assert.deepEqual(act('return','tickets',null),afterShopping);
 assert.equal(act('return','tickets',null),null);
 assert.equal(act('deliver','tickets','xiaohua'),null);
 assert.equal(act('accept','battery','xiaoyan').job,'battery');
 assert.equal(act('return','tickets',null),null);
 assert.equal(act('deliver','battery','ximen').coins,34);
 assert.equal(readEconomy(storage).deliveries,2);
});

test('two distinct decorations can be placed or moved without duplicating items or disrupting the legacy left display',()=>{
 const storage=saveStore();
 const initial={version:1,coins:4,job:null,deliveries:2,owned:['vase','lantern','ribbon'],display:'vase'};
 storage.setItem(ECONOMY_KEY,JSON.stringify(initial));
 const put=(id,slot,player=HOME.points.lamp)=>economyAction(storage,{action:'display',id,slot,player,homeReady:true});
 assert.deepEqual(readEconomy(storage),initial);
 assert.equal(put('ribbon','right',MALL.home),null);
 assert.equal(put('missing','right'),null);
 assert.equal(put('lantern','center'),null);
 assert.deepEqual(put('lantern','right'),{...initial,displayRight:'lantern'});
 assert.deepEqual(put('vase','right'),{...initial,display:null,displayRight:'vase'});
 assert.deepEqual(put('lantern','left'),{...initial,display:'lantern',displayRight:'vase'});
 assert.deepEqual(put(null,'right'),{...initial,display:'lantern'});
 assert.equal(put(null,'right'),null);
 assert.equal(readEconomy(storage).coins,4);
 assert.deepEqual(readEconomy(storage).owned,initial.owned);
 const slots=Object.values(HOME.displaySpots);
 for(const p of slots){
  assert.ok(p.x-.185>=HOME.desk[0]&&p.x+.185<=HOME.desk[1]);
  assert.ok(p.z-HOME.displayStandDepth/2>=HOME.desk[2]&&p.z+HOME.displayStandDepth/2<=HOME.desk[3]);
  assert.ok(Math.abs(p.x-HOME.ticket.x)>.42);
 }
 assert.ok(Math.abs(slots[0].x-slots[1].x)>.37);
});


test('a placed night lamp has its own saved switch and keeps it when moved or put away',()=>{
 const storage=saveStore(),record={version:1,coins:4,job:null,deliveries:2,owned:['vase','lantern'],display:'vase'};
 storage.setItem(ECONOMY_KEY,JSON.stringify(record));
 const act=(action,more={})=>economyAction(storage,{action,id:'lantern',player:HOME.points.lamp,homeReady:true,...more});
 assert.equal(act('lanternPower'),null);
 act('display',{slot:'right'});
 const previous=storage.getItem(ECONOMY_KEY);
 assert.equal(act('lanternPower',{player:{...HOME.points.lamp,moving:true}}),null);
 assert.equal(act('lanternPower',{player:MALL.home}),null);
 assert.throws(()=>economyAction({...storage,setItem(){throw Error('quota');}},{
  action:'lanternPower',homeReady:true,player:HOME.points.lamp
 }),/quota/);
 assert.equal(storage.getItem(ECONOMY_KEY),previous);
 assert.deepEqual(act('lanternPower'),{...record,displayRight:'lantern',lanternOff:true});
 act('display',{slot:'left'});
 assert.equal(readEconomy(storage).lanternOff,true);
 act('display',{id:null,slot:'left'});
 assert.equal(act('lanternPower'),null);
 act('display',{slot:'right'});
 assert.equal(readEconomy(storage).lanternOff,true);
 assert.equal(Object.hasOwn(act('lanternPower'),'lanternOff'),false);
});


test('a desk detail lens requires a still player at the desk and avoids an occupied angle',()=>{
 const p={...HOME.points.lamp,moving:false,target:null};
 for(const slot of ['left','right']){
  const point=HOME.displaySpots[slot],preferred=deskLook({player:p},slot);
  assert.ok(preferred);
  assert.ok(preferred.eye[2]<HOME.desk[2]);
  assert.ok(inDeskBounds(preferred.aim,point));
  const other={x:preferred.eye[0]+preferred.side*.08,y:HOME.floor,z:preferred.eye[2]};
  const next=deskLook({player:p,companion:other},slot);
  assert.equal(next?.side,-preferred.side);
  assert.equal(deskLook({player:p,companion:other},slot,preferred.side),null);
  assert.equal(deskLook({player:{...p,moving:true}},slot),null);
  assert.equal(deskLook({player:{...p,target:HOME.points.branch.id}},slot),null);
 }
 assert.equal(deskLook({player:MALL.home},'left'),null);
 assert.equal(deskLook({player:p},'constructor'),null);
});
const inDeskBounds=([x,y,z],point)=>x===point.x&&z===point.z&&y>point.y;


test('the displayed station keepsake uses its own usable desk view',()=>{
 const player={...HOME.points.lamp,target:null,moving:false};
 const shot=deskLook({player},'ticket');
 assert.ok(shot);
 assert.deepEqual(shot.aim,[HOME.ticket.x,HOME.ticket.y+.155,HOME.ticket.z]);
 assert.notDeepEqual(shot.aim,deskLook({player},'right').aim);
 const crowded={x:shot.eye[0],y:HOME.floor,z:shot.eye[2]};
 assert.equal(deskLook({player,companion:crowded},'ticket',shot.side),null);
 assert.equal(deskLook({player:{...player,target:HOME.points.branch.id}},'ticket'),null);
});

test('tea service and cookbook buy, place, use, and recover without duplicating furniture',()=>{
 const storage=saveStore(),desk={homeReady:true,player:HOME.points.lamp},shop={mallReady:true,player:MALL.home};
 const run=(action,id,more={})=>economyAction(storage,{action,id,...more});
 const old={version:1,coins:40,job:null,deliveries:5,owned:['vase'],display:'vase'};
 storage.setItem(ECONOMY_KEY,JSON.stringify(old));
 assert.deepEqual(readEconomy(storage),old);
 assert.equal(run('buy','teaTray',{...shop,player:MALL.jewelry}),null);
 assert.equal(run('buy','teaTray',shop).coins,24);
 assert.equal(run('buy','cookbook',shop).coins,12);
 assert.equal(run('buy','cookbook',shop),null);
 assert.equal(run('teaTray','teaTray',desk),null);
 assert.equal(run('recipePage',1,desk),null);
 assert.equal(run('display','teaTray',desk).display,'teaTray');
 assert.equal(run('display','cookbook',{...desk,slot:'right'}).displayRight,'cookbook');
 assert.equal(run('teaTray','teaTray',{...desk,player:{...desk.player,moving:true}}),null);
 assert.equal(run('teaTray','teaTray',desk).teaFilled,true);
 assert.equal(run('recipePage',99,desk),null);
 assert.equal(run('recipePage',1,desk).recipePage,1);
 const stocked=readEconomy(storage);
 assert.deepEqual(stocked,{...old,coins:12,owned:['vase','teaTray','cookbook'],display:'teaTray',displayRight:'cookbook',teaFilled:true,recipePage:1});
 assert.throws(()=>economyAction({...storage,setItem(){throw Error('quota');}},{action:'recipePage',id:2,...desk}),/quota/);
 assert.deepEqual(readEconomy(storage),stocked);
 assert.equal(run('display','teaTray',{...desk,slot:'right'}).teaFilled,true);
 assert.equal(run('display','vase',{...desk,slot:'right'}).teaFilled,undefined);
 assert.equal(run('display','cookbook',desk).recipePage,1);
 assert.equal(run('recipePage',0,desk).recipePage,undefined);
 assert.equal(readEconomy(storage).deliveries,5);
});

test('original bottle charges once, its notes and orientation survive moving or storage',()=>{
 const old={version:1,coins:24,job:null,deliveries:3,owned:['vase'],display:'vase'};
 const map=new Map([[ECONOMY_KEY,JSON.stringify(old)]]),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const mall={player:{x:-68.2,y:.05,z:23,moving:false,target:null},mallReady:true};
 const desk={player:{x:-41.44,y:.05,z:11.49,moving:false,target:null},homeReady:true,bottleReady:true};
 const act=(action,id,ctx)=>economyAction(store,{action,id,...ctx});
 assert.equal(act('buy','streetBottle',mall),null);
 assert.deepEqual(readEconomy(store),old);
 assert.equal(act('buy','streetBottle',{...mall,bottleReady:true}).coins,12);
 assert.equal(act('buy','streetBottle',{...mall,bottleReady:true}),null);
 assert.equal(act('bottleNote','One',{...desk,bottleReady:false}),null);
 assert.equal(act('bottleNote','One',desk),null);
 assert.equal(act('display','streetBottle',{...desk,slot:'right'}).displayRight,'streetBottle');
 assert.equal(act('bottleNote',' x\ny ',desk),null);
 assert.equal(act('bottleNote','😀'.repeat(49),desk),null);
 assert.equal(act('bottleNote','在河边留了一句',desk).bottleNotes.length,1);
 assert.equal(act('bottleNote','在河边留了一句',desk),null);
 assert.deepEqual(act('bottleNote','等你有空再看',desk).bottleNotes,['在河边留了一句','等你有空再看']);
 assert.equal(act('bottleTurn',null,desk).bottleBack,true);
 assert.equal(act('display',null,{...desk,slot:'right'}).display,'vase');
 assert.equal(act('bottleNote','不能隔空写',desk),null);
 assert.deepEqual(readEconomy(store).bottleNotes,['在河边留了一句','等你有空再看']);
 assert.equal(act('display','streetBottle',{...desk,slot:'right'}).bottleBack,true);
});

test('bought moon brooch is an exclusive physical possession and equipping never costs extra',()=>{
 const store=saveStore(),desk={player:{...HOME.points.lamp,target:null,moving:false},homeReady:true};
 const shoulder={player:{...MALL.jewelry,target:null,moving:false},mallReady:true};
 const act=(action,id,place={})=>economyAction(store,{action,id,...place});
 store.setItem(ECONOMY_KEY,JSON.stringify({version:1,coins:40,job:null,deliveries:0,owned:[],display:null}));
 assert.equal(act('wearBrooch',true),null);
 assert.equal(act('buy','brooch',shoulder).coins,20);
 assert.equal(act('buy','brooch',shoulder),null);
 assert.equal(act('wearBrooch',true).wornBrooch,true);
 assert.equal(act('display','brooch',desk),null);
 assert.equal(readEconomy(store).coins,20);
 assert.equal(act('wearBrooch',false).wornBrooch,undefined);
 assert.equal(act('display','brooch',desk).display,'brooch');
 assert.equal(act('wearBrooch',true),null);
 const legacy=readEconomy(store);store.setItem(ECONOMY_KEY,JSON.stringify({...legacy,wornBrooch:true}));
 assert.equal(readEconomy(store).wornBrooch,undefined);
 assert.equal(readEconomy(store).display,'brooch');
});

test('the home counter sells one movable tea tray; each lounge cup is saved independently',async()=>{
 const {HOME_LOUNGE:L}=await import('./home-bedroom.mjs');
 const storage=saveStore(),seed={version:1,coins:40,job:null,deliveries:3,owned:['vase'],display:'vase'};
 storage.setItem(ECONOMY_KEY,JSON.stringify(seed));
 const still=p=>({...p,target:null,moving:false}),guest=still(L.points.companion),aisle=still(L.points.aisle);
 const act=(action,id,more={})=>economyAction(storage,{action,id,player:aisle,companion:guest,loungeReady:true,...more});
 assert.equal(act('loungeTea','sencha'),null);
 assert.equal(act('buy','teaTray',{mallReady:true,player:MALL.home}).coins,24);
 assert.equal(act('buy','teaTray',{mallReady:true,player:MALL.home}),null);
 assert.equal(act('display','teaTray',{homeReady:true,slot:'right',player:HOME.points.lamp}).displayRight,'teaTray');
 assert.equal(act('teaTray','teaTray',{homeReady:true,player:HOME.points.lamp}).teaFilled,true);
 const moved=act('loungeDisplay','teaTray');
 assert.equal(moved.displayRight,undefined);
 assert.equal(moved.teaFilled,undefined);
 assert.equal(moved.display,'vase');
 assert.equal(act('loungeTea','second'),null);
 assert.deepEqual(act('loungeTea','sencha').loungeTea,{kind:'sencha',cups:1});
 assert.equal(act('loungeTea','hojicha'),null);
 assert.equal(act('loungeTea','second',{player:HOME.points.lamp}),null);
 assert.deepEqual(readEconomy(storage).loungeTea,{kind:'sencha',cups:1});
 const tooFar=act('loungeTea','second',{companion:still(HOME.points.lamp)});
 assert.equal(tooFar.loungeTea.cups,2);
 assert.equal(tooFar.loungeTeaServed,undefined);
 assert.equal(act('loungeTea','clear').loungeTea,undefined);
 assert.equal(act('loungeTea','hojicha').loungeTea.cups,1);
 const both=act('loungeTea','second');
 assert.equal(both.loungeTeaServed,2);
 assert.equal(act('loungeTea','second'),null);
 assert.deepEqual(readEconomy(storage),both);
 const back=act('display','teaTray',{homeReady:true,slot:'right',player:HOME.points.lamp});
 assert.equal(back.loungeTea,undefined);
 assert.equal(back.displayLounge,undefined);
 assert.equal(back.loungeTeaServed,2);
 assert.deepEqual(back.owned,['vase','teaTray']);
});

test('the same physical tray moves, renders distinct cup counts and tint, and then restores desk behavior',async()=>{
 const {buildHomeRoom}=await import('./home-room-scene.mjs');
 const {LOUNGE_DISPLAY}=await import('./lounge-display.mjs');
 const {LOUNGE_TEAS}=await import('./neighborhood-economy.mjs');
 const T=await import('../live2d/node_modules/three/build/three.module.js');
 const room=buildHomeRoom(T,true),tray=room.group.getObjectByName('WanderDeskItem-teaTray');
 const a=tray.getObjectByName('WanderTeaSurface-0'),b=tray.getObjectByName('WanderTeaSurface-1');
 try{
  assert.equal(tray.visible,false);
  room.setKeepsake({lounge:'teaTray',loungeTea:{cups:1,color:LOUNGE_TEAS.sencha.color}});
  assert.equal(room.showsKeepsake('lounge','teaTray'),true);
  assert.equal(Math.abs(tray.position.x-LOUNGE_DISPLAY.x+HOME.displaySpots.left.x)<1e-8,true);
  assert.equal(a.visible,true);assert.equal(b.visible,false);
  assert.equal(a.material.color.getHex(),LOUNGE_TEAS.sencha.color);
  room.setKeepsake({lounge:'teaTray',loungeTea:{cups:2,color:LOUNGE_TEAS.hojicha.color}});
  assert.equal(a.visible&&b.visible,true);assert.equal(b.material.color.getHex(),LOUNGE_TEAS.hojicha.color);
  room.setKeepsake({left:'teaTray',teaFilled:true});
  assert.equal(room.showsKeepsake('lounge','teaTray'),false);
  assert.equal(room.showsKeepsake('left','teaTray'),true);
  assert.equal(a.visible&&b.visible,true);assert.equal(a.material.color.getHex(),0xb67432);
 }finally{room.dispose();}
});

const day=20408;
const current={version:1,coins:16,job:'swatches',deliveries:3,owned:['windowPlant','vase'],
 display:'vase',displayRight:'windowPlant',plantCare:{care:3,lastDay:day},
 flowerCut:{day,display:true,place:'carried'}};
const player={...SHOP.points.till,target:null,moving:false};
const options={action:'giftGardenFlowers',person:'xiaoyan',player,bouquetReady:true,shopGiftReady:true};
function local(initial=current){
 let raw=JSON.stringify(initial);
 return {getItem:k=>{assert.equal(k,ECONOMY_KEY);return raw;},
  setItem(k,v){assert.equal(k,ECONOMY_KEY);this.writes++;if(this.fail)throw Error('disk full');raw=v;},writes:0};
}
test('flower gift requires the carried cut, visible fixture, nearby store staff and stopped player',()=>{
 for(const bad of [{shopGiftReady:false},{bouquetReady:false},{person:'yeyan'},{player:{...player,moving:true}},
  {player:{...player,target:'next'}},{player:{...player,z:15}}]){
  const store=local();assert.equal(economyAction(store,{...options,...bad}),null);assert.equal(store.writes,0);
 }
 const store=local({...current,flowerCut:{day,display:true}});
 assert.equal(economyAction(store,options),null);assert.equal(store.writes,0);
});
test('gift consumes one carried cut atomically, keeps earlier state and permits a later home bloom',()=>{
 const store=local();store.fail=true;
 assert.throws(()=>economyAction(store,options),/disk full/);
 assert.deepEqual(readEconomy(store),current);
 store.fail=false;
 const given=economyAction(store,options),expected={...current,shopFlowerGift:day,flowerCut:{day,display:false}};
 assert.deepEqual(given,expected);assert.deepEqual(readEconomy(store),expected);
 assert.equal(gardenFlowerPlace(given),null);assert.equal(gardenCanClip(given,day),false);
 assert.equal(economyAction(store,options),null);assert.equal(store.writes,2);
 const later={...given,plantCare:{care:3,lastDay:day+1}};
 assert.equal(gardenCanClip(later,day+1),true);
 const regenerated={...later,flowerCut:{day:day+1,display:true,place:'carried'}};
 const refreshed=local(regenerated);
 assert.deepEqual(readEconomy(refreshed),regenerated);
 assert.equal(economyAction(refreshed,options),null);assert.equal(gardenFlowerPlace(readEconomy(refreshed)),'carried');
});


test('atelier ray picks the four rendered cloth meshes at the table and ceases on packing or leaving',()=>{
 const prior=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 let scene;
 try{scene=buildMall(T);}finally{
  if(prior===undefined)delete globalThis.document;else globalThis.document=prior;
 }
 const cam=new T.PerspectiveCamera(49,568/320,.10,135);
 cam.position.set(-78.20,2.88,28.30);cam.lookAt(-78.20,.90,27.16);cam.updateMatrixWorld();
 const hit=(x,y,z)=>{
  scene.group.updateMatrixWorld(true);
  const point=new T.Vector3(x,y,z).project(cam);
  return scene.pickCloth(cam,point.x,point.y);
 };
 try{
  const [left,right,front,back]=MALL_ATELIER.table,z=(front+back)/2;
  const xs=[0,1,2,3].map(i=>(left+right)/2-.83+i*.51);
  scene.frame(MALL_ATELIER.work);
  scene.setAtelierOrder({phase:'checked',selected:[]});
  assert.deepEqual(xs.map(x=>hit(x,.922,z)),['linen','moss','violet','rose']);
  assert.equal(hit(right-.02,.887,z),null);
  assert.equal(scene.pickCloth(cam,NaN,0),null);
  scene.setAtelierOrder({phase:'checked',selected:['moss']});
  assert.equal(hit(xs[1],.967,z+.17),'moss');
  assert.equal(hit(xs[1]-.10,.978,z+.33),'moss');
  scene.setAtelierOrder({phase:'ready',selected:['moss','linen']});
  assert.equal(hit(xs[1],.922,z),null);
  scene.setAtelierOrder({phase:'checked',selected:[]});
  scene.frame(MALL.lobby);
  assert.equal(hit(xs[0],.922,z),null);
 }finally{scene.dispose();}
});

test('one atelier parcel moves from table to available real grip to the merchant counter',()=>{
 const prior=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 let scene;
 try{scene=buildMall(T);}finally{
  if(prior===undefined)delete globalThis.document;else globalThis.document=prior;
 }
 try{
  const p={...MALL_ATELIER.work,yaw:.27},counter=MALL.counters.find(c=>c.id==='fashion');
  const parcel=scene.group.getObjectByName('AtelierClothParcel'),hand=new T.Vector3(p.x+.26,p.y+.82,p.z);
  const grip=target=>{target.copy(hand);return true;};
  const record={phase:'ready',selected:['moss','linen']};
  scene.frame(p);scene.setAtelierOrder({phase:'checked',selected:[]});
  scene.frameCloth(p,true,grip);assert.equal(parcel.visible,false);
  scene.setAtelierOrder(record);scene.frameCloth(p,true,grip);
  assert.equal(parcel.visible,true);assert.equal(parcel.position.y,.892);
  scene.frameCloth(p,false,null);assert.equal(parcel.visible,false);
  scene.frameCloth(p,false,grip);assert.equal(parcel.visible,true);
  scene.group.updateMatrixWorld(true);
  assert(parcel.localToWorld(new T.Vector3(0,.123,0)).distanceTo(hand)<1e-10);
  scene.frameCloth(p,false,v=>{v.set(p.x,p.y+3,p.z);return true;});
  assert.equal(parcel.visible,false);
  scene.frameCloth({...p,x:-44},false,grip);assert.equal(parcel.visible,false);
  scene.setAtelierOrder({...record,phase:'closed'});scene.frameCloth(p,false,grip);
  assert.equal(parcel.visible,false);
  scene.frame(MALL.fashion);scene.frameCloth(MALL.fashion,false,null);
  assert.equal(parcel.visible,true);assert.equal(parcel.position.x,counter.x+.92);
  assert.equal(parcel.position.y,1.023);
  scene.setAtelierOrder(null);scene.frameCloth(MALL.fashion,false,grip);
  assert.equal(parcel.visible,false);
 }finally{scene.dispose();}
});

test('touching a displayed plant waters that physical slot once, never a stale slot or an empty scene',()=>{
 const {flowerCut,...base}=current;
 const store=local({...base,plantCare:{care:1,lastDay:day}});
 const water={action:'waterPlant',today:day+1,expectedPlantSlot:'right',homeReady:true,plantReady:true,
  player:{x:-41.44,y:.05,z:11.49,target:null,moving:false}};
 assert.equal(economyAction(store,{...water,expectedPlantSlot:'left'}),null);
 assert.equal(economyAction(store,{...water,plantReady:false}),null);
 assert.equal(economyAction(store,{...water,player:{...water.player,moving:true}}),null);
 assert.equal(store.writes,0);
 assert.deepEqual(economyAction(store,water).plantCare,{care:2,lastDay:day+1});
 assert.equal(economyAction(store,water),null);
 assert.equal(store.writes,1);
 assert.deepEqual(readEconomy(store).plantCare,{care:2,lastDay:day+1});
 assert.deepEqual(economyAction(store,{...water,today:day+2}).plantCare,{care:3,lastDay:day+2});
 assert.equal(readEconomy(store).coins,base.coins);
});
