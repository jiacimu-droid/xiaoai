import assert from 'node:assert/strict';
import test from 'node:test';
import {HOME,homeLayout} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE as L,bedroomLayout,readBedroom,cabinFurnitureBlocks,inHomeLounge} from './home-bedroom.mjs';
import {homeSofaLayout,homeSofaOption,homeSofaInviteReady,homeSofaInviteDecision,homeSofaInviteTravel} from './home-sofa.mjs';
import {readTeaSeats} from './tea-seat-motion.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

function floorplan(){
 const x=-51.25,z=7,width=51,depth=145,step=.25;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const a=x+i%width*step,b=z+Math.floor(i/width)*step;
  return (a>=-47.23&&a<=-44.73&&b>=7.25&&b<=13.25||a>=-50.75&&a<=-42.25&&b>=13.25&&b<=32)?5:null;
 });
 const landing={id:'river_landing',x:-45.98,y:.05,z:12},path={id:'river_path_1',x:-46.7,y:.05,z:16};
 return homeLayout({riverWalk:true,nodes:[landing,path],edges:[[landing.id,path.id]],spawn:{player:landing.id,companion:path.id},chunks:[],
  terrain:{walkable:[[-48,-44,8,14]],riverSurvey:{x,z,width,depth,step,cm}}});
}
const center=r=>({x:(r[0]+r[1])/2,y:L.floor,z:(r[2]+r[3])/2});


test('the couch offers separate physical entry positions and stays solid outside its authorized pair animation',()=>{
 const base=bedroomLayout(floorplan()),layout=homeSofaLayout(base);
 assert.equal(homeSofaLayout({...base,riverHomeLounge:false}).homeSofaSeats,undefined);
 assert.equal(homeSofaLayout(layout),layout);
 const points=new Map(layout.nodes.map(p=>[p.id,p])),surface=createWalkSurface(layout.terrain);
 assert.notEqual(layout,base);assert.equal(layout.terrain,base.terrain);
 assert.equal(layout.nodes.length,base.nodes.length+3);
 for(const seat of Object.values(layout.homeSofaSeats).filter(p=>p?.ready)){
  const standing=points.get(seat.ready);
  assert(surface.allowed(standing.x,standing.z));
  assert(!surface.allowed(seat.spot.x,seat.spot.z));
 }
 const live=createWanderWorld({...layout,spawn:{player:L.points.player.id,companion:L.points.companion.id}});
 assert.equal(live.beginTeaSeats('sofa'),false);
 for(const r of ['player','companion']){
  assert(live.command(r,{type:'move',node:layout.homeSofaSeats[r].ready,requireClear:true}));
  for(let i=0;i<180;i++)live.tick(.04);
  const b=live.snapshot()[r];assert.equal(b.node,layout.homeSofaSeats[r].ready);
  assert.equal(b.target,null);
 }
 assert(live.beginTeaSeats('sofa'));
 for(let i=0;i<39;i++)live.tick(.04);
 assert.equal(live.teaSeatStatus().kind,'seated');assert.equal(live.teaSeatStatus().site,'sofa');
 const {player,companion}=live.snapshot();assert(Math.hypot(player.x-companion.x,player.z-companion.z)>1.35);
 assert(live.leaveTeaSeats());
 for(let i=0;i<32;i++)live.tick(.04);
 assert.equal(live.teaSeatStatus().kind,'idle');
 for(const r of ['player','companion']){
  const b=live.snapshot()[r],n=points.get(layout.homeSofaSeats[r].ready);
  assert.equal(b.x,n.x);assert.equal(b.z,n.z);
 }
});


test('a companion outside the living room can walk to their sofa place before sitting',()=>{
 const layout=homeSofaLayout(bedroomLayout(floorplan()));
 const plan=readTeaSeats(layout,layout.homeSofaSeats);
 const live=createWanderWorld({...layout,spawn:{player:L.points.player.id,companion:HOME.points.companion.id}});
 const option=()=>{const {player,companion}=live.snapshot();return homeSofaOption(plan,player,companion);};
 const advance=role=>{
  for(let i=0;i<1300;i++){
   live.tick(.04);const p=live.snapshot()[role];
   if(!p.moving&&p.target===null&&p.node===plan[role].ready.id)return;
  }
  assert.fail(role+' never reached sofa: '+JSON.stringify(live.snapshot()[role]));
 };
 assert.equal(option()?.kind,'player');
 assert(live.command('companion',{type:'wait'}));
 assert(live.command('player',{type:'move',node:plan.player.ready.id,requireClear:true}));advance('player');
 assert.equal(option()?.label,'手动请同伴来客厅');
 assert.equal(live.beginTeaSeats('sofa'),false);
 assert(live.command('companion',{type:'move',node:plan.companion.ready.id,requireClear:true}));
 assert.equal(option()?.label,'同伴正在走来');
 assert.equal(option()?.kind,null);advance('companion');
 assert.equal(option()?.kind,'sit');assert(live.beginTeaSeats('sofa'));
});

test('a role sees the sofa choice only from a real reachable house pose; stale or refused replies never become permission',()=>{
 const layout=homeSofaLayout(bedroomLayout(floorplan())),plan=readTeaSeats(layout,layout.homeSofaSeats);
 const live=createWanderWorld({...layout,spawn:{player:plan.player.ready.id,companion:HOME.points.companion.id}});
 live.command('companion',{type:'wait'});
 const view=live.snapshot(),target=plan.companion.ready.id;
 const meters=live.routeMeters('companion',target);
 assert(homeSofaInviteReady(plan,view,meters));
 assert(!homeSofaInviteReady(plan,view,Infinity),'no visible route means no offer');
 for(const [actionId,expected] of [['wait','decline'],['roam0','accept'],['follow','unknown'],[null,'unknown']])
  assert.equal(homeSofaInviteDecision(plan,view,view,{actionId},meters),expected);
 const left={...view,player:{...view.player,x:view.player.x+.21}};
 const moved={...view,companion:{...view.companion,z:view.companion.z+.15}};
 const busy={...view,companion:{...view.companion,target:'another-node'}};
 for(const next of [left,moved,busy])assert.equal(homeSofaInviteDecision(plan,view,next,{actionId:'roam0'},meters),'stale');
 assert.equal(homeSofaInviteTravel(plan,view),'left');
 assert(live.command('companion',{type:'move',node:target,requireClear:true}));
 assert.equal(homeSofaInviteTravel(plan,live.snapshot()),'walking');
 const settling={...view,companion:{...plan.companion.ready,node:target,target:null,moving:true}};
 assert.equal(homeSofaInviteTravel(plan,settling),'settling');
 for(let i=0;i<1000&&homeSofaInviteTravel(plan,live.snapshot())!=='arrived';i++)live.tick(.04);
 assert.equal(homeSofaInviteTravel(plan,live.snapshot()),'arrived');
 assert.equal(homeSofaInviteTravel(plan,{...live.snapshot(),player:left.player}),'left');
});
