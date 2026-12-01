/* ===== v1207：推特角色上線、紅包頻率、內置詞落地檢查 ===== */
/* ===== v1207：推特讓自己創造的角色也發帖、紅包閘門交給機主調、內置詞與世界書真的落到生成點 ===== */

/* ---------- A. X（推特）：機主自己創造的角色優先上時間線 ---------- */
function xMyCharIds() {
  var o = {};
  try { ((((typeof chars !== 'undefined' && chars) || []))).forEach(function (c) { if (c && c.id) o[c.id] = 1; }); } catch (e) { }
  return o;
}
function xIsMine(uid) { return !!xMyCharIds()[uid]; }
function xMineUsers() {
  var m = xMyCharIds();
  try { return xaUsers().filter(function (u) { return u && u.uid && u.uid !== 'me' && m[u.uid]; }); } catch (e) { return []; }
}
function xNpcUsers() {
  var m = xMyCharIds();
  try { return xaUsers().filter(function (u) { return u && u.uid && u.uid !== 'me' && !m[u.uid]; }); } catch (e) { return []; }
}
/* 機主開關：時間線以他自己創造的角色為主（預設開） */
function xMineFirst() { try { return String(DB.get('xMineFirst', '1')) !== '0'; } catch (e) { return true; } }
function xMineOn() { try { return xMineUsers().length > 0 && xMineFirst(); } catch (e) { return false; } }
function xToggleMineFirst() {
  var on = xMineFirst();
  try { DB.set('xMineFirst', on ? '0' : '1'); } catch (e) { }
  try { renderXMineRow(); } catch (e) { }
  toast(on ? '推特改回全部帳號隨機發帖' : '推特時間線優先你創造的角色');
}
function xMixUsers(mine, npc, n) {
  mine = mine || xMineUsers(); npc = npc || xNpcUsers();
  var want = mine.length ? Math.ceil(n * 0.7) : 0;
  if (want > n) want = n;
  if (want > mine.length) want = mine.length;
  var a = mine.slice().sort(function () { return Math.random() - 0.5; }).slice(0, want);
  var b = npc.slice().sort(function () { return Math.random() - 0.5; }).slice(0, Math.max(0, n - a.length));
  return a.concat(b).sort(function () { return Math.random() - 0.5; });
}
function xQuota(total) {
  var mine = xMineUsers();
  if (!mine.length || !xMineFirst()) return 0;
  var n = Math.round((+total || 0) * 0.7);
  if (n < 1) n = 1;
  if (n > mine.length) n = mine.length;
  return n;
}
/* 名字對不上帳號時，原本永遠落到路人第一號——改成輪流落到機主自己的角色 */
function xUidRotator(mine, npc, us) {
  var i = -1;
  return function (n) {
    var nn = String(n == null ? '' : n).trim();
    var all = (us || xaUsers()).filter(function (u) { return u && u.uid !== 'me'; });
    var pool = (mine && mine.length && xMineFirst()) ? mine.concat(npc || []) : all;
    var hit = null, q;
    if (nn) {
      for (q = 0; q < pool.length; q++) if (pool[q].name === nn) { hit = pool[q]; break; }
      if (!hit) for (q = 0; q < pool.length; q++) if (pool[q].name && (pool[q].name.indexOf(nn) >= 0 || nn.indexOf(pool[q].name) >= 0)) { hit = pool[q]; break; }
      if (!hit) for (q = 0; q < all.length; q++) if (all[q].name === nn) { hit = all[q]; break; }
    }
    if (hit && hit.uid && hit.uid !== 'me') return hit.uid;
    var fb = (mine && mine.length && xMineFirst()) ? mine : pool;
    if (!fb.length) return '';
    i = (i + 1) % fb.length;
    return fb[i] ? fb[i].uid : '';
  };
}
/* 模型不聽話也要有結果：本機直接把路人貼文換成機主自己的角色 */
function xRebalance(arr, need, mine) {
  try {
    if (!Array.isArray(arr) || !arr.length) return 0;
    mine = mine || xMineUsers();
    if (!mine.length || !xMineFirst()) return 0;
    var have = 0, i;
    for (i = 0; i < arr.length; i++) if (arr[i] && xIsMine(arr[i].uid)) have++;
    if (have >= need) return have;
    var k = 0;
    /* 從最前面開始換：機主一打開就看得見自己人，路人排在後面 */
    for (i = 0; i < arr.length && have < need; i++) {
      if (!arr[i] || xIsMine(arr[i].uid)) continue;
      arr[i].uid = mine[k % mine.length].uid; k++; have++;
    }
    return have;
  } catch (e) { return 0; }
}
/* 把自己人那幾條挪到最前面（只在視窗範圍內挪，不動舊資料） */
function xMineTop(arr, limit) {
  try {
    if (!Array.isArray(arr) || arr.length < 2 || !xMineOn()) return arr;
    var m = xMyCharIds(), n = (limit > 0 && limit < arr.length) ? limit : arr.length;
    var head = arr.slice(0, n), tail = arr.slice(n), top = [], rest = [];
    head.forEach(function (it) { if (it && m[it.uid]) top.push(it); else rest.push(it); });
    if (!top.length || top.length === head.length) return arr;
    for (var i = 0; i < n; i++) arr[i] = (i < top.length ? top[i] : rest[i - top.length]);
  } catch (e) { }
  return arr;
}
function xMineCount(arr) {
  var n = 0;
  try { (arr || []).forEach(function (x) { if (x && xIsMine(x.uid)) n++; }); } catch (e) { }
  return n;
}
function xMixNote(posts, mine) {
  try {
    mine = mine || xMineUsers();
    if (!mine.length) return '時間線已刷新';
    return '時間線已刷新：你創造的角色 ' + xMineCount(posts) + ' 條／共 ' + ((posts || []).length) + ' 條';
  } catch (e) { return '時間線已刷新'; }
}
function xBioOf(u) {
  var b = String((u && u.bio) || '').replace(/\s+/g, ' ').trim();
  if (b.length > 70) b = b.slice(0, 70);
  return b || '普通使用者';
}
/* 貼文／通知／私信名單寫進 prompt 時的分組文字 */
function xRosterLines(me, mine, npc, counts) {
  if (!mine.length || !xMineFirst()) {
    return '角色名單（除「' + me + '」是使用者本人，其餘全是 AI）：' + npc.map(function (u) { return u.name; }).join('、') + '。\n';
  }
  return '①機主自己創造的角色（這幾個才是機主想看的，一定要讓他們上時間線）：'
    + mine.map(function (u) { return u.name + '（' + xBioOf(u) + '）'; }).join('、') + '。\n'
    + '②路人帳號（拿來湊熱鬧、讓時間線像真的）：' + npc.slice(0, 20).map(function (u) { return u.name; }).join('、') + '。\n'
    + '★硬性配額：' + counts + '。名字要寫得跟上面清單一模一樣，不准自己發明新帳號，也不准整份都塞②。\n';
}

