/* ===== INS 人物檔案 APP ===== */
let pfCharId=DB.get('pfChar',null);
let pfIdentities=DB.get('pfIdentities',null);
if(!pfIdentities||!pfIdentities.length){
  pfIdentities=[{id:'me',name:userProfile.name||'我',handle:(userProfile.wxid?('@'+String(userProfile.wxid).replace(/^@/,'')):'@me_001'),avatar:userProfile.avatar||'',bio:''}];
  DB.set('pfIdentities',pfIdentities);
}
let pfActiveId=DB.get('pfActiveId',pfIdentities[0].id);
function pfSaveAll(){DB.set('pfIdentities',pfIdentities);DB.set('pfActiveId',pfActiveId);DB.set('pfChar',pfCharId);}
function pfActiveObj(){return pfIdentities.find(x=>x.id===pfActiveId)||pfIdentities[0];}
function pfCurChar(){
  let c=chars.find(x=>x.id===pfCharId);
  if(!c)c=chars[0]||null;
  if(c)pfEnsureChar(c);
  return c;
}
function pfEnsureChar(c){
  if(!c.pfHandle)c.pfHandle='@'+String(c.name||'char').toLowerCase().replace(/[^\w\u4e00-\u9fa5]/g,'')+'_001';
  if(!c.pfBadge)c.pfBadge='在虛構世界裡認真生活的人';
  if(c.pfPosts===undefined)c.pfPosts=16;
  if(c.pfFans===undefined)c.pfFans=3829;
  if(c.pfFollows===undefined)c.pfFollows=85;
  if(!c.pfTags)c.pfTags=['日常','心動','慢節奏'];
  if(!c.pfBio)c.pfBio=(c.setting||'').slice(0,220)||'這個人還沒有寫簡介。';
}
function pfImgOrLetter(src,name,cls){
  if(src)return `<img src="${src}" class="${cls}">`;
  return `<div class="${cls==='pf-cover'?'pf-cover-ph':'pf-cover-ph'}" style="width:56px;height:56px;font-size:20px;border-radius:50%">${esc((name||'?').slice(0,1))}</div>`;
}
function renderProfile(){
  const c=pfCurChar();
  const row=document.getElementById('pfUserRow');
  if(c){
    document.getElementById('pfTopName').textContent=c.name||'charname';
    document.getElementById('pfName').textContent=c.name||'未命名';
    document.getElementById('pfHandle').textContent=c.pfHandle;
    document.getElementById('pfPosts').textContent=c.pfPosts;
    document.getElementById('pfFans').textContent=c.pfFans;
    document.getElementById('pfFollows').textContent=c.pfFollows;
    document.getElementById('pfBadgeText').textContent=c.pfBadge;
    document.getElementById('pfBio').textContent=c.pfBio;
    document.getElementById('pfTags').innerHTML=(c.pfTags||[]).map(t=>`<span class="pf-tag"># ${esc(t)}</span>`).join('');
    var cov=c.cover||c.avatar;
    document.getElementById('pfCoverBox').innerHTML=cov?`<img src="${cov}" class="pf-cover">`:`<div class="pf-cover-ph">${esc((c.name||'?').slice(0,1))}</div>`;
    document.getElementById('pfAvaBox').innerHTML=c.avatar?`<img src="${c.avatar}" class="pf-ava">`:`<div class="pf-ava" style="display:flex;align-items:center;justify-content:center;font-size:20px">${esc((c.name||'?').slice(0,1))}</div>`;
  }else{
    document.getElementById('pfName').textContent='還沒有 AI 角色';
    document.getElementById('pfHandle').textContent='去微信建一個角色吧';
    document.getElementById('pfBio').textContent='先在微信裡創建角色，這裡就會出現他的人設卡。';
    document.getElementById('pfTags').innerHTML='';
    document.getElementById('pfCoverBox').innerHTML='<div class="pf-cover-ph">?</div>';
    document.getElementById('pfAvaBox').innerHTML='';
  }
  row.innerHTML=pfIdentities.map(u=>`<div class="pf-user ${u.id===pfActiveId?'on':''}" data-uid="${u.id}"
      onclick="pfTapUser('${u.id}')" ontouchstart="pfPressStart(event,'${u.id}')" ontouchend="pfPressEnd()" ontouchmove="pfPressEnd()">
      ${u.id===pfActiveId?'<span class="uactive">使用中</span>':''}
      ${u.avatar?`<img src="${u.avatar}" class="uimg">`:`<div class="uimg">${esc((u.name||'?').slice(0,1))}</div>`}
      <div class="uname">${esc(u.name||'未命名')}</div>
    </div>`).join('')+`<div class="pf-user" onclick="pfAddIdentity()"><div class="uadd">＋</div><div class="uname">新增身份</div></div>`;
  try{pfMemCardPaint(c);}catch(e){}
}
/* --- 弹层 --- */
function pfSheet(html){
  document.getElementById('pfSheetBody').innerHTML=html;
  document.getElementById('pfMask').classList.add('show');
  document.getElementById('pfSheet').classList.add('show');
}
function closePfSheet(){
  document.getElementById('pfMask').classList.remove('show');
  document.getElementById('pfSheet').classList.remove('show');
}
function pfToastAt(){toast('@ 只是裝飾，點右上角的 ☰ 可以切換角色');}
function openCharSwitchSheet(){
  if(!chars.length){toast('還沒有 AI 角色，去微信建一個吧');return;}
  const cur=pfCurChar();
  pfSheet(`<div class="pf-sheet-hd">切換 AI 人設<span onclick="closePfSheet()">關閉</span></div>
   ${chars.map(c=>{pfEnsureChar(c);return `<div class="pf-chip ${cur&&c.id===cur.id?'on':''}" onclick="pfPickChar('${c.id}')">
     ${c.avatar?`<img src="${c.avatar}">`:`<div class="ph">${esc((c.name||'?').slice(0,1))}</div>`}
     <div><div class="nm">${esc(c.remark||c.name)}</div><div class="su">${esc(c.pfHandle)} · ${esc((c.pfBadge||'').slice(0,14))}</div></div>
   </div>`}).join('')}
   <div class="pf-hint">切換後，這頁就會顯示那個角色的人設卡；微信聊天不受影響。<br><span style="color:#8d8d92">censy美化小助手</span></div>`);
}
function pfPickChar(id){pfCharId=id;pfSaveAll();closePfSheet();renderProfile();toast('已切換人設');}
/* --- 编辑 AI 档案 --- */
function openCharEditSheet(){
  const c=pfCurChar(); if(!c){toast('還沒有 AI 角色');return;}
  pfEnsureChar(c);
  pfSheet(`<div class="pf-sheet-hd">編輯「${esc(c.remark||c.name)}」的檔案<span onclick="closePfSheet()">關閉</span></div>
   <div class="pf-field"><label>顯示名稱</label><input id="pfeName" value="${esc(c.name)}"></div>
   <div class="pf-field"><label>賬號 ID</label><input id="pfeHandle" value="${esc(c.pfHandle)}"></div>
   <div class="pf-field"><label>認證稱號（V 後面的字）</label><input id="pfeBadge" value="${esc(c.pfBadge)}"></div>
   <div class="pf-field"><label>人物簡介</label><textarea id="pfeBio">${esc(c.pfBio)}</textarea></div>
   <div class="pf-field"><label>標籤（用逗號或空格分隔）</label><input id="pfeTags" value="${esc((c.pfTags||[]).join(','))}"></div>
   <div class="pf-btnrow" style="margin-top:0">
     <div class="pf-field" style="flex:1;margin:0"><label>帖子</label><input id="pfePosts" value="${c.pfPosts}"></div>
     <div class="pf-field" style="flex:1;margin:0"><label>粉絲</label><input id="pfeFans" value="${c.pfFans}"></div>
     <div class="pf-field" style="flex:1;margin:0"><label>關注</label><input id="pfeFollows" value="${c.pfFollows}"></div>
   </div>
   <div class="pf-field" style="margin-top:12px"><label>頭像（小圓）</label><input type="file" accept="image/*" onchange="pfPickImg(this,'avatar')"></div>
   <div class="pf-field"><label>封面（大圓）</label><input type="file" accept="image/*" onchange="pfPickImg(this,'cover')"></div>
   <div class="pf-btnrow"><div class="pf-btn primary" onclick="saveCharProfile()">保存</div><div class="pf-btn" onclick="closePfSheet()">取消</div></div>`);
}
function pfPickImg(inp,kind){
  const f=inp.files&&inp.files[0]; if(!f)return;
  compress(f,d=>{
    const c=pfCurChar(); if(!c)return;
    if(kind==='avatar')c.avatar=d; else c.cover=d;
    save(); renderProfile(); toast('圖片已換上，保存後生效');
  });
}
function saveCharProfile(){
  const c=pfCurChar(); if(!c)return;
  c.name=(document.getElementById('pfeName').value||'').trim()||c.name;
  c.pfHandle=(document.getElementById('pfeHandle').value||'').trim();
  c.pfBadge=(document.getElementById('pfeBadge').value||'').trim();
  c.pfBio=document.getElementById('pfeBio').value;
  c.pfTags=(document.getElementById('pfeTags').value||'').split(/[,，\s]+/).map(x=>x.trim()).filter(Boolean);
  c.pfPosts=(document.getElementById('pfePosts').value||'').trim()||'0';
  c.pfFans=(document.getElementById('pfeFans').value||'').trim()||'0';
  c.pfFollows=(document.getElementById('pfeFollows').value||'').trim()||'0';
  save(); closePfSheet(); renderProfile(); renderChars&&renderChars(); toast('檔案已保存');
}
function shareProfile(){
  const c=pfCurChar(); if(!c)return;
  const txt=`${c.name} ${c.pfHandle}\n${c.pfBadge}\n${c.pfBio}`;
  if(navigator.share){navigator.share({title:c.name,text:txt}).catch(()=>{});}
  else {navigator.clipboard&&navigator.clipboard.writeText(txt);toast('檔案內容已複製');}
}
/* --- 用户身份 --- */
let pfPressTimer=null,pfPressUid=null;
function pfPressStart(e,id){
  pfPressUid=id;
  pfPressTimer=setTimeout(()=>{pfPressTimer=null;window.__pfSuppressClick=Date.now();openIdentityActions(id,true);},620);
}
function pfPressEnd(){if(pfPressTimer){clearTimeout(pfPressTimer);pfPressTimer=null;}}
function pfTapUser(id){
  if(window.__pfSuppressClick&&Date.now()-window.__pfSuppressClick<900)return;
  openIdentityActions(id,false);
}
function openIdentityActions(id,fromLong){
  const u=pfIdentities.find(x=>x.id===id); if(!u)return;
  pfSheet(`<div class="pf-sheet-hd">${esc(u.name)}${fromLong?' · 長按':' '}<span onclick="closePfSheet()">關閉</span></div>
   <div class="pf-chip on" style="cursor:default">${u.avatar?`<img src="${u.avatar}">`:`<div class="ph">${esc((u.name||'?').slice(0,1))}</div>`}
     <div><div class="nm">${esc(u.name)}</div><div class="su">${esc(u.handle||'@me')} · ${esc((u.bio||'還沒有設定身份').slice(0,20))}</div></div>
   </div>
   <div class="pf-btnrow">
     <div class="pf-btn primary" onclick="pfUseIdentity('${u.id}')">設為當前身份</div>
     <div class="pf-btn" onclick="openIdentityEdit('${u.id}')">編輯資料</div>
   </div>
   ${pfIdentities.length>1?`<div class="pf-btnrow"><div class="pf-btn danger" onclick="pfDeleteIdentity('${u.id}')">刪除這個身份</div></div>`:''}
   <div class="pf-hint">選為當前身份後，微信裡的「我」和 AI 看到的你都會變成這個設定。</div>`);
}
function pfUseIdentity(id){
  const u=pfIdentities.find(x=>x.id===id); if(!u)return;
  pfActiveId=id; pfSaveAll();
  userProfile.name=u.name||userProfile.name;
  if(u.avatar)userProfile.avatar=u.avatar;
  if(u.handle)userProfile.wxid=String(u.handle).replace(/^@/,'');
  save();
  closePfSheet(); renderProfile();
  if(typeof renderMeProfile==='function')renderMeProfile();
  toast('已切換為「'+u.name+'」');
}
function openIdentityEdit(id){
  const u=pfIdentities.find(x=>x.id===id); if(!u)return;
  pfSheet(`<div class="pf-sheet-hd">編輯身份<span onclick="closePfSheet()">關閉</span></div>
   <div class="pf-field"><label>名字</label><input id="pfuName" value="${esc(u.name||'')}"></div>
   <div class="pf-field"><label>賬號</label><input id="pfuHandle" value="${esc(u.handle||'@me')}"></div>
   <div class="pf-field"><label>身份設定（職業、處境、性格…AI 會讀）</label><textarea id="pfuBio" placeholder="例：我是長春一家醫院的外科醫生，28 歲，獨居…">${esc(u.bio||'')}</textarea></div>
   <div class="pf-field"><label>頭像</label><img id="pfuImgPrev" src="${u.avatar||''}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;${u.avatar?'':'display:none'}"><input type="file" accept="image/*" onchange="pfPickUserImg(this)" style="margin-top:6px"></div>
   <div class="pf-btnrow"><div class="pf-btn primary" onclick="saveIdentity('${u.id}')">保存</div><div class="pf-btn" onclick="closePfSheet()">取消</div></div>`);
}
function pfPickUserImg(inp){
  const f=inp.files&&inp.files[0]; if(!f)return;
  compress(f,d=>{const e=document.getElementById('pfuImgPrev');if(e){e.src=d;e.style.display='block';}window.__pfuAvatar=d;});
}
function saveIdentity(id){
  const u=pfIdentities.find(x=>x.id===id); if(!u)return;
  u.name=(document.getElementById('pfuName').value||'').trim()||u.name;
  u.handle=(document.getElementById('pfuHandle').value||'').trim();
  u.bio=document.getElementById('pfuBio').value;
  if(window.__pfuAvatar){u.avatar=window.__pfuAvatar;window.__pfuAvatar=null;}
  pfSaveAll();
  if(pfActiveId===id){
    userProfile.name=u.name; if(u.avatar)userProfile.avatar=u.avatar; userProfile.wxid=String(u.handle||'').replace(/^@/,''); save();
  }
  closePfSheet(); renderProfile();
  if(typeof renderMeProfile==='function')renderMeProfile();
  toast('身份已保存');
}
function pfAddIdentity(){
  const n=pfIdentities.length+1;
  const id='u'+Date.now();
  pfIdentities.push({id:id,name:'我 '+n,handle:'@me_'+String(n).padStart(2,'0'),avatar:'',bio:''});
  pfSaveAll(); renderProfile(); openIdentityEdit(id);
}
function pfDeleteIdentity(id){
  if(pfIdentities.length<=1)return toast('至少要留一個身份');
  pfIdentities=pfIdentities.filter(x=>x.id!==id);
  if(pfActiveId===id)pfActiveId=pfIdentities[0].id;
  pfSaveAll(); closePfSheet(); renderProfile(); toast('已刪除');
}



