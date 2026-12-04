import {HOME} from './home-room.mjs';
import {createWalkSurface} from './world-core.mjs';

const point=(suffix,x,z,y=.1696)=>Object.freeze({id:'corner_shop_'+suffix,x,y,z});
export const SHOP=Object.freeze({west:55.4,east:60.6,south:17.24,north:21.85,floor:.1696,wall:.12,
 doorWest:57.14,doorEast:58.88,
 shelf:[55.62,56.12,18.15,20.82],cold:[59.78,60.30,18.83,20.86],counter:[56.90,59.05,20.73,21.30],
 points:Object.freeze({
  porch:point('porch',58.05,15.10),door:point('door',58.05,17.26),pass:point('pass',58.04,18.06),inside:point('inside',56.76,18.42),
  aisle:point('aisle',56.69,19.08),till:point('till',57.72,20.15),guest:point('guest',59.10,19.83),
  home:point('home',-39.92,11.55,HOME.floor),
 }),
 snack:{x:-39.79,y:.831,z:12.30},
});
export const SHOP_KEY='wander-corner-shop-v1';
export const SHOP_ITEMS=Object.freeze({kelp:'昆布饭团',salmon:'三文鱼饭团'});
const good=k=>typeof k==='string'&&Object.hasOwn(SHOP_ITEMS,k);
const empty=Object.freeze({version:1,choice:null,stage:'empty'});
const at=(p,n)=>(p?.target===null&&!p.moving&&Math.hypot(p.x-n.x,p.z-n.z)<.47&&Math.abs(p.y-n.y)<.19);
export function inShop(p,margin=.05){
 const s=SHOP;
 return p&&p.x>s.west+margin&&p.x<s.east-margin&&p.z>s.south+margin&&p.z<s.north-margin&&Math.abs(p.y-s.floor)<.21;
}
export function readShop(raw){
 if(typeof raw!=='string'||raw.length>140)return empty;
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&((v.choice===null&&v.stage==='empty')||
    good(v.choice)&&['selected','bag','home'].includes(v.stage)))return {version:1,choice:v.choice,stage:v.stage};
  if(v?.version===1&&good(v.choice)&&Number.isInteger(v.bites)&&v.bites>=0&&v.bites<=3&&
    v.stage===(v.bites===3?'eaten':'plated')&&typeof v.shared==='boolean'&&(!v.shared||v.bites===3))
   return {version:1,choice:v.choice,stage:v.stage,bites:v.bites,shared:v.shared};
 }catch{}
 return empty;
}
export function shopScope(view){
 const q=SHOP.points;
 return {inside:!!inShop(view.player),shelf:at(view.player,q.aisle)&&inShop(view.player),
  till:at(view.player,q.till)&&inShop(view.player),partner:at(view.companion,q.guest)&&inShop(view.companion),
  home:at(view.player,q.home)};
}
export function changeShop(storage,{action,choice,view,chapter,ready,loaded}){
 if(chapter!==4||!ready||!view)return null;
 const prev=readShop(storage.getItem(SHOP_KEY)),scope=shopScope(view);
 const inStreet=loaded?.includes('new_street_surface')||loaded?.includes('new_street_facades');
 let next=null;
 if(action==='select'&&inStreet&&scope.shelf&&good(choice)&&['empty','selected'].includes(prev.stage))
  next={version:1,stage:'selected',choice};
 if(action==='buy'&&inStreet&&scope.till&&scope.partner&&prev.stage==='selected')
  next={...prev,stage:'bag'};
 if(action==='keep'&&scope.home&&prev.stage==='bag')next={...prev,stage:'home'};
 if(!next)return null;
 storage.setItem(SHOP_KEY,JSON.stringify(next));return next;
}
export function shopLayout(layout){
 if(!layout?.riverHome||layout.cornerShop||!layout.chunks?.some(c=>c.id==='new_street_facades'&&c.url==='models/new_street_facades.glb'))return layout;
 const s=SHOP,q=s.points,old=new Map(layout.nodes.map(n=>[n.id,n])),a=old.get('newstreet_18');
 if(!a||Math.hypot(a.x-56.56,a.y-.1696,a.z-13.44)>.01||Object.values(q).some(p=>old.has(p.id)))return layout;
 const x=55,z=14.75,width=25,depth=30,step=.25;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const sx=x+(i%width)*step,sz=z+Math.floor(i/width)*step;
  return (sx>=s.west-.12&&sx<=s.east+.12&&sz>=s.south-.22&&sz<=s.north+.13||
   sx>=57.01&&sx<=59.11&&sz<=s.south+.20)?17:null;
 });
 const blockers=[
  [s.west,s.east,s.north-s.wall,s.north],[s.west,s.west+s.wall,s.south,s.north],[s.east-s.wall,s.east,s.south,s.north],
  [s.west,s.doorWest,s.south,s.south+s.wall],[s.doorEast,s.east,s.south,s.south+s.wall],s.shelf,s.cold,s.counter,
 ];
 const terrain={...layout.terrain,shopSurvey:{x,z,width,depth,step,cm},obstacles:[...(layout.terrain.obstacles??[]),...blockers]};
 const nodes=[...layout.nodes,...Object.values(q)],by=new Map(nodes.map(n=>[n.id,n])),g=createWalkSurface(terrain);
 // Approach from the west: the eastern diagonal crosses Ximen's survey clearance.
 const links=[[a.id,q.porch.id],[q.porch.id,q.door.id],[q.door.id,q.pass.id],[q.pass.id,q.inside.id],[q.inside.id,q.aisle.id],
  [q.pass.id,q.till.id],[q.pass.id,q.guest.id],[q.aisle.id,q.till.id],[q.till.id,q.guest.id],
  [HOME.points.lamp.id,q.home.id],[HOME.points.companion.id,q.home.id]];
 if(Object.values(q).some(p=>!g.allowed(p.x,p.z))||
   links.some(([a,b])=>!by.get(a)||!by.get(b)||!g.clearLine(by.get(a),by.get(b))||!g.clearLine(by.get(b),by.get(a))))return layout;
 return {...layout,terrain,cornerShop:true,nodes,edges:[...layout.edges,...links]};
}
