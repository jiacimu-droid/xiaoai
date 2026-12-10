import {createPosterProgramme,programmeActivity,PROGRAMME_CHANGED,programmeTitle,programmes} from './poster-programme.mjs';
import {POSTCARDS} from './postcards.mjs';
import {wallPhotoObjectURL} from './home-wall-photo.mjs';

export function mountPosterProgramme(doc,{storage,go,notice,openBook}){
 const store=createPosterProgramme(storage);
 const add=(tag,parent,label)=>{
  const el=doc.createElement(tag);if(label)el.textContent=label;parent.append(el);return el;
 };
 const make=(parent,words,fn)=>{
  const b=add('button',parent,words);b.type='button';b.onclick=fn;return b;
 };
 const memo=add('figure',doc.querySelector('#bookStory'));memo.id='posterProgrammeMemo';memo.hidden=true;
 const memoTitle=add('h3',memo),memoPic=add('img',memo),memoText=add('figcaption',memo);
 let memoUrl=null,memoJPEG=null;
 function viewMemo(){
  let state;try{state=store.state();}catch{}
  if(state?.stage!=='done'||state.photo.jpeg===memoJPEG)return;
  try{
   const url=wallPhotoObjectURL(state.photo);
   if(memoUrl)URL.revokeObjectURL(memoUrl);
   memoUrl=url;memoJPEG=state.photo.jpeg;
   const out=programmes[state.poster];
   memoTitle.textContent=programmeTitle+' · '+out.title;
   memoText.textContent=out.memo;memoPic.src=url;memoPic.alt='节目单保留的老街实景照片';memo.hidden=false;
  }catch{}
 }
 viewMemo();
 const modal=add('dialog',doc.body);modal.id='posterProgramme';modal.setAttribute('aria-labelledby','posterProgrammeTitle');
 const head=add('header',modal),title=add('h2',head,'给午场挑一张封面');title.id='posterProgrammeTitle';
 make(head,'先不选',()=>modal.close());
 const compare=add('div',modal),error=add('p',modal);error.setAttribute('role','status');
 const css=add('style',doc.head);
 css.textContent=`
 #posterProgramme{box-sizing:border-box;width:min(466px,94vw);max-height:92dvh;overflow:auto;
 border:1px solid #e2c8a67d;border-radius:14px;padding:10px 12px;background:#29242e;color:#fff0dc}
 #posterProgramme::backdrop{background:#171520a6}#posterProgramme header{display:flex;align-items:center;justify-content:space-between;gap:6px}
 #posterProgramme h2{font-size:18px;margin:0}#posterProgramme>div{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
 #posterProgramme figure{margin:0;min-width:0}
 #posterProgramme figure img,#posterProgrammeMemo img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#161419;border-radius:6px}
 #posterProgramme figcaption{font-size:12px;margin:4px 0 6px}#posterProgramme figure button{width:100%;min-height:40px;background:#f0d9b5;color:#30252c}
 #posterProgramme [role=status]:empty{display:none}#posterProgrammeMemo{margin:8px 0}#posterProgrammeMemo img{max-height:min(45dvh,310px)}#posterProgrammeMemo h3{font-size:15px}
 `;
 let urls=[],turn=null;
 function clear(){
  for(const url of urls)URL.revokeObjectURL(url);
  urls=[];turn=null;compare.replaceChildren();
 }
 modal.addEventListener('close',()=>{if(!modal.open)clear();});
 const cancel=()=>{if(modal.open)modal.close();clear();};
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancel();});
 doc.defaultView.addEventListener('pagehide',e=>{cancel();if(!e.persisted&&memoUrl)URL.revokeObjectURL(memoUrl);});
 function open(person,there,reply,pictures){
  if(!there()||modal.open||pictures.some(x=>!x.photo))return;
  clear();error.textContent='';
  const current={there,reviewed:[],buttons:[]};turn=current;
  for(const {spec,photo} of pictures){
   const view=add('figure',compare),img=add('img',view);
   img.alt=spec.label;const words=programmes[spec.id];
   add('figcaption',view,spec.label+' · '+words.title);
   const b=make(view,'用这张作封面',()=>{
    if(turn!==current||!modal.open||!there()||b.disabled)return;
    try{
     if(!store.choose(person.id,spec.id,current.reviewed)){
      error.textContent='照片刚刚有变动，关掉这页再对一次。';return;
     }
     modal.close();viewMemo();
     doc.defaultView.dispatchEvent(new doc.defaultView.Event(PROGRAMME_CHANGED));
     reply(words.reply+' 封面留了一张给你，回小屋可以放进相框。');
    }catch{error.textContent='节目单没存住，原来的明信片都还在。';}
   });
   b.id='programme-'+spec.id;b.disabled=true;current.buttons.push(b);
   img.onload=()=>{
    if(turn!==current||!img.naturalWidth)return;
    current.reviewed.push({id:spec.id,jpeg:photo.jpeg});
    if(current.reviewed.length===2)current.buttons.forEach(x=>x.disabled=false);
   };
   img.onerror=()=>{if(turn===current)error.textContent='有张照片打不开，去原位置重拍一次就好。';};
   try{const url=wallPhotoObjectURL(photo);urls.push(url);img.src=url;}catch{img.onerror();}
  }
  modal.showModal();
 }
 function openMemo(){
  viewMemo();
  if(memo.hidden)return false;
  openBook();
  const book=doc.querySelector('#book');
  if(!book?.open)return false;
  memo.scrollIntoView({block:'nearest'});
  return true;
 }
 const activity=node=>programmeActivity(store,node);
 return {cancel,activity,openMemo,goPhoto(id){
  const target=POSTCARDS.find(spec=>spec.id===id);
  return !!target&&go(target);
 },choices(actions,person,{there,reply,leave}){
  if(person.id!=='yeyan')return;
  let status;try{status=store.state();}catch{return;}
  if(!status)return;
  const add=(words,id,fn)=>{
   const el=make(actions,words,()=>{if(there())fn();});el.dataset.residentAction=id;el.dataset.story='';
  };
  if(status.stage==='idle'){
   add('你手里那张空白节目单是做什么的？','programme-start',()=>{
    try{
     if(store.begin(person.id))reply('是下次午场的。我在老街看见两幅挺好的旧海报：一张蓝箭头，一张写着「饭店拉面」。你要是路过，能不能各拍一张？我想把其中一张夹在这份节目单里。');
    }catch{notice('节目单的约定没存住，再点一次就好。');}
   });return;
  }
  if(status.stage==='done'){
   add('那份午场节目单最后长什么样？','programme-recall',()=>reply(programmes[status.poster].memo));
   add('在纪念册看节目单','programme-book',()=>{
    leave();openMemo();
   });
   return;
  }
  const photos=store.photos(),next=activity();
  if(next?.step==='compare'){
   add('把两张老街明信片摊开看','programme-compare',()=>open(person,there,reply,store.photos()));
   return;
  }
  for(const {spec,photo} of photos)if(!photo||next?.retake&&next.step===spec.id)
   add((photo?'去重拍':'去拍')+spec.label,'programme-walk-'+spec.id,()=>{
   leave();if(!go(spec))notice('现在走不过去，可以从地图找老街海报。');
  });
 }};
}
