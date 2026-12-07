import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {createStreetWeather,readWeather,weatherLabel,nextWeather,weatherCover,easeWeather,streetWeatherFact,rainGround,cottageRainView} from './street-weather.mjs';

import {HOME,inHome} from './home-room.mjs';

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
