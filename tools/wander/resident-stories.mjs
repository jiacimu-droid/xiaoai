// Authored local residents share one evening in the city. Their stories belong
// to the Wander journal, separate from the host app's companion memories.
export const NIGHT_MAP_TITLE='试拍只剩二十分钟';
export const NEIGHBOR_KEY='wander-shotengai-shoot-v1';
export const OLD_NEIGHBOR_KEY='wander-resident-stories-v1';
export const SCOUT_NOTE_KEY='wander-tailor-scout-v1';
const scoutNotes=Object.freeze({
 seam:Object.freeze({ask:'先拍袖口的缝线',line:'行，袖口翻过来拍。先让观众知道改了什么，别只认得穿衣服的人。',note:'小花 · 先贴近拍袖口，让观众看见针脚。'}),
 walk:Object.freeze({ask:'先拍衣摆走过街角',line:'可以。只跟衣摆，别带上路人的脸。看清走动时下摆怎么落，我才知道要不要再改半寸。',note:'小花 · 跟拍走动的衣摆，不拍路人的脸。'}),
});
export const scoutShotChoices=Object.freeze(Object.entries(scoutNotes).map(([id,v])=>Object.freeze({id,...v})));
export function readScoutNote(raw){
 return typeof raw==='string'&&Object.hasOwn(scoutNotes,raw)?scoutNotes[raw]:null;
}
export function saveScoutNote(storage,person,id){
 if(person?.id!=='xiaohua'||person.atLookout!==true||person.moving||
    !readScoutNote(id)||readScoutNote(storage.getItem(SCOUT_NOTE_KEY)))return null;
 storage.setItem(SCOUT_NOTE_KEY,id);return scoutNotes[id];
}

