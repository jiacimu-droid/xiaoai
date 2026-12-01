/* ===== v1206：紅包別亂發＋點開看得見金額、表情包能發能分情緒、世界書與內置詞真的進 prompt ===== */

/* ---------- A. 紅包／轉賬：內容正規化 + 亂發閘門 ---------- */
var RP_MAX_AMT = 520;          /* AI 自己發的金額上限（紅包與轉賬都算） */
var RP_COOL_H = 12;            /* 兩筆之間最少間隔（小時） */
var RP_LOOKBACK = 24;          /* 往回數他發了幾條 */
var RP_ASK_RE = /(紅包|錢|鈔票|打錢|轉賬|轉帳|請客|買單|生日|過年|新年|春節|聖誕|情人節|七夕|中秋|節日|520|1314|沒錢|窮|餓|吃|喝|奶茶|咖啡|夜宵|宵夜|辛苦|加薪|中獎|工資|薪水|還錢|借|賠禮|道歉|哄|賞|小費|零用|紅利|獎金|提成|外快|發紅)/;
var RP_OK_TEXT_RE = /(生日|過年|新年|春節|聖誕|情人節|七夕|中秋|節日|恭喜|開工|畢業|考上|請客|還錢|賭輸|輸了|輸給|道歉|賠禮|哄|補償|紅包|加薪|中獎|工資|零用|紀念日|第一次|見面|辛苦|犒賞|發紅包|紅包)/;

