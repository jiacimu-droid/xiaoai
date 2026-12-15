/* ================== 通話中：打字 → AI → MiniMax 朗讀 ================== */
let callChar=null,callLog=[],callHist=[],callBusy=false,callTtsOn=true,callAudio=null,callSpeechRequest=0;
function callRenderCaps(){
 window.XaFloating?.refresh();
 const b=document.getElementById('callCaps');if(!b)return;
 const nm=(callChar?(callChar.remark||callChar.name):'TA')||'TA';
 b.innerHTML=callLog.map(function(x){
  if(x.role==='sys')return '<div class="cc-line sys">'+esc(x.text)+'</div>';
  return '<div class="cc-line '+(x.role==='me'?'me':'ta')+'"><b>'+esc(x.role==='me'?'我':nm)+'</b>'+esc(x.text)+'</div>';
 }).join('');
 b.scrollTop=b.scrollHeight;
}
function callPush(role,text){
 if(callLog.length&&callLog[callLog.length-1].role==='sys')callLog.pop();
 callLog.push({role:role,text:String(text||'')});
 callRenderCaps();
}
function callTip(t){
 const last=callLog[callLog.length-1];
 if(last&&last.role==='sys')last.text=t;else callLog.push({role:'sys',text:t});
 callRenderCaps();
}
function callStopAudio(keepCaption=false){
 if(!keepCaption)window.XaFloating?.reset();
 callSpeechRequest++;
 const audio=callAudio;callAudio=null;
 if(audio){audio.pause();URL.revokeObjectURL(audio.src);}
}
function callTtsToggle(){
 callTtsOn=!callTtsOn;
 if(!callTtsOn)callStopAudio();
 callRenderActions();
 callTip(callTtsOn?'語音朗讀已開啟':'語音朗讀已關掉，只出字幕');
}
function callSpokenText(text){
 // A legacy chat translation marker may still be emitted by old presets or model history.
 return String(text??'').replace(/\[(?:ZH|譯|译|翻譯|翻译)\][\s\S]*$/i,'').trim();
}
function callSpeak(text,motion){
 if(!text)return;
 const floating=window.XaFloating;
 const caption=floating?.prepare(text);
 if(!callTtsOn){floating?.silent(caption);window.XaLive2D?.playSilentMotion(motion);callTip('朗讀已靜音（點揚聲器鈕可再開）');return;}
 let c=null;try{c=DB.get('ttsConfig',null);}catch(e){}
 if(!c||!c.key||!c.group||typeof minimaxSpeak!=='function'){
  floating?.silent(caption);window.XaLive2D?.playSilentMotion(motion);callTip('還沒配 MiniMax TTS（設置 → TTS 語音）');return;
 }
 callTip('正在用 MiniMax 合成語音…');
 const session=callLog;
 let request=++callSpeechRequest;
 function current(){return session===callLog&&request===callSpeechRequest;}
 function noAudio(message){
  if(current()){floating?.silent(caption);callTip(message);}
  else floating?.discard(caption);
 }
 minimaxSpeak(text,c).then(function(u){
  if(!current()){floating?.discard(caption);URL.revokeObjectURL(u);return;}
  callStopAudio(true);request=callSpeechRequest;
  const a=new Audio(u);callAudio=a;
  floating?.watch(a,caption);
  if(motion)window.XaLive2D?.setSpeechMotion(a,motion);
  function stopped(){
   if(callAudio!==a)return;
   callAudio=null;URL.revokeObjectURL(u);
   if(a.ended)callTipClear();
   else noAudio('語音放不出來，先看字幕');
  }
  a.addEventListener('ended',stopped,{once:true});
  a.addEventListener('error',stopped,{once:true});
  return a.play().catch(stopped);
 }).catch(e=>noAudio('語音失敗：'+friendly(e)));
}
function callTipClear(){if(callLog.length&&callLog[callLog.length-1].role==='sys')callLog.pop();callRenderCaps();}
async function callSay(overlayText){
 const fromOverlay=typeof overlayText==='string';
 if(!callChar||(fromOverlay?callPhase!=='connected':!document.getElementById('callOverlay').classList.contains('show')))return;
 if(callBusy)return toast('他還在想，等一下下');
 const inp=document.getElementById('callInp');
 const raw=String(fromOverlay?overlayText:inp?.value||'').trim();
 if(!raw)return;
 if(inp&&!fromOverlay)inp.value='';
 const t=(typeof xaSanitize==='function')?xaSanitize(raw):raw;
 callPush('me',t);callHist.push({role:'user',content:t});
 const cfg=(typeof activeApi==='function')?activeApi():null;
 if(!cfg){callTip('還沒接 API，他聽不到妳說話');return;}
 callBusy=true;
 const sb=document.getElementById('callSend');if(sb)sb.classList.add('off');
 callTip('接通中…');
 const session=callLog,visual=window.XaLive2D?.callMotionOptions();
 try{
  const sys=buildSys(callChar,{voiceCall:true})+'\n\n【語音通話模式】現在你們正在講電話，她剛說的話你會直接聽見。請用符合角色的口語短句回應，一次 1~3 句、語氣比打字時更親更軟；不要加引號，不要寫動作旁白或場景描述，不要用 [語音]、[表情:xx] 這類標記，也不要反問「妳有聽到嗎」。';
  const rawReply=await sendChat(cfg,[{role:'system',content:sys+(visual?.prompt||'')}].concat(callHist.slice(-16)));
  if(callPhase==='idle'||session!==callLog)return;
  const {reply,motion}=visual?.parse(rawReply)||{reply:rawReply};
  const spoken=callSpokenText(reply);
  let parts=[];try{parts=parseReply(spoken)||[];}catch(e2){parts=[{type:'text',content:spoken}];}
  const txt=(typeof xaSanitize==='function')?xaSanitize(parts.map(function(x){return String(x.content||'').trim();}).filter(Boolean).join(' ')).replace(/\s*\[(紅包|轉賬|轉帳|位置)\][^\n]*/g,''):parts.map(function(x){return x.content;}).join(' ').replace(/\s*\[(紅包|轉賬|轉帳|位置)\][^\n]*/g,'');
  const clean=String(txt||'').replace(/\s+/g,' ').trim();
  if(!clean){callTip('他這句沒講出內容，再問一次看看');}
  else{callPush('ta',clean);callHist.push({role:'assistant',content:clean});callSpeak(clean,motion);}
 }catch(e){if(callPhase==='idle'||session!==callLog)return;callTip('斷線：'+friendly(e));}
 callBusy=false;
 window.XaFloating?.refresh();
 const sb2=document.getElementById('callSend');if(sb2)sb2.classList.remove('off');
}

