// ===== 側邊欄抽屜邏輯 =====
function openDrawer(tab){
 const _xa=document.getElementById('xapp');
 if(_xa&&_xa.classList&&_xa.classList.contains('on'))return;
 const _dt=document.getElementById('date');/* v1215：約會頁開著時，聊天側欄不許冒出來 */
 if(_dt&&_dt.classList&&_dt.classList.contains('on'))return;
if(!cur)return;
const drawer=document.getElementById('sideDrawer');
drawer.removeAttribute('inert');
drawer.classList.add('open');
document.getElementById('drawerMask').classList.add('show');
switchDrawerTab(tab||'info');
renderDrawerContent();
}
function closeDrawer(){
const drawer=document.getElementById('sideDrawer');
// A translated panel still participates in Android IME focus navigation.
if(drawer.contains(document.activeElement))document.activeElement.blur();
drawer.setAttribute('inert','');
drawer.classList.remove('open');
document.getElementById('drawerMask').classList.remove('show');
}
try{
 const _sd=document.getElementById('sideDrawer');
 new MutationObserver(()=>{
  const xa=document.getElementById('xapp');
  if(xa&&xa.classList.contains('on')&&_sd.classList.contains('open'))closeDrawer();
 }).observe(_sd,{attributes:true,attributeFilter:['class']});
}catch(e){}
function switchDrawerTab(t){
document.getElementById('tabBtnInfo').classList.toggle('active',t==='info');
document.getElementById('tabBtnBeauty').classList.toggle('active',t==='beauty');
document.getElementById('tabBtnChatSet').classList.toggle('active',t==='chatSet');
document.getElementById('tabContentInfo').style.display=t==='info'?'block':'none';
document.getElementById('tabContentBeauty').style.display=t==='beauty'?'block':'none';
document.getElementById('tabContentChatSet').style.display=t==='chatSet'?'block':'none';
}

function renderDrawerContent(){
 try{renderAvatarFrames();}catch(e){}
 try{renderCallSkins();}catch(e){}
 try{renderReplyModeRow();}catch(e){}
 try{renderCardSetting();}catch(e){}
if(!cur)return;
document.getElementById('drwName').value=cur.name||'';
document.getElementById('drwRemark').value=cur.remark||'';
document.getElementById('drwSetting').value=cur.setting||'';
const av=document.getElementById('drwAvPrev');
av.innerHTML=cur.avatar?`<img src="${cur.avatar}">`:(cur.name||'?').slice(0,1);
const wbList=document.getElementById('drwWbList');
wbList.innerHTML=wbs.map(w=>`<div class="chk ${(cur.bound||[]).includes(w.id)?'sel':''}" data-id="${w.id}" onclick="this.classList.toggle('sel')"><div class="box"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg></div>${w.name} ${w.scope==='global'?'<span class="tag g">全局</span>':''}</div>`).join('')||'<div class="sub">暫無世界書</div>';

renderChatBeautyTab();

document.getElementById('drwTag').value=cur.tag||'';
document.getElementById('drwVoiceId').value=cur.voiceId||'';
document.getElementById('drwBlockToggle').classList.toggle('on',!!cur.blocked);
renderPresetList();renderMemSetting();try{renderCotSetting();}catch(e){}
try{v1215DrawerRender();}catch(e){}/* v1215 */
try{renderLangChips();}catch(e){}
try{document.getElementById('drwTransToggle').classList.toggle('on',!!cur.translate);}catch(e){}
try{document.getElementById('drwCallToggle').classList.toggle('on',!!cur.callMe);}catch(e){}
}

function uploadCharAvatar(inp){
const f=inp.files[0];if(!f)return;
compress(f,d=>{
cur.avatar=d;save();
document.getElementById('drwAvPrev').innerHTML=`<img src="${d}">`;
updateChatHeader();
renderMsgs();
renderChars();
renderContacts();
});
}