function rpNumStr(v) {
  var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, ''));
  if (!(n > 0)) return '';
  if (n > 99999) n = 99999;
  return (Math.round(n * 100) / 100).toFixed(2);
}
/* 不管存的是 {amount,note} 還是整串文字，都剝出金額與祝賀語 */
function rpOf(m) {
  var c = m && m.content, a = '', n = '';
  if (c && typeof c === 'object') { a = String(c.amount == null ? '' : c.amount); n = String(c.note || ''); }
  else {
    var s = String(c == null ? '' : c), mm = s.match(/\d+(?:\.\d{1,2})?/);
    a = mm ? mm[0] : '';
    n = s.replace(mm ? mm[0] : '', '').replace(/^[|｜:：\s，,]+/, '').trim();
  }
  if (!n) n = '恭喜發財，大吉大利';
  return { amount: rpNumStr(a) || '8.88', note: n };
}
function rpWhoA() { try { return String((cur && (cur.remark || cur.name)) || '他'); } catch (e) { return '他'; } }
/* 往回數他發了幾條；碰到紅包／轉賬就回報「隔了幾條」（0＝剛發過）；24 條之內沒有就回 -1 */
function rpRecentCount(c) {
  try {
    var ms = (c && c.msgs) || [], n = 0, i;
    for (i = ms.length - 1; i >= 0 && n < RP_LOOKBACK; i--) {
      if (!ms[i] || ms[i].role !== 'a') continue;
      if (ms[i].type === 'redpacket' || ms[i].type === 'transfer') return n;
      n++;
    }
    return -1;
  } catch (e) { return -1; }
}
function rpLastMoneyTs(c) {
  try {
    var ms = (c && c.msgs) || [], i;
    for (i = ms.length - 1; i >= 0; i--) {
      if (ms[i] && ms[i].role === 'a' && (ms[i].type === 'redpacket' || ms[i].type === 'transfer')) return Number(ms[i].ts) || 0;
    }
    return 0;
  } catch (e) { return 0; }
}
/* 核心：沒有理由、或者最近才發過 → 把紅包／轉賬悄悄摘掉，正文照樣留著 */
function actGate(c, parts, txt) {
  try {
    if (!Array.isArray(parts)) return parts;
    var has = false, i;
    for (i = 0; i < parts.length; i++) if (parts[i] && (parts[i].type === 'redpacket' || parts[i].type === 'transfer')) has = true;
    if (!has) return parts;
    if (!c) c = (typeof cur !== 'undefined' ? cur : null);
    txt = (typeof cxActNorm === 'function') ? cxActNorm(txt) : String(txt || '');
    var ask = false;
    try {
      var _ut = String((typeof cxLastUserText === 'function' ? cxLastUserText(c) : '') || '');
      ask = (typeof rpIsAsk === 'function') ? rpIsAsk(_ut) : RP_ASK_RE.test(_ut);
    } catch (e2) { }
    var _rt = txt.replace(/\[(紅包|轉賬|轉帳|位置)\][ \t]*/g, ' ');
    var reason = (typeof rpHasReason === 'function') ? rpHasReason(_rt) : RP_OK_TEXT_RE.test(_rt);
    var recent = rpRecentCount(c);
    var lastTs = rpLastMoneyTs(c);
    /* v1207：v1206 那組（12 小時＋24 條＋25%）實際上一整天都湊不齊，機主改成能自己調頻率 */
    var lv = (typeof rpLv === 'function') ? rpLv() : { cool: 45, look: 8, askLook: 2, p: 0.55, auto: 0.18, cap: 520 };
    var key = (typeof rpLevelKey === 'function') ? rpLevelKey() : 'normal';
    var gapMin = lastTs ? (Date.now() - lastTs) / 60000 : 1e9;
    var need = ask ? lv.askLook : lv.look;
    var roomOk = recent < 0 || recent >= need;
    var coolOk = gapMin > (ask ? Math.min(lv.cool, 5) : lv.cool);
    var dice = ask ? 2 : (reason ? lv.p : lv.auto);
    var allow = key !== 'off' && roomOk && coolOk && Math.random() < dice;
    var kept = 0, out = [];
    for (i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p || (p.type !== 'redpacket' && p.type !== 'transfer')) { out.push(p); continue; }
      if (!allow || kept >= 1) continue;
      var o = rpOf(p);
      var amt = rpNumStr(o.amount) || (p.type === 'transfer' ? '520.00' : '52.00');
      var capA = Math.min(RP_MAX_AMT, lv.cap || 520);
      if (!ask && !reason && parseFloat(amt) > 52) amt = '52.00';
      if (parseFloat(amt) > capA) amt = capA.toFixed(2);
      p.content = { amount: amt, note: o.note };
      p.ts = Date.now();
      kept++; out.push(p);
    }
    /* v1208：整則只有一顆紅包時，摘掉就得留一句話，否則機主看到的是「他完全不回」 */
    if (!out.length) {
      for (i = 0; i < parts.length; i++) {
        var q = parts[i];
        if (!q || (q.type !== 'redpacket' && q.type !== 'transfer')) continue;
        var o2 = rpOf(q);
        var nt = String(o2.note || '').trim();
        out.push({ type: 'text', content: nt ? nt : '……' });
        break;
      }
    }
    return out;
  } catch (e) { return Array.isArray(parts) ? parts : []; }
}
function actGateSafe(c, parts, txt) { try { return actGate(c, parts, txt); } catch (e) { return parts; } }

