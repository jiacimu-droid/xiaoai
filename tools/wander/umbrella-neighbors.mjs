import {LOST_KEY,readLost,lostAt} from './lost-room.mjs';

export const UMBRELLA_STORY_KEY='wander-umbrella-neighbor-note-v1';
export const UMBRELLA_STORY_TITLE='银杏伞的口信';
export const UMBRELLA_CARD_KEY='wander-west-umbrella-card-v1';
export const UMBRELLA_CARD=Object.freeze(['西厅招领角','借了伞，请挂回原处','给下一位淋雨的人留一把','岑灯、叶言']);
export function umbrellaCardState(storage){
 try{
  if(read(storage)!==chapters.length)return null;
  const raw=storage.getItem(UMBRELLA_CARD_KEY);
  return raw==='1'?'posted':raw===null?'ready':null;
 }catch{return null;}
}
export function postUmbrellaCard(storage,{view,foreground,ready}){
 if(foreground!==true||ready!==true||!(lostAt(view)&1)||umbrellaCardState(storage)!=='ready')return false;
 storage.setItem(UMBRELLA_CARD_KEY,'1');
 return true;
}
const chapters=[
 {id:'umbrella-ask',person:'yeyan',ask:'问起银杏牌下的那把伞',
  words:'那把伞是岑灯借我的。台口只剩一盏灯的时候，她拿伞送我到地铁口。我把伞忘在站里了，还以为要赔她一把。你见到她，能替我说声谢谢吗？'},
 {id:'umbrella-deliver',person:'xiaoyan',ask:'把叶言的话带给岑灯',
  words:'他还记得啊。其实我那天也要走西口，只是他那件戏服沾水得赔钱。你跟他说，借来的伞别又忘在站里。下次要借，直接跟我说。'},
 {id:'umbrella-reply',person:'yeyan',ask:'把岑灯的回话带给叶言',
  words:'她说“直接跟我说”？那我下次借伞，先发条消息，不在她快收摊的时候堵门。谢谢你跑这一趟。'},
];
const memo='叶言的银杏伞回了西厅的招领柜。我们替他向岑灯道了谢，又把“下次直接开口借”带回西口。';
function read(storage){
 if(readLost(storage.getItem(LOST_KEY))!==3)return null;
 const raw=storage.getItem(UMBRELLA_STORY_KEY);
 if(raw===null)return 0;
 if(typeof raw!=='string'||raw.length>72)return null;
 try{
  const {version,step}=JSON.parse(raw);
  return version===1&&Number.isInteger(step)&&step>=1&&step<=chapters.length?step:null;
 }catch{return null;}
}
export function createUmbrellaStory(storage){
 const state=()=>{try{return read(storage);}catch{return null;}};
 const next=()=>chapters[state()]?.person??null;
 function choice(person){
  const step=chapters[state()];
  return step?.person===person?step:null;
 }
 function talk(id,{person,nearby,foreground,insideFoodShop}){
  if(nearby!==true||foreground!==true||
     person==='xiaoyan'&&insideFoodShop!==true)return null;
  const step=read(storage),chapter=chapters[step];
  if(!chapter||chapter.id!==id||chapter.person!==person)return null;
  storage.setItem(UMBRELLA_STORY_KEY,JSON.stringify({version:1,step:step+1}));
  return chapter.words;
 }
 return {state,next,choice,talk,memo:()=>state()===chapters.length?memo:null};
}
