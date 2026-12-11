import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME,homeLayout} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE as L,bedroomLayout,readBedroom,cabinFurnitureBlocks,inHomeLounge} from './home-bedroom.mjs';
import {WINDOW} from './bedroom-window.mjs';
import {LOUNGE_LIGHT_KEY as key,LOUNGE_SWITCH,LOUNGE_ROCKER,nextLoungeLight,readLoungeLight,changeLoungeLight} from './lounge-light.mjs';
import {createHomeSight,homeSceneFacts} from './home-scene-facts.mjs';
import {BOOK_PAGES,BOOK_POINT,BOOK_STAND,LOUNGE_BOOK_KEY,readLoungeBook,changeLoungeBook,loungeBookLook} from './lounge-book.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

function floorplan(){
 const x=-51.25,z=7,width=51,depth=145,step=.25;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const a=x+i%width*step,b=z+Math.floor(i/width)*step;
  return (a>=-47.23&&a<=-44.73&&b>=7.25&&b<=13.25||a>=-50.75&&a<=-42.25&&b>=13.25&&b<=32)?5:null;
 });
 const landing={id:'river_landing',x:-45.98,y:.05,z:12},path={id:'river_path_1',x:-46.7,y:.05,z:16};
 return homeLayout({riverWalk:true,nodes:[landing,path],edges:[[landing.id,path.id]],spawn:{player:landing.id,companion:path.id},chunks:[],
  terrain:{walkable:[[-48,-44,8,14]],riverSurvey:{x,z,width,depth,step,cm}}});
}
const center=r=>({x:(r[0]+r[1])/2,y:L.floor,z:(r[2]+r[3])/2});

test('the widened bedroom retains its two beds, and the large lounge opens on actual collision floor',()=>{
 const old=floorplan(),l=bedroomLayout(old);
 assert.equal(l.riverHomeLounge,true);assert.equal(bedroomLayout(l),l);
 assert(L.east-L.west>6&&L.north-L.south>4.5);
 assert.equal(old.nodes.some(n=>n.id===L.points.rug.id),false);
 assert.equal(l.destinations.at(-1).id,L.points.rug.id);
 assert.equal(BEDROOM.points.furnish.id,'bedroom_furnish');
 assert.notEqual(WINDOW.stand.id,BEDROOM.points.furnish.id);
 for(const slot of ['south','north']){
  const g=createWalkSurface(l.terrain,(x,z)=>!cabinFurnitureBlocks(slot,x,z));
  assert(g.clearLine(BEDROOM.points.mid,BEDROOM.points.cross));
  assert(g.clearLine(BEDROOM.points.cross,L.points.door));
  assert(g.clearLine(L.points.door,L.points.entry));
  assert(g.clearLine(L.points.entry,L.points.rug));
  assert(g.clearLine(L.points.rug,L.points.player));
  for(const r of [BEDROOM.footSouth,BEDROOM.footNorth,L.sofa,L.table,L.bookcase]){
   const {x,z}=center(r);assert(!g.allowed(x,z),'furniture leaks its footprint');
  }
  assert(!g.allowed(-36.2,L.south),'partition should not turn into a doorway');
  assert(!g.allowed(L.east-.06,15.1),'not a new route into the water');
  assert(!g.allowed(L.west-.40,15.1),'not a shortcut in the embankment gap');
 }
});

test('two distinct avatars can actually enter, stand together and restore the original or new checkpoint',()=>{
 const l=bedroomLayout(floorplan()),opts={extraPermit:(x,z)=>!cabinFurnitureBlocks('north',x,z)};
 const w=createWanderWorld(l,opts);
 w.command('companion',{type:'wait'});
 const move=(role,node)=>{
  assert.equal(w.command(role,{type:'move',node:node.id}),true);
  for(let n=0;n<700;n++){
   w.tick(.037);const a=w.snapshot()[role];if(a.node===node.id&&!a.moving&&a.target===null)return;
  }
  assert.fail('move never reached '+node.id);
 };
 move('player',HOME.points.lamp);
 const oldSave=w.checkpoint();
 assert.equal(createWanderWorld(l,{...opts,savedCheckpoint:oldSave}).snapshot().player.node,HOME.points.lamp.id);
 move('companion',L.points.companion);move('player',L.points.player);
 const both=w.snapshot();
 assert(inHomeLounge(both.player)&&inHomeLounge(both.companion));
 assert(Math.hypot(both.player.x-both.companion.x,both.player.z-both.companion.z)>1.5);
 const restored=createWanderWorld(l,{...opts,savedCheckpoint:w.checkpoint()}).snapshot();
 assert.equal(restored.player.node,L.points.player.id);
 assert.equal(restored.companion.node,L.points.companion.id);
 assert.deepEqual(readBedroom('{"version":1,"cabinet":"north","rested":3,"ornament":true,"curtain":true}'),
  {version:1,cabinet:'north',rested:3,ornament:true,curtain:true});
 move('player',HOME.points.porch);
 assert(!inHomeLounge(w.snapshot().player));
});

