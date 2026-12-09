import {RIVER_BENCH,atBenchReady,nearRiverBench} from './river-bench.mjs';
import {RIVER_NOTE_KEY,RIVER_NOTE_TEXT,riverNoteChoices,riverNoteEnding,readRiverNote,canReadRiverNote,leaveRiverNote} from './river-note.mjs';

export function mountRiverBench(doc,{runtime,walk,closeRoutes,notice,riverNoteUnlocked,storage=localStorage}){
 const make=(parent,id,label)=>{
  const button=doc.createElement('button');
  Object.assign(button,{type:'button',id,textContent:label,hidden:true});
  doc.querySelector(parent).append(button);return button;
 };
 const route=make('.routeButtons','riverBenchRoute','河畔长椅');
 const action=make('.chapterControls','riverBenchAction','走到长椅旁');
 const readNote=make('.chapterControls','riverNoteAction','看看椅背的纸条');
 const memo=doc.createElement('section');memo.id='riverNoteMemo';memo.hidden=true;
 const title=doc.createElement('h3'),quote=doc.createElement('blockquote'),receipt=doc.createElement('p');
 title.textContent='河畔纸条 · 明天见';quote.textContent='「'+RIVER_NOTE_TEXT+'」';memo.append(title,quote,receipt);
 doc.querySelector('#bookStory').append(memo);
 const card=doc.createElement('dialog');card.id='riverNoteCard';card.setAttribute('aria-label','河畔纸条');
 // Reuse the book palette without a global stylesheet or geometry changes.
 Object.assign(card.style,{maxWidth:'min(380px, 86vw)',background:'#392f30',color:'#fff2d3',border:'1px solid #ba9863',
  borderRadius:'14px',padding:'15px',boxShadow:'0 8px 40px #18151dcc'});
 const heading=doc.createElement('h2'),lines=doc.createElement('p'),buttons=doc.createElement('div');
 heading.textContent='椅背的纸条';lines.textContent='「'+RIVER_NOTE_TEXT+'」';buttons.className='bookNav';
 card.append(heading,lines,buttons);doc.body.append(card);
 let note;
 function restoreNote(){
  try{note=readRiverNote(storage.getItem(RIVER_NOTE_KEY));}catch{note=null;}
  const ending=riverNoteEnding(note?.ending);
  memo.hidden=!ending;receipt.textContent=ending?.memo??'';
  readNote.textContent=ending?'再读那张纸条':'看看椅背的纸条';
 }
 restoreNote();
 doc.defaultView.addEventListener('storage',e=>{if(e.storageArea===storage&&(e.key===RIVER_NOTE_KEY||e.key===null))restoreNote();});
 const button=(label,click)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;b.onclick=click;buttons.append(b);return b;};
 const choose=riverNoteChoices.map(([id,row])=>button(row.label,()=>{
  if(!card.open)return;
  try{
   if(!leaveRiverNote(storage,id,noteScene(runtime.snapshot().player))){
    card.close();restoreNote();notice('现在不能把回应留在长椅上，原来的纸条还在。');return;
   }
   restoreNote();card.close();notice(row.memo+' 纪念册记下了。');
  }catch{card.close();notice('这次没存住，长椅上的纸条没有变。');}
 }));
 button('先关上',()=>card.close());
 let frame=null;
 const listed=()=>frame?.visible&&frame.chapter===4&&frame.status.riverBenchOK&&!doc.hidden;
 const noteScene=(player,status=runtime.status())=>({player,chapter:frame?.chapter,ready:!!status.riverBenchOK,foreground:!doc.hidden,
  seated:status.teaSeat?.site==='river'&&status.teaSeat.kind!=='idle'});
 readNote.onclick=()=>{
  if(readNote.hidden||!listed()||card.open||doc.querySelector('dialog[open]')||
     !canReadRiverNote(riverNoteUnlocked?.(),noteScene(runtime.snapshot().player)))return;
  restoreNote();
  if(!note){notice('读不到上次的记录，先不改动纸条。');return;}
  lines.textContent='「'+RIVER_NOTE_TEXT+'」'+(note.ending?' '+riverNoteEnding(note.ending).memo:'');
  choose.forEach(b=>{b.hidden=!!note.ending;});
  card.showModal();
 };
 const send=(role)=>{
  if(!walk(role,RIVER_BENCH.ready[role].id)){notice('长椅边现在走不过去，先让一步。');return false;}
  closeRoutes();return true;
 };
 route.onclick=()=>{if(listed()&&!route.hidden)send('player');};
 action.onclick=()=>{
  if(!listed()||action.hidden||action.disabled)return;
  const {player,companion}=runtime.snapshot();
  if(!nearRiverBench(player))return;
  if(!atBenchReady(player,'player'))send('player');
  else if(!atBenchReady(companion,'companion')){
   if(companion.target!==null||companion.moving||!nearEnough(companion))return;
   send('companion');
  }else if(!runtime.beginRiverBench())notice('这次还不能坐下。先确认两个人都停稳。');
 };
 const nearEnough=p=>Math.abs(p.y-RIVER_BENCH.floor)<.32&&Math.hypot(p.x-RIVER_BENCH.x,p.z-RIVER_BENCH.z)<8;
 return {refresh(f){
  frame=f;
  const phase=f.status.teaSeat?.site==='river'?f.status.teaSeat.kind:'idle';
  doc.body.dataset.riverBench=phase;
  const {player,companion}=f.view,local=nearRiverBench(player);
  route.hidden=!listed()||phase!=='idle';
  readNote.hidden=route.hidden||!canReadRiverNote(riverNoteUnlocked?.(),noteScene(player,f.status));
  if(card.open&&!canReadRiverNote(riverNoteUnlocked?.(),noteScene(player,f.status)))card.close();
  action.hidden=route.hidden||!local;
  if(action.hidden)return;
  const you=atBenchReady(player,'player'),mate=atBenchReady(companion,'companion');
  action.disabled=player.moving||player.target!==null||you&&(!nearEnough(companion)||companion.moving||companion.target!==null);
  action.textContent=!you?'走到长椅旁':mate?'并排坐下':
   nearEnough(companion)?'手动让同伴到长椅另一侧':'同伴还没走到附近';
 }};
}