/* ---------- B. 點開紅包：整頁顯示金額 ---------- */
function openRP(el) {
  try {
    var g = function (k, d) { return el && el.getAttribute ? (el.getAttribute(k) || d) : d; };
    var amt = rpNumStr(g('data-amt', '')) || '8.88';
    var note = g('data-note', '') || '恭喜發財，大吉大利';
    var who = g('data-who', '他');
    var tf = g('data-tf', '') === '1';
    var old = document.getElementById('rpSheet');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.id = 'rpSheet';
    d.className = 'rp-sheet';
    d.innerHTML = '<div class="rp-page">'
      + '<div class="rp-close" onclick="closeRP()">✕</div>'
      + '<div class="rp-from"><span class="rp-av">' + esc(String(who).slice(0, 1)) + '</span>'
      + '<div class="rp-nm">' + esc(who) + ' 發的' + (tf ? '轉賬' : '紅包') + '</div></div>'
      + '<div class="rp-card">'
      + '<div class="rp-bless">' + esc(note) + '</div>'
      + '<div class="rp-money"><small>￥</small><b>' + esc(amt) + '</b></div>'
      + '<div class="rp-tip">' + (tf ? '款項已到賬' : '已存入零錢') + '</div>'
      + '<div class="rp-tail">—— ' + (tf ? '微信轉賬' : '微信紅包') + ' ——</div>'
      + '</div>'
      + '<div class="rp-btn" onclick="closeRP()">收進零錢包</div>'
      + '<div class="rp-fine">這裡只是一個數字，不會真的動到你的錢。</div>'
      + '</div>';
    document.body.appendChild(d);
    setTimeout(function () { d.classList.add('on'); }, 16);
    if (el && el.classList) el.classList.add('opened');
    var sub = el && el.querySelector ? el.querySelector('.rp-hint') : null;
    if (sub) sub.textContent = tf ? '已收賬' : '已開過';
    /* 記到那則訊息上，重畫畫面也不會又變回「沒開過」 */
    try {
      var mi = el && el.getAttribute ? parseInt(el.getAttribute('data-mi'), 10) : NaN;
      var ms = (cur && cur.msgs) || [];
      if (mi >= 0 && ms[mi]) { ms[mi].opened = 1; if (typeof save === 'function') save(); }
    } catch (e3) { }
  } catch (e) { try { toast('紅包打不開'); } catch (e2) { } }
}
function closeRP() {
  try {
    var d = document.getElementById('rpSheet');
    if (!d) return;
    d.classList.remove('on');
    setTimeout(function () { if (d && d.parentNode) d.parentNode.removeChild(d); }, 240);
  } catch (e) { }
}

