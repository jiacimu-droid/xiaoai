import {ARCADE_KEY,readArcade,createArcadePair,arcadeReceipt} from './arcade.mjs';
import {MEAL,beginMealRecord,finishMealRecord} from './home-meal.mjs';
import {withResidents} from './residents.mjs';
import {HOME} from './home-room.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {SHOP,readShop,changeShop,inShop,shopLayout,SHOP_KEY,shopHistory,shopBalance,cornerSampleShot,cornerShopOutsideEye,cornerShopSightClear,SHIFT_KEY,readShift,changeShift} from './corner-shop.mjs';
import {buildCornerShop} from './corner-shop-scene.mjs';
const z=SHOP.points;
const park=p=>({...p,target:null,moving:false});
const view=(p,c=z.guest)=>({player:park(p),companion:park(c)});
test('the shop only locks the display selection at the actual shelf and spends the in-game voucher once at the till',()=>{
 let raw=null;
 const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};
 const act=(op,where,partner,loaded=['new_street_surface'])=>changeShop(storage,{action:op,choice:'kelp',view:view(where,partner),chapter:4,ready:true,loaded});
 assert(!act('select',z.porch));assert(!act('select',z.aisle,z.guest,[]));
 assert.equal(act('select',z.aisle).stage,'selected');
 assert(!act('buy',z.till,z.porch));assert(!act('buy',z.aisle));
 assert.equal(act('buy',z.till).stage,'bag');assert(!act('buy',z.till));
 assert(!act('keep',z.till));assert.equal(act('keep',z.home).stage,'home');assert.equal(readShop(raw).choice,'kelp');
 assert(!act('keep',z.home));
});
test('failure neither moves the physical shop item nor spends a token',()=>{
 let raw='{"version":1,"choice":"salmon","stage":"selected"}';
 const ctx={action:'buy',view:view(z.till),chapter:4,ready:true,loaded:['new_street_surface']};
 const storage={getItem:()=>raw,setItem:()=>{throw Error('denied');}};
 assert.throws(()=>changeShop(storage,ctx),/denied/);assert.equal(readShop(raw).stage,'selected');
 const art=buildCornerShop(T);art.set(readShop(raw));art.frame(z.aisle);
 assert(!art.homeSnack.visible);assert(inShop(z.aisle));assert(!inShop(z.porch));
 art.set({version:1,choice:'salmon',stage:'home'});art.frame(z.home);
 assert(art.homeSnack.visible);
 assert.equal(art.homeSnack.children.filter(x=>x.visible).length,1);art.dispose();
});
test('the convenience shop approach leaves the actual nearby resident clear',()=>{
 const streetY=.1696;
 const p=(id,x,z)=>({id,x,y:streetY,z});
 const nodes=[p('n7',-2,0),p('n12',16,0),p('newstreet_18',56.56,13.44),
  p('newstreet_19',59.08,13.44),p('vending_wait',59.08,12.06),p('metro_mouth',122.488,9.8),
  HOME.points.lamp,HOME.points.companion];
 const [x,y,,s,v,m]=nodes;
 const defs=[
  ['xiaohua',x,-2.5,-2.4,-1.339,-1.94],
  ['xiaoyan',y,16.5,-2.4,17.661,-1.94],
  ['ximen',v,59.08,14.81,59.08,13.56],
  ['yeyan',m,122.488,12.8,123.726,12.64]
 ].map(([id,a,x,z,q,w])=>({id,anchor:a.id,url:'models/resident-'+id+'.glb',p:{x,z,y:streetY},meet:{x:q,z:w,y:streetY,yaw:Math.PI}}));
 const layout={spawn:{player:x.id,companion:y.id},riverHome:true,nodes,edges:[
  ['n7','n12'],['newstreet_18','newstreet_19'],[s.id,v.id]
 ],chunks:['center','east','new_street_facades','new_street_surface','new_street_vista'].map(id=>
  ({id,url:'models/'+id+'.glb',minX:-60,maxX:135,minZ:-10,maxZ:25})),
  terrain:{walkable:[[-60,135,-10,25]],obstacles:[]}};
 const market=shopLayout(layout);
 assert.equal(market.cornerShop,true);
 assert.equal(withResidents({layout:market,appearance:{residents:defs}}).residentPlan?.length,4,
  'the shape of the shop path must not delete the resident cast');
 assert.ok(market.edges.some(([a,b])=>a==='newstreet_18'&&b===SHOP.points.porch.id));
});
const parked=p=>({...p,node:p.id,target:null,moving:false});
const desk={player:parked(SHOP.points.home),companion:parked(MEAL.companion)};
const meal={player:parked(MEAL.player),companion:parked(MEAL.companion)};
const legacy={version:1,stage:'eaten',choice:'kelp',bites:3,shared:true};
const rawStore=row=>{
 const rows=new Map(row?[[SHOP_KEY,JSON.stringify(row)]]:[]);
 return {rows,getItem:key=>rows.get(key)??null,setItem:(key,data)=>rows.set(key,data)};
};
const checkout=(storage,action,choice,where)=>changeShop(storage,{action,choice,chapter:4,ready:true,
 loaded:['new_street_surface'],view:{player:parked(where),companion:parked(SHOP.points.guest)}});

