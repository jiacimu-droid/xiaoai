import {POSTCARDS,readPostcard} from './postcards.mjs';
import {parsePhoto} from './street-photo.mjs';

export const PROGRAMME_KEY='wander-yeyan-matinee-programme-v1';
export const PROGRAMME_CHANGED='wander-poster-programme-changed';
export const PROGRAMME_FRAME_KIND='matinee-programme';
export const programmeTitle='叶言的午场节目单';
export const programmes=Object.freeze({
 posterEast:Object.freeze({title:'循着箭头来',reply:'用蓝色那张吧。小时候我去看午场，总跟着箭头走。总有人不知道剧场的门在哪，我想让他们一眼就找到。',memo:'叶言选了蓝色箭头那张，想让第一次来小剧场的人也找得到门。'}),
 posterWest:Object.freeze({title:'看完戏去吃面',reply:'那就用写着拉面的那张。排完戏，大家只想找口热的。我希望观众散场也不用赶，出门就能坐下来慢慢吃碗面。',memo:'叶言选了写着拉面的那张，想给散场的观众留一点街上的烟火气。'}),
});
export const tailorCoverReply=Object.freeze({
 posterEast:'蓝箭头别裁掉，给它留点空白。我在背面记下了：第一次来看戏的人，沿蓝箭头就能找到门。',
 posterWest:'拉面招牌留整一点，这几个字隔着街都能看见。我在背面记下了：散场以后，别急着回去。',
});
const blank=Object.freeze({version:1,stage:'idle',poster:null,photo:null});
export function readProgramme(raw){
 if(raw===null)return blank;
 if(typeof raw!=='string'||raw.length>300400)return null;
 try{
  const v=JSON.parse(raw);if(v?.version!==1)return null;
  if(v.stage==='asked'&&v.poster===null&&v.photo===null)return {...blank,stage:'asked'};
  if(v.stage!=='done'||typeof v.poster!=='string'||!Object.hasOwn(programmes,v.poster))return null;
  const photo=parsePhoto(JSON.stringify(v.photo));if(!photo)return null;
  const state={version:1,stage:'done',poster:v.poster,photo};
  if(v.review==='carrying'||v.review==='shown')state.review=v.review;
  return state;
 }catch{return null;}
}
// The task list is a projection of the existing story and photo records, not
// a parallel quest save. A camera stop must come from the verified map plan.
export function programmeActivity(store,meetNode,tailorNode){
 const canMeet=typeof meetNode==='string'&&!!meetNode;
 try{
  const progress=store.state();
  if(!progress)return null;
  if(progress.stage==='done')return progress.review==='carrying'&&typeof tailorNode==='string'&&tailorNode?
    {step:'tailor',node:tailorNode,count:2}:{step:'album',count:2, ...(progress.review==='shown'?{reviewed:true}:{})};
  if(progress.stage==='idle')return canMeet?{step:'meet',node:meetNode,count:0}:null;
  const shots=store.photos();
  const repeat=shots.every(x=>x.photo)&&shots[0].photo.jpeg===shots[1].photo.jpeg;
  const next=repeat?shots[1]:shots.find(x=>!x.photo);
  if(next)return {step:next.spec.id,node:next.spec.node,count:repeat?1:shots.filter(x=>x.photo).length,retake:repeat};
  return canMeet?{step:'compare',node:meetNode,count:2}:{step:'compare',count:2};
 }catch{return null;}
}

// Reuse the approved immutable JPEG, never the current editable postcard.
export function observeProgrammeFrame(window,storage){
 let choice=null;
 function read(){
  try{
   const saved=readProgramme(storage.getItem(PROGRAMME_KEY));
   choice=saved?.stage==='done'?{kind:PROGRAMME_FRAME_KIND,
    label:'节目单封面 · '+programmes[saved.poster].title,record:saved.photo}:null;
  }catch{choice=null;}
 }
 read();
 window.addEventListener(PROGRAMME_CHANGED,read);
 window.addEventListener('storage',event=>{if(event.storageArea===storage&&event.key===PROGRAMME_KEY)read();});
 return ()=>choice;
}
export function createPosterProgramme(storage){
 const state=()=>readProgramme(storage.getItem(PROGRAMME_KEY));
 const write=v=>storage.setItem(PROGRAMME_KEY,JSON.stringify(v));
 const photos=()=>POSTCARDS.map(spec=>({spec,photo:readPostcard(storage,spec.id)}));
 function begin(person){
  if(person!=='yeyan'||state()?.stage!=='idle')return false;
  write({...blank,stage:'asked'});return true;
 }
 function choose(person,id,reviewed){
  if(person!=='yeyan'||state()?.stage!=='asked'||!Object.hasOwn(programmes,id))return null;
  const current=photos();
  if(!Array.isArray(reviewed)||reviewed.length!==2||current.some(({spec,photo})=>
   !photo||reviewed.find(x=>x?.id===spec.id)?.jpeg!==photo.jpeg)||current[0].photo.jpeg===current[1].photo.jpeg)return null;
  const photo=current.find(x=>x.spec.id===id)?.photo;if(!photo)return null;
  const next={version:1,stage:'done',poster:id,photo};write(next);return next;
 }
 function carry(person){
  const current=state();
  if(person!=='yeyan'||current?.stage!=='done'||current.review)return null;
  const next={...current,review:'carrying'};write(next);return next;
 }
 function showTailor(person,preview){
  const current=state();
  if(person!=='xiaohua'||current?.review!=='carrying'||preview?.poster!==current.poster||
     preview?.photo?.jpeg!==current.photo.jpeg)return null;
  const next={...current,review:'shown'};write(next);return next;
 }
 return {state,begin,choose,photos,carry,showTailor};
}
