import test from 'node:test';
import assert from 'node:assert/strict';
import {redeemStamp,stopState,stopPlan,parseStopRecord,STOP_KEY} from './street-stop.mjs';
import {roleOptions} from './role-bridge.mjs';
const manifest={
 appearance:{stops:[{id:'vending_stop',x:2,z:1,playerNode:'my',partnerNode:'other'}]},
 layout:{nodes:[{id:'my',x:1,z:2},{id:'other',x:3,z:2}],
 chunks:[{id:'vending_stop',url:'models/vending-street.glb',minX:1.5,maxX:2.5,minZ:.5,maxZ:1.5}],
 terrain:{walkable:[[0,5,0,4]],obstacles:[[1.5,2.5,.5,1.5]]}}
};
const snapshot={player:{x:1,z:2,target:null,moving:false},companion:{x:3,z:2,target:null,moving:false}};
const plan=stopPlan(manifest);
const ready={snapshot,plan,photo:true,chapter:4,loaded:['vending_stop'],myDrink:'yuzu',friendDrink:'peach'};
function store(){
 const state=new Map();
 return {getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,v)};
}
test('vending requires a real, collision-safe stand with two distinct valid marks',()=>{
 assert.ok(plan);
 assert.equal(stopPlan({...manifest,appearance:{}}),null);
 assert.equal(stopPlan({...manifest,layout:{...manifest.layout,chunks:[]}}),null);
 assert.equal(stopPlan({...manifest,layout:{...manifest.layout,terrain:{walkable:[[0,5,0,4]],obstacles:[]}}}),null);
 assert.equal(stopPlan({...manifest,appearance:{stops:[{...manifest.appearance.stops[0],partnerNode:'my'}]}}),null);
});
test('two stopped actors, the chapter, an actual stamp & loaded machine are all required',()=>{
 assert.equal(stopState(plan,snapshot,ready).canTrade,true);
 for(const edit of [
  {photo:false},{chapter:3},{loaded:[]},{myDrink:'wallet'},{friendDrink:'credit-card'},
  {snapshot:{...snapshot,companion:{...snapshot.companion,target:'somewhere'}}},
  {snapshot:{...snapshot,player:{...snapshot.player,moving:true}}},
 ]){
  const storage=store();
  assert.notEqual(redeemStamp({...ready,...edit,storage}).status,'redeemed');
  assert.equal(storage.getItem(STOP_KEY),null);
 }
});
test('a single persisted receipt represents both drinks and the used stamp',()=>{
 const storage=store();
 const result=redeemStamp({...ready,storage});
 assert.equal(result.status,'redeemed');
 assert.deepEqual(parseStopRecord(storage.getItem(STOP_KEY)),result.record);
 const duplicate=redeemStamp({...ready,storage,myDrink:'oolong'});
 assert.equal(duplicate.status,'recorded');
 assert.equal(duplicate.record.myDrink,'yuzu');
 assert.equal(stopState(plan,snapshot,{...ready,record:result.record}).canTrade,false);
});
test('storage failure cannot take the stamp or make a receipt appear',()=>{
 const badStore={getItem:()=>null,setItem:()=>{throw Error('disk full');}};
 assert.throws(()=>redeemStamp({...ready,storage:badStore}),/disk full/);
 assert.equal(stopState(plan,snapshot,ready).hasStamp,true);
 assert.equal(parseStopRecord('{"version":1,"location":"vending_stop","myDrink":"fake","friendDrink":"peach"}'),null);
 const offer=roleOptions(2,manifest.layout.nodes,[],4,plan.partner.id);
 assert.equal(offer.find(x=>x.id==='street').node,plan.partner.id);
});

