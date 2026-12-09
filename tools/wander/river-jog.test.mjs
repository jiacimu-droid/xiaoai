import test from 'node:test';
import assert from 'node:assert/strict';
import {createWanderWorld} from './world-core.mjs';
import {riverLayout} from './river-walk.mjs';
import {riverBenchLayout} from './river-bench.mjs';
import {RIVER_JOG,riverJogLayout,atJogPad,readJog,saveJog,RIVER_JOG_KEY,mountRiverJog} from './river-jog.mjs';

const p=(id,x,z)=>({id,x,y:.05,z});
const base={nodes:[p('tea_street',-45.98,6.87),p('side',-48,6.87)],edges:[['tea_street','side']],
 spawn:{player:'tea_street',companion:'side'},
 chunks:[{id:'tea_outside',url:'models/tea-outside.glb',minX:-60,maxX:-30,minZ:-4,maxZ:9}],
 terrain:{walkable:[[-51,-42,5,8.4]],obstacles:[]}};
const river=riverBenchLayout(riverLayout(base)),checked=riverJogLayout(river);
const ts=RIVER_JOG.tracks;
const lane=Object.fromEntries(Object.entries(ts).map(([role,t])=>[role,{start:t.start,end:t.finish}]));
function ready(){
 const layout={...checked,spawn:{player:ts.player.start.id,companion:ts.companion.start.id}};
 return createWanderWorld(layout);
}
test('jog keeps previous pavement, collision and ordinary routes',()=>{
 assert(checked.riverJog);assert.equal(riverJogLayout(checked),checked);
 assert.deepEqual(checked.nodes.slice(0,river.nodes.length),river.nodes);
 assert.deepEqual(checked.edges.slice(0,river.edges.length),river.edges);
 assert.equal(checked.terrain,river.terrain);
 assert.equal(riverJogLayout(base),base);
 const blocked={...river,terrain:{...river.terrain,obstacles:[...river.terrain.obstacles,[-46,-45.6,23,23.2]]}};
 assert.equal(riverJogLayout(blocked),blocked);
});
test('both actual bodies run in separate lanes; a joystick or GPU interrupt does not complete the jog',()=>{
 const w=ready();
 assert(w.beginPairJog(lane));assert(!w.beginPairJog(lane));assert.equal(w.checkpoint(),null);
 w.tick(.1);assert.equal(w.snapshot().player.animation,'run');assert.equal(w.snapshot().companion.animation,'run');
 assert(Math.abs(w.snapshot().player.z-17.91)<1e-9);
 assert.equal(w.pairStatus().kind,'idle','existing handholding outcome is separate');
 assert(w.command('player',{type:'drive',x:0,z:0}));assert.equal(w.jogStatus().kind,'walking');
 assert(w.command('player',{type:'drive',x:-1,z:0}));assert.equal(w.jogStatus().kind,'cancelled');
 const q=ready();assert(q.beginPairJog(lane));q.tick(.1);q.interruptMotion();q.tick(.3);
 assert.equal(q.jogStatus().kind,'cancelled');assert(!atJogPad(q.snapshot().companion,'companion','finish'));
});
test('no completed record before both finishes, after an unobserved finish, or a rejected disk write',()=>{
 const w=ready(),store=new Map();
 const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 assert(w.beginPairJog(lane));assert.equal(saveJog(storage,{drawn:true,seconds:11.6/3.1},w.snapshot(),true),null);
 for(let i=0;i<160;i++)w.tick(1/30);
 assert.equal(w.jogStatus().kind,'arrived');
 for(const role of ['player','companion'])assert(atJogPad(w.snapshot()[role],role,'finish'));
 assert.equal(saveJog(storage,{drawn:false,seconds:w.jogStatus().seconds},w.snapshot(),true),null);
 assert.equal(saveJog(storage,{drawn:true,seconds:w.jogStatus().seconds},w.snapshot(),false),null);
 assert.throws(()=>saveJog({...storage,setItem(){throw Error('disk refusal');}},
  {drawn:true,seconds:w.jogStatus().seconds},w.snapshot(),true),/disk refusal/);
 assert.equal(readJog(storage.getItem(RIVER_JOG_KEY)).rounds,0);
 assert.equal(saveJog(storage,{drawn:true,seconds:w.jogStatus().seconds},w.snapshot(),true).rounds,1);
 assert.equal(readJog(storage.getItem(RIVER_JOG_KEY)).rounds,1);
});

