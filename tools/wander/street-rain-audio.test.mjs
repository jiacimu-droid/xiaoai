import test from 'node:test';
import assert from 'node:assert/strict';
import {createRainAudio,createRainLoop,rainMix} from './street-rain-audio.mjs';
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
function substitute(state='running'){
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
 return {audio:createRainAudio({Context}),contexts,calls,resume:()=>resume()};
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
