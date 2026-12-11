import {doorShelter} from './lighting.mjs';
import {createWalkSurface} from './world-core.mjs';
import {roomBoom} from './room-camera.mjs';

export const MALL_NAME='雾汀百货';
const point=(id,x,z)=>({id:'mall_'+id,x,y:.05,z});
export const MALL={
 west:-74,east:-53,south:14,north:34,doorSouth:21,doorNorth:25,
 entry:point('entry',-51.55,23),lobby:point('lobby',-57,23),
 fashion:point('fashion',-62,18.1),jewelry:point('jewelry',-62,29.9),home:point('home',-68.2,23),
 displays:[
  {x:-62.7,z:23,w:2.5,d:1.45},
  {x:-67.2,z:17.1,w:2.2,d:1.4},
  {x:-67.2,z:31.2,w:2.2,d:1.4},
 ],
 counters:[
  {id:'fashion',name:'衣饰',x:-63,z:15.8},
  {id:'jewelry',name:'饰品',x:-63,z:32.2},
  {id:'home',name:'家居',x:-71.2,z:23},
 ],
};
export const MALL_ATELIER=Object.freeze({
 west:-80,east:MALL.west,south:26,north:32,wall:.22,floor:.05,ceiling:3.04,
 doorSouth:27.8,doorNorth:30,
 entry:point('atelier_entry',-74.5,28.9),bench:point('atelier_bench',-78.3,30.1),work:point('atelier_table',-78.2,28.39),
 lightSpot:point('atelier_light',-75.85,28.15),
 table:Object.freeze([-79.45,-76.95,26.65,27.60]),shelves:Object.freeze([-79.78,-79.26,28,31.35]),
});
export const MALL_GOODS={
 lilac:{name:'雾紫校服配色',department:'fashion',price:22,description:'低饱和的雾紫。可从主角衣柜换穿。',uniform:0xcaa5e4},
 cream:{name:'奶油校服配色',department:'fashion',price:22,description:'暖米色。可从主角衣柜换穿。',uniform:0xf9e0b5},
 ribbon:{name:'雾粉发带',department:'fashion',price:14,description:'薄绸打成的双尾结。'},
 brooch:{name:'月牙胸针',department:'jewelry',price:20,description:'香槟金镶一颗玻璃珠。默认主角可以别在衣服上，也可以收进家里陈列。'},
 lantern:{name:'琥珀小夜灯',department:'home',price:28,description:'可以摆在书桌或客厅茶几，两处都能开关。'},
 teaTray:{name:'青瓷双杯茶盘',department:'home',price:16,description:'一托两杯。摆在书桌上可斟茶；带到客厅茶几，还能选煎茶或焙茶。'},
 cookbook:{name:'河畔食谱册',department:'home',price:12,description:'四张简短食谱。摆到书桌上翻看，会记住上次那一页。'},
 windowPlant:{name:'原街小花盆',department:'home',price:18,description:'带回小屋放在书桌上。照料三天，花会逐一点开。'},
 streetBottle:{name:'街角旧玻璃瓶',department:'home',price:12,description:'小口玻璃瓶，可以摆在书桌上，把一行想留的话收进去。'},
 vase:{name:'铃兰花瓶',department:'home',price:18,description:'青釉细口瓶，插着两枝铃兰。'},
};
export function mallLayout(layout){
 if(!layout?.riverWalk||layout.mall)return layout;
 const m=MALL,anchor=layout.nodes.find(n=>n.id==='river_west_2');
 if(!anchor||anchor.x!==-49.1||anchor.z!==23)return layout;
 const wall=.22,a=MALL_ATELIER;
 const blockers=[
  [m.west,m.east,m.south,m.south+wall],[m.west,m.east,m.north-wall,m.north],
  [m.west,m.west+wall,m.south,a.doorSouth],[m.west,m.west+wall,a.doorNorth,m.north],
  [a.west,a.west+wall,a.south,a.north],[a.west,a.east,a.south,a.south+wall],
  [a.west,a.east,a.north-wall,a.north],a.table,a.shelves,
  [m.east-wall,m.east,m.south,m.doorSouth],
  [m.east-wall,m.east,m.doorNorth,m.north],
  ...m.counters.map(c=>[c.x-2,c.x+2,c.z-.64,c.z+.64]),
  ...m.displays.map(o=>[o.x-o.w/2,o.x+o.w/2,o.z-o.d/2,o.z+o.d/2]),
 ];
 const x=-80.25,z=13.5,width=121,depth=85,step=.25;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const px=x+(i%width)*step,pz=z+Math.floor(i/width)*step;
  if(px>=a.west&&px<=a.east&&pz>=a.south&&pz<=a.north)return 5;
  return pz>=m.south&&pz<=m.north&&px<=m.east&&px>=m.west||
   pz>=m.doorSouth&&pz<=m.doorNorth&&px>=m.east-.5&&px<=-50.1?5:null;
 });
 const terrain={...layout.terrain,mallSurvey:{x,z,width,depth,step,cm},
  obstacles:[...(layout.terrain.obstacles??[]),...blockers]};
 const aisleEntry=point('island_east',-60.6,25),aisleTurn=point('island_west',-64.6,25);
 const approach=point('atelier_aisle',-63.5,28.9),threshold=point('atelier_approach',-72.5,28.9),center=point('atelier_center',-77,28.9);
 const nodes=[m.entry,m.lobby,m.fashion,m.jewelry,m.home,aisleEntry,aisleTurn,approach,threshold,a.entry,center,a.bench,a.work,a.lightSpot];
 const links=[[anchor,m.entry],[m.entry,m.lobby],[m.lobby,m.fashion],[m.lobby,m.jewelry],
  [m.lobby,aisleEntry],[aisleEntry,aisleTurn],[aisleTurn,m.home],
  [m.fashion,m.home],[m.jewelry,m.home],
  [m.jewelry,approach],[approach,threshold],[threshold,a.entry],[a.entry,center],[center,a.bench],[center,a.work],[center,a.lightSpot]];
 const ground=createWalkSurface(terrain);
 if(nodes.some(n=>layout.nodes.some(old=>old.id===n.id)||!ground.allowed(n.x,n.z))||
    links.some(([a,b])=>!ground.clearLine(a,b)||!ground.clearLine(b,a)))return layout;
 return {...layout,mall:true,mallAtelier:true,terrain,nodes:[...layout.nodes,...nodes],edges:[...layout.edges,...links.map(([a,b])=>[a.id,b.id])]};
}
export function mallRoomAt(p){
 if(!p||Math.abs(p.y-.05)>=.2)return null;
 const a=MALL_ATELIER,m=MALL;
 if(p.x>=a.east-.32&&p.x<=a.east+.32&&p.z>a.doorSouth+.26&&p.z<a.doorNorth-.26)
  return p.x<a.east?a:m;
 for(const b of [a,m])if(p.x>b.west+.3&&p.x<b.east-.3&&p.z>b.south+.3&&p.z<b.north-.3)return b;
 return null;
}
// Match the authored annex shelves; the worktop is below the chase sightline.
const atelierShelf=MALL_ATELIER.shelves;
const shelfSight=roomBoom([[atelierShelf[0],0,atelierShelf[2],atelierShelf[1],2.13,atelierShelf[3]]],.12);
const atelierInset=.69,atelierMinView=1.52,atelierTurn=Math.PI/12;

