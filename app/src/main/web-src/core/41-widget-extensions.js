/* ============================================================================
 *  d_piano_host.js — 「鋼琴」組件 AI 語音宿主补丁（小愛機 v1186）
 *  只做一件事：把元件傳上來的 say 請求交給 MiniMax TTS，並在重複點同一句時
 *  先停掉上一段，不疊加。其餘桥（ready/edit/put/pickChar/pickImg/ask）沿用既有代碼。
 *
 *  【插入位置】紧跟在既有的 cmpAsk 之後、cmpEditOpen 之前（全局腳本區，同層作用域即可）：
 *    anchor（唯一匹配）：let __cmpEditKey=null,__cmpEditSlot=null;
 *    → 把本檔整段貼在那一行前面。
 *
 *  【消息分发】在既有訊息鏈裡補一個分支（完整 anchor 見 d_piano_spec.md）：
 *    把行尾的  ...cmpAsk(d.key,d.payload);}});  改成  ...cmpAsk(d.key,d.payload); } else if(d.msg==='say'){ cmpSay(d.key,d.payload); } });
 * ========================================================================== */

let __cmpSayCur = null;          /* 目前正在播的 <audio>（宿主頂層，不在 iframe 內） */
let __cmpSayCache = {};          /* text -> blob URL，重複點同一句不再打 API */
let __cmpSaySeq = 0;             /* 防止慢回包蓋掉新請求 */

/* 主檔的 getTtsCfg 封在 lzpc 的 IIFE 內，外部不一定看得見 → 三層退回 */
function cmpTtsCfg() {
  try { if (typeof getTtsCfg === 'function') { var c0 = getTtsCfg(); if (c0) return c0; } } catch (e) {}
  try { if (typeof window.getTtsCfg === 'function') { var c1 = window.getTtsCfg(); if (c1) return c1; } } catch (e) {}
  var c = null;
  try { c = DB.get('ttsConfig', null); } catch (e) {}
  if (!c || !c.key || !c.group) {
    try { if (typeof ttsConfig !== 'undefined' && ttsConfig && ttsConfig.key && ttsConfig.group) c = ttsConfig; } catch (e) {}
  }
  return (c && c.key && c.group) ? c : null;
}

function cmpSayStop() {
  try {
    if (__cmpSayCur) { __cmpSayCur.pause(); try { __cmpSayCur.currentTime = 0; } catch (e) {} }
  } catch (e) {}
  __cmpSayCur = null;
}

