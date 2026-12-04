import {SOUTH_LIGHT_SAVE,SOUTH_ORDER,SOUTH_WIRING,southParked,southReady,readSouth,createSouthLights} from './south-lights.mjs';

const $=s=>document.querySelector(s);
const names=['一号灯','二号灯','三号灯'];
const circuits=['A','B','C'];
const pin=q=>({node:q.node,x:Math.round(q.x*100)/100,z:Math.round(q.z*100)/100});
export function mountSouthStreet({plan,runtime,read,unlocked,select,native,session,voice,roleNotice,beforeWalk,hideRoutes,openBook}){
 if(!plan?.entry||!plan.returnPartner||plan.lamps.length!==3||plan.panels.length!==2)return null;
 const make=(tag,text,id,append)=>{const q=document.createElement(tag);if(text)q.textContent=text;if(id)q.id=id;if(append)append.append(q);return q;};
 const button=(id,text,append)=>{const b=make('button',text,id,append);b.type='button';return b;};
 const style=make('style',null,null,document.head);
 style.textContent=`
 #southDeck{position:fixed;z-index:7;left:50%;bottom:max(9px,env(safe-area-inset-bottom));transform:translateX(-50%);
 width:min(528px,calc(100vw - 36px));background:#162729ed;color:#fff1d6;border:1px solid #b79c69;border-radius:13px;padding:8px 11px;
 box-shadow:0 7px 26px #17211d8c;}
 #southDeck p{margin:1px 0 5px;font-size:13px;line-height:1.32}
 #southDeck button{height:auto;min-height:38px;padding:4px 8px;border-color:#b79c697b;background:#283f42;color:#fff1d6}
 #southDeck button[aria-pressed=true]{background:#f1cd94;color:#19282a}
 #southDeck .southRow{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:4px 0}
 #southDeck .southRow span{width:68px;font-size:12px}
 #southDeck .southLegend{color:#d9c5a1}
 #southDeck .southStations{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
 #southDeck .southStations .southRow{margin:1px 0}
 #southDeck .southStations .southRow span{width:64px}
 #southDeck[data-finished=true] .southStations{display:none}
 body[data-south-panel=open] .primary,body[data-south-panel=open] .top h1,
 body[data-south-panel=open] #goal,body[data-south-panel=open] #status{display:none}
 body[data-south-panel=open] .top:not(:has(#roleSpeech:not([hidden]),#listenRole:not([hidden]),#fault:not([hidden]))){visibility:hidden}
 @media(max-height:360px){#southDeck{padding:5px 8px}#southDeck .southRow{margin:2px 0}#southDeck button{min-height:34px}#southDeck p{font-size:12px;margin:0 0 3px}}
 body[data-south-panel=open] #stick{visibility:hidden}
 `;
 const route=button('southRoute','南街灯町',$('#routes .routeButtons'));
 const bar=$('.chapterControls');
 const escort=button('southEscort','请同行者到接线台',bar);
 const start=button('southStart','一起点灯',bar);
 const back=button('southReturn','返回东广场',bar);
 const panel=make('section',null,'southDeck',$('#chromeContent'));
 panel.hidden=true;panel.setAttribute('aria-label','南街灯町控制台');
 const title=make('p',null,'southStatus',panel);title.setAttribute('aria-live','polite');
 const guide=make('p','灯序 2 → 1 → 3 ｜ 接线图 A 接 3、B 接 1、C 接 2','southGuide',panel);guide.className='southLegend';
 const stations=make('div',null,null,panel);stations.className='southStations';
 const lanternRow=make('div',null,null,stations),wireRow=make('div',null,null,stations),more=make('div',null,null,panel);
 for(const row of [lanternRow,wireRow,more])row.className='southRow';
 make('span','你的选灯台',null,lanternRow);make('span','同行者接线',null,wireRow);
 const keys=names.map((n,i)=>button('southLamp'+i,n,lanternRow));
 const wires=circuits.map((n,i)=>button('southWire'+i,'回路 '+n,wireRow));
 const ask=button('southAsk','问同行者要不要接线',wireRow);
 const focus=button('southFocus','正对灯墙',more);
 const next=button('southNext','下一步',more);
 const local=button('southPractice','改为手动合作',more);
 const leave=button('southLeave','暂时离开',more);
 const memo=make('p','南街灯町 · 你们接通三盏路灯，给晚归的人照出了一段路。','bookSouthLights',$('#bookStory'));
 const memory=button('southMemory','记进同行者的共同经历',$('#bookStory'));
 const memoryStatus=make('p',null,'southMemoryStatus',$('#bookStory'));memoryStatus.setAttribute('role','status');
 memory.hidden=true;memoryStatus.hidden=true;
 memo.hidden=true;
 let saved=readSouth(null);
 try{saved=readSouth(localStorage.getItem(SOUTH_LIGHT_SAVE));}catch{}
 let game=null,open=false,generation=0,pending=null,manual=false,intent=false,returning=false,memoText='';
 let roleMoves=[],earnedRole=null,writing=false,memorySaved=false,memError='';
 memory.onclick=async()=>{
  const proof=earnedRole;
  if(!proof||proof.role!==select.value||writing||memorySaved||document.hidden)return;
  writing=true;memError='';writeMemo();
  try{const r=await native.call({type:'remember',event:'south-lights',role:proof.role,session,receipt:proof.token});
    if(earnedRole===proof){if(r.saved===true)memorySaved=true;else memError='同行者的记忆没有保存。';}}
  catch(e){if(earnedRole===proof)memError=e.message;}
  finally{writing=false;writeMemo();}
 };
 const canPlay=(p=read())=>{
  const st=runtime.status();
  return p.stage===2&&p.side?.index===4&&!document.hidden&&southReady(plan,p.view,{...st,fixtures:st.southFixtures,unlocked:unlocked()});
 };
 const close=(discard=false)=>{
  open=false;generation++;pending=null;runtime.lookSouth(false);voice.clear();
  if(game){if(discard){game=null;roleMoves=[];}else game.cancelPending();}
 };
 function go(who,dest){
  if(!unlocked()||!dest)return;
  beforeWalk();if(runtime.command(who,{type:'move',node:dest.id})){hideRoutes();}else roleNotice('暂时走不过去，先在空处等一等。');
  refresh();
 }
 route.onclick=()=>{
  if(!unlocked())return;
  close(true);intent=true;returning=false;
  runtime.command('companion',{type:'wait'});go('player',plan.left);
 };
 escort.onclick=()=>{if(!southParked(read().view.player,plan.left))return;go('companion',plan.right);};
 back.onclick=()=>{
  close(true);intent=true;
  if(returning&&southParked(read().view.player,plan.entry)){go('companion',plan.returnPartner);return;}
  returning=true;runtime.command('companion',{type:'wait'});go('player',plan.entry);
 };
 start.onclick=()=>{
  if(!canPlay())return;
  if(saved.mask===7){
   openBook();return;
  }
  game??=createSouthLights(canPlay);game.readyAgain();manual=!select.value||manual;open=true;runtime.lookSouth(true);refresh();
 };
 focus.onclick=()=>{if(open&&canPlay())runtime.lookSouth(!runtime.status().southFocus);refresh();};
 leave.onclick=()=>{close();refresh();};
 local.onclick=()=>{generation++;pending=null;roleMoves=[];voice.clear();manual=true;refresh();};
 for(let i=0;i<3;i++){
  keys[i].onclick=()=>{if(open&&game?.press('lantern',i))refresh();};
  wires[i].onclick=()=>{if(manual&&open&&game?.press('circuit',i))refresh();};
 }
 ask.onclick=async()=>{
  const turn=game?.snapshot(),role=select.value;
  if(!open||manual||pending||!role||!turn||turn.left===null||turn.right!==null||turn.message||turn.done||!canPlay())return;
  const p=read(),ticket={game,stage:turn.stage,turn:turn.turn,role,generation};pending=ticket;
  voice.clear();refresh();
  const still=()=>ticket===pending&&ticket.game===game&&open&&!manual&&role===select.value&&
      generation===ticket.generation&&game?.snapshot().turn===ticket.turn&&canPlay();
  try{
   const data=await native.call({type:'choose',interaction:'southlights',role,session,stage:p.stage,chapter:p.side.index,voiceForeground:true,
    player:pin(p.view.player),companion:pin(p.view.companion),
    south:{step:turn.stage+1,mask:turn.mask,selected:turn.left},
    options:[{id:'wait',label:'这次先不接'},...circuits.map((n,i)=>({id:'south'+i,label:'回路 '+n+' · 接 '+names[SOUTH_WIRING[i]]}))]});
   if(!still())return;
   const words=typeof data.speech==='string'?data.speech.trim().slice(0,130):'';
   if(data.actionId==='wait'){
    roleNotice(words||'同行者想先在这儿等一等。');
    if(words)voice.offer(role,data.voiceReceipt);
   }else if(/^south[0-2]$/.test(data.actionId)&&game.press('circuit',Number(data.actionId.at(-1)),turn.turn)){
    if(game.snapshot().stage===turn.stage+1)roleMoves.push({role,stage:turn.stage,token:typeof data.receipt==='string'?data.receipt:null});
    if(words){roleNotice(words);voice.offer(role,data.voiceReceipt);}
   }else roleNotice('这次接线请求没生效，灯没有因此点亮。');
  }catch(e){if(still())roleNotice(e.message);}
  finally{if(pending===ticket)pending=null;refresh();}
 };
 next.onclick=()=>{
  if(!open||!game||!canPlay())return;
  if(game.snapshot().done){
   try{
    const receipt=game.receipt(localStorage,saved);
    if(receipt){
      saved=receipt;
      const role=select.value,last=roleMoves.at(-1);
      if(role&&last?.token&&roleMoves.length===3&&roleMoves.every((m,i)=>m.role===role&&m.stage===i)){
       earnedRole={role,token:last.token};memorySaved=false;memError='';
      }
      close(true);manual=false;writeMemo();openBook('南街灯町');
    }
   }catch{roleNotice('三盏灯已经点好，纪念册还没存下。可以再按一次保存。');}
  }else game.next();
  refresh();
 };
 function writeMemo(){
  memo.hidden=saved.mask!==7;
  const offered=!!earnedRole&&earnedRole.role===select.value&&!memo.hidden;
  memory.hidden=!offered||memorySaved;memory.disabled=writing;
  memoryStatus.hidden=!offered||!writing&&!memorySaved&&!memError;
  const msg=writing?'正在写入这位同行者的经历…':memorySaved?'已写入同行者的共同经历。':memError;
  if(memoryStatus.textContent!==msg)memoryStatus.textContent=msg;
 }
 function refresh(p=read()){
  const now=canPlay(p);
  if(open&&!now)close();
  const s=game?.snapshot(),unlockedHere=unlocked(),near=Math.hypot(p.view.player.x-plan.left.x,p.view.player.z-plan.left.z)<7.8;
  route.hidden=!unlockedHere;
  start.hidden=!now||open;
  start.textContent=saved.mask===7?'翻看南街纪念册':s?.paused?'继续点灯':'一起点灯';
  escort.hidden=!unlockedHere||!southParked(p.view.player,plan.left)||southParked(p.view.companion,plan.right)||open||returning;
  back.hidden=!unlockedHere||open||!near&&!(returning&&southParked(p.view.player,plan.entry)&&!southParked(p.view.companion,plan.returnPartner));
  back.textContent=returning&&southParked(p.view.player,plan.entry)?'请同行者回来':'返回东广场';
  if(!intent&&s?.paused&&now)intent=true;
  if(!open&&intent&&near&&!returning&&p.view.player.target===null&&!southParked(p.view.player,plan.left)&&p.view.player.moving===false)start.title='先走到灯墙前的两个站位。';
  else start.removeAttribute('title');
  panel.hidden=!open;
  document.body.dataset.southPanel=open?'open':'closed';
  document.body.dataset.southAt=now?'ready':southParked(p.view.player,plan.left)?'player':p.view.player.target===plan.left.id?'walking':'away';
  const nMask=saved.mask||s?.mask||0;
  document.body.dataset.southMask=String(nMask);
  runtime.southLights(nMask);
  writeMemo();
  if(!open||!s)return;
  const line=s.done?'三盏灯都接通了，写一页纪念册吧。':s.message==='retry'?'这次没接亮。看看灯序和接线牌，可以重接。':
      s.message==='lit'?'这盏亮了。':'第 '+(s.stage+1)+' 盏：'+names[SOUTH_ORDER[s.stage]]+(pending?' · 等同行者选择':'');
  if(memoText!==line){title.textContent=line;memoText=line;}
  guide.hidden=s.done;panel.dataset.finished=String(s.done);
  next.hidden=!s.message;
  next.textContent=s.done?'保存南街这一页':s.message==='retry'?'重新接线':'去接下一盏';
  local.hidden=manual||s.done||s.right!==null;
  ask.hidden=manual||s.done;
  ask.disabled=!!pending||s.left===null||s.right!==null||!!s.message;
  focus.textContent=runtime.status().southFocus?'返回走路视角':'正对灯墙';
  keys.forEach((b,i)=>{b.disabled=s.done||s.left!==null||!!s.message;b.setAttribute('aria-pressed',String(s.left===i));});
  wires.forEach((b,i)=>{b.hidden=!manual;b.disabled=s.done||s.left===null||s.right!==null||!!s.message;b.setAttribute('aria-pressed',String(s.right===i));});
 }
 writeMemo();
 return {refresh,interrupt(){close(true);manual=false;earnedRole=null;writeMemo();},isOpen:()=>open,hasSaved:()=>saved.mask===7};
}

