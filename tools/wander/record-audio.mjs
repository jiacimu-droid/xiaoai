import {knownRecord,RECORD_TRACKS} from './record-shop.mjs';

// Two original motifs, rendered entirely on-device. No audio session before
// a deliberate tap, no long sample downloads and no idle scheduler.
export function createRecordAudio({Context=globalThis.AudioContext??globalThis.webkitAudioContext}={}){
 let ctx=null,run=null,revision=0,disposed=false;
 function stop(){
  revision++;
  if(!run)return;
  const r=run;run=null;
  try{r.bus.disconnect();}catch{}
  for(const node of r.osc){try{node.stop();}catch{}try{node.disconnect();}catch{}}
  for(const node of r.env){try{node.disconnect();}catch{}}
 }
 async function start(track,valid,excerpt=null){
  if(!knownRecord(track)||!Context||disposed||typeof valid!=='function'||!valid())return false;
  if(excerpt!==null&&![0,8].includes(excerpt))return false;
  stop();const tag=revision;
  try{
   ctx??=new Context();
   if(ctx.state!=='running')await ctx.resume();
   if(tag!==revision||disposed||!valid()||ctx.state!=='running')return false;
   const score=RECORD_TRACKS[track],t0=ctx.currentTime+.09,from=excerpt??0,count=excerpt===null?16:4,length=score.beat*count+.43;
   const bus=ctx.createGain();bus.gain.value=.44;bus.connect(ctx.destination);
   const r={track,t0,length,bus,osc:[],env:[]};run=r;
   const note=(pitch,start,duration,volume,type)=>{
    const oscillator=ctx.createOscillator(),envelope=ctx.createGain();
    r.osc.push(oscillator);r.env.push(envelope);
    oscillator.type=type;oscillator.frequency.value=440*2**((pitch-69)/12);
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(volume,start+.018);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
    oscillator.connect(envelope);envelope.connect(bus);
    oscillator.start(start);oscillator.stop(start+duration+.01);
   };
   score.notes.slice(from,from+count).forEach((pitch,i)=>note(pitch,t0+i*score.beat,score.beat*.92,.21,'triangle'));
   score.bass.slice(from/4,(from+count)/4).forEach((pitch,i)=>{
    const t=t0+i*score.beat*4;
    note(pitch,t,score.beat*2.9,.17,'sine');
    note(pitch+7,t+score.beat*1.5,score.beat*1.6,.10,'sine');
   });
   // A spare high overtone on alternate measures gives the two instruments
   // distinct attacks without keeping any noise loop or decoded buffers alive.
   for(let i=0;i<count;i+=4)note(score.notes[from+i]+12,t0+i*score.beat,.14,.037,'sine');
   return true;
  }catch{if(tag===revision)stop();return false;}
 }
 function clock(){
  if(!run)return null;
  if(ctx.state!=='running'){stop();return null;}
  const dt=Math.max(0,ctx.currentTime-run.t0);
  return {track:run.track,elapsed:Math.min(dt,run.length),fraction:Math.min(1,dt/run.length),finished:dt>=run.length};
 }
 function dispose(){
  if(disposed)return;disposed=true;stop();
  try{Promise.resolve(ctx?.close()).catch(()=>{});}catch{}
 }
 return {start,stop,clock,dispose};
}
