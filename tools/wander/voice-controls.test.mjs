import test from 'node:test';
import assert from 'node:assert/strict';
import {makeWanderVoice} from './voice-controls.mjs';
const TOKEN='aaecf2c2-6aa1-4bdf-8b0c-45ceac701dfc';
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
