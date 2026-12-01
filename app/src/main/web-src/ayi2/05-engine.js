/* ===== 愛愛乙 v2 内核（主控所有）===== */
(function (global) {
  'use strict';
  var A = global.AYI2 = {};

  /* ---------- 目錄 ---------- */
  A.sets = [
    { id: 'hongye', name: '紅葉寺', sub: '古風仙俠', pool: 'lim', init: false,
      scene: '紅葉寺的秋雨', pieces: [
        { id: 'cloak', name: '披風', r: 'SSR' }, { id: 'robe', name: '長衫', r: 'SSR' },
        { id: 'skirt', name: '下裳', r: 'SSR' }, { id: 'boots', name: '靴', r: 'SSR' }] },
    { id: 'summer', name: '盛夏', sub: '夏日校服', pool: 'nrm', init: false,
      scene: '和你一起去海邊', pieces: [
        { id: 'jacket', name: '外套', r: 'SR' }, { id: 'inner', name: '內襯', r: 'R' },
        { id: 'pants', name: '褲子', r: 'R' }, { id: 'shoes', name: '鞋子', r: 'SR' }] },
    { id: 'dessert', name: '甜品時刻', sub: '廚師', pool: 'nrm', init: false,
      scene: '深夜打烊的甜品店', pieces: [
        { id: 'hat', name: '廚師帽', r: 'R' }, { id: 'top', name: '廚師上衣', r: 'R' },
        { id: 'apron', name: '圍裙', r: 'SR' }, { id: 'trousers', name: '長褲', r: 'R' }] },
    { id: 'breeze', name: '海風', sub: '泳裝', pool: 'nrm', init: false,
      scene: '無人的室內泳池', pieces: [
        { id: 'top', name: '泳裝上衣', r: 'SR' }, { id: 'bottom', name: '泳裝下裝', r: 'R' },
        { id: 'wrap', name: '紗籠', r: 'R' }, { id: 'goggles', name: '泳鏡', r: 'SR' }] },
    { id: 'taboo', name: '禁忌之戀', sub: '女僕 × 西裝', pool: 'nrm', init: false,
      scene: '宅邸的最後一盞燈', pieces: [
        { id: 'dress', name: '女僕禮服', r: 'SR' }, { id: 'suit', name: '西裝外套', r: 'SR' },
        { id: 'tie', name: '領結', r: 'R' }, { id: 'pumps', name: '皮鞋', r: 'R' }] },
    { id: 'init_uniform', name: '學院制服', sub: '初始', pool: null, init: true,
      pieces: [{ id: 'top', name: '上衣', r: 'R' }, { id: 'bottom', name: '下裝', r: 'R' }, { id: 'shoes', name: '鞋', r: 'R' }] },
    { id: 'init_casual', name: '素白居家', sub: '初始', pool: null, init: true,
      pieces: [{ id: 'top', name: '寬鬆上衣', r: 'R' }, { id: 'shorts', name: '家居短褲', r: 'R' }, { id: 'slippers', name: '拖鞋', r: 'R' }] }
  ];
  A.setOf = function (id) { for (var i = 0; i < A.sets.length; i++) if (A.sets[i].id === id) return A.sets[i]; return null; };
  A.ikey = function (s, p) { return s + ':' + p; };
  A.pieceOf = function (sid, pid) { var s = A.setOf(sid); if (!s) return null; for (var i = 0; i < s.pieces.length; i++) if (s.pieces[i].id === pid) return s.pieces[i]; return null; };
  A.rColor = { SSR: '#c9a96e', SR: '#9b8ebc', R: '#7d8ca3' };

  /* ---------- 顏色濾鏡 ---------- */
  A.skinTones = [
    { id: 'fair', name: '瓷白', f: 'none' }, { id: 'warm', name: '暖膚', f: 'sepia(.18) saturate(1.1)' },
    { id: 'wheat', name: '小麥', f: 'sepia(.34) saturate(1.15) brightness(.97)' },
    { id: 'honey', name: '蜜色', f: 'sepia(.5) saturate(1.2) brightness(.93)' },
    { id: 'bronze', name: '小麥深', f: 'sepia(.62) saturate(1.15) brightness(.86)' },
    { id: 'snow', name: '雪白', f: 'saturate(.62) brightness(1.1)' }];
  A.hairTones = [
    { id: 'black', name: '墨黑', f: 'none' }, { id: 'brown', name: '栗棕', f: 'sepia(.5) saturate(1.3) hue-rotate(-12deg) brightness(.9)' },
    { id: 'ash', name: '灰藍', f: 'saturate(.5) hue-rotate(190deg) brightness(1.02)' },
    { id: 'red', name: '赤褐', f: 'sepia(.6) saturate(2.1) hue-rotate(-22deg) brightness(.92)' },
    { id: 'blond', name: '亞麻', f: 'sepia(.55) saturate(1.5) hue-rotate(6deg) brightness(1.22)' },
    { id: 'silver', name: '銀白', f: 'saturate(.12) brightness(1.3)' }];
  A.irisTones = [
    { id: 'brown', name: '琥珀棕', f: 'none' }, { id: 'gray', name: '霧灰', f: 'saturate(.25) hue-rotate(180deg)' },
    { id: 'green', name: '松綠', f: 'hue-rotate(60deg) saturate(1.3)' },
    { id: 'blue', name: '海藍', f: 'hue-rotate(180deg) saturate(1.5)' },
    { id: 'violet', name: '紫水晶', f: 'hue-rotate(240deg) saturate(1.4)' },
    { id: 'red', name: '血紅', f: 'hue-rotate(-40deg) saturate(2.2)' }];
  A.tone = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; };

  /* ---------- 状态 ---------- */
  var DEF = {
    ver: 2, partner: null, lang: 'zh-CN', coverLimit: null, cover: { lim: null, nrm: null }, portrait: {},
    bg: null, avatar: null, portraitU: null,
    sceneBg: {},        /* 每套羈絆場景各自的背景圖 { sid: dataURL } */
    coverVid: {},       /* 卡池封面影片：{ pool: 素材庫 id }（檔案本體在 IndexedDB） */
    fig: {},            /* 每個 AI 的自訂立繪擺位 { cid: {x,y,s} } */
    figU: { x: .5, y: .5, s: 1 },
    tapVoice: '1',      /* 摸他的時候要不要出聲：1 出聲、0 只出字幕 */
    bondChat: {},
    points: 1200, tickets: { lim: 10, nrm: 20 },
    pity: { lim: { ssr: 0, mr: 0 }, nrm: { ssr: 0 } }, pulls: { lim: 0, nrm: 0 },
    owned: {}, dress: {
      u: { face: 'f1', hairFront: 1, hairBack: 1, hairColor: 'black', skin: 'fair', eyes: 1, iris: 'brown', set: 'init_uniform' },
      a: { face: 'm1', hairFront: 2, hairBack: 2, hairColor: 'black', skin: 'fair', eyes: 2, iris: 'gray', set: 'init_uniform' }
    },
    storySeen: {}, bondChoice: {}, talk: {}, msgs: [], shopOwned: {}, aff: {},
    biz: { stock: {}, unlocked: {}, ordersDone: 0, level: 1 }, gachaLog: []
  };
  function deep(o) { return JSON.parse(JSON.stringify(o)); }
  A.S = null;
  A.load = function () {
    var raw = null; try { raw = DB.get('ayi2', null); } catch (e) { raw = null; }
    var s = deep(DEF);
    if (raw && typeof raw === 'object') {
      for (var k in DEF) if (Object.prototype.hasOwnProperty.call(raw, k)) {
        if (k === 'dress' || k === 'biz' || k === 'tickets' || k === 'pity' || k === 'pulls') {
          s[k] = JSON.parse(JSON.stringify(DEF[k]));
          for (var k2 in raw[k]) if (raw[k] && Object.prototype.hasOwnProperty.call(raw[k], k2)) {
            if (k === 'dress' && (k2 === 'u' || k2 === 'a')) { for (var k3 in raw[k][k2]) s.dress[k2][k3] = raw[k][k2][k3]; }
            else if (k === 'pity' || k === 'pulls' || k === 'tickets') {
              if (k === 'pity') { s.pity[k2] = { ssr: (raw[k][k2] && raw[k][k2].ssr) || 0, mr: (raw[k][k2] && raw[k][k2].mr) || 0 }; }
              else s[k][k2] = raw[k][k2];
            } else s[k][k2] = raw[k][k2];
          }
        } else s[k] = raw[k];
      }
    }
    /* 老版 ayi（v1199 骨架）迁移：伴侣/好感沿用 */
    try {
      var old = DB.get('ayi', null);
      if (old && old.partner && !s.partner) s.partner = old.partner;
    } catch (e) { }
    /* v1203：舊的單一限定封面 → 兩池各自可換；新欄位補齊 */
    try { if (!s.cover) s.cover = { lim: null, nrm: null }; if (s.coverLimit && !s.cover.lim) s.cover.lim = s.coverLimit; } catch (e) { }
    try { if (!s.fig) s.fig = {}; if (!s.bondChat) s.bondChat = {}; if (!s.figU) s.figU = { x: .5, y: .5, s: 1 }; if (!s.sceneBg) s.sceneBg = {}; if (!s.coverVid) s.coverVid = {}; } catch (e) { }
    /* 初始兩套預設全擁有 */
    A.sets.forEach(function (st) {
      if (st.init) st.pieces.forEach(function (p) { if (!s.owned[A.ikey(st.id, p.id)]) s.owned[A.ikey(st.id, p.id)] = 1; });
    });
    A.S = s; return s;
  };
  A.save = function () { try { DB.set('ayi2', A.S); } catch (e) { } };

  /* ---------- 主机桥接 ---------- */
  A.chars = function () { try { if (typeof chars !== 'undefined' && Array.isArray(chars)) return chars; } catch (e) { } return []; };
  A.chr = function (id) { var c = A.chars(); for (var i = 0; i < c.length; i++) if (c[i] && c[i].id === id) return c[i]; return null; };
  A.partner = function () { return A.S && A.S.partner ? A.chr(A.S.partner) : null; };
  A.uName = function () { try { if (typeof user !== 'undefined' && user && user.name) return String(user.name); } catch (e) { } return '你'; };
  A.esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  A.toast = function (m) { try { if (typeof toast === 'function') { toast(m); return; } } catch (e) { } var t = document.getElementById('ayi2Toast'); if (!t) { t = document.createElement('div'); t.id = 'ayi2Toast'; t.className = 'ayi2-toast'; document.getElementById('ayi2').appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(A._tt); A._tt = setTimeout(function () { t.classList.remove('on'); }, 1800); };

  /* ---------- 語言 ---------- */
  A.langs = [
    { id: 'zh-CN', name: '普通話', rule: '一律使用繁體中文。' },
    { id: 'yue', name: '粵語', rule: '一律使用廣東話／粵語書面語（用「嘅、唔、冇、佢、咗」呢類字）。' },
    { id: 'en', name: 'English', rule: 'Always answer in English.' },
    { id: 'ja', name: '日本語', rule: '必ず日本語で話すこと。' },
    { id: 'ko', name: '한국어', rule: '반드시 한국어로 말할 것.' }];
  A.lang = function () { for (var i = 0; i < A.langs.length; i++) if (A.langs[i].id === A.S.lang) return A.langs[i]; return A.langs[0]; };
  /* 主機的寫作規則有兩萬多字、全是中文範例，所以非中文的語言要把話說重、而且要講最後一句 */
  A.langRule = function () {
    var L = A.lang();
    if (L.id === 'zh-CN') return '【輸出語言·硬性】' + L.rule + '（角色名、專有名詞除外，任何一句都不可以換語言。）';
    return '【輸出語言·硬性·覆蓋前面所有規則】你接下來說的每一句都必須是' + L.name + '：' + L.rule
      + '前面那些寫作規則只管寫法與內容，不管語言，裡面的中文範例一概不要照抄；'
      + '除了角色名與專有名詞，回覆裡不准出現整句中文，也不准混著講。';
  };
  A.langOnly = function () {
    return '【唯一任務】把交給你的那句話改寫成' + A.lang().name + '，意思、語氣、長短都不變。'
      + '只輸出改寫後的句子本身，不准解釋、不准附原文、不准留中文。';
  };
  A.langOk = function (t) {
    var s = String(t || ''); if (!s) return true;
    var id = A.S.lang;
    if (id === 'ja') return /[ぁ-ゟ゠-ヿ]/.test(s);
    if (id === 'ko') return /[가-힯]/.test(s);
    if (id === 'en') return !/[一-龥]/.test(s);
    return true;
  };

  /* ---------- 素材 ---------- */
  A.ASSETS = {};   /* { 'parts/face_f1.png': 'data:image/png;base64,...' } 由注入器填 */
  A.img = function (p) { return A.ASSETS[p] || ''; };
  A.clothPath = function (set, side, piece) { return 'cloth/' + set + '_' + side + '_' + piece + '.png'; };
  A.anchor = function (p) { try { var m = A.MANIFEST && A.MANIFEST[p]; if (m && m.anchor) return m.anchor; } catch (e) { } return { cx: .5, cy: .5, h: .5 }; };
  A.MANIFEST = {};

  /* ---------- 收集 / 卡池 ---------- */
  A.have = function (k) { return !!A.S.owned[k]; };
  A.setProgress = function (sid) {
    var s = A.setOf(sid); if (!s) return { have: 0, total: 0, done: false };
    var have = 0; s.pieces.forEach(function (p) { if (A.have(A.ikey(sid, p.id))) have++; });
    return { have: have, total: s.pieces.length, done: have === s.pieces.length };
  };
  A.setsOwned = function (side) {
    var out = []; A.sets.forEach(function (s) {
      if (s.init) { out.push(s); return; }
      if (s.pool === 'lim') { if (A.setProgress(s.id).have > 0) out.push(s); }
      else if (A.setProgress(s.id).have > 0) out.push(s);
    }); return out;
  };
  A.poolItems = function (pool) {
    var out = [];
    A.sets.forEach(function (s) {
      if (!s.pool) return;
      if (pool === 'nrm' && s.pool !== 'nrm') return;
      s.pieces.forEach(function (p) { out.push({ set: s.id, sname: s.name, pid: p.id, name: p.name, r: p.r, lim: s.pool === 'lim' }); });
    });
    return out;
  };
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  A.roll = function (pool) {
    var P = A.S.pity[pool]; var all = A.poolItems(pool);
    var lim = all.filter(function (x) { return x.lim; });
    var nrm = all.filter(function (x) { return !x.lim; });
    var r;
    if (pool === 'lim') {
      if (P.mr >= 99) { P.mr = 0; P.ssr = 0; r = pick(lim); }
      else if (P.ssr >= 79) { P.ssr = 0; P.mr++; r = pick(lim.length ? lim : nrm); }
      else { var d = Math.random(); if (d < 0.02) { P.ssr = 0; P.mr++; r = pick(lim.length ? lim : nrm); } else if (d < 0.12) { P.ssr++; r = pick(nrm.filter(function (x) { return x.r === 'SR'; }).concat(lim.length ? [] : [])); if (!r) r = pick(nrm); } else { P.ssr++; P.mr++; r = pick(nrm); } }
    } else {
      if (P.ssr >= 79) { P.ssr = 0; r = pick(nrm.filter(function (x) { return x.r === 'SR'; }).concat([pick(nrm)])); }
      else { var d2 = Math.random(); if (d2 < 0.03) { P.ssr = 0; r = pick(nrm); } else if (d2 < 0.15) { P.ssr++; r = pick(nrm.filter(function (x) { return x.r === 'SR'; })); if (!r) r = pick(nrm); } else { P.ssr++; r = pick(nrm.filter(function (x) { return x.r === 'R'; })); if (!r) r = pick(nrm); } }
    }
    if (!r) r = pick(nrm);
    return r;
  };
  A.give = function (it) {
    var k = A.ikey(it.set, it.pid);
    var first = !A.S.owned[k];
    A.S.owned[k] = (A.S.owned[k] || 0) + 1;
    if (!first) A.S.points += (it.r === 'SSR' ? 300 : it.r === 'SR' ? 120 : 40);  /* 重複轉積分 */
    return { first: first, item: it, key: k };
  };
  A.pull = function (pool, n) {
    var cost = n, t = A.S.tickets[pool];
    if (t < cost) { A.toast('召喚券不足'); return null; }
    A.S.tickets[pool] = t - cost;
    var res = [];
    for (var i = 0; i < n; i++) { var it = A.roll(pool); res.push(A.give(it)); A.S.pulls[pool]++; }
    A.S.gachaLog = res.map(function (x) { return { set: x.item.set, name: x.item.name, r: x.item.r, lim: x.item.lim }; }).concat(A.S.gachaLog || []).slice(0, 30);
    A.save();
    return res;
  };

  /* ---------- 合成台：紙娃娃幾何模型（舞台 300×420）---------- */
  A.STAGE = { w: 300, h: 420 };
  /* 身體圖自帶頭，用 clip-path 削掉頸以上，頭交給 face 素材來畫 */
  A.FIG = {
    cx: 150, bodyTop: 128, bodyBottom: 408,
    bodyClip: { f: 17.5, m: 16.5 },
    face: { cy: 74, h: 112, maxW: 96 },
    hairb: { cy: 80, w: 122, maxH: 162 },
    hairf: { cy: 46, w: 108, maxH: 104 },
    eyes: { cy: 70, w: 86, maxH: 26 },
    headPivot: 128, headScale: { u: 0.86, a: 1 },
    slots: {
      torso: { cy: 190, h: 120, maxW: 140 },
      outer: { cy: 200, h: 150, maxW: 156 },
      dress: { cy: 296, h: 208, maxW: 186 },
      legs: { cy: 300, w: 78, maxH: 208 },
      hips: { cy: 250, h: 100, maxW: 130 },
      apron: { cy: 254, h: 186, maxW: 126 },
      feet: { cy: 392, h: 54, maxW: 100 },
      boots: { cy: 354, h: 106, maxW: 100 },
      neck: { cy: 156, h: 44, maxW: 62 },
      head: { cy: 30, h: 78, maxW: 118 },
      eyewear: { cy: 70, h: 38, maxW: 92 }
    },
    zs: { legs: 5, torso: 6, outer: 7, dress: 7, hips: 9, apron: 8, neck: 10, feet: 12, boots: 12, eyewear: 33, head: 34 }
  };
  A.SLOT = {
    cloak: 'dress', robe: 'dress', skirt: 'legs', boots: 'boots', jacket: 'outer', inner: 'torso',
    pants: 'legs', shoes: 'feet', hat: 'head', top: 'torso', apron: 'apron', trousers: 'legs',
    bottom: 'legs', wrap: 'hips', goggles: 'eyewear', dress: 'dress', suit: 'outer', tie: 'neck',
    pumps: 'feet', shorts: 'legs', slippers: 'feet'
  };
  A.arOf = function (p) { var m = A.MANIFEST && A.MANIFEST[p]; if (m && m.w && m.h) return m.w / m.h; return 1; };
  /* 素材皆緊裁：等比縮進盒子（h / w / maxW / maxH 任一為瓶頸），再按中心擺位 */
  A.pil = function (path, box, filter, z, cls) {
    var src = A.img(path); if (!src) return '';
    var ar = A.arOf(path) || 1;
    var h = box.h || 1e9, w = h * ar;
    if (box.w) { var hw = box.w / ar; if (hw < h) { h = hw; w = box.w; } }
    if (box.maxW && w > box.maxW) { h = box.maxW / ar; w = box.maxW; }
    if (box.maxH && h > box.maxH) { w = box.maxH * ar; h = box.maxH; }
    var yt = Math.round((box.cy == null ? A.STAGE.h / 2 : box.cy) - h / 2);
    var xl = Math.round((box.cx == null ? A.STAGE.cx : box.cx) - w / 2);
    var st = 'position:absolute;left:' + xl + 'px;top:' + yt + 'px;width:' + Math.round(w) + 'px;height:' + Math.round(h) + 'px;z-index:' + z + ';';
    if (box.clip) st += '-webkit-clip-path:inset(' + box.clip + '% 0 0 0);clip-path:inset(' + box.clip + '% 0 0 0);';
    if (filter && filter !== 'none') st += 'filter:' + filter + ';';
    return '<img class="ayi2-l ' + (cls || '') + '" style="' + st + '" src="' + src + '" alt="">';
  };
  A.compose = function (side) {
    side = side === 'a' ? 'a' : 'u';
    var d = A.S.dress[side] || A.S.dress.u;
    var F = A.FIG, g = [], isF = side !== 'a';
    var hb = A.tone(A.hairTones, d.hairColor).f, sk = A.tone(A.skinTones, d.skin).f;
    var hs = F.headScale[side] || 1, pv = F.headPivot;
    function hbx(b) {
      var o = { cx: F.cx }, k;
      for (k in b) {
        if (!b.hasOwnProperty(k)) continue;
        o[k] = k === 'cy' ? Math.round(pv + (b[k] - pv) * hs) : (k === 'cx' ? b[k] : Math.round(b[k] * hs));
      }
      return o;
    }
    g.push(A.pil('parts/hairb_' + d.hairBack + '.png', hbx(F.hairb), hb, 1));
    var cf = F.bodyClip[isF ? 'f' : 'm'] / 100;
    var bh = (F.bodyBottom - F.bodyTop) / (1 - cf);
    g.push(A.pil('body/body_' + (isF ? 'f' : 'm') + '.png',
      { cx: F.cx, cy: Math.round(F.bodyTop - bh * cf + bh / 2), h: bh, clip: F.bodyClip[isF ? 'f' : 'm'] }, sk, 2));
    var set = A.setOf(d.set) || A.setOf('init_uniform');
    for (var i = 0; i < set.pieces.length; i++) {
      var p = set.pieces[i], path = A.clothPath(set.id, side, p.id);
      if (!A.have(A.ikey(set.id, p.id)) && !set.init) continue;
      var sl = A.SLOT[p.id] || 'torso';
      var bx = F.slots[sl] || F.slots.torso;
      if (sl === 'head' || sl === 'eyewear') bx = hbx(bx);
      g.push(A.pil(path, { cx: F.cx, cy: bx.cy, h: bx.h, w: bx.w, maxW: bx.maxW, maxH: bx.maxH }, 'none', F.zs[sl] || 6));
    }
    g.push(A.pil('parts/face_' + d.face + '.png', hbx(F.face), sk, 30));
    g.push(A.pil('parts/eyes_' + d.eyes + '.png', hbx(F.eyes), A.tone(A.irisTones, d.iris).f, 31));
    g.push(A.pil('parts/hairf_' + d.hairFront + '.png', hbx(F.hairf), hb, 32));
    return '<div class="ayi2-stage" style="position:relative;width:' + A.STAGE.w + 'px;height:' + A.STAGE.h + 'px;margin:0 auto;">' + g.join('') + '</div>';
  };

  /* ---------- v1203：自訂圖（背景／立繪／頭像）——導入優先，合成垫底 ---------- */
  A.figSrc = function (side) {
    if (side === 'a') { var c = A.partner(); return (c && A.S.portrait && A.S.portrait[c.id]) || ''; }
    return A.S.portraitU || '';
  };
  A.figBox = function (side) {
    var b = null;
    if (side === 'a') { var c = A.partner(); b = c && A.S.fig ? A.S.fig[c.id] : null; }
    else b = A.S.figU;
    if (!b || typeof b !== 'object') b = { x: .5, y: .5, s: 1 };
    return { x: Number(b.x) || .5, y: Number(b.y) || .5, s: Number(b.s) || 1 };
  };
  /* side='a'：台上那位；side='u'：你自己（只在換裝預覽裡出現） */
  A.figureHtml = function (side) {
    var src = A.figSrc(side);
    if (!src) return A.compose(side);
    var b = A.figBox(side);
    return '<div class="ayi2-figimg" style="left:' + (b.x * 100) + '%;top:' + (b.y * 100) + '%;transform:translate(-50%,-50%) scale(' + b.s + ')">'
      + '<img src="' + src + '" alt="">' + '</div>';
  };
  A.setFig = function (side, box) {
    if (side === 'a') { var c = A.partner(); if (c) A.S.fig[c.id] = box; } else A.S.figU = box;
    A.save();
  };
  /* 背景掛在 #ayi2 本體上（不是在頁面盒子裡），這樣才真的鋪滿整塊遊戲畫面 */
  A.mountBg = function () {
    var root = document.getElementById('ayi2'); if (!root) return;
    var el = null, i;
    for (i = 0; i < root.children.length; i++) {
      if (String(root.children[i].className || '').indexOf('ayi2-scene') >= 0) { el = root.children[i]; break; }
    }
    var url = (A.S && A.S.bg) ? A.S.bg : '';
    if (!url) { if (el && el.parentNode) el.parentNode.removeChild(el); return; }
    if (!el) { el = document.createElement('div'); el.className = 'ayi2-scene'; root.insertBefore(el, root.firstChild); }
    el.style.backgroundImage = 'url(' + url + ')';
  };
  /* 羈絆場景的背景：每套各存各的，沒導就用內置那面漸層 */
  A.sceneBgSrc = function (sid) { return (A.S && A.S.sceneBg && A.S.sceneBg[sid]) || ''; };
  A.sceneBgHtml = function (sid) {
    var u = A.sceneBgSrc(sid);
    return '<div class="ayi2pl-bg"' + (u ? ' style="background-image:url(' + u + ')"' : '') + '></div>';
  };
  /* 左上角＝你自己的頭像：自己導的 > 微信頭像 > 名字首字 */
  A.avatarHtml = function () {
    var u = null; try { if (typeof userProfile !== 'undefined') u = userProfile; } catch (e) { }
    var src = A.S.avatar || (u && u.avatar) || '';
    if (src) return '<img src="' + src + '" alt="">';
    var nm = String((u && u.name) || A.uName() || '你');
    return '<span class="ayi2-ava-t">' + A.esc(nm.slice(0, 1)) + '</span>';
  };
  A.tapVoiceOn = function () { return String(A.S.tapVoice) !== '0'; };

  /* ---------- AI 呼叫 ---------- */
  A.canAI = function () { try { return (typeof apis !== 'undefined' && Array.isArray(apis) && typeof activeApi === 'function' && !!activeApi()) || (typeof activeApi === 'function' && !!activeApi()); } catch (e) { return false; } };
  A.sys = function (c) {
    var persona = '';
    try { if (typeof buildSys === 'function') persona = buildSys(c); } catch (e) { }
    if (!persona) persona = '你是' + (c ? (c.remark || c.name) : '他') + '，一個乙女遊戲裡的男主角，對「' + A.uName() + '」抱著曖昧好感。回覆短、有畫面感、帶一點心動。';
    return persona + '\n\n【現在你們的關係】' + A.affStage() + '（好感 ' + A.affOf(A.S.partner) + '）——語氣要對得上這個階段。'
      + '\n\n' + A.langRule() + '\n【格式】只輸出你要說的話，2 句以內，不要旁白標籤、不要 Markdown、不要解釋。';
  };
  A.aiSay = function (userMsg, extra) {
    var c = A.partner();
    if (!A.canAI()) return Promise.resolve(null);
    var cfg = null; try { cfg = activeApi(); } catch (e) { }
    if (!cfg) return Promise.resolve(null);
    var msgs = [{ role: 'system', content: A.sys(c) }];
    if (extra) msgs.push({ role: 'system', content: extra });
    (A.S.msgs || []).slice(-10).forEach(function (m) { msgs.push({ role: m.role === 'u' ? 'user' : 'assistant', content: m.content }); });
    msgs.push({ role: 'system', content: A.langRule() });
    msgs.push({ role: 'user', content: userMsg });
    return A.ask(msgs, cfg).then(function (t) {
      if (!t || A.langOk(t)) return t;
      var m2 = [{ role: 'system', content: A.langOnly() }, { role: 'assistant', content: t },
        { role: 'user', content: '改寫這一句。' }];
      return A.ask(m2, cfg).then(function (t2) { return (t2 && A.langOk(t2)) ? t2 : t; });
    });
  };
  /* 一次請求＋保底時間：接口卡住時不能讓畫面永遠等下去 */
  A.ask = function (msgs, cfg) {
    return new Promise(function (res) {
      var done = false;
      var tm = setTimeout(function () { if (!done) { done = true; res(null); } }, 50000);
      function out(v) { if (!done) { done = true; clearTimeout(tm); res(v); } }
      try {
        sendChat(cfg || activeApi(), msgs, {}).then(function (t) { out(String(t || '').trim()); }, function () { out(null); });
      } catch (e) { out(null); }
    });
  };
  /* ---------- 語音：先走主機裝好的 MiniMax TTS（含「檔案」裡那位的專屬音色），沒有才退回本機 ---------- */
  A.ttsCfg = function () {
    var c = null;
    try { c = DB.get('ttsConfig', null); } catch (e) { c = null; }
    if (!c || !c.key || !c.group) { try { if (typeof ttsConfig !== 'undefined' && ttsConfig && ttsConfig.key && ttsConfig.group) c = ttsConfig; } catch (e) { } }
    var p = A.partner(), vid = '';
    try { vid = p && p.voiceId ? String(p.voiceId).trim() : ''; } catch (e) { }
    if (vid && c) { var o = {}; for (var k in c) o[k] = c[k]; o.voice = vid; c = o; }
    return c;
  };
  A.stopSpeak = function () { try { if (A._au) { A._au.pause(); A._au = null; } } catch (e) { } try { if (global.speechSynthesis) global.speechSynthesis.cancel(); } catch (e) { } };
  A.speak = function (text) {
    var T = String(text == null ? '' : text).replace(/[（(][^）)]*[)）]/g, '').replace(/\s+/g, ' ').trim().slice(0, 320);
    if (!T) return false;
    if (!A.tapVoiceOn()) return false;
    var c = A.ttsCfg();
    if (c && c.key && c.group && typeof minimaxSpeak === 'function') {
      try {
        A.stopSpeak();
        minimaxSpeak(T, c).then(function (u) {
          var a = new Audio(u); A._au = a;
          a.play().catch(function () { });
          a.addEventListener('ended', function () { try { URL.revokeObjectURL(u); } catch (e) { } if (A._au === a) A._au = null; });
        }, function () { A.ttsLocal(T); });
        return true;
      } catch (e) { return A.ttsLocal(T); }
    }
    return A.ttsLocal(T);
  };
  A.ttsLocal = function (T) {
    try {
      if (global.speechSynthesis) {
        var m = { 'zh-CN': 'zh-CN', yue: 'zh-HK', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR' };
        var u = new SpeechSynthesisUtterance(T); u.lang = m[A.S.lang] || 'zh-CN';
        global.speechSynthesis.cancel(); global.speechSynthesis.speak(u); return true;
      }
    } catch (e) { }
    return false;
  };

  /* ---------- 部位互動 ---------- */
  A.parts = [
    { id: 'head', name: '摸頭', pos: { x: .5, y: .12, w: .34, h: .14 } },
    { id: 'face', name: '摸臉', pos: { x: .5, y: .26, w: .22, h: .12 } },
    { id: 'ear', name: '摸耳', pos: { x: .72, y: .2, w: .12, h: .1 } },
    { id: 'hand', name: '握手', pos: { x: .22, y: .52, w: .16, h: .14 } },
    { id: 'chest', name: '摸胸', pos: { x: .5, y: .44, w: .28, h: .14 } },
    { id: 'back', name: '擁抱', pos: { x: .5, y: .66, w: .44, h: .2 } }];
  A.talkPrompt = function (p) {
    var c = A.partner(); var nm = c ? (c.remark || c.name) : '他';
    return '（乙女遊戲互動）用戶「' + A.uName() + '」對' + nm + '做了動作：' + p.name + '。'
      + '以' + nm + '的身分回應這一下觸碰：一句動作／神態（用括號，例：（頓了半拍，耳朵紅了）），加一句說出來的話。'
      + '總字數 40 字以內。語氣要符合你們現在的關係進度。'
      + '\n' + A.langRule();
  };
  /* 部位名稱與「他在等你開口」這句也要跟著語言走，不然選了日語還是滿屏中文 */
  A.PART_I18N = {
    ja: { head: 'なでなで', face: '頬を触る', ear: '耳を触る', hand: '手を繋ぐ', chest: '胸に触れる', back: '抱きしめる', idle: '……（彼はあなたから声をかけるのを待っている）' },
    en: { head: 'Pat head', face: 'Touch cheek', ear: 'Touch ear', hand: 'Hold hands', chest: 'Hand on chest', back: 'Hug', idle: '... (he is waiting for you to speak first)' },
    ko: { head: '쓰다듬기', face: '뺨 만지기', ear: '귀 만지기', hand: '손 잡기', chest: '가슴 만지기', back: '안아주기', idle: '……（그가 먼저 말 걸기를 기다리고 있다）' }
  };
  A.partName = function (p) {
    try {
      var m = A.PART_I18N[A.lang().id];
      if (m && m[p.id]) return m[p.id];
    } catch (e) { }
    return p ? p.name : '';
  };
  A.talkIdle = function () {
    try {
      var m = A.PART_I18N[A.lang().id];
      if (m && m.idle) return m.idle;
    } catch (e) { }
    return '……（他在等你先開口）';
  };
  /* 快取要按語言分開存：以前不分語言，換了日語還在播中文那批，就是這裡來的 */
  A.talkCache = function (cid, pid) {
    var box = A.S.talk[cid] || {};
    A.S.talk[cid] = box;
    for (var k in box) {
      if (box[k] instanceof Array && String(k).indexOf(':') < 0) delete box[k];   /* 舊格式直接作廢 */
    }
    var key = A.lang().id + ':' + pid;
    if (!(box[key] instanceof Array)) box[key] = [];
    return box[key];
  };
  A.tapPart = function (pid) {
    var p = null; A.parts.forEach(function (x) { if (x.id === pid) p = x; });
    if (!p) return;
    var cid = A.S.partner || '_';
    var cache = A.talkCache(cid, pid);
    if (cache.length) {
      var line = cache[Math.floor(Math.random() * cache.length)];
      /* 舊快取裡混進別的語言（或中途換了語言）就丟掉重生成，不能將就播 */
      if (A.langOk(line)) { A.emitTalk(p, line); return; }
      cache.length = 0;
    }
    A.emitTalk(p, A.talkIdle());
    A.aiSay(A.talkPrompt(p)).then(function (t) {
      if (!t) return;
      cache.push(t); if (cache.length > 6) cache.shift();
      A.save();
    });
  };
  A.emitTalk = function (p, line) {
    var b = document.getElementById('ayi2Talk');
    if (b) { b.innerHTML = '<b>' + A.esc(A.partName(p)) + '</b>' + A.esc(line); b.className = 'ayi2-talk on'; clearTimeout(A._tk); A._tk = setTimeout(function () { b.className = 'ayi2-talk'; }, 4200); }
    A.speak(String(line).replace(/[（(][^）)]*[)）]/g, ''));
    A.S.msgs.push({ role: 'a', type: 'text', content: '【' + A.partName(p) + '】' + line, time: A.clock() });
    if (A.S.msgs.length > 200) A.S.msgs = A.S.msgs.slice(-200);
    A.save();
    var v = global.AYI2LIFE && A.S.msgs; if (typeof global.ayi2RenderMsgs === 'function') { try { global.ayi2RenderMsgs(); } catch (e) { } }
  };
  A.clock = function () { try { if (typeof nowStr === 'function') return nowStr(); } catch (e) { } var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };

  /* ---------- 顶栏 ---------- */
  A.money = function () {
    return '<div class="ayi2-cur"><span class="k">積分</span><b id="ayi2Pts">' + A.S.points + '</b><i class="plus" onclick="ayi2PtsPanel()">＋</i></div>'
      + '<div class="ayi2-cur"><span class="k">限定券</span><b id="ayi2TkL">' + A.S.tickets.lim + '</b></div>'
      + '<div class="ayi2-cur"><span class="k">普通券</span><b id="ayi2TkN">' + A.S.tickets.nrm + '</b></div>';
  };
  A.refreshTop = function () {
    var p = document.getElementById('ayi2Pts'); if (p) p.textContent = A.S.points;
    var l = document.getElementById('ayi2TkL'); if (l) l.textContent = A.S.tickets.lim;
    var n = document.getElementById('ayi2TkN'); if (n) n.textContent = A.S.tickets.nrm;
  };
  A.addPoints = function (n, why) { A.S.points = Math.max(0, A.S.points + n); A.save(); A.refreshTop(); if (why) A.toast((n > 0 ? '+' : '') + n + ' 積分 · ' + why); };
  A.addTicket = function (pool, n) { A.S.tickets[pool] = Math.max(0, (A.S.tickets[pool] || 0) + n); A.save(); A.refreshTop(); };

  /* ---------- 好感度（按角色存，跨模組共用） ---------- */
  A.affOf = function (id) { return (A.S.aff && A.S.aff[id || '_']) || 0; };
  A.addAff = function (id, n) {
    if (!A.S.aff) A.S.aff = {};
    var k = id || '_';
    A.S.aff[k] = Math.max(0, Math.min(200, (A.S.aff[k] || 0) + n));
    A.save();
    return A.S.aff[k];
  };
  A.affStage = function (v) {
    v = (v === undefined) ? A.affOf(A.S.partner) : v;
    if (v >= 150) return '已經離不開你';
    if (v >= 100) return '曖昧挑明了';
    if (v >= 55) return '開始偏你';
    if (v >= 20) return '有點在意';
    return '剛認識';
  };

  /* ---------- 視圖路由（外殼提供容器） ---------- */
  A.VIEWS = {};      /* { home:{html,boot}, gacha:{...} } 由 mod_* 注册 */
  A.view = 'home';
  A.go = function (v) {
    if (!A.VIEWS[v]) { A.toast('模塊未載入'); return; }
    A.view = v;
    var box = document.getElementById('ayi2View');
    if (!box) return;
    box.innerHTML = A.VIEWS[v].html();
    A.mountBg();
    if (A.VIEWS[v].boot) setTimeout(function () { try { A.VIEWS[v].boot(); } catch (e) { } }, 0);
    var tabs = document.querySelectorAll('#ayi2 .ayi2-tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-v') === v);
    var sc = document.getElementById('ayi2'); if (sc) sc.scrollTop = 0;
    /* 換頁後讓掛在 #ayi2 上的常駐層（封面影片）跟著對齊：離開抽卡就暫停，別在背後解碼 */
    try { if (typeof A.onView === 'function') A.onView(v); } catch (e) { }
  };
  A.reg = function (v, o) { A.VIEWS[v] = o; };

  global.AYI2 = A;
})(window);

