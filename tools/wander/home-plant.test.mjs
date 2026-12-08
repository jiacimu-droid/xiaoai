import test from 'node:test';
import assert from 'node:assert/strict';
import {economyAction,readEconomy,ECONOMY_KEY,plantDay} from './neighborhood-economy.mjs';
import {HOME} from './home-room.mjs';
import {MALL} from './mall.mjs';
import {stageFlowerIndices} from './home-plant.mjs';

test('the original heads are shown whole, with all original triangles preserved by the four growth stages',()=>{
 const inputs=[];
 for(let t=0;t<8;t++)for(let head=0;head<16;head++)inputs.push(head*9,head*9+t+1,head*9+(t+1)%8+1);
 const out=stageFlowerIndices(inputs,144);
 assert.equal(out.length,inputs.length);
 const triangles=a=>Array.from({length:a.length/3},(_,i)=>[...a.slice(3*i,3*i+3)].join(',')).sort();
 assert.deepEqual(triangles(out),triangles(inputs));
 for(const care of [0,1,2,3]){
  const drawn=[...out.slice(0,24*(4+4*care))],count=new Map();
  drawn.forEach(i=>count.set(Math.floor(i/9),(count.get(Math.floor(i/9))??0)+1));
  assert.equal(count.size,4+care*4);assert([...count.values()].every(x=>x===24));
 }
 assert.equal(stageFlowerIndices(inputs.slice(3),144),null);
 inputs[2]=143;assert.equal(stageFlowerIndices(inputs,144),null);
});

test('plant purchase, display and daily care use actual sites, persist across moves, are idempotent and never disturb other property',()=>{
 const m=new Map(),s={getItem:key=>m.get(key)??null,setItem:(key,v)=>m.set(key,v)};
 const old={version:1,coins:50,job:null,deliveries:9,owned:['lantern'],display:'lantern'};
 s.setItem(ECONOMY_KEY,JSON.stringify(old));
 const purchase=more=>economyAction(s,{action:'buy',id:'windowPlant',player:MALL.home,mallReady:true,plantReady:true,...more});
 assert.equal(purchase({plantReady:false}),null);assert.equal(purchase({player:MALL.fashion}),null);
 assert.deepEqual(readEconomy(s),old);
 assert.equal(purchase().coins,32);assert.equal(purchase(),null);
 const op=(action,more,storage=s)=>economyAction(storage,{action,id:'windowPlant',slot:'right',player:HOME.points.lamp,homeReady:true,plantReady:true,today:20600,...more});
 assert.equal(op('waterPlant'),null);
 assert.equal(op('display',{plantReady:false}),null);
 assert.equal(op('display').displayRight,'windowPlant');
 assert.equal(op('waterPlant',{player:HOME.points.threshold}),null);
 assert.equal(op('waterPlant',{plantReady:false}),null);
 assert.deepEqual(op('waterPlant').plantCare,{lastDay:20600,care:1});assert.equal(op('waterPlant'),null);
 const before=s.getItem(ECONOMY_KEY);
 assert.throws(()=>op('waterPlant',{today:20601},{...s,setItem(){throw Error('quota');}}),/quota/);
 assert.equal(s.getItem(ECONOMY_KEY),before);
 assert.deepEqual(op('waterPlant',{today:20601}).plantCare,{lastDay:20601,care:2});
 assert.deepEqual(op('waterPlant',{today:20617}).plantCare,{lastDay:20617,care:3});
 assert.equal(op('waterPlant',{today:20616}),null);
 assert.deepEqual(op('display',{id:null}).plantCare,{lastDay:20617,care:3});
 assert.equal(op('waterPlant',{today:20618}),null);
 assert.deepEqual(op('display').plantCare,{lastDay:20617,care:3});
 assert.equal(readEconomy(s).display,'lantern');assert.equal(readEconomy(s).coins,32);
 assert.equal(plantDay(new Date(2026,11,8,23))-plantDay(new Date(2026,11,8,1)),0);
 assert.equal(plantDay(new Date(2026,11,9,0))-plantDay(new Date(2026,11,8,23)),1);
});
