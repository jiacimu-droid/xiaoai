import {ORDER_KEY,readCornerOrder} from './corner-shop.mjs';
import {atBenchReady} from './river-bench.mjs';

export const RIVER_NOTE_KEY='wander-river-note-v1';
export const RIVER_NOTE_TEXT='明天见。还没等到我的话，就先看看河。这里的天黑得很慢。';
const endings=Object.freeze({
 keep:Object.freeze({label:'把纸条夹回去',memo:'你把纸条夹回椅背，留给约好明天见的人。'}),
 reply:Object.freeze({label:'在旁边留句回应',memo:'你另留了一张小纸条：「不着急。河边总还有一盏灯亮着。」'}),
});
export const riverNoteChoices=Object.entries(endings);
export const riverNoteEnding=id=>Object.hasOwn(endings,id)?endings[id]:null;
export function readRiverNote(raw){
 if(raw===null)return {version:1,ending:null};
 if(typeof raw!=='string'||raw.length>80)return null;
 try{
  const r=JSON.parse(raw);
  return r?.version===1&&typeof r.ending==='string'&&riverNoteEnding(r.ending)?{version:1,ending:r.ending}:null;
 }catch{return null;}
}
export function canReadRiverNote(eligible,{player,chapter,ready,foreground,seated}){
 return !!(eligible&&chapter===4&&ready&&foreground&&!seated&&atBenchReady(player,'player'));
}
export function leaveRiverNote(storage,choice,scene){
 if(!riverNoteEnding(choice))return null;
 // Reload both records at the write boundary; an import/reset or another
 // open view can invalidate the choice while the card is on screen.
 const unlocked=readCornerOrder(storage.getItem(ORDER_KEY))?.letters?.includes('river-crew');
 const old=readRiverNote(storage.getItem(RIVER_NOTE_KEY));
 if(!old||old.ending||!canReadRiverNote(unlocked,scene))return null;
 const next={version:1,ending:choice};
 storage.setItem(RIVER_NOTE_KEY,JSON.stringify(next));
 return next;
}
