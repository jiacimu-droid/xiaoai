import {hudValue} from './hud-value.mjs';
import {HOME_VINYL_KEY,homeVinylAction,readHomeVinyl,homeVinylRoom,vinylHomeHeard,vinylRoomsReturned} from './home-vinyl.mjs';
import {RECORD,RECORD_KEY,RECORD_TRACKS,atRecordDeck,atRecordGuest,inRecordShop,readRecord,recordBit,recordExitStep,saveRecord,saveSoloRecord} from './record-shop.mjs';
import {readRecordRhythm,RECORD_BEATS,RECORD_RHYTHM_KEY,saveRecordRhythm} from './record-rhythm.mjs';
import {BLIND_KEY,BLIND_LENGTH,readBlind,recordBlind} from './record-blind.mjs';
import {RECORD_INVITATION,canInviteRecord,currentRecordInvitation,recordInvitationProgress} from './record-invite.mjs';

export function mountRecordShop(doc,{runtime,walk,pauseOthers,notice,clearNotice=()=>{},rolePort,closingSong,returnForClosingSong,storage=localStorage,now=()=>performance.now()}){
 if(!runtime.status().recordShopReady)return null;
 const make=(s,id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.textContent=title;b.hidden=true;
  doc.querySelector(s).append(b);return b;
 };
 const q=RECORD.points,deck='.chapterControls',route=make('.routeButtons','recordShopRoute','河畔唱片铺'),
  approach=make(deck,'recordAtDeck','走到唱机旁'),guest=make(deck,'recordGuest','请同伴到试听位'),
  cancel=make(deck,'recordInviteStop','取消这次邀请'),
  glow=make(deck,'recordGlow','试听《河面微光》'),train=make(deck,'recordTrain','试听《末班之前》'),
  toggle=make(deck,'recordRhythmMode','切到听歌打拍子'),tap=make('#chromeContent','recordBeatTap','敲拍'),
  stop=make(deck,'recordStop','抬起唱针'),borrow=make(deck,'recordLoan','借回小屋听'),
  borrowOther=make(deck,'recordLoanOther','借另一张唱片'),giveBack=make(deck,'recordLoanReturn','归还唱片和唱机'),
  leave=make(deck,'recordLeave','走回河畔步道'),closingReturn=make(deck,'closingSongReturn','回去告诉西门');
 const soloTracks=Object.entries(RECORD_TRACKS).map(([id,t])=>[id,make(deck,'recordSolo'+id,'自己听《'+t.name+'》')]);
 const soloEntry=doc.createElement('p');soloEntry.id='recordSoloMemo';soloEntry.hidden=true;
 doc.querySelector('#bookStory').prepend(soloEntry);
 const blindStart=make(deck,'recordBlind','蒙住标签猜唱片'),
  blindCancel=make(deck,'recordBlindStop','结束盲听'),
  guesses=Object.entries(RECORD_TRACKS).map(([id,t])=>[id,make(deck,'recordGuess'+id,'《'+t.name+'》')]);
 let blind=null,blindBest=null;
 try{blindBest=readBlind(storage.getItem(BLIND_KEY));}catch{}
 // Keep the input off the wrapping action row. Hiding the playback choices
 // must not slide a stop button underneath a finger aimed at the beat pad.
 if(tap.style)Object.assign(tap.style,{position:'absolute',right:'calc(var(--right) + 70px)',
  bottom:'calc(var(--bottom) + clamp(78px, 28dvh, 126px))',zIndex:'3',
  minWidth:'112px',minHeight:'46px',touchAction:'manipulation',userSelect:'none'});
 const entry=doc.createElement('p'),loanNote=doc.createElement('p'),loanAlbum=doc.createElement('section');
 loanNote.id='recordLoanMemo';loanAlbum.id='recordLoanAlbum';
 doc.querySelector('#bookStory').prepend(entry,loanNote,loanAlbum);
 const loanStyles=doc.createElement('style');loanStyles.textContent=`
#recordLoanAlbum:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
#recordLoanAlbum h3{grid-column:1/-1;margin:0 0 2px;font-size:15px}
#recordLoanAlbum div{border-radius:8px;padding:8px;background:#fff3da;color:#392a22;border-left:4px solid var(--record-ink)}
#bookStory #recordLoanAlbum p{margin:2px 0 0;font-size:12px;line-height:1.45;color:#654b3d}
 `;doc.head.append(loanStyles);
 const songNote=closingSong?doc.createElement('p'):null;
 if(songNote){songNote.id='closingSongMemo';doc.querySelector('#bookStory').prepend(songNote);}
 const syncSong=()=>{if(songNote){const memo=closingSong.memo();songNote.hidden=!memo;songNote.textContent=memo?'打烊前的最后一首歌 · '+memo:'';}};
 closingSong?.watch(syncSong);syncSong();
 let rhythmMode=false,round=null,beatFrame=null,best=readRecordRhythm(null);
 let loan=readHomeVinyl(null);
 let atCounter=false;
 let view=null,record=readRecord(null),focus=false,goal=null,marker=null,exitPlan=null,invite=null,routeCache=null;
 try{record=readRecord(storage.getItem(RECORD_KEY));best=readRecordRhythm(storage.getItem(RECORD_RHYTHM_KEY));loan=readHomeVinyl(storage.getItem(HOME_VINYL_KEY));}catch{}
 const blindMemo=doc.createElement('p');blindMemo.id='recordBlindMemo';doc.querySelector('#bookStory').prepend(blindMemo);
 function syncBlindMemo(){
  blindMemo.hidden=!blindBest?.plays;
  blindMemo.textContent=blindBest?.plays?'唱片盲听 · 最好猜中 '+blindBest.best+'/'+BLIND_LENGTH+' 段。':'';
 }
 syncBlindMemo();
 const rooms={study:'书房',lounge:'客厅'};
 function syncLoan(){
  loanNote.hidden=!loan.track;
  const visits=Object.keys(rooms).filter(room=>vinylHomeHeard(loan,room)).map(room=>rooms[room]);
  loanNote.textContent=loan.track?'唱片借用 · 《'+RECORD_TRACKS[loan.track].name+'》'+
   (loan.place==='desk'?'和唱机在'+rooms[homeVinylRoom(loan)]+'。归还前先收进借用箱。':'和唱机已收进借用箱。到唱片铺柜台可归还。')+
   (visits.length?'这次在'+visits.join('、')+'听完了，归还时会留档。':'在家听完再归还，就会在手札里留下一笔。'):'';
  loanAlbum.hidden=!loan.returned;
  loanAlbum.replaceChildren();
  if(!loan.returned)return;
  const title=doc.createElement('h3');title.textContent='河畔唱片铺 · 借唱手札';loanAlbum.append(title);
  for(const [id,track] of Object.entries(RECORD_TRACKS)){
   const saved=vinylRoomsReturned(loan,id),ticket=doc.createElement('div');
   const name=doc.createElement('strong'),stamp=doc.createElement('p');
   name.textContent='《'+track.name+'》';
   stamp.textContent=saved.length?'已归还 · 曾在'+saved.map(room=>rooms[room]).join('、')+'听完':'还没有借回家听完的记录';
   ticket.style.setProperty('--record-ink','#'+track.color.toString(16).padStart(6,'0'));
   ticket.dataset.track=id;
   ticket.append(name,stamp);loanAlbum.append(ticket);
  }
 }
 function sync(){
  syncLoan();runtime.setLastRecord(record.last);
  soloEntry.hidden=!record.solo;
  soloEntry.textContent=record.solo?'河畔唱片铺 · 自己听过：'+Object.entries(RECORD_TRACKS)
    .filter(([id])=>record.solo&recordBit(id)).map(([,t])=>'《'+t.name+'》').join('、')+'。':'';
  entry.hidden=!record.heard;
  entry.textContent='河畔唱片铺 · 一起听过：'+Object.entries(RECORD_TRACKS)
    .filter(([id])=>record.heard&recordBit(id)).map(([,t])=>'《'+t.name+'》').join('、')+'。';
  const scores=Object.entries(RECORD_TRACKS).filter(([id])=>best[id]>0).map(([id,t])=>t.name+' '+best[id]+'/'+RECORD_BEATS);
  if(scores.length){entry.hidden=false;entry.textContent=(record.heard?entry.textContent+' ': '河畔唱片铺 · ')+ '打拍子纪录：'+scores.join('、')+'。';}
 }
 sync();
 doc.defaultView.addEventListener('wander-vinyl-changed',()=>{
  try{loan=readHomeVinyl(storage.getItem(HOME_VINYL_KEY));syncLoan();}catch{}
 });
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea!==storage)return;
  if(e.key===HOME_VINYL_KEY){loan=readHomeVinyl(e.newValue);syncLoan();}
  if(e.key===RECORD_KEY){record=readRecord(e.newValue);sync();}
  if(e.key===RECORD_RHYTHM_KEY){best=readRecordRhythm(e.newValue);sync();}
 });
 const foreground=()=>view?.visible&&view.chapter===4&&!view.blocked&&!doc.hidden&&!runtime.status().recovering;
 const allowed=b=>foreground()&&!b.hidden&&!b.disabled;
 const alternate=()=>Object.keys(RECORD_TRACKS).find(id=>id!==record.last&&(record.heard&recordBit(id)));
 function changeLoan(button,action,track){
  if(!allowed(button)||doc.querySelector('dialog[open]')||runtime.status().recordSound?.busy||exitPlan)return;
  try{
   const next=homeVinylAction({storage,view:runtime.snapshot(),action,track,
    ready:runtime.homeVinylStatus?.().ready===true,active:foreground()});
   if(!next)return;
   const heardAtHome=loan.homeHeard>0;
   loan=next;syncLoan();
   borrow.hidden=borrowOther.hidden=giveBack.hidden=true;
   notice(action==='return'?(heardAtHome?'唱片和唱机都还回来了。这次在家听完的记录已存进「借唱手札」。':
    '唱片和唱机都还回来了。在家听完再归还，就可以在手札里留下一笔。'):
    '借到《'+RECORD_TRACKS[next.track].name+'》和袖珍唱机。在小屋的书桌或茶几上摆好，听完再归还。');
  }catch{notice('这次没有存住，唱片还是留在原处。');}
 }
 borrow.onclick=()=>changeLoan(borrow,'take',record.last);
 borrowOther.onclick=()=>changeLoan(borrowOther,'take',alternate());
 giveBack.onclick=()=>changeLoan(giveBack,'return',loan.track);
 closingReturn.onclick=()=>{
  if(!allowed(closingReturn)||closingSong?.state().heard!==3||closingSong.state().stage!=='asked'||
     !inRecordShop(runtime.snapshot().player)||doc.querySelector('dialog[open]')||runtime.status().recordSound?.busy)return;
  returnForClosingSong?.();
 };
 const go=(role,p)=>{if(walk(role,p.id))return true;notice('前面有点挤，留出门口再走。');return false;};
 route.onclick=()=>{if(allowed(route)){pauseOthers();focus=true;go('player',q.foyer);}};
 approach.onclick=()=>{if(allowed(approach))go('player',q.deck);};
 function showBeat(beat){
  tap.hidden=!beat;
  if(!beat)return;
  const tapText=beat.open?'现在敲！':'敲拍 '+beat.count+'/'+RECORD_BEATS;
  if(tap.textContent!==tapText)tap.textContent=tapText;
  if(tap.style&&tap.dataset.cue!==String(beat.open)){
   tap.dataset.cue=String(beat.open);tap.style.backgroundColor=beat.open?'#f9e0ac':'';tap.style.color=beat.open?'#2e261c':'';
  }
 }
 function cancelBeatFrame(){
  if(beatFrame!==null)doc.defaultView.cancelAnimationFrame(beatFrame);
  beatFrame=null;showBeat(null);
 }
 function animateBeat(attempt){
  if(!doc.defaultView.requestAnimationFrame||!runtime.recordBeatCue)return;
  function draw(){
   beatFrame=null;
   if(round!==attempt||!foreground()||attempt.role!==(rolePort?.role()||null)){showBeat(null);return;}
   // The general HUD updates four times per second. Only the rhythm tap
   // needs frame timing; drive it from the exact clock used to score taps.
   const beat=runtime.recordBeatCue();
   showBeat(beat);
   if(beat)beatFrame=doc.defaultView.requestAnimationFrame(draw);
  }
  draw();
 }
 function stopPlayback(){round=null;cancelBeatFrame();runtime.stopRecord();}
 function clearInvite(message){
  const old=invite;invite=null;
  if(old?.phase==='walking'&&runtime.snapshot().companion.target===q.guest.id)
   runtime.command('companion',{type:'halt'});
  if(old?.phase==='accepted')stopPlayback();
  if(message)notice(message);
 }
 const roleHere=turn=>invite===turn&&foreground()&&rolePort?.role()===turn.role;
 function guestMeters(v,force=false){
  const {player:p,companion:c}=v;
  // The path solver should not run once per render on a stationary phone.
  const same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y&&a.z===b.z&&a.node===b.node&&a.target===b.target&&a.moving===b.moving;
  if(!force&&same(p,routeCache?.player)&&same(c,routeCache?.companion))return routeCache.meters;
  const meters=runtime.routeMeters('companion',q.guest.id);
  routeCache={player:p,companion:c,meters};return meters;
 }
 cancel.onclick=()=>{if(allowed(cancel))clearInvite('这次先不约，一会儿还能再问。');};
 guest.onclick=async()=>{
  if(!allowed(guest)||invite)return;
  const role=rolePort?.role();
  if(!role){go('companion',q.guest);return;}
  const origin=runtime.snapshot();
  if(!rolePort.available()||!canInviteRecord(origin,guestMeters(origin,true)))return;
  const turn={phase:'asking',role,origin};
  invite=turn;notice('等同伴决定想不想进来一起听。');
  try{
   const reply=await rolePort.ask(role,origin,RECORD_INVITATION);
   if(!roleHere(turn))return;
   const current=runtime.snapshot();
   if(!currentRecordInvitation(origin,current)||!canInviteRecord(current,guestMeters(current,true))){
    clearInvite('位置变了，这次邀请没有继续。');return;
   }
   if(reply?.actionId==='wait'||reply?.actionId==='follow'){
    clearInvite('同伴这次没有答应试听。你们可以先去做别的。');return;
   }
   if(reply?.actionId!=='roam0'){
    clearInvite('没收到同伴明确的选择，没有让同伴走过来。');return;
   }
   if(!atRecordGuest(current)&&!runtime.command('companion',{type:'move',node:q.guest.id,requireClear:true})){
    clearInvite('同伴愿意来，但门口暂时走不通。');return;
   }
   Object.assign(turn,{phase:'walking',last:current.companion,progress:now()});
   notice('同伴愿意来，等走到试听位再选唱片。');
  }catch(e){if(roleHere(turn))clearInvite(e.message||'同伴没有收到这次邀请。');}
 };
 leave.onclick=()=>{
  if(!allowed(leave))return;
  endBlind();clearInvite();stopPlayback();focus=false;
  const current=runtime.snapshot();
  if(rolePort?.role()||!inRecordShop(current.companion)){go('player',q.porch);return;}
  // Do not send two bodies into the narrow door simultaneously. The player
  // waits by the deck until the other body is clear of the outside waypoint.
  if(!atRecordDeck(current)){go('player',q.deck);return;}
  if(go('companion',q.mateExit))exitPlan={x:current.player.x,z:current.player.z,cx:current.companion.x,cz:current.companion.z,time:now()};
 };
 function setMode(value){
  rhythmMode=value;
  toggle.textContent=value?'切回普通试听':'切到听歌打拍子';
  for(const [id,b] of [['glow',glow],['train',train]])b.textContent=(value?'跟拍':'试听')+'《'+RECORD_TRACKS[id].name+'》';
 }
 toggle.onclick=()=>{if(allowed(toggle)&&!round&&!runtime.status().recordSound?.busy)setMode(!rhythmMode);};
 const hit=()=>{
  if(allowed(tap)&&round?.mode==='rhythm'&&round.role===(rolePort?.role()||null))runtime.tapRecordBeat();
 };
 // Score on contact, not a delayed click after the finger has lifted.
 // Keep synthetic keyboard / accessibility clicks, never count both events.
 tap.onpointerdown=e=>{if(e.isPrimary&&e.button===0)hit();};
 tap.onclick=e=>{if(e.detail===0)hit();};
 stop.onclick=()=>{if(allowed(stop)){stopPlayback();notice('唱针抬起来了。这次没记入纪念册。');}};
 for(const [track,b] of [['glow',glow],['train',train]])b.onclick=async()=>{
  if(!allowed(b)||round||(rolePort?.role()&&invite?.phase!=='accepted'))return;
  const attempt={track,mode:rhythmMode?'rhythm':'listen',role:rolePort?.role()||null};
  round=attempt;
  glow.hidden=train.hidden=toggle.hidden=true;
  const started=await runtime.startRecord(track,attempt.mode);
  if(round!==attempt)return;
  if(started){clearNotice();if(attempt.mode==='rhythm')animateBeat(attempt);return;}
  round=null;
  if(!doc.hidden&&!runtime.status().recovering)notice('唱片没有开始播放。两人都站好后，点一下唱片再试。');
 };
 for(const [track,b] of soloTracks)b.onclick=async()=>{
  if(!allowed(b)||round||invite||!atRecordDeck(runtime.snapshot())||runtime.status().recordSound?.busy)return;
  const attempt={track,mode:'solo',role:rolePort?.role()||null};
  round=attempt;for(const [,choice] of soloTracks)choice.hidden=true;
  const started=await runtime.startRecord(track,'solo');
  if(round!==attempt)return;
  if(started){clearNotice();return;}
  round=null;
  if(!doc.hidden)notice('唱针没落下。站稳后可以再试。');
 };
 function endBlind(){
  if(!blind)return;
  blind=null;runtime.stopRecord();
 }
 function canBlind(){
  const s=runtime.snapshot(),role=rolePort?.role()||null;
  return foreground()&&!doc.querySelector('dialog[open]')&&record.heard===3&&
   atRecordDeck(s)&&atRecordGuest(s)&&(!role||invite?.phase==='accepted')&&(!blind||blind.role===role);
 }
 blindStart.onclick=async()=>{
  if(!allowed(blindStart)||!canBlind()||round||runtime.status().recordSound?.busy)return;
  blind??={role:rolePort?.role()||null,game:recordBlind()};
  const turn=blind,part=turn.game.begin();
  if(!part)return;
  blindStart.hidden=true;clearNotice();
  const ok=await runtime.startRecord(part.track,'blind',part.offset);
  if(blind!==turn)return;
  if(!ok){endBlind();notice('这段没有播放，盲听还没开始。');}
 };
 blindCancel.onclick=()=>{if(blind&&allowed(blindCancel)){endBlind();notice('唱针抬起来了，没完成的盲听不记成绩。');}};
 for(const [id,b] of guesses)b.onclick=()=>{
  if(!allowed(b)||!blind||!canBlind())return;
  const result=blind.game.guess(id);if(!result)return;
  if(result.part===BLIND_LENGTH){
   let saved=null;try{saved=blind.game.save(storage);}catch{}
   if(saved){blindBest=saved;syncBlindMemo();}
   endBlind();
   notice('这段是《'+result.track+'》。四段猜中 '+result.score+' 段。'+(saved?'':'这次没有保存成绩。'));
  }else notice((result.correct?'猜中了。':'这段其实是')+'《'+result.track+'》。');
 };
 function pause(){focus=false;exitPlan=routeCache=null;endBlind();clearInvite();stopPlayback();}
 return {pause,clearInvite,done:()=>record.heard!==0,goal:()=>goal,marker:()=>marker,refresh(f){
  view=f;goal=marker=null;
  const here=f.visible&&!f.blocked&&!doc.hidden&&!f.status.recovering&&atRecordDeck(f.view);
  if(here&&!atCounter){
   try{loan=readHomeVinyl(storage.getItem(HOME_VINYL_KEY));syncLoan();}catch{}
  }
  atCounter=here;
  const {player,companion}=f.view,inside=inRecordShop(player),active=f.visible&&f.chapter===4&&f.status.recordShopReady;
  hudValue(doc.body.dataset,'recordShop',inside?'inside':'outside');hudValue(doc.body.dataset,'recordHeard',String(record.heard));
  hudValue(route,'hidden',!active);
  for(const [,b] of soloTracks)hudValue(b,'hidden',true);
  hudValue(doc.body.dataset,'recordSoloHeard',String(record.solo??0));
  hudValue(blindStart,'hidden',hudValue(blindCancel,'hidden',true));for(const [,b] of guesses)hudValue(b,'hidden',true);
  if(blind&&!canBlind())endBlind();
  hudValue(approach,'hidden',hudValue(guest,'hidden',hudValue(cancel,'hidden',hudValue(glow,'hidden',hudValue(train,'hidden',hudValue(stop,'hidden',hudValue(leave,'hidden',hudValue(toggle,'hidden',hudValue(borrow,'hidden',hudValue(borrowOther,'hidden',hudValue(giveBack,'hidden',hudValue(closingReturn,'hidden',true))))))))))));
  if(f.blocked||doc.hidden||f.status.recovering){exitPlan=null;clearInvite();stopPlayback();return;}
  if(!active||!inside){
   clearInvite();
   if(!active)exitPlan=null;
   stopPlayback();
   if(active&&focus&&player.target===q.foyer.id){goal='沿河走进唱片铺。';marker=q.foyer;}
   return;
  }
  const near=atRecordDeck(f.view),together=atRecordGuest(f.view);
  const role=rolePort?.role();
  if(exitPlan){
   const next=recordExitStep(exitPlan,f.view,now());
   exitPlan=next.plan??null;
   if(next.state==='walk')go('player',q.porch);
   else if(next.state==='blocked')notice('同伴还没走出门。让出过道后可以再试。');
  }
  hudValue(leave,'hidden',false);hudValue(leave,'disabled',!!exitPlan||player.moving||!!player.target);
  hudValue(leave,'textContent',exitPlan?'等同伴先走出门…':!role&&inRecordShop(companion)&&!near?'到唱机旁，准备一起离开':'走回河畔步道');
  const beforeInvite=round;
  if(invite){
   if(!roleHere(invite))clearInvite();
   else if(invite.phase==='asking'&&!currentRecordInvitation(invite.origin,f.view))clearInvite('位置变了，这次邀请没有继续。');
   else if(invite.phase==='walking'){
    const state=recordInvitationProgress(invite,f.view,now());
    if(state==='arrived'){
     invite.phase='accepted';notice('同伴到了试听位。现在可以选唱片了。');
    }else if(state==='cancel'||state==='blocked')clearInvite(state==='blocked'?'门口暂时走不通，同伴已经停下。':'试听位置变了，这次邀请已结束。');
   }else if(invite.phase==='accepted'&&(!near||!together))clearInvite();
  }
  // A role change can clear a pending receipt in this same frame.
  if(round&&round.role!==(role||null))stopPlayback();
  const s=beforeInvite!==round||f.status.recordSound?.receipt?runtime.status().recordSound:f.status.recordSound;
  const invited=!role||invite?.phase==='accepted';
  const waiting=invite?.phase==='asking'||invite?.phase==='walking';
  hudValue(cancel,'hidden',!waiting);
  if(blind){
   if(s?.receipt){
    if(!blind.game.heard(s.receipt)){endBlind();return;}
    runtime.stopRecord();
   }
   const q=blind.game.status();
   if(q.phase==='playing'&&!s?.busy&&!s?.receipt){
    endBlind();notice('播放中断了，这一轮没记成绩。');return;
   }
   hudValue(blindCancel,'hidden',false);
   hudValue(blindStart,'hidden',q.phase!=='next');
   hudValue(blindStart,'textContent','听第 '+(q.part+1)+' 段');
   for(const [,b] of guesses)hudValue(b,'hidden',q.phase!=='guess');
   goal=q.phase==='playing'?'盲听 '+(q.part+1)+'/'+BLIND_LENGTH+' · 先听旋律。':
    q.phase==='guess'?'这段是哪一张唱片？':'下一段准备好了。';
   return;
  }
  if(s?.receipt?.solo===true){
   try{
    const next=round?.mode==='solo'&&round.track===s.receipt.track&&
      saveSoloRecord(storage,s.receipt,f.view,foreground());
    if(next){record=next;sync();notice('自己听完了《'+RECORD_TRACKS[s.receipt.track].name+'》，留在纪念册了。');}
    else notice('本次自己试听没有记进纪念册。');
   }catch{notice('这次试听没存好，原来的记录还在。');}
   stopPlayback();
  }else if(s?.receipt&&s.receipt.blind!==true&&invited){
   try{
    const next=saveRecord(storage,s.receipt,f.view,!doc.hidden&&active);
    if(next){record=next;sync();}
    if(next&&round?.mode==='rhythm'&&round.track===s.receipt.track){
     const result=saveRecordRhythm(storage,s.receipt,f.view,!doc.hidden&&active);
     if(result){best=result.record;sync();}
     notice(result?'跟上了 '+s.receipt.hits+'/'+RECORD_BEATS+' 拍。'+(result.improved?'新纪录已记下。':''):'一起听完了，这轮成绩没有保存。');
    }else if(next)notice('一起听完了《'+RECORD_TRACKS[next.last].name+'》，已经记进纪念册。');
    else notice('本次试听没有记进纪念册。');
    // The original audition is committed independently. A story storage failure
    // cannot roll back the original receipt or display a false story advance.
    if(next&&round?.track===s.receipt.track&&closingSong){
     try{const progress=closingSong.hear(s.receipt,f.view,foreground());if(progress)notice(progress);}
     catch{notice('唱片已经记下，但打烊故事没有保存。再听一次可以补上。');}
    }
   }catch{notice('这轮记录没能完整保存，之前的记录还保留着。');}
   stopPlayback();
  }else if(round&&!s?.busy){round=null;cancelBeatFrame();}
  hudValue(closingReturn,'hidden',!(closingSong?.state().stage==='asked'&&closingSong.state().heard===3&&!s?.busy&&!player.moving&&!player.target));
  if(near&&!s?.busy&&!exitPlan&&runtime.homeVinylStatus?.().ready){
   // StorageEvent only mirrors writes from other tabs. Re-read on desk
   // arrival (below) so packing at home on this page becomes visible here.
   if(loan.place==='desk'){
    hudValue(giveBack,'hidden',false);hudValue(giveBack,'disabled',true);
    hudValue(giveBack,'textContent','唱机在小屋 · 先装箱');
   }else if(loan.place==='packed'){
    hudValue(giveBack,'hidden',false);hudValue(giveBack,'disabled',false);
    hudValue(giveBack,'textContent','归还《'+RECORD_TRACKS[loan.track].name+'》和唱机');
   }else if(record.last){
    hudValue(borrow,'hidden',false);hudValue(borrow,'textContent','借《'+RECORD_TRACKS[record.last].name+'》回家');
    const other=alternate();
    if(other){hudValue(borrowOther,'hidden',false);hudValue(borrowOther,'textContent','借《'+RECORD_TRACKS[other].name+'》回家');}
   }
  }
  if(s?.busy){
   hudValue(stop,'hidden',false);
   if(s.rhythm){
    goal='唱片亮起时敲拍 · 已敲中 '+s.rhythm.count+'/'+RECORD_BEATS;
   }else goal=s.track?'唱机正在播放《'+RECORD_TRACKS[s.track].name+'》。'+(round?.mode==='solo'?'先自己听一会儿。':'两个人可以在这里听完。'):'正在放下唱针…';
  }else if(!near){
   hudValue(approach,'hidden',false);hudValue(approach,'disabled',player.moving||!!player.target);marker=q.deck;
   goal='木柜上有两张唱片。先去唱机旁。';
  }else if(waiting){
   marker=q.guest;
   goal=invite.phase==='asking'?'同伴还在想。可以等，也可以取消。':'同伴正往试听位走。到齐后再放唱片。';
  }else if(!together||!invited){
   if(!exitPlan&&!invite&&!round)for(const [,b] of soloTracks)hudValue(b,'hidden',false);
   hudValue(guest,'hidden',false);
   hudValue(guest,'textContent',role?'问同伴要不要一起听':'请同伴到试听位');
   hudValue(guest,'disabled',role?!rolePort.available()||!canInviteRecord(f.view,0)||!canInviteRecord(f.view,guestMeters(f.view)):companion.moving||!!companion.target);
   marker=q.guest;
   goal=role?(guest.disabled?'等同伴走到唱片铺附近、两人停稳，就能当面问。':'同伴可以答应，也可以说这次先不听。'):
    '给同伴留了另一块试听位。两人到齐再开唱机。';
  }else{
   hudValue(glow,'hidden',hudValue(train,'hidden',hudValue(toggle,'hidden',!!exitPlan)));
   hudValue(blindStart,'hidden',!!exitPlan||!canBlind());hudValue(blindStart,'textContent','蒙住标签猜唱片');
   goal=rhythmMode?'选一张唱片。唱片每次亮起时敲一下，一共八拍。':(closingSong?.guidance()||'唱机旁的纸条画了八个拍点。可以普通试听，也可以跟着亮光试试。');
  }
 }};
}
