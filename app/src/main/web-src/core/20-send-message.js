// ===== 發送消息邏輯 =====

function xaSanitize(t){
 return (t||'').toString().replace(/\uFFFD/g,'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/\u200B|\u200C|\u200D|\uFEFF/g,'').trim();
}
function buildChatHist(c){
 return c.msgs.filter(m=>m.type!=='recalled').map(m=>{
  let cc=m.content;
  if(m.type==='sticker')cc=`[表情:${m.content}]`;
  else if(m.type==='voice')cc=`[語音] ${m.content}`;
  else if(m.type==='image')cc='[圖片]';
  else if(m.type==='redpacket')cc=`[給你發了紅包: ¥${m.content.amount}，祝福語: ${m.content.note}]`;
  else if(m.type==='transfer')cc=`[給你發起轉賬: ¥${m.content.amount}，備註: ${m.content.note}]`;
  else if(m.type==='gift')cc=`[送了你一份禮物: ${m.content.name} (${m.content.desc})]`;
  else if(m.type==='contact')cc=`[推薦了名片: ${m.content.name}]`;
  else if(m.type==='location')cc=`[分享了位置: ${m.content.title}]`;
  else if(m.type==='file')cc=`[發送了文件: ${m.content.name}]`;
  else if(m.type==='call')cc='['+String(m.content||'語音通話記錄')+']';
  else if(m.type==='workbench')cc='[工作台小应用：'+String(m.content?.name||'应用')+']';
  else if(m.type==='task')cc=(typeof xaTaskLine==='function')?xaTaskLine(m.content):'[幫你辦過一件事]';/* v1215：一單收成一行，讓他知道自己剛幹了什麼 */
  else if(m.type==='card')cc='[我發了一張'+((typeof CX_LABEL!=='undefined'&&CX_LABEL[m.kind])||'組件')+'給你]';
  cc=xaSanitize(m.role==='a'&&m.type==='text'?xaStripStickerTokens(window.XaChatTools?.stripReviewPrefix(cc)??cc):m.role==='a'&&m.type==='voice'?'[語音] '+xaStripStickerTokens(m.content):cc);
  if(m.quote)cc=`(引用「${m.quote.name}」的話: "${xasani(m.quote.content)}") `+cc;
  return{role:m.role==='u'?'user':'assistant',content:cc};
 });
}
function xasani(t){return xaSanitize(t)}
function chatVisible(c){try{return !document.hidden&&cur&&cur.id===c.id&&document.getElementById('chat')&&document.getElementById('chat').classList.contains('on')}catch(e){return false}}
const AV_FRAMES=[['none','無框'],['gold','香金色'],['sakura','櫻花粉'],['neon','霓虹'],['film','拍立得'],['star','星鑽'],['ink','墨圈'],['candy','糖果'],['leaf','苔綠圈'],['wave','藍波']];
function afClassOf(role){
 let f=(role==='u')?(userProfile&&userProfile.avatarFrame):(cur&&cur.avatarFrame);
 f=AV_FRAMES.some(function(x){return x[0]===f;})?f:'none';
 return (f&&f!=='none')?(' af-'+f):'';
}
const CALL_SKINS=[['wx','微信'],['imsg','FaceTime'],['ig','Instagram'],['ins','INS 簡約'],['custom','自訂背景']];
function callSkinOf(c){var k=(c&&c.callSkin)||'wx';return CALL_SKINS.some(function(x){return x[0]===k;})?k:'wx';}
function renderCallSkins(){
 var g=document.getElementById('callSkinGrid');if(!g)return;
 var k=callSkinOf(cur);
 g.innerHTML=CALL_SKINS.map(function(x){
  return '<div class="cs-chip'+(k===x[0]?' on':'')+'" onclick="setCallSkin(\''+x[0]+'\')">'+x[1]+'</div>';
 }).join('');
}
function setCallSkin(k){if(!cur)return toast('先選一個好友');cur.callSkin=k;save();renderCallSkins();toast('通話介面：'+((CALL_SKINS.filter(function(x){return x[0]===k;})[0]||['',''])[1]));}
function uploadCallBg(inp){
 if(!cur)return toast('先選一個好友');
 var f=inp&&inp.files&&inp.files[0];if(!f)return;
 compress(f,function(d){cur.callBg=d;save();try{renderCallSkins();}catch(e){}toast('通話背景已存好，選「自訂背景」就能用');});
 inp.value='';
}
function clearCallBg(){if(!cur)return;if(cur.callBg){cur.callBg='';save();toast('已清除通話背景');}}
function callApplySkin(el){
 el=el||document.getElementById('callOverlay');if(!el)return;
 var c=(typeof callChar!=='undefined'&&callChar)?callChar:cur;
 var k=callSkinOf(c);
 var bg=(k==='custom'&&c&&c.callBg)?String(c.callBg):'';
 var vis=el.classList.contains('show')?' show':'';
 el.className='sk-'+k+((k==='custom'&&!bg)?' noimg':'')+' ph-'+(callPhase||'idle')+vis;
 el.style.backgroundImage=bg?('url("'+bg+'")'):'';
}
function replyModeOf(c){return (c&&c.replyMode)==='flash'?'flash':'auto';}
function renderReplyModeRow(){
 var row=document.getElementById('replyModeRow');if(!row)return;
 var md=replyModeOf(cur);
 row.innerHTML=[['auto','說完就回'],['flash','按⚡才回']].map(function(x){
  return '<button class="btn '+(md===x[0]?'':'ghost ')+'sm" onclick="setReplyMode(\''+x[0]+'\')">'+x[1]+'</button>';
 }).join('');
 var tip=document.getElementById('replyModeTip');
 if(tip)tip.textContent=(md==='flash')?'你發完他不會自己開口；點輸入框右邊那顆亮起來的⚡，他才會回。適合「我要把話說完再讓他回」。':'你發完他就直接回（預設）。';
}
function setReplyMode(md){if(!cur)return toast('先選一個好友');const c=cur;c.replyMode=(md==='flash')?'flash':'auto';save();renderReplyModeRow();respNeed();toast(md==='flash'?'改成按⚡才回':'改回說完就回');if(c.replyMode==='auto'&&!c._replying&&!(c._q>0)&&c.msgs?.at(-1)?.role==='u')scheduleAutoReply(c);}
function respNeed(){
 try{
  var b=document.querySelector('#inbar .ibtn.resp');if(!b)return;
  var need=replyModeOf(cur)==='flash'&&cur&&cur.msgs&&cur.msgs.length&&cur.msgs[cur.msgs.length-1].role==='u';
  b.classList.toggle('need',!!need);
 }catch(e){}
}
function renderAvatarFrames(){
 ['other','me'].forEach(function(who){
  const box=document.getElementById(who==='me'?'afGridMe':'afGridOther');
  if(!box)return;
  const f=who==='me'?(userProfile.avatarFrame||'none'):((cur&&cur.avatarFrame)||'none');
  const av=who==='me'?(userProfile.avatar||'我'):((cur&&cur.avatar)||((cur&&cur.name||'?').slice(0,1)));
  box.innerHTML=AV_FRAMES.map(function(x){
   const k=x[0];
   const inner=(av&&String(av).length>40)?'<img src="'+av+'">':esc(String(av||'?').slice(0,1));
   return '<div class="af-chip'+(f===k?' on':'')+'" onclick="setAvatarFrame(\''+who+'\',\''+k+'\')"><div class="mav'+(k!=='none'?' af-'+k:'')+'">'+inner+'</div><span>'+x[1]+'</span></div>';
  }).join('');
 });
}
function setAvatarFrame(who,f){
 const nm=(AV_FRAMES.filter(function(x){return x[0]===f;})[0]||['',''])[1];
 if(who==='me'){
  userProfile.avatarFrame=f;
  try{DB.set('userProfile',userProfile);}catch(e){}
  try{renderMeAvatar();}catch(e){}
 }else{
  if(!cur)return toast('先選一個好友');
  cur.avatarFrame=f;save();
 }
 renderAvatarFrames();
 try{renderMsgs();}catch(e){}
 toast(nm==='無框'?'已取下頭像框':'頭像框：'+nm);
}

function scheduleAutoReply(c){
 if(!c||c.blocked)return;
 if(!activeApi()){if(chatVisible(c))toast('请先配置模型接口');return;}
 c._q=(c._q||0)+1;
 if(c._replying)return;
 window.XaPerception?.interrupt?.(c);
 runAutoReply(c);
}
async function runAutoReply(c){
 c._replying=true;c._typing=true;
 const lease=String(c.id)+'-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 const hold=Promise.resolve().then(()=>window.xaPerceptionRpc?.('reply_hold',{lease})).catch(()=>null);
 try{
  await hold;
  if(chatVisible(c))renderMsgs();
  const cfg=activeApi();
  while((c._q||0)>0){
   // Briefly coalesce rapid bubbles, then snapshot all messages already queued.
   await new Promise(r=>setTimeout(r,120));
   c._q=0;
   const hist=buildChatHist(c);
   if(!hist.length){c._q=0;break;}
   /* v1212：這條才是「說完就回」的主路。v1211 只把思維鏈接在按 ⚡ 那條路上，所以多數人開了也看不到 */
   const _cotP=(typeof cotAsk==='function')?cotAsk(c,cfg):null;
   const perceptionContext=await window.XaPerception?.chatContext(c);
   const capability=perceptionContext?.prompt||'\n【应用能力】你不必等用户先发消息才能联系对方。小爱机支持后台感知和角色主动发消息：后台感知启用并选中你时，你可以在后续感知中根据自己的想法、关心、分享欲或约定主动开启聊天，也可以选择不说话。当前角色的后台感知未启用或暂未连接时，需在设置中开启并选择该角色，不能把当前状态误解为 AI 天生无法主动发消息。不要声称已经安排了未登记的定时消息。';
   const replyController=new AbortController();
   const replyTimer=setTimeout(()=>replyController.abort(),120000);
   let reply;
   try{reply=await sendChat(cfg,[{role:'system',content:buildSys(c)+capability},...hist],{signal:replyController.signal});}
   finally{clearTimeout(replyTimer);}
   if(perceptionContext)reply=await window.XaPerception.chatResult(c,reply,perceptionContext);
   const toolReply=window.XaChatTools?.consume(c,reply,{silent:true});
   if(typeof toolReply==='string'&&toolReply!==reply){
    reply=toolReply;
    if(!reply.trim()){c._typing=false;if(chatVisible(c))renderMsgs();continue;}
   }
   const sentAt=Date.now();
   const nowT=new Date(sentAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
   const replyBatch=lease+'-'+c.msgs.length;
   const parts=parseReplyF(reply,c).map(p=>({role:'a',time:nowT,...p,replyBatch,sentAt}));
   if(!parts.length){
    /* 接口回了空的、或整則被閘門摘光：留一句看得見的話，不要讓視窗一聲不響 */
    var _raw=xaStripStickerTokens(reply).replace(/\[(紅包|轉賬|轉帳|位置|語音|語音訊息)\][ \t]*/g,' ').replace(/\[[^\]\n]{0,24}\]/g,' ').replace(/\s+/g,' ').trim();
    if(typeof v1208Note==='function')v1208Note(_raw?'回覆被本機摘光了':'接口回來了空的');
    parts.push({role:'a',time:nowT,replyBatch,type:'text',content:_raw?_raw.slice(0,120):'（他這次沒接話——接口回了空的，再發一句試試）'});
   }
   try{if(typeof cotLater==='function')cotLater(c,parts,_cotP);}catch(e){}/* v1212：想法慢半拍也沒關係，掛到這一輪第一句的上方 */
   parts.forEach(p=>{if(typeof p.content==='string'&&p.type!=='card')p.content=xaSanitize(p.content);c.msgs.push(p)});/* v1206：紅包／轉賬／位置的內存是物件，丟到字串清洗裡會變成 [object Object]，金額與備註就這樣不見了 */
   try{cxHarvest(c,parts);}catch(e){}
   c._typing=false;
   if(!chatVisible(c))c.unread=(c.unread||0)+parts.length;
   save();
   if(document.hidden)try{
    const preview=parts.filter(p=>p.type==='text'||p.type==='voice').map(p=>String(p.content||'')).join(' ').slice(0,120);
    window.xaNotifyPost?.(c.remark||c.name,preview||'收到新消息','chat');
   }catch(e){}
   if(chatVisible(c))renderMsgs();
   else{
    try{renderChars();renderContacts();}catch(e){}
    try{if(document.getElementById('wechat')&&document.getElementById('wechat').classList.contains('on')){} }catch(e){}
   }
   if(typeof maybeSummarize==='function'){try{maybeSummarize(c)}catch(e){}}
   try{maybeAiCall(c);}catch(e){}
   if((c._q||0)>0){c._typing=true;if(chatVisible(c))renderMsgs();}
  }
 }catch(e){
  c._typing=false;
  try{if(typeof v1208Note==='function')v1208Note(friendly(e));}catch(_n){}
  if(!/^API \d{3}\b/.test(e?.message||'')){
   try{xaLog('err','聊天回信失敗：'+(window.xaLogError?.(e)||'Error'));}catch(_l){}
  }
  if(chatVisible(c)){toast(friendly(e));renderMsgs();}
 }finally{
  const needsTypingRefresh=!!c._typing;
  c._typing=false;c._replying=false;save();
  hold.then(()=>window.xaPerceptionRpc?.('reply_release',{lease})).catch(()=>{});
  if(needsTypingRefresh&&chatVisible(c))renderMsgs();
 }
}

function sendUser(overlayText){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑，無法發送消息');
const inp=document.getElementById('inp');
const fromOverlay=typeof overlayText==='string';
const t=xaSanitize(fromOverlay?overlayText:inp.value);if(!t)return;
const nowTime = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
const msg={role:'u',type:'text',content:t,time:nowTime,sentAt:Date.now()};
if(pendingQuote&&!fromOverlay){
  msg.quote=pendingQuote;
  cancelQuote();
}
window.XaPerception?.interrupt?.(cur);
cur.msgs.push(msg);cur.unread=0;save();if(!fromOverlay)inp.value='';renderMsgs();
if(window.XaChatTools?.handleUser(cur,t))return;
try{if(typeof xaTaskEntry==='function')xaTaskEntry(cur,t);}catch(e){}/* v1215：辦事是另一條車道，這裡只是遞一句話過去 */
if(replyModeOf(cur)==='flash'){try{respNeed();}catch(e){}return;}
scheduleAutoReply(cur);
}

function toggleExtra(){document.getElementById('extra').classList.toggle('open')}

function doVoice(){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑');
modal(`<h3>發送語音訊息</h3><textarea id="vt" placeholder="輸入語音文字內容…"></textarea><div class="row" style="gap:8px"><button class="btn full" onclick="(function(){const v=document.getElementById('vt').value.trim();if(v){const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});cur.msgs.push({role:'u',type:'voice',content:v,sentAt:Date.now(),time:t,showTrans:false});save();renderMsgs()}closeModal()})()">發送語音</button><button class="btn full ghost" onclick="closeModal()">取消</button></div>`);
toggleExtra();
}

function sendImageMsg(inp){
if(!cur)return toast('先選一個好友');
if(cur.blocked)return toast('對方已被妳拉黑');
const f=inp.files[0];if(!f)return;
compress(f,d=>{
  const t=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  cur.msgs.push({role:'u',type:'image',content:d,time:t,sentAt:Date.now()});
  save();renderMsgs();
});
toggleExtra();
}