function openRedPacketModal(){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑');
toggleExtra();
modal(`<h3>發送紅包</h3>
<label class="lbl">紅包金額 (元)</label><input id="rpAmt" type="number" value="66.66" step="0.01">
<label class="lbl">祝福語</label><input id="rpNote" value="恭喜發財，大吉大利">
<div class="row" style="gap:8px;margin-top:10px">
  <button class="btn full" style="background:#e64340" onclick="sendRedPacket()">塞錢發紅包</button>
  <button class="btn full ghost" onclick="closeModal()">取消</button>
</div>`);
}
function sendRedPacket(){
const amt=document.getElementById('rpAmt').value||'8.88';
const note=document.getElementById('rpNote').value||'恭喜發財，大吉大利';
const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
cur.msgs.push({role:'u',type:'redpacket',content:{amount:amt,note:note},sentAt:Date.now(),time:t});
save();closeModal();renderMsgs();
}

const GIFTS=[
{name:'紅玫瑰',icon:'🌹',desc:'一心一意，熱烈浪漫'},
{name:'草莓大福',icon:'🍓',desc:'軟糯香甜的小點心'},
{name:'熱拿鐵',icon:'☕',desc:'醒腦提神的溫暖陪伴'},
{name:'毛絨熊貓',icon:'🐼',desc:'圓滾滾的治癒玩偶'},
{name:'守護御守',icon:'🏮',desc:'祈求平安與順遂'}
];
function openGiftModal(){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑');
toggleExtra();
const html=GIFTS.map((g,i)=>`<div class="card" style="cursor:pointer;padding:10px;margin-bottom:8px" onclick="sendGift(${i})">
  <div class="row"><div style="font-size:24px">${g.icon}</div><div><div class="nm">${g.name}</div><div class="sub">${g.desc}</div></div></div>
</div>`).join('');
modal(`<h3>挑選送給對方的禮物</h3><div style="max-height:260px;overflow-y:auto">${html}</div><button class="btn full ghost" style="margin-top:10px" onclick="closeModal()">取消</button>`);
}
function sendGift(i){
const g=GIFTS[i];
const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
cur.msgs.push({role:'u',type:'gift',content:g,sentAt:Date.now(),time:t});
save();closeModal();renderMsgs();
}

function openTransferModal(){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑');
toggleExtra();
modal(`<h3>發起轉賬</h3>
<label class="lbl">轉賬金額 (元)</label><input id="tfAmt" type="number" value="520.00" step="0.01">
<label class="lbl">轉賬備註</label><input id="tfNote" value="請你吃大餐">
<div class="row" style="gap:8px;margin-top:10px">
  <button class="btn full" style="background:#f15a24" onclick="sendTransfer()">確認轉賬</button>
  <button class="btn full ghost" onclick="closeModal()">取消</button>
</div>`);
}
function sendTransfer(){
const amt=document.getElementById('tfAmt').value||'520.00';
const note=document.getElementById('tfNote').value||'轉賬給妳';
const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
cur.msgs.push({role:'u',type:'transfer',content:{amount:amt,note:note},sentAt:Date.now(),time:t});
save();closeModal();renderMsgs();
}