function saveDrawerInfo(){
if(!cur)return;
cur.name=document.getElementById('drwName').value.trim()||cur.name;
cur.remark=document.getElementById('drwRemark').value.trim();
cur.setting=document.getElementById('drwSetting').value;
cur.bound=[...document.querySelectorAll('#drwWbList .chk.sel')].map(e=>e.dataset.id);
save();
updateChatHeader();
renderChars();
renderContacts();
toast('角色設定已更新');
}

function saveDrawerChatSettings(){
if(!cur)return;
cur.tag=document.getElementById('drwTag').value.trim();
cur.voiceId=document.getElementById('drwVoiceId').value.trim();
save();
renderContacts();
renderChars();
toast('對話設置已保存');
}

const XA_SPEAK_LANGS=['自動','中文','日本語','English','한국어','粵語','中文（繁體）'];
function renderLangChips(){
 const box=document.getElementById('drwLangRow');if(!box)return;
 const v=(cur&&cur.speakLang)||'自動';
 box.innerHTML=XA_SPEAK_LANGS.map(function(L){
  const on=(L===v);
  return '<span onclick="setSpeakLang(\''+L.replace(/'/g,'')+'\')" style="cursor:pointer;display:inline-block;font-size:11.5px;line-height:1;padding:7px 11px;border-radius:15px;border:1px solid '
   +(on?'#07c160;background:rgba(7,193,96,.13);color:#07c160;font-weight:700':'var(--line);background:var(--paper);color:var(--ink-soft)')+'">'+esc(L)+'</span>';
 }).join('');
}
function setSpeakLang(L){
 if(!cur)return;
 cur.speakLang=L;save();renderLangChips();
 toast(L==='自動'?'說話語言：跟隨對話原本的語言':'說話語言已改成 '+L);
}
function toggleTranslate(){
 if(!cur)return;
 cur.translate=!cur.translate;
 const el=document.getElementById('drwTransToggle');
 if(el)el.classList.toggle('on',!!cur.translate);
 save();
 toast(cur.translate?'已開啟中文翻譯，從下一則回覆開始':'已關閉中文翻譯');
}
function toggleCallMe(){
 if(!cur)return;
 cur.callMe=!cur.callMe;
 const el=document.getElementById('drwCallToggle');
 if(el)el.classList.toggle('on',!!cur.callMe);
 save();
 toast(cur.callMe?'他偶爾會自己打電話過來':'已關掉主動來電');
}
// ④ AI 主動打來：擲骰點在回覆落地之後，純隨機、無需用戶開口
const XA_CALL_PCT=0.06;            // 每則回覆落地後 6% 機率撥一通
const XA_CALL_GAP_MS=90000;        // 同一個人 90 秒內不重複撥
function maybeAiCall(c){
 try{
  if(!c||!c.callMe||c.blocked||!c.id)return;
  if(document.getElementById('callOverlay')&&document.getElementById('callOverlay').classList.contains('show'))return;
  if(document.getElementById('callPill')&&document.getElementById('callPill').style.display!=='none')return;
  const now=Date.now();
  if(c._lastAiCall&&(now-c._lastAiCall)<XA_CALL_GAP_MS)return;
  if(Math.random()>=XA_CALL_PCT)return;
  c._lastAiCall=now;
  setTimeout(function(){
   try{
    if(document.getElementById('callOverlay')&&document.getElementById('callOverlay').classList.contains('show'))return;
    if(typeof closeDrawer==='function')closeDrawer();
    incomingCall(c);
   }catch(e){}
  },1400);
 }catch(e){}
}

function toggleBlockChar(){
if(!cur)return;
cur.blocked=!cur.blocked;
document.getElementById('drwBlockToggle').classList.toggle('on',cur.blocked);
save();
updateChatHeader();
renderChars();
renderContacts();
toast(cur.blocked?'已拉黑該角色':'已解除拉黑');
}

function confirmDeleteCurChar(){
if(!confirm(`確定要刪除「${cur.remark||cur.name}」嗎？所有聊天記錄將無法復原！`))return;
const idx=chars.indexOf(cur);
if(idx>=0)chars.splice(idx,1);
cur=null;
save();
closeDrawer();
go('wechat');
renderChars();
renderContacts();
toast('已成功刪除該角色');
}

