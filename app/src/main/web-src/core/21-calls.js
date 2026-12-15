/* ================== 通話狀態機：來電 / 撥號 / 通話中 ================== */
/* v1222：通話時長改記「接通的牆鐘時間」。以前只靠 setInterval 每秒 +1，
   螢幕一關、切到背景，計時器就被系統凍住，講了一整晚也只算醒著的那幾分鐘。 */
var callStartTs=0;
const CALL_IC={
 hang:'<svg viewBox="0 0 24 24" fill="currentColor"><g transform="translate(12 12) scale(.86) translate(-12 -12)"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.72c0 .4-.22.74-.55.92-.98.55-1.9 1.21-2.75 1.97-.18.18-.43.28-.7.28-.27 0-.52-.11-.7-.28L.29 14.71c-.18-.17-.29-.42-.29-.7 0-.27.11-.52.29-.7C3.34 10.1 7.46 8 12 8s8.66 2.1 11.71 5.31c.18.18.29.43.29.7 0 .27-.11.52-.29.7l-2.4 2.4c-.18.18-.43.28-.7.28-.27 0-.52-.1-.7-.28-.85-.76-1.77-1.42-2.75-1.97-.33-.18-.55-.52-.55-.92V9.72C15.15 9.26 13.6 9 12 9z"/></g></svg>',
 ans:'<svg viewBox="0 0 24 24" fill="currentColor"><g transform="translate(12 12) rotate(45) scale(.92) translate(-12 -12)"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.72c0 .4-.22.74-.55.92-.98.55-1.9 1.21-2.75 1.97-.18.18-.43.28-.7.28-.27 0-.52-.11-.7-.28L.29 14.71c-.18-.17-.29-.42-.29-.7 0-.27.11-.52.29-.7C3.34 10.1 7.46 8 12 8s8.66 2.1 11.71 5.31c.18.18.29.43.29.7 0 .27-.11.52-.29.7l-2.4 2.4c-.18.18-.43.28-.7.28-.27 0-.52-.1-.7-.28-.85-.76-1.77-1.42-2.75-1.97-.33-.18-.55-.52-.55-.92V9.72C15.15 9.26 13.6 9 12 9z"/></g></svg>',
 mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="2.4" width="6" height="11.6" rx="3" fill="currentColor" stroke="none"/><path d="M5.4 11.3a6.6 6.6 0 0 0 13.2 0"/><path d="M12 17.9V21"/></svg>',
 micOff:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="2.4" width="6" height="11.6" rx="3" fill="currentColor" stroke="none"/><path d="M5.4 11.3a6.6 6.6 0 0 0 13.2 0"/><path d="M12 17.9V21"/><path d="M3.4 3.4 20.6 20.6" stroke-width="2"/></svg>',
 spk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 9.3h3.4L12 4.6v14.8L7 14.7H3.6z" fill="currentColor" stroke="none"/><path d="M15.4 9.4a3.9 3.9 0 0 1 0 5.2"/><path d="M17.9 6.9a7.4 7.4 0 0 1 0 10.2"/></svg>',
 video:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="2.4" y="6.4" width="13.2" height="11.2" rx="2.8"/><path d="M16.6 11.2 22 7.4v9.2l-5.4-3.8z"/></svg>',
 min1:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.6" y="5" width="18.8" height="14" rx="2.6"/><path d="M5.4 17.4 10 12.8"/><path d="M10 16v-3.2H6.8"/><path d="M18.6 6.6 14 11.2"/><path d="M14 8v3.2h3.2"/></svg>',
 min2:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2.4" y="3.4" width="12.6" height="12.6" rx="3"/><rect x="10.4" y="10.4" width="11" height="11" rx="2.8" style="fill:var(--ovbg,#000)"/></svg>'
};
function callSkinNow(){try{return callSkinOf(callChar||cur);}catch(e){return 'wx';}}
function fmtDur(n){
 n=Math.floor((n>0)?n:0);
 var h=Math.floor(n/3600),m=Math.floor((n%3600)/60),s=n%60;
 if(h>0)return h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
 return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
/* v1222：一律用牆鐘算時長。螢幕關掉時 setInterval 會被凍住，
   但「接通的那一刻」記下來，之後不管醒著睡著都能算出真實長度。 */
function callDurNow(){return callStartTs?Math.max(0,Math.floor((Date.now()-callStartTs)/1000)):0;}
function callStatusText(){
 if(callPhase==='incoming')return '邀請你語音通話';
 if(callPhase==='outgoing')return '正在等待對方接受邀請…';
 if(callPhase==='connected')return callSkinNow()==='wx'?fmtDur(callDur):'通話中';
 return '';
}
function callUpdateStatus(){var e=document.getElementById('callStatus');if(e)e.textContent=callStatusText();}
function callRenderMin(){
 var m=document.getElementById('callMin');if(!m)return;
 m.innerHTML=(callPhase==='incoming'||callSkinNow()!=='wx')?CALL_IC.min1:CALL_IC.min2;
 m.style.display=(callPhase==='idle')?'none':'flex';
}
function callAct(o){
 return '<div class="call-act '+o.c+'"><div class="call-btn '+o.c+'" onclick="'+o.f+'">'+o.i+'</div>'+(o.l?'<div class="call-act-lab"'+(o.id?' id="'+o.id+'"':'')+'>'+o.l+'</div>':'')+'</div>';
}
function callRenderActions(){
 var el=document.getElementById('callActions');if(!el)return;
 var k=callSkinNow(),h='';
 if(callPhase==='incoming'){
  h=callAct({c:'dg',i:CALL_IC.hang,l:'拒絕',f:'callReject()'})
   +callAct({c:'ac',i:CALL_IC.ans,l:'接聽',f:'callAnswer()'});
 }else if(k==='imsg'){
  h=callAct({c:'mic'+(callMuteOn?' off':''),i:callMuteOn?CALL_IC.micOff:CALL_IC.mic,f:'callMuteToggle()'})
   +(window.XaLive2D?callAct({c:'spk'+(callTtsOn?'':' off'),i:CALL_IC.spk,f:'callTtsToggle()'}):callAct({c:'vid',i:CALL_IC.video,f:'callVideoToggle()'}))
   +callAct({c:'end',i:CALL_IC.hang,l:(callPhase==='connected'?fmtDur(callDur):''),id:'callHangLab',f:'endCall()'});
 }else{
  h=callAct({c:'mic'+(callMuteOn?' off':''),i:callMuteOn?CALL_IC.micOff:CALL_IC.mic,l:callMuteOn?'麥克風已關':'麥克風已開',f:'callMuteToggle()'})
   +callAct({c:'end',i:CALL_IC.hang,l:(callPhase==='connected'?'掛斷':'取消'),f:'endCall()'})
   +callAct({c:'spk'+(callTtsOn?'':' off'),i:CALL_IC.spk,l:callTtsOn?'揚聲器已開':'揚聲器已關',f:'callTtsToggle()'});
 }
 el.innerHTML=h;
}
function callSetPhase(p){
 if((p||'idle')==='connected'&&!callStartTs)callStartTs=Date.now();
 callPhase=p||'idle';
 window.XaFloating?.callChanged();
 try{callApplySkin();}catch(e){}
 callRenderActions();callRenderMin();callUpdateStatus();
 window.XaLive2D?.syncCall();
}
function callTick(){
 if(callPhase==='connected')callDur=callDurNow();
 callUpdateStatus();
 var hl=document.getElementById('callHangLab');if(hl)hl.textContent=fmtDur(callDur);
 var pt=document.getElementById('callPillT');if(pt&&callPhase==='connected')pt.textContent=fmtDur(callDur);
}
function callStartTimer(){
 clearInterval(callTimer);callTimer=null;callTickN=0;callDur=0;
 callTimer=setInterval(function(){
  callTickN++;
  if(callPhase==='outgoing'){if(callTickN>=3)callSetPhase('connected');return;}
  if(callPhase==='connected'){callDur=callDurNow();callTick();}
 },1000);
}
function callPillOff(){var p=document.getElementById('callPill');if(p)p.style.display='none';}
function callCloseOverlay(){
 window.XaFloating?.callChanged();
 var ov=document.getElementById('callOverlay');if(ov)ov.classList.remove('show');
 callVideoOn=false;window.XaLive2D?.syncCall();
 callPillOff();
}
function callOpen(c,phase,video=false){
 var ov=document.getElementById('callOverlay');if(!ov)return;
 var av=document.getElementById('callAv');
 if(av)av.innerHTML=(c.avatar?'<img src="'+c.avatar+'">':esc(String(c.name||'?').slice(0,1)));
 var nm=document.getElementById('callName');if(nm)nm.textContent=c.remark||c.name||'TA';
 callChar=c;callLog=[];callBusy=false;callDur=0;callStartTs=0;callMuteOn=false;callVideoOn=video;
 try{callHist=(typeof buildChatHist==='function')?buildChatHist(c).slice(-6):[];}catch(e){callHist=[];}
 callStopAudio();
 callSetPhase(phase);
 callRenderCaps();
 try{var ci=document.getElementById('callInp');if(ci)ci.value='';}catch(e){}
 try{var sb=document.getElementById('callSend');if(sb)sb.classList.remove('off');}catch(e){}
 callPillOff();
 ov.classList.add('show');
 window.XaLive2D?.syncCall();
 callStartTimer();
}
function startCall(){
 if(!cur)return toast('先選一個好友');
 if(cur.blocked)return toast('對方已被妳拉黑');
 toggleExtra();
 callOpen(cur,'outgoing');
}
function incomingCall(c){
 c=c||cur;
 if(!c||!c.id)return toast('先選一個好友');
 try{var ex=document.getElementById('extra');if(ex&&ex.classList.contains('open'))toggleExtra();}catch(e){}
 callOpen(c,'incoming');
}
function callAnswer(){
 if(callPhase!=='incoming')return;
 callTickN=0;callDur=0;callStartTs=0;
 callSetPhase('connected');
 callStartTimer();
 callTip('接通了，可以直接打字講給他聽，他會回妳並用聲音念出來');
}
function callReject(){
 var c=callChar||cur;
 clearInterval(callTimer);callTimer=null;callStopAudio();callBusy=false;
 callPhase='idle';callCloseOverlay();
 if(c&&c.msgs){
  var t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  c.msgs.push({role:'a',type:'call',content:'通話已拒絕',sentAt:Date.now(),time:t});
  try{save();}catch(e){}
  try{if(chatVisible(c))renderMsgs();}catch(e){}
 }
 callChar=null;
 toast('已拒絕這通來電');
}
function callMuteToggle(){
 callMuteOn=!callMuteOn;
 callRenderActions();
 callTip(callMuteOn?'麥克風已關，對方聽不到妳':'麥克風已開');
}
function callVideoToggle(){
 callVideoOn=!callVideoOn;
 window.XaFloating?.callChanged();
 if(window.XaLive2D)window.XaLive2D.syncCall();
 else callTip(callVideoOn?'這是語音通話，沒有畫面':'攝影機已關');
}
function callMinimize(){
 if(callPhase==='idle')return;
 var ov=document.getElementById('callOverlay');if(!ov)return;
 ov.classList.remove('show');
 window.XaLive2D?.syncCall();
 var p=document.getElementById('callPill');
 if(p){
  p.style.display='flex';
  var pt=document.getElementById('callPillT');
  if(pt)pt.textContent=(callPhase==='connected')?fmtDur(callDur):(callPhase==='incoming'?'來電邀請':'通話中');
 }
}
function callExpand(){
 var ov=document.getElementById('callOverlay');if(ov)ov.classList.add('show');
 window.XaLive2D?.syncCall();
 callPillOff();
}
function endCall(){
 if(callPhase==='idle')return;
 clearInterval(callTimer);callTimer=null;
 callStopAudio();callBusy=false;
 var c=callChar||cur;
 var got=(callPhase==='connected');
 if(got)callDur=callDurNow();
 var duration=got?callDur:null;
 callPhase='idle';callCloseOverlay();
 if(c&&c.msgs){
  var t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  c.msgs.push({role:'u',type:'call',content:got?('通話已結束 · 時長 '+fmtDur(duration)):'未接通話',durationSeconds:duration,sentAt:Date.now(),time:t});
  try{save();}catch(e){}
  try{if(chatVisible(c))renderMsgs();}catch(e){}
 }
 try{var cb=document.getElementById('callSend');if(cb)cb.classList.remove('off');}catch(e){}
 callChar=null;callStartTs=0;
 if(got&&typeof toast==='function')toast('通話已結束 · '+fmtDur(duration));
}
/* v1222：從背景回來、或螢幕重新亮起時，先把時長按牆鐘補上，
   免得掛斷前最後看到的那個數字還是舊的 */
try{
 document.addEventListener('visibilitychange',function(){
  if(!document.hidden&&callPhase==='connected'){callDur=callDurNow();callTick();}
 });
}catch(e){}
