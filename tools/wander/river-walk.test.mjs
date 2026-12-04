import assert from 'node:assert/strict';
import test from 'node:test';
import {riverLayout} from './river-walk.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

const point=(id,x,z)=>({id,x,y:.05,z});
const base={
 nodes:[point('tea_street',-45.98,6.87),point('west_start',-48,6.87)],
 edges:[['west_start','tea_street']],
 chunks:[{id:'tea_outside',url:'models/tea-outside.glb',minX:-60,maxX:-30,minZ:-4,maxZ:9}],
 spawn:{player:'tea_street',companion:'west_start'},
 terrain:{walkable:[[-51,-42,5,8.4]],obstacles:[]},
};
const step=(world,n)=>{for(let i=0;i<n;i++)world.tick(.1);};

test('older tea maps keep their layout, and the surveyed promenade attaches only at the matching opening',()=>{
 const old={...base,nodes:[point('tea_street',-45,6.87),base.nodes[1]]};
 assert.equal(riverLayout(old),old);
 const layout=riverLayout(base);
 assert.equal(riverLayout(layout),layout);
 assert.deepEqual(layout.destinations,[{id:'river_view',label:'河畔步道'}]);
 const ground=createWalkSurface(layout.terrain),points=new Map(layout.nodes.map(n=>[n.id,n]));
 for(const [a,b] of layout.edges)assert(ground.clearLine(points.get(a),points.get(b)),a+' → '+b);
 assert.equal(ground.heightAt(-45.98,26),.05);
 assert(!ground.allowed(-38,36),'water has no walk surface');
 assert(!ground.allowed(-45,42.08),'construction fence blocks the full width');
});

test('both bodies can walk the route, restore their checkpoint and keep out of the closed end at run speed',()=>{
 const layout=riverLayout(base),world=createWanderWorld(layout);
 assert(world.command('companion',{type:'wait'}));
 assert(world.command('player',{type:'move',node:'river_view'}));
 step(world,260);
 assert.equal(world.snapshot().player.node,'river_view');
 assert(world.command('companion',{type:'move',node:'river_west_4'}));
 step(world,260);
 assert.equal(world.snapshot().companion.node,'river_west_4');
 const restored=createWanderWorld(layout,{savedCheckpoint:world.checkpoint()});
 assert.equal(restored.snapshot().player.node,'river_view');
 assert.equal(restored.snapshot().companion.node,'river_west_4');
 assert(restored.command('player',{type:'run'}));
 assert(restored.command('player',{type:'drive',x:0,z:1}));
 step(restored,60);
 assert(restored.snapshot().player.z>41.5&&restored.snapshot().player.z<42);
});
