import {knownRecord,recordReady,RECORD_TRACKS} from './record-shop.mjs';

export const RECORD_RHYTHM_KEY='wander-record-rhythm-v1';
export const RECORD_BEATS=8;
const EARLY=.16,LATE=.245;
const cueSlots=Object.freeze({glow:Object.freeze([1,3,5,7,9,11,13,15]),
 train:Object.freeze([1,3,4,6,9,11,12,14])});
export const recordRhythmCues=track=>knownRecord(track)?cueSlots[track].map(i=>i*RECORD_TRACKS[track].beat):[];

export function recordRhythm(track){
 if(!knownRecord(track))return null;
 const cue=recordRhythmCues(track);
 let hits=0,last=-1;
 function inspect(elapsed){
  if(!Number.isFinite(elapsed)||elapsed<0)return {count:hits,next:1,open:false};
  // Compare to real score positions, not render frames or the last tap.
  // Give a little more time after the note than before it for touch response.
  const i=cue.findIndex(at=>elapsed<=at+LATE);
  const open=i>=0&&elapsed>=cue[i]-EARLY&&i>last;
  return {count:hits,next:i<0?RECORD_BEATS:i+1,open,index:i};
 }
 return {inspect,tap(now){
  const v=inspect(now);
  if(!v.open)return false;
  last=v.index;hits++;return true;
 },finish:()=>hits};
}

function parse(raw){
 if(raw===null)return {version:1,glow:0,train:0};
 if(typeof raw!=='string'||raw.length>100)return null;
 try{
  const d=JSON.parse(raw);
  if(d?.version!==1||[d.glow,d.train].some(n=>!Number.isInteger(n)||n<0||n>RECORD_BEATS))return null;
  return {version:1,glow:d.glow,train:d.train};
 }catch{return null;}
}
export const readRecordRhythm=raw=>parse(raw)??parse(null);

export function saveRecordRhythm(storage,receipt,view,active){
 const {track,hits}=receipt??{};
 if(!active||!recordReady(view)||!knownRecord(track)||!Number.isInteger(hits)||hits<0||hits>RECORD_BEATS)return null;
 const old=parse(storage.getItem(RECORD_RHYTHM_KEY));
 if(!old)return null;
 if(hits<=old[track])return {record:old,improved:false};
 const next={...old,[track]:hits};
 storage.setItem(RECORD_RHYTHM_KEY,JSON.stringify(next));
 return {record:next,improved:true};
}
