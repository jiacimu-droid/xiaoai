import test from 'node:test';
import assert from 'node:assert/strict';
import {createRainAudio,createRainLoop,rainMix} from './street-rain-audio.mjs';
import {createRiverbankLoop,riverbankMix} from './riverbank-audio.mjs';
test('rain is bounded, has no discontinuity at the loop, and lowers under a roof or dialogue',()=>{
 const {rate,samples}=createRainLoop(48000);
 assert.equal(samples.length,rate*5);
 assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=.5));
 const peaks=Array.from(samples.slice(0,2000),Math.abs);
 assert(Math.max(...peaks)>.03);
 const last=samples.length-1;
 assert(Math.abs(samples[0]-samples[last])<.14);
 assert(rainMix({inside:true}).frequency<rainMix().frequency);
 assert(rainMix({quiet:true}).gain<rainMix({inside:true}).gain);
});
function substitute(state='running',options={}){
 const contexts=[],calls=[],param={value:0,setTargetAtTime(v){calls.push(v);}};
 const node=()=>({gain:{...param},frequency:{...param},Q:{value:0},connect(){},disconnect(){calls.push('disconnect');},start(){calls.push('start');},stop(){calls.push('stop');}});
 let resume;
 class Context{
  sampleRate=8000;state=state;currentTime=2;
  constructor(){contexts.push(this);}
  resume(){return new Promise(r=>resume=()=>{this.state='running';r();});}
  close(){this.state='closed';calls.push('close');}
  createBuffer(){return {copyToChannel(){}};}createBufferSource(){return node();}
  createBiquadFilter(){return node();}createGain(){return node();}
 }
 return {audio:createRainAudio({Context,...options}),contexts,calls,resume:()=>resume()};
}
test('dry, repeated clicks, shelter transitions and background release use one source',async()=>{
 const {audio,contexts,calls}=substitute();
 assert.equal(await audio.start(()=>({active:false})),false);assert.equal(contexts.length,0);
 assert.equal(await audio.start(()=>({active:true})),true);
 assert.equal(await audio.start(()=>({active:true})),false);
 assert(audio.playing());assert.equal(contexts.length,1);
 const length=calls.length;audio.update({active:true});assert.equal(calls.length,length);
 audio.update({active:true,inside:true});assert.deepEqual(calls.slice(-2),[.085,680]);
 audio.update({active:false});audio.stop();assert(!audio.playing());
 assert.equal(contexts[0].state,'closed');
 assert.equal(calls.filter(c=>c==='stop').length,1);
 assert.equal(calls.filter(c=>c==='close').length,1);
});
test('a delayed permission-less browser resume cannot start rain after the screen is hidden',async()=>{
 const {audio,contexts,calls,resume}=substitute('suspended');
 const start=audio.start(()=>({active:true}));
 assert(audio.busy());audio.stop();resume();
 assert.equal(await start,false);assert.equal(calls.includes('start'),false);
 assert.equal(contexts.length,1);
 audio.dispose();assert.equal(await audio.start(()=>({active:true})),false);
});
test('river has a separate seamless local texture and a distance-limited bank mix',()=>{
 const {rate,samples}=createRiverbankLoop(24000);
 assert.equal(samples.length,rate*6);
 assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<.7));
 assert(samples.some(v=>Math.abs(v)>.04));
 assert(Math.abs(samples[0]-samples.at(-1))<.10);
 const edge={x:-42,y:.05,z:36},bench={x:-49.7,y:.05,z:24.7};
 assert(riverbankMix({player:edge}).gain>riverbankMix({player:bench}).gain);
 assert(riverbankMix({player:edge}).frequency>riverbankMix({player:bench}).frequency);
 for(const change of [{x:-20},{x:-55},{z:18},{z:45},{y:1.4},{x:NaN}])assert.equal(riverbankMix({player:{...edge,...change}}),null);
});
test('river playback starts once, changes gain in bands and releases outside the bank',async()=>{
 const {audio,contexts,calls}=substitute('running',{makeLoop:createRiverbankLoop,readMix:riverbankMix});
 const state={active:true,player:{x:-42,y:.05,z:36}};
 assert(!audio.playing());assert(await audio.start(()=>state));assert.equal(contexts.length,1);
 const n=calls.length;
 assert(audio.update({...state,player:{...state.player,x:-42.04}}));assert.equal(calls.length,n);
 audio.update({...state,player:{...state.player,x:-48}});assert.equal(calls.length,n+2);
 assert.equal(audio.update({...state,player:{...state.player,z:15}}),false);
 assert(!audio.playing());assert.equal(calls.filter(x=>x==='stop').length,1);
 assert.equal(calls.filter(x=>x==='close').length,1);
});
