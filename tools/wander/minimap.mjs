import {MALL,MALL_ATELIER,inMall,inMallAtelier} from './mall.mjs';
import {HOME,inHome} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE,inBedroom,inHomeLounge} from './home-bedroom.mjs';
import {SHOP,inShop} from './corner-shop.mjs';
import {RECORD,inRecordShop} from './record-shop.mjs';

export const MAP_HOME=HOME.points.player.id;
export const MAP_BEDROOM=BEDROOM.points.player.id;
const RADIUS=23,LOCATION_RADIUS=24,LOCATION_CELL=32;
export const RESIDENT_DOT='#e7a9c0';
export const COMPANION_DOT='#8fe5df';
const finitePoint=p=>!!p&&[p.x,p.y,p.z].every(Number.isFinite);
export function miniMapCompanion(player,companion){
 if(!finitePoint(player)||!finitePoint(companion)||Math.abs(player.y-companion.y)>=.65||
    Math.hypot(player.x-companion.x,player.z-companion.z)>=RADIUS)return null;
 return companion;
}
export function drawCompanionDot(ctx,x,y){
 // A hollow ring is distinct from the player arrow, pin and resident diamonds.
 ctx.beginPath();ctx.arc(x,y,4.25,0,Math.PI*2);
 ctx.strokeStyle='#182230';ctx.lineWidth=3.3;ctx.stroke();
 ctx.strokeStyle=COMPANION_DOT;ctx.lineWidth=1.55;ctx.stroke();
}
const companionMoved=(a,b)=>!!a!==!!b||!!a&&Math.hypot(a.x-b.x,a.z-b.z)>=.4;
const indoorSites=[
 [MALL.lobby.id,inMall],[SHOP.points.inside.id,inShop],[RECORD.points.foyer.id,inRecordShop],
];
// Interior names come from the same real spaces and map pins as navigation.
// A nearby outside street or a different floor cannot select a counter.
function indoorLocation(player,places){
 for(const [id,inside] of indoorSites){
  if(!inside(player))continue;
  const venue=places.find(place=>place.id===id);
  if(!venue)continue;
  let pin=venue,meters=.62;
  // A real loaded-layout venue advertises its own indoor pins; a previous
  // asset pack with just a street marker should not claim an interior.
  let hasInterior=false;
  for(const item of places){
   if(item.indoorParent!==id)continue;
   hasInterior=true;
   const p=item.point;
   if(Math.abs(p.y-player.y)>.19)continue;
   const d=Math.hypot(p.x-player.x,p.z-player.z);
   if(d<meters){pin=item;meters=d;}
  }
  if(hasInterior||id===MALL.lobby.id)return {name:pin.name,place:pin};
 }
 return null;
}
export function miniMapLocation(player,places,outdoor=places){
 if(!player)return {name:'街区地图',place:null};
 const home=places.find(p=>p.id===MAP_HOME);
 const lounge=places.find(p=>p.id===HOME_LOUNGE.points.rug.id);
 if(lounge&&inHomeLounge(player))return {name:'家 · 临水客厅',place:lounge};
 if(inBedroom(player)){
  const bed=places.find(p=>p.id===MAP_BEDROOM);
  if(bed||home)return {name:'家 · 卧室',place:bed??home};
 }
 if(home&&inHome(player))return {name:'家 · 河畔小屋',place:home};
 const atelier=places.find(p=>p.id===MALL_ATELIER.bench.id);
 if(atelier&&inMallAtelier(player))return {name:atelier.name,place:atelier};
 const indoor=indoorLocation(player,places);if(indoor)return indoor;
 let nearest=null,best=LOCATION_RADIUS;
 for(const p of outdoor){
  if(p.resident||p.indoorParent)continue;
  const q=p.point;
  const d=Math.hypot(player.x-q.x,player.z-q.z,2*(player.y-q.y));
  if(d<best){best=d;nearest=p;}
 }
 const outsideVenue=nearest&&indoorSites.some(([id])=>id===nearest.id);
 return {name:nearest?(best<3&&!outsideVenue?nearest.name:nearest.name+'附近'):'东京街区',place:nearest};
}
// A place that can win the exact 24 m query belongs to every cell its
// range touches. Push in source order so equal distances keep the same pin.
export function createMiniMapLocator(places){
 const cells=new Map(),empty=[];
 const cell=n=>Math.floor(n/LOCATION_CELL);
 for(const place of places){
  if(place.resident||place.indoorParent)continue;
  const {x,z}=place.point;
  const x0=cell(x-LOCATION_RADIUS),x1=cell(x+LOCATION_RADIUS),
        z0=cell(z-LOCATION_RADIUS),z1=cell(z+LOCATION_RADIUS);
  if(![x0,x1,z0,z1].every(Number.isSafeInteger))continue;
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
   const key=i+':'+j;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(place);
  }
 }
 let last=null;
 return player=>{
  if(!player)return miniMapLocation(player,places);
  const {x,y,z}=player;
  if(last&&x===last.x&&y===last.y&&z===last.z)return last.value;
  const i=cell(x),j=cell(z);
  const candidates=Number.isSafeInteger(i)&&Number.isSafeInteger(j)?cells.get(i+':'+j)??empty:places;
  const value=miniMapLocation(player,places,candidates);
  last={x,y,z,value};
  return value;
 };
}
export function mapPoint(player,point,w,h){
 const scale=Math.min(w,h)/(2*RADIUS);
 return [w/2+(point.x-player.x)*scale,h/2+(point.z-player.z)*scale];
}
// This geometry is immutable for the installed pack. The little canvas
// shouldn't traverse the entire city graph every time the player moves.
const ROAD_CELL=32;
export function indexMapRoads(roads){
 const cells=new Map(),wide=[];
 for(const edge of roads){
  const [a,b]=edge;
  const west=Math.min(a.x,b.x),east=Math.max(a.x,b.x),south=Math.min(a.z,b.z),north=Math.max(a.z,b.z);
  const item={edge,west,east,south,north};
  const x0=Math.floor(west/ROAD_CELL),x1=Math.floor(east/ROAD_CELL);
  const z0=Math.floor(south/ROAD_CELL),z1=Math.floor(north/ROAD_CELL);
  // Long edges can cross the window while both ends are off-screen. Keep
  // these in a bounded insertion fallback instead of dropping or duplicating them.
  if(![x0,x1,z0,z1].every(Number.isSafeInteger)||(x1-x0+1)*(z1-z0+1)>64){wide.push(item);continue;}
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
   const key=x+':'+z;let cell=cells.get(key);
   if(!cell){cell=[];cells.set(key,cell);}
   cell.push(item);
  }
 }
 return (player,w,h)=>{
  const scale=Math.min(w,h)/(2*RADIUS);
  if(!(scale>0)||![w,h,player?.x,player?.z].every(Number.isFinite))return [];
  // Extra two CSS pixels preserve antialiased strokes clipping the canvas edge.
  const dx=(w/2+2)/scale,dz=(h/2+2)/scale;
  const west=player.x-dx,east=player.x+dx,south=player.z-dz,north=player.z+dz;
  const x0=Math.floor(west/ROAD_CELL),x1=Math.floor(east/ROAD_CELL);
  const z0=Math.floor(south/ROAD_CELL),z1=Math.floor(north/ROAD_CELL);
  if(![x0,x1,z0,z1].every(Number.isSafeInteger)||(x1-x0+1)*(z1-z0+1)>128)return roads;
  const visible=new Set();
  const consider=r=>{
   if(r.west<=east&&r.east>=west&&r.south<=north&&r.north>=south)visible.add(r.edge);
  };
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
   const cell=cells.get(x+':'+z);if(cell)for(const r of cell)consider(r);
  }
  for(const r of wide)consider(r);
  return visible;
 };
}
export function residentMapDots(player,sites,loaded){
 if(!player||!loaded?.length||!Array.isArray(sites))return [];
 return sites.filter(r=>loaded.includes(r.id)&&r.p&&[r.p.x,r.p.y,r.p.z].every(Number.isFinite)&&
  Math.abs(r.p.y-player.y)<.5&&Math.hypot(r.p.x-player.x,r.p.z-player.z)<RADIUS)
  .map(({id,p})=>({id,x:p.x,y:p.y,z:p.z}));
}
const movingDots=(a,b)=>a.length!==b.length||a.some((p,i)=>p.id!==b[i].id||
 Math.hypot(p.x-b[i].x,p.z-b[i].z)>=.45);