export const neighbors={
 xiaohua:{
  role:'街坊 · 自由服装裁缝',
  persona:'成年女性。蓝灰短发，穿借来的黑色舞台服。以前在雾汀百货轮过班，现在自己接舞台服和旧衣改造，常沿老街逛橱窗，看布料在日光和路灯下变什么颜色。袖口藏着一卷软尺，做事细、说话直，不会随口答应免费加活。和岑灯是旧同事；常帮她试穿，但要自己决定出不出镜、怎么署名。',
  first:'请问你有发夹吗？这个是借的，掉了我得赔。哦，我叫小花。',
  again:'等我把这边掖进去。好了，你刚才说什么？',
  everyday:{ask:'这身衣服是要去演出吗？',reply:'商店街请我们拍条短片。我答应的是改衣服，不是当主持。刚才在橱窗边试了试，这布在灯下一照会偏蓝，我得换条线。'},
  lines:[
   {ask:'谁把你排成主持的？',reply:'排班表是岑灯发的，名单是会长改的。她刚才还跟我说“先拍再说”。我想听她自己讲，到底谁同意的。'},
   {ask:'你更想做哪一部分？',reply:'改衣服呀。岑灯右边袖口被我重缝了三遍，视频发出去，应该写我名字吧？“协助”谁知道是干嘛的。'},
   {ask:'逛完街你会去玩街机吗？',reply:'周三有空会去。我通常先把改好的衣服交了，再去玩两把。上回我刷了三百日元，还卡在第一关。这个别写进出镜介绍。'},
  ],
  offer:{ask:'帮小花把试拍确认清楚',reply:'还有二十分钟。我还要赶去交一件改好的衣服，麻烦你问三件事。岑灯定镜头，西门看设备，叶言自己决定出不出镜。'},
  gather:'我把“主持”这两个字先划了。岑灯说的、会长说的，麻烦你别混在一起告诉我。',
  finale:'好，岑灯把位置改了，西门说设备能跟上，叶言也给了自己的条件。衣服是我改的，字幕我要署名。剩二十分钟，你觉得我们先怎么拍？',
  endings:{
   lit:{ask:'先拍街景和服装细节',reply:'行。鸟居留远景，人物只拍袖口和鞋。岑灯下回想拍全身，再和大家约一轮。'},
   wait:{ask:'按叶言同意的范围拍一版',reply:'行，拍只供筹备会看的试片。我在群里写清楚，发公开视频要另外问本人。'},
  },
  after:'新排班发了，我叫“服装调整”。这么短的四个字，之前怎么死活写不进去。',
 },
 xiaoyan:{
  role:'餐饮与烘焙店员',
  persona:'成年。深长发、白色薄纱舞台服。在街角食品饮品店工作，喜欢烘焙、研究饮品和记住熟客。小花是以前一起打工的朋友，空闲时爱拍摄和剪辑。忙起来容易替人做决定，听到明确反对会改方案。跟西门是以前的搭档，连备用电池谁负责都要对一次。她对这段关系比自己承认的更在意。',
  first:'借过一下，谢谢。我把刚出炉的那盘摆到柜台。你是来买点心，还是来问试拍的？',
  again:'是你啊。等一下，我把刚算出来的时间记一下。',
  everyday:{ask:'你和小花是怎么认识的？',reply:'打工店里我带她。她第一次换班，连抹布挂哪儿都问。后来我裙子肩带开线，第一个能问的人反而是她。镜头前这条就是她缝的。'},
  lines:[
   {ask:'这件白衣服也是小花改的？',reply:'嗯。原来一抬手袖子全挡脸。她说别删镜头，袖子可以改。你看，现在能抬到这儿。'},
   {ask:'西门今天还拍吗？',reply:'拍不拍都该回我一句。他昨晚只回了“有电”。我问的是他人来不来，他给我报电池。'},
   {ask:'为什么不在鸟居下拍？',reply:'这儿一直有人经过。站边上拍个远景就行。要拍一群人，我宁愿回老街重排。'},
  ],
  clue:{ask:'试拍的机位定了吗？',reply:'改了，鸟居只要远景，人和衣服去老街拍。小花的主持是我没确认就转发的，我等会儿跟她说。你先问西门电池还剩多少。',note:'岑灯 · 鸟居留远景，人物移到老街，署名列上小花。'},
  after:'收工后我会单独跟小花说声抱歉。群里一句“已改”，她还得再猜我什么意思。',
 },
 ximen:{
  role:'雾汀百货店员 · 摄影爱好者',
  persona:'成年男性。黑西装背心和手套，在雾汀百货衣饰柜台轮班，帮人对尺码、整理陈列；嫌冗长推销，只说实话。下班拍街景，备用电池总放左边口袋。岑灯是以前摄影社搭档，两人约会过，曾因他把花絮外传闹翻；如今会先确认素材用途。叶言是从一场旧活动认识的演员。',
  first:'欢迎来雾汀百货，我叫西门。找尺码我可以帮你量；你要是来找试拍的，先别把我填进演员表。',
  again:'我把这排衣服挂正就好。你是来挑衣服，还是问短片的设备？',
  everyday:{ask:'你跟岑灯以前一起拍过？',reply:'摄影社搭档。还约会过几次。后来我把一段她不想发的花絮传出去了。现在合作可以，素材发哪儿，她会让我先写清楚。她这么做有道理。'},
  lines:[
   {ask:'她还在生你的气吗？',reply:'她肯找我干活，和想不想跟我吃饭，是两件事。这个我现在懂了。'},
   {ask:'你下班还是爱到处拍？',reply:'嗯，站口的灯最难拍。拍不清就算了，下班又不是交作业。今天得先把这排外套对完尺码。'},
   {ask:'贩卖机有推荐的吗？',reply:'左边那排有咖啡。先看看亮没亮售罄灯，我上一次对着空格按了三遍。'},
  ],
  clue:{ask:'设备还能拍多久？',reply:'一块电池，够二十分钟。一台机身，一个麦。岑灯说拍衣服细节就够用。叶言在西口外，别因为他穿着戏服就当他签过同意书。',note:'西门 · 一块电池、一台机身、一个麦。成片用途要当面确认。'},
  after:'我把转发权限从群相册关了。岑灯看见那条消息只回了个“嗯”，行，至少这回我没漏。'},
 yeyan:{
  role:'街坊 · 小剧场跑组演员',
  persona:'成年男性。金发，深色肩章长外套是小剧场借的。平时接短场演出，不在店里当班；爱绕地铁西口看演出海报，讲到好看的戏会顺手把票根送人。会学舞台腔逗人笑，到了正事反而慢，一定亲自问清拍摄用途。西门这次邀他过来试拍，角色出不出镜由他自己决定。',
  first:'肩章是戏服。你要问出口的话，牌子在那边。我是等西门来确认拍摄的。',
  again:'哦，是你。我绕这块海报墙走了两圈，新戏又换演员了。站边上聊吧，门口一直在出人。',
  everyday:{ask:'这套肩章外套是哪来的？',reply:'小剧场柜子里的。原来演一个特别爱报名字的军官。戏演完，衣服没还，今天想顺道借它拍点东西。其实左边这只肩章别得不太牢。'},
  lines:[
   {ask:'你平常都是演这种角色？',reply:'上周还演过外卖员，台词三句。那件衣服有兜，比这套好。我坐地铁得把卡一直拿手里。你要去那个剧场，别看海报上写的东口，散场走西口少爬两段楼梯。'},
   {ask:'你怎么认识西门的？',reply:'上一个活动结束，我让他核交通费。他把明细拍给我，连那张皱巴巴的票都没漏。这次他说有短片，我就过来听条件。'},
   {ask:'你想拿这段当作品吗？',reply:'要看成片。试拍先看看光就行。我不太想打开手机才发现自己在商店街的宣传号上。'},
  ],
  clue:{ask:'这段试拍你愿意出镜吗？',reply:'可以，先给大家内部看。要发到公开账号，剪好以后把那一段给我看一眼。我不在站口演，去老街拍，别挡人。',note:'叶言 · 同意内部试拍，公开前看成片再确认。'},
  after:'小花在群里把用途写清楚了，我打了个勾。等会儿得先去还衣服，别让他们加拍。'},
};

