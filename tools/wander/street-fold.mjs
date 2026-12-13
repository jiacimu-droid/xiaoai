// A hand-written keepsake found on a walk. No camera, no API call and no
// claim that a resident or the user's actual companion sent anything.
export const FOLD_KEY='wander-three-negatives-v1';
export const FOLD_TITLE='没按快门的三张';
const stops=[
 {id:'vending_wait',x:59.08,y:.1696,z:12.06,chunk:'vending_stop',file:'vending-street',
  name:'银灯街 · 贩卖机',story:'找零口里有一只底片袋。西门写着：「借你三个空画格。相机留在家了，写字也行。」第一格，你想记住什么？',
  choices:[['等一滴水落下来','罐子上的水珠，替整条街倒数。'],['把两盏灯框在一起','一盏灯亮在街上，另一盏亮在玻璃里。']]},
 {id:'east_cedar_player',x:171.38,y:.17,z:36.91,chunk:'east_candidate',file:'arcade-east',
  name:'东口 · 红木长椅',story:'第二格旁边挤着另一行小字：「你每次都构图构得太满啦。留个空位嘛。——岑灯」',
  choices:[['给风留个位置','风来坐过，树影还轻轻晃。'],['留给没下班的人','我往旁边挪了一点。还有一个人的空位。']]},
 {id:'south_rear_court',x:145.5,y:.17,z:79.2,chunk:'south_street',file:'south-street',
  name:'南街 · 后巷',story:'袋底还折着一角。窄巷把脚步送了回来。第三格，要把画面停在哪里？',
  choices:[['停在这一声回响','小巷跟着我走了一小段。'],['转身等一等','身后那个人，不用再赶路了。']]},
];
export function streetFoldPlan(layout,residents){
 if(!Array.isArray(layout?.nodes)||!Array.isArray(layout.chunks)||!Array.isArray(residents)||
    !['ximen','xiaoyan'].every(id=>residents.some(person=>person.id===id)))return null;
 return stops.every(stop=>layout?.nodes?.some(n=>n.id===stop.id&&
   Math.hypot(n.x-stop.x,n.z-stop.z,n.y-stop.y)<.01)&&layout.chunks?.some(c=>
   c.id===stop.chunk&&c.url==='models/'+stop.file+'.glb'))?stops:null;
}

export function readStreetFold(raw){
 if(raw===null)return '';
 if(typeof raw!=='string'||raw.length>128)return null;
 try{
  const record=JSON.parse(raw);
  if(record?.version===1&&typeof record.marks==='string'&&/^[01]{1,3}$/.test(record.marks))return record.marks;
 }catch{}
 return null;
}

export function foldedLines(marks){
 return Array.from(marks,(digit,i)=>stops[i].choices[Number(digit)][1]);
}

export function atFoldStop(marks,{foreground,chapter,status,player,pending}){
 const next=stops[marks?.length];
 return typeof marks==='string'&&!!next&&chapter===4&&foreground===true&&status?.ready===true&&!status.recovering&&
  Array.isArray(status.loaded)&&status.loaded.includes(next.chunk)&&player?.node===next.id&&player.moving===false&&
  player.target===null&&[player.x,player.y,player.z].every(Number.isFinite)&&!pending&&Math.hypot(player.x-next.x,player.z-next.z)<.38&&Math.abs(player.y-next.y)<.15;
}

// Re-read on tap: a stale dialog must not overwrite a different walk, mark
// the same stop twice or consume progress after the player has walked away.
export function foldAtStop(storage,marks,choice,now){
 if((choice!==0&&choice!==1)||!atFoldStop(marks,now))return null;
 if(readStreetFold(storage.getItem(FOLD_KEY))!==marks)return null;
 const next=marks+choice,serialized=JSON.stringify({version:1,marks:next});
 storage.setItem(FOLD_KEY,serialized);
 return storage.getItem(FOLD_KEY)===serialized?next:null;
}