export function mountMiniMap(doc,{layout,places,open,dock,remainingRoute,residents,now=()=>performance.now(),panel='routeAtlas'}){
 const host=dock;
 if(!host||!places.length)return {refresh(){}};
 const create=(tag,parent,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;parent.append(n);return n;};
 const mini=create('div',host);mini.id='miniMap';mini.hidden=true;
 const map=create('button',mini);map.id='miniMapButton';map.type='button';map.setAttribute('aria-label','打开街区地图');
 map.setAttribute('aria-haspopup','dialog');map.setAttribute('aria-controls',panel);
 const canvas=create('canvas',map);canvas.setAttribute('aria-hidden','true');
 const label=create('span',map,'街区地图');label.id='miniMapLocation';
 host.prepend(mini);
 const home=places.find(p=>p.id===MAP_HOME),locate=createMiniMapLocator(places);
 const nodes=new Map(layout.nodes.map(node=>[node.id,node]));
 const roads=layout.edges.map(([a,b])=>[nodes.get(a),nodes.get(b)]).filter(([a,b])=>a&&b);
 const showRoads=indexMapRoads(roads);
 const ctx=canvas.getContext('2d');
 let previous=null,near=null,routeTarget=null,routePlace=null,seenW=0,seenH=0,residentAt=-Infinity,dots=[],drawnDots=[],cachedRoute=null,drawnCompanion=null;
 map.onclick=()=>open(places.find(p=>p.id===routePlace)?.id??near?.id);
 const css=create('style',doc.head);
 css.textContent=`
 #miniMap{pointer-events:auto}
 #miniMap #miniMapButton{display:block;width:100%;min-height:0;padding:0;border-radius:11px;overflow:hidden;
  border:1px solid #e6e0dda1;background:#182230e9;box-shadow:0 2px 7px #15162555;text-align:left}
 #miniMap canvas{display:block;width:100%;height:clamp(45px,17dvh,77px)}
 #miniMapLocation{display:block;padding:2px 6px 4px;font-size:11px;line-height:1.25;color:#fff5e5;overflow:hidden;text-overflow:ellipsis}
 #atlasMarkers .atlas-pin.map-home-pin{z-index:2;color:#fff1c8}
 #atlasMarkers .atlas-pin.map-home-pin::before{content:'⌂';transform:none;display:grid;place-items:center;width:21px;height:21px;border-radius:5px;background:#6a4b31;color:#ffecc2;font-weight:700;border-color:#ffe6ab}
 #atlasMarkers .atlas-pin[data-map-label]::after{content:attr(data-map-label);position:absolute;top:31px;left:50%;transform:translateX(-50%);font-size:10px;line-height:1.2;white-space:nowrap;padding:2px 4px;border-radius:4px;background:#161c2be0;color:#fff0d3;pointer-events:none}
 `;
 return {refresh(player,target,loaded,placeId=target,companion){
  if(!player||!ctx)return;
  routeTarget=target&&player.target===target?target:null;
  routePlace=routeTarget?placeId:null;
  const clean=doc.getElementById('chrome')?.classList.contains('clean');
  if(clean)return;
  if(mini.hidden)mini.hidden=false;
  const loc=locate(player);near=loc.place;
  if(label.textContent!==loc.name)label.textContent=loc.name;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const unchanged=previous&&seenW===w&&seenH===h&&routeTarget===previous.target&&
    Math.hypot(player.x-previous.x,player.z-previous.z)<.42&&Math.abs(player.y-previous.y)<.35&&
    Math.abs((player.yaw??0)-previous.yaw)<.18;
  if(residents){
   const time=now();
   if(!loaded?.length){dots=[];residentAt=-Infinity;}
   else if(time-residentAt>=280){
    dots=residentMapDots(player,residents(),loaded);residentAt=time;
   }
  }
  const mate=miniMapCompanion(player,companion);
  if(unchanged&&!movingDots(dots,drawnDots)&&!companionMoved(mate,drawnCompanion))return;
  if(!unchanged){
   cachedRoute=routeTarget?remainingRoute?.(routeTarget):null;
   previous={x:player.x,y:player.y,z:player.z,yaw:player.yaw??0,target:routeTarget};seenW=w;seenH=h;
  }
  drawnDots=dots;drawnCompanion=mate?{x:mate.x,z:mate.z}:null;
  const dpr=Math.min(1.5,globalThis.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const xy=p=>mapPoint(player,p,w,h);
  const nearby=p=>Math.abs(p.y-player.y)<2.75;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#212d40';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#93a3bc9c';ctx.lineWidth=1.4;ctx.lineCap='round';ctx.beginPath();
  for(const [a,b] of showRoads(player,w,h)){
   if(!(nearby(a)||nearby(b)))continue;
   ctx.moveTo(...xy(a));ctx.lineTo(...xy(b));
  }
  ctx.stroke();
  // Read just the remaining waypoints, only when the small canvas redraws.
  // A route saved at departure would keep drawing the streets already walked.
  const preview=cachedRoute;
  if(preview?.length>1){
   ctx.strokeStyle='#ffd590';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(...xy(preview[0]));
   for(const p of preview.slice(1))ctx.lineTo(...xy(p));
   ctx.stroke();
  }
  for(const place of places){
   if(place.resident||!nearby(place.point))continue;
   const [x,y]=xy(place.point);if(x<5||y<5||x>w-5||y>h-5)continue;
   ctx.fillStyle=place===home?'#ffdc9b':'#acc6df';ctx.beginPath();ctx.arc(x,y,place===home?3.4:2.2,0,Math.PI*2);ctx.fill();
  }
  for(const p of dots){
   const [x,y]=xy(p);
   if(x<5||y<5||x>w-5||y>h-5)continue;
   ctx.fillStyle=RESIDENT_DOT;ctx.beginPath();ctx.moveTo(x,y-3.4);ctx.lineTo(x+3.4,y);
   ctx.lineTo(x,y+3.4);ctx.lineTo(x-3.4,y);ctx.closePath();ctx.fill();
  }
  if(mate){
   const [x,y]=xy(mate);
   if(x>=5&&y>=5&&x<=w-5&&y<=h-5)drawCompanionDot(ctx,x,y);
  }
  ctx.save();ctx.translate(w/2,h/2);ctx.rotate(Math.PI-(player.yaw??0));ctx.fillStyle='#f4d8e8';
  ctx.strokeStyle='#171d2c';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4.6,4.8);
  ctx.lineTo(0,2.6);ctx.lineTo(-4.6,4.8);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
  ctx.fillStyle='#edf0ff';ctx.font='10px system-ui';ctx.fillText('北',w-18,12);
 }};
}
