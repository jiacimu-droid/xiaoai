import {inHomeLounge} from './home-bedroom.mjs';
import {BOOK_PAGES,BOOK_STAND,LOUNGE_BOOK_TITLE,LOUNGE_BOOK_KEY,atLoungeBook,
 readLoungeBook,changeLoungeBook} from './lounge-book.mjs';

export function mountLoungeBook(doc,{runtime,go,notice,storage}){
 if(!runtime.status().bedroomReady)return null;
 const el=(parent,tag,id,text)=>{
  const n=doc.createElement(tag);
  if(id)n.id=id;
  if(text)n.textContent=text;
  if(tag==='button')n.type='button';
  parent.append(n);return n;
 };
 const opener=el(doc.querySelector('.chapterControls'),'button','loungeBookOpen','翻开茶几上的书');
 const memo=el(doc.querySelector('#bookStory'),'p','loungeBookMemo','临水客厅 · 读完了《等灯的人》。');
 const dialog=el(doc.body,'dialog','loungeBookReader');
 dialog.setAttribute('aria-labelledby','loungeBookTitle');
 const header=el(dialog,'header');
 el(header,'h2','loungeBookTitle',LOUNGE_BOOK_TITLE);
 const close=el(header,'button','loungeBookClose','合上');
 const title=el(dialog,'h3','loungeBookPageTitle'),line=el(dialog,'p','loungeBookText');
 line.setAttribute('aria-live','polite');
 const footer=el(dialog,'footer'),prev=el(footer,'button','loungeBookPrev','上一页'),
  count=el(footer,'span','loungeBookPage'),next=el(footer,'button','loungeBookNext','下一页');
 el(doc.head,'style',null,`
#loungeBookReader{box-sizing:border-box;inset:auto 12px 12px auto;margin:0;width:min(338px,47vw);max-height:94dvh;padding:13px 14px;border:1px solid #be9f75;border-radius:13px;background:#fff1da;color:#30251c;text-align:left;overflow:auto}
#loungeBookReader::backdrop{background:#211b232a}
body:has(#loungeBookReader[open]) #chromeContent{visibility:hidden}
#loungeBookReader :is(header,footer){display:flex;align-items:center;justify-content:space-between;gap:7px}
#loungeBookReader :is(h2,h3,p){margin:0}#loungeBookReader h2{font-size:19px}#loungeBookReader h3{font-size:13px;margin-top:9px}
#loungeBookReader p{font-size:14px;line-height:1.6;padding:7px 0;min-height:4em}
#loungeBookReader button{min-height:38px;background:#f3dcac;color:#2c2118;border:1px solid #947754;border-radius:8px}
#loungeBookReader button:disabled{opacity:.48}
@media(max-width:490px){#loungeBookReader{width:min(370px,calc(100vw - 24px));}}
 `);
 let record=readLoungeBook(null),frame=null,route=false;
 function sync(){
  try{record=readLoungeBook(storage.getItem(LOUNGE_BOOK_KEY))??record;}catch{}
  memo.hidden=!record.finished;
 }
 sync();opener.hidden=true;
 const validScene=(view,s)=>!!frame?.visible&&!doc.hidden&&s.ready&&s.bedroomReady&&!s.recovering&&
  s.teaSeat?.kind==='idle'&&!s.restBusy?.player&&inHomeLounge(view.player)&&
  !doc.querySelector('dialog[open]:not(#loungeBookReader)');
 function display(){
  const p=BOOK_PAGES[record.page],last=record.page===BOOK_PAGES.length-1;
  title.textContent=p.title;line.textContent=p.text;
  count.textContent=(record.page+1)+' / '+BOOK_PAGES.length;
  prev.disabled=record.page===0;
  next.textContent=last?(record.finished?'合上书':'收进纪念册'):'下一页';
  memo.hidden=!record.finished;
 }
 function open(){
  const v=runtime.snapshot(),s=runtime.status();
  if(dialog.open||!validScene(v,s)||!atLoungeBook(v.player))return;
  sync();
  if(!runtime.showLoungeBook(record.page)){notice('茶几前有人，等对方让开一点就能看。');return;}
  display();dialog.showModal();
 }
 function finish(){if(dialog.open)dialog.close();runtime.showLoungeBook(null);}
 close.onclick=finish;
 dialog.addEventListener('close',()=>{if(!dialog.open)runtime.showLoungeBook(null);});
 function advance(action){
  if(!dialog.open)return;
  const view=runtime.snapshot(),s=runtime.status();
  if(!validScene(view,s)||!atLoungeBook(view.player)||s.loungeBook!==record.page){finish();return;}
  try{
   const out=changeLoungeBook(storage,{action,from:record.page,view,ready:true});
   if(!out){notice('这次没能更新书签。');return;}
   record=out;
   if(action==='finish'){display();finish();notice('读完了。《'+LOUNGE_BOOK_TITLE+'》已记进纪念册。');return;}
   if(!runtime.showLoungeBook(out.page)){finish();return;}
   display();
  }catch{notice('书签没存住，仍在这一页。');}
 }
 prev.onclick=()=>{if(!prev.disabled)advance('prev');};
 next.onclick=()=>record.page<BOOK_PAGES.length-1?advance('next'):record.finished?finish():advance('finish');
 opener.onclick=()=>{
  const view=runtime.snapshot(),s=runtime.status();
  if(opener.hidden||opener.disabled||!validScene(view,s)||dialog.open)return;
  if(atLoungeBook(view.player))open();else route=go('player',BOOK_STAND);
 };
 return {refresh(nextFrame){
  frame=nextFrame;
  const {view,status:s}=frame,p=view.player,valid=validScene(view,s),at=atLoungeBook(p);
  if(!valid){route=false;if(dialog.open)finish();}
  else if(route&&at){route=false;open();}
  else if(route&&p.target!==BOOK_STAND.id&&!(p.target===null&&p.moving&&Math.hypot(p.x-BOOK_STAND.x,p.z-BOOK_STAND.z)<.055))route=false;
  if(dialog.open&&(!at||runtime.status().loungeBook===null))finish();
  opener.hidden=!valid;opener.disabled=!!p.target||p.moving||dialog.open;
  const label=at?'读《'+LOUNGE_BOOK_TITLE+'》':'到茶几边看书';
  if(opener.textContent!==label)opener.textContent=label;
 },pause(){route=false;finish();}};
}
