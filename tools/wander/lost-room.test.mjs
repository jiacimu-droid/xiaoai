import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {LOST,LOST_ORDER,LOST_KEY,lostLayout,insideLost,lostAt,canAskLostHelp,stillLostHelp,readLost,createLostRoom,saveLost,changeLoanUmbrella,readLoanUmbrella,LOAN_UMBRELLA_KEY,sharedUmbrellaCenter} from './lost-room.mjs';
import {buildLostRoom,buildLoanUmbrella} from './lost-room-scene.mjs';
import {HOME} from "./home-room.mjs";
import {readUmbrellaLocation,atUmbrellaHook} from "./lost-room.mjs";

const p=LOST.points,park=n=>({...n,node:n.id,target:null,moving:false});
const pair={player:park(p.player),companion:park(p.companion)};
const alone={...pair,companion:park(p.exitCompanion)};
const store=()=>{
 const m=new Map();
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
};
test('only the measured hall with verified walkable floor gets the additive wood enclosure',()=>{
 const x=138,z=17,step=.25,width=50,depth=46;
 const sample={x,z,step,width,depth,cm:Array(width*depth).fill(31)};
 const layout={nodes:[
  {id:LOST.anchors.west,x:138.125,y:.31,z:18.075},
  {id:LOST.anchors.street,x:140.575,y:.31,z:18.075},
  {id:LOST.anchors.east,x:143.025,y:.31,z:18.075}
 ],edges:[],chunks:[{id:'metro_hall',url:'models/metro-hall.glb'}],terrain:{walkable:[[138,144,17,23]],sampled:sample}};
 const config={layout,appearance:{metro:{chunk:'metro_hall'}}};
 const made=lostLayout(config);
 assert.ok(made.layout.lostRoom);
 assert.equal(made.layout.nodes.length,9);
 assert.equal(made.layout.edges.length,8);
 assert.equal(lostLayout(made),made);
 const changed={...config,layout:{...layout,terrain:{...layout.terrain,sampled:{...sample,cm:Array(width*depth).fill(60)}}}};
 assert.equal(lostLayout(changed),changed);
});
test('valid two-body positions and inspection are required before the cabinet accepts the right mark',()=>{
 const a=createLostRoom();
 assert(insideLost(pair.player));assert.equal(lostAt(pair),3);assert.equal(lostAt(alone),1);
 assert.equal(a.room('return',2,pair,true),false);
 assert.equal(a.room('inspect',null,pair,false),false);
 assert.ok(a.room('inspect',null,alone,true));
 assert.equal(a.room('lever',null,alone,true),false);
 assert.ok(a.room('lever',null,pair,true));
 assert.equal(a.room('return',0,pair,true),'wrong');assert.equal(a.status().slot,null);
 assert.ok(a.room('return',2,pair,true));
 for(let i=0;i<8;i++)a.tick(pair,true,.10);
 assert.equal(a.status().receipt,null);
 a.tick({...pair,companion:{...pair.companion,target:p.door.id}},true,.05);
 assert.equal(a.status().slot,null);assert.equal(a.status().open,false);
});
test('only the renderer-completed transaction advances, denied writes and repeated callbacks preserve prior work',()=>{
 const a=createLostRoom(),s=store();
 for(let i=0;i<3;i++){
  assert(a.room('inspect',null,pair,true));assert(a.room('lever',null,pair,true));assert(a.room('return',LOST_ORDER[i],pair,true));
  for(let j=0;j<16;j++)a.tick(pair,true,.10);
  const receipt=a.status().receipt;
  assert(receipt?.rendered);
  assert.equal(saveLost(s,receipt,alone,true),null);
  assert.throws(()=>saveLost({...s,setItem(){throw Error('quota');}},receipt,pair,true),/quota/);
  assert.equal(readLost(s.getItem(LOST_KEY)),i);
  assert.equal(saveLost(s,receipt,pair,true),i+1);
  assert.equal(saveLost(s,receipt,pair,true),null);
  assert(a.set(readLost(s.getItem(LOST_KEY))));
 }
 assert.equal(a.room('inspect',null,pair,true),false);
 assert.equal(readLost('{"version":1,"returned":4}'),null);
 const bad={getItem:()=>'{broken',setItem(){assert.fail('invalid save overwritten')}};
 assert.equal(saveLost(bad,{id:1,from:0,slot:2,rendered:true},pair,true),null);
});
test('the same physical umbrella stays on the correct hook and the room cannot show unloaded',()=>{
 const scene=new T.Scene(),props=buildLostRoom(T,scene),room=scene.children[0],umbrella=room.getObjectByName('Umbrella_0');
 const a=createLostRoom();props.frame(pair.player,a.status(),false);assert(!room.visible);
 props.frame(pair.player,a.status(),true);assert(room.visible&&umbrella.visible);
 assert.equal(room.getObjectByName('Umbrella_1').visible,false);
 a.room('inspect',null,pair,true);a.room('lever',null,pair,true);a.room('return',2,pair,true);
 for(let j=0;j<16;j++)a.tick(pair,true,.1);
 props.frame(pair.player,a.status(),true);const p1=umbrella.position.clone();
 a.set(1);props.frame(pair.player,a.status(),true);
 assert.ok(p1.distanceTo(umbrella.position)<1e-7);
 assert.equal(p1.x,LOST.shelves[2]);assert(room.getObjectByName('Umbrella_1').visible);
 props.dispose();assert.equal(scene.children.length,0);
});


