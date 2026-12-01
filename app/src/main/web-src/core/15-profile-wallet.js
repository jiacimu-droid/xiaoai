// ===== 點擊 AI 頭像查看 TA 的個人朋友圈 =====
function openCharMomentsModal(charIdx){
  const c = (charIdx!==undefined && chars[charIdx]) ? chars[charIdx] : cur;
  if(!c)return;
  const cName = c.remark || c.name;
  const cAv = c.avatar
    ? `<img src="${c.avatar}" style="width:100%;height:100%;object-fit:cover;object-position:center;display:block">`
    : `<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;color:#fff;font-size:18px;font-weight:600">${esc(cName.slice(0,1))}</span>`;
  const cCover = c.momentCover || 'linear-gradient(135deg,#5c5450,#8a9a7c)';

  const charMoments = moments.filter(m => (m.authorName===c.name || m.authorName===c.remark));

  const listHtml = charMoments.length ? charMoments.map(m => {
    const hasImg=m.img?`<div class="moment-photo"><img src="${m.img}"></div>`:'';
    const commentsList=(m.comments||[]).map(cm=>`<div class="moment-c-line"><b>${esc(cm.name)}:</b> ${esc(cm.text)}</div>`).join('');
    return`<div style="background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px">
      <div style="font-size:13px;line-height:1.5;margin-bottom:6px">${esc(m.content)}</div>
      ${hasImg}
      <div style="font-size:10px;color:var(--ink-soft);margin-bottom:6px">${esc(gzTimeLabel(m))}</div>
      ${commentsList ? `<div style="background:var(--bg);border-radius:8px;padding:6px 8px;font-size:11px">${commentsList}</div>` : ''}
    </div>`;
  }).join('') : `<div class="empty">TA 還沒有發過朋友圈<br>點下方按鈕讓 TA 發布一條吧</div>`;

  modal(`<div style="position:relative;height:120px;border-radius:14px;background:${cCover};background-size:cover;background-position:center;margin:-6px -6px 14px;cursor:pointer" onclick="document.getElementById('aiCoverUpload').click()" id="aiCoverBox" title="點擊更換封面">
    <div style="position:absolute;right:12px;bottom:-18px;display:flex;align-items:center;gap:8px">
      <span style="color:#fff;font-size:14px;font-weight:700;text-shadow:0 1px 3px rgba(0,0,0,.6)">${esc(cName)}</span>
      <div style="width:50px;height:50px;border-radius:14px;border:2.5px solid #fff;overflow:hidden;background:var(--sand)">${cAv}</div>
    </div>
  </div>
  <input type="file" id="aiCoverUpload" accept="image/*" style="display:none" onchange="uploadAiCover(this, ${chars.indexOf(c)})">
  <div style="font-size:11px;color:var(--ink-soft);margin-bottom:10px;text-align:right">點擊封面可自定義背景圖</div>
  <div style="max-height:260px;overflow-y:auto">${listHtml}</div>
  <div class="row" style="gap:8px;margin-top:14px">
    <button class="btn full" onclick="closeModal();triggerInstantAiMoment()">讓 TA 發動態</button>
    <button class="btn full ghost" onclick="closeModal()">關閉</button>
  </div>`);
}

function uploadAiCover(inp, cIdx){
  const f=inp.files[0];if(!f)return;
  compress(f,d=>{
    chars[cIdx].momentCover=`url(${d})`;
    save();
    const box=document.getElementById('aiCoverBox');
    if(box)box.style.backgroundImage=`url(${d})`;
    toast('已更換封面');
  });
}

// 點右上角 ✨ 一鍵自動讓列表裡的 AI 主動發布動態
async function triggerInstantAiMoment(){
  if(!chars.length)return toast('通訊錄裡還沒有 AI 好友，先去創建一個吧！');
  const c = cur || chars[Math.floor(Math.random() * chars.length)];
  const cName = c.remark || c.name;
  
  toast(`✨ ${cName} 正在想朋友圈文案…`);
  
  let text = '';
  const cfg = activeApi();
  if (cfg) {
    try {
      const prompt = `你在扮演角色「${c.name}」（備註：${c.remark}）。你的設定是：${c.setting||''}。請以第一人稱發表一條符合你性格、真實生活感的朋友圈動態（30~60字，口語化生活化，直接輸出正文，不帶引號，不解釋）。`;
      const _mp=(typeof charRuleBlock==='function')?charRuleBlock(c,'發這條動態的人就是他本人，口吻與世界觀要照下面這份來。'):"";
      const res = await sendChat(cfg, [{role:'system',content:'你在寫一條自己會真的發出去的朋友圈動態，只輸出正文。'+_mp},{role:'user', content:prompt}]);
      text = res.trim().replace(/^["“]|["”]$/g, '');
    } catch(e) {
      text = getFallbackAiMomentText(c);
    }
  } else {
    text = getFallbackAiMomentText(c);
  }

  moments.unshift({
    id:'m_'+Date.now(),
    ts:Date.now(),
    authorName:cName,
    authorAv:c.avatar||'',
    time:clockOf(Date.now()),
    content:text,
    img:'',
    likes:[],
    comments:[]
  });
  save();
  renderMoments();
  toast(`${cName} 剛剛發布了一條動態！`);
}

