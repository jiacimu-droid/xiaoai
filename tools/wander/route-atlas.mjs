import {createWalkSurface} from './world-core.mjs';
import {postcardPlan} from './postcards.mjs';
import {PHOTO,photoPlan} from './street-photo.mjs';
import {orbitGestures} from './orbit-gestures.mjs';
import {COMPANION_DOT,MAP_BEDROOM,MAP_HOME,drawCompanionDot,miniMapLocation} from './minimap.mjs';
import {EAST_AVENUE} from './east-avenue.mjs';
import {SHOP,inShop} from './corner-shop.mjs';
import {RECORD,inRecordShop} from './record-shop.mjs';
import {MALL,MALL_ATELIER,MALL_NAME,inMall} from './mall.mjs';
import {HOME} from './home-room.mjs';
import {RIVER_BENCH} from './river-bench.mjs';
import {RIVER_JOG} from './river-jog.mjs';
import {BEDROOM,HOME_LOUNGE} from './home-bedroom.mjs';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const initialYaw=-.16,initialPitch=.63;
const indoorStops=new Map([
 [MALL.lobby.id,[
  [MALL.fashion.id,'百货 · 衣饰柜台','从玻璃门厅进店，在衣饰柜台挑衣服配色和发带。'],
  [MALL.jewelry.id,'百货 · 饰品柜台','走到饰品柜台看看月牙胸针等小配饰。'],
  [MALL.home.id,'百货 · 家居柜台','绕过门厅中央的展台，到家居柜台挑家里的用品。'],
  [MALL_ATELIER.bench.id,'百货 · 织物工作室','穿过百货后面的木门，里面有裁布台、布料架和暖灯。'],
 ]],
 [RECORD.points.foyer.id,[
  [RECORD.points.deck.id,'唱片铺 · 唱机','进唱片铺走到唱机边，可以选唱片；一起听仍需要同伴到位。'],
 ]],
 [SHOP.points.inside.id,[
  [SHOP.points.aisle.id,'食品店 · 饭团货架','穿过门口到木架前，看看昆布和三文鱼饭团。'],
  [SHOP.points.till.id,'食品店 · 收银台','穿过门口和货架，走到实物收银台。'],
 ]],
]);
const bench=RIVER_BENCH.ready.player.id;
const memoirStops=new Map([
 ['photo',PHOTO.player],['river-photo',bench],['sofa-photo',HOME_LOUNGE.points.rug.id],
]);
export function memoirPhotoPlace(page,places){
 const id=memoirStops.get(page);
 return id?places.find(place=>place.id===id)??null:null;
}
const streetStops=[
 [MAP_HOME,'家 · 河畔小屋','你们在这条街的家。可以歇脚、点灯，把买到的东西摆上书桌。'],
 [MAP_BEDROOM,'家 · 卧室','沿河进小屋，再穿过客厅走到自己的床边。到后点「躺下休息」就能躺下。'],
 [HOME_LOUNGE.points.rug.id,'河畔小屋 · 临水客厅','从旧客厅经过卧室，进门就是看得见河的宽客厅。'],
 ['s5','西街灯','老街西侧第一盏灯。可以从这里开始找信纸。'],
 ['n9','东街灯','街的另一头。站近街灯就能照亮路面。'],
 ['n7','老街中央','两盏街灯之间的主街，小花常在这一带看橱窗。'],
 ['n12','旧鸟居','老街东端的鸟居，可以在这里把首段故事收入纪念册。'],
 ['tea_street','西边茶间','木门后有茶桌和相框。可以坐下，和同伴喝杯热茶。'],
 [bench,'河畔长椅','沿河走到长椅旁，可坐下休息或拍照。绑定的同伴在附近站稳后，可邀请对方一起靠肩看河。'],
 ['river_view','河畔步道','沿河往前走，尽头是能看水的观景台。'],
 [RIVER_JOG.tracks.player.finish.id,'河畔短舞','走到河畔的浅色站位，等同伴在附近停稳，再邀请他一起跳。'],
 [MALL.lobby.id,MALL_NAME,'穿过河畔的玻璃门厅，里面有衣饰、珠宝和家居三个柜台。'],
 [RECORD.points.foyer.id,'河畔唱片铺','沿河步行到店门，从门口走进去。'],
 [SHOP.points.inside.id,'街角食品饮品店','银灯街里的小店，进门可以挑饭团或一起补货。'],
 ['newstreet_0','银灯街口','从老街走进新街，街角有贩卖机和老屋信箱。'],
 ['vending_wait','街角贩卖机','银灯街转角，可以买饮料、歇一会儿。'],
 [PHOTO.player,'街灯合影点','沿银灯街走到灯下，两个人可以分别在两个合影位站好。'],
 ['mail_front','老屋信箱','可以把街灯合影和一句话封在这里。'],
 ['next_street_15','灯下路口','新街尽头的长路，适合一起散步。'],
 ['metro_mouth','地铁西口','站外有黄色出口牌，叶言在这附近等人。'],
 ['arcade_entry','东广场街机房','东广场的两台街机。认完广场上的街牌就能进店。'],
 [EAST_AVENUE.id,EAST_AVENUE.label,'从地铁东口出来，沿广场北边的长街走到街尾，可以从另一侧绕回。'],
 ['south_rear_court','南街后巷','绕到灯町背面，一条更安静的旧街。'],
];
// Reaching a map waypoint never proves that a person is within speaking range.
export function atlasArrivalText(place,landingId,talkable,liveResident=false){
 if(place.residentId){
  if(talkable)return '可以打招呼 · '+place.name;
  const arrived=place.roaming?(liveResident?'已到刚才看到的位置':'已到常去街区'):'到了见面点';
  return arrived+' · '+place.name+'暂不在身边';
 }
 return (landingId===place.id?'已到达 · ':'已到附近 · ')+place.name;
}

