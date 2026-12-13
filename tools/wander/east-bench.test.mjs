import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {eastAvenueLayout} from './east-avenue.mjs';
import {EAST_BENCH as b,eastBenchLayout,eastBenchSlots,eastBenchOption,placeEastBench,mountEastBench} from './east-bench.mjs';
import {createWanderWorld,createWalkSurface} from './world-core.mjs';
import {readTeaSeats} from './tea-seat-motion.mjs';
import {advancePicnic,picnicFrame,PICNIC_KEY,readPicnic} from './east-picnic.mjs';
import {SHOP,ORDER_KEY} from './corner-shop.mjs';

function layout(){
 const a={id:'east_test_1_16',x:165.425,y:.17,z:35.575},c={id:'east_test_1_17',x:167.175,y:.17,z:37.325};
 const mate={id:'another',x:166.125,y:.17,z:33.825};
 const cmRuns=[...Array.from({length:677},()=>[1,17]).flat(),94*112-677,17];
 return eastAvenueLayout({terrain:{walkable:[[0,2,0,2]],farEastSurvey:{x:159.3,z:20,step:.35,width:94,depth:112,cmRuns}},
  chunks:[{id:'east_candidate',url:'models/arcade-east.glb',minX:146,maxX:201,minZ:18,maxZ:64}],
  nodes:[a,c,mate],edges:[[a.id,c.id],[a.id,mate.id]],spawn:{player:a.id,companion:mate.id},destinations:[]});
}
test('only the checked original avenue gets off-route sitting pads; no old path or seat spacing changes',()=>{
 const a=layout(),l=eastBenchLayout(a),slots=eastBenchSlots(l);assert.ok(slots);
 assert.equal(eastBenchLayout(l),l);
 assert.deepEqual(l.edges.slice(0,a.edges.length),a.edges);
 assert.deepEqual(l.nodes.slice(0,a.nodes.length),a.nodes);
 assert.equal(readTeaSeats(l,l.eastBenchSeats),null,'old seats do not inherit narrower clearance');
 const safe=createWalkSurface(l.terrain);
 assert.equal(safe.allowed(b.x,b.z),false);assert.ok(safe.allowed(b.x,36.72));
 const mismatch={...a,chunks:[]};assert.equal(eastBenchLayout(mismatch),mismatch);
});
test('inspect all three original bench meshes before moving any, keeping material references',()=>{
 const group=new T.Group(),center=new T.Vector3();
 const add=(name,material,x,y,s)=>{const mat=new T.MeshStandardMaterial();mat.name=material;
  const m=new T.Mesh(new T.BoxGeometry(...s),mat);m.name=name;m.position.set(x,y,b.oldZ);group.add(m);return m;};
 const seat=add('Cedar_resting_bench','Red cedar seat slat',b.oldX,.49,[1.48,.12,.50]);
 const leg=add('Seat_footing','Inky blue wayfinding enamel',b.oldX-.55,.27,[.16,.38,.38]);
 assert.equal(placeEastBench(T,group),false);assert.equal(seat.position.x,b.oldX);
 const last=add('Seat_footing001','Inky blue wayfinding enamel',b.oldX+.55,.27,[.16,.38,.38]);
 const mats=group.children.map(o=>o.material);
 assert.ok(placeEastBench(T,group));assert.equal(placeEastBench(T,group),false);
 assert.deepEqual(group.children.map(o=>o.material),mats);
 assert.ok(Math.abs(seat.getWorldPosition(center).x-b.x)<.001);
 assert.ok(Math.abs(last.position.x-leg.position.x-1.1)<.001);
});
test('east rest requires separate surveyed standing pads and restores ordinary walking on departure',()=>{
 const l=eastBenchLayout(layout()),slots=eastBenchSlots(l);
 const p=l.nodes.find(n=>n.id==='east_avenue_s0'),c=l.nodes.find(n=>n.id==='east_avenue_s2');
 l.spawn={player:p.id,companion:c.id};
 const w=createWanderWorld(l);w.command('companion',{type:'wait'});
 const option=live=>eastBenchOption(slots,w.snapshot(),w.teaSeatStatus(),live);
 assert.equal(option(false),null);
 assert.equal(w.beginTeaSeats('eastBench'),false);
 function go(role,id){
  assert.ok(w.command(role,{type:'move',node:id,requireClear:true}));
  for(let i=0;i<220;i++)w.tick(.035);
  assert.equal(w.snapshot()[role].node,id);assert.equal(w.snapshot()[role].target,null);
 }
 go('player',slots.player.ready.id);assert.equal(option(true).kind,'companion');
 assert.equal(w.beginTeaSeats('eastBench'),false);
 go('companion',slots.companion.ready.id);assert.equal(option(true).kind,'sit');
 assert.ok(w.beginTeaSeats('eastBench'));
 for(let i=0;i<80;i++)w.tick(.035);
 assert.equal(w.teaSeatStatus().site,'eastBench');assert.equal(option(true),null,'the ordinary stand control is the only seat button');
 assert.ok(Math.abs(w.snapshot().player.z-b.z)<.02);
 assert.ok(w.leaveTeaSeats());for(let i=0;i<80;i++)w.tick(.035);
 assert.equal(w.teaSeatStatus().kind,'idle');
 assert.equal(w.snapshot().player.z,slots.player.ready.z);
 go('player',p.id);
});

