import {photoRecord} from './street-photo.mjs';

export const BENCH_STORY_KEY='wander-bench-letter-v1';
export const BENCH_STORY_NAME='留给迟到的人';

const opening={
 id:'bench-start',ask:'你手里的旧票是谁的？',
 line:'第一回登台，我给我爸留了个好座位。他没进来。我散场才在河边那张长椅找到他，他还问我演得怎么样。票一直在我这儿。你们要是去河边，能帮我拍一张那张椅子吗？坐下来拍就行，不用拍得像海报。',
};
const mallOpening={
 id:'bench-start',ask:'柜上那张旧票是叶言的吗？',
 line:'他拿来问我照片能不能洗小一点。他想拍一张河畔长椅，给家里看看。以前他爸坐那里，等他第一次演出散场。如果你们正想去河边，坐下来拍一张就好。给叶言本人，或回来找我，都可以。',
};
const witness={
 id:'bench-witness',ask:'你见过叶言在长椅等人吗？',
 line:'你是问他第一次演出那天吧？他爸没走错。剧场那扇门一开就响，他怕打断，自己去了河边。散场后，叶言在长椅上给他重新讲了一遍，还把忘掉的半句补上了。',
};
const outcomes=Object.freeze({
 letter:{id:'bench-letter',ask:'把照片夹进给爸爸的信',line:'那我夹进去，再写上：我还记得那半句。上次你听到一半，下回我给你讲完。',memo:'叶言把照片夹进给爸爸的信，还在背面抄下了当年漏掉的半句台词。',later:'信还在我桌上，我又加了句「你不用赶」。这一次我想让他慢慢来。'},
 script:{id:'bench-script',ask:'把照片留在自己的台本里',line:'好，夹在我卡壳的那一页。下次候场紧张，我就记得了，我第一次真正讲完那段话，是在河边，不是在台上。',memo:'叶言把照片夹进自己的台本，留在第一次卡壳的那一页。',later:'排练前我翻到了那张照片。那页以前被我折起来了，现在我把它摊平了。'},
});
const mallEndings=Object.freeze({
 letter:{...outcomes.letter,line:'好，我把照片夹进他留下的信封。他爸那天没走错地方。门一开就响，他怕打断演出，才去长椅上等。等叶言来拿，我顺便把这段告诉他。',memo:'照片夹进叶言给爸爸的信封，先请百货店的西门帮他收好。'},
 script:{...outcomes.script,line:'他的台本我这儿刚好有。你看，这页折了角，下面写着「下次别漏半句」。我把照片夹在这页，等他过来取。',memo:'照片夹在叶言的台本里，由西门在百货店先替他保管。'},
});
const empty=()=>({version:1,stage:'idle',heard:false,photo:null,ending:null,recipient:null});
const parse=raw=>{
 if(raw===null)return empty();
 if(typeof raw!=='string'||raw.length>300512)return null;
 try{
  const d=JSON.parse(raw);
  if(d?.version!==1||typeof d.heard!=='boolean')return null;
  const photo=d.photo?.version===1&&typeof d.photo.jpeg==='string'?photoRecord('data:image/jpeg;base64,'+d.photo.jpeg):null;
  if(d.stage==='asked'&&d.photo===null&&d.ending===null)return {...empty(),stage:'asked',heard:d.heard};
  if(d.stage==='shot'&&photo&&d.ending===null)return {...empty(),stage:'shot',heard:d.heard,photo};
  if(d.stage==='done'&&photo&&typeof d.ending==='string'&&Object.hasOwn(outcomes,d.ending)&&
     ['yeyan','ximen'].includes(d.recipient))
   return {...empty(),stage:'done',heard:d.heard,photo,ending:d.ending,recipient:d.recipient};
 }catch{}
 return null;
};

export function createBenchStory(storage){
 const latest=()=>parse(storage.getItem(BENCH_STORY_KEY));
 let state=empty(),listener=null;
 try{state=latest()??state;}catch{}
 function persist(next){storage.setItem(BENCH_STORY_KEY,JSON.stringify(next));state=next;listener?.(state);}
 function choices(person){
  if(person!=='yeyan'&&person!=='ximen')return [];
  if(state.stage==='idle')return [person==='yeyan'?opening:mallOpening];
  if(state.stage==='asked'&&person==='ximen')return [witness];
  if(state.stage==='shot')return person==='yeyan'?Object.values(outcomes):Object.values(mallEndings);
  if(state.stage==='done'){
   const line=person==='ximen'?
    state.recipient==='ximen'?'照片还夹在你选的地方。我没多洗，也没发给别人。':'你带去找他了？挺好的。这种事当面说比我转告清楚。':
    state.recipient==='ximen'?'西门说你替我拍到了。谢谢。等我去百货拿，看看长椅还是不是我记得的样子。':outcomes[state.ending].later;
   return [{id:'bench-recall',ask:'那张长椅的照片后来怎么样了？',line}];
  }
  return [];
 }
 function talk(person,id){
  const current=latest();if(!current)return null;state=current;
  const item=choices(person).find(c=>c.id===id);if(!item)return null;
  if(item===opening||item===mallOpening)persist({...state,stage:'asked'});
  else if(item===witness&&!state.heard)persist({...state,heard:true});
  else if(state.stage==='shot')persist({...state,stage:'done',ending:id.slice('bench-'.length),recipient:person});
  return item.line;
 }
 function addPhoto(entry,actualSeatFrame){
  const current=latest(),photo=entry?.version===1?photoRecord('data:image/jpeg;base64,'+entry.jpeg):null;
  if(!actualSeatFrame||current?.stage!=='asked'||!photo)return false;
  persist({...current,stage:'shot',photo});return true;
 }
 return {choices,talk,addPhoto,state:()=>state,
  memo:()=>state.ending?(state.recipient==='ximen'?mallEndings:outcomes)[state.ending].memo:'给叶言拍的照片 · 可以回西口找他，也可以去近一点的雾汀百货交给西门。',
  watch(fn){listener=fn;}};
}
