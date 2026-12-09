import {knownRecord,RECORD_TRACKS} from './record-shop.mjs';

export const BLIND_KEY='wander-record-blind-v1',BLIND_LENGTH=4;
const missing=Object.freeze({version:1,plays:0,best:0});
export function readBlind(raw){
 if(raw==null)return missing;
 if(typeof raw!=='string'||raw.length>90)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&Number.isInteger(v.plays)&&v.plays>=1&&v.plays<=1000000&&
     Number.isInteger(v.best)&&v.best>=0&&v.best<=BLIND_LENGTH)return {version:1,plays:v.plays,best:v.best};
 }catch{}
 return null;
}
export function recordBlind(random=Math.random){
 const queue=[{track:'glow',offset:0},{track:'glow',offset:8},{track:'train',offset:0},{track:'train',offset:8}];
 for(let i=queue.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];
 }
 let part=0,score=0,phase='next',committed=false;
 return {
  status:()=>({part,score,phase}),
  begin(){
   if(phase!=='next')return null;
   phase='playing';return {...queue[part]};
  },
  heard(receipt){
   if(phase!=='playing'||receipt?.blind!==true||receipt.track!==queue[part].track)return false;
   phase='guess';return true;
  },
  guess(id){
   if(phase!=='guess'||!knownRecord(id))return null;
   const answer=queue[part].track,correct=id===answer;
   if(correct)score++;
   part++;phase=part===BLIND_LENGTH?'done':'next';
   return {track:RECORD_TRACKS[answer].name,correct,part,score};
  },
  save(storage){
   if(phase!=='done'||committed)return null;
   const old=readBlind(storage.getItem(BLIND_KEY));
   if(!old||old.plays>=1000000)return null;
   const next={version:1,plays:old.plays+1,best:Math.max(old.best,score)};
   storage.setItem(BLIND_KEY,JSON.stringify(next));committed=true;return next;
  }
 };
}