test('picnic chapter uses a real prior order letter and verified east seating, then the actual shop till',()=>{
 const l=eastBenchLayout(layout()),seats=eastBenchSlots(l);
 const p=spot=>({...spot,moving:false,target:null});
 const actors={player:p(seats.player.spot),companion:p(seats.companion.spot)};
 const status={ready:true,eastBenchOK:true,teaSeat:{site:'eastBench',kind:'seated',fold:1}};
 const writes=new Map(),db={getItem:k=>writes.get(k)??null,setItem:(k,v)=>writes.set(k,v)};
 const day='2026-12-11';
 const receipt={version:1,total:1,finished:day,last:day,work:null,letters:['riverside-picnic']};
 const act=(action,opts={})=>advancePicnic({storage:db,action,layout:l,view:actors,status,active:true,mode:'street',photo:{version:1,jpeg:'/9j/YmI='},...opts});
 assert.equal(act('capture'),null);
 writes.set(ORDER_KEY,JSON.stringify(receipt));
 assert.equal(act('capture',{status:{...status,teaSeat:{...status.teaSeat,kind:'lowering'}}}),null);
 assert.equal(act('capture',{view:{...actors,companion:{...actors.companion,x:0}}}),null);
 assert.equal(act('capture',{photo:{version:1,jpeg:'unverified'}}),null);
 assert.notDeepEqual(picnicFrame(l,actors,status,'street'),picnicFrame(l,actors,status,'close'));
 assert.equal(act('capture').stage,'shot');
 assert.equal(act('capture',{mode:'close'}).mode,'close');
 const till={player:p(SHOP.points.till),companion:p(SHOP.points.guest)},shop={cornerShopReady:true,loaded:['new_street_surface']};
 assert.equal(act('return',{status:shop}),null);
 assert.equal(act('return',{view:till,status:{...shop,loaded:[]}}),null);
 assert.equal(act('return',{view:till,status:shop}).stage,'returned');
 assert.equal(readPicnic(db).mode,'close');
 assert.equal(act('return',{view:till,status:shop}),null);
 assert.equal(act('capture'),null);
 assert.equal(writes.get(ORDER_KEY),JSON.stringify(receipt));
 writes.set(PICNIC_KEY,'invalid');
 assert.equal(act('capture'),null);assert.equal(writes.get(PICNIC_KEY),'invalid');
});