test('the actual pickup path survives partial collection, cannot reissue the stamp, and never silently converts a v1 receipt',async()=>{
 const {collectDrink}=await import('./street-stop.mjs');
 const storage=store(),context={...ready,storage,pickupReady:true};
 const legacy=redeemStamp({...context,pickup:false});
 assert.equal(collectDrink({...context,role:'player'}).status,'blocked');
 assert.equal(redeemStamp({...context,pickup:true}).record.version,1);
 assert.deepEqual(parseStopRecord(storage.getItem(STOP_KEY)),legacy.record);
 const fresh=store();
 const pending=redeemStamp({...context,storage:fresh,pickup:true}).record;
 assert.equal(pending.picked,0);
 assert.equal(collectDrink({...context,storage:fresh,pickupReady:false,role:'player'}).status,'blocked');
 assert.equal(collectDrink({...context,storage:fresh,role:'player',loaded:[]}).status,'blocked');
 assert.equal(collectDrink({...context,storage:fresh,role:'player',snapshot:{...snapshot,player:{...snapshot.player,moving:true}}}).status,'blocked');
 assert.equal(collectDrink({...context,storage:fresh,role:'buyer'}).status,'blocked');
 const first=collectDrink({...context,storage:fresh,role:'player'});
 assert.equal(first.record.picked,1);
 assert.equal(collectDrink({...context,storage:fresh,role:'player'}).status,'recorded');
 assert.equal(redeemStamp({...context,storage:fresh,pickup:true}).record.picked,1);
 const broken={getItem:fresh.getItem,setItem(){throw Error('no space');}};
 assert.throws(()=>collectDrink({...context,storage:broken,role:'companion'}),/no space/);
 assert.equal(parseStopRecord(fresh.getItem(STOP_KEY)).picked,1);
 assert.equal(collectDrink({...context,storage:fresh,role:'companion',photo:false}).record.picked,3);
 assert.equal(parseStopRecord(fresh.getItem(STOP_KEY).replace('"picked":3','"picked":4')),null);
});

test('two separate cans appear on the calibrated cabinet, only targetable once staged, never on an unknown model',async()=>{
 const T=await import('../live2d/node_modules/three/build/three.module.js'),{vendingItems}=await import('./vending-items.mjs');
 const root=new T.Group(),machine=new T.Group();machine.name='Box580';root.add(machine);
 const glass=new T.Mesh(new T.BoxGeometry(.636,.1842,.0734),new T.MeshBasicMaterial());
 glass.material.name='Street_M_plastic_seethrough';glass.position.set(57.6686,.86535,10.2237);machine.add(glass);
 root.updateMatrixWorld(true);
 const stop={x:57.75,z:10.02};
 assert.equal(vendingItems(T,root,{...stop,x:stop.x+1}),null);
 let cabinet=vendingItems(T,root,stop);assert.ok(cabinet);
 const r={version:2,location:'vending_stop',myDrink:'yuzu',friendDrink:'peach',picked:0};
 cabinet.set(r);assert.equal(cabinet.count(),2);
 cabinet.frame(.2);assert.equal(cabinet.picks(),0);
 cabinet.frame(.22);assert.equal(cabinet.picks(),1);
 cabinet.frame(.35);assert.equal(cabinet.picks(),3);
 const camera=new T.PerspectiveCamera(45,568/320,.1,90);cabinet.aim(camera);
 camera.updateMatrixWorld(true);root.updateMatrixWorld(true);
 const rect={left:0,right:568,width:568,top:0,bottom:320,height:320};
 const [pocket]=root.children.filter(o=>o.name==='WanderVendingPickup');
 const [left,right]=pocket.children.filter(o=>o.isGroup);
 const ui=group=>{const pt=group.getWorldPosition(new T.Vector3());pt.y+=.069;pt.project(camera);return [(1+pt.x)*284,(1-pt.y)*160];};
 assert.equal(cabinet.pick(camera,rect,...ui(left)),'player');
 assert.equal(cabinet.pick(camera,rect,...ui(right)),'companion');
 assert.equal(cabinet.pick(camera,rect,0,0),null);
 cabinet.set({...r,picked:1});assert.equal(cabinet.count(),1);
 assert.equal(cabinet.pick(camera,rect,...ui(left)),null);
 cabinet.set({...r,picked:3});assert.equal(cabinet.count(),0);
 assert.equal(pocket.getObjectByName('WanderPickupLip').visible,false);
});

test('a placement moves the same two collected drinks, requires the real table and standing spot, and is reversible',async()=>{
 const {setDrinksOnTable}=await import('./street-stop.mjs');
 const storage=store(),original={version:2,location:'vending_stop',myDrink:'yuzu',friendDrink:'peach',picked:3};
 storage.setItem(STOP_KEY,JSON.stringify({...original,picked:1,table:true}));
 assert.equal(parseStopRecord(storage.getItem(STOP_KEY)).table,undefined);
 const base={storage,plan:{chunk:'tea_room',interior:[0,5,0,5],player:{x:1,z:2},partner:{x:4,z:4}},
  view:snapshot,chapter:4,loaded:['tea_room'],tableReady:true,place:true};
 assert.equal(setDrinksOnTable(base).status,'blocked');
 storage.setItem(STOP_KEY,JSON.stringify(original));
 for(const mismatch of [{chapter:3},{tableReady:false},{loaded:[]},
   {view:{...snapshot,player:{...snapshot.player,target:'teashop'}}},{view:{...snapshot,player:{...snapshot.player,x:3}}}])
   assert.equal(setDrinksOnTable({...base,...mismatch}).status,'blocked');
 const bad={getItem:storage.getItem,setItem(){throw Error('disk full');}};
 assert.throws(()=>setDrinksOnTable({...base,storage:bad}),/disk full/);
 assert.deepEqual(parseStopRecord(storage.getItem(STOP_KEY)),original);
 assert.deepEqual(setDrinksOnTable(base),{status:'placed',record:{...original,table:true}});
 assert.equal(setDrinksOnTable(base).status,'unchanged');
 assert.equal(redeemStamp({...ready,storage,pickup:true}).record.table,true);
 assert.deepEqual(setDrinksOnTable({...base,place:false}),{status:'packed',record:original});
 assert.equal(setDrinksOnTable({...base,place:false}).status,'unchanged');
});

