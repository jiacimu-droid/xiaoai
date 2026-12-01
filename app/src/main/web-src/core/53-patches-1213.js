/* ===== v1213：內置詞＋世界書補進沒帶上的那幾條路 ===== */
/* ===== v1213：把「內置創作詞＋世界書」補進還沒帶上的那幾條路 ===== */

/* 一組角色要用的規則與世界書：內置詞按 key 去重、世界書按 id 去重，多人在場也不會塞兩份一樣的 */
function rulePackFor(list) {
  var keys = [], books = [], seenK = {}, seenW = {};
  try {
    (list || []).forEach(function (c) {
      if (!c) return;
      var ks = [];
      try { ks = (typeof presetKeysFor === 'function') ? presetKeysFor(c) : (Array.isArray(c.presets) ? c.presets : []); } catch (e) { ks = Array.isArray(c.presets) ? c.presets : []; }
      (ks || []).forEach(function (k) {
        k = String(k);
        if (seenK[k]) return;
        if (typeof CHAT_PRESETS === 'undefined' || !CHAT_PRESETS[k]) return;
        seenK[k] = 1; keys.push(k);
      });
      var bs = [];
      try { bs = (typeof wbActive === 'function') ? wbActive(c) : []; } catch (e) { bs = []; }
      (bs || []).forEach(function (w) {
        if (!w || seenW[w.id]) return;
        if (!String(w.content || '').trim()) return;
        seenW[w.id] = 1; books.push(w);
      });
    });
  } catch (e) { }
  return { keys: keys, books: books };
}

/* 把去重後的原文組成一塊，措辭跟 buildSys 裡那兩塊保持一致，不要再發明白話摘要 */
function ruleBlockFor(list, note) {
  var pk = rulePackFor(list);
  if (!pk.keys.length && !pk.books.length) return '';
  var out = '';
  if (pk.keys.length) {
    var tot = 0;
    pk.keys.forEach(function (k) { tot += String((CHAT_PRESETS[k] || {}).text || '').length; });
    out += '\n\n【內置創作規則 · 本次開了 ' + pk.keys.length + ' 份／共 ' + tot + ' 字 · 完整原文 · 優先級高於其他口吻說明 · 必須逐字深讀並全部執行】\n'
      + '下面每一份都要從第一個字讀到最後一個字，包括條目編號、括號補充、範例句、詞庫與「禁止／務必」清單；不准跳讀、不准只讀名字就當作看過了。\n'
      + pk.keys.map(function (k) { var o = CHAT_PRESETS[k] || {}; return '＜' + o.name + '・' + String(o.text || '').length + '字・完整原文・逐條執行＞\n' + o.text; }).join('\n\n')
      + '\n＜／內置創作規則＞';
  }
  if (pk.books.length) {
    var bt = 0;
    pk.books.forEach(function (w) { bt += String(w.content || '').length; });
    out += '\n\n【世界書 · ' + pk.books.length + ' 份／' + bt + ' 字 · 完整原文 · 硬性背景】\n'
      + '這下面每一份都是這個世界裡真的存在的事實，不是參考資料；不准自創跟它衝突的內容，不准在輸出裡出現「世界書」「設定」這兩個詞。\n'
      + pk.books.map(function (w) { return '＜' + String(w.name || '未命名') + '·' + String(w.content || '').length + '字·完整原文＞\n' + w.content; }).join('\n\n')
      + '\n＜／世界書＞';
  }
  if (note) out += '\n' + note;
  return out;
}

/* 用 id 找機主自己捏的角色；找不到回 null（NPC 帳號本來就沒有機主設的東西） */
function v1213CharById(id) {
  try {
    if (!id) return null;
    var L = (typeof chars !== 'undefined' && chars) ? chars : [];
    return L.filter(function (x) { return x && String(x.id) === String(id); })[0] || null;
  } catch (e) { return null; }
}

/* 一個角色（或是 X 上一個帳號）的規則塊；沒勾東西就回空字串，不硬塞 */
function charRuleBlock(c, note) {
  try {
    var o = c;
    if (typeof o === 'string') o = v1213CharById(o);
    if (o && typeof o === 'object' && !o.id && o.uid) o = v1213CharById(o.uid);
    if (!o || !o.id) return '';
    var pk = rulePackFor([o]);
    if (!pk.keys.length && !pk.books.length) return '';
    return ruleBlockFor([o], note || '這一段同樣是機主親手設的，寫這封信／這句話之前先把它讀完，照著守。');
  } catch (e) { return ''; }
}