/* ---------- B. 紅包閘門：頻率交給機主，別再一手掐死 ---------- */
var RP_LEVELS = {
  off: { name: '不發', cool: 1e9, look: 999, askLook: 999, p: 0, auto: 0, cap: 520 },
  low: { name: '偶爾', cool: 300, look: 20, askLook: 6, p: 0.14, auto: 0, cap: 200 },
  normal: { name: '普通', cool: 45, look: 8, askLook: 2, p: 0.55, auto: 0.18, cap: 520 },
  high: { name: '愛發', cool: 8, look: 3, askLook: 1, p: 0.92, auto: 0.5, cap: 520 }
};
function rpLevelKey() {
  var v = 'normal';
  try { v = String(DB.get('rpFreq', 'normal')); } catch (e) { }
  return RP_LEVELS[v] ? v : 'normal';
}
function rpLv() { return RP_LEVELS[rpLevelKey()]; }
function rpSetLevel(k) {
  if (!RP_LEVELS[k]) return;
  try { DB.set('rpFreq', k); } catch (e) { }
  try { renderRpFreq(); } catch (e) { }
  try { promptCheckRefresh(); } catch (e) { }
  toast('紅包頻率：' + RP_LEVELS[k].name + (k === 'off' ? '（寫了也會被摘掉）' : k === 'high' ? '（開口就一定有）' : ''));
}
function renderRpFreq() {
  var box = document.querySelectorAll('.rpFreqRow');
  if (!box || !box.length) return;
  var k = rpLevelKey();
  var html = ['off', 'low', 'normal', 'high'].map(function (x) {
    return '<button class="btn ' + (k === x ? '' : 'ghost') + '" style="flex:1;padding:8px 0;font-size:12px" onclick="rpSetLevel(\'' + x + '\')">' + RP_LEVELS[x].name + '</button>';
  }).join('');
  for (var i = 0; i < box.length; i++) box[i].innerHTML = html;
}
/* 給 AI 看的那句話，跟著機主選的頻率走 */
function rpPromptLine() {
  var k = rpLevelKey();
  if (k === 'off') return '紅包頻率＝不發：這一輪不准寫 [紅包] 也不准寫 [轉賬]，對方開口要也先用文字回，本機看到就整行摘掉。';
  if (k === 'high') return '紅包頻率＝愛發：機主喜歡收，節日、請客、賭輸、哄人、甚至單純想寵對方都可以直接發，金額 6.66 到 520；對方開口要就更不用客氣，只有他明確說不要才收手。';
  if (k === 'low') return '紅包頻率＝偶爾：要嘛對方開口、要嘛真的節日，其他時候靠文字就好，硬發會被本機摘掉。';
  return '紅包頻率＝普通（預設）：紅包跟轉賬是情趣不是常態，但機主是喜歡收的——開口、節日、生日、請客、賭輸、哄人、還錢都算理由，有理由就照發別縮；沒理由硬發會被本機摘掉。';
}
function rpDigestNote() {
  var k = rpLevelKey();
  if (k === 'off') return '紅包頻率是不發：這一輪不准出現 [紅包]、[轉賬]，寫了本機直接摘掉。';
  if (k === 'high') return '紅包頻率是愛發：有由頭就大膽發 [紅包]金額 祝賀語，別客氣。';
  if (k === 'low') return '紅包頻率是偶爾：沒開口、沒節日就別發。';
  return '紅包頻率是普通：對方開口了一定要有；有正當由頭也可以主動發，沒理由硬發本機會摘掉。';
}