test('real batched lounge meshes and cutaway are mounted, lit only inside, and disposed',()=>{
 const house=buildBedroom(T),root=new T.Scene();root.add(house.group);
 const g=root.getObjectByName('RiverHomeLounge'),r=g.getObjectByName('LoungeRoof'),u=g.getObjectByName('LoungeUpperShell');
 assert(g&&r&&u);
 const batches=[];let light;
 g.traverse(o=>{if(o.isInstancedMesh)batches.push(o);if(o.isPointLight)light=o;});
 assert(batches.length>8&&batches.length<30&&batches.some(x=>x.count>4));
 assert(light);house.frame(HOME.points.porch);
 assert(r.visible&&u.visible&&!light.visible);
 house.frame(L.points.rug);
 assert(!r.visible&&!u.visible&&light.visible);
 house.frame({x:80,z:80,y:.05});
 assert(!g.visible&&!light.visible);
 const disposed=new Set();
 for(const b of batches)b.geometry.addEventListener('dispose',()=>disposed.add(b.geometry));
 house.dispose();assert.equal(root.children.length,0);assert.equal(disposed.size,3);
});

const still=p=>({...p,target:null,moving:false});
function store(values={}){
 const m=new Map(Object.entries(values));
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
}

test('old homes keep warm light; only the real switch updates independently of other rooms',()=>{
 const room='wander-river-reading-room-v1',s=store({[room]:'valid unrelated old value'});
 assert.equal(readLoungeLight(s.getItem(key)).mode,'ambient');
 const companion=still(BEDROOM.points.companion);
 for(const player of [still(BEDROOM.points.cross),still(L.points.rug),
  {...still(LOUNGE_SWITCH),moving:true},{...still(LOUNGE_SWITCH),target:L.points.rug.id}]){
  assert.equal(changeLoungeLight(s,{mode:'reading',view:{player,companion},ready:true}),null);
 }
 const player=still(LOUNGE_SWITCH),view={player,companion};
 assert.equal(changeLoungeLight(s,{mode:'reading',view,ready:false}),null);
 assert.equal(changeLoungeLight(s,{mode:'constructor',view,ready:true}),null);
 assert.equal(changeLoungeLight(s,{mode:'ambient',view,ready:true}),null);
 assert.equal(s.getItem(key),null);
 const solo=changeLoungeLight(s,{mode:'reading',view,ready:true});
 assert.deepEqual(solo,{version:1,mode:'reading',shared:false});
 assert.deepEqual(readLoungeLight(s.getItem(key)),solo);
 assert.equal(s.getItem(room),'valid unrelated old value');
});

test('a real shared lighting change is remembered, not a click, dimming to off, or a companion still en route',()=>{
 const s=store(),player=still(LOUNGE_SWITCH);
 const companion=still(L.points.companion),view={player,companion};
 assert.equal(changeLoungeLight(s,{mode:'off',view,ready:true}).shared,false);
 const moving={player,companion:{...companion,moving:true}};
 assert.equal(changeLoungeLight(s,{mode:'reading',view:moving,ready:true}).shared,false);
 assert.deepEqual(changeLoungeLight(s,{mode:'ambient',view,ready:true}),{version:1,mode:'ambient',shared:true});
 assert.deepEqual(changeLoungeLight(s,{mode:'off',view,ready:true}),{version:1,mode:'off',shared:true});
 assert.deepEqual(readLoungeLight(s.getItem(key)),{version:1,mode:'off',shared:true});
 s.setItem(key,'{"version":2,"mode":"unknown","shared":false}');
 assert.equal(changeLoungeLight(s,{mode:'reading',view,ready:true}),null);
 assert.match(s.getItem(key),/"version":2/);
});