test('the tea tray requires a flat physical surface and uses the same two drink geometries',async()=>{
 const T=await import('../live2d/node_modules/three/build/three.module.js');
 const {teaDrinks}=await import('./tea-drinks.mjs');
 const root=new T.Group();
 const wood=new T.Mesh(new T.BoxGeometry(.92,.10,.50),new T.MeshStandardMaterial());
 wood.name='Interior_batch_·_Warm_walnut';wood.position.set(-44.30,.642,-1.24);root.add(wood);
 const plan={chunk:'tea_room',player:{x:-44.65,z:-2.39}};
 wood.position.y-=.20;assert.equal(teaDrinks(T,root,plan),null);wood.position.y+=.20;
 const actual=teaDrinks(T,root,plan);assert.ok(actual);assert.equal(actual.visible,false);
 assert.deepEqual(actual.slots,['table']);
 actual.set({version:2,picked:3,table:true,myDrink:'yuzu',friendDrink:'peach'});assert.equal(actual.visible,true);
 assert.equal(root.getObjectByName('WanderDrinksTray').children.filter(o=>/^WanderTray(Player|Partner)$/.test(o.name)).length,2);
 actual.set({version:2,picked:1,table:true,myDrink:'yuzu',friendDrink:'peach'});assert.equal(actual.visible,false);
});



test('a cabinet and table move the original purchased inventory in one reversible write',async()=>{
 const {drinkDisplay,setDrinksDisplay}=await import('./street-stop.mjs');
 const storage=store(),original={version:2,location:'vending_stop',myDrink:'yuzu',friendDrink:'peach',picked:3};
 storage.setItem(STOP_KEY,JSON.stringify({...original,table:true}));const base={storage,plan:{chunk:'tea_room',interior:[0,5,0,5],
  player:{x:1,z:2},partner:{x:4,z:4}},view:snapshot,chapter:4,loaded:['tea_room'],ready:['table','cabinet']};
 assert.equal(drinkDisplay(parseStopRecord(storage.getItem(STOP_KEY))),'table');
 assert.equal(setDrinksDisplay({...base,slot:'cabinet',ready:['table']}).status,'blocked');
 assert.equal(setDrinksDisplay({...base,slot:'untrusted'}).status,'blocked');
 assert.equal(setDrinksDisplay({...base,slot:'cabinet',view:{...snapshot,player:{...snapshot.player,moving:true}}}).status,'blocked');
 const broken={getItem:storage.getItem,setItem(){throw Error('locked');}};
 assert.throws(()=>setDrinksDisplay({...base,storage:broken,slot:'cabinet'}),/locked/);
 assert.equal(drinkDisplay(parseStopRecord(storage.getItem(STOP_KEY))),'table');
 assert.deepEqual(setDrinksDisplay({...base,slot:'cabinet'}),{status:'moved',record:{...original,display:'cabinet'}});
 assert.equal(drinkDisplay(parseStopRecord(storage.getItem(STOP_KEY))),'cabinet');
 assert.equal(redeemStamp({...ready,storage,pickup:true}).record.display,'cabinet');
 assert.deepEqual(setDrinksDisplay({...base,slot:null}),{status:'packed',record:original});
 assert.equal(drinkDisplay(parseStopRecord(storage.getItem(STOP_KEY))),null);
 assert.equal(drinkDisplay(parseStopRecord(JSON.stringify({...original,picked:1,display:'cabinet'}))),null);
});