export function mountStreetFold(doc,{layout,residents,runtime,storage,walk,chapter,canPlay,notice}){
 const plan=streetFoldPlan(layout,residents);if(!plan)return null;
 function load(){try{return readStreetFold(storage.getItem(FOLD_KEY));}catch{return null;}}
 function snapshot(){
  const status=runtime.status();
  return {status,player:runtime.snapshot().player,pending:runtime.pendingRoute('player'),
   foreground:!doc.hidden&&canPlay(status),chapter:chapter()};
 }
 function activity(){
  const marks=load();if(marks==null)return null;
  const stop=plan[marks.length];
  return {route:'streetFold',go:'streetFold',title:FOLD_TITLE,group:'故事',
   hint:stop?'按底片袋上的地址走到'+stop.name+'，留下一行字。不拍照，不发给别人。':'把三次停步折在同一只底片袋里。翻开看看最后的落款。',
   status:stop?'已写 '+marks.length+' / 3 格':'三格都在 · 可重读',visited:!stop,
   button:stop?'打开底片袋':'重读三格',ongoing:!!stop&&marks.length>0,walkNode:stop?.id};
 }
 const make=(p,tag,text,action)=>{
  const item=doc.createElement(tag);if(text)item.textContent=text;
  if(action){item.type='button';item.onclick=action;}
  p.append(item);return item;
 };
 const dialog=make(doc.body,'dialog');dialog.id='streetFold';dialog.className='wander-sheet';
 dialog.setAttribute('aria-labelledby','foldTitle');
 make(dialog,'style',`
  #streetFold{width:min(480px,94vw);padding:16px 18px;border-radius:18px}
  #streetFold header{margin-bottom:12px}#streetFold header h2{font-size:21px}
  #streetFold article{background:#3b3345;padding:13px 15px}
  #streetFold article h3{font-size:13px;color:#f8ccac;letter-spacing:.05em}
  #streetFold article p{margin:9px 0 11px;color:#f5ebec}
  #streetFold article button{display:block;width:100%;min-height:42px;margin-top:6px}
  #streetFold article button+button{background:#d6dbec}
  #streetFold section>section{margin:12px 0;padding:2px 18px;background:#181722;border-radius:7px;
    border-left:4px dotted #eacea1;border-right:4px dotted #eacea1}
  #streetFold section>section p{margin:9px 0 11px;line-height:1.55}
  #streetFold section small{color:#b69da7;letter-spacing:.08em}
  #streetFold section strong{font:500 16px/1.55 'Songti SC','Noto Serif CJK SC',serif;color:#fff1d6}
 `);
 const header=make(dialog,'header');make(header,'h2',FOLD_TITLE).id='foldTitle';
 make(header,'button','收好',()=>dialog.close());
 const body=make(dialog,'section');body.setAttribute('aria-live','polite');
 function render(){
  const marks=load();body.replaceChildren();
  if(marks==null){make(body,'p','没有读到底片袋，原来的记录未更改。');return;}
  const stop=plan[marks.length],at=stop&&atFoldStop(marks,snapshot());
  if(stop){
   const card=make(body,'article');
   make(card,'h3','0'+(marks.length+1)+' / 03　'+stop.name);
   if(at){
    make(card,'p',stop.story);
    stop.choices.forEach(([label],index)=>make(card,'button',label,()=>{
     if(!dialog.open)return;
     try{
      if(foldAtStop(storage,marks,index,snapshot())!==null){render();return;}
     }catch{notice('没能保存这一格，请检查本地存储。');return;}
     render();notice('位置或进度变了，请重新确认。');
    }));
   }else{
    make(card,'p',marks?'底片袋上写着下一站的地址。':'西门在银灯街贩卖机留了一只空底片袋。去看看？');
    make(card,'button','走到'+stop.name,()=>{
     if(!dialog.open||doc.hidden||load()!==marks||chapter()!==4){render();return;}
     if(walk({id:stop.id,name:stop.name,fold:marks}))dialog.close();
     else notice('还不能出发，先回到可以走动的街景。');
    });
   }
  }
  if(marks){
   const keepsake=make(body,'section');
   foldedLines(marks).forEach((line,i)=>{
    const frame=make(keepsake,'p');
    make(frame,'small','0'+(i+1)+'　'+plan[i].name);make(frame,'br');make(frame,'strong',line);
   });
   if(!stop){
    const note=make(body,'article');
    make(note,'h3','翻到背面 · 西门的字');
    make(note,'p',marks[1]==='1'?'「我后来跟她说，长椅那张留了空位。她说，傻不傻，那是给你坐的。」':'「等风坐过才收工？好。以前我总催她快点。今天我们在长椅上，等到了第二阵风。」');
   }
  }
  dialog.scrollTop=0;
 }
 function open(){
  if(doc.hidden||chapter()!==4||doc.querySelector('dialog[open]'))return;
  render();dialog.showModal();
 }
 return {activity,open,arrive(place){
  if(typeof place?.fold!=='string'||plan[place.fold.length]?.id!==place.id||load()!==place.fold)return;
  if(atFoldStop(place.fold,snapshot()))open();
  else notice('到站了。可以从「玩什么 → 故事」打开底片袋。');
 }};
}