test('nearby discovery and the activities modal both lead to a real run, without moving behind a dialog',()=>{
 const layout={...checked,spawn:{player:'river_path_1',companion:'river_path_2'}};
 const w=createWanderWorld(layout),store=new Map(),nodes=new Map(),notices=[];
 const el=()=>({append(button){nodes.set(button.id,button);},prepend(n){nodes.set('memoir',n);}});
 const doc={hidden:false,body:{dataset:{}},createElement:el,querySelector:()=>el()};
 let starts=0,receipt=null,visibility=true,canPlan=true,chapter=4,failed=false,writes=0;
 const lanes=()=>w.jogStatus();
 w.command('companion',{type:'wait'});
 const landed=()=>w.snapshot();
 const refresh=()=>ui.refresh({view:landed(),status:{jogRigReady:true},chapter,visible:visibility,canPlan});
 const walk=(role,node)=>w.command(role,{type:'move',node,requireClear:true});
 const advance=(n=250)=>{for(let i=0;i<n;i++)w.tick(1/30);};
 const ui=mountRiverJog(doc,{runtime:{snapshot:landed,riverJogState:()=>({active:lanes().kind==='walking',receipt}),
  beginRiverJog(){starts++;return w.beginPairJog(lane);},stopRiverJog:()=>w.stopPairJog(),
  clearRiverJogReceipt(){receipt=null;}},walk,notice:s=>notices.push(s),closeRoutes(){},beforeRun(){},
  storage:{getItem:k=>store.get(k),setItem(k,v){writes++;if(failed)throw Error('quota');store.set(k,v);}}});
 const action=nodes.get('riverJogAction'),route=nodes.get('riverJogRoute');
 chapter=3;refresh();assert(action.hidden&&route.hidden);
 chapter=4;visibility=false;canPlan=false;refresh();assert(action.hidden&&route.hidden);
 canPlan=true;refresh();
 assert.equal(route.hidden,false);assert.equal(action.hidden,true);
 route.onclick();assert.equal(landed().player.node,'river_path_1');assert.equal(landed().player.target,null);
 visibility=true;refresh();assert.equal(action.textContent,'河畔并肩跑');assert.equal(action.hidden,false);
 assert.equal(ui.goal(),null);assert.equal(starts,0);
 action.onclick();advance();refresh();assert(atJogPad(landed().player,'player','start'));
 action.onclick();advance();refresh();assert(atJogPad(landed().companion,'companion','start'));
 action.onclick();assert.equal(starts,1);assert.equal(lanes().kind,'walking');assert.equal(store.size,0);
 advance();assert.equal(lanes().kind,'arrived');
 receipt={drawn:true,seconds:lanes().seconds};failed=true;refresh();refresh();
 assert.equal(writes,1,'do not retry every frame');
 assert.equal(readJog(store.get(RIVER_JOG_KEY)).rounds,0);
 assert.equal(action.textContent,'重试保存跑步记录');
 action.onclick();refresh();assert.equal(writes,2,'explicit retry can fail without losing the real finish');
 visibility=false;refresh();assert(action.hidden);action.onclick();assert.equal(writes,2);
 visibility=true;refresh();assert.equal(action.textContent,'重试保存跑步记录');
 failed=false;action.onclick();action.onclick();refresh();assert.equal(writes,3,'save once, even with a double tap');
 assert.equal(starts,1,'retry is not a new jog');
 assert(atJogPad(landed().player,'player','finish'),'rapid second tap cannot walk away from the finish');
 assert.equal(readJog(store.get(RIVER_JOG_KEY)).rounds,1);
 assert.match(nodes.get('memoir').textContent,/两个人跑完 1 次/);
 assert.equal(notices.filter(s=>s.includes('已记进纪念册')).length,1);
});

test('opening a foreground panel cannot lose a finish already witnessed by the game',()=>{
 const w=ready(),store=new Map(),nodes=new Map();
 const el=()=>({append(button){nodes.set(button.id,button);},prepend(n){nodes.set('memoir',n);}});
 const doc={hidden:false,body:{dataset:{}},createElement:el,querySelector:()=>el()};
 let receipt=null,visible=true,recovering=false,stops=0,writes=0;
 const runtime={snapshot:()=>w.snapshot(),riverJogState:()=>({active:w.jogStatus().kind==='walking',receipt}),
  stopRiverJog(){stops++;w.stopPairJog();receipt=null;},clearRiverJogReceipt(){receipt=null;}};
 const ui=mountRiverJog(doc,{runtime,storage:{getItem:k=>store.get(k),setItem(k,v){writes++;store.set(k,v);}},
  walk:()=>false,notice(){},closeRoutes(){},beforeRun(){}});
 const refresh=()=>ui.refresh({view:w.snapshot(),status:{jogRigReady:true,recovering},chapter:4,visible,canPlan:true});
 assert(w.beginPairJog(lane));refresh();
 for(let i=0;i<160;i++)w.tick(1/30);
 assert.equal(w.jogStatus().kind,'arrived');
 receipt={drawn:true,seconds:w.jogStatus().seconds};visible=false;
 refresh();refresh();
 assert.equal(readJog(store.get(RIVER_JOG_KEY)).rounds,1);
 assert.equal(writes,1);assert.equal(stops,0);
 assert.equal(nodes.get('riverJogAction').hidden,true);

 // A hidden or broken render context must not mint a new result.
 for(const [hidden,lost] of [[true,false],[false,true]]){
  doc.hidden=hidden;recovering=lost;receipt={drawn:true,seconds:w.jogStatus().seconds};
  refresh();assert.equal(writes,1);assert.equal(receipt,null);
 }
});