test('the role can only be invited while both bodies are near the scene and the player is at the tray',()=>{
 assert(canAskLostHelp(alone));assert(stillLostHelp(alone,alone));
 assert(!canAskLostHelp({...alone,player:park(p.entry)}));
 assert(!canAskLostHelp({...alone,companion:{...alone.companion,y:1.2}}));
 assert(!canAskLostHelp({...alone,companion:{...alone.companion,x:180}}));
 assert(!stillLostHelp(alone,{...alone,companion:{...alone.companion,x:142.52+.2}}));
 assert(!stillLostHelp(alone,{...alone,companion:{...alone.companion,target:p.companion.id}}));
});

test('the station spare is lent only at the cleared real rack; returning leaves the three originals alone',()=>{
 const base=store(), storage={...base,removeItem:k=>base.setItem(k,null)};
 storage.setItem(LOST_KEY,'{"version":1,"returned":2}');
 assert.equal(changeLoanUmbrella(storage,pair,true,'borrow'),null);
 storage.setItem(LOST_KEY,'{"version":1,"returned":3}');
 assert.equal(changeLoanUmbrella(storage,{...pair,player:pair.companion},true,'borrow'),null);
 assert.equal(changeLoanUmbrella(storage,pair,false,'borrow'),null);
 assert.deepEqual(changeLoanUmbrella(storage,pair,true,'borrow'),{borrowed:true});
 assert.equal(readLoanUmbrella(storage.getItem(LOAN_UMBRELLA_KEY)),true);
 assert.equal(changeLoanUmbrella(storage,pair,true,'borrow'),null);
 assert.deepEqual(changeLoanUmbrella(storage,pair,true,'return'),{borrowed:false});
 assert.equal(readLoanUmbrella(storage.getItem(LOAN_UMBRELLA_KEY)),false);
 assert.equal(readLost(storage.getItem(LOST_KEY)),3);
});
test('the opened canopy is attached to the animated hand and covers only its local footprint',()=>{
 const scene=new T.Scene(),loan=buildLoanUmbrella(T,scene),player={x:1,y:.31,z:2};
 assert(!loan.frame(player,()=>false,.02));
 const hand=(_role,p)=>{p.set(1.32,1.05,2);return true;};
 assert(loan.frame(player,hand,.02));
 assert(loan.visible());
 assert(loan.dry({x:1,y:.31,z:2}));
 assert(!loan.dry({x:2,y:.31,z:2}));
 assert(!loan.dry({x:1,y:2.6,z:2}));
 loan.hide();assert(!loan.dry(player));loan.dispose();assert.equal(scene.children.length,0);
});

test('sharing centers the physical canopy on two separate bodies only on the same walkable surface',()=>{
 const player={x:0,y:.10,z:0},mate={x:.9,y:.13,z:0};
 const center=sharedUmbrellaCenter(player,mate,()=>true);
 assert.deepEqual(center,{x:.45,y:.13,z:0});
 assert.equal(sharedUmbrellaCenter(player,{...mate,x:1.1},()=>true),null);
 assert.equal(sharedUmbrellaCenter(player,{...mate,x:.2},()=>true),null);
 assert.equal(sharedUmbrellaCenter(player,{...mate,y:.34},()=>true),null);
 assert.equal(sharedUmbrellaCenter(player,mate,()=>false),null);
 const scene=new T.Scene(),loan=buildLoanUmbrella(T,scene);
 assert(loan.frame(player,(_r,h)=>{h.set(.24,.8,0);return true;},.03,center));
 assert(loan.dry(player)&&loan.dry(mate));
 assert(!loan.dry({x:1.14,y:.13,z:0}));
 assert(loan.frame(player,(_r,h)=>{h.set(.24,.8,0);return true;},.03));
 assert(!loan.dry(mate));
 loan.dispose();
});

