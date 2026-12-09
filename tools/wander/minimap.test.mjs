import {COMPANION_DOT,drawCompanionDot,miniMapCompanion} from './minimap.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAP_BEDROOM,indexMapRoads,mapPoint,createMiniMapLocator,miniMapLocation,mountMiniMap,residentMapDots,RESIDENT_DOT} from './minimap.mjs';
import {atlasArrivalText,atlasPlaces,atlasBackdrop,atlasPinchFocus,atlasProjection,memoirPhotoPlace,atlasLanding,atlasPinGroups} from './route-atlas.mjs';
import {HOME} from './home-room.mjs';
import {BEDROOM} from './home-bedroom.mjs';
import {MALL,MALL_NAME} from './mall.mjs';
import {SHOP} from './corner-shop.mjs';
import {RECORD} from './record-shop.mjs';
import {RIVER_BENCH} from './river-bench.mjs';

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
 player={...player,target:'leaf'};
 map.refresh(player,'leaf',undefined,'b');
 button.onclick();
 assert.equal(calls.at(-1),'leaf','draw the real safe landing');
 assert.equal(opened.at(-1),'b','reopen the selected destination, not a hidden named node');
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


test('loaded residents move on the map without following unloaded positions or recomputing a route',()=>{
 const player={id:'a',x:0,y:0,z:0,yaw:0,target:'b'}, b={id:'b',x:8,y:0,z:0};
 const sites=[{id:'live',p:{x:3,y:0,z:2}},{id:'unknown',p:{x:5,y:0,z:2}},
  {id:'floor2',p:{x:2,y:2,z:3}},{id:'distant',p:{x:28,y:0,z:0}}];
 assert.deepEqual(residentMapDots(player,sites,['live','floor2','distant']),[{id:'live',x:3,y:0,z:2}]);
 let t=0,called=0,pathCalls=0;const paints=[];
 const ctx={setTransform(){},clearRect(){paints.length=0;},fillRect(){},beginPath(){this.points=[]},
  moveTo(...p){this.points.push(p)},lineTo(...p){this.points.push(p)},stroke(){},
  fill(){if(this.fillStyle===RESIDENT_DOT)paints.push(this.points)},arc(){},save(){},restore(){},
  translate(){},rotate(){},closePath(){},fillText(){}};
 const create=tag=>({tag,children:[],append(n){this.children.push(n);},prepend(n){this.children.unshift(n);},setAttribute(){},
  ...(tag==='canvas'?{clientWidth:84,clientHeight:64,getContext:()=>ctx}:{})});
 const doc={createElement:create,getElementById:()=>null,head:create('head')};
 const map=mountMiniMap(doc,{layout:{nodes:[player,b],edges:[['a','b']]},places:[{id:'a',name:'起点',point:player}],
  dock:create('div'),open(){},residents(){called++;return sites;},now:()=>t,remainingRoute(){pathCalls++;return [player,b];}});
 map.refresh(player,'b',['live']);const first=paints[0];
 assert.equal(paints.length,1);
 sites[0].p.x+=1.1;t=100;map.refresh(player,'b',['live']);assert.deepEqual(paints[0],first);
 t=300;map.refresh(player,'b',['live']);assert.notDeepEqual(paints[0],first);
 assert.equal(called,2);assert.equal(pathCalls,1);
 map.refresh(player,'b',[]);assert.equal(paints.length,0);
 assert.equal(pathCalls,1);
});


test('a seated player at the riverside bench is not labelled as being by the mall',()=>{
 const bench=RIVER_BENCH.ready.player;
 const home=HOME.points.player;
 const layout={nodes:[home,bench]};
 assert(!atlasPlaces(layout).some(p=>p.id===bench.id));
 const places=atlasPlaces({...layout,riverBenchSeats:{player:{ready:bench.id}}});
 const loc=miniMapLocation(RIVER_BENCH.focus.player,places);
 assert.equal(loc.place.id,bench.id);
 assert.equal(loc.name,'河畔长椅');
});


