// ===== CHAT WINDOW =====
function openChat(i){
/* v1221：以前這裡任何一步炸掉（元件缺了、資料髒了、字串對不上），
   整個函式就在 go('chat') 之前中止，畫面上看起來就是「點了好友沒反應」，
   而且日誌裡連錯誤都不一定看得到。現在先確認人存在、先切頁，
   裝飾的幾步各自包起來，壞一步也不會把整扇門鎖死。 */
var idx=(typeof i==='number')?i:Number(i);
if(!isFinite(idx)||idx<0||idx>=chars.length){
  try{if(typeof xaLog==='function')xaLog('tap','點好友列找不到人','i='+String(i))}catch(e){}
  try{refreshWechatLists()}catch(e){}
  return toast('找不到這位好友了，列表已重新整理');
}
var c=chars[idx];
cur=c;
xaHistoryEnd=null;
xaRenderedChat=null;
const hadUnread=!!c.unread;
c.unread=0;
if(!c.bubbleTheme)c.bubbleTheme='imessage';
if(c.showReadStatus===undefined)c.showReadStatus=true;
if(c.timeDisplay===undefined)c.timeDisplay='center';
go('chat');
try{cancelQuote()}catch(e){}
try{updateChatHeader()}catch(e){}
try{applyChatStyle()}catch(e){}
try{renderMsgs()}catch(e){}
if(hadUnread){
 // Only persist changed read state, and let the chat paint before rebuilding lists.
 requestAnimationFrame(()=>setTimeout(()=>{
  try{save()}catch(e){}
  try{renderChars();renderContacts()}catch(e){}
 },0));
}
try{if(typeof xaLog==='function')xaLog('tap','已打開對話：'+String(c.remark||c.name||''),'idx='+idx)}catch(e){}
}

function updateChatHeader(){
if(!cur)return;
document.getElementById('chatNavName').textContent=cur.remark||cur.name;
const av=document.getElementById('chatNavAv');
av.innerHTML=cur.avatar?`<img src="${cur.avatar}">`:(cur.name||'?').slice(0,1);
document.getElementById('chatNavStatus').textContent=cur.blocked?'已拉黑':'在線';
document.getElementById('blockedBanner').style.display=cur.blocked?'block':'none';
const inp=document.getElementById('inp');
inp.disabled=!!cur.blocked;
inp.placeholder=cur.blocked?'已拉黑該聯繫人…':'發送消息…';
}

function setTimeDisplayMode(mode){
  if(!cur)return;
  cur.timeDisplay=mode;
  save();
  renderChatBeautyTab();
  renderMsgs();
}

