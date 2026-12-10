import {insideTeaRoom} from './tea-room.mjs';

export const RAIN_STORY_KEY='wander-tailor-rain-plan-v1';
export const RAIN_STORY_NAME='等雨小一点';
const messages=Object.freeze({
 keep:{id:'rain-keep',ask:'把布先留在室内，雨停了再走',line:'好，留一天不丢人。上次我怕耽误，就一路抱着布往前跑。到家才发现，我只护住了看得见的那一边。',memo:'小花决定先把布留在茶间，等雨停再取，不为赶工淋湿衣料。',later:'今天我先走，布留一晚。以前我明明也等得起，就是非要装作等不起。'},
 move:{id:'rain-move',ask:'把试衣和改衣也挪进茶间',line:'那我去问能不能借一张桌子。不着急把衣服送出去，先把肩线别好。今天不用广播说试演取消。',memo:'小花准备问问能否借茶间的桌子，把下一场试衣挪到屋里。',later:'下次见到我带软尺出门，记得提醒我带几枚别针。老跑来跑去，差不多该学着坐下来干活了。'},
});
const start={id:'rain-start',ask:'下雨会耽误你的衣服吗？',line:'外套淋一下就得重新熨。西边茶间说檐下不湿，可别人在街上跟我说的。我想知道，穿过院门之前会不会先淋一段。你到街口看一眼雨，再到茶桌边看看。路上不着急。'};
const empty=()=>({version:1,stage:'idle',ending:null});
function parse(raw){
 if(raw===null)return empty();
 if(typeof raw!=='string'||raw.length>120)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1)return null;
  if(['asked','outside','sheltered'].includes(v.stage)&&v.ending===null)return {version:1,stage:v.stage,ending:null};
  if(v.stage==='done'&&typeof v.ending==='string'&&Object.hasOwn(messages,v.ending)){
   const table=v.table??0;
   return Number.isInteger(table)&&table>=0&&table<=2?{version:1,stage:'done',ending:v.ending,table}:null;
  }
 }catch{}
 return null;
}
const at=(p,n,r)=>!!p&&!!n&&p.target===null&&!p.moving&&Math.hypot(p.x-n.x,p.y-n.y,p.z-n.z)<=r;

export function rainInspection(plan,state,view,status,weather){
 if(!plan||!status?.ready||status.recovering||!status.loaded?.includes(plan.chunk)||weather?.mode!=='drizzle')return null;
 const p=view?.player;
 if(state.stage==='asked'&&at(p,plan.street,.80)&&!insideTeaRoom(plan.interior,p)&&weather.inside===false&&weather.count>0)return 'outside';
 if(state.stage==='outside'&&at(p,plan.player,.59)&&insideTeaRoom(plan.interior,p)&&weather.inside===true)return 'sheltered';
 return null;
}
export function canWorkRainTable(plan,state,view,status){
 const p=view?.player;
 return !!plan&&state?.stage==='done'&&Object.hasOwn(messages,state.ending)&&
  status?.ready===true&&status.recovering!==true&&status.loaded?.includes(plan.chunk)&&
  insideTeaRoom(plan.interior,p)&&at(p,plan.player,.59);
}
const benchActions=Object.freeze({
 keep:Object.freeze(['把衣料折好','盖好防潮布']),
 move:Object.freeze(['把肩线铺平','压好两块裁缝镇纸']),
});
export const rainTableLabel=(ending,index)=>Object.hasOwn(benchActions,ending)?benchActions[ending][index]??null:null;

export function createRainStory(storage){
 const read=()=>parse(storage.getItem(RAIN_STORY_KEY));
 let state=empty(),listener=null;
 try{state=read()??state;}catch{}
 function write(next){storage.setItem(RAIN_STORY_KEY,JSON.stringify(next));state=next;listener?.(state);}
 const choices=person=>person!=='xiaohua'?[]:state.stage==='idle'?[start]:
  state.stage==='sheltered'?Object.values(messages):state.stage==='done'?
  [{id:'rain-recall',ask:'后来那件衣服怎么样了？',line:messages[state.ending].later}]:[];
 function talk(person,id){
  const latest=read();if(!latest)return null;state=latest;
  const choice=choices(person).find(x=>x.id===id);if(!choice)return null;
  if(choice===start)write({...state,stage:'asked'});
  else if(state.stage==='sheltered')write({...state,stage:'done',ending:id.slice('rain-'.length)});
  return choice.line;
 }
 function inspect(plan,expected,view,status,weather){
  const latest=read();if(!latest)return null;
  const step=rainInspection(plan,latest,view,status,weather);
  if(step!==expected||!step)return null;
  write({...latest,stage:step});return step;
 }
 function work(plan,view,status,observed){
  const latest=read(),step=latest?.table??0;
  if(step>=2||!canWorkRainTable(plan,latest,view,status)||observed!==latest.ending+':'+step)return null;
  const next={...latest,table:step+1};write(next);return next;
 }
 return {state:()=>state,choices,talk,inspect,work,watch(fn){listener=fn;},memo:()=>state.table===2?
  state.ending==='keep'?'衣料已折好，盖在茶桌的防潮布下面。':'肩线已展开，茶桌上两枚镇纸压住了布角。':
  state.ending?messages[state.ending].memo:
  state.stage==='sheltered'?'街口在落雨，茶间里是干的。去老街把结果告诉小花。':
  state.stage==='outside'?'街口落着雨。穿过院门，去茶桌边看看。':
 '小花想知道去茶间哪一段会淋雨。小雨时去西边茶间的街口。'};
}
