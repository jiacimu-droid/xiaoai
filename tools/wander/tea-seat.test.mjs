import test from 'node:test';
import assert from 'node:assert/strict';
import {createWanderWorld} from './world-core.mjs';
import {teaSeatPose,readTeaSeats} from './tea-seat-motion.mjs';
const node=(id,x,z)=>({id,x,z,y:.19});
const slots={version:1,player:{ready:'p',spot:{x:1,y:.19,z:0,yaw:Math.PI/2}},companion:{ready:'c',spot:{x:3.1,y:.19,z:0,yaw:-Math.PI/2}}};
const nav={nodes:[node('p',.3,0),node('c',3.6,.5),node('exit',-.8,0)],edges:[['exit','p'],['p','c']],
 spawn:{player:'p',companion:'c'},terrain:{walkable:[[-3,5,-2,2]]},teaSeats:slots};
const frames=(w,k=25)=>{for(let i=0;i<k;i++)w.tick(.07);};
test('only trusted separate seat corridors and exact actor readiness can start',()=>{
 assert(readTeaSeats(nav));
 assert.equal(readTeaSeats({...nav,teaSeats:{...slots,companion:{...slots.companion,spot:{x:1.05,y:.19,z:0,yaw:0}}}}),null);
 assert.equal(createWanderWorld({...nav,teaSeats:null}).beginTeaSeats(),false);
 assert.equal(createWanderWorld({...nav,spawn:{...nav.spawn,player:'exit'}}).beginTeaSeats(),false);
 const w=createWanderWorld(nav);w.command('player',{type:'drive',x:.2,z:.2});assert.equal(w.beginTeaSeats(),false);
});
test('both occupants descend along bounded physical poses and reverse before walking',()=>{
 const w=createWanderWorld(nav);
 assert(w.beginTeaSeats());assert.equal(w.teaSeatStatus().kind,'lowering');
 frames(w,8);const middle=w.snapshot();assert(middle.player.x>.3&&middle.player.x<1);
 frames(w);assert.equal(w.teaSeatStatus().kind,'seated');
 assert.equal(w.snapshot().player.x,1);
 assert.equal(w.snapshot().companion.x,3.1);
 assert.equal(w.beginTeaSeats(),false);
 assert(w.command('player',{type:'move',node:'exit'}));
 assert.equal(w.teaSeatStatus().kind,'rising');
 assert.equal(w.queuedMove('player'),'exit');assert.equal(w.queuedMove('companion'),null);frames(w,6);
 assert(w.snapshot().player.x>0.3);
 frames(w,30);assert.equal(w.teaSeatStatus().kind,'idle');assert.equal(w.queuedMove('player'),null);
 assert.equal(w.snapshot().player.node,'exit');
});
test('seated routes start on the standing pads, and test the other avatar at their standing position',()=>{
 const blocked=node('behind-companion',3.65,1.18);
 const connected={...nav,nodes:[...nav.nodes,blocked],edges:[...nav.edges,['exit',blocked.id]]};
 const w=createWanderWorld(connected);
 w.command('companion',{type:'wait'});
 const normal=w.routePreview('player','exit'),meters=w.routeMeters('player','exit');
 assert.equal(w.routePreview('player',blocked.id),null);
 assert(w.beginTeaSeats());frames(w);
 assert.notEqual(w.snapshot().player.x,normal[0].x);
 assert.deepEqual(w.routePreview('player','exit'),normal);
 assert.equal(w.routeMeters('player','exit'),meters);
 assert.equal(w.routePreview('player',blocked.id),null);
 assert.equal(w.command('player',{type:'move',node:blocked.id,requireClear:true}),false);
 assert.equal(w.teaSeatStatus().kind,'seated');
 assert.equal(w.queuedMove('player'),null);
 assert(w.command('player',{type:'move',node:'exit',requireClear:true}));
 frames(w,40);assert.equal(w.snapshot().player.node,'exit');
});
test('released stick and hard pause do not leave a queued movement or re-enter the seat',()=>{
 const w=createWanderWorld(nav);
 assert(w.beginTeaSeats());frames(w);
 w.command('player',{type:'drive',x:1,z:0});w.command('player',{type:'drive',x:0,z:0});frames(w,26);
 assert.equal(w.teaSeatStatus().kind,'idle');assert.equal(w.snapshot().player.x,.3);
 assert(w.beginTeaSeats());frames(w,10);w.command('player',{type:'move',node:'exit'});
 assert(w.leaveTeaSeats(true));frames(w,25);assert.equal(w.snapshot().player.x,.3);
});
test('blend has exact endpoints, fold starts after turn, role spacing stays separate',()=>{
 const p={...nav.nodes[0],yaw:0},c={...nav.nodes[1],yaw:0};
 const samples=Array.from({length:81},(_,i)=>i/80).map(t=>[teaSeatPose(p,slots.player.spot,t,'player'),teaSeatPose(c,slots.companion.spot,t,'companion')]);
 assert.equal(samples[4][0].fold,0);
 assert.equal(samples.at(-1)[1].x,slots.companion.spot.x);
 assert(samples.every(([a,b])=>Math.hypot(a.x-b.x,a.z-b.z)>1.35));
});

test('cancel only clears the matching queued route before standing, without teleporting',()=>{
 const w=createWanderWorld(nav);assert(w.beginTeaSeats());frames(w);
 assert(w.command('player',{type:'move',node:'exit',requireClear:true}));
 assert(w.command('companion',{type:'halt'}));assert.equal(w.queuedMove('player'),'exit');
 assert(w.command('player',{type:'halt'}));assert.equal(w.queuedMove('player'),null);
 frames(w,35);
 assert.equal(w.teaSeatStatus().kind,'idle');
 assert.equal(w.snapshot().player.x,.3);assert.equal(w.snapshot().player.node,'p');assert.equal(w.snapshot().player.target,null);
});
