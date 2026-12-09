import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {makeSkipsScene} from './river-skips-scene.mjs';
import {SKIP_PADS,SKIP_TARGETS,SKIP_KEY,skipLayout,skipPair,skipCharge,skipShot,saveSkips,readSkips,skipTarget,saveSkipChallenge,readSkipChallenge,SKIP_CHALLENGE_KEY} from './river-skips.mjs';

const pose=p=>({...p,target:null,moving:false});
test('both surveyed pads are separate, reachable and fail closed over a wall',()=>{
 const map={riverWalk:true,terrain:{walkable:[[-51,-42,13.25,32]],obstacles:[],riverSurvey:{x:-51,z:13.25,width:37,depth:76,step:.25,cm:Array(37*76).fill(5)}},
  nodes:[{id:'river_path_2',x:-46.7,y:.05,z:23},{id:'river_path_3',x:-46.7,y:.05,z:30}],edges:[]};
 const layout=skipLayout(map);
 assert.equal(layout.riverSkips,true);assert.equal(layout.edges.length,4);
 assert.equal(skipLayout({...map,terrain:{...map.terrain,obstacles:[[-45,-44,19,28]]}}).riverSkips,undefined);
 const view={player:pose(SKIP_PADS.player),companion:pose(SKIP_PADS.companion)};
 assert(skipPair(view));assert(!skipPair({...view,companion:view.player}));
 assert(!skipPair({...view,player:{...view.player,target:'next'}}));
});
test('holding changes distance smoothly, and two targets need different release times',()=>{
 assert.equal(skipCharge(550),.5);assert.equal(skipCharge(1650),.5);
 assert.equal(skipCharge(-1),0);assert.equal(skipShot('invalid',.5),null);
 assert(!skipShot('companion',.5).hit);assert(skipShot('player',.5).hit);
 assert(skipShot('companion',.82).hit);
 for(const p of [0,.5,1]){
  const points=skipShot('player',p).points;
  assert(points.every(([x],i)=>i===0||x>points[i-1][0]));
 }
});
test('water contact effects must draw before a round can complete or store',()=>{
 const scene=makeSkipsScene(T);scene.arm('player');scene.throwStone(skipShot('player',.5));
 for(let i=0;i<35;i++)scene.frame(.06);
 assert.equal(scene.result(),null,'an elapsed timer cannot prove a visible effect');
 scene.arm('player');scene.throwStone(skipShot('player',.5));
 for(let i=0;i<35;i++){scene.frame(.06);scene.drew();}
 assert.deepEqual(scene.result(),{role:'player',hit:true,drawn:true});
 let raw=null;
 const st={getItem:()=>raw,setItem:(key,v)=>{assert.equal(key,SKIP_KEY);raw=v;}};
 assert.equal(saveSkips(st,[scene.result()]),null);
 assert.equal(saveSkips(st,[scene.result(),{role:'companion',hit:true,drawn:false}]),null);
 const previous=scene.result();
 scene.arm('companion');scene.throwStone(skipShot('companion',.82));
 for(let i=0;i<35;i++){scene.frame(.06);scene.drew();}
 assert.equal(saveSkips(st,[previous,scene.result()]).best,2);assert.equal(readSkips(raw).plays,1);
 scene.reset();assert.equal(scene.result(),null);
 scene.dispose();
});

test('six-shot relay moves and tightens physical rings, and only a full ordered series gets a separate record',()=>{
 const stage=makeSkipsScene(T),proof=[];
 for(let round=0;round<3;round++)for(const who of ['player','companion']){
  const target=skipTarget(who,round);
  assert(stage.arm(who,round));
  assert.notEqual(target.x,SKIP_TARGETS[who].x);
  assert(!stage.throwStone(skipShot(who,target.power)));
  assert(stage.shoot(who,target.power));
  for(let t=0;t<35;t++){stage.frame(.06);stage.drew();}
  proof.push(stage.result());
 }
 assert(skipTarget('player',0).radius>skipTarget('player',2).radius);
 const m=new Map([[SKIP_KEY,'{"version":1,"plays":1,"best":2,"last":2}']]);
 const store={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
 assert.equal(saveSkipChallenge(store,proof.slice(0,5)),null);
 assert.equal(saveSkipChallenge(store,[...proof.slice(0,5),{...proof[5],round:1}]),null);
 assert.deepEqual(saveSkipChallenge(store,proof),{version:1,plays:1,best:6,last:6});
 assert.equal(readSkipChallenge(m.get(SKIP_CHALLENGE_KEY)).best,6);
 assert.equal(readSkips(m.get(SKIP_KEY)).plays,1);
 stage.dispose();
});
