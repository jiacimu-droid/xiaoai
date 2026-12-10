import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {SHOP,SHIFT_KEY,SHOP_KEY,ORDER_KEY,shopBalance,cornerOrderMenu,cornerOrderStories,readCornerOrder,changeCornerOrder,cornerPackingCount,cornerPackingFlavor} from './corner-shop.mjs';
import {buildCornerShop} from './corner-shop-scene.mjs';
import {ECONOMY_KEY,readEconomy,cornerWagesDue,claimCornerWages,economyAction} from "./neighborhood-economy.mjs";
import {HOME} from "./home-room.mjs";
import {MALL} from "./mall.mjs";

const p=SHOP.points,day='2026-12-08',tomorrow='2026-12-09';
const idle=v=>({...v,target:null,moving:false}),where=(player,companion=p.guest)=>({player:idle(player),companion:idle(companion)});
const prior='{"version":1,"stage":"done","stock":3}';
function fixture(){
 const records=new Map([[SHIFT_KEY,prior]]);
 const storage={getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
 const act=(action,player,opts={})=>changeCornerOrder(storage,{action,day,view:where(player),chapter:4,ready:true,loaded:['new_street_facades'],...opts});
 return {records,storage,act};
}
test('customer order requires real shelf positions, exact quantities and a single till handoff',()=>{
 const {records,storage,act}=fixture(),m=cornerOrderMenu(day);
 const before=shopBalance(storage);
 assert.equal(act('start',p.porch),null);
 assert.equal(act('start',p.till,{loaded:[]}),null);
 records.delete(SHIFT_KEY);assert.equal(act('start',p.till),null);records.set(SHIFT_KEY,prior);
 assert.deepEqual(act('start',p.till).work,{day,kelp:0,salmon:0});
 assert.equal(act('kelp',p.aisle,{quantity:m.kelp===1?2:1}),null);
 assert.equal(act('kelp',p.aisle,{quantity:m.kelp,view:where(p.aisle,p.porch)}),null);
 assert.equal(act('kelp',p.till,{quantity:m.kelp}),null);
 assert.equal(act('kelp',p.aisle,{quantity:m.kelp}).work.kelp,m.kelp);
 assert.equal(act('kelp',p.aisle,{quantity:m.kelp}),null);
 assert.equal(act('finish',p.till),null);
 assert.equal(shopBalance(storage),before);
 assert.equal(act('salmon',p.aisle,{quantity:m.salmon}).work.salmon,m.salmon);
 assert.equal(act('finish',p.aisle),null);
 assert.equal(act('finish',p.till,{view:where(p.till,p.porch)}),null);
 assert.equal(act('finish',p.till).total,1);
 assert.equal(act('finish',p.till),null);
 assert.equal(act('start',p.till),null);
 assert.equal(shopBalance(storage),before+1);
 assert.equal(records.get(SHIFT_KEY),prior);
 assert.equal(records.has(SHOP_KEY),false);
 assert.notDeepEqual(cornerOrderMenu(tomorrow),m);
 assert.equal(act('start',p.till,{day:tomorrow}).work.day,tomorrow);
});
test('an interrupted order survives midnight and only rewards its actual completion day',()=>{
 const {records,act}=fixture(),m=cornerOrderMenu(day);
 act('start',p.till);
 act('kelp',p.aisle,{quantity:m.kelp});
 const saved=records.get(ORDER_KEY);
 assert.equal(readCornerOrder(saved).work.kelp,m.kelp);
 assert.equal(act('start',p.till,{day:tomorrow}),null);
 act('salmon',p.aisle,{day:tomorrow,quantity:m.salmon});
 const closed=act('finish',p.till,{day:tomorrow});
 assert.equal(closed.finished,tomorrow);assert.equal(closed.last,day);
 assert.deepEqual(cornerOrderStories(closed).map(x=>x.id),[m.id]);
 assert.equal(act('start',p.till,{day:tomorrow}),null);
 assert.equal(act('start',p.till),null);
 assert.equal(readCornerOrder(saved.replace('"kelp":'+m.kelp,'"kelp":8')),null);
 assert.equal(cornerOrderMenu('2026-02-30'),null);
});
test('the existing 3D shelf shows each verified serving, including after settlement',()=>{
 const {act}=fixture(),m=cornerOrderMenu(day),scene=buildCornerShop(T);
 const trays=['RestockedKelp','RestockedSalmon'].map(n=>scene.group.getObjectByName(n));
 const counts=()=>trays.map(t=>t.visible?t.children.filter(x=>x.visible).length/3:0);
 scene.setShift(JSON.parse(prior));
 scene.setOrder(act('start',p.till));assert.deepEqual(counts(),[0,0]);
 scene.setOrder(act('kelp',p.aisle,{quantity:m.kelp}));assert.deepEqual(counts(),[m.kelp,0]);
 scene.setOrder(act('salmon',p.aisle,{quantity:m.salmon}));assert.deepEqual(counts(),[m.kelp,m.salmon]);
 scene.setOrder(act('finish',p.till));assert.deepEqual(counts(),[m.kelp,m.salmon]);
 scene.dispose();
});

test('customer letters are durable, unlocked atomically by handoff and never paid twice',()=>{
 const {storage,records,act}=fixture(),m=cornerOrderMenu(day);
 const legacy={version:1,total:1,finished:'2026-12-07',last:'2026-12-07',work:null};
 records.set(ORDER_KEY,JSON.stringify(legacy));
 assert.deepEqual(readCornerOrder(records.get(ORDER_KEY)),legacy);
 assert.deepEqual(cornerOrderStories(legacy),[]);
 const completeParts=d=>{
  const menu=cornerOrderMenu(d);
  assert(act('start',p.till,{day:d}));
  assert(act('kelp',p.aisle,{day:d,quantity:menu.kelp}));
  assert(act('salmon',p.aisle,{day:d,quantity:menu.salmon}));
 };
 completeParts(day);
 const progressed=records.get(ORDER_KEY),balance=shopBalance(storage),write=storage.setItem;
 assert.deepEqual(cornerOrderStories(readCornerOrder(progressed)),[]);
 storage.setItem=()=>{throw Error('full storage');};
 assert.throws(()=>act('finish',p.till),/full storage/);
 assert.equal(records.get(ORDER_KEY),progressed);assert.equal(shopBalance(storage),balance);
 storage.setItem=write;
 assert(act('finish',p.till));
 assert.deepEqual(cornerOrderStories(readCornerOrder(records.get(ORDER_KEY))),[m]);
 assert.equal(shopBalance(storage),balance+1);
 completeParts('2026-12-12');assert(act('finish',p.till,{day:'2026-12-12'}));
 let row=readCornerOrder(records.get(ORDER_KEY));
 assert.deepEqual(cornerOrderStories(row),[m]);assert.equal(shopBalance(storage),balance+2);
 completeParts('2026-12-13');assert(act('finish',p.till,{day:'2026-12-13'}));
 row=readCornerOrder(records.get(ORDER_KEY));
 assert.deepEqual(cornerOrderStories(row),[m,cornerOrderMenu('2026-12-13')]);
 assert.equal(readCornerOrder(JSON.stringify({...row,letters:[m.id,m.id]})),null);
 assert.equal(readCornerOrder(JSON.stringify({...row,letters:['untrusted-id']})),null);
});

test('one genuinely handed-off order pays the shared wallet once and buys and places a home furnishing',()=>{
 const {records,storage,act}=fixture(),m=cornerOrderMenu(day);
 const pay=(extra={},s=storage)=>claimCornerWages(s,{view:where(p.till),loaded:['new_street_facades'],
  chapter:4,ready:true,...extra});
 const action=(args)=>economyAction(storage,args);
 act('start',p.till);act('kelp',p.aisle,{quantity:m.kelp});
 assert.equal(cornerWagesDue(storage),0);assert.equal(pay(),null);
 act('salmon',p.aisle,{quantity:m.salmon});
 assert.equal(act('finish',p.till).total,1);
 const order=records.get(ORDER_KEY),balance=shopBalance(storage);
 assert.equal(cornerWagesDue(storage),12);
 assert.equal(pay({view:where(p.aisle)}),null);
 assert.equal(pay({view:{...where(p.till),player:{...idle(p.till),moving:true}}}),null);
 assert.equal(pay({chapter:3}),null);assert.equal(pay({loaded:[]}),null);
 assert.throws(()=>pay({}, {...storage,setItem(){throw Error('quota');}}),/quota/);
 assert.equal(records.has(ECONOMY_KEY),false);
 assert.deepEqual(pay(),{paid:12,coins:12});
 assert.equal(cornerWagesDue(storage),0);assert.equal(pay(),null);
 assert.equal(action({action:'buy',id:'cookbook',player:idle(MALL.home),mallReady:true}).coins,0);
 assert.equal(action({action:'display',id:'cookbook',player:idle(HOME.points.lamp),homeReady:true}).display,'cookbook');
 const keep=readEconomy(storage);
 assert.equal(keep.cornerOrdersPaid,1);
 assert.deepEqual(keep.owned,['cookbook']);
 assert.equal(records.get(ORDER_KEY),order);
 assert.equal(shopBalance(storage),balance,'shop vouchers are not the furniture wallet');
 assert.equal(pay(),null);
});

test('real tray picks separate servings and leaves the saved count untouched until explicitly confirmed',()=>{
 const {act,records}=fixture(),m=cornerOrderMenu(day),scene=buildCornerShop(T);
 scene.frame(p.aisle);scene.setShift(JSON.parse(prior));
 const order=act('start',p.till),before=records.get(ORDER_KEY);
 assert.equal(cornerPackingFlavor(order,where(p.aisle)), 'kelp');
 assert.equal(cornerPackingFlavor(order,where(p.aisle,p.porch)), null);
 scene.setOrder(order);scene.setPacking('kelp',5);
 const cam=new T.PerspectiveCamera(49,1.7,.1,50);
 assert(scene.packingLens(cam));cam.updateMatrixWorld();
 const tray=scene.group.getObjectByName('RestockedKelp');
 tray.updateWorldMatrix(true,true);
 for(const i of [0,1,2]){
  const screen=tray.children[i*3].getWorldPosition(new T.Vector3()).project(cam);
  assert.equal(scene.pickServing(cam,screen.x,screen.y),i);
 }
 assert.equal(scene.pickServing(cam,.94,.94),null);
 assert.equal(cornerPackingCount(5),2);assert.equal(cornerPackingCount(9),0);
 assert.equal(records.get(ORDER_KEY),before);
 scene.setPacking(null);
 assert.equal(scene.packingLens(cam),false);
 const saved=act('kelp',p.aisle,{quantity:m.kelp});
 assert.equal(cornerPackingFlavor(saved,where(p.aisle)), 'salmon');
 assert.equal(cornerPackingFlavor(saved,where(p.till)), null);
 scene.dispose();
});