export function residentOpening(id){
 const person=Object.hasOwn(neighbors,id)?neighbors[id]:null;
 return person?[{ask:'打招呼',reply:person.first},person.everyday,...person.lines]:[];
}

const visits=['xiaohua','xiaoyan','ximen','yeyan'];
const clues=visits.slice(1);
const empty=()=>({version:1,met:0,started:false,found:0,ending:null,heard:[0,0,0,0]});
const bit=(ids,id)=>ids.includes(id)?1<<ids.indexOf(id):0;
const validEnding=e=>typeof e==='string'&&Object.hasOwn(neighbors.xiaohua.endings,e);

export function readNeighbors(raw){
 if(typeof raw!=='string'||raw.length>160)return empty();
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&Number.isInteger(v.met)&&v.met>=0&&v.met<=15&&typeof v.started==='boolean'&&
     Number.isInteger(v.found)&&v.found>=0&&v.found<=7&&(v.found&~(v.met>>1))===0&&
     (!v.started||(v.met&1)!==0)&&
     (v.started||!v.found)&&(v.ending===null||v.started&&v.found===7&&validEnding(v.ending))){
   const heard=Array.isArray(v.heard)&&v.heard.length===4&&
    v.heard.every(n=>Number.isInteger(n)&&n>=0&&n<=31)?v.heard:visits.map(id=>v.met&bit(visits,id)?1:0);
   return {version:1,met:v.met,started:v.started,found:v.found,ending:v.ending,heard};
  }
 }catch{}
 return empty();
}
export function nightMapNext(record){
 if(record.ending)return null;
 return !record.started?'xiaohua':clues.find(id=>!(record.found&bit(clues,id)))??'xiaohua';
}
export function nightMapNotes(record){
 return clues.filter(id=>record.found&bit(clues,id)).map(id=>neighbors[id].clue.note);
}
export function residentConversation(record,id,storyAvailable){
 if(!Object.hasOwn(neighbors,id))return null;
 const person=neighbors[id],known=Boolean(record.met&bit(visits,id));
 const choices=[{id:'everyday',...person.everyday},
  ...person.lines.map((line,index)=>({id:'line-'+index,...line}))];
 let intro=known?person.again:person.first;
 if(storyAvailable){
  if(record.ending)intro=person.after;
  else if(id==='xiaohua'){
   if(!record.started)choices.push({id:'start',...person.offer});
   else if(record.found===7){
    intro=person.finale;
    for(const [ending,words] of Object.entries(person.endings))choices.push({id:ending,...words});
   }else intro=person.gather;
  }else if(record.started)choices.push({id:'clue',...person.clue});
 }
 return {intro,choices,known};
}
export function changeNeighbors(record,id,action,storyAvailable){
 const talk=residentConversation(record,id,storyAvailable);
 if(!talk)return null;
 const progress=record.heard.slice(),index=visits.indexOf(id);
 if(action==='hello'){progress[index]|=1;return {...record,heard:progress,met:record.met|bit(visits,id)};}
 const choice=talk.choices.find(c=>c.id===action);
 if(!choice)return null;
 const openingIndex=action==='everyday'?1:['line-0','line-1','line-2'].indexOf(action);
 if(action==='everyday')progress[index]|=2;
 else if(openingIndex>=0)progress[index]|=1<<(openingIndex+2);
 const next={...record,heard:progress,met:record.met|bit(visits,id)};
 if(action==='start')next.started=true;
 if(action==='clue')next.found|=bit(clues,id);
 if(validEnding(action))next.ending=action;
 return next;
}