/* ---------- C. 表情包：情緒分欄 + 選擇器 + 管理 ---------- */
var STK_EMO = [['happy', '開心'], ['saji', '撒嬌'], ['shy', '害羞'], ['flat', '無語'], ['sad', '難過'], ['angry', '生氣'], ['miss', '想念'], ['calm', '平靜'], ['other', '其他']];
var stkFilter = '';
function stkEmoName(k) {
  for (var i = 0; i < STK_EMO.length; i++) if (STK_EMO[i][0] === k) return STK_EMO[i][1];
  return '未分類';
}
function stkEmoOf(s) { return stkEmoName(s && s.emo); }
function stkTabHtml() {
  var T = document.getElementById('stkTabs');
  if (!T) return;
  var one = function (k, label) {
    var n = 0, i;
    for (i = 0; i < stickers.length; i++) if (String(stickers[i].emo || '') === k) n++;
    return '<div class="stk-t' + (stkFilter === k ? ' on' : '') + '" onclick="stkTabSet(\'' + k + '\')">' + label + '<i>' + n + '</i></div>';
  };
  T.innerHTML = one('', '全部') + STK_EMO.map(function (e) { return one(e[0], e[1]); }).join('');
}
function openStk() {
  if (!document.getElementById('stkGrid')) return;
  if (!stickers.length) { toast('還沒有表情包，先去「我 → 表情庫管理」導入圖片'); return; }
  stkTabHtml();
  stkRender();
  document.getElementById('stkpick').classList.add('on');
}
function stkTabSet(k) { stkFilter = String(k || ''); stkTabHtml(); stkRender(); }
function stkRender() {
  var G = document.getElementById('stkGrid');
  if (!G) return;
  var rows = [], i;
  for (i = 0; i < stickers.length; i++) {
    if (stkFilter && String(stickers[i].emo || '') !== stkFilter) continue;
    rows.push(i);
  }
  if (!rows.length) { G.innerHTML = '<div class="sub">這一欄還沒有表情，去「我 → 表情庫管理」幫表情選個情緒。</div>'; return; }
  G.innerHTML = rows.map(function (i) {
    var s = stickers[i];
    return '<div class="cell" onclick="pickStk(' + i + ')"><img src="' + s.url + '" alt=""><span>' + esc(s.name) + '</span><i class="emo">' + stkEmoOf(s) + '</i></div>';
  }).join('');
}
/* 丟表情也算開了口，照樣要讓他有機會回話 */
function pickStk(i) {
  if (!cur) return toast('先選一個好友');
  if (cur.blocked) return toast('對方已被妳拉黑');
  var s = stickers[i]; if (!s) return;
  var t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  cur.msgs.push({ role: 'u', type: 'sticker', content: s.name, time: t });
  save(); closeStk(); renderMsgs();
  try { if (typeof scheduleAutoReply === 'function') scheduleAutoReply(cur); } catch (e) { }
}
function mngStk() {
  var rows = stickers.map(function (s, i) {
    var chips = STK_EMO.map(function (e) {
      return '<span class="stk-c' + (String(s.emo || '') === e[0] ? ' on' : '') + '" onclick="setStkEmo(' + i + ',\'' + e[0] + '\')">' + e[1] + '</span>';
    }).join('');
    return '<div class="stk-m"><div class="row" style="justify-content:space-between;align-items:center">'
      + '<div class="row"><img src="' + s.url + '" alt="" style="width:40px;height:40px;border-radius:9px;object-fit:cover">'
      + '<input value="' + esc(s.name) + '" onchange="renameStk(' + i + ',this.value)" style="margin:0;width:110px"></div>'
      + '<button class="btn dg sm" onclick="delStk(' + i + ')">刪</button></div>'
      + '<div class="stk-chips">' + chips + '</div></div>';
  }).join('');
  modal('<h3>表情庫管理</h3>'
    + '<div style="font-size:11px;color:var(--ink-soft);line-height:1.6;margin:0 0 10px">幫每張表情選一個情緒，AI 就知道什麼時候該發哪一張；沒分類的他不會亂發。分好之後，聊天框「＋」裡的表情包也照這些欄分開。</div>'
    + '<button class="btn full" style="margin-bottom:12px" onclick="document.getElementById(\'stkf\').click()">批量導入圖片</button>'
    + '<input type="file" id="stkf" accept="image/*" multiple style="display:none" onchange="importStk(this)">'
    + '<div id="stkMng">' + (rows || '<div class="sub">還沒有表情，先點上面導入圖片</div>') + '</div>'
    + '<button class="btn full ghost" style="margin-top:12px" onclick="closeModal()">關閉</button>');
}
function setStkEmo(i, k) {
  if (!stickers[i]) return;
  stickers[i].emo = (String(stickers[i].emo || '') === k) ? '' : k;
  save(); mngStk();
}
function importStk(inp) {
  var fs = [].slice.call(inp.files || []), done = 0;
  if (!fs.length) return;
  fs.forEach(function (f) {
    compress(f, function (d) {
      var base = String((f && f.name) || '表情').replace(/\.[^.]+$/, '');
      var nm = base, n = 2;
      while (stickers.some(function (s) { return s.name === nm; })) nm = base + ' ' + (n++);
      stickers.push({ name: nm, url: d, isGlobal: true, emo: guessEmoFromName(base) });
      done++;
      if (done === fs.length) { save(); mngStk(); toast('已導入 ' + done + ' 張，逐張選一下情緒他才會用對'); }
    });
  });
}
/* 檔名裡帶「開心／哭／怒」這類字的，導入時先猜一個情緒，省得逐張點 */
function guessEmoFromName(s) {
  var t = String(s || '');
  var map = [['happy', /開心|笑|哈哈|快樂|樂/], ['saji', /撒嬌|哼|抱抱|求陪/], ['shy', /害羞|臉紅|捂臉/],
  ['flat', /無語|汗|流汗|額/], ['sad', /哭|傷心|難過|淚/], ['angry', /怒|生氣|罵|炸/],
  ['miss', /想你|想我|思念/], ['calm', /嗯|好的|哦|平靜|摸魚/]];
  for (var i = 0; i < map.length; i++) if (map[i][1].test(t)) return map[i][0];
  return '';
}
/* 給 AI 的表情包清單：按情緒分好，他才知道什麼時候用哪張 */
function stkPromptBlock() {
  try {
    if (!stickers || !stickers.length) return '';
    var by = {}, i;
    for (i = 0; i < stickers.length; i++) {
      var k = String(stickers[i].emo || '');
      (by[k] = by[k] || []).push(stickers[i].name);
    }
    var lines = [];
    for (i = 0; i < STK_EMO.length; i++) {
      var e = STK_EMO[i];
      if (by[e[0]] && by[e[0]].length) lines.push('· 想表達「' + e[1] + '」：' + by[e[0]].join('、'));
    }
    if (by[''] && by[''].length) lines.push('· 還沒分情緒（不知道是什麼意思，不准用）：' + by[''].join('、'));
    return '\n\n【表情包·硬性】你也可以像真人一樣丟表情包，寫成單獨一行：[表情:名字]，名字只能從下面這份清單裡挑，一個字都不能改。\n'
      + lines.join('\n')
      + '\n規則：一條回覆最多丟一張；情緒真的到了才丟，沒到就老老實實打字；丟完不要再寫「（丟了個表情包）」這種旁白，也不要重複表情的名字；對方丟表情時你直接接住情緒回話，不要說「你發了個表情」。\n沒有分情緒的那一欄，代表你根本不知道它表達什麼，不准用。';
  } catch (e) { return ''; }
}