export function atelierEyeClear(p,h,x,y,z){
 const a=MALL_ATELIER,d=Math.hypot(x-p.x,z-p.z);
 return x>=a.west+atelierInset&&x<=a.east-atelierInset&&
  z>=a.south+atelierInset&&z<=a.north-atelierInset&&
  d>=atelierMinView&&shelfSight(p.x,h,p.z,x,y,z)===1;
}

export function atelierChaseEye(p,h,yaw,pitch,distance,previous){
 const a=MALL_ATELIER,flat=Math.cos(pitch)*distance;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const eye=(angle)=>{
  const x=clamp(p.x+Math.sin(angle)*flat,a.west+atelierInset,a.east-atelierInset);
  const z=clamp(p.z+Math.cos(angle)*flat,a.south+atelierInset,a.north-atelierInset);
  const d=Math.hypot(x-p.x,z-p.z);
  return {x,y:h+Math.tan(pitch)*d,z,d};
 };
 const desired=eye(yaw);
 if(atelierEyeClear(p,h,desired.x,desired.y,desired.z))return desired;
 // A pinched boom should slide along the wall rather than rise over
 // the character's head. Try the smallest angular detour first.
 const viewSide=previous&&Math.sin(Math.atan2(previous.x-p.x,previous.z-p.z)-yaw)<0?-1:1;
 let best=null;
 for(let step=1;step<=12;step++){
  for(const side of [viewSide,-viewSide]){
   const c=eye(yaw+side*step*atelierTurn);
   if(shelfSight(p.x,h,p.z,c.x,c.y,c.z)!==1)continue;
   if(c.d>=atelierMinView+.22)return c;
   if(!best||c.d>best.d)best=c;
  }
 }
 return best??desired;
}

export function inMallAtelier(p){return mallRoomAt(p)===MALL_ATELIER;}
export function inMall(p){return mallRoomAt(p)!==null;}
export function mallShelter(p,inside=inMall(p)){
 return !p?0:doorShelter(inside,MALL.east-p.x,p.z,MALL.doorSouth,MALL.doorNorth,p.y,.05);
}
export function mallCounter(p){
 if(!inMall(p)||p.moving||p.target)return null;
 return MALL.counters.find(({id})=>Math.hypot(p.x-MALL[id].x,p.z-MALL[id].z)<1.35)?.id??null;
}
