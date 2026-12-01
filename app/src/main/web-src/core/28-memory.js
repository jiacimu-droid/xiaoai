/* ===== 記憶摘要 + 記憶庫 ===== */
function memEnsure(c){
 if(!c)return;
 if(!Array.isArray(c.memories))c.memories=[];
 if(c.memEvery===undefined)c.memEvery=0;
 if(c.lastMemAt===undefined)c.lastMemAt=0;
}
function memCountSince(c){memEnsure(c);return Math.max(0,(c.msgs||[]).length-(c.lastMemAt||0));}
function renderMemSetting(){
 const box=document.getElementById('memSeg'); if(!box||!cur)return;
 memEnsure(cur);
 const opts=[0,30,50,100];
 box.innerHTML=opts.map(n=>`<div class="mem-btn ${cur.memEvery===n?'on':''}" onclick="setMemEvery(${n})">${n?('每 '+n+' 條'):'關閉'}</div>`).join('');
 const tip=document.getElementById('memSegTip');
 if(tip)tip.textContent=cur.memEvery?(`已開啟：每 ${cur.memEvery} 條自動總結，目前累積 ${memCountSince(cur)} / ${cur.memEvery} 條。`):'關閉時不會自動總結；開啟後每聊到設定條數，AI 會把重點存進「記憶庫」。';
}
function setMemEvery(n){
 if(!cur)return; memEnsure(cur);
 cur.memEvery=n; save(); renderMemSetting();
 toast(n?('已設定：每 '+n+' 條自動總結記憶'):'已關閉記憶摘要');
}
function maybeSummarize(c){
 memEnsure(c);
 if(!c.memEvery||c.__memBusy)return;
 if((c.msgs||[]).length-(c.lastMemAt||0)<c.memEvery)return;
 const cfg=activeApi(); if(!cfg)return;
 const recent=c.msgs.slice(-c.memEvery).filter(m=>m.type!=='recalled').map(m=>{
   let t=m.content; if(m.type==='sticker')t='[表情:'+m.content+']'; else if(m.type==='voice')t='[語音] '+m.content; else if(m.type==='image')t='[圖片]'; else if(m.type==='redpacket')t='[紅包] ¥'+((m.content&&m.content.amount)||'')+'：'+((m.content&&m.content.note)||''); else if(m.type==='transfer')t='[轉賬] ¥'+((m.content&&m.content.amount)||'')+'：'+((m.content&&m.content.note)||''); else if(m.type==='location')t='[位置] '+((m.content&&m.content.title)||''); else if(m.type==='gift')t='[禮物]'; else if(typeof t!=='string')t='['+m.type+']';
   return (m.role==='u'?'我：':'TA：')+t;
 }).join('\n');
 c.__memBusy=true;
 sendChat(cfg,[
  {role:'system',content:'你是長期記憶整理助手。只輸出記憶條目，每行以「- 」開頭，每條不超過 30 字，3 到 6 條，不要解釋、不要總結心情。'},
  {role:'user',content:'角色：'+(c.remark||c.name)+'\n已有記憶：\n'+(c.memories.map(x=>'- '+x.text).join('\n')||'（無）')+'\n\n最近對話：\n'+recent+'\n\n請輸出值得長期記住的新事實（關係進展、約定、稱呼、重要事件、偏好）。'}
 ]).then(function(txt){
   const lines=String(txt||'').split(/\n+/).map(x=>x.replace(/^[\-\*·•]\s*/,'').trim()).filter(x=>x&&x.length<=60);
   if(lines.length){
     const now=Date.now();
     lines.slice(0,6).forEach((t,i)=>c.memories.push({id:'m'+now+i,text:t,type:'auto',at:now}));
     c.lastMemAt=(c.msgs||[]).length; save();
     toast('已自動存入 '+Math.min(lines.length,6)+' 條記憶（檔案 → @ 可查看）');
   }else{ c.lastMemAt=(c.msgs||[]).length; save(); }
 }).catch(function(e){ if(typeof friendly==='function')console.warn('記憶總結失敗',friendly(e)); })
 .finally(function(){ c.__memBusy=false; });
}
function pfMemRows(c){
 if(!c.memories.length)return '<div class="pf-hint" style="padding:6px 0 14px">還沒有記憶，可以在下面填一條再點「加入記憶」，或者到微信的聊天設置裡開啟記憶摘要讓 AI 自己存。</div>';
 return c.memories.map(m=>`<div class="pf-chip" style="cursor:default;align-items:flex-start">
    <div class="ph" style="font-size:10px;background:${m.type==='auto'?'#243043':'#3a2f24'};color:#cfd6e6">${m.type==='auto'?'AI':'我'}</div>
    <div style="flex:1"><div class="nm" style="font-size:12.5px;font-weight:500;line-height:1.5">${esc(m.text)}</div><div class="su">${m.type==='auto'?'自動總結':'手動添加'}</div></div>
    <div style="display:flex;flex-direction:column;gap:4px"><span style="font-size:10px;color:#7d7d82;cursor:pointer" onclick="pfMemEdit('${m.id}')">改</span><span style="font-size:10px;color:#c96b5a;cursor:pointer" onclick="pfMemDel('${m.id}')">刪</span></div>
  </div>`).join('');
}
/* 只重畫清單，不要整個彈層重開——v1197 是重開，鍵盤一收縮輸入框就被頂到螢幕外，
   用戶打完字看不到、點了也像沒反應 */