function cmpSay(key, payload) {
  var text = String((payload && (payload.text || payload.prompt)) || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  var seq = ++__cmpSaySeq;
  var back = function (ok, msg) {
    if (seq !== __cmpSaySeq) return;                 /* 已被更新的請求取代，不要回嘴 */
    try { cmpPost(key, { type: 'cmpSayResult', ok: !!ok, msg: msg || '' }); } catch (e) {}
  };
  if (!text) { back(false, '沒有要唸的文字'); return; }
  var cfg = cmpTtsCfg();
  if (!cfg) { cmpSayStop(); back(false, '未配置 TTS'); return; }
  if (typeof minimaxSpeak !== 'function') { cmpSayStop(); back(false, '未配置 TTS'); return; }

  var fire = function (u) {
    if (seq !== __cmpSaySeq) { try { if (!__cmpSayCacheUsed(u)) URL.revokeObjectURL(u); } catch (e) {} return; }
    try {
      cmpSayStop();                                  /* 同一句重複點：先停上一段再播，不准疊加 */
      var au = new Audio(u);
      au.preload = 'auto';
      __cmpSayCur = au;
      var rel = function () { if (__cmpSayCur === au) __cmpSayCur = null; };
      au.addEventListener('ended', rel);
      au.addEventListener('error', function () { rel(); back(false, '音頻放不出來'); });
      var pr = null;
      try { pr = au.play(); } catch (e) { rel(); back(false, '播放失敗'); return; }
      if (pr && typeof pr.then === 'function') {
        pr.then(function () { back(true, 'playing'); },
                function () { rel(); back(false, '被瀏覽器擋住點擊'); });
      } else {
        back(true, 'playing');
      }
    } catch (e) { back(false, '播放失敗'); }
  };

  if (__cmpSayCache[text]) { fire(__cmpSayCache[text]); return; }

  minimaxSpeak(text, cfg).then(function (u) {
    __cmpSayCache[text] = u;
    var ks = Object.keys(__cmpSayCache);
    if (ks.length > 8) {                             /* 小快取，避免 blob URL 暴增 */
      try { URL.revokeObjectURL(__cmpSayCache[ks[0]]); } catch (e) {}
      delete __cmpSayCache[ks[0]];
    }
    fire(u);
  }).catch(function (e) {
    back(false, String((e && e.message) || '語音失敗').slice(0, 40));
  });
}

/* fire() 裡用到：判斷這個 URL 是不是快取裡的（快取中的不能 revoke） */
function __cmpSayCacheUsed(u) {
  try { for (var k in __cmpSayCache) { if (__cmpSayCache[k] === u) return true; } } catch (e) {}
  return false;
}

/* 讓宿主其他流程（關桌面頁、卸載 iframe、重新彈新語音）也能主動停掉當前这句 */
window.__cmpSayStop = cmpSayStop;
let __cmpEditKey=null,__cmpEditSlot=null;
function cmpEditOpen(key,slot,label,cur){
 __cmpEditKey=key;__cmpEditSlot=slot||key;
 modal(`<h3>${esc(label||'修改文字')}</h3>
 <textarea id="cmpEditArea" style="min-height:96px">${esc(cur||'')}</textarea>
 <div class="row" style="gap:8px">
  <button class="btn full" onclick="cmpEditSend()">保存</button>
  <button class="btn full ghost" onclick="closeModal();cmpEditCancel()">取消</button>
 </div>`);
 setTimeout(function(){try{document.getElementById('cmpEditArea').focus();}catch(e){}},120);
}
function cmpEditSend(){
 const k=__cmpEditKey,s=__cmpEditSlot;__cmpEditKey=null;__cmpEditSlot=null;
 const el=document.getElementById('cmpEditArea');if(!el||!k)return;
 const v=el.value;closeModal();cmpPost(k,{type:'cmpEdit',k:s,v:v});
}
function cmpEditCancel(){
 const k=__cmpEditKey,s=__cmpEditSlot;__cmpEditKey=null;__cmpEditSlot=null;
 if(k)cmpPost(k,{type:'cmpEdit',k:s,v:null});
}
window.addEventListener('message',function(e){var d=e.data||{};if(d.type!=='cmp')return;if(d.msg==='edit'){cmpEditOpen(d.key,d.k,d.label,d.cur);}else if(d.msg==='ready'){cmpCtx(d.key);setTimeout(function(){cmpHydrate(d.key);},80);}else if(d.msg==='put'){cmpPut(d.key,d.k,d.v);}else if(d.msg==='pickChar'){cmpOpenChar(d.key);}else if(d.msg==='pickImg'){cmpPickImg(d.key,d.slot);}else if(d.msg==='ask'){if(d.key!=='qqshow')cmpAsk(d.key,d.payload);/* QQ秀左欄不許 trigger 現編 */}else if(d.msg==='say'){cmpSay(d.key,d.payload);}});

function renderGhall(){
 const box=document.getElementById('ghList'); if(!box)return;
 box.innerHTML=GH_LIST.map(function(g){
  const last=DB.get('ghLast_'+g.key,0);
  return '<div class="gh-card"'+(g.key==='night-market'?' data-night-market-card tabindex="0" role="button" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click()}"':'')+' onclick="ghOpen(\''+g.key+'\')">'
   +'<div class="gh-ic">'+g.emoji+'</div>'
   +'<div class="gh-t">'+esc(g.name)+'</div>'
   +'<div class="gh-d">'+esc(g.desc)+'</div>'
   +'<div class="gh-m"><span class="gh-tag">'+esc(g.tag)+'</span>'+(last?'<span class="gh-last">上次 '+esc(String(last))+'</span>':'')+'</div>'
   +'</div>';
 }).join('');
}
function ghDecode(k){
 const b=GH_GAMES[k];if(!b)return '';
 try{var bin=atob(b),bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder('utf-8').decode(bytes);}catch(e){return '';}
}
function ghOpen(k){
 if(k==='night-market'&&window.__openNightMarket){window.__openNightMarket();return;}
 const g=GH_LIST.find(function(x){return x.key===k;})||GH_LIST[0];
 const html=ghDecode(g.key);
 const f=document.getElementById('ghFrame');
 const wrap=document.getElementById('ghPlay');
 if(!f||!wrap)return;
 const title=document.getElementById('ghPlayTitle'); if(title)title.textContent=g.name;
 wrap.style.display='flex';
 f.__mounted='';
 f.removeAttribute('srcdoc');
 f.srcdoc='<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><style>html,body{margin:0;padding:0;height:100%;background:#f3efe6;overflow:hidden}</style></head><body>'+html+'</body></html>';
 __ghKey=g.key;
 setTimeout(function(){ghSendProfile();ghSendTalks();},300);
}
function ghClose(){
 const wrap=document.getElementById('ghPlay'); if(wrap)wrap.style.display='none';
 const f=document.getElementById('ghFrame');
 if(f){try{f.srcdoc='';}catch(e){}}
 __ghKey=null;
}
function ghReload(){if(__ghKey)ghOpen(__ghKey);}
window.addEventListener('message',function(e){
 const d=e.data||{};
 if(d.type==='ghExit')ghClose();
 if(d.type==='ghReady'){ghSendProfile();ghSendTalks();}
});
/* ---- 遊戲廳：選角色 / AI 寫台詞 ---- */
function ghChar(){const id=DB.get('ghChar','');if(!id)return null;return (chars||[]).find(function(c){return c.id===id;})||null;}
function ghCharName(){const c=ghChar();return c?(c.remark||c.name):'';}
function ghAiStore(k){return DB.get('ghAi_'+k,null);}
function ghPost(obj){const f=document.getElementById('ghFrame');try{if(f&&f.contentWindow)f.contentWindow.postMessage(obj,'*');}catch(e){}}
function ghSendProfile(){const n=ghCharName();if(n)ghPost({type:'ghProfile',name:n});}
function ghSendTalks(){const d=ghAiStore(__ghKey);if(d&&d.data&&d.name)ghPost({type:'ghTalks',name:d.name,data:d.data});}
function ghSheet(){return document.getElementById('ghSheet');}
function ghSheetClose(){const s=ghSheet();if(s)s.style.display='none';}
function ghSay(t){
 let el=document.getElementById('ghSay');
 if(!el){el=document.createElement('div');el.id='ghSay';document.getElementById('ghPlay').appendChild(el);}
 el.textContent=t;el.style.display='block';
 clearTimeout(window.__ghSayT);
 window.__ghSayT=setTimeout(function(){el.style.display='none';},2600);
}
function ghPickChar(id){
 DB.set('ghChar',id);
 const c=(chars||[]).find(function(x){return x.id===id;});
 const d=ghAiStore(__ghKey);
 if(d){d.name=ghCharName()||'林慕辰';DB.set('ghAi_'+__ghKey,d);ghSendTalks();}
 ghSendProfile();ghAiPanel();
 ghSay(c?('這局陪你的是「'+(c.remark||c.name)+'」'):'已改回預設對手');
}
function ghAiPanel(){
 const cur=DB.get('ghChar','');
 const cs=chars||[];
 const rows=(cs.length?cs.map(function(c){
  const on=c.id===cur;
  return '<div class="gh-row'+(on?' on':'')+'" onclick="ghPickChar(\''+c.id+'\')">'
   +'<div style="flex:1;min-width:0"><div class="gh-row-t">'+esc(c.remark||c.name)+'</div>'
   +'<div class="gh-row-s">'+esc(((c.tags||[]).join(' / '))||(c.setting?String(c.setting).replace(/\s+/g,' ').slice(0,28)+'…':'（沒有設定）'))+'</div></div>'
   +'<div class="gh-tick">'+(on?'✓':'')+'</div></div>';
 }).join(''):'<div style="padding:14px 4px;font-size:12px;color:#8b9180;text-align:center">通訊錄裡還沒有 AI 角色，先去微信建一個</div>');
 const has=!!ghAiStore(__ghKey);
 const s=ghSheet();
 if(!s)return;
 s.querySelector('#ghSheetIn').innerHTML=
  '<div class="gh-sh-t">選個對手</div>'
  +'<div class="gh-sh-s">遊戲本身不會說話。選了角色，他的名字會出現在遊戲裡；再按下面的按鈕，讓 AI 照他的性格寫台詞。</div>'
  +'<div class="gh-rows">'+rows+'</div>'
  +'<button class="gh-sh-btn" onclick="ghGenTalks()">讓 AI 照他的性格寫台詞</button>'
  +(has?'<button class="gh-sh-btn ghost" onclick="ghClearTalks()">清除 AI 台詞（回內建）</button>':'')
  +'<button class="gh-sh-btn ghost" onclick="ghSheetClose()">關閉</button>';
 s.style.display='flex';
}
function ghClearTalks(){
 if(__ghKey)localStorage.removeItem('ghAi_'+__ghKey);
 ghSheetClose();
 ghSay('已清掉 AI 台詞，重開遊戲就回內建版本');
}
async function ghGenTalks(){
 const key=__ghKey||'gomoku';
 const c=ghChar();
 const nm=ghCharName()||'林慕辰';
 const st=c?String(c.setting||'').slice(0,1400):'話少、冷幽默、嘴上有點毒但心軟。';
 const idx=aiguApiIdx();
 if(idx<0||!apis[idx])return ghSay('先去設置裡填 API 再來');
 ghSheetClose();ghSay('正在讓 AI 寫台詞…');
 let spec='';
 if(key==='gomoku'){
  spec='輸出 JSON 物件，鍵名固定：init（1 句開場，可含括號動作）、win（你輸給他時他說）、lose（他輸了說的）、think（思考時的低語）、surprise（被你的妙手嚇到）、calm（讓你慢下來）、undo_accept（同意悔棋）、undo_refuse（拒絕悔棋）、emoji_react（你發表情時回應）、gift_react（你送東西時）、nerf_react（你按放水時）。除 init 一句外，其餘每鍵為 3 句字串陣列。';
 }else{
  spec='輸出 JSON 物件，鍵名固定：start_p（輪到你時他催你）、start_c（輪到他時他說）、line_p（你消行時他吐槽）、line_c（他消行時得意）、danger（你堆太高時嘲）、win_p（他輸了說）、win_c（他贏了說）。每鍵為 3 句字串陣列。';
 }
 const prompt='你在替一款小遊戲寫對手的台詞，對手是「'+nm+'」。\n角色設定：'+st+'\n'
  +'每句 8~24 字，口語、有具體動作或生活細節、符合角色性格；不要八股、不要哲理收尾、不要複述外貌。\n'
  +spec+'\n只輸出 JSON，不要代碼塊與解釋，繁體中文。';
 try{
  const raw=await sendChat(apis[idx],[{role:'user',content:prompt}]);
  const a=raw.indexOf('{'),b=raw.lastIndexOf('}');
  if(a<0||b<a)throw new Error('AI 沒按要求回 JSON');
  const obj=JSON.parse(raw.slice(a,b+1));
  const data={};
  if(key==='gomoku'){
   Object.keys({init:1,win:1,lose:1,think:1,surprise:1,calm:1,undo_accept:1,undo_refuse:1,emoji_react:1,gift_react:1,nerf_react:1}).forEach(function(k){
    const v=obj[k];if(!v)return;
    if(k==='init'){data.init=[String(Array.isArray(v)?v[0]:v).trim()];return;}
    if(Array.isArray(v)&&v.length)data[k]=v.slice(0,3).map(function(t){return String(t).trim();}).filter(Boolean);
   });
  }else{
   ['start_p','start_c','line_p','line_c','danger','win_p','win_c'].forEach(function(k){
    const v=obj[k];if(Array.isArray(v)&&v.length)data[k]=v.slice(0,3).map(function(t){return String(t).trim();}).filter(Boolean);
   });
  }
  if(!Object.keys(data).length)throw new Error('AI 沒寫出可用的台詞');
  DB.set('ghAi_'+key,{charId:DB.get('ghChar',''),name:nm,data:data});
  ghSendTalks();
  ghSay('台詞寫好了，已經換上');
 }catch(e){ghSay('生成失敗：'+friendly(e));}
}

