import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalkSurface} from './world-core.mjs';
import {riverLayout} from './river-walk.mjs';
import {MALL,MALL_ATELIER as A,mallLayout} from './mall.mjs';
import {ATELIER_FEE,ATELIER_SWATCHES,ECONOMY_KEY,economyAction,readEconomy} from './neighborhood-economy.mjs';
import {boardActivities} from './activity-board.mjs';

test('atelier order persists each valid physical stage and pays once to the same wallet',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const old={version:1,coins:9,deliveries:2,job:'battery',owned:['vase'],display:'vase'};
 storage.setItem(ECONOMY_KEY,JSON.stringify(old));
 const run=(action,player,id=null,confirm=false,person='ximen')=>economyAction(storage,{
  action,player,id,person,mallReady:true,atMerchant:confirm});
 assert.deepEqual(readEconomy(storage),old);
 assert.equal(run('atelierAccept',MALL.fashion),null);
 assert.equal(run('atelierAccept',MALL.fashion,null,true,'xiaohua'),null);
 assert.deepEqual(run('atelierAccept',MALL.fashion,null,true).atelierOrder,{phase:'pickedUp',selected:[]});
 assert.equal(run('atelierCheck',A.work),null);
 assert.equal(run('atelierSelect',A.work,'moss'),null);
 assert.equal(run('atelierDeliver',MALL.fashion,null,true),null);
 assert.equal(run('atelierCheck',A.bench).atelierOrder.phase,'checked');
 assert.equal(run('atelierSelect',{...A.work,moving:true},'linen'),null);
 assert.equal(run('atelierSelect',A.work,'rose'),null);
 assert.equal(run('atelierSelect',A.work,'violet'),null);
 assert.deepEqual(run('atelierSelect',A.work,'moss').atelierOrder.selected,['moss']);
 assert.equal(run('atelierSelect',A.work,'moss'),null);
 assert.equal(run('atelierPack',A.work),null);
 const part=readEconomy(storage);
 assert.deepEqual(part.atelierOrder.selected,['moss']);
 assert.equal(part.job,'battery');assert.equal(part.coins,9);
 assert.deepEqual(run('atelierSelect',A.work,'linen').atelierOrder.selected,['moss','linen']);
 assert.equal(run('atelierPack',A.bench),null);
 assert.equal(run('atelierPack',A.work).atelierOrder.phase,'ready');
 assert.equal(run('atelierDeliver',A.work),null);
 const ready=storage.getItem(ECONOMY_KEY);
 assert.throws(()=>economyAction({...storage,setItem(){throw Error('quota');}},{action:'atelierDeliver',player:MALL.fashion,person:'ximen',mallReady:true,atMerchant:true}),/quota/);
 assert.equal(storage.getItem(ECONOMY_KEY),ready);
 const closed=run('atelierDeliver',MALL.fashion,null,true);
 assert.deepEqual(closed,{...old,coins:9+ATELIER_FEE,deliveries:3,atelierOrder:{phase:'closed',selected:['moss','linen']}});
 assert.equal(run('atelierDeliver',MALL.fashion,null,true),null);
 assert.equal(run('atelierAccept',MALL.fashion,null,true),null);
 assert.deepEqual(readEconomy(storage),closed);
 assert.equal(ATELIER_SWATCHES.length,4);
});

test('the two workshop stations are separate safe locations with a consistent active commission destination',()=>{
 const tea={id:'tea_street',x:-45.98,y:.05,z:6.87},out={id:'side',x:-48,y:.05,z:6.87};
 const layout=mallLayout(riverLayout({nodes:[tea,out],edges:[[tea.id,out.id]],spawn:{player:tea.id,companion:out.id},
  chunks:[{id:'tea_outside',url:'models/tea-outside.glb',minX:-60,maxX:-30,minZ:-4,maxZ:9}],
  terrain:{walkable:[[-51,-42,5,8.4]],obstacles:[]}}));
 const ground=createWalkSurface(layout.terrain);
 assert(ground.allowed(A.work.x,A.work.z));
 assert(ground.clearLine(A.bench,A.work));assert(ground.clearLine(A.work,A.bench));
 assert(ground.allowed(A.bench.x,A.bench.z));assert(ground.allowed(A.lightSpot.x,A.lightSpot.z));
 const center=layout.nodes.find(n=>n.id==='mall_atelier_center');
 assert(ground.clearLine(center,A.lightSpot));assert(Math.hypot(A.work.x-A.lightSpot.x,A.work.z-A.lightSpot.z)>.83+.65);
 assert(Math.hypot(A.bench.x-A.work.x,A.bench.z-A.work.z)>.83*2);
 const item=boardActivities({chapter:2,commission:{id:'atelierCloth',summary:'去裁布台选齐两块布并打包。',title:'给雨夜短片配布',node:A.work.id,label:'去裁布台',pay:ATELIER_FEE}})[0];
 assert.equal(item.hint,'去裁布台选齐两块布并打包。');assert.equal(item.button,'去裁布台');assert.equal(item.walkNode,A.work.id);
});

test('saving a cloth lighting choice requires two stopped actors at separate stations, both lights viewed, a completed order and an atomic write',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const legacy={version:1,coins:20,deliveries:1,job:null,owned:[],display:null,atelierOrder:{phase:'closed',selected:['linen','moss']}};
 storage.setItem(ECONOMY_KEY,JSON.stringify(legacy));
 const write=(more={},s=storage)=>economyAction(s,{action:'atelierLighting',id:'cool',player:A.work,
  companion:A.lightSpot,mallReady:true,comparedLights:3,...more});
 assert.deepEqual(readEconomy(storage),legacy);
 for(const more of [{mallReady:false},{player:A.bench},{companion:A.work},{companion:null},
  {companion:{...A.lightSpot,moving:true}},{companion:{...A.lightSpot,target:A.entry.id}},
  {player:{...A.work,target:A.bench.id}},{id:'toString'},{comparedLights:1}])assert.equal(write(more),null);
 assert.throws(()=>write({}, {...storage,setItem(){throw Error('quota');}}),/quota/);
 assert.deepEqual(readEconomy(storage),legacy);
 assert.deepEqual(write(),{...legacy,atelierLighting:'cool'});
 assert.equal(write(),null);
 assert.deepEqual(write({id:'warm'}),{...legacy,atelierLighting:'warm'});
 assert.deepEqual(readEconomy(storage),{...legacy,atelierLighting:'warm'});
 storage.setItem(ECONOMY_KEY,JSON.stringify({...legacy,atelierOrder:{phase:'ready',selected:['linen','moss']}}));
 assert.equal(write(),null);
});
