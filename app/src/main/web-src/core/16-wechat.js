// ================= 微信四大分欄：切換 / 好友 / 朋友圈 / 加好友 =================
function switchWxTab(tab){
  const pages={chats:'wxTabChats',contacts:'wxTabContacts',moments:'wxTabMoments',me:'wxTabMe'};
  const navs={chats:'wxNavChats',contacts:'wxNavContacts',moments:'wxNavMoments',me:'wxNavMe'};
  Object.keys(pages).forEach(k=>{
    const p=document.getElementById(pages[k]); if(p)p.classList.toggle('on',k===tab);
    const b=document.getElementById(navs[k]); if(b)b.classList.toggle('on',k===tab);
  });
  if(tab==='chats')renderChars();
  else if(tab==='contacts')renderContacts();
  else if(tab==='moments')renderMoments();
  else if(tab==='me')renderMeProfile();
}

function msgPreview(m){
  if(!m)return '點擊開始聊天';
  const t=m.type||'text';
  if(t==='recalled')return '[撤回了一條消息]';
  if(t==='image')return '[圖片]';
  if(t==='sticker')return '[表情]';
  if(t==='voice')return '[語音]';
  if(t==='card')return '[組件]'; if(t==='redpacket')return '[紅包]';
  if(t==='transfer')return '[轉賬]';
  if(t==='gift')return '[禮物]';
  if(t==='file')return '[文件]';
  if(t==='loc')return '[位置]';
  if(t==='contact')return '[名片]';
  if(t==='call')return '[通話]';
  return String(m.content||'').replace(/\n/g,' ').slice(0,40);
}

function renderChars(){
  const L=document.getElementById('charList'); if(!L)return;
  if(!chars.length){
    L.innerHTML=`<div style="padding:60px 24px;text-align:center;color:var(--ink-soft);font-size:13px;line-height:1.9">
      還沒有好友<br>點右上角「＋」添加一位 AI 好友吧
    </div>`;
    return;
  }
  L.innerHTML=chars.map((c,i)=>{
    const nm=c.remark||c.name||'未命名';
    const av=c.avatar?`<img src="${c.avatar}">`:esc(nm.slice(0,1));
    const last=c.msgs&&c.msgs.length?c.msgs[c.msgs.length-1]:null;
    return `<div class="it" onclick="openChat(${i})">
      <div class="av">${av}</div>
      <div class="mid">
        <div class="nm">${esc(nm)}${c.blocked?'<span class="tag red">已拉黑</span>':''}</div>
        <div class="pv">${esc(msgPreview(last))}</div>
      </div>
      ${c.unread?`<div class="unread-badge">${c.unread>99?'99+':c.unread}</div>`:''}
    </div>`;
  }).join('');
}

function renderContacts(){
  try{npcBadge();}catch(e){}
  const box=document.getElementById('contactsUserList'); if(!box)return;
  const lab=document.getElementById('currentTagFilterLabel');
  if(lab)lab.textContent=(activeTagFilter&&activeTagFilter!=='全部')?activeTagFilter:'全部好友';
  const list=chars.map((c,i)=>({c,i})).filter(({c})=>!activeTagFilter||activeTagFilter==='全部'||(c.tags||[]).includes(activeTagFilter));
  if(!list.length){
    box.innerHTML=`<div style="padding:26px 20px;text-align:center;color:var(--ink-soft);font-size:13px;line-height:1.8">這裡還沒有好友<br>點右上角「＋」添加</div>`;
    return;
  }
  box.innerHTML=list.map(({c,i})=>{
    const nm=c.remark||c.name||'未命名';
    const av=c.avatar?`<img src="${c.avatar}">`:esc(nm.slice(0,1));
    const tags=(c.tags||[]).join(' · ');
    return `<div class="contact-item" onclick="openChat(${i})">
      <div class="av">${av}</div>
      <div class="mid">
        <span class="nm">${esc(nm)}</span>
        <span style="font-size:11px;color:var(--ink-soft)">${esc(tags)}</span>
      </div>
      ${c.unread?`<div class="unread-badge">${c.unread>99?'99+':c.unread}</div>`:''}
    </div>`;
  }).join('');
}

function refreshWechatLists(){
  renderChars();renderContacts();
  const charsTags=new Set();
  chars.forEach(c=>(c.tags||[]).forEach(t=>charsTags.add(t)));
  if(activeTagFilter&&activeTagFilter!=='全部'&&!charsTags.has(activeTagFilter))activeTagFilter='全部';
}

/* ===== v1221 對話列點擊兜底 =====
   有實測到「點好友列完全沒反應、運行日誌裡也沒有任何報錯」的手機（華為 WebView 114）：
   這種情形只可能是 click 根本沒送到列上——要嘛是列上的 onclick 在合併時掉了，
   要嘛是那顆 WebView 自己把這次觸控吞了。這裡留兩條後路，正常流程一律不碰：
   1) click 有進來、但列上找不到 onclick → 由位置或名字推回索引，直接開；
   2) 手指起落到 0.42 秒之內沒有任何 click → 當作被吞掉的點擊，補開一次。
   兩條都只認微信列表的 .it 與通訊錄的 .contact-item；滑動、長拖不會觸發。 */