function benchScenario(bound=true){
 const l=eastBenchLayout(layout()),slots=eastBenchSlots(l);
 l.spawn={player:slots.player.ready.id,companion:'east_avenue_s2'};
 const w=createWanderWorld(l),events=new Map(),notice=[],choices=[],actions=[];
 w.command('companion',{type:'wait'});
 const button={},doc={hidden:false,body:{dataset:{}},createElement:()=>button,
  querySelector:q=>q==='dialog[open]'?null:{append(){}},
  addEventListener:(k,cb)=>events.set(k,cb),defaultView:{addEventListener:(k,cb)=>events.set(k,cb)}};
 const status=()=>({eastBenchOK:true,teaSeat:w.teaSeatStatus()});
 const voices=[];
 const command=(role,q)=>{actions.push([role,q.type]);return w.command(role,q);};
 let role=bound?'a':'';
 const ui=mountEastBench(doc,{layout:l,runtime:{snapshot:w.snapshot,status,command,routeMeters:w.routeMeters,
  beginEastBench:()=>w.beginTeaSeats('eastBench')},walk:(r,id)=>command(r,{type:'move',node:id,requireClear:true}),
  notice:text=>notice.push(text),prepare(){},canOpen:()=>true,
  rolePort:{role:()=>role,available:()=>true,offerVoice:(r,v)=>voices.push([r,v]),ask:(r,v,options)=>new Promise(resolve=>choices.push({r,v,options,resolve}))}});
 const refresh=()=>ui.refresh({view:w.snapshot(),status:status(),chapter:4,visible:true});
 refresh();
 return {w,events,notice,choices,voices,actions,button,doc,status,refresh,setRole:r=>role=r};
}

test('a bound companion can refuse, then accepts independently; only the settled body can sit',async()=>{
 const h=benchScenario(),{button,choices,actions,w,refresh}=h;
 assert.equal(button.textContent,'问同伴要不要坐一会儿');
 button.onclick();
 assert.equal(button.textContent,'取消邀请');assert.equal(choices[0].r,'a');
 assert.deepEqual(choices[0].options.map(o=>o.id),['wait','follow','roam0']);
 assert.match(choices[0].options[2].label,/东口长街的红木长椅/);
 choices[0].resolve({actionId:'wait'});await Promise.resolve();
 assert.deepEqual(actions,[]);assert.equal(h.status().teaSeat.kind,'idle');
 button.onclick();
 choices[1].resolve({actionId:'roam0'});await Promise.resolve();refresh();
 assert.equal(button.textContent,'取消等候');assert.equal(h.status().teaSeat.kind,'idle');
 assert.equal(w.snapshot().companion.target,'east_cedar_companion');
 for(let i=0;i<350;i++){w.tick(.035);refresh();}
 assert.equal(h.status().teaSeat.kind,'seated');
 assert.deepEqual(actions,[['companion','move']]);
});

test('role changes and backgrounding invalidate late confirmations and halt only the accepted route',async()=>{
 const h=benchScenario(),{button,choices,actions,w,refresh}=h;
 button.onclick();h.setRole('b');refresh();
 choices[0].resolve({actionId:'roam0'});await Promise.resolve();
 assert.deepEqual(actions,[]);
 button.onclick();choices[1].resolve({actionId:'roam0'});await Promise.resolve();
 h.doc.hidden=true;h.events.get('visibilitychange')();
 assert.equal(w.snapshot().companion.target,null);assert.equal(h.status().teaSeat.kind,'idle');
 h.doc.hidden=false;refresh();
 assert.deepEqual(actions,[['companion','move'],['companion','halt']]);
 assert.equal(h.choices.length,2);
});

test('unbound local body keeps original manual seating without a role request',()=>{
 const {button,choices,w,refresh,status}=benchScenario(false);
 assert.equal(button.textContent,'让同伴走到长椅另一边');button.onclick();
 for(let i=0;i<220;i++)w.tick(.035);
 refresh();assert.equal(button.textContent,'一起坐红木长椅');button.onclick();
 for(let i=0;i<90;i++)w.tick(.035);
 assert.equal(status().teaSeat.kind,'seated');
 assert.deepEqual(choices,[]);
});

