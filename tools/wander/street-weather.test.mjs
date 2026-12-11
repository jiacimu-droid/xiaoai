import {RAIN_STORY_KEY,createRainStory,rainInspection} from './weather-story.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {createStreetWeather,readWeather,weatherLabel,nextWeather,weatherCover,easeWeather,streetWeatherFact,rainGround,cottageRainView} from './street-weather.mjs';

import {HOME,inHome} from './home-room.mjs';
import {createWalkSurface} from './world-core.mjs';

const p={x:0,y:0,z:0};
test('optional drizzle stays lightweight, falls in world space and clears on suspend',()=>{
 const w=createStreetWeather(T,{lowMemory:true,floorAt:()=>0,covered:()=>false});
 assert.equal(readWeather('unknown'),'dry');assert.equal(weatherLabel(readWeather('drizzle')),'小雨');
 assert(!w.select('storm'));w.frame(p,.33);
 assert.equal(w.status().count,0);assert(!w.mesh.visible);
 assert(w.select('drizzle'));w.frame(p,.02);
 assert(w.mesh.visible);assert(w.status().count>80&&w.status().count<=112);
 const a=w.mesh.geometry.getAttribute('position'),before=[...a.array];
 w.frame(p,.07);assert.notDeepEqual([...a.array],before);
 assert.equal(w.mesh.geometry.getAttribute('position'),a,'same vertex buffer per frame');
 w.suspend();assert.equal(w.status().count,0);assert.equal(w.mesh.geometry.drawRange.count,0);
 w.frame(p,.01);assert(w.mesh.visible);
 w.select('dry');w.frame(p,.1);assert(!w.mesh.visible);assert.equal(w.status().count,0);
 w.dispose();
});
test('drizzle does not enter an active interior or drop below actual exterior ground',()=>{
 const covered=q=>q.x>1&&q.x<4&&q.z>1&&q.z<4;
 const w=createStreetWeather(T,{floorAt:(x,z)=>x<-3?null:1+Math.min(1,Math.abs(z/8)),covered});
 assert(w.select('drizzle'));
 for(let i=0;i<8;i++){
  w.frame({...p,y:1.05},.05);
  const {count,limit}=w.status();assert(count>80&&count<=limit);
  const points=w.mesh.geometry.getAttribute('position').array;
  for(let j=0;j<count*6;j+=6){
   const [x,tail,z,,tip]=points.subarray(j,j+6);
   assert(x>=-3);assert(!covered({x,z}));assert(tail>tip);
   assert(tip>=1+Math.min(1,Math.abs(z/8))-.00001);
  }
 }
 w.frame({x:2,y:1.25,z:2},.1);assert(!w.mesh.visible);
 assert.deepEqual(w.status(),{mode:'drizzle',inside:true,count:0,limit:176});
 w.select('dry');w.frame({x:2,y:1.25,z:2},.1);assert(!w.status().inside);
 w.dispose();
});

test('cloudy is a persistent, separate state between clear and drizzle',()=>{
 assert.deepEqual(['dry','cloudy','drizzle'].map(nextWeather),['cloudy','drizzle','dry']);
 assert.equal(readWeather('cloudy'),'cloudy');
 assert.equal(weatherLabel('cloudy'),'阴天');
 assert(weatherCover('dry')<weatherCover('cloudy')&&weatherCover('cloudy')<weatherCover('drizzle'));
 assert(easeWeather(0,weatherCover('cloudy'),5)<.06,'a stall does not skip the transition');
 assert.equal(easeWeather(.001,0,.05),0);
});

test('conversation weather stays local to the game and only claims shelter at the role position',()=>{
 assert.equal(streetWeatherFact('invalid',true),'');
 assert.equal(streetWeatherFact('dry',true),'游戏里的街区天气是晴朗。');
 assert.equal(streetWeatherFact('cloudy',false),'游戏里的街区天气是阴天。');
 assert.equal(streetWeatherFact('drizzle',false),'游戏里的街区天气是小雨。');
 assert.equal(streetWeatherFact('drizzle',undefined),'游戏里的街区天气是小雨。');
 assert.equal(streetWeatherFact('drizzle',true),'游戏里的街区天气是小雨。你所在的位置有遮挡，雨不会落进这里。');
});