test('a single spare can move from the station to the home hook and back without changing the lost-property record',()=>{
 const base=store(),storage={...base,removeItem:k=>base.setItem(k,null)};
 storage.setItem(LOST_KEY,'{"version":1,"returned":3}');
 const study={player:park(HOME.points.umbrella),companion:park(HOME.points.lamp)};
 assert(atUmbrellaHook(study));
 assert(!atUmbrellaHook({...study,player:{...study.player,moving:true}}));
 assert(!atUmbrellaHook({...study,player:{...study.player,x:HOME.west-.15}}));
 assert.equal(changeLoanUmbrella(storage,study,true,'hang'),null);
 assert(changeLoanUmbrella(storage,pair,true,'borrow'));
 assert.equal(changeLoanUmbrella(storage,study,false,'hang'),null);
 assert.equal(changeLoanUmbrella(storage,pair,true,'hang'),null);
 let state=changeLoanUmbrella(storage,study,true,'hang');
 assert.deepEqual(state,{borrowed:true,at:'home'});
 const saved=storage.getItem(LOAN_UMBRELLA_KEY);
 assert.equal(readUmbrellaLocation(saved),'home');
 assert.equal(readLoanUmbrella(saved),true);
 assert.equal(changeLoanUmbrella(storage,pair,true,'return'),null);
 assert.equal(changeLoanUmbrella(storage,pair,true,'borrow'),null);
 assert.equal(changeLoanUmbrella(storage,study,true,'hang'),null);
 const deny={...storage,setItem(){throw Error('quota');}};
 assert.throws(()=>changeLoanUmbrella(deny,study,true,'take'),/quota/);
 assert.equal(storage.getItem(LOAN_UMBRELLA_KEY),saved);
 assert(changeLoanUmbrella(storage,study,true,'take'));
 assert.equal(readUmbrellaLocation(storage.getItem(LOAN_UMBRELLA_KEY)),'carried');
 assert(changeLoanUmbrella(storage,pair,true,'return'));
 assert.equal(readUmbrellaLocation(storage.getItem(LOAN_UMBRELLA_KEY)),'counter');
 assert.equal(readLost(storage.getItem(LOST_KEY)),3);
});
test('hanging the spare draws its folded cloth at the hook, not an open canopy or rain shelter',()=>{
 const scene=new T.Scene(),loan=buildLoanUmbrella(T,scene);
 loan.park(HOME.umbrellaHook);
 const root=scene.getObjectByName('WestHallLoanUmbrella'),cloth=scene.getObjectByName('FoldedPublicLoanUmbrella');
 assert(root.visible&&cloth.visible);assert(!loan.visible());assert(!loan.dry({...HOME.umbrellaHook,y:.05}));
 assert.deepEqual(root.position.toArray(),[HOME.umbrellaHook.x,HOME.umbrellaHook.y,HOME.umbrellaHook.z]);
 assert(loan.frame({x:0,y:0,z:0},(_r,h)=>{h.set(.24,.8,0);return true;},.03));
 assert(!cloth.visible);assert(loan.visible());
 loan.dispose();assert.equal(scene.children.length,0);
});

test('only a visible cabinet close-up picks real shelf positions, never the tag or the gaps',()=>{
 const scene=new T.Scene(),props=buildLostRoom(T,scene);
 const a=createLostRoom(),camera=new T.PerspectiveCamera(52,568/320,.1,90);
 assert(a.room('inspect',null,pair,true));
 assert(a.room('lever',null,pair,true));
 const update=(ready,tagOnly)=>{
  props.frame(pair.player,a.status(),ready);
  props.lens(camera,pair,a.status(),tagOnly);
  camera.updateMatrixWorld();
 };
 const pick=(x,y,z)=>{
  const v=new T.Vector3(x,y,z).project(camera);
  return props.pickSlot(camera,v.x,v.y);
 };
 update(true,false);
 for(const [i,x] of LOST.shelves.entries()){
  assert.equal(pick(x,1.81,21.735),i);
  assert.equal(pick(x,1.04,21.735),i);
 }
 assert.equal(pick((LOST.shelves[0]+LOST.shelves[1])/2,1.81,21.735),null);
 assert.equal(pick(LOST.shelves[1],.44,21.735),null);
 assert.equal(props.pickSlot(camera,NaN,0),null);
 assert.equal(props.pickSlot(camera,1.01,0),null);
 update(true,true);assert.equal(pick(LOST.shelves[1],1.81,21.735),null);
 update(false,false);assert.equal(pick(LOST.shelves[1],1.81,21.735),null);
 props.dispose();
});