test('east bench: follow actually moves toward the player, wait cancels a follow and neither action sits',async()=>{
 const h=benchScenario(),{button,choices,actions,w,refresh,status}=h;
 const start=w.snapshot().companion;
 button.onclick();choices[0].resolve({actionId:'follow',speech:'一起走吧。',voiceReceipt:'line-1'});await Promise.resolve();
 assert.deepEqual(actions,[['companion','follow']]);assert.equal(w.snapshot().companionMode,'follow');
 assert.equal(h.notice.at(-1),'一起走吧。');assert.deepEqual(h.voices,[['a','line-1']]);
 for(let i=0;i<20;i++){w.tick(.035);refresh();}
 assert(w.snapshot().companion.x<start.x-.1);assert.equal(status().teaSeat.kind,'idle');
 const t=benchScenario();assert(t.w.command('companion',{type:'follow'}));t.refresh();
 t.button.onclick();t.choices[0].resolve({actionId:'wait'});await Promise.resolve();
 assert.deepEqual(t.actions,[['companion','wait']]);assert.equal(t.w.snapshot().companionMode,'wait');
 for(let i=0;i<75;i++){t.w.tick(.035);t.refresh();}
 assert.equal(t.w.snapshot().companion.x,start.x);assert.equal(t.status().teaSeat.kind,'idle');
 assert.deepEqual(t.voices,[]);
});

test('east bench: accept speech stays tied to the current seat, stale choices never redirect the companion',async()=>{
 const s=benchScenario();s.button.onclick();s.choices[0].resolve({actionId:'roam0',speech:'歇一小会。',voiceReceipt:'line-2'});
 await Promise.resolve();assert.deepEqual(s.voices,[]);assert.equal(s.status().teaSeat.kind,'idle');
 for(let i=0;i<350;i++){s.w.tick(.035);s.refresh();}
 assert.equal(s.status().teaSeat.kind,'seated');assert.equal(s.notice.at(-1),'歇一小会。');
 assert.deepEqual(s.voices,[['a','line-2']]);
 for(const cause of ['cancel','hidden','switch','unknown','missing','left']){
  const t=benchScenario();t.button.onclick();
  if(cause==='cancel')t.button.onclick();
  if(cause==='hidden'){t.doc.hidden=true;t.events.get('visibilitychange')();}
  if(cause==='switch')t.setRole('b');
  if(cause==='left'){assert(t.w.command('player',{type:'drive',x:-1,z:0}));t.w.tick(.06);}
  const actionId=cause==='missing'?undefined:cause==='unknown'?'roam1':'follow';
  t.choices[0].resolve({actionId,speech:'一起走吧。',voiceReceipt:'invalid'});await Promise.resolve();
  assert.deepEqual(t.actions,[],cause);assert.deepEqual(t.voices,[],cause);
  assert.equal(t.status().teaSeat.kind,'idle');assert(!t.notice.includes('一起走吧。'));
 }
});

test('the short crossing needs both surveyed shoulders; an obstruction keeps the original avenue and seat spurs',()=>{
 const old=layout(),full=eastBenchLayout(old);
 const has=(l,side)=>l.edges.some(([a,b])=>a==='east_avenue_'+side&&b==='east_avenue_n1');
 assert(has(full,'s0')&&has(full,'s2'));
 // Obstruct just the passenger-side strip, not the straight center line.
 const barrier=[173.58,173.65,36.16,36.21];
 const t={...old.terrain,obstacles:[barrier]},blocked=eastBenchLayout({...old,terrain:t});
 const a=old.nodes.find(n=>n.id==='east_avenue_s2'),b=old.nodes.find(n=>n.id==='east_avenue_n1');
 assert(createWalkSurface(t).clearLine(a,b));assert(eastBenchSlots(blocked));
 assert(!has(blocked,'s0')&&!has(blocked,'s2'));
 assert.deepEqual(blocked.edges.slice(0,old.edges.length),old.edges);
});