test('rain on an unsurveyed street follows the loaded asphalt without filling gaps or roofs',()=>{
 const surface={heightAt:x=>x<0?.25:null,allowed:(x,z)=>x<3&&z<4};
 let loaded=false;
 const floor=rainGround(surface,()=>loaded?.139:null);
 assert.equal(floor(-1,0),.25);assert.equal(floor(1,0),null);
 loaded=true;
 assert.equal(floor(1,0),.139);assert.equal(floor(4,5),null);
 const w=createStreetWeather(T,{lowMemory:true,floorAt:floor,covered:q=>q.z>1&&q.x>1});
 w.select('drizzle');w.frame(p,.05);
 assert(w.status().count>40&&w.status().count<=112);
 const a=w.mesh.geometry.getAttribute('position').array;
 for(let j=0;j<6*w.status().count;j+=6){
  assert(Number.isFinite(floor(a[j],a[j+2])));
  assert(a[j+4]>=floor(a[j],a[j+2])-.000001);
  assert(!(a[j]>1&&a[j+2]>1));
 }
 w.frame({x:2,y:0,z:2},.05);assert(!w.mesh.visible);
 loaded=false;assert.equal(floor(1,0),null);w.dispose();
});

test('under the real cottage doorway, exterior rain continues without any indoor lines or full-room work',()=>{
 let queries=0;
 const w=createStreetWeather(T,{floorAt:()=>{queries++;return HOME.floor;},
  covered:q=>inHome(q,-.06),viewOutside:q=>cottageRainView(q,HOME)});
 w.select('drizzle');
 const {porch,threshold,companion}=HOME.points;
 assert(inHome(threshold));assert(cottageRainView(threshold,HOME));
 assert(inHome(companion));assert(!cottageRainView(companion,HOME));
 w.frame(porch,.033);assert(w.mesh.visible);
 w.frame(threshold,.033);assert(w.mesh.visible);assert(w.status().inside);
 const count=w.status().count,drops=w.mesh.geometry.getAttribute('position').array;
 for(let j=0;j<6*count;j+=3)assert(!inHome({x:drops[j],y:HOME.floor,z:drops[j+2]},0),'line endpoint under the roof');
 const nearQueries=queries;
 w.frame(companion,.033);assert(w.status().inside);assert(!w.mesh.visible);assert.equal(queries,nearQueries);
 w.frame(threshold,.033);assert(w.mesh.visible);
 w.select('dry');w.frame(threshold,.033);assert(!w.mesh.visible);w.dispose();
});

test('tailor rain story needs two actually observed positions and preserves single-choice ending',()=>{
 const saves=new Map(),storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)};
 const outdoor={x:-4,y:.05,z:3},indoor={x:-2,y:.2,z:1};
 const plan={chunk:'tea_room',street:outdoor,player:indoor,interior:[-3,0,0,2]};
 const view=p=>({player:{...p,target:null,moving:false}});
 const dry={mode:'dry',count:0,inside:false},wet={mode:'drizzle',count:15,inside:false};
 const shelter={mode:'drizzle',count:0,inside:true};
 const status={ready:true,loaded:['tea_room']};
 const a=createRainStory(storage);
 assert.equal(a.inspect(plan,'outside',view(outdoor),status,wet),null);
 assert.equal(a.talk('yeyan','rain-start'),null);
 assert(a.talk('xiaohua','rain-start'));
 assert.equal(a.inspect(plan,'sheltered',view(indoor),status,shelter),null);
 assert.equal(a.inspect(plan,'outside',view(outdoor),status,dry),null);
 assert.equal(a.inspect(plan,'outside',view(outdoor),{...status,loaded:[]},wet),null);
 assert.equal(a.inspect(plan,'outside',view(outdoor),{...status,recovering:true},wet),null);
 assert.equal(a.inspect(plan,'outside',view(outdoor),status,{...wet,count:0}),null);
 assert.equal(a.inspect(plan,'outside',{player:{...outdoor,target:null,moving:true}},status,wet),null);
 assert.equal(a.inspect(plan,'outside',view(outdoor),status,wet),'outside');
 const b=createRainStory(storage);
 assert.equal(b.state().stage,'outside');
 assert.equal(b.talk('xiaohua','rain-keep'),null);
 assert.equal(b.inspect(plan,'sheltered',view(outdoor),status,shelter),null);
 assert.equal(b.inspect(plan,'sheltered',view(indoor),status,{...shelter,inside:false}),null);
 assert.equal(rainInspection(plan,b.state(),view(indoor),status,{...shelter,count:12}),'sheltered');
 assert.equal(b.inspect(plan,'sheltered',view(indoor),status,shelter),'sheltered');
 assert(b.talk('xiaohua','rain-keep'));
 assert.equal(b.talk('xiaohua','rain-move'),null);
 assert.equal(createRainStory(storage).state().ending,'keep');
 saves.set(RAIN_STORY_KEY,'corrupt');
 assert.equal(createRainStory(storage).talk('xiaohua','rain-start'),null);
 assert.equal(saves.get(RAIN_STORY_KEY),'corrupt');
});