function pfMemRefresh(){
 const c=pfCurChar(); if(!c)return; memEnsure(c);
 const L=document.getElementById('pfMemList');
 if(L){L.innerHTML=pfMemRows(c);L.scrollTop=L.scrollHeight;}
 const n=document.getElementById('pfMemCnt'); if(n)n.textContent=c.memories.length+' 條';
 try{pfMemCardPaint(c);}catch(e){}
}
function pfMemFocus(){
 const el=document.getElementById('pfMemInput'); if(!el)return;
 const go=()=>{try{el.scrollIntoView({block:'center'});}catch(e){try{el.scrollIntoView();}catch(_){}}};
 go();setTimeout(go,380);setTimeout(go,820);
}
function openMemorySheet(){
 const c=pfCurChar(); if(!c){toast('還沒有 AI 角色');return;}
 memEnsure(c);
 try{pfMemCardPaint(c);}catch(e){}
 pfSheet(`<div class="pf-sheet-hd">記憶庫 · ${esc(c.remark||c.name)}<span onclick="closePfSheet()">關閉</span></div>
  <div class="pf-hint" style="padding:0 0 8px">AI 自動存入的回憶和你手動加的設定都在這裡，會一起發給 AI。現在 <b id="pfMemCnt">${c.memories.length} 條</b>。</div>
  <div id="pfMemList" class="pf-memlist">${pfMemRows(c)}</div>
  <div class="pf-memfoot">
   <div class="pf-field" style="margin:0 0 8px"><label>手動加一條記憶（Ctrl/⌘ + Enter 直接加入）</label><textarea id="pfMemInput" onfocus="pfMemFocus()" onkeydown="if(event.key==='Enter'&amp;&amp;(event.ctrlKey||event.metaKey)){event.preventDefault();pfMemAdd();}" placeholder="例：她對花生過敏 / 約好週五一起看電影"></textarea></div>
   <div class="pf-btnrow" style="margin-top:0"><div class="pf-btn primary" onclick="pfMemAdd()">加入記憶</div><div class="pf-btn" onclick="pfCloseMem()">完成</div></div>
  </div>`);
 const sh=document.getElementById('pfSheet');
 if(sh)sh.scrollTop=sh.scrollHeight;
}
function pfCloseMem(){closePfSheet();renderProfile();}
function pfMemAdd(){
 const c=pfCurChar(); if(!c){toast('還沒有 AI 角色');return;}
 memEnsure(c);
 const el=document.getElementById('pfMemInput');
 const t=(el&&el.value||'').trim(); if(!t)return toast('先寫點內容');
 var _nid='m'+Date.now();
 c.memories.push({id:_nid,text:t,type:'manual',at:Date.now()});
 save();
 if(el)el.value='';
 pfMemRefresh();
 v1210MemConfirm(_nid, c.memories.length);
 try{if(el)el.focus();}catch(e){}
 pfMemFocus();
}
function pfMemEdit(id){
 const c=pfCurChar(); const m=c.memories.find(x=>x.id===id); if(!m)return;
 pfSheet(`<div class="pf-sheet-hd">編輯記憶<span onclick="openMemorySheet()">返回</span></div>
  <div class="pf-field"><textarea id="pfMemEditInput" onfocus="pfMemFocus()">${esc(m.text)}</textarea></div>
  <div class="pf-btnrow"><div class="pf-btn primary" onclick="pfMemSave('${id}')">保存</div><div class="pf-btn danger" onclick="pfMemDel('${id}')">刪除</div></div>`);
}
function pfMemSave(id){
 const c=pfCurChar(); const m=c.memories.find(x=>x.id===id); if(!m)return;
 const ta=document.getElementById('pfMemEditInput');
 const t=(ta&&ta.value||'').trim(); if(!t)return toast('內容不能為空');
 m.text=t; save(); openMemorySheet(); toast('記憶已更新');
}
function pfMemDel(id){
 const c=pfCurChar(); c.memories=c.memories.filter(x=>x.id!==id); save(); openMemorySheet(); toast('已刪除這條記憶');
}

