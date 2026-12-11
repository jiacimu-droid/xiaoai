import {BOOKSHOP_NOTE_KEY,bookshopChoices,bookshopEligible,readBookshopNote,changeBookshopNote} from './bookshop-note.mjs';
import {hudValue} from './hud-value.mjs';
import {RETURN_RIVER_KEY,isRiverTurned,returnRiverPorts,returnRiverSolved,readReturnRiver,changeReturnRiver} from './lounge-return-puzzle.mjs';
import {inHomeLounge} from './home-bedroom.mjs';
import {BOOK_PAGES,BOOK_STAND,LOUNGE_BOOK_TITLE,LOUNGE_BOOK_KEY,atLoungeBook,
 readLoungeBook,changeLoungeBook,RIVER_PUZZLE_KEY,RIVER_TILES,readRiverPuzzle,riverSolved,changeRiverPuzzle} from './lounge-book.mjs';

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
 const puzzleMemo=el(doc.querySelector('#bookStory'),'p','loungeRiverMemo','临水客厅 · 拼回了《等灯的人》里的木片河图。');
 const returnMemo=el(doc.querySelector('#bookStory'),'p','loungeReturnMemo','临水客厅 · 沿木片河图从河口找回了山泉。');
 const dialog=el(doc.body,'dialog','loungeBookReader');
 dialog.setAttribute('aria-labelledby','loungeBookTitle');
 const header=el(dialog,'header');
 el(header,'h2','loungeBookTitle',LOUNGE_BOOK_TITLE);
 const close=el(header,'button','loungeBookClose','合上');
 const title=el(dialog,'h3','loungeBookPageTitle'),line=el(dialog,'p','loungeBookText');
 line.setAttribute('aria-live','polite');
 const footer=el(dialog,'footer'),prev=el(footer,'button','loungeBookPrev','上一页'),
  count=el(footer,'span','loungeBookPage'),next=el(footer,'button','loungeBookNext','下一页');
 const openPuzzle=el(footer,'button','loungeRiverOpen','拼木片河图');
 const returnOpen=el(footer,'button','loungeReturnOpen','挑战逆向河图');
 const recommend=el(footer,'section','loungeBookRecommendation');
 recommend.hidden=true;
 el(recommend,'p',null,'给书店留一张荐书卡：你想把这本书推荐给谁？');
 for(const [id,row] of Object.entries(bookshopChoices)){
  const b=el(recommend,'button','bookshopNote-'+id,row.action);
  b.onclick=()=>writeRecommendation(id);
 }
 const puzzle=el(dialog,'section','loungeRiver');
 puzzle.hidden=true;
 const instructions=el(puzzle,'p','loungeRiverHint');
 instructions.setAttribute('aria-live','polite');
 const slots=el(puzzle,'div','loungeRiverSlots'),rack=el(puzzle,'div','loungeRiverRack');
 const turns=el(puzzle,'div','loungeRiverTurns');
 const controls=el(puzzle,'footer'),back=el(controls,'button','loungeRiverBack','回到书页'),
  verify=el(controls,'button','loungeRiverVerify','看河水能否接通');
 el(doc.head,'style',null,`
#loungeBookReader{box-sizing:border-box;inset:auto 12px 12px auto;margin:0;width:min(338px,47vw);max-height:94dvh;padding:13px 14px;border:1px solid #be9f75;border-radius:13px;background:#fff1da;color:#30251c;text-align:left;overflow:auto}
#loungeBookReader::backdrop{background:#211b232a}
body:has(#loungeBookReader[open]) #chromeContent{visibility:hidden}
#loungeBookReader :is(header,footer){display:flex;align-items:center;justify-content:space-between;gap:7px}
#loungeBookReader > footer{flex-wrap:wrap}
#loungeBookReader :is(h2,h3,p){margin:0}#loungeBookReader h2{font-size:19px}#loungeBookReader h3{font-size:13px;margin-top:9px}
#loungeBookReader p{font-size:14px;line-height:1.6;padding:7px 0;min-height:4em}
#loungeBookReader button{min-height:38px;background:#f3dcac;color:#2c2118;border:1px solid #947754;border-radius:8px}
#loungeBookReader button:disabled{opacity:.48}
#loungeBookRecommendation{flex-basis:100%;border-top:1px solid #be9f75;margin-top:3px}#loungeBookRecommendation p{padding:5px 0;min-height:0;font-size:13px}#loungeBookRecommendation button{margin:0 4px 2px 0}
#loungeRiver[hidden],#loungeBookReader [hidden]{display:none}
#loungeRiver #loungeRiverHint{min-height:0;padding:3px 0 6px}
#loungeRiver :is(#loungeRiverSlots,#loungeRiverRack){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:6px 0}
#loungeRiver :is(#loungeRiverSlots,#loungeRiverRack)>button{position:relative;padding:3px;display:grid;place-items:center;min-width:0;line-height:1.05;font-size:12px;background:#f9e8c5}
#loungeRiver #loungeRiverSlots>button{border-style:dashed}
#loungeRiver #loungeRiverSlots>button[data-tile]{border-style:solid}
#loungeRiver button[aria-pressed="true"]{outline:2px solid #25576a;outline-offset:-1px;background:#ddece2}
#loungeRiver svg{display:block;width:100%;height:15px}
#loungeRiverTurns:not([hidden]){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:6px 0}
#loungeRiverTurns button{min-width:0;padding:2px;font-size:11px}
#loungeRiver footer{margin-top:9px}

@media(max-width:490px){#loungeBookReader{width:min(370px,calc(100vw - 24px));}}
 `);
 let record=readLoungeBook(null),inlay=readRiverPuzzle(null),frame=null,route=false,
  puzzling=false,selected=null,puzzleStatus='',advanceReady=false,returnDone=false,pieceTap=null;
 function syncPuzzle(mode='river'){
  try{
   const first=readRiverPuzzle(storage.getItem(RIVER_PUZZLE_KEY));
   const other=readReturnRiver(storage.getItem(RETURN_RIVER_KEY));
   advanceReady=first?.finished===true;returnDone=advanceReady&&other?.finished===true;
   inlay=mode==='return'&&advanceReady?other:mode==='river'?first:null;
  }catch{inlay=null;advanceReady=false;returnDone=false;}
  puzzleMemo.hidden=!advanceReady;returnMemo.hidden=!returnDone;
 }
 function sync(){
  try{record=readLoungeBook(storage.getItem(LOUNGE_BOOK_KEY))??record;}catch{}
  memo.hidden=!record.finished;
 }
 sync();syncPuzzle();opener.hidden=true;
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
  openPuzzle.hidden=!(last&&record.finished);
  recommend.hidden=true;
  if(last&&record.finished&&frame?.chapter===4){
   try{recommend.hidden=!bookshopEligible(storage)||readBookshopNote(storage.getItem(BOOKSHOP_NOTE_KEY))?.stage!=='read';}catch{}
  }
  returnOpen.hidden=!(last&&record.finished&&advanceReady);
  returnOpen.textContent=returnDone?'重看逆向河图':'挑战逆向河图';
 }
 function icon(n,id,state){
  const tile=RIVER_TILES.find(t=>t.id===id);
  if(!tile)return;
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 60 18');svg.setAttribute('aria-hidden','true');
  const line=doc.createElementNS(svg.namespaceURI,'path');
  const [inlet,outlet]=returnRiverPorts(id,isRiverTurned(state,id));
  const y1=9+inlet*5,y2=9+outlet*5;
  line.setAttribute('d',`M 0 ${y1} H 12 L 48 ${y2} H 60`);
  line.setAttribute('fill','none');line.setAttribute('stroke','#38738b');line.setAttribute('stroke-width','3');svg.append(line);n.prepend(svg);
 }
 function puzzleDisplay(){
  const returning=puzzling==='return';
  runtime.selectLoungePiece(selected);
  title.textContent=returning?'夹页 · 逆向河图':'夹页 · 木片河图';
  line.hidden=footer.hidden=true;puzzle.hidden=false;
  instructions.textContent=inlay.finished?
   (returning?'逆向接通了：河口、木桥、山泉。原来那张河图也还在。':'河流从山泉穿过木桥，流到了河口。纪念册已经留档。'):
   puzzleStatus||(returning?'左边从河口出发，接到右边的山泉。放好木片，还可以转半圈，让蓝线接起来。':
    '从左到右接上蓝色水线。可以直接点茶几上的木片和空位，也可以用下方按钮。');
  slots.replaceChildren();rack.replaceChildren();turns.replaceChildren();
  turns.hidden=!returning||inlay.finished||inlay.slots.every(id=>id===null);
  inlay.slots.forEach((id,i)=>{
   const label=RIVER_TILES.find(t=>t.id===id)?.label,turned=isRiverTurned(inlay,id);
   const b=el(slots,'button','loungeRiverSlot'+i,label??'空位 '+(i+1));
   if(id){
    icon(b,id,inlay);b.dataset.tile=id;
    b.setAttribute('aria-label','第'+(i+1)+'格：'+label+(turned?'（已转半圈）':''));
   }
   b.disabled=inlay.finished||(!id&&!selected);
   b.onclick=()=>applyPuzzle(id?'remove':'place',i);
   if(returning&&!inlay.finished){
    const t=el(turns,'button','loungeRiverTurn'+i,'旋转第 '+(i+1)+' 格');
    t.disabled=!id;t.setAttribute('aria-label',id?'旋转第'+(i+1)+'格的'+label+'半圈':'第'+(i+1)+'格未放木片');
    t.onclick=()=>{if(!t.disabled)applyPuzzle('turn',i);};
   }
  });
  for(const id of ['mouth','spring','bridge']){
   const tile=RIVER_TILES.find(t=>t.id===id),placed=inlay.slots.includes(id);
   const b=el(rack,'button','loungeRiverTile-'+id,placed?'已放入':tile.label);
   b.disabled=placed||inlay.finished;
   b.setAttribute('aria-pressed',String(id===selected));
   if(!placed)icon(b,id,inlay);
   b.onclick=()=>chooseTile(id);
  }
  verify.hidden=inlay.finished;verify.disabled=inlay.slots.includes(null);
  puzzleMemo.hidden=!advanceReady;returnMemo.hidden=!returnDone;
 }
 function chooseTile(id){
  if(inlay?.finished||inlay?.slots.includes(id)||!RIVER_TILES.some(t=>t.id===id))return;
  selected=id===selected?null:id;puzzleStatus='';puzzleDisplay();
 }
 function pickPiece(e){
  if(!dialog.open||!puzzling||inlay?.finished||e.target!==dialog)return null;
  const r=dialog.getBoundingClientRect();
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return null;
  if(!validScene(runtime.snapshot(),runtime.status()))return null;
  return runtime.pickLoungePiece(e.clientX,e.clientY);
 }
 const closeEnough=(a,e)=>Math.hypot(e.clientX-a.x,e.clientY-a.y)<=9;
 dialog.addEventListener('pointerdown',e=>{
  pieceTap=null;
  if(!e.isPrimary||e.button!==0)return;
  const hit=pickPiece(e);
  if(hit)pieceTap={hit,mode:puzzling,id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 dialog.addEventListener('pointermove',e=>{
  if(pieceTap&&(pieceTap.id!==e.pointerId||!closeEnough(pieceTap,e)))pieceTap=null;
 });
 dialog.addEventListener('pointercancel',()=>{pieceTap=null;});
 dialog.addEventListener('pointerup',e=>{
  const tap=pieceTap;pieceTap=null;
  if(!tap||tap.id!==e.pointerId||tap.mode!==puzzling||!closeEnough(tap,e))return;
  const hit=pickPiece(e);
  if(!hit||hit.id!==tap.hit.id||hit.slot!==tap.hit.slot)return;
  if(hit.id)chooseTile(hit.id);
  else if(inlay.slots[hit.slot])applyPuzzle('remove',hit.slot);
  else if(selected)applyPuzzle('place',hit.slot);
 });
 function bookMode(){
  syncPuzzle();puzzling=false;selected=null;puzzleStatus='';puzzle.hidden=true;line.hidden=footer.hidden=false;
  if(!runtime.showLoungeBook(record.page)){finish();return;}
  display();
 }
 function applyPuzzle(action,slot){
  const v=runtime.snapshot(),s=runtime.status();
  if(!dialog.open||!puzzling||!validScene(v,s)||!atLoungeBook(v.player)||s.loungeBook!==record.page){finish();return;}
  try{
   const returning=puzzling==='return';
   const solved=returning?returnRiverSolved(inlay):riverSolved(inlay.slots);
   if(action==='finish'&&!solved){
    puzzleStatus=returning?'还没从河口接到山泉。看看哪两块的蓝线没碰上，也可以转半圈。':'水线没接上。点已放好的木片可以拿下来重拼。';
    puzzleDisplay();return;
   }
   const out=(returning?changeReturnRiver:changeRiverPuzzle)(storage,{action,slot,tile:selected,view:v,ready:true});
   if(!out)return;
   inlay=out;selected=null;puzzleStatus='';
   if(out.finished){if(returning)returnDone=true;else advanceReady=true;}
   if(!runtime.showLoungeBook(record.page,inlay)){finish();return;}
   puzzleDisplay();
   if(out.finished)notice(returning?'从河口接回了山泉，逆向河图也已留档。':'木片河图拼好了，已记进纪念册。');
  }catch{notice('木片没存住，保留原来的摆法。');}
 }
 function openInlay(mode){
  const view=runtime.snapshot(),s=runtime.status();
  if(!dialog.open||!record.finished||!validScene(view,s)||!atLoungeBook(view.player)||s.loungeBook!==record.page)return;
  syncPuzzle(mode);
  if(!inlay){notice('没有覆盖原来的木片记录。');return;}
  if(!runtime.showLoungeBook(record.page,inlay))return;
  puzzling=mode;selected=null;puzzleStatus='';puzzleDisplay();
 }
 openPuzzle.onclick=()=>openInlay('river');
 returnOpen.onclick=()=>openInlay('return');
 back.onclick=bookMode;
 verify.onclick=()=>applyPuzzle('finish');
 function open(){
  const v=runtime.snapshot(),s=runtime.status();
  if(dialog.open||!validScene(v,s)||!atLoungeBook(v.player))return;
  sync();syncPuzzle();
  if(!runtime.showLoungeBook(record.page)){notice('茶几前有人，等对方让开一点就能看。');return;}
  puzzling=false;puzzle.hidden=true;line.hidden=footer.hidden=false;display();dialog.showModal();
 }
 function finish(){pieceTap=null;if(dialog.open)dialog.close();runtime.showLoungeBook(null);}
 close.onclick=finish;
 dialog.addEventListener('close',()=>{if(!dialog.open)runtime.showLoungeBook(null);});
 function writeRecommendation(choice){
  if(!dialog.open||recommend.hidden||puzzling)return;
  const view=runtime.snapshot(),status=runtime.status();
  if(!validScene(view,status))return;
  try{
   if(changeBookshopNote(storage,{action:'write',choice,view,status,chapter:frame?.chapter,foreground:true})){
    doc.defaultView.dispatchEvent(new Event('wander-bookshop-note'));
    finish();notice('荐书卡收好了。回暖灯便利店，请店员替你捎给小书店。');
   }else display();
  }catch{notice('荐书卡没能存下，可以再试一次。');}
 }
 function advance(action){
  if(!dialog.open)return;
  const view=runtime.snapshot(),s=runtime.status();
  if(!validScene(view,s)||!atLoungeBook(view.player)||s.loungeBook!==record.page){finish();return;}
  try{
   const out=changeLoungeBook(storage,{action,from:record.page,view,ready:true});
   if(!out){notice('这次没能更新书签。');return;}
   record=out;
   if(action==='finish'){display();if(recommend.hidden)finish();notice('读完了。《'+LOUNGE_BOOK_TITLE+'》已记进纪念册。');return;}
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
  hudValue(opener,'hidden',!valid);hudValue(opener,'disabled',!!p.target||p.moving||dialog.open);
  const label=at?'读《'+LOUNGE_BOOK_TITLE+'》':'到茶几边看书';
  if(opener.textContent!==label)hudValue(opener,'textContent',label);
 },pause(){route=false;finish();}};
}