test('existing real pendant emits three distinct levels and a model cannot observe it through another room',()=>{
 const house=buildBedroom(T),lounge=house.group.getObjectByName('RiverHomeLounge');
 const pendant=lounge.getObjectByName('LoungePendant');
 const bulb=pendant.children.find(x=>x.isPointLight);
 const ready={bedroom:true,lounge:true};
 const player=still(LOUNGE_SWITCH),companion=still(L.points.companion),view={player,companion};
 const facts=v=>homeSceneFacts({view:v,ready,loungeLamp:house.loungeLampObservation(),
  clearRay:createHomeSight(T,[house.group])});
 try{
  house.frame(player);
  assert.equal(bulb.intensity,.9);
  assert.equal(bulb.visible,true);
  assert.match(facts(view),/柔和的暖光/);
  house.setLoungeLight('reading');
  assert.equal(bulb.intensity,2.2);
  assert.match(facts(view),/明亮的阅读档/);
  house.setLoungeLight('off');
  assert.equal(bulb.visible,false);
  assert.equal(bulb.intensity,0);
  assert.match(facts(view),/客厅吊灯关着/);
  assert.doesNotMatch(facts({player,companion:still(BEDROOM.points.companion)}),/客厅吊灯/);
  house.setLoungeLight('reading');house.frame(BEDROOM.points.player);
  assert.equal(bulb.visible,false,'no lamp lighting leaking into the bedroom');
  assert.equal(bulb.castShadow,false);
 }finally{house.dispose();}
});

test('the lounge book needs the actual side of the table and records no completion before the last page',()=>{
 const legacy='wander-river-lounge-light-v1',s=store({[legacy]:'unrelated lounge light'});
 const player=still(BOOK_STAND),companion=still(L.points.companion);
 const view={player,companion};
 const change=(action,from,v=view,ready=true)=>changeLoungeBook(s,{action,from,view:v,ready});
 assert.equal(readLoungeBook(s.getItem(LOUNGE_BOOK_KEY)).page,0);
 assert.equal(change('finish',0),null);
 assert.equal(change('next',0,{player:still(BEDROOM.points.player),companion}),null);
 assert.equal(change('next',0,{player:{...player,moving:true},companion}),null);
 assert.equal(change('next',0,view,false),null);
 assert.equal(change('next',0).page,1);
 assert.equal(change('next',0),null,'an old tab cannot skip a page');
 assert.deepEqual(readLoungeBook(s.getItem(LOUNGE_BOOK_KEY)),{version:1,page:1,finished:false});
 assert.equal(change('next',1).page,2);
 assert.equal(change('next',2),null);
 assert.equal(change('finish',2).finished,true);
 assert.equal(change('finish',2),null);
 assert.deepEqual(change('prev',2),{version:1,page:1,finished:true});
 assert.equal(s.getItem(legacy),'unrelated lounge light');
 s.setItem(LOUNGE_BOOK_KEY,'{"version":9,"page":2,"finished":false}');
 assert.equal(change('next',0),null);assert.match(s.getItem(LOUNGE_BOOK_KEY),/"version":9/);
});

test('a tabletop space opens the physical book, animates a page and restores its closed cover',()=>{
 const home=buildBedroom(T),book=home.loungeBook;
 const [x,y,z]=BOOK_POINT;
 assert(x>L.table[0]&&x<L.table[1]&&z>L.table[2]&&z<L.table[3]&&y>.58);
 const {eye,aim,side}=loungeBookLook({player:still(BOOK_STAND),companion:still(L.points.companion)});
 assert(inHomeLounge({x:eye[0],y:L.floor,z:eye[2]}));
 assert(aim[1]>.58);
 assert.equal(loungeBookLook({player:still(BEDROOM.points.player)}),null);
 const blocked={x:(aim[0]+eye[0])/2,y:L.floor,z:(aim[2]+eye[2])/2};
 assert.equal(loungeBookLook({player:still(BOOK_STAND),companion:blocked},side),null);
 const closed=book.group.getObjectByName('ClosedBookCover'),folio=book.group.getObjectByName('OpenBookPages'),leaf=book.group.getObjectByName('TurningBookPage');
 try{
  assert.equal(book.page,null);assert.equal(closed.visible,true);
  assert.equal(book.choose(BOOK_PAGES.length,0),false);
  assert.equal(book.choose(0,0),true);
  assert.equal(closed.visible,false);assert.equal(folio.visible,true);
  assert.equal(book.choose(1,100),true);
  book.frame(270);
  assert.equal(leaf.visible,true);
  assert(Math.abs(leaf.rotation.z-Math.PI/2)<.001);
  book.frame(500);assert.equal(leaf.visible,false);
  assert.equal(book.choose(null,600),true);assert.equal(closed.visible,true);
  assert.equal(folio.visible,false);
  home.frame(L.points.aisle);
  assert.deepEqual(home.loungeBookObservation(),BOOK_POINT);
  home.frame({x:100,y:.05,z:100});
  assert.equal(home.loungeBookObservation(),null);
 }finally{home.dispose();}
});