function award(st){
 const board=createArcadePair(7);
 assert.equal(arcadeReceipt(st,readArcade(st.getItem(ARCADE_KEY)),board.snapshot()),null);
 for(let round=0;round<3;round++){
  const v=board.snapshot(),a=v.leftRow.findIndex(symbol=>v.rightRow.includes(symbol));
  board.press('left',a);board.press('right',v.rightRow.indexOf(v.leftRow[a]));board.advance();
 }
 return arcadeReceipt(st,readArcade(st.getItem(ARCADE_KEY)),board.snapshot());
}
test('legacy shared food remains in the journal while an actual full cabinet match earns the next meal',()=>{
 const st=rawStore(legacy),original=st.getItem(SHOP_KEY);
 for(let reload=0;reload<3;reload++){
  assert.equal(shopBalance(st),0);
  assert.equal(checkout(st,'select','salmon',SHOP.points.aisle),null);
  assert.equal(st.getItem(SHOP_KEY),original);
 }
 assert.equal(award(st).plays,1);assert.equal(shopBalance(st),1);
 const select=checkout(st,'select','salmon',SHOP.points.aisle);
 assert.deepEqual(shopHistory(select),{visits:1,brought:1,first:'kelp',sharedMeals:1,firstShared:'kelp',lastShared:'kelp'});
 const write=st.setItem;
 st.setItem=()=>{throw Error('disk denied');};
 assert.throws(()=>checkout(st,'buy',null,SHOP.points.till),/disk denied/);
 st.setItem=write;
 assert.equal(shopBalance(st),1);assert.equal(readShop(st.getItem(SHOP_KEY)).stage,'selected');
 const bag=checkout(st,'buy',null,SHOP.points.till);
 assert.equal(bag.visits,2);assert.equal(shopBalance(st),0);
 assert.equal(checkout(st,'buy',null,SHOP.points.till),null);
 assert.equal(checkout(st,'keep',null,SHOP.points.aisle),null);
 checkout(st,'keep',null,SHOP.points.home);
 const plate=beginMealRecord(st,desk,true);assert.equal(plate.brought,2);assert.equal(plate.lastShared,'kelp');
 // Same flavour/bites from an old purchase still cannot settle this one.
 assert.equal(finishMealRecord(st,meal,3,{mask:3,before:0,choice:'salmon',rendered:true,mealId:1},true),null);
 const done=finishMealRecord(st,meal,3,{mask:3,before:0,choice:'salmon',rendered:true,mealId:2},true);
 assert.equal(done.sharedMeals,2);assert.equal(done.firstShared,'kelp');assert.equal(done.lastShared,'salmon');assert.equal(done.first,'kelp');
 assert.equal(shopBalance(st),0);assert.equal(award(st).plays,2);assert.equal(shopBalance(st),1);
 assert.deepEqual(readShop(st.getItem(SHOP_KEY)),done);
});
test('new games get one welcome credit, never overwrite held food and reject unknown state',()=>{
 const st=rawStore();
 assert.equal(shopBalance(st),1);
 checkout(st,'select','kelp',SHOP.points.aisle);checkout(st,'buy',null,SHOP.points.till);
 assert.equal(shopBalance(st),0);assert.equal(award(st).plays,1);
 assert.equal(checkout(st,'select','salmon',SHOP.points.aisle),null);
 checkout(st,'keep',null,SHOP.points.home);beginMealRecord(st,desk,true);
 assert.equal(checkout(st,'select','salmon',SHOP.points.aisle),null);
 const s=st.getItem(SHOP_KEY);st.setItem(SHOP_KEY,s.replace('"visits":1','"visits":0'));
 assert.equal(shopBalance(st),null);assert.equal(checkout(st,'select','salmon',SHOP.points.aisle),null);
});