function openContactModal(){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑');
toggleExtra();
const others=chars.filter(c=>c.id!==cur.id);
if(!others.length)return toast('當前微信還沒有其他聯繫人，請先去通訊錄添加！');
const list=others.map(c=>`<div class="card" style="cursor:pointer;padding:10px;margin-bottom:8px" onclick="sendContactCard('${c.id}')">
  <div class="row"><div class="av" style="width:38px;height:38px">${c.avatar?`<img src="${c.avatar}">`:(c.name||'?').slice(0,1)}</div><div><div class="nm">${esc(c.remark||c.name)}</div><div class="sub">${(c.setting||'').slice(0,25)}</div></div></div>
</div>`).join('');
modal(`<h3>推薦好友名片給對方</h3><div style="max-height:260px;overflow-y:auto">${list}</div><button class="btn full ghost" style="margin-top:10px" onclick="closeModal()">取消</button>`);
}
function sendContactCard(targetId){
const target=chars.find(c=>c.id===targetId);
if(!target)return;
const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
cur.msgs.push({role:'u',type:'contact',content:{id:target.id,name:target.remark||target.name,avatar:target.avatar},sentAt:Date.now(),time:t});
save();closeModal();renderMsgs();
}
function openContactChar(charId){
const idx=chars.findIndex(c=>c.id===charId);
if(idx>=0){openChat(idx);toast(`已切換至「${chars[idx].remark||chars[idx].name}」`);}
}

function openRealFilePicker(){
  if(!cur)return toast('先選一個好友');
  if(cur.blocked)return toast('對方已被妳拉黑');
  document.getElementById('realFileInput').click();
  toggleExtra();
}
function handleRealFile(inp){
  const f=inp.files[0];if(!f)return;
  const sizeStr=formatFileSize(f.size);
  const ext=getFileExt(f.name);
  const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  if(f.size<6*1024*1024){
    const r=new FileReader();
    r.onload=()=>{
      cur.msgs.push({role:'u',type:'file',content:{name:f.name,size:sizeStr,ext,data:r.result},sentAt:Date.now(),time:t});
      save();renderMsgs();
    };
    r.readAsDataURL(f);
  }else{
    cur.msgs.push({role:'u',type:'file',content:{name:f.name,size:sizeStr,ext},sentAt:Date.now()});
    save();renderMsgs();
  }
  inp.value='';
}
function formatFileSize(bytes){
  if(bytes<1024)return bytes+' B';
  if(bytes<1024*1024)return(bytes/1024).toFixed(1)+' KB';
  return(bytes/(1024*1024)).toFixed(1)+' MB';
}
function getFileExt(n){
  const p=n.split('.');
  return p.length>1?p.pop().toUpperCase():'FILE';
}

function openLocationModal(){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑');
toggleExtra();
modal(`<h3>發送自定義位置</h3>
<label class="lbl">地點名稱</label><input id="lcTitle" value="鬼滅學園 高等部教研室302">
<label class="lbl">詳細地址</label><input id="lcDesc" value="東京都某區櫻花大道302號">
<div class="row" style="gap:8px;margin-top:10px">
  <button class="btn full" onclick="sendLocationMsg()">發送位置</button>
  <button class="btn full ghost" onclick="closeModal()">取消</button>
</div>`);
}
function sendLocationMsg(){
const title=document.getElementById('lcTitle').value||'我的位置';
const desc=document.getElementById('lcDesc').value||'未知街區';
const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
cur.msgs.push({role:'u',type:'location',content:{title,desc},sentAt:Date.now(),time:t});
save();closeModal();renderMsgs();
}

function openLocPreview(i){
 const m=cur&&cur.msgs&&cur.msgs[i];if(!m||m.type!=='location')return;
 const c=m.content||{};
 modal(`<h3>位置</h3>
  <div class="loc-prev-map"><span class="loc-pin">📍</span></div>
  <div style="font-size:14px;font-weight:600;margin-top:10px">${esc(c.title||'未知地點')}</div>
  <div style="font-size:12px;color:var(--ink-soft);margin:3px 0 14px">${esc(c.desc||'')}</div>
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="closeModal();toast('地圖導航為演示內容')">導航前往</button>
    <button class="btn full ghost" onclick="closeModal()">關閉</button>
  </div>`);
}

function clearCurChatFromDrawer(){
  if(!confirm('確定要清空與該好友的所有聊天記錄嗎？'))return;
  cur.msgs=[];save();renderMsgs();closeDrawer();toast('聊天記錄已清空');
}

