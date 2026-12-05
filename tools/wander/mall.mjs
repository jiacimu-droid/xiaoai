import {createWalkSurface} from './world-core.mjs';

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
export const MALL_GOODS={
 lilac:{name:'雾紫校服配色',department:'fashion',price:22,description:'低饱和的雾紫。可从主角衣柜换穿。',uniform:0xcaa5e4},
 cream:{name:'奶油校服配色',department:'fashion',price:22,description:'暖米色。可从主角衣柜换穿。',uniform:0xf9e0b5},
 ribbon:{name:'雾粉发带',department:'fashion',price:14,description:'薄绸打成的双尾结。'},
 brooch:{name:'月牙胸针',department:'jewelry',price:20,description:'香槟金镶一颗玻璃珠。'},
 lantern:{name:'琥珀小夜灯',department:'home',price:28,description:'摆在家里会亮起一小片暖光。'},
 vase:{name:'铃兰花瓶',department:'home',price:18,description:'青釉细口瓶，插着两枝铃兰。'},
};
export function mallLayout(layout){
 if(!layout?.riverWalk||layout.mall)return layout;
 const m=MALL,anchor=layout.nodes.find(n=>n.id==='river_west_2');
 if(!anchor||anchor.x!==-49.1||anchor.z!==23)return layout;
 const wall=.22;
 const blockers=[
  [m.west,m.east,m.south,m.south+wall],[m.west,m.east,m.north-wall,m.north],
  [m.west,m.west+wall,m.south,m.north],[m.east-wall,m.east,m.south,m.doorSouth],
  [m.east-wall,m.east,m.doorNorth,m.north],
  ...m.counters.map(c=>[c.x-2,c.x+2,c.z-.64,c.z+.64]),
  ...m.displays.map(o=>[o.x-o.w/2,o.x+o.w/2,o.z-o.d/2,o.z+o.d/2]),
 ];
 const x=-74.5,z=13.5,width=98,depth=85,step=.25;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const px=x+(i%width)*step,pz=z+Math.floor(i/width)*step;
  return pz>=m.south&&pz<=m.north&&px<=m.east&&px>=m.west||
   pz>=m.doorSouth&&pz<=m.doorNorth&&px>=m.east-.5&&px<=-50.1?5:null;
 });
 const terrain={...layout.terrain,mallSurvey:{x,z,width,depth,step,cm},
  obstacles:[...(layout.terrain.obstacles??[]),...blockers]};
 const aisleEntry=point('island_east',-60.6,25),aisleTurn=point('island_west',-64.6,25);
 const nodes=[m.entry,m.lobby,m.fashion,m.jewelry,m.home,aisleEntry,aisleTurn];
 const links=[[anchor,m.entry],[m.entry,m.lobby],[m.lobby,m.fashion],[m.lobby,m.jewelry],
  [m.lobby,aisleEntry],[aisleEntry,aisleTurn],[aisleTurn,m.home],
  [m.fashion,m.home],[m.jewelry,m.home]];
 const ground=createWalkSurface(terrain);
 if(nodes.some(n=>layout.nodes.some(old=>old.id===n.id)||!ground.allowed(n.x,n.z))||
    links.some(([a,b])=>!ground.clearLine(a,b)||!ground.clearLine(b,a)))return layout;
 return {...layout,mall:true,terrain,nodes:[...layout.nodes,...nodes],edges:[...layout.edges,...links.map(([a,b])=>[a.id,b.id])]};
}
export function inMall(p){
 const m=MALL;
 return !!p&&p.x>m.west+.3&&p.x<m.east-.3&&p.z>m.south+.3&&p.z<m.north-.3&&Math.abs(p.y-.05)<.2;
}
export function mallCounter(p){
 if(!inMall(p)||p.moving||p.target)return null;
 return MALL.counters.find(({id})=>Math.hypot(p.x-MALL[id].x,p.z-MALL[id].z)<1.35)?.id??null;
}
