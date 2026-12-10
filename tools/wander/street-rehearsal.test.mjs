import assert from 'node:assert/strict';
import test from 'node:test';
import {NEIGHBOR_KEY} from './resident-stories.mjs';
import {DEBRIEF_KEY,rehearsalDebrief,receiveRehearsalDebrief,REHEARSAL as R,REHEARSAL_KEY,rehearsalLayout,rehearsalMode,rehearsalReady,rehearsalPreviewSide,readRehearsal,saveRehearsal,createRehearsal} from './street-rehearsal.mjs';

const stand=p=>({...p,target:null,moving:false});
const angle=s=>({player:stand(R[s]),companion:stand(R.partner)});
const advance=(run,view)=>{for(let i=0;i<19;i++)run.tick(view,true,.10);};
test('two actual different standing positions and a rendered slate are required, in order',()=>{
 const m=createRehearsal(),a=angle('left'),b=angle('right');
 assert(!m.begin('lit',b,true));assert(!m.begin('not-a-plan',a,true));assert(!m.begin('lit',a,false));
 assert(m.begin('lit',a,true));
 const id=m.status().run.id;assert(!m.draw(id));
 advance(m,a);assert.equal(m.status().run.receipt,null);assert(!m.draw(id+1));assert(m.draw(id));
 const r=m.status().run.receipt;
 assert(!m.ack({...r},a,true));assert(!m.ack(r,b,true));
 assert(m.ack(r,a,true));assert.equal(m.status().side,'right');
 assert(!m.begin('lit',a,true));assert(!m.begin('wait',b,true));assert(m.begin('lit',b,true));
 advance(m,b);const d=m.status().run.id;
 assert(m.draw(d));assert(m.ack(m.status().run.receipt,b,true));assert.equal(m.status().side,'left');
});
test('walking off during a slate aborts; an old take cannot pay and going away resets the sequence',()=>{
 const m=createRehearsal(),a=angle('left');
 assert(m.begin('wait',a,true));const id=m.status().run.id;
 m.tick({...a,companion:{...a.companion,x:a.companion.x+.84}},true,.1);
 assert.equal(m.status().run,null);assert(!m.draw(id));assert(!m.ack({id},a,true));
 assert(m.begin('wait',a,true));advance(m,a);assert(m.draw(m.status().run.id));
 assert(m.ack(m.status().run.receipt,a,true));
 m.tick(a,false,.1);assert.deepEqual(m.status(),{mode:null,side:'left',run:null});
});
const note=ending=>JSON.stringify({version:1,met:15,started:true,found:7,ending,heard:[1,1,1,1]});
test('durable local record requires the same current consent plan, valid final position and a live receipt',()=>{
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const b=angle('right'),right={id:2,side:'right',mode:'wait'};
 assert.equal(rehearsalMode(store),null);assert.equal(saveRehearsal(store,right,b,true),null);
 data.set(NEIGHBOR_KEY,note('lit'));assert.equal(saveRehearsal(store,right,b,true),null);
 data.set(NEIGHBOR_KEY,note('wait'));assert.equal(rehearsalMode(store),'wait');
 assert.equal(saveRehearsal(store,right,b,false),null);
 assert.equal(saveRehearsal(store,right,angle('left'),true),null);
 assert.equal(saveRehearsal(store,{...right,side:'left'},b,true),null);
 assert.deepEqual(saveRehearsal(store,right,b,true),{version:1,mask:2,last:'wait'});
 assert.throws(()=>saveRehearsal({...store,setItem(){throw Error('quota');}},right,b,true),/quota/);
 data.set(NEIGHBOR_KEY,note('lit'));assert.deepEqual(saveRehearsal(store,{...right,mode:'lit'},b,true),{version:1,mask:3,last:'lit'});
 assert.deepEqual(readRehearsal(data.get(REHEARSAL_KEY)),{version:1,mask:3,last:'lit'});
});
test('equipment adds walkable marks only to the reviewed original block, never across an existing pass',()=>{
 const l={nodes:[{id:'n8',x:3,y:.055,z:0},{id:'n9',x:7,y:.055,z:0}],edges:[['n8','n9']],
  chunks:[{id:'center',url:'models/district_center.glb'}],terrain:{walkable:[[-8,10,-2.75,2.75]]}};
 const pack={layout:l,streetErrand:{},residentPlan:[1,2,3,4]};
 const next=rehearsalLayout(pack);
 assert.equal(next.layout.streetRehearsal,true);assert.equal(next.layout.nodes.length,5);assert.equal(next.layout.edges.length,5);
 assert.equal(rehearsalLayout({...pack,residentPlan:[1]}).layout,l);
 const through={...pack,layout:{...l,nodes:[...l.nodes,{id:'x',x:4.7,y:.14,z:-2.3}],edges:[['n8','n9'],['n8','x']]}};
 // A conflicting path through the actual tripod center cannot be patched over.
 through.layout.nodes.push({id:'y',x:4.7,y:.14,z:0});through.layout.edges.push(['y','x']);
 assert.equal(rehearsalLayout(through),through);assert(rehearsalReady(angle('right'),'right'));
});


test('Xiaohua can only acknowledge the saved same-plan rehearsal; recalling never saves a second handoff',()=>{
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 data.set(NEIGHBOR_KEY,note('wait'));
 assert.equal(receiveRehearsalDebrief(store),null);
 assert.equal(data.has(DEBRIEF_KEY),false);
 saveRehearsal(store,{id:4,side:'right',mode:'wait'},angle('right'),true);
 assert.equal(rehearsalDebrief(store).reported,false);
 assert.throws(()=>receiveRehearsalDebrief({...store,setItem(){throw Error('quota');}}),/quota/);
 assert.equal(rehearsalDebrief(store).reported,false);
 const receipt=receiveRehearsalDebrief(store);
 assert(receipt.reported);assert.match(receipt.line,/没同意公开/);
 assert.deepEqual(rehearsalDebrief(store),receipt);
 assert.equal(receiveRehearsalDebrief(store),null);
 data.set(NEIGHBOR_KEY,note('lit'));
 assert.equal(rehearsalDebrief(store),null);
 saveRehearsal(store,{id:5,side:'right',mode:'lit'},angle('right'),true);
 assert.equal(rehearsalDebrief(store).reported,false);
 assert.match(receiveRehearsalDebrief(store).line,/服装调整/);
 assert.deepEqual(readRehearsal(data.get(REHEARSAL_KEY)),{version:1,mask:3,last:'lit'});
});


test('preview requires actual settled marks and cannot advance the rehearsal or earn a receipt',()=>{
 const plan=createRehearsal(),a=angle('left'),b=angle('right'),before=plan.status();
 assert.equal(rehearsalPreviewSide(before,a),'left');
 assert.equal(rehearsalPreviewSide(before,b),null);
 assert.equal(rehearsalPreviewSide(before,{...a,companion:{...a.companion,moving:true}}),null);
 assert.equal(rehearsalPreviewSide({...before,side:'unknown'},a),null);
 assert.deepEqual(plan.status(),before);
 assert(plan.begin('wait',a,true));
 assert.equal(rehearsalPreviewSide(plan.status(),a),null);
 advance(plan,a);const id=plan.status().run.id;assert(plan.draw(id));assert(plan.ack(plan.status().run.receipt,a,true));
 assert.equal(rehearsalPreviewSide(plan.status(),a),null);
 assert.equal(rehearsalPreviewSide(plan.status(),b),'right');
});