let xaRenderedChat=null;
let xaChatSyncTimer=null;
// Keep the data/model history intact; only the DOM is paginated.
const XA_CHAT_PAGE_SIZE=80;
let xaHistoryEnd=null;
const xaParsedLegacyText=new WeakMap();
function xaChatPageBounds(count,end){
 const stop=end===null?count:Math.min(count,Math.max(0,end));
 return {start:Math.max(0,stop-XA_CHAT_PAGE_SIZE),end:stop};
}
function xaChatHistoryPage(direction){
 if(!cur||!cur.msgs)return;
 const count=cur.msgs.length, page=xaChatPageBounds(count,xaHistoryEnd);
 if(direction==='older'){
  if(!page.start)return;
  xaHistoryEnd=page.start;
 }else if(direction==='newer'){
  if(page.end>=count)return;
  const next=Math.min(count,page.end+XA_CHAT_PAGE_SIZE);
  xaHistoryEnd=next===count?null:next;
 }else if(direction==='latest')xaHistoryEnd=null;
 else return;
 renderMsgs(direction);
}
function xaOpenChatFile(idx){
 const m=cur&&cur.msgs&&cur.msgs[idx];
 if(m&&m.type==='file'&&m.content)downloadOrOpenFile(m.content.name,m.content.data);
}
function xaRefreshChatOnResume(){
 if(document.hidden||typeof cur==='undefined'||!cur||!document.getElementById('chat')?.classList.contains('on'))return;
 const msgs=cur.msgs||[], last=msgs[msgs.length-1];
 const stale=!xaRenderedChat||xaRenderedChat.c!==cur||xaRenderedChat.count!==msgs.length||xaRenderedChat.last!==last||xaRenderedChat.typing!==!!cur._typing;
 if(cur.unread){cur.unread=0;save();try{renderChars();renderContacts();}catch(_){} }
 if(stale)renderMsgs();
}
window.xaRefreshChatOnResume=xaRefreshChatOnResume;
function renderMsgs(){
const position=arguments[0];
try{respNeed();}catch(e){}
try{clearTimeout(xaChatSyncTimer);xaChatSyncTimer=setTimeout(cmpQQSync,120);}catch(e){}
const M=document.getElementById('msgs');if(!cur.msgs)cur.msgs=[];
if(!M)return;
const sameChat=!!xaRenderedChat&&xaRenderedChat.c===cur;
const previousTop=M.scrollTop;
const wasAtBottom=M.scrollHeight-M.clientHeight-previousTop<80;
const incomingLast=cur.msgs[cur.msgs.length-1];
const sentNewMessage=sameChat&&cur.msgs.length>xaRenderedChat.count&&incomingLast!==xaRenderedChat.last&&incomingLast&&incomingLast.role==='u';
if(!sameChat||sentNewMessage)xaHistoryEnd=null;
/* 機主在好友抽屜點了「語音不發」之後：舊的語音條一律降回文字，
   也不准這段就地轉換再把 [語音] 文字還魂成語音條（v1197 的漏網之魚就是它） */
const __vOff=(function(){try{return DB.get('voiceFreq','normal')==='off'}catch(e){return false}})();
// 舊資料裡以文字存下的語音，渲染時就地轉成語音條
try{
 let _ch=false;const _o=[];
 const legacyPage=xaChatPageBounds(cur.msgs.length,xaHistoryEnd);
 cur.msgs.slice(legacyPage.start,legacyPage.end).forEach(m=>{
  if(!__vOff&&m&&m.type==='text'&&m.role!=='u'&&m.content){/* v1214：原本寫成 _vOff（沒這個變數），整段就地轉換直接被 ReferenceError 吞掉 */
   // A plain legacy bubble need not be reparsed on every DOM refresh.
   if(xaParsedLegacyText.get(m)===m.content){_o.push(m);return;}
   const pp=parseReply(m.content);
   if(pp.length>1||(pp[0]&&pp[0].type!=='text')){
    pp.forEach((x,xi)=>_o.push({replyBatch:m.replyBatch,sentAt:m.sentAt,role:'a',type:x.type,content:x.content,time:m.time,quote:m.quote,tr:m.tr,think:xi===0?m.think:undefined,thinkOpen:xi===0?m.thinkOpen:undefined}));/* v1214：拆成多條時想法掛在第一條，不再憑空消失 */
    _ch=true;return;
   }
   xaParsedLegacyText.set(m,m.content);
  }
  _o.push(m);
 });
 if(_ch){
  const oldCount=legacyPage.end-legacyPage.start;
  cur.msgs.splice(legacyPage.start,oldCount,..._o);
  if(xaHistoryEnd!==null)xaHistoryEnd=legacyPage.start+_o.length;
  try{DB.set('chars',chars);}catch(e){}
 }
}catch(e){}
const userAvatarHtml=userProfile.avatar?`<img src="${userProfile.avatar}">`:(userProfile.name||'我').slice(0,1);

const defaultTime = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
let lastRenderedCenterTime = '';
const timeMode = cur.timeDisplay || 'center';

const page=xaChatPageBounds(cur.msgs.length,xaHistoryEnd);
if(page.end===cur.msgs.length)xaHistoryEnd=null;
const historyButton=(direction,label)=>`<button type="button" class="btn ghost" style="width:auto;max-width:100%;font-size:12px" onclick="xaChatHistoryPage('${direction}')">${label}</button>`;
const olderHtml=page.start>0?`<div style="display:flex;justify-content:center;padding:8px 0">${historyButton('older','查看更早消息')}</div>`:'';
const newerHtml=page.end<cur.msgs.length?`<div style="display:flex;justify-content:center;flex-wrap:wrap;gap:8px;padding:8px 0">${historyButton('newer','查看较新消息')}${historyButton('latest','返回最新消息')}</div>`:'';
M.innerHTML=olderHtml+cur.msgs.slice(page.start,page.end).map((m,offset)=>{
const i=page.start+offset;
const msgTime = m.time || defaultTime;
if(__vOff&&m&&m.role!=='u'){
 if(m.type==='voice'){m={role:'a',type:'text',content:m.content,time:m.time,quote:m.quote,tr:m.tr,think:m.think,thinkOpen:m.thinkOpen};}
 else if(m.type==='text'&&/\[語音\]|[（(][^）)\n]{0,8}語音[)）]/.test(m.content||'')){m={role:'a',type:'text',content:m.content.replace(/\[語音\]\s*/g,'').replace(/[（(][^）)\n]{0,8}語音[)）]\s*/g,''),time:m.time,quote:m.quote,tr:m.tr,think:m.think,thinkOpen:m.thinkOpen};}/* v1214：語音降回文字時，那條「想法」要跟著走，不然畫面上看不到（資料一直在） */
}

if(m.type==='recalled'){
  const who=m.role==='u'?'妳':(cur.remark||cur.name);
  return`<div class="m sys-recall"><span class="sys-text">${who} 撤回了一條消息</span></div>`;
}

// User 頭像完全與微信「我」的頭像保持一致；AI 頭像支持點擊查看朋友圈
const av=m.role==='u'?userAvatarHtml:(cur.avatar?`<img src="${cur.avatar}">`:(cur.name||'?').slice(0,1));
const __af=afClassOf(m.role);
const avClick=m.role==='u'?`onclick="openEditMyProfileModal()"`:`onclick="openCharMomentsModal()"`;
let inner='';

let quoteHtml='';
if(m.quote){
  quoteHtml=`<div class="quote-box"><span class="q-sender">${esc(m.quote.name)}:</span><span class="q-text">${esc(m.quote.content)}</span></div>`;
}

if(m.type==='card'){
  inner=cxCardHtml(m.kind,m.content);
}
else if(m.type==='workbench'){
  inner='<div class="bub"><button class="btn full ghost" onclick="XaWorkbench.launch(\''+jesc(m.content.id)+'\')">打开小应用 · '+esc(m.content.name)+'</button></div>';
}
else if(m.type==='task'){
  inner=(typeof xaTaskCardHtml==='function')?xaTaskCardHtml((m.content&&m.content.tid)||''):'<div class="bub">（這條是辦事的記錄）</div>';/* v1215 */
}
else if(m.type==='sticker'){
  const s=stickers.find(x=>x.name===m.content);
  inner=s?`<div class="bub stk"><img loading="lazy" decoding="async" src="${s.url}"></div>`:'<div class="bub">表情不可用</div>';
}
else if(m.type==='image'){
  inner=`<div class="card-img"><img loading="lazy" decoding="async" src="${m.content}"></div>`;
}
else if(m.type==='voice'){
  const dur = Math.min(60, Math.max(2, Math.round((m.content||'').length * 0.4)));
  const widthPx = Math.min(180, Math.max(76, 76 + dur * 2.5));
  inner=`<div class="voice-wrapper">
    <div class="bub voice-pill" style="width:${widthPx}px" onclick="playVoiceBubble(${i})" oncontextmenu="event.preventDefault();toggleVoiceBubble(${i})">
      <div class="voice-wave-box" id="vw_${i}">
        <span></span><span></span><span></span>
      </div>
      <span class="voice-sec">${dur}"</span>
    </div>
    <div class="voice-sub-trans ${m.showTrans ? 'show' : ''}" id="vt_${i}">
      ${esc(cleanPunct(m.role==='a'?xaStripStickerTokens(m.content):m.content))}
    </div>
  </div>`;
}
else if(m.type==='redpacket'){
  inner=(function(){const _r=rpOf(m);return `<div class="card-redpacket${m.opened?' opened':''}" data-mi="${i}" data-amt="${jesc(_r.amount)}" data-note="${jesc(_r.note)}" data-who="${jesc(rpWhoA())}" onclick="openRP(this)">
    <div class="rp-top"><div class="rp-icon">🧧</div><div><div style="font-weight:600;font-size:14px">${esc(_r.note)}</div><div class="rp-hint" style="font-size:11px;opacity:.9">${m.opened?'已開過':'點擊查看紅包'}</div></div></div>
    <div class="rp-sub">微信紅包 · ￥${esc(_r.amount)}</div>
  </div>`;}());
}
else if(m.type==='transfer'){
  inner=(function(){const _r=rpOf(m);return `<div class="card-transfer${m.opened?' opened':''}" data-mi="${i}" data-amt="${jesc(_r.amount)}" data-note="${jesc(_r.note)}" data-who="${jesc(rpWhoA())}" data-tf="1" onclick="openRP(this)">
    <div style="font-size:11px;opacity:.9">轉賬給妳</div>
    <div class="tf-amt">¥ ${esc(_r.amount)}</div>
    <div style="font-size:11px;opacity:.85">${esc(_r.note)}</div>
    <div class="tf-sub rp-hint">${m.opened?'已收賬':'微信轉賬 · 點開看明細'}</div>
  </div>`;}());
}
else if(m.type==='gift'){
  inner=`<div class="card-gift">
    <div class="g-icon">${m.content.icon}</div>
    <div class="g-title">${esc(m.content.name)}</div>
    <div class="g-desc">${esc(m.content.desc)}</div>
  </div>`;
}
else if(m.type==='contact'){
  inner=`<div class="card-contact" onclick="openContactChar('${m.content.id}')">
    <div class="cc-top">
      <div class="cc-av">${m.content.avatar?`<img src="${m.content.avatar}">`:'👤'}</div>
      <div><div class="cc-name">${esc(m.content.name)}</div><div style="font-size:10px;color:var(--ink-soft)">個人名片</div></div>
    </div>
    <div class="cc-tag">點擊切換與該角色對話</div>
  </div>`;
}
else if(m.type==='location'){
  inner='<div class="bub loc-bub" onclick="openLocPreview(' + i + ')"><div class="card-loc"><div class="loc-map"><div class="loc-park"></div><div class="loc-pulse"></div><span class="loc-pin">📍</span></div><div class="loc-info"><div class="loc-t">' + esc(m.content.title) + '</div><div class="loc-d">' + esc(m.content.desc) + '</div><div class="loc-go">查看 ›</div></div></div></div>';
}
else if(m.type==='file'){
  inner=`<div class="card-file" onclick="xaOpenChatFile(${i})">
    <div class="f-icon">${getFileIcon(m.content.ext||'')}</div>
    <div>
      <div class="f-name">${esc(m.content.name)}</div>
      <div class="f-size">${esc(m.content.size)} · 點擊查看</div>
    </div>
  </div>`;
}
else if(m.type==='call'){
  const hasDuration=typeof m.durationSeconds==='number'&&Number.isFinite(m.durationSeconds)&&m.durationSeconds>=0;
  inner=hasDuration?`<div class="bub"><div class="card-call"><span>📞</span><span>通話時長 <strong style="font-variant-numeric:tabular-nums;white-space:nowrap">${esc(fmtDur(m.durationSeconds))}</strong></span></div></div>`:`<div class="bub"><div class="card-call"><span>📞</span><span>${esc(m.content)}</span></div></div>`;
}
else{
  const visibleText=m.role==='a'&&m.type==='text'?xaStripStickerTokens(window.XaChatTools?.stripReviewPrefix(m.content)??m.content):m.content;
  inner=`<div class="bub">${esc(cleanPunct(visibleText))}</div>${quoteHtml}`;
}

if(m.tr&&m.role!=='u'){
  inner+=`<div class="m-tr-line" style="margin-top:4px;font-size:11px;line-height:1.55;color:var(--ink-soft);opacity:.72;padding:0 3px;word-break:break-word">${esc(xaStripStickerTokens(m.tr))}</div>`;
}
if(m.role!=='u'&&m.think&&(typeof cotOn==='function'?cotOn(cur):false)){
  try{inner=(typeof cotBarHtml==='function'?cotBarHtml(m,i):'')+inner;}catch(e){}
}

// 根據設定計算時間渲染位置
let centerTimeHtml = '';
let sideTimeHtml = '';
if(timeMode === 'center'){
  if(msgTime !== lastRenderedCenterTime){
    centerTimeHtml = `<div class="msg-center-time"><span>${msgTime}</span></div>`;
    lastRenderedCenterTime = msgTime;
  }
}else if(timeMode === 'side'){
  sideTimeHtml = `<div class="time-side-text">${msgTime}</div>`;
}

let readStatusHtml='';
if(cur.showReadStatus&&m.role==='u'){
  readStatusHtml=`<div class="read-status">已讀</div>`;
}

return`${centerTimeHtml}<div class="m ${m.role}" data-idx="${i}" oncontextmenu="openMsgMenu(event,${i})" ontouchstart="handleTouchStart(event,${i})" ontouchmove="handleTouchEnd(event)" ontouchcancel="handleTouchEnd(event)" ontouchend="handleTouchEnd(event)">
  <div class="mav${__af}" ${avClick}>${av}</div>
  <div class="m-body">${inner}${sideTimeHtml}${readStatusHtml}</div>
</div>`;
}).join('')+newerHtml;
try{cxScan(M);}catch(e){}
if(cur._typing&&page.end===cur.msgs.length){
 M.insertAdjacentHTML('beforeend','<div class="m a"><div class="mav'+afClassOf('a')+'">'+(cur.avatar?`<img src="${cur.avatar}">`:(cur.name||'?').slice(0,1))+'</div><div class="bub typing-bub"><i></i><i></i><i></i></div></div>');
}
if(position==='newer'&&xaHistoryEnd!==null)M.scrollTop=0;
else if(position==='older'||position==='latest'||!sameChat||sentNewMessage||(xaHistoryEnd===null&&wasAtBottom))M.scrollTop=M.scrollHeight;
else M.scrollTop=previousTop;
xaRenderedChat={c:cur,count:cur.msgs.length,last:cur.msgs[cur.msgs.length-1],typing:!!cur._typing};
}