/* ---------- C. 內置詞：角色自己沒勾時，用設置裡那組兜底 ---------- */
function presetFallbackOn() { try { return String(DB.get('presetAll', '1')) !== '0'; } catch (e) { return true; } }
function presetFallbackKeys() {
  var v = null;
  try { v = DB.get('presetKeys', null); } catch (e) { }
  if (Array.isArray(v)) {
    return v.filter(function (k) { return typeof CHAT_PRESETS !== 'undefined' && CHAT_PRESETS[k]; });
  }
  return ['basic'];
}
function togglePresetAll() {
  var on = presetFallbackOn();
  try { DB.set('presetAll', on ? '0' : '1'); } catch (e) { }
  try { renderPresetFallbackRow(); } catch (e) { }
  try { promptCheckRefresh(); } catch (e) { }
  toast(on ? '兜底已關：角色自己沒勾就真的不送內置詞' : '兜底已開：沒勾的角色也照樣送內置詞');
}
function togglePresetKey(k) {
  if (typeof CHAT_PRESETS === 'undefined' || !CHAT_PRESETS[k]) return;
  var a = presetFallbackKeys().slice();
  var i = a.indexOf(k);
  if (i >= 0) a.splice(i, 1); else a.push(k);
  try { DB.set('presetKeys', a); } catch (e) { }
  try { renderPresetFallbackRow(); } catch (e) { }
  try { promptCheckRefresh(); } catch (e) { }
  toast(a.length ? '兜底內置詞：' + a.map(function (x) { return CHAT_PRESETS[x].name; }).join(' + ') : '兜底內置詞全關（角色自己選的照樣生效）');
}
/* 這位角色這次到底要送哪幾份內置詞 */
function presetKeysFor(c) {
  var k = [];
  try {
    if (c && Array.isArray(c.presets)) k = c.presets.filter(function (x) { return typeof CHAT_PRESETS !== 'undefined' && CHAT_PRESETS[x]; });
    else if (c && c.preset && typeof CHAT_PRESETS !== 'undefined' && CHAT_PRESETS[c.preset]) k = [c.preset];
  } catch (e) { }
  if (k.length) return k;
  if (c && c.presetsOff === 1) return [];
  if (presetFallbackOn()) return presetFallbackKeys();
  return [];
}
function presetObjsFor(c) {
  return presetKeysFor(c).map(function (k) { return CHAT_PRESETS[k]; }).filter(Boolean);
}
function datePresetObjsFor(c) {
  var all = [];
  try {
    var ks = (c && Array.isArray(c.datePresets)) ? c.datePresets.slice() : [];
    if (!ks.length && !(c && c.datePresetsOff === 1) && presetFallbackOn()) ks = ['d:basic'];
    ks.forEach(function (k) {
      k = String(k);
      if (k.indexOf('c:') === 0) { if (typeof CHAT_PRESETS !== 'undefined' && CHAT_PRESETS[k.slice(2)]) all.push(CHAT_PRESETS[k.slice(2)]); return; }
      if (k.indexOf('d:') === 0) { if (typeof DATE_PRESETS !== 'undefined' && DATE_PRESETS[k.slice(2)]) all.push(DATE_PRESETS[k.slice(2)]); return; }
      if (typeof DATE_PRESETS !== 'undefined' && DATE_PRESETS[k]) all.push(DATE_PRESETS[k]);
    });
  } catch (e) { }
  return all;
}
function renderPresetFallbackRow() {
  var box = document.getElementById('presetFallbackList');
  if (!box || typeof CHAT_PRESETS === 'undefined') return;
  var on = presetFallbackOn(), sel = presetFallbackKeys();
  box.innerHTML = '<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">'
    + '<div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600">沒勾的角色也送內置詞</div>'
    + '<div style="font-size:11px;color:var(--ink-soft);line-height:1.5">對方在「對話設置」裡一個都沒選時就用下面這一組；他親手關掉整組的角色不會被硬塞。</div></div>'
    + '<div class="tg ' + (on ? 'on' : '') + '" onclick="togglePresetAll()"><div class="kn"></div></div></div>'
    + '<div class="preset-list">' + Object.keys(CHAT_PRESETS).map(function (k) {
      var r = CHAT_PRESETS[k], selOn = on && sel.indexOf(k) >= 0;
      return '<div class="preset-row ' + (selOn ? 'on' : '') + '" onclick="togglePresetKey(\'' + k + '\')"><div class="pdot"></div><div><div class="pname">' + r.name + '</div><div class="psub">' + r.sub + '</div></div><span class="ptag">' + (selOn ? '已選' : '沒選') + '</span></div>';
    }).join('') + '</div>';
  var tip = document.getElementById('presetFallbackTip');
  if (tip) {
    var n = 0;
    try { n = ((((typeof chars !== 'undefined' && chars) || [])).filter(function (c) { return c && !presetKeysFor(c).length; })).length; } catch (e) { }
    tip.textContent = n ? ('現在有 ' + n + ' 位好友一份內置詞都沒有（他親手關掉的），本機不會硬塞。') : '每一位好友都有內置詞在送。';
  }
}
function renderXMineRow() {
  var el = document.getElementById('xMineTg');
  if (el) el.classList.toggle('on', xMineFirst());
  var t = document.getElementById('xMineTip');
  if (t) {
    var n = 0;
    try { n = xMineUsers().length; } catch (e) { }
    t.textContent = n ? ('你創造了 ' + n + ' 位角色；開著的時候時間線、搜尋、私信至少七成是他們在發言。') : '你還沒有自己創造的角色，加一個好友，推特就會讓他發帖。';
  }
  var r = document.getElementById('ruleRetryTg');
  if (r) r.classList.toggle('on', ruleRetryOn());
  var p = document.getElementById('presetAllTg');
  if (p) p.classList.toggle('on', presetFallbackOn());
}