test('verified venues resolve actual rooms and their own counters, never the street or another floor',()=>{
 const nodes=[MALL.lobby,MALL.fashion,MALL.jewelry,MALL.home,...Object.values(SHOP.points),...Object.values(RECORD.points)];
 const layout={nodes,mall:true,cornerShop:true,recordShop:true};
 const places=atlasPlaces(layout),loc=(point,list=places)=>miniMapLocation(point,list);
 for(const [p,name] of [[MALL.lobby,MALL_NAME],[MALL.jewelry,'百货 · 饰品柜台'],
   [SHOP.points.till,'食品店 · 收银台'],[RECORD.points.deck,'唱片铺 · 唱机']]){
  const actual=loc(p);
  assert.equal(actual.name,name);assert.equal(actual.place.id,p.id);
 }
 assert.equal(loc(SHOP.points.inside).name,'街角食品饮品店');
 assert.equal(loc(RECORD.points.foyer).name,'河畔唱片铺');
 for(const p of [SHOP.points.porch,RECORD.points.porch,{...SHOP.points.till,y:2},{...MALL.jewelry,y:2}])
  assert(!loc(p).place?.indoorParent);
 assert.equal(loc(RECORD.points.porch).name,'河畔唱片铺附近');
 assert(!loc(RECORD.points.deck,atlasPlaces({nodes})).place?.indoorParent);
});


test('local screen query preserves every intersecting road without duplicates across cells',()=>{
 const road=(x,z,u,v)=>[{x,z,y:0},{x:u,z:v,y:0}];
 const shared=road(-32,-8,32,8),crossing=road(-5000,-17,5000,18);
 const district=Array.from({length:400},(_,i)=>road((i%20-10)*12,(Math.floor(i/20)-10)*12,(i%20-10)*12+9,(Math.floor(i/20)-10)*12+3));
 const graph=[...district,shared,crossing,road(-70,-70,-60,-60)];
 const query=indexMapRoads(graph);
 for(const [x,z,w,h] of [[0,0,80,64],[-32,-32,38,118],[31.9,-.1,103,83],[67,22,68,50]]){
  const scale=Math.min(w,h)/46,dx=(w/2+2)/scale,dz=(h/2+2)/scale;
  const baseline=graph.filter(([a,b])=>Math.min(a.x,b.x)<=x+dx&&Math.max(a.x,b.x)>=x-dx&&
   Math.min(a.z,b.z)<=z+dz&&Math.max(a.z,b.z)>=z-dz);
  const actual=[...query({x,z},w,h)];
  assert.deepEqual(new Set(actual),new Set(baseline));
  assert.equal(actual.length,baseline.length);
  assert(actual.length<graph.length/3);
 }
 assert([...query({x:0,z:0},80,64)].includes(crossing));
 assert.deepEqual(query({x:NaN,z:0},80,64),[]);
});

test('atlas redraws geography only when the view changes and releases its bitmap on close',()=>{
 let redraws=0,blits=0,allocated=0,layer;
 const backdrop=atlasBackdrop(()=>{allocated++;return layer={getContext:()=>({setTransform(){}})};});
 const ctx={drawImage(image,x,y,w,h){assert.equal(image,layer);assert.deepEqual([x,y,w,h],[0,0,160,100]);blits++;}};
 const paint=(camera,width=320)=>backdrop.paint(ctx,{width,height:200,dpi:2,camera},()=>redraws++);
 assert.equal(allocated,0,'constructing the game does not allocate an atlas bitmap');
 paint([160,100,.3,.6,1,0,0]);paint([160,100,.3,.6,1,0,0]);
 assert.deepEqual([allocated,redraws,blits],[1,1,2]);
 paint([160,100,.4,.6,1,0,0]);assert.equal(redraws,2);
 backdrop.clear();assert.deepEqual([layer.width,layer.height],[0,0]);
 paint([160,100,.4,.6,1,0,0]);assert.deepEqual([allocated,redraws,blits],[2,3,4]);
 paint([160,100,.4,.6,1,0,0],5001);assert.deepEqual([allocated,redraws,blits],[2,4,4]);
 assert.deepEqual([layer.width,layer.height],[0,0]);
});

