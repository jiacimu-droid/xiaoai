import test from 'node:test';
import assert from 'node:assert/strict';
import {createWanderWorld} from './world-core.mjs';
import {riverLayout} from './river-walk.mjs';
import {riverBenchLayout} from './river-bench.mjs';
import {RIVER_JOG,riverJogLayout,atJogPad,readJog,saveJog,RIVER_JOG_KEY} from './river-jog.mjs';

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