/* ---------- D. 世界書：默認全部生效 ---------- */
function wbAllOn() { try { return String(DB.get('wbAll', '1')) !== '0'; } catch (e) { return true; } }
function wbToggleAll() {
  var on = wbAllOn();
  try { DB.set('wbAll', on ? '0' : '1'); } catch (e) { }
  toast(on ? '世界書改為只生效「全局＋已綁定」' : '世界書全部生效（含還沒綁定的）');
  try { promptCheckRefresh(); } catch (e) { }
}
function wbActive(c) {
  try {
    var list = (typeof wbs !== 'undefined' && Array.isArray(wbs)) ? wbs : [];
    var b = (c && c.bound) || [];
    return list.filter(function (w) {
      if (!w || !String(w.content || '').trim()) return false;
      if (wbAllOn()) return true;
      return w.scope === 'global' || b.indexOf(w.id) >= 0;
    });
  } catch (e) { return []; }
}
function wbUnboundCount(c) {
  try {
    var b = (c && c.bound) || [];
    return ((typeof wbs !== 'undefined' && wbs) || []).filter(function (w) { return w && w.scope !== 'global' && b.indexOf(w.id) < 0 && String(w.content || '').trim(); }).length;
  } catch (e) { return 0; }
}
/* 世界書原文：挪到 system 最後一塊，離生成點最近 */
function wbBlock(c) {
  var books = wbActive(c);
  if (!books.length) return '';
  var tot = 0;
  books.forEach(function (w) { tot += String(w.content || '').length; });
  return '\n\n【世界書 · ' + books.length + ' 份／' + tot + ' 字 · 完整原文 · 硬性背景】\n'
    + '這下面每一份都是這個世界裡真的存在的事實，不是參考資料。寫之前先想清楚眼前這一幕碰到哪一份，碰到了就照著寫；'
    + '不准自創跟它衝突的設定，不准把清單當裝飾跳過去，更不准在回覆裡出現「世界書」「設定」這兩個詞。\n'
    + books.map(function (w) { return '＜' + String(w.name || '未命名') + '·' + String(w.content || '').length + '字·完整原文＞\n' + w.content; }).join('\n\n')
    + '\n＜／世界書 · 以上 ' + books.length + ' 份讀完就要全部落地＞';
}

