import assert from 'node:assert/strict';import test from 'node:test';
import {createOrienteer,readOrienteer,ORIENTEER_KEY,orienteerPlan,orienteerLayout} from './south-orienteer.mjs';
const go=(x,z)=>({x,y:.17,z,moving:false,target:null});
const plan={starts:{player:go(0,0),companion:go(8,0)},stages:[go(1,0),go(2,0),go(3,0),go(9,0),go(10,0),go(11,0)].map(n=>[n,''])};
const store=()=>({setItem(k,v){assert.equal(k,ORIENTEER_KEY);this.v=v;}});
function lap(c,clock=50){
 const v={...plan.starts};assert.ok(c.begin(v,clock));
 for(let i=0;i<3;i++){v.player=plan.stages[i][0];assert.ok(c.observe(v,'player',clock+500*(i+1),true));}
 assert.ok(c.handover(v,clock+10000));
 for(let i=3;i<6;i++){v.companion=plan.stages[i][0];assert.ok(c.observe(v,'companion',clock+10000+500*(i-2),true));}
}
test('both runners and all six checkpoints are required; automatic navigation and wrong floors do not count',()=>{
 const game=createOrienteer(plan,readOrienteer(null));const v={...plan.starts};
 assert.ok(!game.begin({...v,companion:{...v.companion,moving:true}},0));
 assert.ok(game.begin(v,0));v.player=plan.stages[1][0];
 assert.ok(!game.observe(v,'player',500,true));v.player={...plan.stages[0][0],target:'auto'};
 assert.ok(!game.observe(v,'player',500,true));v.player=go(1,0);
 assert.ok(!game.observe({...v,player:{...v.player,y:5}},'player',500,true));
 assert.ok(!game.observe(v,'player',500,false));assert.ok(!game.observe(v,'companion',500,true));
 assert.ok(game.observe(v,'player',500,true));assert.equal(game.state().index,1);
 assert.equal(game.save(store()),null);
});
test('best time excludes handover, persists on successful save and round can retry a write error',()=>{
 const g=createOrienteer(plan,readOrienteer({version:1,rounds:1,best:2800}));lap(g);
 assert.equal(g.state().pending,3000);assert.throws(()=>g.save({setItem(){throw Error('full')}}));
 assert.equal(g.state().state,'receipt');assert.equal(g.state().record.rounds,1);
 const mem=store();assert.deepEqual(g.save(mem),{version:1,rounds:2,best:2800});
 assert.equal(g.save(mem),null);assert.equal(readOrienteer(mem.v).rounds,2);
 g.restart();assert.equal(g.state().index,0);assert.equal(g.state().record.best,2800);
});
test('abandoning a partial round writes nothing and current score does not carry to a new round',()=>{
 const g=createOrienteer(plan,readOrienteer(null));const v={...plan.starts};
 assert.ok(g.begin(v,0));v.player=plan.stages[0][0];assert.ok(g.observe(v,'player',100,true));g.restart();
 assert.equal(g.save(store()),null);assert.equal(g.state().record.rounds,0);assert.equal(g.state().index,0);
 assert.equal(readOrienteer({version:1,rounds:6,best:-1}).rounds,0);
});
test('a legacy map never receives new route nodes; a compatible map keeps its original graph untouched',()=>{
 const l={nodes:[{id:'south_finishA_3',x:145.78,y:.17,z:62.55}],edges:[],
   chunks:[{id:'south_street',url:'models/south-street.glb'}]};
 assert.equal(orienteerPlan({layout:l}),null);assert.equal(orienteerLayout(l,null),l);
 l.terrain={southStreetSurvey:{x:118.6,z:59.9,step:.35,width:118,depth:91,cmRuns:Array(3010)}};
 const p=orienteerPlan({layout:l}),next=orienteerLayout(l,p);
 assert.equal(l.nodes.length,1);assert.equal(next.nodes.length,9);
 assert.equal(orienteerLayout(next,p),next);assert.equal(next.edges.length,10);
});
