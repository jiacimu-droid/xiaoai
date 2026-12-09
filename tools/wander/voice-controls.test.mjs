import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWanderVoice} from './voice-controls.mjs';
const TOKEN='aaecf2c2-6aa1-4bdf-8b0c-45ceac701dfc';
import {createSpeechMotion} from './speech-motion.mjs';
test('no autoplay, only a matching user tap sends its opaque receipt',async()=>{
 const calls=[],ui=[];
 const voice=makeWanderVoice({async call(req,wait){calls.push([req,wait]);return {played:true};}},'session',v=>ui.push(v));
 voice.offer('one',TOKEN);
 assert.equal(calls.length,0);
 await voice.toggle('two');
 assert.equal(calls.length,0);
 await voice.toggle('one');
 assert.deepEqual(calls,[[{type:'listen',role:'one',session:'session',voiceReceipt:TOKEN},60000]]);
 assert.deepEqual(ui.at(-1),{available:true,playing:false,status:''});
});
test('switching role or leaving ignores late playback results, and manual stop does not require speech text',async()=>{
 const calls=[],ui=[];let result;
 const voice=makeWanderVoice({call(req){calls.push(req);return req.type==='listen'?new Promise(resolve=>{result=resolve;}):Promise.resolve({cancelled:true});}},'session',v=>ui.push(v));
 voice.offer('one',TOKEN);
 const t=voice.toggle('one');
 await voice.toggle('one');
 assert.equal(calls.at(-1).type,'stopVoice');assert.equal(ui.at(-1).available,true);
 result({played:true});await t;
 const again=voice.toggle('one');
 voice.clear();result({played:true});await again;
 assert.deepEqual(ui.at(-1),{available:false,playing:false,status:''});
});

test('turning off scene reading stops playback without discarding the subtitle receipt',async()=>{
 const calls=[],ui=[];let completed;
 const voice=makeWanderVoice({call(req){calls.push(req.type);return req.type==='listen'?new Promise(r=>{completed=r;}):Promise.resolve({cancelled:true});}},'session',x=>ui.push(x));
 voice.offer('one',TOKEN);
 const pending=voice.toggle('one');
 voice.setEnabled(false);assert.deepEqual(calls,['listen','stopVoice']);
 assert.equal(ui.at(-1).available,false);
 await voice.toggle('one');assert.deepEqual(calls,['listen','stopVoice']);
 completed({played:true});await pending;
 voice.setEnabled(true);assert.equal(ui.at(-1).available,true);
 assert.equal(ui.at(-1).playing,false);
});

test('audio samples only drive the live receipt and cancel before any late callback',async()=>{
 const levels=[],calls=[];let finish,progress;
 const native={call(req,_,onLevel){calls.push(req);if(req.type!=='listen')return Promise.resolve({cancelled:true});
  progress=onLevel;return new Promise(r=>{finish=r;});
 }};
 const voice=makeWanderVoice(native,'session',()=>{},x=>levels.push(x));
 voice.offer('one',TOKEN);
 const task=voice.toggle('one');
 assert.deepEqual(levels,[],'preparing TTS is not audible');
 assert.equal(calls[0].mouthSync,true);
 progress(.48);assert.deepEqual(levels,[.48]);
 voice.clear();progress(.72);finish({played:true});await task;
 assert.deepEqual(levels,[.48,0]);
 assert.equal(calls.at(-1).type,'stopVoice');
});

test('rendered mouth springs only from current loudness and cannot stay open on dropped frames',()=>{
 let now=0;
 const motion=createSpeechMotion(()=>now);
 assert.equal(motion.frame(.03,true),0);
 motion.receive(.45);assert(motion.frame(.05,true)>.45);
 now=300;for(let i=0;i<14;i++)motion.frame(.03,true);
 assert.equal(motion.frame(.03,true),0);
 motion.receive(.65);assert(motion.frame(.05,true)>.5);
 assert.equal(motion.frame(.03,false),0);
 assert.equal(motion.frame(.03,true),0);
});
