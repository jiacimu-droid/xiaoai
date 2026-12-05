import test from 'node:test';
import assert from 'node:assert/strict';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';
import {withHashiraResidents} from './hashira-residents.mjs';

const ids=['n2','s12','newstreet_6_side','river_path_3','tea_street','metro_mouth','newstreet_20_side','river_west_2','east_avenue_s2'];
const nodes=ids.map((id,i)=>({id,x:8*i,y:.05,z:0}));
const fixture=()=>({actors:{player:{url:'models/player.glb'},companion:{url:'models/companion.glb'}},residentPlan:[],
 layout:{nodes,edges:nodes.slice(1).map((n,i)=>[nodes[i].id,n.id]),chunks:[],spawn:{player:ids[0],companion:ids[1]},
 terrain:{walkable:[[-5,69,-7,7]],obstacles:[]}}});

test('without the local avatar catalogue the game and map are unchanged',()=>{
 const m=fixture();
 assert.equal(withHashiraResidents(m),m);
 assert.equal(withHashiraResidents({...m,hashiraLocal:'true'}).residentPlan.length,0);
});
test('local catalogue places nine visitors without touching the old route or main party',()=>{
 const src={...fixture(),hashiraLocal:true};
 const next=withHashiraResidents(src);
 assert.equal(next.residentPlan.length,9);
 assert.equal(next.actors,src.actors);
 assert.equal(withHashiraResidents(next),next);
 assert.equal(next.layout.nodes.length,18);
 const ground=createWalkSurface(next.layout.terrain),by=new Map(next.layout.nodes.map(n=>[n.id,n]));
 assert(next.layout.edges.every(([a,b])=>ground.clearLine(by.get(a),by.get(b))&&ground.clearLine(by.get(b),by.get(a))));
 const w=createWanderWorld(next.layout);
 for(const q of next.residentPlan){
  assert.match(q.url,/^avatars\/[a-z]+\.glb$/);
  assert(Number.isFinite(w.routeMeters('player',q.meet.id)));
  assert(!ground.allowed(q.p.x,q.p.z));
 }
});
test('two chosen character skins are not duplicated, and an unsupported area never creates an unreachable marker',()=>{
 const m={...fixture(),hashiraLocal:true,actors:{player:{url:'avatars/sanemi.glb'},companion:{url:'avatars/shinobu.glb'}}};
 const next=withHashiraResidents(m);
 assert.equal(next.residentPlan.length,7);
 assert(!next.residentPlan.some(p=>['hashira_sanemi','hashira_shinobu'].includes(p.id)));
 const noFloor={...m,layout:{...m.layout,terrain:{walkable:[],obstacles:[]}}};
 assert.equal(withHashiraResidents(noFloor),noFloor);
});
