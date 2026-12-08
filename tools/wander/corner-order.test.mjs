import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {SHOP,SHIFT_KEY,SHOP_KEY,ORDER_KEY,shopBalance,cornerOrderMenu,readCornerOrder,changeCornerOrder} from './corner-shop.mjs';
import {buildCornerShop} from './corner-shop-scene.mjs';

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