/* ---------- E. 收尾摘要：插在最後一條 user 前面，離生成點最近的一句話 ---------- */
function aiDigestText(c) {
  try {
    c = c || (typeof cur !== 'undefined' ? cur : null);
    var out = [], n = 0;
    try { n = aiRules().filter(function (r) { return r && r.on && r.x; }).length; } catch (e) { }
    var bs = wbActive(c), bt = 0;
    bs.forEach(function (w) { bt += String(w.content || '').length; });
    var st = 0;
    try { st = (stickers || []).length; } catch (e) { }
    out.push('【送出前最後一道·硬性】這不是新資料，是提醒你上面已經寫過的東西要真的做到。');
    if (n) out.push('本機規則 ' + n + ' 份、本次任務的內置創作規則也要一起：這輪回覆裡必須看得見它們的痕跡，只挑一兩條來演視為沒讀。');
    if (bs.length) out.push('世界書 ' + bs.length + ' 份／' + bt + ' 字（' + bs.map(function (w) { return w.name; }).join('、') + '）全部生效：這一幕碰到哪一份就照哪一份寫，不准衝突、不准複述清單。');
    if (st) out.push('想丟表情包就單獨一行 [表情:名字]，名字只能從上面清單裡挑，一條回覆最多一張。');
    out.push(typeof rpDigestNote === 'function' ? rpDigestNote() : '紅包、轉賬、位置這類東西沒有真實理由就不要發，寫了本機也會幫你摘掉。');
    /* v1207：兩萬字攤在後面一定會被跳，這裡把規則裡的硬性句子原封不動抽幾條，貼在離生成點最近的地方 */
    var _hl=(typeof hardChecklist==='function')?hardChecklist(c):[];
    if(_hl.length)out.push('【上面那疊規則裡最容易被跳過的硬性條目 · 送出前逐條對一次】\n'+_hl.map(function(x){return '· '+x;}).join('\n'));
    return out.join('\n');
  } catch (e) { return ''; }
}