/* ---------- D. 硬性條目抽取：兩萬字規則裡挑出最容易被他跳過的句子，送到生成點眼前 ---------- */
function ruleHardLines(txt, cap) {
  var seen = {}, out = [];
  String(txt || '').split('\n').forEach(function (raw) {
    var l = String(raw || '').trim();
    if (l.length < 9 || l.length > 66) return;
    if (!/(禁止|嚴禁|严禁|絕對禁|绝对禁|禁用|不准|不得|務必|必須|必须|硬性|紅線|红线)/.test(l)) return;
    if (/```|<|>|\{|\}/.test(l)) return;
    l = l.replace(/^[\s\-—•·*#>☑☒✓✔✕✖★☆0-9.、()（）[\]【】]+/, '').trim();
    if (l.length < 9 || l.length > 66) return;
    if (seen[l]) return; seen[l] = 1;
    out.push(l);
  });
  return out.slice(0, cap || 6);
}
function hardChecklist(c) {
  var out = [];
  try {
    ((((typeof aiRules === 'function') ? aiRules() : []) || [])).forEach(function (r) {
      if (!r || !r.on || !r.x) return;
      ruleHardLines(r.x, 3).forEach(function (l) { if (out.indexOf(l) < 0) out.push(l); });
    });
    presetObjsFor(c).forEach(function (p) {
      ruleHardLines(p.text, 3).forEach(function (l) { if (out.indexOf(l) < 0) out.push(l); });
    });
    (wbActive(c) || []).slice(0, 4).forEach(function (w) {
      var s = String(w.content || '').replace(/\s+/g, ' ').trim();
      if (!s) return;
      if (s.length > 50) s = s.slice(0, 50) + '…';
      out.push('世界書「' + String(w.name || '未命名') + '」：' + s);
    });
  } catch (e) { }
  return out.slice(0, 20);
}

/* ---------- E. 禁用詞詞庫：機主規則裡被引號圈起來明令禁用的寫法 ---------- */
var __banCache = null, __banSig = '';
function banTokens(force) {
  var src = [];
  try { ((((typeof aiRules === 'function') ? aiRules() : []) || [])).forEach(function (r) { if (r && r.on && r.x) src.push(String(r.x)); }); } catch (e) { }
  try { presetObjsFor((typeof cur !== 'undefined' ? cur : null)).forEach(function (p) { src.push(String(p.text || '')); }); } catch (e) { }
  var all = src.join('\n');
  var sig = all.length + ':' + (typeof cur !== 'undefined' && cur ? String(cur.id || cur.name || '') : '');
  if (!force && __banCache && sig === __banSig) return __banCache;
  var seen = {}, out = [];
  function push(tk) {
    /* 前後掛著的引號、頓號、省略號一律先剝掉，留中間那個詞 */
    tk = String(tk || '').trim().replace(/^[「『』」“”"‘’“」〈〉《》【】\(\)（）…·・‧、，,。；;：:\-\s]+/, '').replace(/[「『』」“”"‘’“」〈〉《》【】\(\)（）…·・‧、，,。；;：:\-\s]+$/, '');
    if (tk.length < 2 || tk.length > 10) return;
    if (/[0-9A-Za-z{}[\]<>()\/\\|_+=*&^%$#@~`]/.test(tk)) return;
    if (/[。！？…—、，,;；:：'"“”‘’「」『』“]/.test(tk)) return;
    if (seen[tk]) return; seen[tk] = 1;
    out.push(tk);
  }
  var Q = /"([^"\n]{2,16})"|“([^”\n]{2,16})”|「([^」\n]{2,16})」|『([^』\n]{2,16})』|‘([^’\n]{2,16})’/g;
  all.split('\n').forEach(function (line) {
    if (!/(禁|不得|不准|不要|避免|熔斷|熔断)/.test(line)) return;
    if (/允許|允许|可使用|唯一合法/.test(line)) return;
    var m; Q.lastIndex = 0;
    while ((m = Q.exec(line)) !== null) {
      var inner = m[1] || m[2] || m[3] || m[4] || m[5] || '';
      inner.split(/[\/／、,，;；|]+/).forEach(push);
    }
    /* 「禁用詞例：命令，不容，…」這種不帶引號的清單也吃下來 */
    var li = line.match(/(禁用词例|禁用詞例|违禁词|違禁詞|禁用词|禁用詞|熔断词|熔斷詞)\s*[:：]\s*([^\n]{4,200})/);
    if (li) li[2].split(/[、,，;；\/]+/).forEach(push);
  });
  __banCache = out.slice(0, 200); __banSig = sig;
  return __banCache;
}
function banHits(text) {
  var hits = [];
  try {
    var s = String(text || '');
    if (!s) return hits;
    banTokens().forEach(function (tk) {
      var n = 0, i = 0;
      while ((i = s.indexOf(tk, i)) >= 0) { n++; i += tk.length; if (n > 9) break; }
      if (n > 0) hits.push({ w: tk, n: n });
    });
    hits.sort(function (a, b) { return b.n - a.n; });
  } catch (e) { }
  return hits;
}
function ruleRetryOn() { try { return String(DB.get('ruleRetry', '1')) !== '0'; } catch (e) { return true; } }
function toggleRuleRetry() {
  var on = ruleRetryOn();
  try { DB.set('ruleRetry', on ? '0' : '1'); } catch (e) { }
  try { renderXMineRow(); } catch (e) { }
  try { promptCheckRefresh(); } catch (e) { }
  toast(on ? '規則檢查關了：AI 寫成什麼就發什麼' : '規則檢查開了：撞到禁用詞讓他重寫一次');
}
function v1207SettingsRender() {
  try { renderRpFreq(); } catch (e) { }
  try { renderPresetFallbackRow(); } catch (e) { }
  try { renderXMineRow(); } catch (e) { }
}

