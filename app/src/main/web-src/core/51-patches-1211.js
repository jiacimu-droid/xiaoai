/* ===== v1211：推特讀帖文／線下劇場／直播 API／思維鏈 ===== */
/* ===== v1211-A：推特 AI 評論真的讀帖文 ===== */

/* 模型回的是「頂層 JSON 陣列」時，原本那個 parseJsonLoose 只認第一個 { }，
   所以評論每次都解析失敗、退回那 20 條寫死的語料。這裡專門抓陣列。 */
function xaJsonArr(raw) {
  var s = String(raw == null ? '' : raw).replace(/```[a-zA-Z]*/g, '').trim();
  var a = s.indexOf('['), b = s.lastIndexOf(']');
  if (a >= 0 && b > a) {
    try {
      var j = JSON.parse(s.slice(a, b + 1));
      if (Array.isArray(j) && j.length) return j;
    } catch (e) { }
  }
  var o = (typeof parseJsonLoose === 'function') ? parseJsonLoose(s) : null;
  if (Array.isArray(o) && o.length) return o;
  if (o && typeof o === 'object') {
    var ks = ['replies', 'arr', 'list', 'items', 'data', 'comments'];
    for (var i = 0; i < ks.length; i++) {
      if (Array.isArray(o[ks[i]]) && o[ks[i]].length) return o[ks[i]];
    }
  }
  /* 最後一道：一行一個 { } 的寫法 */
  var out = [];
  try {
    s.split('\n').forEach(function (ln) {
      var m = ln.match(/\{[\s\S]*\}/);
      if (!m) return;
      try { var x = JSON.parse(m[0]); if (x && (x.text || x.no)) out.push(x); } catch (e) { }
    });
  } catch (e) { }
  return out.length ? out : null;
}

/* 這位帳號到底是誰：機主自己訂製的角色要用人設，NPC 才用簡介 */
function xaWho(u) {
  var base = u.name + '（@' + u.handle + '，' + (u.bio || '普通使用者') + '）';
  try {
    if (typeof xIsMine === 'function' && u && u.uid && xIsMine(u.uid)) {
      var c = (typeof chars !== 'undefined' ? chars : []).find(function (x) { return x && x.id === u.uid; });
      if (c) {
        var st = String(c.setting || '').replace(/\s+/g, ' ').slice(0, 260);
        base = u.name + '（@' + u.handle + '，機主訂製的 AI：' + (c.remark || c.name) + (st ? '；人設：' + st : '') + '）';
      }
    }
  } catch (e) { }
  return base;
}

/* 帖文本身＋已經有人怎麼講，一併給它看，才不會各講各的、也不會重複 */
function xaPostCtx(p) {
  var t = String((p && p.text) || '').replace(/\s+/g, ' ').slice(0, 420);
  var q = (p && p.quote) ? '（轉述：' + String(p.quote.text || '').replace(/\s+/g, ' ').slice(0, 120) + '）' : '';
  var rl = (p && Array.isArray(p.replyList)) ? p.replyList.slice(0, 4) : [];
  var ex = rl.length
    ? '\n底下已經有人說過：\n' + rl.map(function (r) { return '- ' + String(r.text || '').slice(0, 40); }).join('\n')
    : '\n目前還沒有留言。';
  return t + q + ex;
}

/* 評論失敗時不再悶聲換語料：把原因留下來給畫面和體檢看 */
function xaCmtFail(why) {
  var old = window.__XCMT || { n: 0 };
  var now = Date.now();
  if (!why) { window.__XCMT = { at: now, why: '', n: old.n || 0 }; return; }
  window.__XCMT = { at: now, why: String(why), n: (now - (old.at || 0) < 600000) ? ((old.n || 0) + 1) : 1 };
}

/* ===== v1211-B：微信對話的思維鏈 ===== */

/* 開關存在每位角色身上：0 關、1 開。關掉時舊的想法也不顯示，但不刪掉資料 */
function cotEnsure(c) {
  if (!c) return c;
  if (c.cot === undefined) c.cot = 0;
  return c;
}
function cotOn(c) { try { return !!(c && c.cot); } catch (e) { return false; } }

/* 對話設置裡那排按鈕 */
function renderCotSetting() {
  const box = document.getElementById('cotSeg');
  if (!box || !cur) return;
  cotEnsure(cur);
  const opts = [0, 1];
  box.innerHTML = opts.map(n => `<div class="mem-btn ${cur.cot === n ? 'on' : ''}" onclick="setCot(${n})">${n ? '開啟' : '關閉'}</div>`).join('');
  const tip = document.getElementById('cotSegTip');
  if (tip) tip.textContent = cur.cot
    ? '已開啟：每收到一句話，他會先去想一次「我要怎麼回」，想法寫在氣泡上方那條「想法」裡，點一下才展開。代價是每一句要多打一次 API，回覆費用與速度都會多一倍。'
    : '關閉時不會多問那一次，氣泡上方也不會出現「想法」。之前存下的想法只是藏起來，資料還在。';
}
function setCot(n) {
  if (!cur) return;
  cotEnsure(cur);
  cur.cot = n ? 1 : 0;
  save();
  renderCotSetting();
  renderMsgs();
  toast(n ? '已開啟思維鏈：下一句開始會有「想法」' : '已關閉思維鏈：想法不再顯示');
}

/* 把最近幾句壓成一小段對話，夠他想起剛剛聊到哪裡，又不會把兩萬字規則拖進來 */
function cotHist(c, k) {
  try {
    const arr = (c.msgs || []).filter(m => m && m.type !== 'recalled').slice(-(k || 6));
    return arr.map(m => {
      let t = m.content;
      if (m.type === 'sticker') t = '[表情]';
      else if (m.type === 'voice') t = '[語音] ' + String(m.content || '').slice(0, 40);
      else if (m.type === 'image') t = '[圖片]';
      /* v1214：這幾種的內容是物件，原本會露出 [location]／[gift] 這種英文名字，金額與標題也看不到 */
      else if (m.type === 'redpacket' || m.type === 'transfer') {
        const r = (typeof rpOf === 'function') ? rpOf(m) : {};
        t = (m.type === 'redpacket' ? '[紅包] ' : '[轉賬] ') + String(r.amount || '') + '：' + String(r.note || '');
      }
      else if (m.type === 'location') t = '[位置] ' + String((m.content && m.content.title) || '');
      else if (m.type === 'gift') t = '[禮物] ' + String((m.content && m.content.name) || '');
      else if (m.type === 'card') t = '[組件]';
      else if (m.type === 'contact') t = '[名片]';
      else if (m.type === 'file') t = '[檔案]';
      else if (typeof t !== 'string') t = '[其他訊息]';
      return (m.role === 'u' ? '對方：' : '我：') + String(t).replace(/\s+/g, ' ').slice(0, 120);
    }).join('\n');
  } catch (e) { return ''; }
}

/* 真正去問一次「你開口之前心裡先動的那一下」：回 Promise，失敗就 null，不幹擾主回覆 */
function cotAsk(c, cfg) {
  if (!cotOn(c) || !cfg) return null;
  try {
    let last = '';
    /* v1212：先看「他馬上要回的是哪一句」。貼圖、語音、紅包、照片都要算，不然這些情況下整個思維鏈就消失了 */
    const ms = c.msgs || [];
    for (let i = ms.length - 1; i >= 0; i--) {
      const m = ms[i];
      if (!m || m.type === 'recalled' || m.role === 'sys') continue;
      /* v1214：break 原本寫在 if 外面，所以「最新那條是剛回完的 AI 訊息」時 last 還是空的
         ——機主連發第二句、或他先主動開口那幾輪，思維鏈就整條不見。現在往回找到妳那一句為止。 */
      if (m.role !== 'u') continue;
      last = (typeof cotDesc === 'function') ? cotDesc(m) : String(m.content || '');
      break;
    }
    if (!last) return null;
    const who = c.remark || c.name || '你';
    const persona = String(c.setting || '').replace(/\s+/g, ' ').slice(0, 300);
    let sys = '你就是「' + who + '」本人。你馬上要回對方一句微信。現在先不要回那句話，'
      + '只寫下你看完對方這句話時，心裡真正冒出來的第一個念頭：1~2 句、不超過 46 字、第一人稱、口語、'
      + '可以是他沒說出口的那部分（在意、心虛、想反問、有點生氣、不知道怎麼接）。'
      + '不要復述對方的話，不要加引號，不要用「我想」「我覺得」開頭，不要解釋，只輸出念頭本身。'
      + '這一次不准輸出 [紅包]／[轉賬]／[位置]／[語音] 標記，不准拆成好幾條訊息，也不要寫動作旁白。';
    /* v1213：念頭也是他這個人在想的 —— 機主開的內置詞與世界書整份照帶，不許只給人設那一行 */
    try { if (typeof buildSys === 'function') { var _bs = String(buildSys(c) || ''); if (_bs.length > 200) sys = _bs + '\n\n【這一次只要念頭，不准改成回覆】' + sys; } } catch (e) { }
    const usr = (persona ? '你的人設：' + persona + '\n' : '')
      + '最近幾句：\n' + (cotHist(c, 6) || '（沒有）') + '\n\n對方這一句：' + last.slice(0, 200)
      + '\n你心裡先想的是：';
    return sendChat(cfg, [{ role: 'system', content: sys }, { role: 'user', content: usr }], { noRetry: true, maxTokens: 120 })
      .then(function (t) {
        let s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
        s = s.replace(/^["'「『]+|["'」』]+$/g, '').replace(/^(我|心裡)?(想|想著|在想|念頭)[:：]/, '').trim();
        if (!s || s.length > 90) s = s.slice(0, 90);
        if (s) { cotCount(1); return s; }
        cotCount(0, '他回的是空的');
        return null;
      })
      .catch(function (e) {
        cotCount(0, String((e && e.message) || '請求失敗').slice(0, 40));
        return null;
      });
  } catch (e) { cotCount(0, '提示詞就組壞了'); return null; }
}

/* 想法比回覆慢半拍也沒關係：到了再掛到這一輪的第一個氣泡上 */
function cotLater(c, parts, prom) {
  if (!prom || !c || !parts || !parts.length) return;
  const cid = c.id;
  prom.then(function (t) {
    if (!t) return;
    try {
      parts[0].think = t;
      if (typeof save === 'function') save();
      if (typeof renderMsgs === 'function' && typeof cur !== 'undefined' && cur && cur.id === cid) renderMsgs();
    } catch (e) { }
  });
}

/* 氣泡上方那一條「想法」 */
function cotBarHtml(m, i) {
  if (!m || !m.think) return '';
  const open = !!m.thinkOpen;
  return `<div class="cot-bar${open ? ' on' : ''}" onclick="event.stopPropagation();cotToggle(${i})">`
    + `<span class="cot-ic">💭</span><span class="cot-tt">想法</span>`
    + `<span class="cot-cut${open ? ' hide' : ''}">${esc(String(m.think).slice(0, 18))}${String(m.think).length > 18 ? '…' : ''}</span>`
    + `<span class="cot-ar">${open ? '收起 ▲' : '點開 ▼'}</span></div>`
    + `<div class="cot-box${open ? ' show' : ''}">${esc(String(m.think))}</div>`;
}
function cotToggle(i) {
  try {
    if (!cur || !cur.msgs) return;
    const m = cur.msgs[i];
    if (!m || !m.think) return;
    m.thinkOpen = !m.thinkOpen;
    renderMsgs();
  } catch (e) { }
}

/* 樣式補一塊，不動原本那份 */
(function () {
  try {
    if (document.getElementById('v1211css')) return;
    const s = document.createElement('style');
    s.id = 'v1211css';
    s.textContent = [
      '.cot-bar{display:inline-flex;flex-wrap:nowrap;align-items:center;gap:6px;max-width:100%;margin:0 0 4px 2px;padding:3px 9px;border-radius:11px;',
      'background:rgba(120,120,128,.13);border:1px solid rgba(120,120,128,.2);font-size:11px;line-height:1.5;color:var(--ink-soft);cursor:pointer}',
      '.cot-bar .cot-ic{font-size:11px;opacity:.85;flex:none}',
      '.cot-bar .cot-tt{font-weight:700;letter-spacing:.5px;opacity:.8;flex:none;white-space:nowrap}',
      '.cot-bar .cot-cut{opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34vw;min-width:0}',
      '.cot-bar .cot-cut.hide{display:none}',
      '.cot-bar .cot-ar{opacity:.55;font-size:10px;flex:none;white-space:nowrap}',
      '.cot-bar.on{background:rgba(120,120,128,.2)}',
      '.cot-box{display:none;max-width:82%;margin:0 0 5px 2px;padding:8px 11px;border-radius:12px;',
      'background:rgba(120,120,128,.1);border-left:2px solid rgba(120,120,128,.34);',
      'font-size:11.5px;line-height:1.65;color:var(--ink-soft);white-space:pre-wrap;word-break:break-word}',
      '.cot-box.show{display:block}',
      '.lvv_aibar{font-size:10.5px;line-height:1.5;color:rgba(255,255,255,.62);padding:2px 12px 4px;cursor:pointer;text-shadow:0 1px 3px rgba(0,0,0,.5)}',
      '.lvv_aibar.on{color:#9fd8ff}',
      '.lvv_aibar:active{opacity:.7}'
    ].join('');
    document.head.appendChild(s);
  } catch (e) { }
})();

/* ===== v1211-C：直播的彈幕與主播台詞真的去問 AI ===== */

/* 全局開關：0 只用本地樣板（不燒額度）、1 省著問、2 盡量都問。預設 1 */
function lvAiModeGet() {
  try {
    var v = DB.get('lvAi', 1);
    return (v === 0 || v === 2) ? v : 1;
  } catch (e) { return 1; }
}
function lvAiModeSet(n) {
  try { DB.set('lvAi', n); } catch (e) { }
}

/* 把彈幕區最近的東西講成一段文字，喂給模型當上下文 */
function lvDanCtx(L, k) {
  try {
    if (!L || !L.msgs) return '';
    var a = L.msgs.filter(function (m) { return m && m.kind !== 'sys'; }).slice(-(k || 8));
    return a.map(function (m) {
      if (m.kind === 'gift') return '（' + m.nm + ' 送了 ' + m.gn + ' ×' + (m.q || 1) + '）';
      var who = m.who === 'me' ? '機主' : (m.who === 'host' ? '主播' + lvNM(L.host) : m.nm);
      return who + '：' + String(m.tx || '').slice(0, 40);
    }).join('\n');
  } catch (e) { return ''; }
}
/* 主播自己上幾句講過什麼，免得一直重複開場 */
function lvHostCtx(L, k) {
  try {
    if (!L || !L.msgs) return '';
    return L.msgs.filter(function (m) { return m && m.kind === 'tx' && m.who === 'host'; }).slice(-(k || 3))
      .map(function (m) { return '- ' + String(m.tx || '').slice(0, 50); }).join('\n');
  } catch (e) { return ''; }
}
/* 本地樣板不再冒充 AI：一場裡只講一次 */
function lvLocalNote(L, tx) {
  try {
    if (!L || L.__note) return;
    L.__note = 1;
    lvPush({ kind: 'sys', tx: tx });
  } catch (e) { }
}
function lvFailNote(L, tx) {
  try {
    if (!L || L.__fail) return;
    /* v1214：場次已經換掉了，這句「調用失敗」不該貼進新房間 */
    if (typeof lvSameRoom === 'function' && !lvSameRoom(L)) return;
    L.__fail = 1;
    lvPush({ kind: 'sys', tx: tx });
  } catch (e) { }
}
function lvErrTxt(e) {
  try { if (typeof friendly === 'function') return String(friendly(e)).slice(0, 40); } catch (_f) { }
  return String((e && e.message) || '未知').slice(0, 40);
}

/* 觀眾那一路：真的去問 AI，下一句彈幕要接得住場子 */
function lvViewerAiTick(L) {
  var names = L.viewers.slice(0, 6).map(function (v) { return v.nm; }).join('、');
  if (!names) return false;
  L.busy = true;
  var who = L.role === 'host' ? '機主本人（就是對話框那個人）' : lvNM(L.host);
  var sys = '你在模擬一場直播的彈幕區。只輸出合法 JSON 陣列，不要代碼塊標記，不要解釋。' + ((typeof lvRuleBlock === 'function') ? lvRuleBlock(L) : '');/* v1213 */
  var usr = '主播是「' + who + '」。\n彈幕區最近這樣：\n' + (lvDanCtx(L, 8) || '（才剛開場，還沒人說話）')
    + '\n請接著寫 1~2 條觀眾的下一句彈幕：要接得住上面說過的內容（可以追問、吐槽、附和、報自己這邊幾點了），不准重複已經有的一模一樣的話，'
    + '每條 5~18 字，繁體中文，像真人隨手打的。觀眾名字只能從這些裡面選：' + names + '。格式：[{"n":"觀眾名","t":"彈幕內容"}]';
  window.__lvVp = sendChat(lvCfg(), [{ role: 'system', content: sys }, { role: 'user', content: usr }], { noRetry: true, maxTokens: 220 })
    .then(function (raw) {
      L.busy = false;
      if (!lvSameRoom(L)) return;/* v1214 */
      var arr = lvJson(raw);
      if (!arr.length && typeof xaJsonArr === 'function') arr = xaJsonArr(raw) || [];
      if (!arr.length) {
        var one = lvPlain(raw);
        if (!one) { lvFailNote(L, 'AI 這一次沒回彈幕，先當沒這回事'); return; }
        var vv = lvViewerPick();
        lvPush({ kind: 'tx', who: 'v', nm: vv.nm, tx: String(one).slice(0, 40) });
        return;
      }
      arr.slice(0, 2).forEach(function (x, i) {
        setTimeout(function () {
          if (!lvSameRoom(L)) return;/* v1214 */
          var tx = String((x && x.t) || '').slice(0, 40);
          if (!tx) return;
          lvPush({ kind: 'tx', who: 'v', nm: String((x && x.n) || lvViewerPick().nm).slice(0, 12), tx: tx });
        }, i * 1100);
      });
    })
    .catch(function (e) {
      L.busy = false;
      lvFailNote(L, 'AI 彈幕調用失敗：' + lvErrTxt(e) + '（接下來幾條先走本地樣板）');
    });
  return true;
}

/* 主播那一路：AI 自己直播時，先看彈幕再開口 */
function lvHostAiTick(L, md) {
  var c = L.host;
  if (!c || typeof buildSys !== 'function' || typeof sendChat !== 'function') return false;
  var seen = L.seenSeq || 0;
  var fresh = (L.msgs || []).filter(function (m) { return m && m.i > seen && m.kind !== 'sys' && m.who !== 'host'; });
  if (fresh.length) L.seenSeq = fresh[fresh.length - 1].i;
  /* 省著問：沒人說話時隔一次才開口，有人說話就馬上回 */
  if (md === 1 && !fresh.length) {
    L.__hop = (L.__hop || 0) + 1;
    if (L.__hop % 2) return false;
  }
  if (L.busy) return false;
  L.busy = true;
  var sys = buildSys(c) + '\n\n【直播情境】你正在開直播，鏡頭前只有你一個人，觀眾在彈幕區刷話。'
    + '你的回覆只會有要講出口的那句話：20~50 字，繁體中文，不要旁白、不要引號、不要任何格式標記，不要每句都歡迎新來的人。';
  var usr = '彈幕區現在這樣：\n' + (lvDanCtx(L, 12) || '（才剛開場，還沒人說話）')
    + '\n你上幾句已經說過：\n' + (lvHostCtx(L, 3) || '（還沒開口）')
    + '\n現在輪到你講下一句：要是觀眾有說話就挑一條真的回應他，沒人說話就接著你剛才講的往下講，不要重複已經說過的句子。';
  sendChat(lvCfg(), [{ role: 'system', content: sys }, { role: 'user', content: usr }], { noRetry: true })
    .then(function (raw) {
      L.busy = false;
      if (!lvSameRoom(L)) return;/* v1214 */
      var t = lvPlain(raw);
      if (!t) return;
      lvPush({ kind: 'tx', who: 'host', nm: lvNM(c), tx: t.slice(0, 90) });
      if (lvTtsOn()) lvSay(t, true);
    })
    .catch(function (e) {
      L.busy = false;
      lvFailNote(L, 'AI 主播調用失敗：' + lvErrTxt(e) + '（接下來先走本地樣板）');
    });
  return true;
}

/* 直播間底下那一條小字：告訴人也讓人能換檔位 */
function lvAiBar() {
  try {
    var n = document.getElementById('lvvAiBar');
    if (!n) return;
    var md = lvAiModeGet();
    n.textContent = (md === 2 ? '彈幕／台詞：每一句都真的去問 AI'
      : (md === 1 ? '彈幕／台詞：省著問 AI（有人說話就馬上問）'
        : '彈幕／台詞：只用本地樣板（不問 AI）')) + ' · 點一下換';
    n.className = 'lvv_aibar' + (md ? ' on' : '');
  } catch (e) { }
}
function lvAiCycle() {
  var md = lvAiModeGet();
  md = md === 0 ? 1 : (md === 1 ? 2 : 0);
  lvAiModeSet(md);
  lvAiBar();
  toast(md === 2 ? '已切到「盡量都問」：每一句都去問 AI，額度燒得快'
    : (md === 1 ? '已切到「省著問」：有人說話才問，冷場時隔一次問一次'
      : '已切到「只用本地樣板」：不再問 AI，彈幕與台詞都是寫死的'));
}

/* ===== v1211-E：體檢看得見這三條新路 ===== */
function v1211PeekRows() {
  var api = false;
  try { api = !!(typeof activeApi === 'function' && activeApi()); } catch (e) { api = false; }
  var head = api ? '這台有接 API。' : '還沒接 API — 下面這些全都會退回本地樣板。';

  var tw;
  try {
    var r = window.__XCMT;
    tw = (r && r.why)
      ? ('上一次 AI 評論沒讀成功的理由：' + r.why + '（只有這種情況才會退回那 20 條寫死的語料，共退回 ' + (r.n || 1) + ' 次）')
      : 'AI 評論現在會先把帖文原文和已經有人講過的都塞進去，回不來才用寫死的語料。';
  } catch (e) { tw = 'AI 評論那條路查不到。'; }

  var lv;
  try {
    var md = (typeof lvAiModeGet === 'function') ? lvAiModeGet() : 1;
    lv = md === 2 ? '直播切在「盡量都問」：彈幕與主播台詞每一句都去問 AI。'
      : (md === 1 ? '直播切在「省著問」：有人說話就馬上問，冷場時隔一次問一次；這一段是本地樣板時會自己標明。'
        : '直播切在「只用本地樣板」：現在這些彈幕和台詞都不是 AI 說的。');
  } catch (e) { lv = '直播檔位查不到。'; }

  var cot = '—';
  try {
    var arr = (typeof chars !== 'undefined' && chars) ? chars : [];
    var n = 0;
    arr.forEach(function (c) { if (c && c.cot) n++; });
    cot = arr.length ? (n + ' / ' + arr.length + ' 位開了') : '還沒有角色';
  } catch (e) { }
  /* v1212：這條路以前整個沒接上，所以要把問過幾次、拿到幾次攤開來看 */
  try {
    var _cs = window.__COT || { ok: 0, bad: 0, why: '' };
    cot += '（這段時間問了 ' + (_cs.ok + _cs.bad) + ' 次，拿到 ' + _cs.ok + ' 次'
      + (_cs.bad ? '，失敗 ' + _cs.bad + ' 次，最後一次是「' + String(_cs.why || '') + '」' : '，一次都沒落空') + '）';
  } catch (e) { }

  var line = head + ' 推特：' + tw + ' 直播：' + lv + ' 思維鏈：' + cot + '（開著的角色每回一句要多打一次 API）。';
  return '<div class="pc-row"><div class="pc-t">推特・直播・思維鏈</div><div class="pc-s">' + esc(line) + '</div></div>';
}