/* ---------- F. 提示詞體檢：讓機主看得見到底帶了什麼 ---------- */
function promptCheckRefresh() {
  var box = document.getElementById('pcBody');
  if (!box) return;
  var c = (typeof cur !== 'undefined' ? cur : null);
  var rules = [], n = 0, charsR = 0;
  try {
    rules = aiRules().filter(function (r) { return r && r.on && r.x; });
    n = rules.length; charsR = rules.reduce(function (s, r) { return s + String(r.x || '').length; }, 0);
  } catch (e) { }
  var ps = [], pn = 0, pc = 0;
  try {
    ps = (typeof presetObjsFor === 'function') ? presetObjsFor(c) : ((c && c.presets) || []).map(function (k) { return (typeof CHAT_PRESETS !== 'undefined' ? CHAT_PRESETS[k] : null); }).filter(Boolean);
    pn = ps.length; pc = ps.reduce(function (s, x) { return s + String(x.text || '').length; }, 0);
  } catch (e) { }
  var bs = wbActive(c), bt = 0;
  bs.forEach(function (w) { bt += String(w.content || '').length; });
  var un = wbUnboundCount(c), st = 0, stE = 0;
  try {
    st = (stickers || []).length;
    stE = (stickers || []).filter(function (s) { return !!String(s.emo || ''); }).length;
  } catch (e) { }
  var mem = (c && Array.isArray(c.memories)) ? c.memories.length : 0;
  var sysLen = 0;
  try { if (c && typeof buildSys === 'function') sysLen = String(buildSys(c) || '').length; } catch (e) { }
  function row(t, s, warn) {
    return '<div class="pc-row' + (warn ? ' warn' : '') + '"><div class="pc-t">' + t + '</div><div class="pc-s">' + s + '</div></div>';
  }
  box.innerHTML = '<div class="pc-c">'
    + row('本機核心規則', n ? (n + ' 份／' + charsR.toLocaleString() + ' 字 · ' + rules.map(function (r) { return r.t; }).join('、')) : '沒有一份開著 — 這才是 AI 不讀規則最常見的原因', n ? '' : 'w')
    + row('對話內置詞（這個角色）', pn ? (pn + ' 份／' + pc.toLocaleString() + ' 字 · ' + ps.map(function (x) { return x.name; }).join(' + ')) : '這個角色沒有勾任何內置詞（在「檔案 → 內置創作規則」裡選）', pn ? '' : 'w')
    + row('世界書', bs.length ? (bs.length + ' 份／' + bt.toLocaleString() + ' 字 · ' + bs.map(function (w) { return w.name; }).join('、')) : '一份都沒生效 — 要嘛沒有世界書，要嘛被關掉了', bs.length ? '' : 'w')
    + (typeof v1217PeekRows === 'function' ? v1217PeekRows() : '')
    + (typeof v1216PeekRows === 'function' ? v1216PeekRows() : '')
    + (typeof v1215PeekRows === 'function' ? v1215PeekRows() : '')
    + (typeof v1214PeekRows === 'function' ? v1214PeekRows() : '')
    + (typeof v1213PeekRows === 'function' ? v1213PeekRows() : '')
    + (typeof v1211PeekRows === 'function' ? v1211PeekRows() : '')
    + (typeof v1210PeekRows === 'function' ? v1210PeekRows() : '')
    + (typeof v1209PeekRows === 'function' ? v1209PeekRows() : '')
    + (typeof v1208PeekRows === 'function' ? v1208PeekRows() : '')
    + (typeof v1207PeekRows === 'function' ? v1207PeekRows() : '')
    + (un ? '<div class="pc-row"><div class="pc-t">未綁定的世界書</div><div class="pc-s">' + un + ' 本 · ' + (wbAllOn() ? '「全部生效」開著，已經一起送出去' : '目前不會送出去') + '</div></div>' : '')
    + row('表情包', st ? (st + ' 張，其中 ' + stE + ' 張分了情緒 · AI 用 [表情:名字] 丟') : '還沒有表情包', st ? '' : 'w')
    + row('長期記憶', mem ? (mem + ' 條會一起送') : '還沒有長期記憶（聊天裡可以讓他記）', '')
    + '<div class="pc-sum">這次送出去的 system 共 ' + sysLen.toLocaleString() + ' 字，前面還會再疊上本機規則與最後一道提醒。'
    + '<span class="pc-a" onclick="promptPeek()">看原文</span></div>'
    + '<div class="pc-wb"><div class="pc-t">世界書全部生效</div><div class="tg ' + (wbAllOn() ? 'on' : '') + '" onclick="wbToggleAll()"><div class="kn"></div></div></div>'
    + '</div>';
}
function promptPeek() {
  var c = (typeof cur !== 'undefined' ? cur : null);
  var txt = '';
  try { txt = (typeof buildSys === 'function' && c) ? String(buildSys(c) || '') : '（先選一個好友再來看）'; } catch (e) { txt = '（組不起來：' + String(e) + '）'; }
  var dg = aiDigestText(c);
  /* 世界書與表情包在最後面，只截開頭就永遠看不到——改成頭尾各留一截 */
  var body = txt.length > 9000
    ? txt.slice(0, 3200) + '\n\n……（中間 ' + (txt.length - 7200).toLocaleString() + ' 字先折起來，實際送出去的是完整版）……\n\n' + txt.slice(-4000)
    : txt;
  modal('<h3>提示詞原文</h3>'
    + '<div style="font-size:11px;color:var(--ink-soft);line-height:1.6;margin:0 0 8px">這是送給 AI 的內容。太長時只留最前面 3200 字與最後面 4000 字（世界書、表情包就在最後面那段）；底下那段是收尾時另外插在最後一條話前面的提醒。</div>'
    + '<textarea id="pcPeek" style="width:100%;height:52vh;font-size:11px;line-height:1.5;border-radius:12px;border:1px solid #ddd;padding:10px;resize:none" readonly>'
    + esc(body + '\n\n——— 最後一道 ———\n' + dg) + '</textarea>'
    + '<div class="row" style="gap:8px;margin-top:10px"><button class="btn full" onclick="closeModal()">關閉</button></div>');
}
function promptCheck() {
  modal('<h3>提示詞體檢</h3>'
    + '<div style="font-size:11px;color:var(--ink-soft);line-height:1.6;margin:0 0 10px">AI 說不讀設定，九成是這些東西根本沒送出去，或者送出去了但被更長的規則蓋掉。這裡看得見這次到底帶了什麼。</div>'
    + '<div id="pcBody"></div>'
    + '<div class="row" style="gap:8px;margin-top:12px"><button class="btn full ghost" onclick="closeModal()">關閉</button></div>');
  promptCheckRefresh();
}