test('book river inlay requires the finished book, correct contiguous tiles and physical arrival',async()=>{
 const {readRiverPuzzle,changeRiverPuzzle,RIVER_PUZZLE_KEY}=await import('./lounge-book.mjs');
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const view={player:{...BOOK_STAND,moving:false,target:null}};
 const apply=(action,slot,tile,at=view)=>changeRiverPuzzle(storage,{action,slot,tile,view:at,ready:true});
 assert.equal(apply('place',0,'spring'),null);
 storage.setItem(LOUNGE_BOOK_KEY,JSON.stringify({version:1,page:2,finished:true}));
 assert.equal(apply('place',0,'spring',{player:{...view.player,moving:true}}),null);
 assert.equal(apply('place',0,'bad'),null);
 apply('place',0,'bridge');apply('place',1,'spring');
 assert.equal(apply('place',2,'spring'),null);
 apply('place',2,'mouth');
 assert.equal(apply('finish'),null);
 assert.deepEqual(readRiverPuzzle(storage.getItem(RIVER_PUZZLE_KEY)).slots,['bridge','spring','mouth']);
 apply('remove',0);apply('remove',1);apply('place',0,'spring');apply('place',1,'bridge');
 assert.equal(apply('finish').finished,true);
 assert.equal(apply('remove',0),null);
 storage.setItem(RIVER_PUZZLE_KEY,'{"version":2}');
 assert.equal(apply('place',0,'spring'),null);
 assert.equal(storage.getItem(RIVER_PUZZLE_KEY),'{"version":2}');
});

test('lounge river inlays move in the actual tray and close back into the existing book',()=>{
 const home=buildBedroom(T),book=home.loungeBook,find=name=>book.group.getObjectByName(name);
 const tray=find('RiverInlayTray'),spring=find('RiverTile_spring');
 assert.equal(tray.visible,false);
 assert.equal(book.choose(2,0),true);
 book.setPuzzle({slots:[null,null,null]});
 assert.equal(tray.visible,true);
 assert.equal(find('OpenBookPages').visible,false);
 const before=spring.position.clone();
 book.setPuzzle({slots:['spring',null,null]});
 assert.notDeepEqual(spring.position,before);
 assert.equal(book.choose(2,1),true);
 assert.equal(tray.visible,false);
 assert.equal(find('OpenBookPages').visible,true);
 book.choose(null,2);
 assert.equal(find('ClosedBookCover').visible,true);
 book.dispose();
});

test('reversing the river is a separate, physically present challenge with no early reward or overwritten first board',async()=>{
 const {RIVER_PUZZLE_KEY}=await import('./lounge-book.mjs');
 const {RETURN_RIVER_KEY,isRiverTurned,readReturnRiver,changeReturnRiver,returnRiverSolved}=await import('./lounge-return-puzzle.mjs');
 const items=new Map(),storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
 const view={player:{...BOOK_STAND,moving:false,target:null}};
 const go=(action,slot,tile,extra={})=>changeReturnRiver(storage,{action,slot,tile,view,ready:true,...extra});
 assert.equal(go('place',0,'mouth'),null);
 items.set(LOUNGE_BOOK_KEY,'{"version":1,"page":2,"finished":true}');
 assert.equal(go('place',0,'mouth'),null);
 const original=JSON.stringify({version:1,slots:['spring','bridge','mouth'],finished:true});
 items.set(RIVER_PUZZLE_KEY,original);
 assert.equal(go('place',0,'mouth',{view:{player:{...BOOK_STAND,x:BOOK_STAND.x-2,moving:false,target:null}}}),null);
 assert.equal(go('turn',0),null);
 assert.equal(go('place',0,'mouth').slots[0],'mouth');
 assert.equal(go('place',1,'mouth'),null);
 go('place',1,'bridge');go('place',2,'spring');
 assert.equal(go('finish'),null);
 const first=go('turn',0);assert(isRiverTurned(first,'mouth'));
 assert.deepEqual(readReturnRiver(items.get(RETURN_RIVER_KEY)),first);
 assert.equal(go('finish'),null);
 assert.throws(()=>changeReturnRiver({...storage,setItem(){throw Error('quota');}},{action:'turn',slot:2,view,ready:true}),/quota/);
 assert.deepEqual(readReturnRiver(items.get(RETURN_RIVER_KEY)),first);
 const flipped=go('turn',2);
 assert(returnRiverSolved(flipped),'the symmetric bridge does not require a gratuitous half-turn');
 const both=go('turn',1);assert(returnRiverSolved(both));
 const spare=go('remove',1);assert(!isRiverTurned(spare,'bridge'));assert(!returnRiverSolved(spare));
 go('place',1,'bridge');
 assert(go('finish').finished);
 assert.equal(go('turn',0),null);
 assert.equal(items.get(RIVER_PUZZLE_KEY),original);
 assert.equal(readReturnRiver('{"version":1,"slots":[null,null,null],"turned":2,"finished":false}'),null);
 assert.equal(readReturnRiver('{"version":1,"slots":["mouth","bridge","spring"],"turned":0,"finished":true}'),null);
});

