import test from 'node:test';
import assert from 'node:assert/strict';
import {bindFrameBuffer,frameBudget} from './frame-budget.mjs';
import {MAP_HOME,mapPoint,miniMapLocation} from './minimap.mjs';
import {HOME} from './home-room.mjs';

test('capability headroom paints sixty slots on stable 60Hz and no more than 61 on 120Hz',()=>{
 for(const hz of [60,90,120]){
  let paints=0,request=frameBudget();request.size(760,352,2);
  for(let i=0;i<hz;i++)paints+=Number(request.frame(i*1000/hz).draw);
  assert(paints>=58&&paints<=61,{hz,paints});
 }
});
test('sustained slow frames reduce 3D resolution with a floor; pause and resume do not pulse quality',()=>{
 const b=frameBudget();const original=b.size(760,352,2);
 let t=0,o;for(let i=0;i<260;i++)o=b.frame(t+=31);
 assert(o.scale<original&&o.scale>=.74);assert.equal(o.goal,30);
 const low=o.scale;b.reset();assert(b.frame(88890).draw);assert.equal(b.size(760,352,2),low);
 for(let j=0;j<460;j++)o=b.frame(t=88890+j*1000/60);
 assert.equal(o.goal,60);
});
test('weak rendering area and high-DPI buffers are bounded without changing map coordinates',()=>{
 const weak=frameBudget({weak:true});
 assert(weak.size(900,400,3.25)<=1.15);
 assert.deepEqual(mapPoint({x:5,z:7},{x:5,z:7},120,75),[60,37.5]);
 const [x,y]=mapPoint({x:0,z:0},{x:9,z:-5},120,75);assert(x>60&&y<37.5);
});
test('home is an actual interior and street locations are labeled without using resident names',()=>{
 const home={name:'家 · 河畔小屋',id:MAP_HOME,point:HOME.points.player};
 const resident={name:'小花',id:'r',point:{x:0,y:0,z:0},resident:true};
 const street={name:'老街中央',id:'n7',point:{x:1,y:0,z:0}};
 const places=[home,resident,street];
 assert.equal(miniMapLocation(HOME.points.player,places).name,'家 · 河畔小屋');
 assert.equal(miniMapLocation({x:0,y:0,z:0},places).place.id,'n7');
 assert.equal(miniMapLocation({x:0,y:-30,z:0},places).name,'东京街区');
});

test('saved battery mode never promotes itself above thirty display slots',()=>{
 const budget=frameBudget();budget.size(720,350,2);budget.setPreference('battery');
 let paints=0;
 for(let n=0;n<600;n++)paints+=Number(budget.frame(n*1000/60).draw);
 assert(paints>=299&&paints<=301);
 budget.setPreference('auto');
 let fast=0;for(let n=600;n<660;n++)fast+=Number(budget.frame(n*1000/60).draw);
 assert.equal(fast,60);
});

test('viewport applies layout dimensions and scale in one pass and skips identical observer measurements',()=>{
 const writes=[],renderer={setDrawingBufferSize:(...args)=>writes.push(args)};
 let projections=0;
 const camera={updateProjectionMatrix:()=>{projections++;}};
 const buffer=bindFrameBuffer(renderer,camera);
 assert.equal(buffer.scale(.9),false);
 assert(buffer.size(568,320,.97));
 assert.equal(buffer.size(568,320,.97),false);
 assert(buffer.size(320,568,.74));
 assert(buffer.scale(.8));
 assert.equal(buffer.size(320,568,.8),false);
 assert.equal(camera.aspect,320/568);
 assert.equal(projections,2);
 assert.deepEqual(writes,[[568,320,.97],[320,568,.74],[320,568,.8]]);
});


test('severe sustained stalls choose the existing floor in one resize; one hitch does not downgrade',()=>{
 const b=frameBudget({weak:true}),initial=b.size(568,320,1);
 let t=0,last,changes=[];
 for(let i=0;i<118;i++)last=b.frame(t+=i===12?410:1000/60);
 assert.equal(last.scale,initial);assert.equal(last.goal,60);
 for(let i=0;i<90;i++){
  last=b.frame(t+=i%2?305:340);
  if(last.changed)changes.push(last.scale);
 }
 assert.deepEqual(changes,[.74]);
 assert(last.scale<initial&&last.scale>=.74);assert.equal(last.goal,30);
});
test('real pauses and very long discontinuities never masquerade as repeated foreground stalls',()=>{
 const b=frameBudget(),initial=b.size(680,380,1.5);
 let t=0,last;
 for(let i=0;i<60;i++){
  if(i%7===0)b.reset();
  last=b.frame(t+=390);
 }
 assert.equal(last.scale,initial);assert.equal(last.goal,60);
 b.reset();
 for(let i=0;i<16;i++)last=b.frame(t+=330);
 assert.equal(last.scale,initial);
 last=b.frame(t+=3100);assert(last.draw&&!last.changed);
 for(let i=0;i<16;i++)last=b.frame(t+=330);
 assert.equal(last.scale,initial);
});

test('moderate load still steps gently, and severe load does not prevent quality recovery',()=>{
 const b=frameBudget({weak:true}),initial=b.size(568,320,1);
 let t=0,last,changes=[];
 for(let i=0;i<65;i++){
  last=b.frame(t+=1000/30);
  if(last.changed)changes.push(last.scale);
 }
 assert.deepEqual(changes,[initial-.12]);
 for(let i=0;i<40;i++)last=b.frame(t+=93);
 assert.equal(last.scale,.74);
 for(let i=0;i<750;i++)last=b.frame(t+=1000/60);
 assert.equal(last.goal,60);
 assert(last.scale>.74&&last.scale<=1);
});

test('brief smooth bursts mixed with repeated severe stalls still skip intermediate buffers',()=>{
 const b=frameBudget({weak:true});b.size(568,320,1);
 let t=0,o,changes=[];
 for(let i=0;i<55;i++){
  o=b.frame(t+=i%3===0?1000/60:125);
  if(o.changed)changes.push(o.scale);
 }
 assert.deepEqual(changes,[.74]);
 assert.equal(o.goal,30);
});

test('one mixed warm-up window cannot trigger a costly intermediate allocation',()=>{
 const b=frameBudget({weak:true}),initial=b.size(568,320,1);
 let t=0,last;
 for(let i=0;i<50;i++)last=b.frame(t+=i%2===0?17:35);
 assert.equal(last.scale,initial);
 for(let i=0;i<54;i++)last=b.frame(t+=i%2===0?17:35);
 assert.equal(last.scale,initial-.12);
});
