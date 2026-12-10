import {hudValue} from './hud-value.mjs';
import {POSTCARD_CHUNK,postcardAt,readPostcard,savePostcard} from './postcards.mjs';

export function mountPostcards(doc,{plan,runtime,canvas,stop,notice,storage=localStorage}){
 if(!plan)return null;
 const add=(tag,parent,text)=>{
  const n=doc.createElement(tag);
  if(text)n.textContent=text;parent.append(n);return n;
 };
 const make=(parent,id,text)=>{
  const b=add('button',parent,text);Object.assign(b,{id,type:'button'});return b;
 };
 const deck=doc.querySelector('.chapterControls');
 const shot=make(deck,'postcardShot','拍下原街海报');
 shot.hidden=true;
 const book=add('section',doc.querySelector('#bookStory'));book.id='postcardAlbum';
 add('h3',book,'老街明信片');
 const pictures=add('div',book);
 Object.assign(pictures.style,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:'8px'});
 const cards=new Map();
 let frame=null,taking=false,epoch=0;
 const active=()=>frame?.visible&&frame.chapter===4&&!doc.hidden;
 const here=view=>plan.find(t=>postcardAt(view?.player,t));
 function sync(id,record){
  if(record)cards.set(id,record);else cards.delete(id);
  const prev=pictures.querySelector('[data-postcard="'+id+'"]');
  if(prev){URL.revokeObjectURL(prev.dataset.url);prev.remove();}
  book.hidden=!cards.size;
  if(!record)return;
  const spec=plan.find(a=>a.spec.id===id).spec;
  let url;
  try{
   const b=Uint8Array.from(atob(record.jpeg),c=>c.charCodeAt(0));
   url=URL.createObjectURL(new Blob([b],{type:'image/jpeg'}));
  }catch{cards.delete(id);book.hidden=!cards.size;return;}
  const figure=add('figure',pictures);
  figure.style.margin='0';figure.dataset.postcard=id;figure.dataset.url=url;
  const img=add('img',figure);img.alt=spec.label+'的实景照片';img.src=url;
  Object.assign(img.style,{width:'100%',display:'block',borderRadius:'6px'});
  add('figcaption',figure,spec.label);
 }
 for(const {spec} of plan)sync(spec.id,readPostcard(storage,spec.id));
 const selected=(view=runtime.snapshot())=>active()&&!doc.querySelector('dialog[open]')&&frame.status?.loaded.includes(POSTCARD_CHUNK)&&
  !frame.status.recovering&&frame.status.handStatus==='idle'&&here(view);
 shot.onclick=async()=>{
  const t=selected();
  if(!t||taking||shot.hidden)return;
  stop();taking=shot.disabled=true;const token=++epoch;
  try{
   const result=await runtime.captureStreetPostcard(t.spec.id);
   if(token!==epoch||selected()?.spec.id!==t.spec.id)return;
   if(!result?.url){notice('没有拍到海报。等街景加载好，再按一次快门。');return;}
   const record=savePostcard(storage,t.spec.id,result.url,true);
   if(!record)return;
   sync(t.spec.id,record);
   notice('留下了这张老街明信片。回河畔小屋，可以把它挂进相框。');
  }catch{notice('这张没存住，原来的明信片还在。');}
  finally{taking=shot.disabled=false;}
 };
 doc.addEventListener('visibilitychange',()=>{
  if(doc.hidden)epoch++;
 });
 for(const e of ['pointerdown','wheel'])canvas.addEventListener(e,()=>{if(taking)epoch++;},{passive:true});
 doc.defaultView.addEventListener('pagehide',e=>{epoch++;if(e.persisted)return;for(const c of pictures.children)URL.revokeObjectURL(c.dataset.url);});
 return {choices:()=>plan.flatMap(({spec})=>cards.has(spec.id)?[{kind:spec.id,record:cards.get(spec.id)}]:[]),
  refresh(f){
   frame=f;
   const t=selected(f.view);hudValue(shot,'hidden',!t);
   if(t){const label=cards.has(t.spec.id)?'重拍'+t.spec.label:'拍下'+t.spec.label;if(shot.textContent!==label)hudValue(shot,'textContent',label);}
  }};
}