test('atlas works with no detached canvas context and paints geography directly',()=>{
 const target={drawImage(){assert.fail('no cached canvas available');}};
 const backdrop=atlasBackdrop(()=>({getContext:()=>null}));
 let times=0;
 const paint=()=>backdrop.paint(target,{width:320,height:200,dpi:1,camera:[0]},ctx=>{
  assert.equal(ctx,target);times++;
 });
 paint();paint();assert.equal(times,2);
});


test('a pinch follows its midpoint at rotated map angles and can reset to the overview',()=>{
 const b={west:-100,east:100,south:-60,north:60},w=410,h=220;
 for(const yaw of [-.9,0,1.6])for(const pitch of [.31,1.1]){
  const from=atlasProjection(b,w,h,yaw,pitch,1.7,null);
  const at=from.ground(218,90);
  assert.ok(Math.hypot(...from.point({...at,y:0}).map((v,i)=>v-[218,90][i]))<1e-9);
  for(const to of [1.7,2.4]){
   const center=atlasPinchFocus(b,w,h,yaw,pitch,1.7,to,null,252,106,34,16);
   const point=atlasProjection(b,w,h,yaw,pitch,to,center).point({...at,y:0});
   assert.ok(Math.hypot(point[0]-252,point[1]-106)<1e-9);
  }
 }
 assert.equal(atlasPinchFocus(b,w,h,0,.8,2,1,{x:14,z:8},210,102,0,0),null);
 const edge=atlasPinchFocus(b,w,h,0,.8,2,2,null,210,102,900,0);
 assert.equal(edge.x,b.west);
});


test('memoir photo locations only resolve to real compatible sites in the current map',()=>{
 const lounge={id:'river_lounge_rug',x:8,y:0,z:3};
 const player={id:'newstreet_20',x:0,y:0,z:0},partner={id:'newstreet_20_side',x:2,y:0,z:0};
 const layout={nodes:[lounge,player,partner]};
 const old=atlasPlaces(layout);
 assert.equal(memoirPhotoPlace('photo',old),null);
 const active=atlasPlaces({...layout,chunks:['new_street_surface','new_street_facades','new_street_vista'].map(id=>({id}))});
 assert.equal(memoirPhotoPlace('photo',active)?.point,player);
 assert.equal(memoirPhotoPlace('sofa-photo',active)?.point,lounge);
 assert.equal(memoirPhotoPlace('river-photo',active),null);
 assert.equal(memoirPhotoPlace('mail',active),null);
});

test('busy landmark uses only close, same-floor, connected and physically clear alternatives',()=>{
 const target={id:'rug',x:0,y:0,z:0},place={id:'rug',point:target};
 const companion={...target,target:null,moving:false};
 const near={id:'wall',x:1,y:0,z:0};
 const clear={id:'landing',x:-1.5,y:0,z:0};
 const candidates=[{id:'upper',x:0,y:2,z:0},near,clear,{id:'far',x:3,y:0,z:0}];
 const calls=[],route=id=>{calls.push(id);return id==='wall'||id==='landing'? [id]:null;};
 const line=p=>p.id!=='wall';
 assert.deepEqual(atlasLanding(place,companion,candidates,route,line),{id:'landing',path:['landing']});
 assert.deepEqual(calls,['rug','landing']);
 assert.equal(atlasLanding(place,{...companion,x:8},candidates,route,line),null);
 assert.equal(atlasLanding(place,{...companion,moving:true},candidates,route,line),null);
 assert.equal(atlasLanding({...place,resident:true},companion,candidates,route,line),null);
 assert.equal(atlasLanding(place,companion,[near],route,line),null);
 assert.deepEqual(atlasLanding(place,companion,candidates,()=>['exact'],line),{id:'rug',path:['exact']});
 assert.deepEqual(atlasLanding(place,companion,candidates,()=>['active'],line,'landing'),{id:'landing',path:['active']});
});