test('a half-turn changes the original 3D tile and leaves the earlier river board upright',()=>{
 const bedroom=buildBedroom(T),book=bedroom.loungeBook;
 try{
  assert(book.choose(2,1));
  const mouth=bedroom.group.getObjectByName('RiverTile_mouth');
  const bridge=bedroom.group.getObjectByName('RiverTile_bridge');
  book.setPuzzle({slots:['mouth','bridge','spring'],turned:5});
  assert.equal(mouth.rotation.y,Math.PI);assert.equal(bridge.rotation.y,0);
  const z=mouth.position.z;
  book.setPuzzle({slots:['spring','bridge','mouth']});
  assert.equal(mouth.rotation.y,0);assert.notEqual(mouth.position.z,z);
 }finally{bedroom.dispose();}
});

test('the wall rocker is an actual pickable fixture, not a broad tap zone or a click through the wall',()=>{
 const house=buildBedroom(T),camera=new T.PerspectiveCamera(49,568/320,.1,135);
 const pad=still(LOUNGE_SWITCH);
 const aim=new T.Vector3(...LOUNGE_ROCKER.point);
 try{
  house.frame(pad);
  house.group.updateMatrixWorld(true);
  camera.position.set(...LOUNGE_ROCKER.eye);
  camera.lookAt(aim);camera.updateMatrixWorld(true);
  assert.equal(house.pickLoungeSwitch(camera,0,0),true);
  assert.equal(house.pickLoungeSwitch(camera,.34,.37),false);
  camera.position.set(aim.x,1.34,L.south-.8);
  camera.lookAt(aim);camera.updateMatrixWorld(true);
  assert.equal(house.pickLoungeSwitch(camera,0,0),false);
  assert.equal(house.pickLoungeSwitch(camera,NaN,0),false);
  const s=store(),view={player:pad,companion:still(L.points.companion)};
  for(const mode of ['reading','off','ambient']){
   const old=readLoungeLight(s.getItem(key));
   assert.equal(nextLoungeLight(old.mode),mode);
   const rec=changeLoungeLight(s,{mode,view,ready:true});
   house.setLoungeLight(rec.mode);
   assert.equal(house.loungeLampObservation().mode,mode);
   assert.equal(rec.shared,true);
  }
  assert.equal(nextLoungeLight('constructor'),null);
 }finally{house.dispose();}
});

test('3D tray hits the actual loose piece and shaped slot, but not when covered or closed',()=>{
 const home=buildBedroom(T),book=home.loungeBook,find=n=>book.group.getObjectByName(n);
 const tray=find('RiverInlayTray'),spring=find('RiverTile_spring'),ray=new T.Raycaster();
 const tap=(o,root=tray)=>{
  home.group.updateMatrixWorld(true);
  const pos=o.getWorldPosition(new T.Vector3());
  ray.set(pos.add(new T.Vector3(0,.35,0)),new T.Vector3(0,-1,0));
  return book.hitPiece(ray,root);
 };
 try{
  assert.equal(tap(spring),null);
  book.choose(2,0);book.setPuzzle({slots:[null,null,null]});
  assert.deepEqual(tap(spring),{id:'spring'});
  assert.deepEqual(tap(tray.children[2]),{slot:0});
  book.selectPiece('spring');assert(spring.position.y>.043);
  book.setPuzzle({slots:[null,'spring',null]});
  assert.deepEqual(tap(spring),{slot:1});
  book.selectPiece('spring');assert.equal(spring.position.y,.043);
  const touchPoint=spring.getWorldPosition(new T.Vector3());
  const cover=new T.Mesh(new T.BoxGeometry(.06,.01,.06),new T.MeshBasicMaterial());
  home.group.add(cover);cover.position.copy(home.group.worldToLocal(touchPoint.add(new T.Vector3(0,.15,0))));
  assert.equal(tap(spring,home.group),null);
  cover.removeFromParent();cover.geometry.dispose();cover.material.dispose();
  book.choose(null,3);assert.equal(tap(spring),null);
 }finally{home.dispose();}
});