test('the same spare is visible on the counter, in a real palm, and on the hook; only the open canopy shelters',()=>{
 const scene=new T.Scene(),loan=buildLoanUmbrella(T,scene);
 const root=scene.getObjectByName('WestHallLoanUmbrella'),folded=root.getObjectByName('FoldedPublicLoanUmbrella');
 const hand=new T.Vector3(.27,.73,.11),player={x:0,y:0,z:0},grip=(role,v)=>{
  assert.equal(role,'player');v.copy(hand);return true;
 };
 loan.counter();
 assert.equal(loan.placement(),'counter');
 assert(!loan.visible());
 scene.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(folded,true);
 assert(box.min.x>140.33&&box.max.x<141.31&&box.min.y>=.745&&box.max.y<.90);
 assert(loan.carry(player,grip));
 assert.equal(loan.placement(),'hand');
 assert(root.localToWorld(new T.Vector3(0,.715,0)).distanceTo(hand)<1e-8);
 const tip=root.localToWorld(new T.Vector3(0,0,0));
 assert(tip.y>.05&&Math.hypot(tip.x,tip.z)>Math.hypot(hand.x,hand.z));
 hand.set(.25,.91,-.14);assert(loan.carry(player,grip));
 assert(root.localToWorld(new T.Vector3(0,.715,0)).distanceTo(hand)<1e-8);
 assert(!loan.dry(player));
 assert.equal(loan.carry(player,()=>false),false);
 assert.equal(loan.placement(),null);
 loan.park(HOME.umbrellaHook);assert.equal(loan.placement(),'hook');
 assert.equal(root.rotation.z,0);
 assert(loan.frame(player,grip,.033));assert.equal(loan.placement(),'open');assert(loan.dry(player));
 loan.hide();assert.equal(loan.placement(),null);
 loan.dispose();
});

test('the completed local umbrella story can post one card at the real notice mark',async()=>{
 const {UMBRELLA_STORY_KEY,UMBRELLA_CARD_KEY,umbrellaCardState,postUmbrellaCard}=await import('./umbrella-neighbors.mjs');
 const items=new Map([[LOST_KEY,'{"version":1,"returned":3}'],[UMBRELLA_STORY_KEY,'{"version":1,"step":2}']]);
 const storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
 const args={view:pair,foreground:true,ready:true};
 assert.equal(umbrellaCardState(storage),null);
 assert.equal(postUmbrellaCard(storage,args),false);
 items.set(UMBRELLA_STORY_KEY,'{"version":1,"step":3}');
 assert.equal(umbrellaCardState(storage),'ready');
 assert.equal(postUmbrellaCard(storage,{...args,foreground:false}),false);
 assert.equal(postUmbrellaCard(storage,{...args,ready:false}),false);
 assert.equal(postUmbrellaCard(storage,{...args,view:{...pair,player:park(p.entry)}}),false);
 assert.throws(()=>postUmbrellaCard({...storage,setItem(){throw Error('quota');}},args),/quota/);
 assert.equal(umbrellaCardState(storage),'ready');
 assert(postUmbrellaCard(storage,args));
 assert.equal(postUmbrellaCard(storage,args),false);
 assert.equal(umbrellaCardState(storage),'posted');
 assert.equal(items.get(UMBRELLA_CARD_KEY),'1');
 assert.equal(items.get(LOST_KEY),'{"version":1,"returned":3}');
 assert.equal(items.get(UMBRELLA_STORY_KEY),'{"version":1,"step":3}');
 assert.equal(umbrellaCardState({getItem:k=>k===UMBRELLA_CARD_KEY?'unexpected':storage.getItem(k)}),null);
});

test('the notice is a real one-sided textured prop that stays hidden until posted',()=>{
 const scene=new T.Scene(),ink={fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){}};
 const prop=buildLostRoom(T,scene,()=>({getContext:()=>ink})),h=createLostRoom(),camera=new T.PerspectiveCamera(49,568/320,.1,90);
 try{
  h.set(3);prop.frame(pair.player,h.status(),true);
  assert(!prop.cardLens(camera,pair));
  assert(prop.prepareCard());
  const paper=scene.getObjectByName('WestHallUmbrellaNotice');assert(paper.material.map.isCanvasTexture);
  assert(!paper.visible);assert.equal(paper.position.z,LOST.front+LOST.wall+.004);
  assert(prop.setCard(true));assert(prop.cardVisible());assert(prop.cardLens(camera,pair));
  camera.updateMatrixWorld();
  const center=paper.getWorldPosition(new T.Vector3()).project(camera);assert(Math.abs(center.x)<.001&&Math.abs(center.y)<.001);
  assert(!prop.cardLens(camera,{...pair,player:park(p.entry)}));
  prop.frame(pair.player,h.status(),false);assert(!prop.cardVisible());
 }finally{prop.dispose();}
 assert.equal(scene.children.length,0);
});
