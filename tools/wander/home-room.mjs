import {atShelfTicket} from './shelf-ticket.mjs';
import {createWalkSurface} from './world-core.mjs';
import {parseStation,STATION_KEY} from './station.mjs';

// An original small riverside reading room, not an interior taken from one
// of the sealed Anime Tokyo exterior meshes. All dimensions are in metres.
export const HOME_KEY='wander-river-reading-room-v1';
export const HOME=Object.freeze({
  west:-43.42,east:-39.05,south:8.21,north:12.72,floor:.05,
  doorSouth:9.55,doorNorth:11.27,wall:.16,ceiling:2.49,
  // Inset beyond the interior edge of the full-height timber posts (.21 m).
  cameraInset:.31,
  // On the north side stay in front of the wall-mounted miniature and desk.
  cameraNorthInset:.66,
  landing:[-45.62,-43.13,9.55,11.27],
  desk:[-42.46,-39.49,12.06,12.57],
  seat:[-40.28,-39.34,8.48,9.37],
  displaySpots:Object.freeze({
    left:Object.freeze({x:-42.12,y:.836,z:12.425}),
    right:Object.freeze({x:-39.92,y:.836,z:12.425}),
  }),
  displayStandDepth:.24,
  ticket:Object.freeze({x:-40.88,y:.836,z:12.31,width:.37,depth:.24}),
  umbrellaHook:Object.freeze({x:-43.18,y:.19,z:11.69}),
  points:Object.freeze({
    branch:Object.freeze({id:'river_hut_branch',x:-45.98,y:.05,z:10.41}),
    bypass:Object.freeze({id:'river_hut_bypass',x:-45.02,y:.05,z:12.46}),
    side:Object.freeze({id:'river_hut_side',x:-45.02,y:.05,z:10.43}),
    porch:Object.freeze({id:'river_hut_porch',x:-44.08,y:.05,z:10.41}),
    threshold:Object.freeze({id:'river_hut_threshold',x:-42.83,y:.05,z:10.41}),
    player:Object.freeze({id:'river_hut_reader',x:-42.22,y:.05,z:9.37}),
    companion:Object.freeze({id:'river_hut_guest',x:-40.44,y:.05,z:10.39}),
    lamp:Object.freeze({id:'river_hut_switch',x:-41.44,y:.05,z:11.49}),
    umbrella:Object.freeze({id:'river_hut_umbrella',x:-42.60,y:.05,z:11.65}),
  }),
});
const blank=Object.freeze({version:1,lit:false,shared:false});
export function readHome(raw){
 if(typeof raw!=='string'||raw.length>180)return blank;
 try{
  const d=JSON.parse(raw);
  if(d?.version!==1||typeof d.lit!=='boolean'||typeof d.shared!=='boolean')return blank;
  return {version:1,lit:d.lit,shared:d.shared,...(['desk','lounge'].includes(d.stationTicket)?{stationTicket:d.stationTicket}:{})};
 }catch{return blank;}
}
export function inHome(p,clearance=.18){
 const h=HOME;
 return !!p&&p.x>=h.west+clearance&&p.x<=h.east-clearance&&
  p.z>=h.south+clearance&&p.z<=h.north-clearance&&Math.abs(p.y-h.floor)<.16;
}
const near=(p,n)=>(p?.target===null&&!p.moving&&Math.hypot(p.x-n.x,p.z-n.z)<.55);
export function homeAction({storage,view,ready}){
 if(ready!==true||!inHome(view?.player)||!near(view.player,HOME.points.lamp))
  return null;
 const old=readHome(storage.getItem(HOME_KEY)),sharedHere=inHome(view.companion)&&view.companion.target===null&&!view.companion.moving;
 const version={...old,lit:!old.lit,shared:old.shared||sharedHere};
 storage.setItem(HOME_KEY,JSON.stringify(version));return {record:version,firstShared:!old.shared&&sharedHere};
}
// One ticket, already earned at the west-exit reunion. The station record
// never changes when its physical display moves between the book and desk.
export function homeStationTicket(storage,record,site='desk'){
 const earned=parseStation(storage.getItem(STATION_KEY)).done;
 return {earned,displayed:earned&&record?.stationTicket===site};
}
export function placeHomeTicket({storage,view,chapter,ready,displayed,site='desk',loungeReady=false}){
 if(chapter!==4||ready!==true||typeof displayed!=='boolean'||
    !(site==='desk'?inHome(view?.player)&&near(view.player,HOME.points.lamp):
      site==='lounge'&&loungeReady===true&&atShelfTicket(view?.player)))return null;
 const old=readHome(storage.getItem(HOME_KEY)),ticket=homeStationTicket(storage,old,site);
 if(!ticket.earned||ticket.displayed===displayed||displayed&&old.stationTicket)return null;
 const record={...old};
 if(displayed)record.stationTicket=site;
 else delete record.stationTicket;
 storage.setItem(HOME_KEY,JSON.stringify(record));
 return record;
}
export function homeLayout(layout){
 if(layout?.riverHome||!layout?.riverWalk)return layout;
 const survey=layout.terrain?.riverSurvey,h=HOME,p=h.points;
 if(!survey||survey.x!==-51.25||survey.z!==7||survey.step!==.25||survey.width!==51||survey.depth!==145||
    !Array.isArray(survey.cm)||survey.cm.length!==survey.width*survey.depth||
    !layout.nodes.some(n=>n.id==='river_landing'&&Math.hypot(n.x+45.98,n.z-12,n.y-h.floor)<.025)||
    Object.values(p).some(n=>layout.nodes.some(o=>o.id===n.id)))return layout;
 const contains=(x,z,[a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d;
 const shell=[h.west,h.east,h.south,h.north],cm=survey.cm.map((v,k)=>{
  const x=survey.x+(k%survey.width)*survey.step,z=survey.z+Math.floor(k/survey.width)*survey.step;
  return v===null&&(contains(x,z,shell)||contains(x,z,h.landing))?5:v;
 });
 const blockers=[
  [h.west,h.west+h.wall,h.south,h.doorSouth],[h.west,h.west+h.wall,h.doorNorth,h.north],
  [h.east-h.wall,h.east,h.south,h.north],
  [h.west,h.east,h.south,h.south+h.wall],[h.west,h.east,h.north-h.wall,h.north],
  h.desk,h.seat,
 ];
 const terrain={...layout.terrain,riverSurvey:{...survey,cm},obstacles:[...(layout.terrain.obstacles??[]),...blockers]};
 const links=[
  ['river_landing',p.branch.id],[p.branch.id,p.side.id],[p.side.id,p.porch.id],[p.porch.id,p.threshold.id],
  ['river_path_1',p.bypass.id],[p.bypass.id,p.side.id],
  [p.threshold.id,p.player.id],[p.threshold.id,p.companion.id],
  [p.threshold.id,p.lamp.id],[p.companion.id,p.lamp.id],
  [p.threshold.id,p.umbrella.id],[p.lamp.id,p.umbrella.id],
 ];
 const nodes=[...layout.nodes,...Object.values(p)],by=new Map(nodes.map(n=>[n.id,n])),ground=createWalkSurface(terrain);
 if(Object.values(p).some(n=>!ground.allowed(n.x,n.z)||Math.abs(ground.heightAt(n.x,n.z)-h.floor)>.012)||
   links.some(([a,b])=>!by.get(a)||!by.get(b)||!ground.clearLine(by.get(a),by.get(b))||!ground.clearLine(by.get(b),by.get(a))))return layout;
 return {...layout,terrain,riverHome:true,nodes,edges:[...layout.edges,...links]};
}
