// ===== 長按對話菜單操作 (引用、收藏、撤回、修改、刪除) =====
let chatTouchTimer=null;
function handleTouchStart(e,idx){
if(e&&e.target&&e.target.closest&&e.target.closest('.cx-slot'))return;
chatTouchTimer=setTimeout(()=>{openMsgMenu(e,idx)},550);
}
function handleTouchEnd(e){
if(chatTouchTimer){clearTimeout(chatTouchTimer);chatTouchTimer=null}
}

function openMsgMenu(e,idx){
if(e&&e.target&&e.target.closest&&e.target.closest('.cx-slot'))return;
if(e)e.preventDefault();
activeMenuMsgIdx=idx;
const m=cur.msgs[idx];
if(!m)return;
const who=m.role==='u'?'我':'對方';
document.getElementById('msgMenuTitle').textContent=`消息操作 (${who})`;
document.getElementById('msgMenuMask').classList.add('show');
}
function closeMsgMenu(){
document.getElementById('msgMenuMask').classList.remove('show');
activeMenuMsgIdx=-1;
}

function onMenuQuote(){
if(activeMenuMsgIdx<0)return;
const m=cur.msgs[activeMenuMsgIdx];
const senderName=m.role==='u'?'我':(cur.remark||cur.name);
let summary=m.content;
if(m.type==='image')summary='[圖片]';
if(m.type==='voice')summary='[語音] '+m.content;
if(m.type==='redpacket')summary='[紅包] '+m.content.note;
if(m.type==='transfer')summary='[轉賬] ¥'+m.content.amount;
if(m.type==='gift')summary='[禮物] '+m.content.name;
if(m.type==='location')summary='[位置] '+m.content.title;
if(m.type==='file')summary='[文件] '+m.content.name;
if(m.type==='contact')summary='[名片] '+m.content.name;

pendingQuote={name:senderName,content:summary};
document.getElementById('qpSender').textContent=`引用 ${senderName}`;
document.getElementById('qpContent').textContent=summary;
document.getElementById('quotePreview').style.display='flex';
closeMsgMenu();
document.getElementById('inp').focus();
}

function cancelQuote(){
pendingQuote=null;
document.getElementById('quotePreview').style.display='none';
}

function onMenuFav(){
  if(activeMenuMsgIdx<0)return;
  const m=cur.msgs[activeMenuMsgIdx];
  const senderName=m.role==='u'?(userProfile.name||'我'):(cur.remark||cur.name);
  favorites.unshift({
    id:'fav_'+Date.now(),
    type:m.type,
    from:senderName,
    content:m.content,
    time:m.time||new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
  });
  save();closeMsgMenu();renderMeProfile();toast('已成功加入收藏！');
}

function onMenuRecall(){
if(activeMenuMsgIdx<0)return;
cur.msgs[activeMenuMsgIdx].type='recalled';
save();closeMsgMenu();renderMsgs();
}

function onMenuEdit(){
if(activeMenuMsgIdx<0)return;
const idx=activeMenuMsgIdx;
const m=cur&&cur.msgs?cur.msgs[idx]:null;
if(!m)return toast('這條消息已經不在了');
if(typeof m.content!=='string'||(m.type!=='text'&&m.type!=='voice'))return toast('圖片／表情／紅包／組件這類消息沒有文字可改');
const original=m.content;
closeMsgMenu();
modal(`<h3>修改消息</h3>
<label class="lbl">${m.role==='u'?'我':'對方'}・${m.type==='voice'?'語音':'文字'}・改完立刻生效</label>
<textarea id="editMsgArea" style="min-height:110px">${esc(original)}</textarea>
<div class="row" style="gap:8px">
  <button class="btn full" onclick="saveMsgEdit(${idx})">確認修改</button>
  <button class="btn full ghost" onclick="closeMsgMenuAfterEdit()">取消</button>
</div>`);
try{const ta=document.getElementById('editMsgArea');if(ta){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);}}catch(e){}
}
function closeMsgMenuAfterEdit(){closeModal();try{renderMsgs();}catch(e){}}

function saveMsgEdit(idx){
const ta=document.getElementById('editMsgArea');
const val=ta?String(ta.value||'').trim():'';
if(!val)return toast('內容不能為空');
if(!cur||!Array.isArray(cur.msgs)||idx<0||idx>=cur.msgs.length){closeModal();return toast('找不到這條消息，已關閉');}
const m=cur.msgs[idx];
m.content=val;
if(m.type==='recalled')m.type='text';
save();closeModal();renderMsgs();toast('消息已修改');
}

function onMenuDelete(){
if(activeMenuMsgIdx<0)return;
cur.msgs.splice(activeMenuMsgIdx,1);
save();closeMsgMenu();renderMsgs();
}