test('an umbrella footprint keeps near-ground streaks out without turning off the rainy street',()=>{
 const radius=.8, w=createStreetWeather(T,{floorAt:()=>0,covered:()=>false,localCover:p=>Math.hypot(p.x,p.z)<radius});
 w.select('drizzle');w.frame(p,.016);
 assert.equal(w.status().inside,false);
 assert(w.status().count>70&&w.mesh.visible);
 const pts=w.mesh.geometry.getAttribute('position').array;
 for(let i=0;i<w.mesh.geometry.drawRange.count*3;i+=6)assert(Math.hypot(pts[i],pts[i+2])>=radius);
 w.dispose();
});

test('rain table resumes its actual ending and drawn step, and denied storage preserves prior work',()=>{
 const outdoor={x:-4,y:.05,z:3},indoor={x:-2,y:.2,z:1,target:null,moving:false};
 const plan={chunk:'tea_room',street:outdoor,player:indoor,interior:[-3,0,0,2]};
 const status={ready:true,loaded:['tea_room']};
 for(const ending of ['keep','move']){
  const previous=JSON.stringify({version:1,stage:'done',ending});
  let raw=previous,allow=false;
  const storage={getItem:()=>raw,setItem(k,v){assert.equal(k,RAIN_STORY_KEY);if(!allow)throw new Error('quota');raw=v;}};
  const a=createRainStory(storage);
  assert.equal(a.state().table,0);
  assert.equal(a.work(plan,{player:outdoor},status,ending+':0'),null);
  assert.equal(a.work(plan,{player:indoor},{...status,recovering:true},ending+':0'),null);
  assert.equal(a.work(plan,{player:indoor},status,'bogus:0'),null);
  assert.throws(()=>a.work(plan,{player:indoor},status,ending+':0'),/quota/);
  assert.equal(raw,previous);assert.equal(a.state().table,0);
  allow=true;
  assert.equal(a.work(plan,{player:indoor},status,ending+':0').table,1);
  assert.equal(a.work(plan,{player:indoor},status,ending+':0'),null);
  const b=createRainStory(storage);
  assert.equal(b.state().table,1);
  assert.equal(b.work(plan,{player:indoor},status,ending+':1').table,2);
  assert.equal(b.work(plan,{player:indoor},status,ending+':2'),null);
  assert.equal(b.state().ending,ending);
  assert.match(b.memo(),ending==='keep'?/防潮布/:/镇纸/);
 }
});


test('local rain window preserves every vertex across survey, road, shelter, wrap and newly loaded chunks',()=>{
 const survey=(x,z,height)=>({x,z,step:.5,width:13,depth:12,cm:Array(156).fill(height)});
 const terrain={walkable:[[-20,22,-16,16]],sampled:survey(-6,-4,7),
  westSurvey:survey(-3,-6,12),eastSurvey:survey(5,2,19),shopSurvey:survey(120,120,6)};
 terrain.sampled.cm[28]=null;
 const surface=createWalkSurface(terrain);
 let loaded=false;
 const asphalt=(x,z)=>loaded&&Math.abs(z)<4.4?(x<0?.25:.14):null;
 const wide=rainGround({heightAt:surface.heightAt,allowed:surface.allowed},asphalt);
 const narrow=rainGround(surface,asphalt);
 assert.equal(narrow.near(.01,3,5),narrow.near(3.99,0,5),'same player cell reuses only its static survey selection');
 const covered=q=>q.x>1&&q.x<4&&q.z>1&&q.z<4;
 const old=createStreetWeather(T,{floorAt:wide,covered}),next=createStreetWeather(T,{floorAt:narrow,covered});
 old.select('drizzle');next.select('drizzle');
 for(let i=0;i<360;i++){
  loaded=i%14<7;const p={x:Math.sin(i/27)*13,y:.1,z:Math.cos(i/17)*11};
  old.frame(p,.037);next.frame(p,.037);
  assert.deepEqual(next.status(),old.status());
  assert.deepEqual(next.mesh.geometry.attributes.position.array,old.mesh.geometry.attributes.position.array);
 }
 assert.equal(surface.heightWindow(-5,-2,-5,-2)(8,3),surface.heightAt(8,3),'out-of-window use still finds real ground');
 old.dispose();next.dispose();
});