(function(){
  var lastClick=0,tstart=null;
  function rowOf(t){try{return(t&&t.closest)?t.closest('#charList .it,#contactsUserList .contact-item'):null}catch(e){return null}}
  function nameOf(el){
    try{
      var n=el.querySelector('.nm');if(!n)return'';
      var g=n.cloneNode(true);
      var bad=g.querySelectorAll?g.querySelectorAll('.tag'):[];
      for(var i=0;i<bad.length;i++)bad[i].parentNode.removeChild(bad[i]);
      return String(g.textContent||'').replace(/\s+/g,' ').trim();
    }catch(e){return''}
  }
  function idxOf(el){
    var m=/openChat\(\s*(\d+)\s*\)/.exec(String(el.getAttribute('onclick')||''));
    if(m)return Number(m[1]);
    try{
      var p=el.parentNode;
      if(p&&p.id==='charList'){var k=[].slice.call(p.children).indexOf(el);if(k>=0&&k<chars.length)return k}
    }catch(e){}
    var nm=nameOf(el);
    if(nm){for(var i=0;i<chars.length;i++){
      var c=chars[i]||{};
      var t=String(c.remark||c.name||'').trim();
      if(t&&nm===t)return i;
    }}
    return -1;
  }
  function note(k,d){try{if(typeof xaLog==='function')xaLog('tap',k,d)}catch(e){}}
  document.addEventListener('click',function(e){
    var el=rowOf(e.target);if(!el)return;
    lastClick=Date.now();
    if(el.getAttribute('onclick'))return;
    var i=idxOf(el);if(i<0)return;
    note('列上沒有 onclick，改用兜底開啟','idx='+i);
    openChat(i);
  },true);
  document.addEventListener('touchstart',function(e){
    var el=rowOf(e.target);var p=e.touches&&e.touches[0];
    if(!el||!p){tstart=null;return}
    tstart={i:idxOf(el),x:p.clientX,y:p.clientY,t:Date.now()};
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!tstart)return;
    var p=e.touches&&e.touches[0];if(!p){tstart=null;return}
    if(Math.abs(p.clientX-tstart.x)>16||Math.abs(p.clientY-tstart.y)>16)tstart=null;
  },{passive:true});
  document.addEventListener('touchcancel',function(){tstart=null},{passive:true});
  document.addEventListener('touchend',function(e){
    var s=tstart;tstart=null;
    if(!s||s.i<0)return;
    var p=e.changedTouches&&e.changedTouches[0];if(!p)return;
    if(Date.now()-s.t>800)return;
    if(Math.abs(p.clientX-s.x)>16||Math.abs(p.clientY-s.y)>16)return;
    var mark=lastClick;
    setTimeout(function(){
      if(lastClick!==mark)return;
      note('WebView 沒送 click，補一次開啟','idx='+s.i);
      openChat(s.i);
    },420);
  },{passive:true});
})();

function openTagsFilterModal(){
  const tags=new Set();
  chars.forEach(c=>(c.tags||[]).forEach(t=>tags.add(t)));
  const arr=['全部',...tags];
  modal(`<h3>按標籤篩選好友</h3>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px">
    ${arr.map(t=>`<button class="btn ${t===activeTagFilter||(!activeTagFilter&&t==='全部')?'':'ghost'} sm" onclick="setTagFilter('${t}')">${esc(t)}</button>`).join('')}
  </div>
  <button class="btn full ghost" onclick="closeModal()">關閉</button>`);
}
function setTagFilter(t){
  activeTagFilter=t;
  closeModal();renderContacts();
}

// 加好友 （＝新建一個 AI 角色）
let tmpCharAvatar='';
function newChar(){
  tmpCharAvatar='';
  modal(`<h3>添加朋友（新建 AI 角色）</h3>
  <div style="text-align:center;margin-bottom:12px">
    <div class="me-av" id="ncAvPrev" style="margin:0 auto;width:64px;height:64px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:22px;color:var(--ink-soft)" onclick="document.getElementById('ncAvFile').click()">＋</div>
    <span style="font-size:11px;color:var(--ink-soft)">點頭像可上傳圖片</span>
    <input type="file" id="ncAvFile" accept="image/*" style="display:none" onchange="uploadNewCharAvatar(this)">
  </div>
  <label class="lbl">名字</label><input id="ncName" placeholder="例如：不死川實彌">
  <label class="lbl">備註（可選）</label><input id="ncRemark" placeholder="例如：數學老師">
  <label class="lbl">標籤（可選，多個用逗號分隔）</label><input id="ncTags" placeholder="例如：老師,同事">
  <label class="lbl">人設 / 性格設定</label><textarea id="ncSetting" placeholder="說話風格、性格、背景…"></textarea>
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="saveNewChar()">添加</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}

function uploadNewCharAvatar(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  readImageScaled(f,320,d=>{
    tmpCharAvatar=d;
    const p=document.getElementById('ncAvPrev');
    if(p)p.innerHTML=`<img src="${d}" style="width:100%;height:100%;object-fit:cover;border-radius:18px">`;
  });
  inp.value='';
}

function saveNewChar(){
  const name=(document.getElementById('ncName').value||'').trim();
  if(!name)return toast('名字不能為空');
  const remark=(document.getElementById('ncRemark').value||'').trim();
  const tags=(document.getElementById('ncTags').value||'').split(/[，,]/).map(s=>s.trim()).filter(Boolean);
  const setting=(document.getElementById('ncSetting').value||'').trim();
  chars.push({
    id:'c_'+Date.now(),
    name,remark,tags,setting,
    avatar:tmpCharAvatar||'',
    msgs:[],
    bubbleTheme:'imessage',
    timeDisplay:'center',
    showReadStatus:true,
    blocked:false,
    presets:['basic']
  });
  tmpCharAvatar='';
  save();closeModal();refreshWechatLists();renderMoments();
  toast(`已添加好友「${remark||name}」`);
}

/* openAddFriendModal 已搬到 NPC 模組 */