export function atlasPlaces(layout,residents=[]){
 const nodes=new Map(layout.nodes.map(n=>[n.id,n]));
 const destinations=Array.isArray(layout.destinations)?layout.destinations.filter(d=>typeof d?.label==='string'&&d.label.trim().length&&d.label.trim().length<=12):[];
 const seen=new Set();
 const photoAvailable=Array.isArray(layout.chunks)&&!!photoPlan(layout);
 const stops=streetStops.flatMap(stop=>{
  const [id]=stop;
  const available=id===MALL.lobby.id?layout.mall:id===RECORD.points.foyer.id?layout.recordShop:
   id===SHOP.points.inside.id?layout.cornerShop:false;
  return available&&nodes.has(id)?[stop,...indoorStops.get(id).map(row=>[...row,false,id])]:[stop];
 });
 const posters=(postcardPlan(layout)??[]).map(({spec,point})=>[point.id,spec.label,
  '拍下旧店门口的原街海报，收进纪念册，或挂进河畔小屋的相框。']);
 return [...stops,...posters,...destinations.map(d=>[d.id,d.label.trim(),'沿街步行到这个地点。']),
  ...residents.map(r=>[r.meet.id,r.name,'通常能在'+r.area+'遇见这位街坊。',r.id,undefined,!!r.patrol])]
  .filter(([id])=>nodes.has(id)&&(id!==MAP_BEDROOM||layout.bedroom)&&(id!==bench||layout.riverBenchSeats?.player?.ready===bench)&&(id!==PHOTO.player||photoAvailable)&&!seen.has(id)&&seen.add(id))
  .map(([id,name,description,resident=false,indoorParent,roaming])=>({id,name,description,resident:!!resident,point:nodes.get(id),...(resident?{residentId:resident}:{}),...(roaming?{roaming}:{}),...(indoorParent?{indoorParent}:{})}));
}
const indoorTips=new Map([
 [MALL.lobby.id,{inside:inMall,line:'去雾汀百货逛逛吧。沿玻璃门厅走进去，能看到几个不同的柜台。'}],
 [RECORD.points.foyer.id,{inside:inRecordShop,line:'沿河有家唱片铺。门开着，走进去可以听会儿唱片。'}],
 [SHOP.points.inside.id,{inside:inShop,line:'银灯街的食品饮品店可以进。走过门前那两步，就能去柜台挑点吃的。'}],
]);
// Ask only at the moment of conversation. Use walked distance, not the
// straight line through walls, and never recommend the room we are in.
export function indoorDirections(places,player,preview){
 if(!player||!Array.isArray(places))return null;
 let best=null;
 for(const place of places){
  const hint=indoorTips.get(place.id);
  if(!hint||hint.inside(player))continue;
  const route=preview(place.id);
  if(!Array.isArray(route)||route.length<2)continue;
  let length=0;
  for(let i=1;i<route.length;i++)length+=Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y,route[i].z-route[i-1].z);
  if(Number.isFinite(length)&&length>=.4&&(!best||length<best.length))best={id:place.id,name:place.name,line:hint.line,length};
 }
 return best;
}
// Keep only one bounded bitmap. Live positions and route lines never enter
// it, so updating those overlays doesn't reproject the city's geography.
export function atlasBackdrop(makeCanvas){
 let layer=null,key=null;
 const clear=()=>{
  if(layer){layer.width=0;layer.height=0;}
  layer=key=null;
 };
 return {clear,paint(target,{width,height,dpi,camera},render){
  const direct=()=>render(target);
  if(width*height>1_000_000){clear();direct();return;}
  const next=[width,height,dpi,...camera];
  try{
   if(!key||!next.every((v,i)=>v===key[i])){
    if(!layer)layer=makeCanvas();
    layer.width=width;layer.height=height;
    const ctx=layer.getContext('2d');
    if(ctx){
     ctx.setTransform(dpi,0,0,dpi,0,0);
     render(ctx);key=next;
    }else clear();
   }
   if(key){target.drawImage(layer,0,0,width/dpi,height/dpi);return;}
  }catch{clear();}
  direct();
 }};
}
// World-plane projection/inverse for gestures. Keeping the same point
// under the pinch midpoint lets two fingers slide over the zoomed streets.
export function atlasProjection(bounds,w,h,yaw,pitch,zoom,center){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const focus=center??{x:(bounds.west+bounds.east)/2,z:(bounds.south+bounds.north)/2};
 const east=bounds.east-bounds.west,north=bounds.north-bounds.south;
 const scale=Math.max(.001,Math.min((w-70)/Math.max(1,Math.abs(cy)*east+Math.abs(sy)*north),
  (h-54)/Math.max(1,(Math.abs(sy)*east+Math.abs(cy)*north)*sp))*zoom);
 const far=Math.max(180,east+north)*2.8;
 return {
  focus,
  point(p){
   const x=p.x-focus.x,z=p.z-focus.z,depth=z*cy-x*sy,per=1+depth/far;
   return [w/2+(x*cy+z*sy)*scale*per,h/2+(depth*sp-p.y*cp*1.7)*scale*per];
  },
  ground(x,y){
   const t=(y-h/2)/(scale*sp);
   const s=Math.sqrt(Math.max(.1,1+4*t/far));
   const depth=2*t/(1+s),side=(x-w/2)/(scale*(1+depth/far));
   return {x:focus.x+side*cy-depth*sy,z:focus.z+side*sy+depth*cy};
  },
 };
}
export function atlasPinchFocus(bounds,w,h,yaw,pitch,fromZoom,toZoom,center,x,y,dx,dy){
 if(toZoom===1)return null;
 const before=atlasProjection(bounds,w,h,yaw,pitch,fromZoom,center);
 const after=atlasProjection(bounds,w,h,yaw,pitch,toZoom,center);
 const old=before.ground(x-dx,y-dy),now=after.ground(x,y);
 return {x:clamp(after.focus.x+old.x-now.x,bounds.west,bounds.east),
  z:clamp(after.focus.z+old.z-now.z,bounds.south,bounds.north)};
}
// Only ordinary map navigation may use a nearby surveyed endpoint.
// Preserve exact stops for puzzle, pose and role actions.
export function atlasLanding(place,companion,candidates,route,clearLine,activeId){
 if(activeId){
  const path=route(activeId);
  return path?{id:activeId,path}:null;
 }
 const path=route(place.id);
 if(path)return {id:place.id,path};
 const target=place.point;
 if(place.resident||!companion||companion.moving||companion.target||!target||
    Math.abs(target.y-companion.y)>.18||Math.hypot(target.x-companion.x,target.z-companion.z)>=.8)return null;
 const nearby=candidates
  .filter(p=>p.id!==target.id&&Math.abs(p.y-target.y)<=.18&&Math.hypot(p.x-target.x,p.z-target.z)<=2.25&&
    Math.hypot(p.x-companion.x,p.z-companion.z)>=.8)
  .sort((a,b)=>Math.hypot(a.x-target.x,a.z-target.z)-Math.hypot(b.x-target.x,b.z-target.z))
  .slice(0,4);
 for(const p of nearby){
  if(!clearLine(p,target))continue;
  const path=route(p.id);
  if(path)return {id:p.id,path};
 }
 return null;
}
// Group projected 40px touch targets, not world coordinates. A pin joins
// the nearest overlapping anchor rather than merging a chain of distant
// locations; only anchors take taps and their hit areas cannot overlap.
export function atlasPinGroups(markers,hitSize=40){
 const groups=[];
 for(const marker of markers){
  let group=null,nearest=Infinity;
  for(const candidate of groups){
   const dx=Math.abs(candidate[0].x-marker.x),dy=Math.abs(candidate[0].y-marker.y);
   if(dx>=hitSize||dy>=hitSize)continue;
   const dist=dx*dx+dy*dy;
   if(dist<nearest){group=candidate;nearest=dist;}
  }
  if(group)group.push(marker);else groups.push([marker]);
 }
 return groups;
}