let __kbTimer=null, __baseH=0, __kbPoll=null, __kbGuess=false, __kbGuessT=null;
let __kbRaf=null, __kbLastH=-1, __kLastMode='', __kbBusy=false, __kbForce=false, __vkH=null, __vkSeen=false;
const KB_GUESS_RATIO=0.44;   // 鍵盤高度估算比例（瀏覽器不上報高度時使用）
function __fieldFocus(){
 const a=document.activeElement;
 if(!a)return false;
 return /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable===true;
}
function __viewH(){
 const vv=window.visualViewport;
 const ih=window.innerHeight||0;
 const vh=vv?vv.height:ih;
 let h=ih||vh;
 if(vh&&vh<h)h=vh;
 return h||0;
}
function kbSyncNow(){
 if(__kbBusy)return;__kbBusy=true;
 try{
  const h=Math.round(__viewH());
  const focused=__fieldFocus();
  if(!__baseH&&h)__baseH=h;
  if(h>__baseH)__baseH=h;
  let kb=Math.max(0,Math.round(__baseH-h));
  if(__vkH!==null&&__vkH>40){       // 瀏覽器原生鍵盤高度，最準
   __vkSeen=true;kb=Math.max(0,Math.round(__vkH));__kbGuess=false;
   if(__kbPoll){clearInterval(__kbPoll);__kbPoll=null;}
  }else if(__vkH!==null&&__vkSeen){  // 原生接口說「收起了」→ 直接復原
   kb=0;__kbGuess=false;
  }else if(kb>40){
   __kbGuess=false;
   if(__kbPoll){clearInterval(__kbPoll);__kbPoll=null;}
  }else if(__kbGuess&&focused&&__baseH>400){
   kb=Math.max(240,Math.round(__baseH*KB_GUESS_RATIO));
  }
  const shrink=kb>40;
  const mode=shrink?('kb'+kb):'normal';
  if(mode===__kLastMode&&!__kbForce){__kbBusy=false;return;}
  __kbForce=false;   // 沒變化就不要碰 DOM
  __kLastMode=mode;
  const phone=document.getElementById('phone');
  const body=document.body;
  if(phone){
   if(shrink){
    const hh=Math.max(300,Math.round((__baseH||h)-kb-6));
    if(hh!==__kbLastH){phone.style.height=hh+'px';phone.style.maxHeight=hh+'px';__kbLastH=hh;}
    if(body)body.style.alignItems='flex-start';
   }else{
    phone.style.height='';phone.style.maxHeight='';__kbLastH=-1;
    if(body)body.style.alignItems='center';
   }
  }
  document.documentElement.style.setProperty('--kb',kb+'px');
  const isX=document.getElementById('xapp')&&document.getElementById('xapp').classList.contains('on');
  const ax=document.activeElement;
  const xTyping=!!(ax&&ax.closest&&ax.closest('#xapp')&&/^(INPUT|TEXTAREA)$/.test(ax.tagName));
  if(body){body.classList.toggle('kb-x',shrink&&isX&&xTyping);body.classList.toggle('kb-on',shrink);}
  const scr=document.getElementById('screen');if(scr&&scr.scrollTop)scr.scrollTop=0;
  if(shrink&&focused){
   const a=document.activeElement;
   if(a&&a.closest&&a.closest('#chat')){
    const mm=document.getElementById('msgs');
    if(mm)requestAnimationFrame(()=>{mm.scrollTop=mm.scrollHeight;});
   }
  }
 }catch(e){}finally{__kbBusy=false;}
}
function vkSetup(){
 const vk=navigator.virtualKeyboard;
 if(!vk)return;
 try{vk.overlaysContent=true;}catch(e){}
 const upd=()=>{try{__vkH=Math.round(vk.boundingRect.height||0);}catch(e){__vkH=null;}kbSyncRaf(true);};
 try{vk.addEventListener('geometrychange',upd);}catch(e){}
 upd();
}
function kbHide(){
 const a=document.activeElement;
 if(a&&a.blur)try{a.blur();}catch(e){}
 __kbGuess=false;__vkH=0;__vkSeen=false;__kbForce=true;kbSyncRaf(true);
}
function kbSyncRaf(force){
 if(force)__kbForce=true;
 if(__kbRaf)return;
 __kbRaf=requestAnimationFrame(()=>{__kbRaf=null;kbSyncNow();});
}
function kbSync(){clearTimeout(__kbTimer);__kbTimer=setTimeout(kbSyncRaf,80);}
function kbPollStart(){
 if(__kbPoll)return;
 let n=0;
 __kbPoll=setInterval(()=>{
  n++;
  if(n>8||!__fieldFocus()){clearInterval(__kbPoll);__kbPoll=null;return;}
  kbSyncNow();
 },700);
}
window.addEventListener('resize',()=>{kbSync();kbPollStart();});
window.addEventListener('orientationchange',()=>{__baseH=0;setTimeout(kbSyncRaf,250);setTimeout(kbSyncRaf,600);});
document.addEventListener('focusin',()=>{
 kbSyncRaf();setTimeout(kbSyncRaf,200);kbPollStart();
 clearTimeout(__kbGuessT);
 __kbGuessT=setTimeout(()=>{
  if(__fieldFocus()&&Math.max(0,Math.round(__baseH-__viewH()))<=40){
   __kbGuess=true;kbSyncRaf();
  }
 },260);
});
/* 任何輸入框取得焦點後，若被鍵盤擋住 → 自己滾出來（不依賴蘋果適配） */
let __kbNudgeT=null;
function kbRevealFocused(){
 try{
  const a=document.activeElement;
  if(!a||!/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
  if(!a.getBoundingClientRect)return;
  const vh=Math.max(1,Math.round(__viewH()));
  const r=a.getBoundingClientRect();
  if(r.height<=0)return;
  const over=Math.round(r.bottom-vh+8);
  if(over<=2&&r.top>=0)return;
  let sc=a.parentElement;
  while(sc&&sc!==document.body){
   const cs=getComputedStyle(sc);
   if(/(auto|scroll)/.test(cs.overflowY)&&sc.scrollHeight>sc.clientHeight+8){
    if(over>2)sc.scrollTop=sc.scrollTop+over;
    else if(r.top<0)sc.scrollTop=sc.scrollTop+Math.round(r.top)-8;
    return;
   }
   sc=sc.parentElement;
  }
  if(over>2)window.scrollBy(0,over);
  else if(r.top<0)window.scrollBy(0,Math.round(r.top)-8);
  try{a.scrollIntoView({block:'nearest'});}catch(e){}
 }catch(e){}
}
document.addEventListener('focusin',function(){
 clearTimeout(__kbNudgeT);
 __kbNudgeT=setTimeout(kbRevealFocused,300);
 setTimeout(kbRevealFocused,900);
},true);
try{if(window.visualViewport)window.visualViewport.addEventListener('resize',function(){clearTimeout(__kbNudgeT);__kbNudgeT=setTimeout(kbRevealFocused,180);},{passive:true});}catch(e){}
document.addEventListener('focusout',()=>{
 clearTimeout(__kbGuessT);__kbGuess=false;
 setTimeout(()=>kbSyncRaf(true),120);setTimeout(()=>kbSyncRaf(true),420);
});
/* 點到輸入框以外的任何地方 → 收起鍵盤並立刻復原版面 */
document.addEventListener('pointerdown',function(e){
 if(__kLastMode.indexOf('kb')!==0)return;
 const a=document.activeElement;
 if(!a||!__fieldFocus())return;
 const t=e.target;
 if(!t)return;
 if(t===a||a.contains(t))return;
 if(t.closest&&t.closest('input,textarea,select,[contenteditable]'))return;
 try{a.blur();}catch(err){}
 setTimeout(()=>{if(!__fieldFocus()){__kbGuess=false;__kbLastH=-1;kbSyncRaf();}},60);
},true);
/* 切換頁面 / 回到桌面時，一律復原 */
window.addEventListener('pageshow',()=>{__kbGuess=false;__baseH=0;setTimeout(kbSyncRaf,60);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){__kbGuess=false;}else xaRefreshChatOnResume();});
window.addEventListener('pageshow',xaRefreshChatOnResume);
window.addEventListener('focus',xaRefreshChatOnResume);
window.addEventListener('load',()=>{vkSetup();setTimeout(kbSyncRaf,200);});
if(window.visualViewport){try{visualViewport.addEventListener('resize',kbSync);visualViewport.addEventListener('scroll',kbSync);}catch(e){}}