function boundJog({startNearby=false}={}){
 const world=createWanderWorld({...checked,spawn:{
  player:ts.player.start.id,companion:startNearby?'river_path_2':ts.companion.start.id,
 }});
 world.command('companion',{type:'wait'});
 const buttons=new Map(),notices=[],requests=[];
 const root={append(b){buttons.set(b.id,b);},prepend(){}};
 const doc={hidden:false,body:{dataset:{}},querySelector:s=>s==='dialog[open]'?null:root,createElement:()=>({})};
 let selected='actor-a',begun=0,receipt=null;
 const storage=new Map(),runtime={
  snapshot:()=>world.snapshot(),routeMeters:(role,id)=>world.routeMeters(role,id),
  command:(role,cmd)=>world.command(role,cmd),
  riverJogState:()=>({active:world.jogStatus().kind==='walking',receipt}),
  beginRiverJog(){begun++;return world.beginPairJog(lane);},
  stopRiverJog:()=>world.stopPairJog(),clearRiverJogReceipt(){receipt=null;},
 };
 const ui=mountRiverJog(doc,{runtime,walk:(r,n)=>world.command(r,{type:'move',node:n,requireClear:true}),
  notice:s=>notices.push(s),closeRoutes(){},beforeRun(){},canStage:()=>true,
  rolePort:{role:()=>selected,available:()=>true,ask(role,view,options){
   return new Promise(resolve=>requests.push({role,view,options,resolve}));
  }},
  storage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 });
 const refresh=()=>ui.refresh({view:world.snapshot(),status:{jogRigReady:true},chapter:4,visible:!doc.hidden});
 const step=(n=180)=>{for(let i=0;i<n;i++){world.tick(1/30);refresh();}};
 const answer=async actionId=>{requests.at(-1).resolve({actionId});await Promise.resolve();refresh();};
 const action=buttons.get('riverJogAction');
 refresh();
 return {world,runtime,storage,doc,requests,notices,step,answer,refresh,action,
  select:id=>{selected=id;refresh();},
  begun:()=>begun,finish:()=>{receipt={drawn:true,seconds:world.jogStatus().seconds};refresh();}};
}

test('bound jog asks rather than walking the companion; refusal never moves or writes a record',async()=>{
 const f=boundJog({startNearby:true}),old=f.world.snapshot().companion;
 f.action.onclick();f.refresh();
 assert.equal(f.requests.length,1);
 assert.deepEqual(f.requests[0].options.map(x=>x.id),['wait','roam0']);
 assert.equal(f.action.textContent,'取消邀请');
 assert.deepEqual(f.world.snapshot().companion,old);
 await f.answer('wait');f.step();
 assert.equal(f.begun(),0);assert.deepEqual(f.world.snapshot().companion,old);
 assert.equal(f.storage.size,0);
});

test('an accepted jog walks to the second line, then really runs and saves only one witnessed finish',async()=>{
 const f=boundJog({startNearby:true});
 f.action.onclick();f.refresh();await f.answer('roam0');
 assert.equal(f.action.textContent,'取消等候');assert.equal(f.begun(),0);
 assert.equal(f.world.snapshot().companion.target,ts.companion.start.id);
 f.step(500);assert.equal(f.begun(),1);assert.equal(f.world.jogStatus().kind,'arrived');
 assert.equal(f.storage.size,0);f.finish();f.refresh();
 assert.equal(readJog(f.storage.get(RIVER_JOG_KEY)).rounds,1);
 assert.equal(f.requests.length,1);
});

test('late acceptance after cancellation, changing bound role, or backgrounding is ignored',async()=>{
 for(const cancel of [
  f=>f.action.onclick(),f=>f.select('actor-b'),f=>{f.doc.hidden=true;f.refresh();},
 ]){
  const f=boundJog();f.action.onclick();f.refresh();cancel(f);await f.answer('roam0');
  f.step();assert.equal(f.begun(),0);assert.equal(f.storage.size,0);
 }
});

test('cancel during accepted companion approach halts only that walk and never starts a run',async()=>{
 const f=boundJog({startNearby:true});f.action.onclick();f.refresh();await f.answer('roam0');
 assert.equal(f.action.textContent,'取消等候');f.step(5);f.action.onclick();
 f.step();assert.equal(f.world.snapshot().companion.target,null);
 assert.equal(f.begun(),0);assert.equal(f.storage.size,0);
});
