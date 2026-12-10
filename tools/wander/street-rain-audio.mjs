// Local rain texture, rendered once into a seamless short buffer. No network,
// microphone, interval, permission or AudioContext before a deliberate tap.
export function createRainLoop(sampleRate){
 const rate=Number.isFinite(sampleRate)?Math.max(8000,Math.min(48000,Math.floor(sampleRate))):24000;
 const size=rate*5,seam=Math.floor(.28*rate),samples=new Float32Array(size+seam);
 let state=0x86de03a5,low=0,wide=0,envelope=0,phase=0,pitch=0;
 function random(){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;}
 const slow=1-Math.exp(-2*Math.PI*130/rate),fast=1-Math.exp(-2*Math.PI*3200/rate),fall=Math.exp(-1/(rate*.016));
 for(let i=0;i<samples.length;i++){
  const white=random()*2-1;low+=slow*(white-low);wide+=fast*(white-wide);
  if(i>seam&&i<size&&random()<38/rate){envelope=.015+random()*.055;phase=0;pitch=2*Math.PI*(480+random()*1120)/rate;}
  const ripple=.93+.07*Math.sin(2*Math.PI*i/size*3);
  samples[i]=(wide-low)*.44*ripple+Math.sin(phase)*envelope;
  phase+=pitch;envelope*=fall;
 }
 // Merge head with the extra tail; sample before wrap meets the tail and
 // the endpoint of the overlap rejoins the original waveform.
 for(let i=0;i<seam;i++){
  const w=.5-.5*Math.cos(Math.PI*i/(seam-1));samples[i]=samples[size+i]*(1-w)+samples[i]*w;
 }
 return {rate,samples:samples.subarray(0,size)};
}
export function rainMix({inside=false,quiet=false}={}){
 return {frequency:inside?680:3950,gain:(inside ? .085 : .175)*(quiet ? .12 : 1)};
}
export function createRainAudio({Context=globalThis.AudioContext??globalThis.webkitAudioContext,
 makeLoop=createRainLoop,readMix=rainMix}={}){
 let run=null,disposed=false;
 function stop(){
  const old=run;run=null;if(!old)return;
  try{old.source?.stop();}catch{}
  for(const node of [old.source,old.filter,old.gain])try{node?.disconnect();}catch{}
  try{Promise.resolve(old.ctx.close()).catch(()=>{});}catch{}
 }
 function update(scope){
  if(!run||!scope?.active){if(run)stop();return false;}
  if(!run.source)return false;
  if(run.ctx.state!=='running'){stop();return false;}
  const mix=readMix(scope);
  if(!mix){stop();return false;}
  if(run.mix?.gain!==mix.gain||run.mix?.frequency!==mix.frequency){
   const t=run.ctx.currentTime;
   run.gain.gain.setTargetAtTime(mix.gain,t,.13);
   run.filter.frequency.setTargetAtTime(mix.frequency,t,.17);
   run.mix=mix;
  }
  return true;
 }
 async function start(readScope){
  if(!Context||disposed||run||!readScope()?.active)return false;
  let r=null;
  try{
   r={ctx:new Context()};run=r;
   const ctx=r.ctx;
   if(ctx.state!=='running')await ctx.resume();
   if(run!==r||disposed)return false;
   const scope=readScope();
   if(!scope?.active||ctx.state!=='running'){stop();return false;}
   const {rate,samples}=makeLoop(ctx.sampleRate);
   const buffer=ctx.createBuffer(1,samples.length,rate);buffer.copyToChannel(samples,0);
   r.source=ctx.createBufferSource();r.source.buffer=buffer;r.source.loop=true;
   r.filter=ctx.createBiquadFilter();r.filter.type='lowpass';r.filter.Q.value=.35;
   r.gain=ctx.createGain();r.gain.gain.value=0;r.mix=null;
   r.source.connect(r.filter);r.filter.connect(r.gain);r.gain.connect(ctx.destination);
   if(!update(scope)){stop();return false;}
   r.source.start();return true;
  }catch{if(run===r)stop();return false;}
 }
 return {supported:!!Context,start,stop,update,playing:()=>!!run?.source,busy:()=>!!run,
  dispose(){disposed=true;stop();}};
}