test('a finished sip is scoped to the player and the current vending receipt',async()=>{
 const {finishVendingSip}=await import('./street-stop.mjs');
 const storage=store(),r={version:2,location:'vending_stop',myDrink:'yuzu',friendDrink:'peach',picked:3,table:true};
 storage.setItem(STOP_KEY,JSON.stringify(r));
 const args={view:snapshot,seated:true,loaded:true,play:{kind:'vending',id:4,myDrink:'yuzu',friendDrink:'peach'},
  event:{id:4,kind:'vending',completed:true,shared:false}};
 for(const input of [{loaded:false},{seated:false},{event:null},{play:{kind:'vending'}},{event:{...args.event,completed:false}},
  {event:{...args.event,id:5}},{event:{...args.event,shared:true}},{play:{...args.play,myDrink:'peach'}}]){
  assert.equal(finishVendingSip(storage,{...args,...input}),null);
  assert.deepEqual(parseStopRecord(storage.getItem(STOP_KEY)),r);
 }
 const failing={getItem:storage.getItem,setItem(){throw Error('quota');}};
 assert.throws(()=>finishVendingSip(failing,args),/quota/);
 assert.deepEqual(parseStopRecord(storage.getItem(STOP_KEY)),r);
 assert.deepEqual(finishVendingSip(storage,args),{...r,playerDrank:true});
 assert.equal(finishVendingSip(storage,args),null);
 assert.deepEqual(parseStopRecord(storage.getItem(STOP_KEY)),{...r,playerDrank:true});
});

test('only the original player can moves from the real tray; partner can stays put and a cancel restores the mug',async()=>{
 const T=await import('../live2d/node_modules/three/build/three.module.js');
 const {teaDrinks}=await import('./tea-drinks.mjs');
 const root=new T.Group(),wood=new T.Mesh(new T.BoxGeometry(.92,.10,.50),new T.MeshStandardMaterial());
 wood.name='Interior_batch_·_Warm_walnut';wood.position.set(-44.30,.642,-1.24);root.add(wood);
 const table=teaDrinks(T,root,{chunk:'tea_room',player:{x:-44.65,z:-2.39}});
 const r={version:2,picked:3,table:true,myDrink:'yuzu',friendDrink:'peach'};
 const mug=new T.Group();root.add(mug);table.set(r);
 const can=root.getObjectByName('WanderTrayPlayer'),mate=root.getObjectByName('WanderTrayPartner');
 const p=can.position.clone(),q=mate.position.clone(),at=new T.Vector3(-44.68,.692,-1.21);
 assert(table.ownsUnopenedCan(can.children[0]));assert(!table.ownsUnopenedCan(mate.children[0]));assert(!table.ownsUnopenedCan(wood));
 const take=table.take({o:mug,at});assert.equal(take.sealed.o,can);
 assert.equal(table.readyToSip,false);assert.equal(table.take({o:mug,at}),null);assert(!table.ownsUnopenedCan(can.children[0]));
 take.ready(.5);assert.equal(mug.visible,false);assert(!p.equals(can.position));assert(q.equals(mate.position));
 take.restore();assert(mug.visible&&p.equals(can.position)&&q.equals(mate.position));assert(table.readyToSip);
 assert(table.ownsUnopenedCan(can.children[0]));
 table.set({...r,playerDrank:true});assert.equal(table.readyToSip,false);assert(q.equals(mate.position));
 assert(!table.ownsUnopenedCan(can.children[0]));
 assert.equal(can.children.at(-1).rotation.x,-1.05);
});


test('only physically collected cans follow one free palm, and placing them removes the carrier',async()=>{
 const T=await import('../live2d/node_modules/three/build/three.module.js');
 const {vendingCarry}=await import('./vending-items.mjs');
 const scene=new T.Scene(),carry=vendingCarry(T,scene),p={x:1,y:.16,z:2,yaw:.1};
 const grip=out=>{out.set(1.25,.93,2);return true;};
 const val={location:'vending_stop',version:2,myDrink:'yuzu',friendDrink:'peach',picked:0};
 carry.set(val);assert.equal(carry.frame(p,grip),0);assert.equal(scene.children.length,0);
 carry.set({...val,picked:2});assert.equal(carry.frame(p,grip),1);
 assert.deepEqual(scene.children[0].position.toArray(),[1.25,.93,2]);assert.equal(carry.count(),1);
 assert.equal(carry.frame(p,null),0);assert.equal(carry.count(),0);
 assert.equal(carry.frame(p,grip),1);assert.equal(scene.children.length,1);
 carry.set({...val,picked:3});assert.equal(carry.frame(p,grip),2);
 for(const placement of [{table:true},{display:'cabinet'}]){
  carry.set({...val,picked:3,...placement});assert.equal(carry.frame(p,grip),0);
 }
 carry.set({...val,picked:3,playerDrank:true});assert.equal(carry.frame(p,grip),2);
 assert.equal(scene.children[0].children.at(-2).children.at(-1).rotation.x,-1.05);
 carry.dispose();assert.equal(scene.children.length,0);
});