function getFallbackAiMomentText(c){
  const n = (c.name || '') + (c.remark || '');
  if (n.includes('實彌') || n.includes('实弥') || n.includes('哥哥')) {
    const lines = [
      '走廊巡視一圈，辦公室桌子總算收拾乾淨了。某個笨蛋要是再敢算錯解析幾何，今天就別想吃晚飯。',
      '今天高三小測驗又有人步驟跳步，說了幾百次過程要寫清楚，真是一群讓人不省心的小鬼。',
      '外面的風颳得挺大，下班順路買了點萩餅，某人要是表現好就分一塊。'
    ];
    return lines[Math.floor(Math.random() * lines.length)];
  }
  return '今天的天氣真好，陽光透過窗戶灑在書桌上，心情很平靜。';
}

function openNewMomentModal(){
  modal(`<h3>發表我的朋友圈動態</h3>
  <label class="lbl">動態內容</label><textarea id="pmText" placeholder="這一刻的想法…"></textarea>
  <label class="lbl">配圖 (可選)</label>
  <button class="btn full ghost sm" style="margin-bottom:10px" onclick="document.getElementById('pmImgFile').click()">選擇配圖</button>
  <div id="pmImgPrev" style="text-align:center;margin-bottom:10px"></div>
  <input type="file" id="pmImgFile" accept="image/*" style="display:none" onchange="loadMomentImg(this)">
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="submitNewMoment()">發表</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}
let tmpMomentImg=null;
function loadMomentImg(inp){
  const f=inp.files[0];if(!f)return;
  compress(f,d=>{tmpMomentImg=d;document.getElementById('pmImgPrev').innerHTML=`<img src="${d}" style="max-height:80px;border-radius:8px">`});
}
function submitNewMoment(){
  const content=document.getElementById('pmText').value.trim();
  if(!content&&!tmpMomentImg)return toast('請輸入動態文字或選擇圖片');

  moments.unshift({
    id:'m_'+Date.now(),
    ts:Date.now(),
    authorName:userProfile.name||'用戶',
    authorAv:userProfile.avatar||'',
    time:clockOf(Date.now()),
    content,
    img:tmpMomentImg||'',
    likes:[],
    comments:[]
  });
  tmpMomentImg=null;
  save();closeModal();renderMoments();toast('動態發布成功');
}

function deleteMoment(idx){
  if(!confirm('確定要刪除這條朋友圈動態嗎？'))return;
  moments.splice(idx,1);
  save();renderMoments();
}

function toggleMomentLike(idx){
  const m=moments[idx];if(!m)return;
  const myName=userProfile.name||'用戶';
  if(!m.likes)m.likes=[];
  const p=m.likes.indexOf(myName);
  if(p>=0)m.likes.splice(p,1);
  else m.likes.push(myName);
  save();renderMoments();
}

function openMomentShare(i){
 const mm=moments[i];if(!mm)return;
 modal('<h3>分享貼文</h3><div style="font-size:12px;color:var(--ink-soft);line-height:1.8;margin-bottom:12px">'+esc(mm.authorName||'我')+'：'+esc(String(mm.content||'').slice(0,80))+'</div><div class="row" style="gap:8px"><button class="btn full" onclick="closeModal();toast(\'已複製連結（演示）\')">複製連結</button><button class="btn full ghost" onclick="closeModal();openCommentModal('+i+')">去看留言</button></div>');
}
function openCommentModal(idx){
  modal(`<h3>發表評論</h3>
  <input id="cmtText" placeholder="評論點什麼…">
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="submitMomentComment(${idx})">發送</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}
function submitMomentComment(idx){
  const t=document.getElementById('cmtText').value.trim();
  if(!t)return;
  if(!moments[idx].comments)moments[idx].comments=[];
  moments[idx].comments.push({name:userProfile.name||'用戶',text:t});
  save();closeModal();renderMoments();
}

// ===== 收藏系統 (我的收藏彈窗) =====
function openFavoritesModal(){
  if(!favorites.length){
    modal(`<h3>我的收藏</h3><div class="empty">暫無收藏內容<br>可在聊天消息或朋友圈長按加入收藏</div><button class="btn full ghost" onclick="closeModal()">關閉</button>`);
    return;
  }
  const html=favorites.map((fav,idx)=>{
    let contentHtml=esc(fav.content);
    if(fav.type==='image')contentHtml=`<img src="${fav.content}" style="max-width:140px;border-radius:8px;display:block;margin-top:4px">`;
    return`<div style="background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <span style="font-size:12px;font-weight:700;color:var(--sage-deep)">${esc(fav.title||fav.from||'收藏項目')}</span>
        <span style="font-size:11px;color:var(--danger);cursor:pointer" onclick="deleteFavorite(${idx})">刪除</span>
      </div>
      <div style="font-size:13px;line-height:1.45">${contentHtml}</div>
      <div style="font-size:10px;color:var(--ink-soft);margin-top:6px">${esc(fav.extra||fav.time||'')}</div>
    </div>`;
  }).join('');

  modal(`<h3>我的收藏 (${favorites.length})</h3>
  <div style="max-height:300px;overflow-y:auto">${html}</div>
  <button class="btn full ghost" style="margin-top:10px" onclick="closeModal()">關閉</button>`);
}

function deleteFavorite(idx){
  favorites.splice(idx,1);
  save();renderMeProfile();openFavoritesModal();
}

// ===== 我 (ME) PROFILE & WALLET =====
function renderMeProfile(){
  document.getElementById('meName').textContent=userProfile.name||'用戶';
  document.getElementById('meWxId').textContent='微訊號: '+(userProfile.wxid||'wxid_user');
  document.getElementById('meWalletBalance').textContent='¥'+(userProfile.balance||'68,820.00');
  document.getElementById('favCountText').textContent=favorites.length+' 條';
  const av=document.getElementById('meAvatar');
  av.innerHTML=userProfile.avatar?`<img src="${userProfile.avatar}">`:'錦';
}

function openEditMyProfileModal(){
  modal(`<h3>個人信息設置</h3>
  <div style="text-align:center;margin-bottom:12px">
    <div class="me-av" style="margin:0 auto;width:64px;height:64px;cursor:pointer" onclick="document.getElementById('myAvFile').click()" id="myAvPrev">
      ${userProfile.avatar?`<img src="${userProfile.avatar}">`:'錦'}
    </div>
    <span style="font-size:11px;color:var(--ink-soft)">點擊更換我的頭像</span>
    <input type="file" id="myAvFile" accept="image/*" style="display:none" onchange="uploadMyAvatar(this)">
  </div>
  <label class="lbl">暱稱</label><input id="myNick" value="${esc(userProfile.name||'用戶')}">
  <label class="lbl">微訊號</label><input id="myWxIdInput" value="${esc(userProfile.wxid||'wxid_user')}">
  <label class="lbl">零錢餘額 (元)</label><input id="myBalInput" value="${esc(userProfile.balance||'68820.00')}">
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="saveMyProfile()">保存</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}

function uploadMyAvatar(inp){
  const f=inp.files[0];if(!f)return;
  compress(f,d=>{
    userProfile.avatar=d;
    document.getElementById('myAvPrev').innerHTML=`<img src="${d}">`;
  });
}

function saveMyProfile(){
  userProfile.name=document.getElementById('myNick').value.trim()||'用戶';
  userProfile.wxid=document.getElementById('myWxIdInput').value.trim()||'wxid_user';
  userProfile.balance=document.getElementById('myBalInput').value.trim()||'68820.00';
  save();closeModal();renderMeProfile();renderMoments();
  if(cur)renderMsgs();
  toast('資料保存成功');
}

function openWalletModal(){
  modal(`<h3>我的錢包零錢</h3>
  <div style="text-align:center;padding:16px 0">
    <div style="font-size:12px;color:var(--ink-soft)">總資產 (元)</div>
    <div style="font-size:32px;font-weight:700;color:var(--sage-deep);margin:6px 0">¥ ${userProfile.balance||'68,820.00'}</div>
  </div>
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="toast('充值功能已模擬到賬 ¥10,000');userProfile.balance=(parseFloat(userProfile.balance||0)+10000).toFixed(2);save();renderMeProfile();closeModal()">充值 ¥10,000</button>
    <button class="btn full ghost" onclick="closeModal()">關閉</button>
  </div>`);
}

