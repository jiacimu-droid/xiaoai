import test from 'node:test';
import assert from 'node:assert/strict';
import {readWanderPrefs} from './wander-menu.mjs';
import {mountRouteAtlas} from './route-atlas.mjs';
test('default display settings and prior saves keep other game data independent',()=>{
 assert.deepEqual(readWanderPrefs(null),{frames:'auto',voice:true,chatAutoplay:false});
 assert.deepEqual(readWanderPrefs('{"frames":"battery","voice":false,"other":"ignored"}'),{frames:'battery',voice:false,chatAutoplay:false});
 for(const bad of ['null','3','bad','x'.repeat(260)])assert.deepEqual(readWanderPrefs(bad),{frames:'auto',voice:true,chatAutoplay:false});
});

test('autoplay is explicit, retained independently of the master audio setting',()=>{
 assert.deepEqual(readWanderPrefs('{"voice":false,"chatAutoplay":true}'),{frames:'auto',voice:false,chatAutoplay:true});
 assert.equal(readWanderPrefs('{"chatAutoplay":"true"}').chatAutoplay,false);
 assert.equal(readWanderPrefs('{"chatAutoplay":1}').chatAutoplay,false);
});

test('atlas tracks real routes and rechecks a street greeting before handing off',t=>{
 const handlers=new Map(),timers=new Map();let timerId=0,delayClose=false;
 t.mock.method(globalThis,'setInterval',fn=>{timers.set(++timerId,fn);return timerId;});
 t.mock.method(globalThis,'clearInterval',id=>timers.delete(id));
 const oldGlobals={};
 for(const [key,value] of Object.entries({
  requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},ResizeObserver:class {observe(){}}
 })){
  oldGlobals[key]=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
 }
 t.after(()=>{for(const [key,desc] of Object.entries(oldGlobals)){
  if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];
 }});
 const el=()=>({dataset:{},style:{},children:[],classList:{add(){}},
  setAttribute(){},before(){},append(...children){this.children.push(...children);},querySelector(){return null;},addEventListener(){}});
 const elements=new Map();
 const doc={hidden:false,head:el(),createElement:el,getElementById(id){if(!elements.has(id))elements.set(id,el());return elements.get(id);},
  querySelector(){return null;},addEventListener(event,fn){handlers.set(event,fn);}};
 const actions=el();doc.getElementById('atlasGo').parentElement=actions;
 const toolbar=el();toolbar.insertBefore=toolbar.append;doc.getElementById('atlasReset').parentElement=toolbar;
 const a={id:'a',x:0,y:0,z:0},b={id:'b',x:8,y:0,z:0},spot={id:'npc',x:10,y:0,z:0};
 const dialog=doc.getElementById('routeAtlas');
 Object.assign(dialog,{open:false,showModal(){this.open=true;},close(){this.open=false;if(!delayClose)handlers.get('close')();},
  addEventListener(event,fn){handlers.set(event,fn);}});
 doc.getElementById('atlasDrawing').getContext=()=>null;
 let point={...a,node:'a',moving:true,target:'b'},pathReads=0,walks=[],greeted=[],neighbor=false,greetOK=false;
 let active=null,queued=null,stops=0;
 const atlas=mountRouteAtlas(doc,{layout:{nodes:[a,b,spot],edges:[['a','b'],['b','npc']]},
  places:[{id:'a',name:'出发',point:a},{id:'b',name:'目的地',point:b},
   {...spot,point:spot,name:'叶言',resident:true,residentId:'yeyan'}],prepare(){},
  greet(id){assert.equal(dialog.open,false);greeted.push(id);return greetOK;},
  navigating:()=>active,
  stopNavigation(expected){assert.equal(expected,active);stops++;active=null;queued=null;
   point={...point,target:null,moving:false};return true;},
  runtime:{snapshot:()=>({player:point,companion:a}),status:()=>({}),pendingRoute:()=>queued,
   nearbyResident:(_at,id)=>neighbor&&id==='yeyan'?{id}:null,
   routePreview(_role,id){pathReads++;return [point,id==='b'?b:id==='npc'?spot:a];}},
  walk(place){walks.push(place.id);return true;}});
 const go=doc.getElementById('atlasGo'),distance=doc.getElementById('atlasDistance');
 const tick=()=>{for(const fn of timers.values())fn();};
 atlas.open();
 assert.equal(doc.getElementById('atlasPlaceName').textContent,'目的地');
 assert.equal(distance.textContent,'正在前往，剩余约 8 米');assert.equal(go.disabled,true);
 const locate=toolbar.children[0];assert.equal(locate.hidden,false);
 locate.onclick();assert.equal(doc.getElementById('atlasPlaceName').textContent,'目的地');
 assert.deepEqual(walks,[]);assert.equal(stops,0);
 tick();assert.equal(pathReads,1);
 point={...point,x:3.5};tick();
 assert.equal(distance.textContent,'正在前往，剩余约 5 米');
 const visibility=()=>handlers.get('visibilitychange')();
 doc.hidden=true;point={...b,node:'b',moving:false,target:null};visibility();tick();
 assert.equal(dialog.open,true);assert.equal(timers.size,0);assert.equal(pathReads,2);
 doc.hidden=false;visibility();visibility();
 assert.equal(timers.size,1);assert.equal(distance.textContent,'你就在这里');assert.equal(go.disabled,true);
 go.onclick();assert.deepEqual(walks,[]);
 doc.getElementById('atlasPlaces').children[0].onclick();
 assert.equal(distance.textContent,'步行约 8 米');assert.equal(go.disabled,false);
 go.onclick();assert.deepEqual(walks,['a']);assert.equal(dialog.open,false);assert.equal(timers.size,0);
 atlas.open('b');assert.equal(timers.size,1);dialog.close();assert.equal(timers.size,0);
 atlas.open('npc');assert.equal(go.textContent,'前往');
 neighbor=true;tick();assert.equal(go.textContent,'打招呼');
 assert.equal(go.disabled,false);assert.equal(distance.textContent,'街坊就在你身边');
 neighbor=false;go.onclick();
 assert.deepEqual(walks,['a'],'stale greeting must not start a navigation');
 assert.deepEqual(greeted,[]);assert.equal(dialog.open,true);
 neighbor=true;tick();delayClose=true;
 go.onclick();handlers.get('close')();assert.deepEqual(greeted,['yeyan']);assert.equal(dialog.open,true);
 assert.equal(timers.size,1,'failed dialog handoff restores one map refresh');
 greetOK=true;go.onclick();
 assert.deepEqual(greeted,['yeyan','yeyan']);
 assert.deepEqual(walks,['a']);assert.equal(dialog.open,false);assert.equal(timers.size,0);
 // Do not cancel arbitrary scripted movement; only the map's tracked route.
 point={...a,node:'a',moving:true,target:'b'};
 atlas.open('a');
 const stop=actions.children[0];assert.equal(stop.hidden,true);
 stop.onclick();assert.equal(stops,0);
 const destination={id:'b',name:'目的地'};
 active={point:b,place:destination};tick();
 assert.equal(stop.hidden,false);
 // A replaced route cannot be canceled by a stale press before the next render.
 active={point:b,place:destination};stop.onclick();assert.equal(stops,0);
 stop.onclick();assert.equal(stops,1);
 assert.equal(distance.textContent,'已停止前往目的地。');
 assert.equal(dialog.open,true);assert.equal(stop.hidden,true);
 // A destination queued while standing/returning cups remains cancellable.
 active={point:b,place:destination};queued={node:'b',phase:'stand'};tick();
 assert.equal(stop.hidden,false);doc.hidden=true;stop.onclick();assert.equal(stops,1);
 doc.hidden=false;stop.onclick();assert.equal(stops,2);assert.equal(stop.hidden,true);
 delayClose=false;dialog.close();doc.hidden=true;visibility();doc.hidden=false;visibility();
 assert.equal(timers.size,0,'returning from background must not restart a closed map');
});