test('a one-time shift fills each real bay and only grants a voucher after an in-person handover',()=>{
 const st=rawStore(legacy),v=()=>shopBalance(st),before=st.getItem(SHOP_KEY);
 const doAt=(action,p,c,opts={})=>changeShift(st,{action,chapter:4,ready:true,
  loaded:['new_street_surface'],view:view(p,c),...opts});
 const scope=(role,choice)=>({role,choice});
 const a=scope('player','kelp'),b=scope('companion','salmon');
 assert.equal(v(),0);
 assert.equal(doAt('start',z.aisle,z.guest),null);
 assert.equal(doAt('start',z.till,z.guest,{loaded:[]}),null);
 assert.equal(doAt('start',z.till,z.porch).stock,0);
 assert.equal(doAt('stock',z.aisle,z.porch,a),null);
 assert.equal(doAt('stock',z.aisle,z.guest,scope('player','salmon')),null);
 assert.equal(doAt('stock',z.aisle,z.guest,a).stock,1);
 assert.equal(doAt('stock',z.aisle,z.guest,a),null);
 assert.equal(doAt('finish',z.till,z.guest),null);
 assert.equal(doAt('stock',z.aisle,z.guest,b).stock,3);
 assert.equal(v(),0);assert.equal(doAt('finish',z.aisle,z.guest),null);
 assert.equal(doAt('finish',z.till,z.porch),null);
 const raw=st.getItem(SHIFT_KEY),write=st.setItem;
 st.setItem=()=>{throw Error('denied');};
 assert.throws(()=>doAt('finish',z.till,z.guest),/denied/);
 assert.equal(st.getItem(SHIFT_KEY),raw);assert.equal(v(),0);
 st.setItem=write;
 assert.equal(doAt('finish',z.till,z.guest).stage,'done');
 assert.equal(doAt('finish',z.till,z.guest),null);
 assert.equal(doAt('start',z.till,z.guest),null);
 assert.equal(v(),1);assert.equal(st.getItem(SHOP_KEY),before);
 assert.equal(checkout(st,'select','salmon',z.aisle).choice,'salmon');
 assert.equal(checkout(st,'buy',null,z.till).stage,'bag');assert.equal(v(),0);
 assert.equal(readShift(st.getItem(SHIFT_KEY)).stage,'done');
 assert.equal(readShift('{"version":1,"stage":"done","stock":1}'),null);
});
test('placed goods are individually present in the warm wood and chilled 3D display bays',()=>{
 const art=buildCornerShop(T);
 const bay=art.group.getObjectByName('CornerShopShiftBays');
 assert.equal(bay.visible,false);
 const bins=[bay.getObjectByName('RestockedKelp'),bay.getObjectByName('RestockedSalmon')];
 const contents=()=>bins.map(b=>b.visible);
 art.setShift({stage:'sorting',stock:0});assert.equal(bay.visible,true);
 assert.deepEqual(contents(),[false,false]);
 art.setShift({stage:'sorting',stock:1});assert.deepEqual(contents(),[true,false]);
 art.setShift({stage:'done',stock:3});assert.deepEqual(contents(),[true,true]);
 assert.equal(bins[0].children.length,9);assert.equal(bins[1].children.length,9);
 art.dispose();
});

