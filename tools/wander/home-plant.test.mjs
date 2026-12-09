import test from 'node:test';
import assert from 'node:assert/strict';
import {economyAction,readEconomy,ECONOMY_KEY,plantDay} from './neighborhood-economy.mjs';
import {HOME} from './home-room.mjs';
import {BEDROOM_KEY,BEDROOM} from "./home-bedroom.mjs";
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

test('a mature displayed plant is clipped only beside its actual vase, and watering regrows it without refilling that vase',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 const desk={...HOME.points.lamp,target:null,moving:false};
 const state={version:1,coins:0,job:null,deliveries:0,owned:['windowPlant','vase'],
  display:'windowPlant',displayRight:'vase',plantCare:{care:3,lastDay:20600}};
 const set=s=>storage.setItem(ECONOMY_KEY,JSON.stringify(s));
 const op=(action,extra={})=>economyAction(storage,{action,plantReady:true,homeReady:true,player:desk,today:20600,...extra});
 set({...state,displayRight:undefined});assert.equal(op('clipGardenFlowers'),null);
 set(state);
 assert.equal(op('clipGardenFlowers',{player:HOME.points.threshold}),null);
 assert.equal(op('clipGardenFlowers',{plantReady:false}),null);
 assert.deepEqual(op('clipGardenFlowers').flowerCut,{day:20600,display:true});
 assert.deepEqual(readEconomy(storage).plantCare,state.plantCare);assert.equal(op('clipGardenFlowers'),null);
 assert.equal(op('storeGardenFlowers').flowerCut.display,false);
 assert.equal(op('clipGardenFlowers',{today:20601}),null);
 assert.equal(op('waterPlant',{today:20601}).flowerCut.display,false);
 assert.deepEqual(op('clipGardenFlowers',{today:20601}).flowerCut,{day:20601,display:true});
});

test('the same mature bouquet can move from a real vase to the bedroom and back without minting a second cut',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 const stand=p=>({...p,moving:false,target:null});
 const desk=stand(HOME.points.lamp),cabinet=stand(BEDROOM.points.furnish);
 storage.setItem(ECONOMY_KEY,JSON.stringify({version:1,coins:23,job:null,deliveries:2,
  owned:['windowPlant','vase'],display:'vase',displayRight:'windowPlant',
  plantCare:{care:3,lastDay:20600},flowerCut:{day:20600,display:true}}));
 const bedroom=ornament=>storage.setItem(BEDROOM_KEY,JSON.stringify({version:1,cabinet:'south',rested:0,ornament}));
 const run=(id,player,extra)=>economyAction(storage,{action:'moveGardenFlowers',id,player,
  homeReady:true,bedroomReady:true,bouquetReady:true,...extra});
 bedroom(false);
 assert.equal(run('carried',cabinet),null,'cannot reach across rooms');
 assert.equal(run('carried',desk,{bouquetReady:false}),null);
 assert.equal(run('bedroom',desk),null);
 assert.equal(run('carried',desk).flowerCut.place,'carried');
 assert.equal(run('carried',desk),null,'nothing is left on the desk');
 assert.equal(run('bedroom',cabinet),null,'put the physical vase out first');
 bedroom(true);
 assert.equal(run('bedroom',stand(BEDROOM.points.door)),null);
 assert.equal(run('bedroom',{...cabinet,moving:true}),null);
 const raw=storage.getItem(ECONOMY_KEY);
 const bad={...storage,setItem(){throw Error('quota');}};
 assert.throws(()=>economyAction(bad,{action:'moveGardenFlowers',id:'bedroom',player:cabinet,
  homeReady:true,bedroomReady:true,bouquetReady:true}),/quota/);
 assert.equal(storage.getItem(ECONOMY_KEY),raw);
 const placed=run('bedroom',cabinet);
 assert.deepEqual(placed.flowerCut,{day:20600,display:true,place:'bedroom'});
 assert.deepEqual(readEconomy(storage).flowerCut,placed.flowerCut);
 assert.equal(economyAction(storage,{action:'storeGardenFlowers',player:desk,homeReady:true}),null);
 assert.equal(economyAction(storage,{action:'clipGardenFlowers',player:desk,homeReady:true,
  plantReady:true,today:20601}),null,'one bouquet even after watering days');
 assert.equal(run('carried',cabinet).flowerCut.place,'carried');
 assert.deepEqual(run('vase',desk).flowerCut,{day:20600,display:true});
 assert.equal(readEconomy(storage).coins,23);
 storage.setItem(ECONOMY_KEY,JSON.stringify({...placed,flowerCut:{...placed.flowerCut,display:false}}));
 assert.deepEqual(readEconomy(storage).flowerCut,{day:20600,display:false});
});
