// Local short samples, not recorded assets. Start audio only after a settings
// tap; never schedule a sound without actual player displacement.
const rate=16000;
export const stepSurface=(wood,wet)=>wood?'wood':wet?'wet':'stone';
export function stepWave(surface){
 const wet=surface==='wet',wood=surface==='wood',n=Math.round(rate*(wet?.165:wood?.138:.11));
 const wave=new Float32Array(n);
 let seed=wood?0x4a77812:wet?0x1342749:0x157abe9,body=0,air=0;
 for(let i=0;i<n;i++){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  const t=i/rate,x=(seed>>>0)/2147483648-1;
  body+=(wood?.09:.18)*(x-body);air+=.56*(x-air);
  const heel=(1-Math.exp(-t*440))*Math.exp(-t*(wood?41:48));
  const toe=t>.030?(1-Math.exp(-(t-.030)*220))*Math.exp(-(t-.030)*(wet?39:62)):0;
  const thud=(Math.sin(t*(wood?692:510))*Math.exp(-t*52)+body)*heel;
  wave[i]=(thud*(wood?.41:.30)+(air-body)*(heel*.28+toe*(wet?.63:.16)))*
    Math.min(1,(n-i-1)/(rate*.016));
 }
 return wave;
}

export function stepTracker(){
 let previous=null,distance=0;
 const reset=()=>{distance=0;previous=null;};
 return {reset,tick(p,dt){
  if(!p?.moving||!['walk','run'].includes(p.animation)||![p.x,p.y,p.z,dt].every(Number.isFinite)||dt<=0||dt>.55){
   reset();return false;
  }
  const old=previous;previous=p;
  if(!old||old.animation!==p.animation){distance=0;return false;}
  const moved=Math.hypot(p.x-old.x,p.z-old.z);
  if(moved>Math.min(1.10,dt*5.4+.025)||Math.abs(p.y-old.y)>.28){distance=0;return false;}
  if(moved<.001)return false;
  distance+=moved;
  // Travel-based contact spacing. No clock-driven
  // foley when the controller is held against a wall or has stopped moving.
  const length=(p.animation==='run'?.72:.57);
  if(distance<length)return false;
  distance-=length;return true;
 }};
}

export function createStreetSteps({Context=globalThis.AudioContext??globalThis.webkitAudioContext}={}){
 let run=null,disposed=false;
 const tracker=stepTracker();
 function stop(){
  const old=run;run=null;tracker.reset();
  if(!old)return;
  for(const node of old.nodes)try{node.stop();node.disconnect();}catch{}
  old.nodes.clear();try{old.gain?.disconnect();}catch{}
  try{Promise.resolve(old.ctx.close()).catch(()=>{});}catch{}
 }
 async function start(allowed){
  if(!Context||disposed||run||!allowed())return false;
  let r;
  try{
   const ctx=new Context();r={ctx,nodes:new Set(),clips:new Map(),idle:0,changing:false,alternate:false};run=r;
   if(ctx.state!=='running')await ctx.resume();
   if(run!==r)return false;
   if(!allowed()||ctx.state!=='running'){stop();return false;}
   r.gain=ctx.createGain();r.gain.gain.value=.22;r.gain.connect(ctx.destination);
   for(const mode of ['wood','wet','stone']){
    const clip=stepWave(mode),buffer=ctx.createBuffer(1,clip.length,rate);
    buffer.copyToChannel(clip,0);r.clips.set(mode,buffer);
   }
   return true;
  }catch{if(run===r)stop();return false;}
 }
 function power(r,method){
  if(r.changing)return;
  r.changing=true;
  try{Promise.resolve(r.ctx[method]()).catch(()=>{}).finally(()=>{r.changing=false;});}
  catch{r.changing=false;}
 }
 function frame(player,dt,{surface,quiet}){
  const r=run;if(!r?.gain)return;
  const time=Number.isFinite(dt)?Math.max(0,Math.min(.25,dt)):0;
  if(!player?.moving){
   tracker.reset();r.idle+=time;
   if(r.idle>1.25&&r.ctx.state==='running'&&!r.nodes.size)power(r,'suspend');
   return;
  }
  r.idle=0;
  if(r.ctx.state==='suspended')power(r,'resume');
  if(!tracker.tick(player,dt)||r.ctx.state!=='running'||quiet()||r.nodes.size>=3)return;
  try{
   const sample=r.ctx.createBufferSource();sample.buffer=r.clips.get(surface());
   if(!sample.buffer)return;
   r.alternate=!r.alternate;
   sample.playbackRate.value=(r.alternate?.95:1.06)*(player.animation==='run'?1.08:1);
   sample.connect(r.gain);r.nodes.add(sample);
   sample.onended=()=>{r.nodes.delete(sample);sample.disconnect();};
   try{sample.start();}
   catch{r.nodes.delete(sample);sample.disconnect();}
  }catch{}
 }
 return {supported:!!Context,start,stop,frame,enabled:()=>!!run?.gain,busy:()=>!!run,
  dispose(){disposed=true;stop();}};
}