/* ---------- F. 提示詞體檢：加幾行看得見的證據 ---------- */
function v1207PeekRows() {
  var c = (typeof cur !== 'undefined' ? cur : null);
  var pk = presetObjsFor(c);
  var own = c && Array.isArray(c.presets) ? c.presets.length : 0;
  var hl = hardChecklist(c), bn = banTokens();
  function row(t, s, warn) {
    return '<div class="pc-row' + (warn ? ' warn' : '') + '"><div class="pc-t">' + t + '</div><div class="pc-s">' + s + '</div></div>';
  }
  return row('內置詞從哪來', pk.length
    ? (own ? '這位角色自己勾的 ' + pk.length + ' 份（' + pk.map(function (x) { return x.name; }).join(' + ') + '）'
      : '他自己一個都沒勾 → 用設置裡的兜底 ' + pk.length + ' 份（' + pk.map(function (x) { return x.name; }).join(' + ') + '）')
    : (c && c.presetsOff === 1 ? '他親手把內置詞全關了，本機尊重，不硬塞' : '一份都沒送：去設置打開兜底'), pk.length ? '' : 'w')
    + row('硬性條目複讀', hl.length ? hl.length + ' 條被抽出來，疊在最後一句話後面（離生成點最近的那段）' : '規則裡抽不到條目，只有原文', hl.length ? '' : 'w')
    + row('撞詞就重寫', ruleRetryOn() ? '開著 · 詞庫 ' + bn.length + ' 個，寫到禁用詞本機讓他重出一則' : '關著 · 詞庫 ' + bn.length + ' 個沒在用', ruleRetryOn() ? '' : 'w')
    + row('紅包頻率', '現在是「' + rpLv().name + '」：' + (rpLevelKey() === 'off' ? '一律摘掉'
      : rpLevelKey() === 'high' ? '開口就有，沒事也可能主動發'
        : rpLevelKey() === 'low' ? '要嘛開口要、要嘛節日' : '開口一定有；有由頭大約一半會留'), '');
}

