// Authored local residents share one evening in the city. Their stories belong
// to the Wander journal, separate from the host app's companion memories.
export const NIGHT_MAP_TITLE='试拍只剩二十分钟';
export const NEIGHBOR_KEY='wander-shotengai-shoot-v1';
export const OLD_NEIGHBOR_KEY='wander-resident-stories-v1';

export const neighbors={
 xiaohua:{
  role:'专门学校一年级 · 商店街活动志愿者',
  persona:'成年。蓝灰短发，穿借来的黑色舞台服。东京一所服装专门学校一年级，课后帮商店街做短片。晓烟是打工店里带过她的前辈，也是同校高一级的朋友。很会改袖口；被说成只负责出镜会当面纠正。习惯把需要问清的事写在收银小票背面。',
  first:'请问你有发夹吗？这个是借的，掉了我得赔。哦，我叫小花。',
  again:'等我把这边掖进去。好了，你刚才说什么？',
  everyday:{ask:'这身衣服是要去演出吗？',reply:'商店街请我们拍条短片。今天拍完还要回店里盘库存。我本来只答应改衣服，群里的名单不知道怎么把我写成主持了。'},
  lines:[
   {ask:'谁把你排成主持的？',reply:'排班表是晓烟发的，名单是会长改的。她刚才还跟我说“先拍再说”。我想听她自己讲，到底谁同意的。'},
   {ask:'你更想做哪一部分？',reply:'改衣服呀。晓烟右边袖口被我重缝了三遍，视频发出去，应该写我名字吧？“协助”谁知道是干嘛的。'},
   {ask:'你下班会来玩街机吗？',reply:'周三会，等店里最后一个客人走了再来。上回我刷了三百日元，还卡在第一关。这个别写进出镜介绍。'},
  ],
  offer:{ask:'帮小花把试拍确认清楚',reply:'还有二十分钟。我留在老街等店员顶班，麻烦你问三件事。晓烟定镜头，西门看设备，叶言自己决定出不出镜。'},
  gather:'我把“主持”这两个字先划了。晓烟说的、会长说的，麻烦你别混在一起告诉我。',
  finale:'好，晓烟把位置改了，西门说设备能跟上，叶言也给了自己的条件。衣服是我改的，字幕我要署名。剩二十分钟，你觉得我们先怎么拍？',
  endings:{
   lit:{ask:'先拍街景和服装细节',reply:'行。鸟居留远景，人物只拍袖口和鞋。晓烟下回想拍全身，再和大家约一轮。'},
   wait:{ask:'按叶言同意的范围拍一版',reply:'行，拍只供筹备会看的试片。我在群里写清楚，发公开视频要另外问本人。'},
  },
  after:'新排班发了，我叫“服装调整”。这么短的四个字，之前怎么死活写不进去。',
 },
 xiaoyan:{
  role:'服装专门学校二年级 · 短片导演',
  persona:'成年。深长发、白色薄纱舞台服。服装专门学校二年级，和小花在同家店打工，负责拍摄和剪辑。临近交作业时容易替人做决定，听到明确反对会改方案。跟西门是以前的搭档，连备用电池谁负责都要对一次。她对这段关系比自己承认的更在意。',
  first:'往边上一步就好，谢谢。鸟居这条路要给人过，我只是看个机位。你找我？',
  again:'是你啊。等一下，我把刚算出来的时间记一下。',
  everyday:{ask:'你和小花是怎么认识的？',reply:'打工店里我带她。她第一次换班，连抹布挂哪儿都问。后来我裙子肩带开线，第一个能问的人反而是她。镜头前这条就是她缝的。'},
  lines:[
   {ask:'这件白衣服也是小花改的？',reply:'嗯。原来一抬手袖子全挡脸。她说别删镜头，袖子可以改。你看，现在能抬到这儿。'},
   {ask:'西门今天还拍吗？',reply:'拍不拍都该回我一句。他昨晚只回了“有电”。我问的是他人来不来，他给我报电池。'},
   {ask:'为什么不在鸟居下拍？',reply:'这儿一直有人经过。站边上拍个远景就行。要拍一群人，我宁愿回老街重排。'},
  ],
  clue:{ask:'试拍的机位定了吗？',reply:'改了，鸟居只要远景，人和衣服去老街拍。小花的主持是我没确认就转发的，我等会儿跟她说。你先问西门电池还剩多少。',note:'晓烟 · 鸟居留远景，人物移到老街，署名列上小花。'},
  after:'收工后我会单独跟小花说声抱歉。群里一句“已改”，她还得再猜我什么意思。',
 },
 ximen:{
  role:'活动兼职场务 · 摄影社出身',
  persona:'成年。穿黑西装背心和手套，从上一份活动兼职赶来，在贩卖机旁休息和整理器材。晓烟是以前摄影社搭档，两人曾约会，后来因为他把一段花絮传到群外闹翻。叶言是上一个活动认识的演员，和西门只谈过交通费和拍摄条件。嘴快，但守约。',
  first:'你也是短片那边的？那我先说，背心是上一场兼职的，借来的。别把我也填进演员表。',
  again:'先让我喝一口。好，你说，设备还是名单？',
  everyday:{ask:'你跟晓烟以前一起拍过？',reply:'摄影社搭档。还约会过几次。后来我把一段她不想发的花絮传出去了。现在合作可以，素材发哪儿，她会让我先写清楚。她这么做有道理。'},
  lines:[
   {ask:'她还在生你的气吗？',reply:'她肯找我干活，和想不想跟我吃饭，是两件事。这个我现在懂了。'},
   {ask:'你今天从哪儿赶来的？',reply:'西口那边有个展台撤场。衣服还没来得及还，地铁上那个人盯着我看了三站，大概以为我是卖什么的。'},
   {ask:'贩卖机有推荐的吗？',reply:'左边那排有咖啡。先看看亮没亮售罄灯，我上一次对着空格按了三遍。'},
  ],
  clue:{ask:'设备还能拍多久？',reply:'一块电池，够二十分钟。一台机身，一个麦。晓烟说拍衣服细节就够用。叶言在西口外，别因为他穿着戏服就当他签过同意书。',note:'西门 · 一块电池、一台机身、一个麦。成片用途要当面确认。'},
  after:'我把转发权限从群相册关了。晓烟看见那条消息只回了个“嗯”，行，至少这回我没漏。'},
 yeyan:{
  role:'舞台专门学校毕业生 · 商店街临时演员',
  persona:'成年。金发，深色肩章长外套是借到的舞台服，平时在小剧场跑演出和商演，今天临时被西门问要不要帮忙。坐地铁来，在西口外留出通道等集合。对视频使用范围很明确；能开玩笑消解尴尬，签字时很认真。',
  first:'肩章是戏服。你要问出口的话，牌子在那边。我是等西门来确认拍摄的。',
  again:'哦，是你。我站旁边就好，门口这两分钟一直在出人。',
  everyday:{ask:'这套肩章外套是哪来的？',reply:'小剧场柜子里的。原来演一个特别爱报名字的军官。戏演完，衣服没还，今天想顺道借它拍点东西。其实左边这只肩章别得不太牢。'},
  lines:[
   {ask:'你平常都是演这种角色？',reply:'上周还演过外卖员，台词三句。那件衣服有兜，比这套好。我坐地铁得把卡一直拿手里。'},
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