export function heardResidentOpening(record,id){
 const mask=record.heard[visits.indexOf(id)]??0;
 return residentOpening(id).filter((_,index)=>mask&(1<<index));
}

// A separate, optional playable epilogue. Its evidence is actual A/B walk-through
// plus Xiaohua's debrief; old story/appearance/online memories are not migrated.
export const WRAP_UP_KEY='wander-shoot-wrap-up-v1';
export const WRAP_UP_TITLE='收工前的一张便笺';
const wrapBranches=Object.freeze({
 credit:Object.freeze({
  who:'xiaoyan',pick:'去找岑灯，当面核对署名',
  start:'麻烦你去柜台跟岑灯核一遍：我改的是衣服，不是主持。替我把这句话原样带过去。',
  ask:'把小花的署名要求告诉岑灯',
  answer:'好，我把「服装调整：小花」单独写一行。「主持」先空着，别再替她挑活了。你回去请她看这一行。',
  finish:'把岑灯核对过的署名告诉小花',
  reply:'「服装调整：小花」。对，就这行，别再给我塞个“友情主持”。这张署名便笺放进纪念册吧。',
  memo:'署名便笺 · 服装调整：小花。主持一栏留空，等本人同意。',
 }),
 return:Object.freeze({
  who:'yeyan',pick:'去找叶言，确认戏服怎么还',
  start:'那件肩章外套是借来的，我不想他还衣服时被扣押金。你到西口问他，别替他约加拍。',
  ask:'问叶言戏服怎么归还',
  answer:'左肩章我会拆下来装回布袋，跟外套一起还。今晚不加拍；要公开的话，也还是先给我本人看片。',
  finish:'把叶言的还衣安排告诉小花',
  reply:'那就不留他加拍。我把「外套和左肩章一起归还」记在这儿。等他自己去还，我们别代签。',
  memo:'归还便笺 · 叶言自己归还外套和左肩章。今晚不加拍，公开仍须本人确认。',
 }),
});
const wrapBlank=()=>({version:1,branch:null,stage:0});
export function readWrapUp(raw){
 if(typeof raw!=='string'||raw.length>96)return wrapBlank();
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&Object.hasOwn(wrapBranches,v.branch)&&Number.isInteger(v.stage)&&v.stage>=1&&v.stage<=3)
   return {version:1,branch:v.branch,stage:v.stage};
 }catch{}
 return wrapBlank();
}
const wrapChoice=(id,ask,reply)=>({id,ask,reply});
export function wrapUpChoices(state,id,enabled){
 if(!enabled)return [];
 if(!state.stage)return id==='xiaohua'?Object.entries(wrapBranches).map(([branch,b])=>wrapChoice('wrap-'+branch,b.pick,b.start)):[];
 const b=wrapBranches[state.branch];
 if(!b)return [];
 if(state.stage===1&&id===b.who)return [wrapChoice('wrap-confirm',b.ask,b.answer)];
 if(state.stage===2&&id==='xiaohua')return [wrapChoice('wrap-finish',b.finish,b.reply)];
 return [];
}
export function advanceWrapUp(state,id,action,enabled){
 const choice=wrapUpChoices(state,id,enabled).find(c=>c.id===action);
 if(!choice)return null;
 return {version:1,stage:state.stage+1,branch:state.branch??action.slice('wrap-'.length)};
}
export function wrapUpNext(state,enabled){
 if(!enabled||state.stage===3)return null;
 return state.stage===1?wrapBranches[state.branch]?.who??null:'xiaohua';
}
export const wrapUpMemo=state=>state.stage===3?wrapBranches[state.branch]?.memo??null:null;
