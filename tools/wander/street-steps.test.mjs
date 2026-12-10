import assert from 'node:assert/strict';
import test from 'node:test';
import {createStreetSteps,stepSurface,stepTracker,stepWave} from './street-steps.mjs';

const walk=x=>({x,y:0,z:0,animation:'walk',moving:true});
test('actual progress alone makes steps; wall, teleport, stationary and frame skip are silent',()=>{
 const rhythm=stepTracker();
 assert.equal(rhythm.tick(walk(0),.05),false);
 for(let i=0;i<120;i++)assert.equal(rhythm.tick(walk(0),.05),false);
 let count=0;
 for(let i=1;i<=40;i++)if(rhythm.tick(walk(i*.075),.05))count++;
 assert.equal(count,5);
 assert(!rhythm.tick(walk(100),.05));
 assert(!rhythm.tick(walk(105),.6));
 assert(!rhythm.tick({...walk(106),animation:'idle'},.05));
 assert(!rhythm.tick(walk(200),.05));
});
test('wood takes precedence indoors; three bounded distinct impact buffers have no loop seam',()=>{
 assert.equal(stepSurface(true,true),'wood');
 assert.equal(stepSurface(false,true),'wet');
 assert.equal(stepSurface(false,false),'stone');
 const waves=['wood','wet','stone'].map(stepWave);
 for(const wave of waves){
  assert(wave.length<2700&&wave.length>1500);
  assert.equal(Math.abs(wave[0]),0);assert.equal(Math.abs(wave.at(-1)),0);
  assert(wave.some(x=>Math.abs(x)>.025));assert(wave.every(x=>Math.abs(x)<.7));
 }
 assert(new Set(waves.map(a=>a.length)).size===3);
});
test('opt-in audio only, suspend while idle, sound on real progression, stop with pending node',async()=>{
 let opened=0,nodes=0,closed=0,started=0,suspended=0,current=null;
 class Context{
  state='running';
  constructor(){current=this;opened++;}
  suspend(){suspended++;this.state='suspended';}
  resume(){this.state='running';}
  createGain(){return {gain:{},connect(){},disconnect(){}};}
  createBuffer(_,n){return {n,copyToChannel(){}};}
  createBufferSource(){return {playbackRate:{},connect(){},disconnect(){},start(){nodes++;started++;},stop(){nodes--;}};}
  close(){closed++;this.state='closed';}
 }
 const s=createStreetSteps({Context}),scope={surface:()=> 'stone',quiet:()=>false};
 s.frame(walk(1),.05,scope);assert.equal(opened,0);
 assert(await s.start(()=>true));assert(s.enabled());
 for(let i=0;i<30;i++)s.frame(null,.05,scope);
 assert.equal(suspended,1);assert.equal(current.state,'suspended');assert.equal(started,0);
 await Promise.resolve();await Promise.resolve();
 s.frame(walk(0),.05,scope);assert.equal(current.state,'running');
 for(let i=1;i<=8;i++)s.frame(walk(i*.075),.05,scope);
 assert.equal(started,1);
 for(let i=9;i<=16;i++)s.frame(walk(i*.075),.05,{...scope,quiet:()=>true});
 assert.equal(started,1);s.stop();assert.equal(nodes,0);assert.equal(closed,1);
 assert(!s.enabled());assert(!s.busy());s.dispose();assert.equal(closed,1);
});
test('background cancellation while browser audio permission is pending releases the graph',async()=>{
 let resume,closed=0;
 class Context{
  state='suspended';
  resume(){return new Promise(resolve=>{resume=()=>{this.state='running';resolve();};});}
  close(){closed++;}
 }
 const s=createStreetSteps({Context}),awaiting=s.start(()=>true);
 assert(s.busy());s.stop();resume();assert.equal(await awaiting,false);assert.equal(closed,1);
});
