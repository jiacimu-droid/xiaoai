// Authored local residents share one evening in the city. Their stories belong
// to the Wander journal, separate from the host app's companion memories.
export const NIGHT_MAP_TITLE='留给晚归人的地图';
export const NEIGHBOR_KEY='wander-resident-stories-v1';

export const neighbors={
 xiaohua:{
  role:'巡灯人',
  first:'叫我小花就行。这条街哪盏灯爱闹脾气，我比认门牌还熟。',
  again:'又碰上啦。走累了，就借这盏灯歇一小会儿。',
  everyday:{ask:'你怎么开始巡灯的？',reply:'以前我晚回家，晓烟就坐在鸟居等我。后来我们约好，谁先走过老街，谁就看一眼灯亮没亮。她管画路，我管认灯。'},
  offer:{ask:'帮小花更新夜路地图',reply:'旧图是我和晓烟小时候画的。西门说上面的近路这两年走不通了，她也不让我照原样贴出去。谢谢你肯帮忙。先从鸟居那边问问晓烟吧。'},
  gather:'每个人看到的街都不太一样。你先去听他们讲，我在老街等你带消息回来。',
  finale:'原来晓烟是怕照着旧图会走错，我还以为她嫌我什么都要留着。这样好。旧图收进抽屉，新图写上今晚真能走的路。你想给晚归的人留哪句话？',
  endings:{
   lit:{ask:'沿着亮灯的路走',reply:'好。把鸟居、贩卖机、西口外画在明处。下次我巡灯，也能顺手看看这张图还准不准。'},
   wait:{ask:'走散了，就在西口外等',reply:'好。叶言说过，等人也得有个说得清的地方。我们就用这句话收尾。'},
  },
  after:'晓烟把新旧两张图夹在一起了。明天巡灯的时候，我要拿着新的再走一遍。',
 },
 xiaoyan:{
  role:'手绘地图的人',
  first:'黄晓烟。你是来看鸟居，还是来问路？我正在把一条画错的线擦掉。',
  again:'如果你看见我又在擦图，先别催。画一条线快，叫人沿着它走才费心。',
  everyday:{ask:'你怎么记得这些路？',reply:'我在鸟居这一带画速写，常拿小花认得的灯当记号。她记得哪盏坏过，我记得哪条线应该擦掉。我们常吵这个。'},
  clue:{ask:'小花想更新那张旧图',reply:'那条斜穿街巷的线，我早该告诉她要改。小花小时候总在鸟居等我，这一处可以留。把鸟居画成第一站，再顺亮灯的街走到贩卖机；别借旧图上那条捷径。',note:'晓烟 · 从鸟居走亮灯的街，划掉旧捷径。'},
  after:'小花把我的铅笔线描了一遍。这次她没替我擦掉改图的痕迹，我挺高兴的。',
 },
 ximen:{
  role:'照看街角机器的人',
  first:'西门。这机器又响了一晚上。要喝东西的话，先看取货口拿得出来没有。',
  again:'又走到这儿了？这台机器晚上比招牌还显眼，我倒盼它偶尔安静一会儿。',
  everyday:{ask:'你为什么总守着这台机器？',reply:'我帮街坊看它。叶言以前在这里买两罐热饮，剩下一罐留给我。后来我才知道，他在等人，一等就是大半个晚上。'},
  clue:{ask:'贩卖机这边能当沿路记号吗？',reply:'能，灯亮得够。也别写保证有热饮，卖完了它还是照样亮。到了这儿就沿街去西口外。你跟晓烟说，她画的那条直线我试走过，确实得绕。',note:'西门 · 用贩卖机的灯认路，热饮要看当天还有没有。'},
  after:'新图那句“机器亮着，热饮随缘”，谁写的？挺准。叶言看见大概会笑。',
 },
 yeyan:{
  role:'常在西口等人的街坊',
  first:'我叫叶言。找人就约西口外吧。这边好解释，等的人也容易互相看见。',
  again:'今天又有人说自己已经到了，结果在另外一个出口。下次我得把“西口外”三个字再说慢一点。',
  everyday:{ask:'你以前在这里等谁？',reply:'等西门。他总说我到了就先走，自己却会回头找人。后来我们约好，只要没碰上，就在出口外原地等。'},
  clue:{ask:'西口外的会合点该怎么写？',reply:'写“出了西口，在外面等”。还有，见不到人就先留在原地，别一人去站里、一人往回找。西门很久以前陪我找过一回，现在这句话都成了我们的口头禅。',note:'叶言 · 西口外会合，走散了就留在原地等。'},
  after:'今晚我在西口外看过那张图。有了这个落脚点，就算各自走过来，也知道在哪儿碰面。',
 },
};

const visits=['xiaohua','xiaoyan','ximen','yeyan'];
const clues=visits.slice(1);
const empty=()=>({version:1,met:0,started:false,found:0,ending:null});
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
   return {version:1,met:v.met,started:v.started,found:v.found,ending:v.ending};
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
 const choices=[{id:'everyday',...person.everyday}];
 let intro=known?person.again:person.first;
 if(storyAvailable){
  if(record.ending)intro=person.after;
  else if(id==='xiaohua'){
   if(!record.started){intro+=' 我翻到一张旧地图，想给晚归的人留张新的。你有空帮我问问街坊吗？';choices.push({id:'start',...person.offer});}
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
 if(action==='hello')return {...record,met:record.met|bit(visits,id)};
 const choice=talk.choices.find(c=>c.id===action);
 if(!choice)return null;
 const next={...record,met:record.met|bit(visits,id)};
 if(action==='start')next.started=true;
 if(action==='clue')next.found|=bit(clues,id);
 if(validEnding(action))next.ending=action;
 return next;
}