test('a shelf close-up has two distinct actionable real meshes, and never spends the voucher',()=>{
 const art=buildCornerShop(T),camera=new T.PerspectiveCamera(49,1.775,.09,100);
 const viewAtShelf=view(z.aisle,z.guest);
 const shot=cornerSampleShot(viewAtShelf);
 assert(shot);assert.equal(cornerSampleShot(view(z.porch)),null);
 assert.equal(cornerSampleShot({player:{...z.aisle,moving:true}}),null);
 assert.equal(cornerSampleShot(view(z.aisle,{x:56.95,y:.17,z:19.08})),null);
 const st=rawStore();
 try{
  art.frame(z.aisle);camera.position.set(...shot.eye);camera.lookAt(...shot.aim);camera.updateMatrixWorld();
  for(const [z0,flavor] of [[18.72,'kelp'],[19.42,'salmon']]){
   const point=new T.Vector3(56.197,1.064,z0).project(camera);
   const picked=art.pickSample(camera,point.x,point.y);
   assert.equal(picked,flavor);
   assert.equal(checkout(st,'select',picked,z.aisle).choice,flavor);
   assert.equal(shopBalance(st),1);
  }
  assert.equal(art.pickSample(camera,.98,.92),null);
  assert.equal(checkout(st,'buy',null,z.aisle),null);
  assert.equal(checkout(st,'buy',null,z.till).choice,'salmon');assert.equal(shopBalance(st),0);
 }finally{art.dispose();}
});

test('the paper takeaway follows only a compatible free palm, and the bought food is shown in just one place',()=>{
 const scene=new T.Scene(),art=buildCornerShop(T);
 art.setCarryScene(scene);scene.add(art.group,art.homeSnack);
 const player={...z.aisle,yaw:.4};
 const grip=target=>{target.set(player.x+.32,player.y+.80,player.z-.09);return true;};
 try{
  art.set({version:1,stage:'selected',choice:'kelp'});
  assert(!art.frameCarry(player,grip));assert.equal(scene.getObjectByName('CornerShopTakeaway'),undefined);
  art.set({version:1,stage:'bag',choice:'salmon'});
  assert(!art.frameCarry(player,null),'occupied or unsupported hand must not show a floating bag');
  assert(art.frameCarry(player,grip));
  const item=scene.getObjectByName('CornerShopTakeaway');
  assert(item?.visible);assert.equal(item.rotation.y,.4);assert(Math.abs(item.position.x-(player.x+.32))<1e-6);
  player.x+=.7;assert(art.frameCarry(player,grip));assert(Math.abs(item.position.x-(player.x+.32))<1e-6);
  assert.equal(art.homeSnack.visible,false);
  assert(!art.frameCarry(player,t=>{t.set(10000,10000,10000);return true;}));
  assert.equal(item.visible,false);
  assert(art.frameCarry(player,grip),'stowing does not consume the purchase');
  art.set({version:1,stage:'home',choice:'salmon'});
  assert.equal(item.visible,false);
  art.frame(z.home);assert.equal(art.homeSnack.visible,true);
  assert(!art.frameCarry(player,grip));
 }finally{art.dispose();}
 assert.equal(scene.getObjectByName('CornerShopTakeaway'),undefined);
});

test('porch camera preserves azimuth outside the storefront and below the sign when orbiting under it',()=>{
 const p=SHOP.points.porch,head=p.y+1.23;
 const original=[p.x,head+Math.sin(.43)*5.05,p.z+Math.cos(.43)*5.05];
 assert(!cornerShopSightClear(p,head,...original));
 const eye=cornerShopOutsideEye(p,head,...original);
 assert.equal(eye.x,p.x);
 assert(eye.z>p.z+1.5&&eye.z<SHOP.south&&cornerShopSightClear(p,head,eye.x,eye.y,eye.z));
 assert.equal(cornerShopOutsideEye(p,head,p.x,2.7,p.z-4),null);
 for(const x of [SHOP.west-.8,SHOP.east+.8]){
  assert(!cornerShopSightClear(p,head,x,3.0,16.55));
  const side=cornerShopOutsideEye(p,head,x,3.0,16.55);
  assert.deepEqual(side,{x,y:1.91,z:16.55});
  assert(cornerShopSightClear(p,head,side.x,side.y,side.z));
 }
 // A previous indoor eye is still invalid on the first outdoor frame.
 assert(!cornerShopSightClear(p,head,SHOP.points.till.x,2,SHOP.points.till.z));
});
