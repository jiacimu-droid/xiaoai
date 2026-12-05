import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAP_BEDROOM,mapPoint,miniMapLocation,mountMiniMap} from './minimap.mjs';
import {atlasPlaces} from './route-atlas.mjs';
import {HOME} from './home-room.mjs';
import {BEDROOM} from './home-bedroom.mjs';

test('minimap follows only the active remaining route and reopens its destination',()=>{
 const calls=[],traces=[],opened=[];
 const ctx={
  setTransform(){},clearRect(){traces.length=0;},fillRect(){},beginPath(){this.line=[];},
  moveTo(...p){this.line.push(p);},lineTo(...p){this.line.push(p);},
  stroke(){if(this.strokeStyle==='#ffd590')traces.push(this.line);},
  fill(){},arc(){},save(){},restore(){},translate(){},rotate(){},closePath(){},fillText(){},
 };
 const create=tag=>({tag,children:[],append(n){this.children.push(n);},prepend(n){this.children.unshift(n);},setAttribute(){},
  ...(tag==='canvas'?{clientWidth:84,clientHeight:64,getContext:()=>ctx}:{})});
 const doc={createElement:create,getElementById:()=>null,head:create('head')},dock=create('div');
 const a={id:'a',x:0,y:0,z:0},b={id:'b',x:8,y:0,z:0};
 const places=[{id:'a',name:'出发地',point:a},{id:'b',name:'目的地',point:b}];
 let player={...a,target:'b',yaw:0},waypoint={x:2,y:0,z:0};
 const map=mountMiniMap(doc,{layout:{nodes:[a,b],edges:[['a','b']]},places,dock,
  open:id=>opened.push(id),remainingRoute(id){calls.push(id);return [player,...(waypoint?[waypoint]:[]),b];}});
 const button=dock.children[0].children[0];
 map.refresh(player,'b');
 assert.deepEqual(traces[0],[[42,32],mapPoint(player,waypoint,84,64),mapPoint(player,b,84,64)]);
 button.onclick();
 assert.deepEqual(opened,['b']); // do not reopen on the already-passed nearby place
 player={...player,x:.1};
 map.refresh(player,'b');
 assert.equal(calls.length,1); // a frame is not a pathfinding request
 player={...player,x:2.5};waypoint=null;
 map.refresh(player,'b');
 assert.deepEqual(traces[0],[[42,32],mapPoint(player,b,84,64)]);
 player={...player,target:'a'};
 map.refresh(player,'b');
 assert.equal(traces.length,0); // unrelated actor motion must not redraw a stale route
 map.refresh(player,null);
 button.onclick();
 assert.deepEqual(opened,['b','a']);
 assert.deepEqual(calls,['b','b']);
});

test('the actual bedroom supplies its own map entry and nearby selection; old packs do not advertise it',()=>{
 const home=HOME.points.player,bed=BEDROOM.points.player;
 const old={nodes:[home,bed],destinations:[{id:MAP_BEDROOM,label:'旧资源假卧室'}]};
 assert(!atlasPlaces(old).some(p=>p.id===MAP_BEDROOM));
 assert.equal(miniMapLocation(bed,atlasPlaces(old)).place.id,home.id);
 const added=atlasPlaces({...old,bedroom:true});
 assert.deepEqual(added.slice(0,2).map(p=>p.id),[home.id,bed.id]);
 const entry=added.find(p=>p.id===MAP_BEDROOM);
 assert.equal(entry.point,bed);
 assert.equal(entry.name,'家 · 卧室');
 assert.match(entry.description,/躺下休息/);
 assert.equal(miniMapLocation(bed,added).place,entry);
 assert.equal(miniMapLocation(home,added).place.id,home.id);
});