test('minimap location index preserves exact cross-cell, floor and tie behavior without rescanning far pins',()=>{
 let reads=0;
 const p=(id,x,y,z)=>({id,name:id,point:{x,y,z}});
 const far=Array.from({length:80},(_,i)=>({id:'far'+i,name:'far',point:{
  get x(){reads++;return 500+i;},y:0,z:-100,
 }}));
 const places=[p('first',-33,0,-40),p('second',-31,0,-40),p('upper',-31,2,-40),
  p('near limit',23,0,-60),p('other quadrant',32,0,64),...far];
 const points=[{x:-32,y:0,z:-40},{x:-32,y:2,z:-40},{x:-32.001,y:0,z:-40},
  {x:-.99,y:0,z:-60},{x:-1,y:0,z:-60},{x:-1.01,y:0,z:-60},
  {x:31.999,y:0,z:63.999},{x:32,y:0,z:64},{x:525,y:0,z:-100}];
 const expected=points.map(at=>miniMapLocation(at,places));
 assert.equal(expected[0].place.id,'first');
 assert.equal(expected[4].place,null);
 const find=createMiniMapLocator(places);
 reads=0;
 for(let i=0;i<points.length-1;i++)assert.deepEqual(find(points[i]),expected[i]);
 assert.equal(reads,0,'the outdoor scan never touches remote pins');
 assert.deepEqual(find(points.at(-1)),expected.at(-1));
 const once=reads;assert(once>0);
 assert.deepEqual(find({...points.at(-1),yaw:2}),expected.at(-1));
 assert.equal(reads,once,'a camera turn does not look up the same position again');
});

test('arrival at a waypoint never implies a resident is available to greet',()=>{
 const person={id:'stand',residentId:'clerk',name:'西门'};
 assert.equal(atlasArrivalText(person,'stand',false),'到了见面点 · 西门暂不在身边');
 assert.equal(atlasArrivalText(person,'stand',true),'可以打招呼 · 西门');
 const patrol={...person,roaming:true};
 assert.equal(atlasArrivalText(patrol,'n1',false,true),'已到刚才看到的位置 · 西门暂不在身边');
 assert.equal(atlasArrivalText(patrol,'stand',false),'已到常去街区 · 西门暂不在身边');
 assert.equal(atlasArrivalText({id:'home',name:'家'},'home',false),'已到达 · 家');
 assert.equal(atlasArrivalText({id:'home',name:'家'},'porch',false),'已到附近 · 家');
});

test('companion map marker only uses nearby real same-level coordinates and its own outline',()=>{
 const player={x:2,y:0,z:3},mate={x:5,y:.1,z:7};
 assert.equal(miniMapCompanion(player,mate),mate);
 assert.equal(miniMapCompanion(player,{...mate,y:1}),null);
 assert.equal(miniMapCompanion(player,{...mate,x:40}),null);
 assert.equal(miniMapCompanion(player,{...mate,z:NaN}),null);
 assert.equal(miniMapCompanion(player,null),null);
 const strokes=[];
 const ctx={beginPath(){},arc(x,y,r){assert.deepEqual([x,y,r],[17,19,4.25]);},
  stroke(){strokes.push([this.strokeStyle,this.lineWidth]);}};
 drawCompanionDot(ctx,17,19);
 assert.deepEqual(strokes,[['#182230',3.3],[COMPANION_DOT,1.55]]);
});


test('shown atlas touch buttons do not overlap or merge a chain of distant places',()=>{
 const pts=[{id:'home',x:90,y:90},{id:'mall',x:70,y:78},{id:'metro',x:225,y:89},
  {id:'record',x:122,y:93},{id:'door',x:164,y:90},{id:'between',x:143,y:91}];
 const groups=atlasPinGroups(pts);
 assert.deepEqual(groups[0].map(x=>x.id),['home','mall','record']);
 assert.deepEqual(groups[2].map(x=>x.id),['door','between']);
 assert.equal(groups.flat().length,pts.length);
 assert.equal(groups[0][0].id,'home','prioritized place stays at its real point');
 assert.deepEqual(groups[1],[pts[2]]);
 for(const [i,[a]] of groups.entries())for(const [b] of groups.slice(i+1))
  assert(Math.abs(a.x-b.x)>=40||Math.abs(a.y-b.y)>=40);
 const coincident=[{x:1,y:1},{x:1,y:1}];
 assert.deepEqual(atlasPinGroups(coincident),[coincident]);
 assert.deepEqual(atlasPinGroups(pts.map(({id},i)=>({id,x:i*40,y:i*40}))).map(g=>g.length),[1,1,1,1,1,1]);
 assert.deepEqual(atlasPinGroups([]),[]);
});
