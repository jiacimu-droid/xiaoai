import test from 'node:test';
import assert from 'node:assert/strict';
import {createWanderWorld} from './world-core.mjs';
import {riverLayout} from './river-walk.mjs';
import {RIVER_BENCH,riverBenchLayout,atBenchReady} from './river-bench.mjs';
import {RIVER_BENCH_INVITATION,RIVER_LEAN_INVITATION} from './river-bench-invite.mjs';
import {mountRiverBench} from './river-bench-ui.mjs';
import {riverPortraitFrame} from './river-portrait.mjs';

const street={id:'tea_street',x:-45.98,y:.05,z:6.87},home={id:'home',x:-44.65,y:.05,z:6.3};
const map=()=>riverBenchLayout(riverLayout({nodes:[street,home],edges:[[street.id,home.id]],spawn:{player:street.id,companion:home.id},
 chunks:[{id:'tea_outside',url:'models/tea-outside.glb',minX:-49,maxX:-44,minZ:6,maxZ:8}],
 terrain:{walkable:[[-48,-44,5,9]]}}));
function fixture({near=false,unbound=false}={}){
 const layout=map(),buttons={},choices=[],writes=[],lines=[],voices=[];
 const origin=JSON.stringify([street,home].map(p=>[p.id,p.x,p.y,p.z]));
 const standing=p=>({...p,node:p.id,yaw:0});
 const saved={version:1,origin,mode:'wait',player:standing(RIVER_BENCH.ready.player),
  companion:standing(near?RIVER_BENCH.ready.companion:layout.nodes.find(p=>p.id==='river_west_3'))};
 const world=createWanderWorld(layout,{savedCheckpoint:saved});
 assert(atBenchReady(world.snapshot().player,'player'));
 const view={role:unbound?'':'current',available:true,blocked:false,occupied:false};
 const el=()=>({style:{},attrs:{},set id(id){buttons[id]=this;},setAttribute(k,v){this.attrs[k]=v;},
  getAttribute(k){return this.attrs[k];},append(){},addEventListener(){}});
 const doc={body:{...el(),dataset:{}},hidden:false,defaultView:el(),addEventListener(){},createElement:el,
  querySelector:s=>s==='dialog[open]'?null:el()};
 const status=()=>({ready:true,riverBenchOK:true,teaSeat:world.teaSeatStatus()});
 const runtime={...world,status,beginRiverBench:close=>!view.occupied&&world.beginTeaSeats('river',close)};
 let resolve;
 const ui=mountRiverBench(doc,{runtime,walk:()=>assert.fail('no implicit walk'),closeRoutes(){},
  storage:{getItem:()=>null,setItem:(k,v)=>writes.push([k,v])},notice:msg=>lines.push(msg),
  dismissNotice:msg=>{if(lines.at(-1)===msg)lines.pop();},
  canStage:()=>!view.blocked&&world.teaSeatStatus().kind==='idle',riverNoteUnlocked:()=>false,
  rolePort:{role:()=>view.role,available:()=>view.available,
   ask:(key,_,options)=>{choices.push({key,options});return new Promise(done=>resolve=done);},
   offerVoice:(role,token)=>voices.push([role,token])}});
 const refresh=()=>ui.refresh({view:world.snapshot(),status:status(),visible:true,audioVisible:false,chapter:4});
 const step=(n=1)=>{for(let i=0;i<n;i++){world.tick(.05);refresh();}};
 const click=(key='riverBenchLean')=>{buttons[key].onclick();refresh();};
 const answer=async(actionId,speech='')=>{resolve({actionId,speech,voiceReceipt:'receipt'});await new Promise(r=>setImmediate(r));refresh();};
 refresh();return {view,world,saved,layout,choices,lines,writes,voices,buttons,doc,status,step,click,answer,refresh};
}
test('only a current, explicit close invitation walks the partner to the other anchor and brings both shoulders together',async()=>{
 const h=fixture();h.click();h.click();
 assert.deepEqual(h.choices,[{key:'current',options:RIVER_LEAN_INVITATION}]);
 assert.deepEqual(h.choices[0].options.map(o=>o.id),['wait','follow','roam0','roam1']);
 assert.equal(h.world.snapshot().companion.target,null);
 await h.answer('roam1');
 assert.equal(h.world.snapshot().companion.target,RIVER_BENCH.ready.companion.id);
 assert.equal(h.status().teaSeat.kind,'idle');assert.equal(h.voices.length,0);
 let entered=false;
 for(let i=0;i<145;i++){
  h.step();const {player,companion}=h.world.snapshot();
  if(h.status().teaSeat.kind!=='idle')entered=true;
  assert(companion.z-player.z>=.4469);
 }
 assert(entered);const seated=h.status().teaSeat;
 assert.equal(seated.together,true);assert.equal(seated.kind,'seated');
 const pair=h.world.snapshot();assert(Math.abs(pair.companion.z-pair.player.z-.447)<1e-5);
 assert(Math.abs(pair.player.yaw-Math.PI/2)<1e-6&&Math.abs(pair.companion.yaw-Math.PI/2)<1e-6);
 assert(riverPortraitFrame(pair,h.status()));assert.equal(h.world.checkpoint(),null);
 assert(!h.world.beginTeaSeats('river',true));assert(!h.writes.length&&!h.voices.length);
 assert(h.world.command('player',{type:'drive',x:1,z:0}));h.step(32);
 assert.equal(h.status().teaSeat.kind,'idle');assert(atBenchReady(h.world.snapshot().companion,'companion'));
 assert(h.world.snapshot().player.x>RIVER_BENCH.ready.player.x+.1);
 const reloaded=createWanderWorld(h.layout,{savedCheckpoint:h.saved});
 assert.equal(reloaded.teaSeatStatus().kind,'idle');assert(atBenchReady(reloaded.snapshot().player,'player'));
});
test('a companion can choose more space, wait or follow; the ordinary invitation cannot approve contact',async()=>{
 const wide=fixture({near:true});wide.click();await wide.answer('roam0');wide.step(35);
 const w=wide.world.snapshot();assert(Math.abs(w.player.z-w.companion.z)>1.46);
 assert(!wide.status().teaSeat.together);assert(riverPortraitFrame(w,wide.status()));
 for(const action of ['wait','follow','unknown',undefined]){
  const h=fixture();h.click();await h.answer(action,'可以');h.step(12);
  assert.equal(h.world.snapshot().companionMode,action==='follow'?'follow':'wait');
  assert.equal(h.status().teaSeat.kind,'idle');assert(!h.writes.length);
 }
 const regular=fixture({near:true});regular.click('riverBenchAction');
 assert.deepEqual(regular.choices[0].options,RIVER_BENCH_INVITATION);
 assert.deepEqual(RIVER_BENCH_INVITATION.map(o=>o.id),['wait','follow','roam0']);
 await regular.answer('roam1');regular.step(32);assert.equal(regular.status().teaSeat.kind,'idle');
});
test('no role, no answer, interrupted approach, hidden page, stale identity and occupied seat never start contact',async()=>{
 const local=fixture({near:true,unbound:true});assert(local.buttons.riverBenchLean.hidden);local.click();
 assert(!local.choices.length);local.click('riverBenchAction');local.step(30);
 assert.equal(local.status().teaSeat.kind,'seated');assert(!local.status().teaSeat.together);
 for(const kind of ['cancel','hidden','role','moved','occupied','busy','walking']){
  const h=fixture({near:kind==='occupied'});h.click();
  if(kind==='cancel')h.click('riverBenchAction');
  if(kind==='hidden')h.doc.hidden=true;
  if(kind==='role')h.view.role='other';
  if(kind==='moved')h.world.command('player',{type:'drive',x:1,z:0});
  if(kind==='occupied')h.view.occupied=true;
  if(kind==='busy')h.view.blocked=true;
  h.step();await h.answer('roam1','好呀');
  if(kind==='walking'){h.step(3);h.click('riverBenchAction');}
  h.step(115);
  assert.equal(h.status().teaSeat.kind,'idle',kind);assert(!h.voices.length&&!h.writes.length,kind);
  assert.equal(h.world.snapshot().companion.target,null,kind);
 }
});
test('unavailable role and malformed close anchors cannot divert the ordinary route',()=>{
 const h=fixture({near:true});h.view.available=false;h.refresh();h.click();assert(!h.choices.length);
 const layout=map();layout.riverBenchSeats.together.player.spot=RIVER_BENCH.focus.companion;
 const w=createWanderWorld(layout,{savedCheckpoint:h.saved});
 assert(!w.beginTeaSeats('river',true));assert(!w.beginTeaSeats('tea',true));
 assert(w.beginTeaSeats('river'));assert(w.leaveTeaSeats(true));assert(atBenchReady(w.snapshot().player,'player'));
});
