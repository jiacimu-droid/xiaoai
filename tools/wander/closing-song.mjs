import {knownRecord,recordBit,recordReady,RECORD_TRACKS} from './record-shop.mjs';

export const CLOSING_SONG_KEY='wander-closing-song-v1';
const empty=Object.freeze({version:1,stage:'idle',heard:0,ending:null});
const start={id:'closing-song-start',ask:'百货打烊时，你还会放唱片吗？',
 line:'替我去河畔唱片铺听完两张唱片，好吗？我想给百货选首打烊曲。最后一盏灯熄了，今天就不赶着剪片了。'};
const endings=Object.freeze({
 glow:{id:'closing-song-glow',ask:'选《河面微光》，让收店慢一点',line:'那我晚一点收那个角落的灯，让最后看衣服的人慢慢照一次镜子。我以前觉得关店就得快，现在想想，也不差那一口。',memo:'西门想用《河面微光》替掉收店的铃，让最后一位顾客慢慢照一次镜子。'},
 train:{id:'closing-song-train',ask:'选《末班之前》，留给收工的人',line:'给我们自己放，好像更合适。门一关，街上还有车，今天错过一班也不用急。先把那件外套挂正，再慢慢走去车站。',memo:'西门想把《末班之前》留给收工的人。把外套挂好，再慢慢走去车站。'},
});
function parse(raw){
 if(raw==null)return empty;
 if(typeof raw!=='string'||raw.length>160)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1||!Number.isInteger(v.heard)||v.heard<0||v.heard>3)return null;
  if(v.stage==='asked'&&v.ending===null||v.stage==='done'&&knownRecord(v.ending)&&v.heard===3)
   return {version:1,stage:v.stage,heard:v.heard,ending:v.ending};
 }catch{}
 return null;
}
export function createClosingSong(storage){
 let state=empty;
 const latest=()=>parse(storage.getItem(CLOSING_SONG_KEY));
 try{state=latest()??empty;}catch{}
 let listener=null;
 function persist(next){
  storage.setItem(CLOSING_SONG_KEY,JSON.stringify(next));
  state=next;listener?.(next);
 }
 function choices(person){
  if(person!=='ximen')return [];
  if(state.stage==='idle')return [start];
  if(state.stage==='done')return [{id:'closing-song-recall',ask:'你最后留下了哪张唱片？',line:endings[state.ending].memo}];
  if(state.heard===3)return Object.values(endings);
  return [];
 }
 function talk(person,id){
  const cur=latest();if(!cur)return null;state=cur;
  const choice=choices(person).find(x=>x.id===id);if(!choice)return null;
  if(choice===start)persist({...state,stage:'asked'});
  else if(state.stage==='asked'){
   const ending=Object.keys(endings).find(k=>endings[k]===choice);
   if(!ending)return null;
   persist({...state,stage:'done',ending});
  }
  return choice.line;
 }
 function hear(receipt,view,active){
  if(active!==true||!recordReady(view)||!knownRecord(receipt?.track))return null;
  const cur=latest();if(cur?.stage!=='asked'||cur.heard&recordBit(receipt.track))return null;
  const next={...cur,heard:cur.heard|recordBit(receipt.track)};
  persist(next);
  return next.heard===3?'两首都听完了。去找西门，告诉他你想留下哪张。':
   '这张听完了。还差《'+RECORD_TRACKS[next.heard===1?'train':'glow'].name+'》。';
 }
 function guidance(){
  if(state.stage!=='asked')return '';
  if(state.heard===3)return '两首已听完，回去找西门。';
  return '帮西门选打烊唱片 · '+(state.heard?1:0)+' / 2 首听完';
 }
 return {choices,talk,hear,guidance,state:()=>state,memo:()=>state.ending?endings[state.ending].memo:null,
  watch(fn){listener=fn;}};
}
