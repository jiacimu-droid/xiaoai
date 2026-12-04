import {withResidents} from './residents.mjs';
import {HOME} from './home-room.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {SHOP,readShop,changeShop,inShop,shopLayout} from './corner-shop.mjs';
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