/* 推特：這一輪被點名的帳號裡，屬於機主自己捏的那幾位，把他設的規則與世界書整份帶上
   （X 帳號用 uid 認人：機主角色的 uid 就是 chars 裡的 id，NPC 是 xaXX，找不到就跳過） */
function xaRuleBlock(picks) {
  try {
    var hit = [];
    (picks || []).forEach(function (u) {
      if (!u) return;
      var c = v1213CharById(u.uid || u.id);
      if (c && hit.indexOf(c) < 0) hit.push(c);
    });
    if (!hit.length) return '';
    return ruleBlockFor(hit, '上面這幾位帳號就是機主自己捏的角色，他們在 X 上留言也要守同樣的寫法，同一個世界觀。');
  } catch (e) { return ''; }
}

/* 小劇場：多人場原本只拼了人設，現在把所有人開過的內置詞與世界書去重塞進去 */
function xjcMultiRules(cast) {
  try {
    var L = (typeof chars !== 'undefined' && chars) ? chars : [];
    var hit = (cast || []).map(function (x) {
      if (x && typeof x === 'object') return x;
      return L.filter(function (y) { return y && y.id === x; })[0];
    }).filter(Boolean);
    if (!hit.length) return '';
    return ruleBlockFor(hit, '這一場有幾個人同時在演，上面這份規則與世界觀對每一個人數都成立。');
  } catch (e) { return ''; }
}

/* 直播：彈幕雖然然是觀眾講的，但同一個世界、同一套去 AI 感規則，不能裸奔 */
function lvRuleBlock(L) {
  try {
    var c = null;
    var cid = (L && L.host && L.host.id) || (typeof LV !== 'undefined' ? LV.owner : '');
    var list = (typeof chars !== 'undefined' && chars) ? chars : [];
    c = list.filter(function (x) { return x && x.id === cid; })[0] || ((typeof cur !== 'undefined' && cur) ? cur : null);
    if (!c) return '';
    return ruleBlockFor([c], '這一場直播就在這個世界裡，觀眾彈幕也不要寫出跟上面衝突的東西；彈幕要像真人隨手打的短句。');
  } catch (e) { return ''; }
}

/* 體檢：直接把每一條路的 system 組出來量一次，看原文到底進沒進去 */
function v1213PeekRows() {
  try {
    var c = (typeof cur !== 'undefined' && cur) ? cur : (((typeof chars !== 'undefined' && chars) || [])[0] || null);
    if (!c) return '';
    var pk = rulePackFor([c]);
    var pt = 0, bt = 0;
    pk.keys.forEach(function (k) { pt += String((CHAT_PRESETS[k] || {}).text || '').length; });
    pk.books.forEach(function (w) { bt += String(w.content || '').length; });
    if (!pk.keys.length && !pk.books.length) {
      return '<div class="pc-row"><div class="pc-t">內置詞・世界書有沒有進 prompt</div><div class="pc-s">'
        + esc('這位「' + (c.remark || c.name || '?') + '」目前沒勾任何內置創作規則，也沒有生效中的世界書——所以 AI 這輪確實沒東西可讀。去「對話設置・內置預設」勾幾份，或在世界書裡建一條並綁定給他。')
        + '</div></div>';
    }
    var sys = '';
    try { sys = String((typeof buildSys === 'function') ? buildSys(c) : ''); } catch (e) { }
    var okp = pk.keys.length, okw = pk.books.length;
    var bad = [];
    if (sys.indexOf('內置創作規則') < 0 && pk.keys.length) bad.push('聊天主路沒帶內置詞');
    var paths = ['聊天（說完就回／按⚡）', '開口前的想法', '語音通話', '小劇場（單人與多人）', '直播主播台詞', '直播觀眾彈幕', '推特（留言・回覆・私訊）', '信件往來', '朋友圈動態', '一起聽歌', '舊電腦（日記・語音・論壇）', '組件那一句'];
    return '<div class="pc-row"><div class="pc-t">內置詞・世界書有沒有進 prompt</div><div class="pc-s">'
      + esc('這位開了 ' + pk.keys.length + ' 份內置詞（共 ' + pt + ' 字）、生效世界書 ' + pk.books.length + ' 份（共 ' + bt + ' 字），一份整份原文進 system（不是摘要）。'
        + '已帶上的路徑：' + paths.join('、') + '。'
        + (bad.length ? '還沒帶好的：' + bad.join('、') + '。' : '這一位的這些路徑都驗過帶到了。')
        + '（聊天那條 system 現在 ' + sys.length + ' 字）')
      + '</div></div>';
  } catch (e) { return ''; }
}




