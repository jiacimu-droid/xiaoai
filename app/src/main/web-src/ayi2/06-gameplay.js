/* ===================================================================
   AYI2LIB —— 素材庫（v1205）
   上傳過的圖片／影片一律存進 IndexedDB，左側只留一張小縮圖在 localStorage。
   以後換背景、換封面只要點一下庫裡的素材，不用每次重新從手機裡翻檔案。
   卡池封面额外支援影片：封面會真的動起來，而且同一個 <video> 重複使用，
   換頁／抽卡時暫停，不會每渲染一次就重新解碼一次（那就是「卡」的来源）。
   =================================================================== */
(function (global) {
  'use strict';
  var A = global.AYI2;
  if (!A) return;

  var DBN = 'ayi2lib', ST = 'assets', IDX = 'ayi2libIdx';
  var MAXN = 60;                                   /* 庫裡最多留幾個素材 */
  var MAXV = 60 * 1024 * 1024;                     /* 單一影片上限 */
  var MAXB = 240 * 1024 * 1024;                    /* 全庫上限 */
  var dbp = null, idx = null, urls = {}, cur = null;

  function e(s) { return (A.esc ? A.esc(String(s == null ? '' : s)) : String(s == null ? '' : s)); }
  function uid() { return Date.now().toString(36) + (Math.random().toString(36).slice(2, 7)); }
  function find(id) {
    var i; if (!idx) return null;
    for (i = 0; i < idx.length; i++) if (idx[i].id === id) return idx[i];
    return null;
  }
  function sizeOf(a) { var n = 0, i; for (i = 0; i < a.length; i++) n += (a[i].bytes | 0); return n; }
  function mb(n) { return (n / 1048576).toFixed(1) + ' MB'; }

  /* ---------- 1) IndexedDB ---------- */
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var req;
      try { req = global.indexedDB.open(DBN, 1); } catch (err) { rej(err); return; }
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains(ST)) d.createObjectStore(ST, { keyPath: 'id' });
      };
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { rej(req.error || new Error('idb')); };
      req.onblocked = function () { rej(new Error('blocked')); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t, o, r;
        try { t = d.transaction(ST, mode); o = t.objectStore(ST); r = fn(o); }
        catch (err) { rej(err); return; }
        t.oncomplete = function () { res(r ? r.result : undefined); };
        t.onerror = function () { rej(t.error || new Error('tx')); };
        t.onabort = function () { rej(t.error || new Error('abort')); };
      });
    });
  }
  /* DB 是主機腳本裡的頂層 const，不在 window 上，所以這裡一律直接引用 */
  function readIdx() {
    if (idx) return idx;
    try { idx = DB.get(IDX, []) || []; } catch (e2) { idx = []; }
    if (!(idx instanceof Array)) idx = [];
    return idx;
  }
  function saveIdx() {
    try { DB.set(IDX, readIdx()); }
    catch (err) {
      /* localStorage 塞爆了：先把最舊的清掉再存一次，縮圖丟了也不影響已套用的素材 */
      try { idx = idx.slice(0, 12); DB.set(IDX, idx); } catch (e3) { }
    }
  }

  /* ---------- 2) 檔案 → dataURL / Blob ---------- */
  function b64ToBlob(dataURL) {
    var parts = String(dataURL).split(','), head = parts[0] || '', body = parts[1] || '';
    var mime = (head.match(/data:([^;,]+)/) || [])[1] || 'image/jpeg';
    var bin = global.atob(body), len = bin.length, u8 = new Uint8Array(len), i;
    for (i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: mime });
  }
  function blobURL(blob) {
    return new Promise(function (res, rej) {
      try { var fr = new FileReader(); fr.onload = function () { res(String(fr.result)); }; fr.onerror = function () { rej(fr.error); }; fr.readAsDataURL(blob); }
      catch (err) { rej(err); }
    });
  }
  /* 縮圖：圖片走 canvas 壓小；影片先 seek 一帧再抓 */
  function imgThumb(dataURL) {
    var I = global.AYI2IMP;
    return new Promise(function (res) {
      if (!I || !I.load || !I.shrink) { res(''); return; }
      I.load(dataURL, function (img) {
        if (!img) { res(''); return; }
        I.shrink(img, 170, function (r) { res(r && r.data ? r.data : ''); });
      });
    });
  }
  function vidThumb(blob) {
    return new Promise(function (res) {
      var u = '', v = '', done = false;
      function out(x) {
        if (done) return; done = true;
        try { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } } catch (e2) { }
        try { if (u) global.URL.revokeObjectURL(u); } catch (e3) { }
        res(x || '');
      }
      setTimeout(function () { out(''); }, 7000);
      try {
        u = global.URL.createObjectURL(blob);
        v = document.createElement('video');
        v.muted = true; v.preload = 'auto'; v.playsInline = true;
        v.setAttribute('playsinline', ''); v.src = u;
        v.addEventListener('loadeddata', function () {
          try { v.currentTime = Math.min(0.5, (v.duration || 1) * 0.2); } catch (e2) { out(''); }
        });
        v.addEventListener('seeked', function () {
          try {
            var w = 170, h = Math.max(70, Math.round(w * (v.videoHeight || 16) / (v.videoWidth || 9)));
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            cv.getContext('2d').drawImage(v, 0, 0, w, h);
            out(cv.toDataURL('image/jpeg', 0.6));
          } catch (e2) { out(''); }
        });
        v.addEventListener('error', function () { out(''); });
      } catch (e4) { out(''); }
    });
  }

  /* ---------- 3) 增刪查 ---------- */
  function refs() {                              /* 現在正被用著的素材 id */
    var out = {}, cv = (A.S && A.S.coverVid) || {}, k;
    for (k in cv) if (Object.prototype.hasOwnProperty.call(cv, k) && cv[k]) out[cv[k]] = 1;
    return out;
  }
  function dropRec(id) {
    return tx('readwrite', function (o) { return o.delete(id); }).then(function () {
      if (urls[id]) { try { global.URL.revokeObjectURL(urls[id]); } catch (e2) { } delete urls[id]; }
    }, function () { });
  }
  function trim() {
    var r = refs(), i, m, cut = [];
    while (readIdx().length > MAXN || sizeOf(idx) > MAXB) {
      m = null;
      for (i = idx.length - 1; i >= 0; i--) if (!r[idx[i].id]) { m = idx[i]; break; }
      if (!m) break;                              /* 全都在用，就不硬砍 */
      idx.splice(idx.indexOf(m), 1); cut.push(m.id);
    }
    if (!cut.length) return Promise.resolve();
    return Promise.all(cut.map(dropRec)).then(saveIdx);
  }
  function add(rec) {
    return tx('readwrite', function (o) { return o.put(rec); }).then(function () {
      readIdx().unshift({ id: rec.id, type: rec.type, mime: rec.mime, name: rec.name, bytes: rec.bytes, ts: rec.ts, thumb: rec.thumb });
      saveIdx(); return trim();
    }).then(function () { return find(rec.id); });
  }
  var LIB = {};
  LIB.meta = find;
  LIB.list = function () { return readIdx().slice(0); };
  LIB.stats = function () { return { n: readIdx().length, bytes: sizeOf(idx) }; };
  LIB.ok = function () { return !!global.indexedDB; };
  LIB.warm = function () { readIdx(); return open().then(function () { return true; }, function () { return false; }); };
  LIB.url = function (id) {
    if (!id) return Promise.resolve('');
    if (urls[id]) return Promise.resolve(urls[id]);
    return tx('readonly', function (o) { return o.get(id); }).then(function (rec) {
      if (!rec || !rec.blob) return '';
      var u = global.URL.createObjectURL(rec.blob);
      urls[id] = u; return u;
    }, function () { return ''; });
  };
  LIB.dataURL = function (id) {
    if (!id) return Promise.resolve('');
    return tx('readonly', function (o) { return o.get(id); }).then(function (rec) {
      if (!rec || !rec.blob) return '';
      if (rec.type === 'img') return blobURL(rec.blob);
      return '';
    }, function () { return ''; });
  };
  LIB.del = function (id) {
    var m = find(id); if (!m) return Promise.resolve();
    var slots = [], k;
    if (A.S && A.S.coverVid) for (k in A.S.coverVid) if (Object.prototype.hasOwnProperty.call(A.S.coverVid, k) && A.S.coverVid[k] === id) slots.push(k);
    return dropRec(id).then(function () {
      idx = readIdx().filter(function (x) { return x.id !== id; });
      saveIdx();
      if (slots.length) {
        slots.forEach(function (p) { A.S.coverVid[p] = null; });
        A.save();
        if (global.ayi2CovVidOff) global.ayi2CovVidOff(slots);
      }
      if (cur) draw();
    });
  };
  LIB.clear = function () {
    var all = readIdx().slice(0);
    return Promise.all(all.map(function (m) { return dropRec(m.id); })).then(function () {
      idx = []; saveIdx();
      if (A.S && A.S.coverVid) { for (var k in A.S.coverVid) if (Object.prototype.hasOwnProperty.call(A.S.coverVid, k)) A.S.coverVid[k] = null; A.save(); }
      if (global.ayi2CovVidOff) global.ayi2CovVidOff('all');
      if (cur) draw();
    });
  };

  /* ---------- 4) 選檔（圖片或影片都吃） ---------- */
  function pickFile(accept, cb) {
    try {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = accept;
      inp.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;border:0;padding:0;';
      inp.onchange = function () {
        var f = inp.files && inp.files[0];
        try { if (inp.parentNode) inp.parentNode.removeChild(inp); } catch (e2) { }
        cb(f || null);
      };
      inp.oncancel = function () { try { if (inp.parentNode) inp.parentNode.removeChild(inp); } catch (e3) { } cb(null); };
      (document.body || document.documentElement).appendChild(inp);
      inp.click();
    } catch (e4) { cb(null); }
  }
  /* 圖片：先照舊壓到 slot 的尺寸 → 存庫 → 套上 */
  function takeImage(file, sp) {
    var I = global.AYI2IMP;
    return new Promise(function (res) {
      if (!file) { res(null); return; }
      if (!I || !I.load || !I.shrink) { res(null); return; }
      var fr = new FileReader();
      fr.onload = function () {
        I.load(String(fr.result), function (img) {
          if (!img) { res(null); return; }
          I.shrink(img, sp.max || 800, function (r) {
            if (!r || !r.data) { res(null); return; }
            imgThumb(r.data).then(function (thumb) {
              add({ id: uid(), type: 'img', mime: String(r.data).slice(5, String(r.data).indexOf(';')) || 'image/jpeg',
                    blob: b64ToBlob(r.data), name: file.name || '圖片', bytes: Math.round(r.data.length * 0.75),
                    ts: Date.now(), thumb: thumb }).then(function (m) { res({ m: m, dataURL: r.data }); });
            });
          });
        });
      };
      fr.onerror = function () { res(null); };
      fr.readAsDataURL(file);
    });
  }
  /* 影片：原檔進庫（不 base64，避免把手機記憶體打爆） */
  function takeVideo(file) {
    if (!file) return Promise.resolve(null);
    if (file.size > MAXV) { A.toast('影片超過 ' + Math.round(MAXV / 1048576) + ' MB，換短一點的'); return Promise.resolve(null); }
    var blob = file.slice(0, file.size, file.type || 'video/mp4');
    return vidThumb(blob).then(function (thumb) {
      return add({ id: uid(), type: 'vid', mime: file.type || 'video/mp4', blob: blob,
                   name: file.name || '影片', bytes: blob.size, ts: Date.now(), thumb: thumb })
        .then(function (m) { return { m: m }; });
    }, function () { return null; });
  }

  /* ---------- 5) 套用 ---------- */
  function applyMeta(m, dataURL, sp) {
    if (!m) { A.closeSheet(); A.toast('素材沒存進去，再試一次'); return; }
    if (m.type === 'vid') {
      if (!sp.setVid) { A.toast('這個位置只能用圖片'); return; }
      A.closeSheet();
      if (global.ayi2ImpApplyVid) global.ayi2ImpApplyVid(sp.kind, m.id); else { sp.setVid(m.id); A.save(); }
      return;
    }
    if (!dataURL) { A.closeSheet(); A.toast('圖片處理失敗'); return; }
    A.closeSheet();
    if (global.ayi2ImpApply) global.ayi2ImpApply(sp.kind, dataURL);
  }

  /* ---------- 6) 選單 ---------- */
  function ago(ts) {
    var d = Math.floor((Date.now() - ts) / 86400000);
    if (d <= 0) return '今天'; if (d < 30) return d + ' 天前';
    var dt = new Date(ts); return (dt.getMonth() + 1) + '/' + dt.getDate();
  }
  function tile(m, sp) {
    var on = sp.getVid && sp.getVid() === m.id;
    var thumb = m.thumb ? '<img src="' + e(m.thumb) + '" alt="">' : '<span class="ayi2lib-no">無縮圖</span>';
    return '<div class="ayi2lib-i' + (on ? ' on' : '') + (m.type === 'vid' ? ' vid' : '') + '"'
      + ' onclick="AYI2LIB.choose(\'' + e(m.id) + '\')">'
      + thumb
      + '<span class="k">' + (m.type === 'vid' ? '影片' : '圖片') + '</span>'
      + '<span class="t">' + e(ago(m.ts)) + ' · ' + e(mb(m.bytes)) + '</span>'
      + '<i class="x" onclick="event.stopPropagation();AYI2LIB.remove(\'' + e(m.id) + '\')">✕</i>'
      + '</div>';
  }
  function draw() {
    if (!cur) return;
    var sp = cur, list = readIdx(), r = refs(), i;
    var body = '';
    if (!global.indexedDB) {
      body = '<div class="ayi2lib-empty">這個瀏覽器存不了大檔案（沒有 IndexedDB），影片封面用不了。圖片還是可以直接上傳。</div>';
    } else if (!list.length) {
      body = '<div class="ayi2lib-empty">素材庫還空著。點下面「上傳新的」傳一張圖或一段影片，之後要換就從這裡點一下就好。</div>';
    } else {
      body = '<div class="ayi2lib-grid">';
      for (i = 0; i < list.length; i++) {
        if (list[i].type === 'vid' && !sp.setVid) continue;
        body += tile(list[i], sp);
      }
      body += '</div>';
    }
    var st = LIB.stats(), used = 0;
    for (i = 0; i < list.length; i++) if (r[list[i].id]) used++;
    A.sheet('<div class="ayi2-sh-hd">素材庫 · ' + e(sp.label) + '<i onclick="ayi2SheetClose()">✕</i></div>'
      + '<div class="ayi2-sh-body">'
      + '<div class="ayi2lib-hint">' + (sp.setVid ? '圖片、影片都能當封面。影片會循環播放，抽卡動畫期間自動暫停，不會越跑越卡。' : '這裡傳過的素材會一直留著，下次直接點一下就換好。') + '</div>'
      + body
      + '<div class="ayi2lib-ft">'
      + '<div class="ayi2-btn sm" onclick="AYI2LIB.upload()">上傳新的（' + (sp.setVid ? '圖片／影片' : '圖片') + '）</div>'
      + ((sp.get && sp.get()) || (sp.getVid && sp.getVid())
        ? '<div class="ayi2-btn sm ghost" onclick="AYI2LIB.useBuiltin()">還原內置</div>' : '')
      + '</div>'
      + '<div class="ayi2lib-cnt">庫裡 ' + st.n + ' 個 · 共 ' + e(mb(st.bytes)) + (used ? ' · 正在用 ' + used + ' 個' : '') + '</div>'
      + '</div>');
  }
  LIB.open = function (sp) {
    if (!sp) return;
    cur = sp;
    readIdx();
    draw();
    LIB.warm();                                   /* 順手把 DB 開好，點素材時才不卡那一下 */
  };
  LIB.choose = function (id) {
    var sp = cur; if (!sp) return;
    var m = find(id); if (!m) { A.toast('這個素材已經被清掉了'); draw(); return; }
    if (m.type === 'vid') { applyMeta(m, '', sp); return; }
    A.toast('讀取素材…');
    LIB.dataURL(id).then(function (d) { applyMeta(m, d, sp); });
  };
  LIB.remove = function (id) {
    LIB.del(id).then(function () { A.toast('已從素材庫刪掉'); });
  };
  LIB.upload = function () {
    var sp = cur; if (!sp) return;
    pickFile(sp.setVid ? 'image/*,video/*' : 'image/*', function (file) {
      if (!file) return;
      var isVid = /^video\//.test(String(file.type || ''));
      if (isVid && !sp.setVid) { A.toast('這個位置只能用圖片'); return; }
      A.toast(isVid ? '正在收影片，檔大會久一點…' : '正在處理圖片…');
      if (isVid) {
        takeVideo(file).then(function (r) {
          if (!r) { A.closeSheet(); A.toast('影片存不進去，換一個試試'); return; }
          applyMeta(r.m, '', sp);
        });
      } else {
        takeImage(file, sp).then(function (r) {
          if (!r) { A.closeSheet(); A.toast('圖片處理失敗'); return; }
          applyMeta(r.m, r.dataURL, sp);
        });
      }
    });
  };
  LIB.useBuiltin = function () {
    var sp = cur; if (!sp) return;
    A.closeSheet();
    if (sp.clearVid) sp.clearVid();
    if (global.ayi2ImpClear) global.ayi2ImpClear(sp.kind);
  };
  LIB._tile = tile;

  global.AYI2LIB = LIB;
})(window);