document.addEventListener('keydown',function(e){
 if(e.key!=='Enter')return;
 const inp=document.getElementById('xQInp');
 if(!inp)return;
 if(document.activeElement!==inp)return;
 v1215Enter(e,xaDoSearch);/* v1215：改成統一入口，順帶掐掉瀏覽器補發的那記點擊 */
},true);
function esc(t){return(t||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function jesc(t){return esc((t||'').toString().replace(/\\/g,'\\\\').replace(/'/g,"\\'"))}


let __vAudio=null,__vKey='';
function playVoiceBubble(idx){
 const m=cur&&cur.msgs?cur.msgs[idx]:null; if(!m)return;
 const text=m.role==='a'?xaStripStickerTokens(m.content):m.content||'';
 if(!text)return;
 const key=(cur.id||'')+':'+idx+':'+text.slice(0,20);
 if(__vAudio&&__vKey===key){
  try{ if(__vAudio.paused){__vAudio.play();}else{__vAudio.pause();__vAudio.currentTime=0;} }catch(e){}
  return;
 }
 let cfg={};try{cfg=DB.get('ttsConfig',{})||{}}catch(e){}
 if(!cfg.key||!cfg.group){toast('先去「設置」填 MiniMax 的 Key 和 GroupId');return;}
 const vw=document.getElementById('vw_'+idx);
 if(vw)vw.classList.add('playing');
 minimaxSpeak(text,cfg).then(u=>{
  if(__vAudio){try{__vAudio.pause()}catch(e){}}
  __vAudio=new Audio(u);__vKey=key;
  __vAudio.onended=()=>{if(vw)vw.classList.remove('playing');};
  __vAudio.onerror=()=>{if(vw)vw.classList.remove('playing');};
  __vAudio.play().catch(()=>{if(vw)vw.classList.remove('playing');});
 }).catch(e=>{if(vw)vw.classList.remove('playing');toast('語音合成失敗：'+(e&&e.message?e.message.slice(0,40):'未知'));});
}

function toggleVoiceBubble(idx){
  const m=cur.msgs[idx];if(!m)return;
  m.showTrans=!m.showTrans;
  save();
  const vt=document.getElementById(`vt_${idx}`);
  const vw=document.getElementById(`vw_${idx}`);
  if(vt)vt.classList.toggle('show',m.showTrans);
  if(vw){
    vw.classList.add('playing');
    setTimeout(()=>{vw.classList.remove('playing')},2000);
  }
}

function getFileIcon(ext){
  const e=(ext||'').toUpperCase();
  if(['JPG','PNG','GIF','WEBP'].includes(e))return'🖼️';
  if(['PDF'].includes(e))return'📕';
  if(['DOC','DOCX'].includes(e))return'📘';
  if(['XLS','XLSX'].includes(e))return'📗';
  if(['ZIP','RAR','7Z'].includes(e))return'📦';
  if(['MP3','WAV','M4A'].includes(e))return'🎵';
  if(['MP4','MOV'].includes(e))return'🎬';
  return'📄';
}

function downloadOrOpenFile(name, data){
  if(data){
    const a=document.createElement('a');
    a.href=data;a.download=name;a.click();
    toast(`正在打開/下載：${name}`);
  }else{
    toast(`文件名稱：${name}`);
  }
}