export function mountRouteAtlas(doc,{layout,places,runtime,walk,prepare,greet,navigating=()=>null,stopNavigation}){
 const dialog=doc.getElementById('routeAtlas'),plot=doc.getElementById('atlasPlot');
 const canvas=doc.getElementById('atlasDrawing'),map=doc.getElementById('atlasMarkers');
 const list=doc.getElementById('atlasPlaces'),name=doc.getElementById('atlasPlaceName');
 const description=doc.getElementById('atlasDescription'),distance=doc.getElementById('atlasDistance');
 const go=doc.getElementById('atlasGo'),ctx=canvas.getContext('2d');
 const resetControl=doc.getElementById('atlasReset');
 const locateMate=doc.createElement('button');locateMate.id='atlasLocateCompanion';locateMate.type='button';
 locateMate.textContent='找同伴';locateMate.hidden=true;
 locateMate.setAttribute('aria-label','把地图移到同伴位置');
 resetControl.parentElement?.insertBefore(locateMate,resetControl);

 const cluster=doc.createElement('section');cluster.id='atlasClusterChoices';cluster.hidden=true;
 const clusterTitle=doc.createElement('h3');clusterTitle.id='atlasClusterTitle';
 clusterTitle.textContent='这里有几个地点';cluster.setAttribute('aria-labelledby',clusterTitle.id);
 const cancelCluster=doc.createElement('button');cancelCluster.type='button';cancelCluster.textContent='返回全部地点';
 const clusterTop=doc.createElement('header');clusterTop.append(clusterTitle,cancelCluster);
 const clusterOptions=doc.createElement('div');cluster.append(clusterTop,clusterOptions);list.before(cluster);
 const style=doc.createElement('style');
 style.textContent=`
 #atlasMarkers .atlas-pin[hidden]{display:none}
 #atlasMarkers .atlas-pin[data-cluster-count][aria-expanded]::before{content:attr(data-cluster-count);transform:none;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#474361;color:#fff0df;border:1px solid #f0cdbb;font-size:12px;font-weight:700}
 #atlasMarkers .atlas-pin[data-cluster-count][aria-expanded=true]::before{background:#edbcd0;color:#271c34}
 #atlasClusterChoices{margin:7px 0 5px;padding:6px 8px;border:1px solid #b9abca66;border-radius:9px;background:#292439}
 #atlasClusterChoices header{display:flex;gap:8px;align-items:center;justify-content:space-between;margin-bottom:4px}
 #atlasClusterChoices h3{font-size:13px;margin:0}
 #atlasClusterChoices div{display:flex;flex-wrap:wrap;gap:6px;max-height:35dvh;overflow:auto;padding-bottom:1px}
 #atlasClusterChoices button{white-space:nowrap;min-height:36px;flex:none}
 #atlasPlaces[hidden],#atlasClusterChoices[hidden]{display:none}
 `;
 doc.head.append(style);
 let openCluster=null;
 const clusters=new Map();
 function closeCluster(refreshPreview=false,restoreFocus=false){
  if(!openCluster)return;
  const previous=openCluster;openCluster=null;
  cluster.hidden=true;list.hidden=false;clusterOptions.replaceChildren();
  if(restoreFocus&&!previous.button.hidden)previous.button.focus({preventScroll:true});
  if(refreshPreview)refresh(true);
 }
 cancelCluster.onclick=()=>closeCluster(true,true);
 function openNearby(pick,button){
  if(!dialog.open||doc.hidden)return;
  if(openCluster?.key===pick.key){closeCluster(true,true);return;}
  openCluster={key:pick.key,button};cluster.hidden=false;list.hidden=true;
  clusterTitle.textContent='附近的 '+pick.members.length+' 个地点';
  clusterOptions.replaceChildren();
  for(const {place} of pick.members){
   const option=doc.createElement('button');option.type='button';option.textContent=place.name;
   option.dataset.atlasClusterPlace=place.id;
   option.onclick=()=>{
    if(!dialog.open||doc.hidden||openCluster?.key!==pick.key)return;
    closeCluster();select(place);go.focus({preventScroll:true});
   };
   clusterOptions.append(option);
  }
  go.disabled=true;schedule();cluster.scrollIntoView({block:'nearest'});
  clusterOptions.firstElementChild?.focus({preventScroll:true});
 }

 const stopButton=doc.createElement('button');
 stopButton.id='atlasStopNavigation';stopButton.type='button';stopButton.hidden=true;
 stopButton.textContent='停止导航';
 go.parentElement?.append(stopButton);
 let cancellable=null;

 const byNode=new Map(layout.nodes.map(n=>[n.id,n]));
 const roads=layout.edges.map(([a,b])=>[byNode.get(a),byNode.get(b)]);
 const neighbors=new Map();
 for(const [a,b] of roads){
  if(!a||!b)continue;
  for(const [first,second] of [[a,b],[b,a]]){
   if(!neighbors.has(first.id))neighbors.set(first.id,[]);
   neighbors.get(first.id).push(second);
  }
 }
 let surface=null;
 const walkSurface=()=>surface??=createWalkSurface(layout.terrain);
 const keySpots=new Set([MAP_HOME,MAP_BEDROOM,HOME_LOUNGE.points.rug.id,'n7','n12','river_view',bench,MALL.lobby.id,RECORD.points.foyer.id,SHOP.points.inside.id,'metro_mouth','arcade_entry','south_rear_court',EAST_AVENUE.id]);
 const bounds=layout.nodes.reduce((b,n)=>({
  west:Math.min(b.west,n.x),east:Math.max(b.east,n.x),south:Math.min(b.south,n.z),north:Math.max(b.north,n.z),
 }),{west:Infinity,east:-Infinity,south:Infinity,north:-Infinity});
 const backdrop=atlasBackdrop(()=>doc.createElement('canvas'));
 let ground=null;
 const buildings=[
  [layout.riverHome,HOME,HOME.floor,HOME.ceiling+.7],
  [layout.bedroom,BEDROOM,HOME.floor,HOME.ceiling+.7],
  [layout.riverHomeLounge,HOME_LOUNGE,HOME.floor,3.10],
  [layout.mall,MALL,.05,4.65],
  [layout.mallAtelier,MALL_ATELIER,.05,MALL_ATELIER.ceiling],
  [layout.cornerShop,SHOP,SHOP.floor,2.42],
  [layout.recordShop,RECORD,RECORD.floor,RECORD.ceiling],
 ].filter(([built])=>built).map(([,box,floor,height])=>({box,floor,height}));
 const currentPosition=doc.createElement('span');
 const companionKey=doc.createElement('span');
 companionKey.textContent=' · ◌ 同伴';companionKey.style.color=COMPANION_DOT;companionKey.hidden=true;
 const legend=plot.querySelector('.atlasLegend');
 if(legend){legend.replaceChildren(doc.createElement('i'),currentPosition,companionKey);
  if(places.some(p=>p.resident))legend.append(' · 小地图粉点是附近街坊');}
 let current=places[0],zoom=1,yaw=initialYaw,pitch=initialPitch,center=null,preview=null,landing=null,player=null,companionDot=null,frame=0;
 let poll=null,lastView=null,talkReady=false;
 function getGround(){
  if(ground)return ground;
  const surface=walkSurface();
  ground=[];
  for(const [a,b] of roads){
   const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
   if(length<1.1)continue;
   for(let step=.6;step<length;step+=1.8){
    const t=step/length;
    for(const side of [-3.2,-1.5,1.5,3.2]){
     const x=a.x+dx*t-dz*side/length,z=a.z+dz*t+dx*side/length;
     if(surface.allowed(x,z))ground.push({x,z,y:surface.heightAt(x,z)??a.y,color:'#aabbd4'});
    }
   }
  }
  if(layout.riverWalk)for(let x=-38;x<=-24;x+=2)for(let z=12;z<=56;z+=2)
   ground.push({x,z,y:-.88,color:'#638fc4'});
  return ground;
 }
 function schedule(){
  if(!frame&&dialog.open&&!doc.hidden)frame=requestAnimationFrame(()=>{
   frame=0;if(dialog.open&&!doc.hidden)draw();
  });
 }
 function drawGeography(ctx,w,h,xy){
  ctx.fillStyle='#acbdde26';
  for(let y=10;y<h;y+=13)for(let x=10;x<w;x+=13)ctx.fillRect(x,y,1,1);
  for(const p of getGround()){
   const [x,y]=xy(p);
   if(x<0||x>w||y<0||y>h)continue;
   ctx.fillStyle=p.color;ctx.globalAlpha=p.color==='#638fc4'?.58:.37;
   ctx.fillRect(x,y,1.5,1.5);
  }
  ctx.globalAlpha=1;
  ctx.strokeStyle='#aab8d083';ctx.lineWidth=1.15;ctx.beginPath();
  for(const [a,b] of roads){
   const p=xy(a),q=xy(b);ctx.moveTo(...p);ctx.lineTo(...q);
  }
  ctx.stroke();
  for(const {box,floor,height} of buildings){
   const corners=[[box.west,box.south],[box.east,box.south],[box.east,box.north],[box.west,box.north]];
   const roof=corners.map(([x,z])=>xy({x,z,y:floor+height}));
   ctx.fillStyle='#71668245';ctx.strokeStyle='#d8c7dc85';ctx.lineWidth=1;ctx.beginPath();
   ctx.moveTo(...roof[0]);for(const p of roof.slice(1))ctx.lineTo(...p);
   ctx.closePath();ctx.fill();ctx.stroke();
   ctx.beginPath();
   corners.forEach(([x,z],i)=>{ctx.moveTo(...xy({x,z,y:floor}));ctx.lineTo(...roof[i]);});
   ctx.stroke();
  }
 }
 function draw(){
  const w=plot.clientWidth,h=plot.clientHeight;
  if(!w||!h||!ctx)return;
  const {focus,point:xy}=atlasProjection(bounds,w,h,yaw,pitch,zoom,center);
  const dpi=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){
   canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
  }
  ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h);
  backdrop.paint(ctx,{width:canvas.width,height:canvas.height,dpi,camera:[w,h,yaw,pitch,zoom,focus.x,focus.z]},
   layer=>drawGeography(layer,w,h,xy));
  if(!openCluster&&preview?.length>1){
   ctx.strokeStyle='#f5c1d4';ctx.lineWidth=2.6;ctx.lineJoin='round';ctx.beginPath();
   ctx.moveTo(...xy(preview[0]));for(const p of preview.slice(1))ctx.lineTo(...xy(p));
   ctx.stroke();
  }
  if(player){
   ctx.fillStyle='#81d3d5';ctx.beginPath();ctx.arc(...xy(player),4.5,0,Math.PI*2);ctx.fill();
  }
  if(companionDot){
   const [x,y]=xy(companionDot);
   if(x>=5&&x<=w-5&&y>=5&&y<=h-5)drawCompanionDot(ctx,x,y);
  }
  const occupied=[],visible=[],shown=new Set();
  clusters.clear();
  for(const [place,button] of points.slice().sort(([a],[b])=>Number(b.id===MAP_HOME)-Number(a.id===MAP_HOME)||Number(b===current)-Number(a===current))){
   const position=place===current&&landing?.liveResident?byNode.get(landing.id)??place.point:place.point;
   const [gx,gy]=xy(position),[x,y]=xy({...position,y:position.y+2.4});
   delete button.dataset.mapLabel;delete button.dataset.clusterCount;
   button.removeAttribute('aria-expanded');button.removeAttribute('aria-controls');
   button.title=place.name;button.setAttribute('aria-label',place.name+' · 地图标记');
   if(x<15||x>w-15||y<15||y>h-15||
      (place.indoorParent?place!==current:!keySpots.has(place.id)&&place!==current&&zoom===1))continue;
   visible.push({place,button,x,y,gx,gy});
  }
  let stillOpen=false;
  for(const members of atlasPinGroups(visible)){
   const {place,button,x,y,gx,gy}=members[0];
   shown.add(button);button.style.left=x+'px';button.style.top=y+'px';
   if(members.length>1){
    const key=JSON.stringify(members.map(m=>m.place.id).sort());
    clusters.set(button,{key,members});button.dataset.clusterCount=String(members.length);
    const expanded=openCluster?.key===key;
    if(expanded){stillOpen=true;openCluster.button=button;}
    button.title='附近的 '+members.length+' 个地点';
    button.setAttribute('aria-label',button.title+' · '+members.slice(0,4).map(m=>m.place.name).join('、'));
    button.setAttribute('aria-expanded',String(expanded));button.setAttribute('aria-controls',cluster.id);
   }
   ctx.strokeStyle=members.some(m=>m.place===current)?'#f5c1d4b0':'#c0bbd277';ctx.lineWidth=1;
   ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(x,y);ctx.stroke();
   if(y<h-31&&x>=30&&x<=w-30&&(place.id===MAP_HOME||members.length>1||place===current||keySpots.has(place.id))&&
      !occupied.some(([a,b])=>Math.abs(x-a)<58&&Math.abs(y-b)<28)){
    button.dataset.mapLabel=members.length>1?(place.id===MAP_HOME?'家和附近':'附近地点'):place.id===MAP_HOME?'家':place.name;
    occupied.push([x,y]);
   }
  }
  for(const [,button] of points)button.hidden=!shown.has(button);
  if(openCluster&&!stillOpen)closeCluster(true);
 }
 // Opening the atlas stops the joystick, not an itinerary already walking.
 // Refresh only while it is on screen; avoid a route search on every frame.
 const moved=(a,b)=>!a||a.node!==b.node||a.target!==b.target||a.moving!==b.moving||
  Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>=.7;
 function refresh(force=false){
  if(!current||!dialog.open||doc.hidden)return;
  const {player:origin,companion}=runtime.snapshot();
  const active=navigating();
  const target=active?.point?.id;
  cancellable=typeof stopNavigation==='function'&&target&&
    (origin.target===target||runtime.pendingRoute?.('player')?.node===target)?active:null;
  stopButton.hidden=!cancellable;
  if(cancellable)stopButton.setAttribute('aria-label','停止前往'+cancellable.place.name);
  const status=runtime.status();
  const requiresRise=(status.teaSeat?.kind??'idle')!=='idle'||status.restBusy?.player===true;
  const inRange=!!current.residentId&&!requiresRise&&!!runtime.nearbyResident?.(origin,current.residentId);
  if(!force&&!current.roaming&&lastView&&lastView.requiresRise===requiresRise&&lastView.inRange===inRange&&
    !moved(lastView.origin,origin)&&(!companion||!moved(lastView.companion,companion)))return;
  lastView={origin,companion,requiresRise,inRange};
  player=origin;
  companionDot=companion&&[companion.x,companion.y,companion.z].every(Number.isFinite)?companion:null;
  companionKey.hidden=locateMate.hidden=!companionDot;
  const updateText=(element,line)=>{if(element.textContent!==line)element.textContent=line;};
  updateText(currentPosition,'当前位置：'+miniMapLocation(player,places).name);
  const activeId=active?.place.id===current.id&&origin.target===active.point.id?active.point.id:null;
  talkReady=inRange&&typeof greet==='function';
  const live=!inRange&&!activeId&&current.roaming?runtime.residentRoute?.(current.residentId):null;
  landing=inRange?null:live??atlasLanding(current,companion,neighbors.get(current.id)??[],
   id=>runtime.routePreview('player',id),(a,b)=>walkSurface().clearLine(a,b),activeId);
  const exact=!!live||(!!activeId&&active?.liveResident===true);
  updateText(description,inRange?'已经走到可以交谈的位置。':exact?
   live?.area?current.name+'现在在'+live.area+'。到了再打招呼。':'按刚看到的位置导航，到附近才能打招呼。':current.description);
  if(landing&&exact)landing={...landing,liveResident:true};
  preview=landing?.path??null;
  const meters=preview?.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-preview[i].x,p.y-preview[i].y,p.z-preview[i].z),0);
  const enRoute=!!landing&&player.target===landing.id;
  const nearby=!!landing&&landing.id!==current.id;
  const approach=nearby?'到旁边':'';
  updateText(go,talkReady?'打招呼':exact?'前往街坊身边':current.roaming?'前往常去街区':nearby?'前往旁边':'前往');
  updateText(distance,inRange?'街坊就在你身边':!Number.isFinite(meters)?'当前位置暂时走不通':meters<.4?(current.roaming?'已在街坊常去的街区':nearby?'你就在附近':'你就在这里'):
   (enRoute?'正在前往'+approach+'，剩余约 ':requiresRise?'起身后步行'+approach+'约 ':'步行'+approach+'约 ')+Math.ceil(meters)+' 米');
  go.disabled=!!openCluster||!talkReady&&(inRange||!Number.isFinite(meters)||meters<.4||enRoute);
  schedule();
 }
 function select(place){
  if(!place)return;
  closeCluster();current=place;
  name.textContent=place.name;description.textContent=place.description;
  for(const [item,button] of [...points,...tabs])button.setAttribute('aria-pressed',String(item===place));
  if(zoom>1)center=place.point;
  refresh(true);
 }
 function stopRefresh(){
  if(poll!==null)clearInterval(poll);
  if(frame)cancelAnimationFrame(frame);
  poll=null;frame=0;lastView=null;talkReady=false;backdrop.clear();closeCluster();
 }
 function startRefresh(){
  if(poll===null&&dialog.open&&!doc.hidden)poll=setInterval(refresh,450);
 }
 dialog.addEventListener('close',()=>{if(!dialog.open)stopRefresh();});
 doc.addEventListener('visibilitychange',()=>{
  if(doc.hidden){stopRefresh();return;}
  if(dialog.open){refresh(true);startRefresh();}
 });
 function buttons(where,items,marker){
  return items.map(place=>{
   const button=doc.createElement('button');button.type='button';
   if(marker){button.className='atlas-pin';button.setAttribute('aria-label',place.name+' · 地图标记');button.title=place.name;button.dataset.atlasNode=place.id;
    if(place.id===MAP_HOME)button.classList.add('map-home-pin');}
   else button.textContent=place.name;
   button.onclick=()=>{
    const pick=marker&&clusters.get(button);
    if(pick)openNearby(pick,button);
    else if(!button.hidden)select(place);
   };
   where.append(button);return [place,button];
  });
 }
 const points=buttons(map,places,true),tabs=buttons(list,places,false);
 function setZoom(value){zoom=clamp(value,1,3.5);center=zoom===1?null:(center??current?.point);schedule();}
 function reset(){yaw=initialYaw;pitch=initialPitch;zoom=1;center=null;schedule();}
 function rotate(dx,dy){
  yaw=(yaw+dx*.009)%(2*Math.PI);pitch=clamp(pitch+dy*.007,.28,1.30);schedule();
 }
 orbitGestures(plot,{rotate,pinchMove(factor,x,y,dx,dy){
  const next=clamp(zoom*factor,1,3.5),rect=plot.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  center=atlasPinchFocus(bounds,plot.clientWidth,plot.clientHeight,yaw,pitch,zoom,next,center,
   x-rect.left,y-rect.top,dx,dy);
  zoom=next;schedule();
 }});
 plot.title='单指旋转，双指移动或缩放';
 plot.tabIndex=0;plot.setAttribute('aria-label','街区沙盘，单指或方向键旋转，双指移动或缩放');
 plot.addEventListener('keydown',event=>{
  const angle={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,16],ArrowDown:[0,-16]}[event.key];
  if(!angle||event.target!==plot)return;
  event.preventDefault();rotate(...angle);
 });
 resetControl.onclick=reset;
 locateMate.onclick=()=>{
  if(!dialog.open||doc.hidden)return;
  const {companion}=runtime.snapshot();
  if(!companion||![companion.x,companion.y,companion.z].every(Number.isFinite))return;
  companionDot=companion;
  // Locate is a view action, never a walking instruction or a new selection.
  zoom=Math.max(zoom,1.45);
  center={x:companionDot.x,z:companionDot.z};
  schedule();
 };
 doc.getElementById('atlasZoomIn').onclick=()=>setZoom(zoom*1.45);
 doc.getElementById('atlasZoomOut').onclick=()=>setZoom(zoom/1.45);
 const closeAtlas=()=>{stopRefresh();dialog.close();};
 doc.getElementById('atlasClose').onclick=closeAtlas;
 doc.getElementById('atlasControls').onclick=()=>{closeAtlas();prepare('controls');};
 plot.addEventListener('wheel',event=>{event.preventDefault();setZoom(zoom*(event.deltaY<0?1.2:1/1.2));},{passive:false});
 new ResizeObserver(schedule).observe(plot);
 stopButton.onclick=()=>{
  const clicked=cancellable;
  if(!clicked||!dialog.open||doc.hidden)return;
  refresh();
  if(cancellable!==clicked||!stopNavigation(clicked))return;
  refresh(true);
  distance.textContent='已停止前往'+clicked.place.name+'。';
  go.focus?.({preventScroll:true});
 };
 go.onclick=()=>{
  if(!current||go.disabled||!dialog.open||doc.hidden)return;
  const wasGreeting=talkReady;
  refresh(true);
  // Do not turn a stale greeting click into a move, or vice versa.
  if(wasGreeting!==talkReady){
   if(wasGreeting)distance.textContent='街坊刚走开，再靠近一点就能打招呼。';
   return;
  }
  if(go.disabled)return;
  if(talkReady){
   const choice=current;
   stopRefresh(); // close events are queued by the browser, including after a reopen.
   dialog.close();
   if(greet(choice.residentId))return;
   if(doc.hidden||doc.querySelector('dialog[open]'))return;
   dialog.showModal();select(choice);startRefresh();
   distance.textContent='现在还没法交谈，再靠近一点试试。';
   return;
  }
  const result=walk(current,landing.id,landing.liveResident===true);
  if(result)closeAtlas();
  else distance.textContent='路线被挡住了，挪到宽一点的地方再试。';
 };
 return {dialog,open(id){
  if(dialog.open||doc.querySelector('dialog[open]'))return;
  stopRefresh();
  prepare();dialog.showModal();
  reset();
  const player=runtime.snapshot().player;
  select(places.find(place=>place.id===(id??player.target))??miniMapLocation(player,places).place??current);
  startRefresh();
 }};
}
