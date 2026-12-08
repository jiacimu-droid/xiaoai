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
