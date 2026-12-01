/* ===== v1212：思維鏈補路（cotDesc／cotCount） ===== */
/* ===== v1212：把思維鏈接上「說完就回」這條主路 ===== */

/* 對方這句話到底是什麼。
   原本只認純文字，所以丟貼圖、發語音、丟紅包的時候，思維鏈整個不出現 —— 先把它翻成一句話給他看。 */
/* v1214：這支是把「對方剛發的那一條」講給 AI 聽的，字會直接進 prompt。
   訊息內容的形狀分好幾種：紅包／轉賬是 content:{amount,note}，位置是 {title,desc}，
   禮物是 {name,desc,icon}，貼圖是圖檔名，組件是卡片物件。
   舊版讀的是 m.amount／m.memo（訊息上根本沒這兩個欄位）跟 m.content（物件），
   所以 AI 看到的是「若干 塊」「[object Object]」「cat_01」這種東西。 */
function cotDesc(m) {
  try {
    if (!m) return '';
    const ty = m.type || 'text';
    const cut = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 40); };
    const obj = function () { return (m.content && typeof m.content === 'object') ? m.content : {}; };
    if (ty === 'text') return String(m.content || '');
    if (ty === 'voice') return '（對方傳來一段語音，說的是：' + cut(m.content, 60) + '）';
    if (ty === 'image') return '（對方傳來一張照片' + (m.caption ? '，上面寫『' + cut(m.caption, 24) + '』' : '') + '）';
    if (ty === 'sticker') {
      let s = null;
      try { s = (typeof stickers !== 'undefined' && stickers) ? (stickers.find(function (x) { return x && x.name === m.content; }) || null) : null; } catch (e) { s = null; }
      if (!s) {
        const raw = cut(m.name || (typeof m.content === 'string' ? m.content : ''), 14).replace(/\s+/g, '');
        /* 名字看起來像檔名（cat_01、a.png 這種）就別塞給 AI，它看不懂；人取的名字就留著 */
        return (!raw || /^[\w.\-]+$/.test(raw)) ? '（對方丟過來一個貼圖）' : '（對方丟過來一個『' + raw + '』貼圖，這一張我這邊已經找不到了）';
      }
      const emo = (typeof stkEmoOf === 'function') ? cut(stkEmoOf(s), 8) : '';
      return '（對方丟過來一個『' + (cut(s.name, 12).replace(/\s+/g, '') || '貼圖') + '』貼圖' + (emo ? '，看起來是『' + emo + '』的心情' : '') + '）';
    }
    if (ty === 'redpacket' || ty === 'transfer') {
      const r = (typeof rpOf === 'function') ? rpOf(m) : obj();
      const a = cut(r.amount, 10), n = cut(r.note, 20);
      if (ty === 'redpacket') return '（對方丟了個紅包，' + (a || '若干') + ' 塊' + (n ? '，封面上寫『' + n + '』' : '') + '）';
      return '（對方轉了 ' + (a || '一筆') + ' 塊過來' + (n ? '，備註『' + n + '』' : '') + '）';
    }
    if (ty === 'location') {
      const k = obj();
      const ti = cut(k.title || (typeof m.content === 'string' ? m.content : ''), 24);
      const de = cut(k.desc, 24);
      return '（對方傳來一個位置' + (ti ? '：『' + ti + '』' : '') + (de ? '，那邊寫著' + de : '') + '）';
    }
    if (ty === 'gift') {
      const k = obj();
      const nm = cut(k.name, 16), de = cut(k.desc, 24);
      return '（對方送了一份禮物『' + (nm || '小禮物') + '』' + (de ? '，卡片上寫著' + de : '') + '）';
    }
    if (ty === 'card') {
      let lb = '';
      try { lb = (typeof CX_LABEL !== 'undefined' && CX_LABEL) ? String(CX_LABEL[m.kind] || '') : ''; } catch (e) { lb = ''; }
      return '（對方傳來一張『' + (cut(lb, 12) || '組件') + '』卡片）';
    }
    if (ty === 'contact') return '（對方推了一張名片給你：' + (cut(obj().name, 16) || '某個人') + '）';
    if (ty === 'file') {
      const k = obj();
      return '（對方傳來一個檔案『' + (cut(k.name, 24) || '檔案') + '』' + (k.size ? '，' + cut(k.size, 10) : '') + '）';
    }
    if (ty === 'call') return '（兩人剛結束一通語音通話：' + cut(m.content, 20) + '）';
    if (m.content && typeof m.content === 'object') {
      const k = m.content;
      const tx = cut(k.text || k.tx || k.title || k.name, 60);
      return tx ? '（對方傳來一條訊息：' + tx + '）' : '';
    }
    return String(m.content == null ? '' : m.content);
  } catch (e) {
    try { return (m && typeof m.content === 'string') ? String(m.content) : ''; } catch (e2) { return ''; }
  }
}

/* 問想法這一次到底有沒有拿到東西。
   失敗不靜悄悄：本場第一次會說明原因，之後只記帳，免得每一句都跳toast。 */
function cotCount(ok, why) {
  try {
    var s = window.__COT || { ok: 0, bad: 0, why: '', told: 0, at: 0 };
    if (ok) {
      s.ok++; s.at = Date.now();
    } else {
      s.bad++; s.at = Date.now();
      s.why = String(why || 'unknown').slice(0, 44);
      if (!s.told) {
        s.told = 1;
        try {
          if (typeof toast === 'function') toast('開口前那次「想一下」沒問到（' + s.why.slice(0, 20) + '）——回覆照樣發，只是這句沒有想法');
        } catch (e) { }
      }
    }
    window.__COT = s;
  } catch (e) { }
}