async function respond(){
if(!cur)return;
if(cur.blocked)return toast('對方已被妳拉黑，無法接收或回覆消息');
if(!cur.msgs.length)return toast('先發條消息吧');
const cfg=activeApi();if(!cfg)return toast('先去「設置」配置 API');
const M=document.getElementById('msgs');const load=document.createElement('div');load.className='m a';load.innerHTML=`<div class="mav">${cur.avatar?`<img src="${cur.avatar}">`:'?'}</div><div class="bub"><div class="spin" style="margin:0;width:16px;height:16px;border-width:2px"></div></div>`;M.appendChild(load);M.scrollTop=M.scrollHeight;

const hist=cur.msgs.filter(m=>m.type!=='recalled').map(m=>{
  let c=m.content;
  if(m.type==='sticker')c=`[表情:${m.content}]`;
  else if(m.type==='voice')c=`[語音] ${m.content}`;
  else if(m.type==='image')c=`[圖片]`;
  else if(m.type==='redpacket')c=`[給你發了紅包: ¥${m.content.amount}，祝福語: ${m.content.note}]`;
  else if(m.type==='transfer')c=`[給你發起轉賬: ¥${m.content.amount}，備註: ${m.content.note}]`;
  else if(m.type==='gift')c=`[送了你一份禮物: ${m.content.name} (${m.content.desc})]`;
  else if(m.type==='contact')c=`[推薦了名片: ${m.content.name}]`;
  else if(m.type==='location')c=`[分享了位置: ${m.content.title}]`;
  else if(m.type==='file')c=`[發送了文件: ${m.content.name}]`;
  else if(m.type==='call')c=`[語音通話已結束]`;
  else if(m.type==='card')c='[我發了一張'+((typeof CX_LABEL!=='undefined'&&CX_LABEL[m.kind])||'組件')+'給你]';
  if(m.type==='text'&&typeof cxStrip==='function')c=cxStrip(c);
  if(m.quote)c=`(引用「${m.quote.name}」的話: "${m.quote.content}") `+c;
  return{role:m.role==='u'?'user':'assistant',content:c};
});

const _cotP=(typeof cotAsk==='function')?cotAsk(cur,cfg):null;
try{const reply=await sendChat(cfg,[{role:'system',content:buildSys(cur)},...hist]);
load.remove();
const nowT=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const parts=parseReplyF(reply,cur).map(p=>({role:'a',time:nowT,...p}));parts.forEach(p=>cur.msgs.push(p));try{cxHarvest(cur,parts);}catch(e){}
if(_cotP&&typeof cotLater==='function'){try{cotLater(cur,parts,_cotP);}catch(e){}}
save();renderMsgs();if(typeof maybeSummarize==='function')maybeSummarize(cur);try{maybeAiCall(cur);}catch(e){}}
catch(e){load.remove();toast(friendly(e))}
}