/* ---------- G. 規則落地檢查：sendChat 外面再套一層，撞到機主禁用詞就讓他重寫一次 ---------- */
async function sendChat(cfg, msgs, opts) {
  var OO = opts || {};
  var t = await sendChatRaw(cfg, msgs, OO);
  try {
    if (OO.noRetry || !ruleRetryOn()) return t;
    var s = String(t == null ? '' : t);
    if (s.length < 10 || s.length > 8000) return t;
    var sysAll = '';
    (Array.isArray(msgs) ? msgs : []).forEach(function (m) { if (m && m.role === 'system') sysAll += String(m.content || '') + '\n'; });
    if (!/【內置創作規則 ·|【本機核心寫作|【世界書 ·|【規則收尾/.test(sysAll)) return t;
    /* 他這一輪就是在發紅包／轉賬／語音：叫回去重寫只會把卡片弄不見，放行 */
    if (/\[(紅包|轉賬|轉帳|位置|語音)\]/.test(String(t == null ? '' : t))) return t;
    /* 工具型的小呼叫（推特、組件解析）不重寫：那些 system 很短，而且本來就只要 JSON */
    if (sysAll.length < 600) return t;
    if (/只回[^\n]{0,10}JSON|只輸出[^\n]{0,12}JSON|只回一個 JSON/.test(sysAll)) return t;
    var h = banHits(s);
    if (!h.length) return t;
    var words = h.slice(0, 6).map(function (x) { return x.w; }).join('、');
    var chk = '【落地檢查 · 本機自動】你上一則裡出現了『' + words + '』這幾個字，它們是上面規則明令禁用或限制使用的寫法。'
      + '照原本的意思重寫一則：氣泡條數、長度、劇情走向都跟上一則一樣，把這些寫法換掉或整句改寫，不准少寫內容，'
      + '不准在回覆裡提到規則、詞庫、檢查這回事，也不要解釋——直接輸出重寫後的訊息本身。';
    var mm = (Array.isArray(msgs) ? msgs.slice() : []).concat([{ role: 'assistant', content: s }, { role: 'user', content: chk }]);
    var t2 = await sendChatRaw(cfg, mm, Object.assign({}, OO, { noRetry: true }));
    if (typeof t2 === 'string' && t2.trim()) {
      var h2 = banHits(t2);
      if (h2.length < h.length) {
        try { if (typeof toast === 'function') toast('規則檢查：他寫了「' + h.slice(0, 2).map(function (x) { return x.w; }).join('、') + '」，已讓他重寫'); } catch (e3) { }
        return t2;
      }
    }
  } catch (e) { }
  return t;
}


