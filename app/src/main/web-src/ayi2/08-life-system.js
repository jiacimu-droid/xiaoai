/* ===== 愛愛乙 v2 · 生活系統：衣櫥 / 換裝 / 伴侶 / 陪伴 / 商城 / 經營 / 積分面板 ===== */
(function (global) {
  'use strict';
  var A = global.AYI2;
  if (!A) { return; }

  /* ================= 商城目錄（本模組自持：食物 19 / 禮物 14 / 券禮包 3） ================= */
  function G(id, name, kind, price, icon, desc, aff) {
    return { id: id, name: name, kind: kind, price: price, icon: icon, desc: desc, aff: aff || 0 };
  }
  var FOODS = [
    G('f_cake', '草莓蛋糕', 'food', 180, '🍰', '奶油堆得高高的，第一口先給你', 6),
    G('f_pizza', '芝士披薩', 'food', 260, '🍕', '拉絲的那一段留給你', 7),
    G('f_ramen', '拉麵', 'food', 150, '🍜', '湯要趁熱，話要當面說', 6),
    G('f_tanghulu', '糖葫蘆', 'food', 60, '🍡', '酸的甜的都有，像你', 4),
    G('f_boba', '珍珠奶茶', 'food', 90, '🧋', '半糖去冰，多加一顆心', 5),
    G('f_crepe', '可麗餅', 'food', 120, '🥞', '折了三折，剛好一口', 5),
    G('f_sushi', '壽司拼盤', 'food', 320, '🍣', '最貴那貫坐到你面前', 8),
    G('f_sweetpotato', '烤紅薯', 'food', 50, '🍠', '街邊買的，還燙手', 4),
    G('f_icecream', '冰淇淋', 'food', 80, '🍦', '快點吃，化掉不等人的', 4),
    G('f_choco', '巧克力', 'food', 110, '🍫', '苦後回甘，跟你很像', 5),
    G('f_osmanthus', '桂花糕', 'food', 140, '🍮', '秋天的味道，配茶剛好', 6),
    G('f_oden', '關東煮', 'food', 130, '🍢', '湯裡多放一顆滷蛋', 6),
    G('f_sandwich', '三明治', 'food', 70, '🥪', '再趕時間也要好好吃', 4),
    G('f_soup', '熱湯麵', 'food', 160, '🍲', '夜裡暖胃的那一碗', 6),
    G('f_dumpling', '鮮蝦餃', 'food', 200, '🥟', '一籠十二粒，數著吃', 7),
    G('f_coffee', '手沖咖啡', 'food', 100, '☕', '不加糖，看你就好', 5),
    G('f_macaron', '馬卡龍', 'food', 220, '🍪', '挑了最像你顏色的那顆', 6),
    G('f_cotton', '棉花糖', 'food', 65, '🍭', '一碰就化，別笑我', 4),
    G('f_kaiseki', '懷石料理', 'food', 600, '🍱', '這個月的運氣花在這裡', 10)
  ];
  var GIFTS = [
    G('g_bear', '緞帶玩偶', 'gift', 480, '🧸', '替它取了跟你一樣的綽號', 10),
    G('g_vinyl', '黑膠唱片', 'gift', 620, '💿', '那首歌循環了一整晚', 10),
    G('g_perfume', '香水', 'gift', 1200, '🌸', '聞過一次就記得路', 14),
    G('g_pen', '鋼筆', 'gift', 900, '🖋', '簽名字的時候用它', 12),
    G('g_necklace', '項鏈', 'gift', 2600, '💠', '貼身的那條線留給你', 18),
    G('g_watch', '手錶', 'gift', 3200, '⌚', '往後的時間都與你有關', 20),
    G('g_camera', '相機', 'gift', 2800, '📷', '底片夠拍三百個你', 18),
    G('g_ring', '戒指', 'gift', 5000, '💍', '不是試探，是認真的', 25),
    G('g_cups', '情侶對杯', 'gift', 760, '🥂', '一隻放你那邊', 12),
    G('g_candle', '香薰蠟燭', 'gift', 380, '🕯', '點起來，房間就是我們的', 9),
    G('g_bookmark', '書籤', 'gift', 300, '🔖', '標記你讀到的那一頁', 8),
    G('g_plushcat', '絨毛貓', 'gift', 880, '🐱', '它會替我抱你', 13),
    G('g_musicbox', '八音盒', 'gift', 1500, '🎵', '轉到盡頭會掉出一句話', 15),
    G('g_scarf', '羊絨圍巾', 'gift', 1100, '🧣', '繞兩圈，圈成手臂的長度', 13)
  ];
  var PACKS = [
    G('t_lim5', '限定券 ×5', 'ticket', 2500, '🎫', '一次換五次限定機會', 0),
    G('t_nrm10', '普通券 ×10', 'ticket', 1200, '🎟', '十連的入場券', 0),
    G('t_mix', '召喚混合包', 'ticket', 3000, '🎁', '限定 ×2 ＋ 普通 ×5', 0)
  ];
  var GOODS = FOODS.concat(GIFTS).concat(PACKS);
  function goodsById(id) { for (var i = 0; i < GOODS.length; i++) if (GOODS[i].id === id) return GOODS[i]; return null; }
  function stockOf(id) { return (A.S.shopOwned && A.S.shopOwned[id]) || 0; }
  function setStock(id, n) { if (!A.S.shopOwned || typeof A.S.shopOwned !== 'object') A.S.shopOwned = {}; A.S.shopOwned[id] = Math.max(0, n); }

  /* ================= 經營配料 ================= */
  var INGS = [
    { id: 'dousha', name: '豆沙', kind: 'fill', tier: 1, c: '#8c5a3c' },
    { id: 'naike', name: '奶酪', kind: 'fill', tier: 3, c: '#f0d078' },
    { id: 'yuni', name: '芋泥', kind: 'fill', tier: 2, c: '#c1a9de' },
    { id: 'zhenzhu', name: '珍珠', kind: 'fill', tier: 2, c: '#4a3a3a' },
    { id: 'danhuang', name: '鹹蛋黃', kind: 'fill', tier: 4, c: '#e59b3c', lock: true },
    { id: 'mipi', name: '米皮', kind: 'wrap', tier: 1, c: '#f2ece0' },
    { id: 'supi', name: '酥皮', kind: 'wrap', tier: 2, c: '#dfae70' },
    { id: 'zhulong', name: '竹籠紙', kind: 'wrap', tier: 3, c: '#b3c8a0', lock: true }
  ];
  var UNLOCK_COST = 800;
  function ingById(id) { for (var i = 0; i < INGS.length; i++) if (INGS[i].id === id) return INGS[i]; return null; }
  function ingLocked(id) {
    var ing = ingById(id); if (!ing || !ing.lock) return false;
    return !(A.S.biz && A.S.biz.unlocked && A.S.biz.unlocked[id]);
  }

  /* ================= 小工具 ================= */
  function esc(s) { return A.esc(s); }
  function el(id) { return document.getElementById(id); }
  function cap(s) { return String(s).toUpperCase(); }
  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…' : s; }
  function viewBox() { return el('ayi2View') || el('ayi2'); }
  function cnOf(c) { return c ? String(c.remark || c.name || 'TA') : 'TA'; }
  function partnerName() { var c = A.partner(); return c ? cnOf(c) : ''; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  var ST = {
    tab: { u: 'hairf', a: 'hairf' },
    shopCat: 'all',
    mateMode: 'chat',
    busy: false,
    bowl: [],
    taken: false,
    making: false,
    order: null
  };

  /* ================= 彈層 ================= */
  function sheetHost() {
    var v = viewBox(); if (!v) return null;
    var s = el('ayi2LifeSheet');
    if (!s) {
      s = document.createElement('div');
      s.id = 'ayi2LifeSheet';
      s.className = 'ayi2-life-ov';
      s.setAttribute('onclick', 'ayi2LifeOvClick(event)');
      v.appendChild(s);
    }
    return s;
  }
  function openSheet(html) {
    var s = sheetHost(); if (!s) { A.toast('畫面還沒就緒'); return null; }
    s.innerHTML = '<div class="ayi2-life-sheet">' + html + '</div>';
    s.className = 'ayi2-life-ov on';
    return s;
  }
  function closeSheet() {
    var s = el('ayi2LifeSheet');
    if (s) { s.className = 'ayi2-life-ov'; s.innerHTML = ''; }
  }
  global.ayi2LifeOvClick = function (e) {
    var t = e && (e.target || e.srcElement);
    if (t && t.id === 'ayi2LifeSheet') closeSheet();
  };
  global.ayi2LifeCloseSheet = closeSheet;
  global.ayi2LifeGo = function (v) { closeSheet(); A.go(v); };

  /* ================= 合成台縮放 ================= */
  function fitStage(side) {
    var fit = el('ayi2LifeFit' + cap(side)), sc = el('ayi2LifeScale' + cap(side));
    if (!fit || !sc) return;
    var w = fit.clientWidth || 300;
    var k = Math.min(1.12, Math.max(.4, (w - 4) / A.STAGE.w));
    sc.style.transform = 'scale(' + k + ')';
    sc.style.marginLeft = Math.max(0, Math.round((w - A.STAGE.w * k) / 2)) + 'px';
    fit.style.height = Math.round(A.STAGE.h * k) + 'px';
  }
  /* 自訂圖優先；沒有才用合成台（換裝／捏人這一版先放著） */
  function stageMarkup(side) {
    var src = A.figSrc ? A.figSrc(side) : '';
    if (src) return '<img class="ayi2-life-fig" src="' + src + '" alt="">';
    return A.compose(side);
  }
  function renderStage(side) {
    var sc = el('ayi2LifeScale' + cap(side));
    if (!sc) { return; }
    sc.innerHTML = stageMarkup(side);
    fitStage(side);
  }

  /* ================= 衣櫥 / 換裝 ================= */
  var TABS = [
    { id: 'hairf', name: '前發' },
    { id: 'hairb', name: '後發' },
    { id: 'face', name: '臉型' },
    { id: 'skin', name: '膚色' },
    { id: 'eyes', name: '眼睛' },
    { id: 'iris', name: '瞳色' },
    { id: 'set', name: '服裝' }
  ];
  var FACES = {
    f1: '女 · 溫柔', f2: '女 · 俏皮',
    m1: '男 · 稜角', m2: '男 · 少年'
  };
  var SKIN_C = { fair: '#fbe8e0', warm: '#f6d9c2', wheat: '#eccaa4', honey: '#d9ac84', bronze: '#bd8b60', snow: '#fdf4f1' };
  var IRIS_C = { brown: '#8a5a2b', gray: '#9aa3ab', green: '#4f8f63', blue: '#3a6fa8', violet: '#7a5aa8', red: '#a8323a' };
  var HAIR_C = { black: '#2c2a30', brown: '#7a4d2c', ash: '#8fa2b8', red: '#9b3f2e', blond: '#d6b074', silver: '#dcdde3' };

  function thumbInner(path, label) {
    var src = A.img(path);
    if (!src) return '<i class="ayi2-life-ph">' + esc(label) + '</i>';
    return '<img src="' + src + '" alt="">';
  }
  function tabRowHtml(side) {
    var h = '';
    for (var i = 0; i < TABS.length; i++) {
      h += '<button type="button" class="ayi2-life-tab' + (ST.tab[side] === TABS[i].id ? ' on' : '') + '" onclick="ayi2LifeTab(\'' + side + '\',\'' + TABS[i].id + '\')">' + TABS[i].name + '</button>';
    }
    return h;
  }
  function numRowHtml(side, key, n, prefix, label) {
    var h = '<div class="ayi2-life-grid g4">', cur = A.S.dress[side][key];
    for (var i = 1; i <= n; i++) {
      var p = prefix + i + '.png';
      h += '<button type="button" class="ayi2-life-th' + (Number(cur) === i ? ' on' : '') + '" onclick="ayi2LifePick(\'' + side + '\',\'' + key + '\',' + i + ')">'
        + thumbInner(p, label + i) + '</button>';
    }
    return h + '</div>';
  }
  function swatchRowHtml(side, key, list, cmap) {
    var h = '<div class="ayi2-life-swrow">', cur = A.S.dress[side][key];
    for (var i = 0; i < list.length; i++) {
      var t = list[i], col = cmap[t.id] || '#888';
      h += '<button type="button" class="ayi2-life-sw' + (cur === t.id ? ' on' : '') + '" onclick="ayi2LifePick(\'' + side + '\',\'' + key + '\',\'' + t.id + '\')">'
        + '<i style="background:' + col + '"></i><span>' + esc(t.name) + '</span></button>';
    }
    return h + '</div>';
  }
  function faceRowHtml(side) {
    var order = side === 'u' ? ['f1', 'f2', 'm1', 'm2'] : ['m1', 'm2', 'f1', 'f2'];
    var h = '<div class="ayi2-life-grid g4">', cur = A.S.dress[side].face;
    for (var i = 0; i < order.length; i++) {
      var f = order[i], p = 'parts/face_' + f + '.png';
      h += '<button type="button" class="ayi2-life-th' + (cur === f ? ' on' : '') + '" onclick="ayi2LifePick(\'' + side + '\',\'face\',\'' + f + '\')">'
        + thumbInner(p, FACES[f]) + '<em>' + esc(FACES[f]) + '</em></button>';
    }
    return h + '</div>';
  }
  function setRowHtml(side) {
    var cur = A.S.dress[side].set, h = '<div class="ayi2-life-sets">';
    for (var i = 0; i < A.sets.length; i++) {
      var s = A.sets[i], pr = A.setProgress(s.id);
      var canWear = !!s.init || pr.have > 0;
      var cls = 'ayi2-life-set' + (cur === s.id ? ' on' : '') + (canWear ? '' : ' dis');
      var right;
      if (s.init) right = '<span class="pg free">初始</span>';
      else if (!canWear) right = '<span class="pg none">未獲得</span>';
      else if (pr.done) right = '<span class="pg full">已集齊</span>';
      else right = '<span class="pg">' + pr.have + '/' + pr.total + '</span>';
      var chips = '';
      for (var j = 0; j < s.pieces.length; j++) {
        var p = s.pieces[j], has = A.have(A.ikey(s.id, p.id));
        chips += '<i class="pc' + (has ? ' has' : '') + '"' + (has ? '' : ' style="opacity:.34"') + '>' + esc(p.name) + '</i>';
      }
      h += '<button type="button" class="' + cls + '" onclick="ayi2LifeSet(\'' + side + '\',\'' + s.id + '\')">'
        + '<span class="r1"><b>' + esc(s.name) + '</b><em>' + esc(s.sub || '') + '</em>' + right + '</span>'
        + '<span class="r2">' + chips + '</span></button>';
    }
    return h + '</div>';
  }
  function lifeBodyHtml(side) {
    var t = ST.tab[side], d = A.S.dress[side], h = '';
    if (t === 'hairf') h = numRowHtml(side, 'hairFront', 4, 'parts/hairf_', '前發');
    else if (t === 'hairb') h = numRowHtml(side, 'hairBack', 4, 'parts/hairb_', '後發');
    else if (t === 'face') h = faceRowHtml(side);
    else if (t === 'skin') h = swatchRowHtml(side, 'skin', A.skinTones, SKIN_C);
    else if (t === 'eyes') h = numRowHtml(side, 'eyes', 4, 'parts/eyes_', '眼型');
    else if (t === 'iris') h = swatchRowHtml(side, 'iris', A.irisTones, IRIS_C);
    else h = setRowHtml(side);
    if (t === 'hairf' || t === 'hairb') {
      h += '<div class="ayi2-life-sub">髮色</div>' + swatchRowHtml(side, 'hairColor', A.hairTones, HAIR_C);
    }
    h += '<div class="ayi2-life-note">當前：' + esc(A.tone(A.skinTones, d.skin).name) + ' / '
      + esc(A.tone(A.hairTones, d.hairColor).name) + ' / '
      + esc((A.setOf(d.set) || { name: '—' }).name) + '</div>';
    return h;
  }
  function lifeHtml(side) {
    var isU = side === 'u';
    var who = isU ? '用戶 · ' + esc(A.uName()) : 'TA · ' + esc(partnerName() || '尚未設為伴侶');
    return '<div class="ayi2-life-hd"><span class="t">' + (isU ? '衣櫥（你自己）' : '換裝（給 AI）') + '</span>'
      + '<span class="who">' + who + '</span></div>'
      + '<div class="ayi2-life-fit" id="ayi2LifeFit' + cap(side) + '"><div class="ayi2-life-scale" id="ayi2LifeScale' + cap(side) + '">'
      + stageMarkup(side) + '</div></div>'
      + '<div class="ayi2-life-tabs" id="ayi2LifeTabs' + cap(side) + '">' + tabRowHtml(side) + '</div>'
      + '<div class="ayi2-life-body" id="ayi2LifeBody' + cap(side) + '">' + lifeBodyHtml(side) + '</div>';
  }
  function lifeBoot(side) {
    ST.tab[side] = ST.tab[side] || 'hairf';
    fitStage(side);
    setTimeout(function () { fitStage(side); }, 60);
  }
  global.ayi2LifeTab = function (side, t) {
    ST.tab[side] = t;
    var tb = el('ayi2LifeTabs' + cap(side)), bd = el('ayi2LifeBody' + cap(side));
    if (tb) tb.innerHTML = tabRowHtml(side);
    if (bd) bd.innerHTML = lifeBodyHtml(side);
  };
  global.ayi2LifePick = function (side, key, val) {
    if (!A.S.dress[side]) return;
    A.S.dress[side][key] = val;
    A.save();
    renderStage(side);
    var bd = el('ayi2LifeBody' + cap(side));
    if (bd) bd.innerHTML = lifeBodyHtml(side);
  };
  global.ayi2LifeSet = function (side, setId) {
    var s = A.setOf(setId); if (!s) return;
    if (!s.init && A.setProgress(setId).have <= 0) { A.toast('這套還沒有配件，去抽卡看看吧'); return; }
    global.ayi2LifePick(side, 'set', setId);
  };

  A.reg('closet', { html: function () { return lifeHtml('u'); }, boot: function () { lifeBoot('u'); } });
  A.reg('dress', { html: function () { return lifeHtml('a'); }, boot: function () { lifeBoot('a'); } });

  /* ================= 伴侶 ================= */
  function avaOf(c) {
    try { if (typeof global.avaHtml === 'function') return global.avaHtml(c, 46, 19); } catch (e) { }
    var nm = cnOf(c), src = c && c.avatar ? String(c.avatar) : '';
    if (src) return '<img class="ayi2-life-ava img" src="' + esc(src) + '" alt="">';
    return '<span class="ayi2-life-ava">' + esc(nm.slice(0, 1)) + '</span>';
  }
  function partnerHtml() {
    var cs = A.chars(), h = '<div class="ayi2-life-hd"><span class="t">伴侶</span><span class="who">'
      + cs.length + ' 個 AI 角色</span></div>'
      + '<div class="ayi2-life-tip">選好伴侶後，TA 會出現在愛愛乙主介面，可以點部位互動。</div>';
    if (!cs.length) return h + '<div class="ayi2-life-empty">主機裡還沒有 AI 角色。<br>先回微信頁面建立一個角色，再回來這裡挑選。</div>';
    h += '<div class="ayi2-life-plist">';
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i]; if (!c) continue;
      var isP = A.S.partner === c.id;
      var st = String(c.setting || c.persona || c.desc || c.bio || '');
      var hasP = !!(A.S.portrait && A.S.portrait[c.id]);
      h += '<div class="ayi2-life-prow' + (isP ? ' on' : '') + '">'
        + '<span class="av">' + avaOf(c) + '</span>'
        + '<span class="mid"><b>' + esc(cnOf(c)) + (isP ? '<i class="tag">伴侶</i>' : '') + (hasP ? '<i class="tag p">自訂立繪</i>' : '') + '</b>'
        + '<em>' + esc(st ? clip(st.replace(/\s+/g, ' '), 34) : '（沒有設定描述）') + '</em></span>'
        + '<span class="rt">'
        + (isP ? '<button type="button" class="ayi2-life-btn mini dis" disabled>當前</button>'
          : '<button type="button" class="ayi2-life-btn mini pri" onclick="ayi2LifeSetPartner(\'' + esc(c.id) + '\')">設為伴侶</button>')
        + '<button type="button" class="ayi2-life-btn mini gear" onclick="ayi2LifeGear(\'' + esc(c.id) + '\')">⚙</button>'
        + '</span></div>';
    }
    return h + '</div>'
      + '<div class="ayi2-life-note">伴侶決定主介面立繪、互動語氣與陪伴對象。語言在 ⚙ 裡設定，套用於所有 AI 輸出。</div>';
  }
  global.ayi2LifeSetPartner = function (id) {
    var c = A.chr(id); if (!c) return;
    A.S.partner = id; A.save();
    A.toast('已設為伴侶：' + cnOf(c));
    A.go('partner');
  };
  global.ayi2LifeGear = function (id) {
    var c = A.chr(id); if (!c) return;
    var cur = A.S.portrait && A.S.portrait[id];
    var h = '<div class="ayi2-life-shd"><b>' + esc(cnOf(c)) + ' · 設置</b><button type="button" class="x" onclick="ayi2LifeCloseSheet()">✕</button></div>'
      + '<div class="ayi2-life-shbody">'
      + '<div class="sec">自訂立繪（上傳後主介面直接顯示這張圖）</div>'
      + '<div class="ayi2-life-pv">' + (cur ? '<img src="' + esc(cur) + '" alt="">' : '<span>尚無自訂立繪，使用合成台結果</span>') + '</div>'
      + '<input type="file" id="ayi2LifeFile" accept="image/*" class="ayi2-life-file" onchange="ayi2LifePortrait(\'' + esc(id) + '\', this)">'
      + '<div class="ayi2-life-btns">'
      + '<button type="button" class="ayi2-life-btn pri" onclick="ayi2LifeFileClick()">選擇圖片…</button>'
      + (cur ? '<button type="button" class="ayi2-life-btn gho" onclick="ayi2LifePortraitClear(\'' + esc(id) + '\')">清除</button>' : '')
      + '</div>'
      + '<div class="sec">語言選擇 · 套用於所有 AI 輸出</div>'
      + '<div class="ayi2-life-langs">';
    for (var i = 0; i < A.langs.length; i++) {
      var L = A.langs[i];
      h += '<button type="button" class="ayi2-life-lang' + (A.S.lang === L.id ? ' on' : '') + '" onclick="ayi2LifeLang(\'' + L.id + '\',\'' + esc(id) + '\')">'
        + esc(L.name) + '</button>';
    }
    h += '</div><div class="ayi2-life-note">目前是：' + esc(A.lang().name) + '。換了以後，互動台詞、陪伴對話、劇情回應都會一起變。</div>'
      + '</div>';
    openSheet(h);
  };
  global.ayi2LifeFileClick = function () { var f = el('ayi2LifeFile'); if (f) f.click(); else A.toast('表單還沒就緒'); };
  /* 壓縮一律走 AYI2IMP：有透明就留 PNG（不填白底），沒透明才轉 JPEG */
  function compress(img, cb) {
    var I = global.AYI2IMP;
    if (I && I.shrink) {
      try {
        I.shrink(img, 1000, function (r) {
          if (!r || !r.data) { A.toast('圖片處理失敗'); return; }
          cb(r.data, r.alpha);
        });
        return;
      } catch (e) { /* 落到下面的備援路徑 */ }
    }
    var MAX = 560, q = 0.82, scale = 1, tries = 0;
    function step() {
      var w = Math.round(img.naturalWidth * scale), hh = Math.round(img.naturalHeight * scale);
      var long = Math.max(w, hh);
      if (long > MAX) { var k = MAX / long; w = Math.round(w * k); hh = Math.round(hh * k); }
      var cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
      var cx = cv.getContext('2d');
      var hasA = false, i, d;                          /* 先透明畫一遍，再取樣 alpha */
      cx.drawImage(img, 0, 0, w, hh);
      try {
        d = cx.getImageData(0, 0, w, hh).data;
        for (i = 3; i < d.length; i += 28) { if (d[i] < 250) { hasA = true; break; } }
      } catch (e2) { hasA = true; }
      var out;
      if (hasA) { out = cv.toDataURL('image/png'); }   /* 透明底：留 PNG，不填白 */
      else {
        cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, hh); cx.drawImage(img, 0, 0, w, hh);
        out = cv.toDataURL('image/jpeg', q);
      }
      tries++;
      if (out.length > 240000 && tries < 4) { scale *= 0.68; q = 0.78; step(); return; }
      cb(out, hasA);
    }
    step();
  }
  global.ayi2LifePortrait = function (id, input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type || '')) { A.toast('請選擇圖片檔'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        compress(img, function (data, alpha) {
          if (!A.S.portrait) A.S.portrait = {};
          A.S.portrait[id] = data;
          A.save();
          A.toast(alpha ? '立繪已上傳（透明底留住了）' : '立繪已上傳');
          input.value = '';
          global.ayi2LifeGear(id);
          if (A.view === 'home') A.go('home');
        });
      };
      img.onerror = function () { A.toast('圖片讀取失敗'); };
      img.src = String(fr.result);
    };
    fr.onerror = function () { A.toast('檔案讀取失敗'); };
    fr.readAsDataURL(f);
  };
  global.ayi2LifePortraitClear = function (id) {
    if (A.S.portrait) delete A.S.portrait[id];
    A.save(); A.toast('已清除自訂立繪'); global.ayi2LifeGear(id);
  };
  global.ayi2LifeLang = function (lid, cid) {
    var L = null; for (var i = 0; i < A.langs.length; i++) if (A.langs[i].id === lid) L = A.langs[i];
    if (!L) return;
    A.S.lang = lid; A.save();
    A.toast('之後 TA 只講：' + L.name);
    if (cid) global.ayi2LifeGear(cid);
  };
  A.reg('partner', { html: partnerHtml, boot: function () { } });

  /* ================= 陪伴 ================= */
  function bubHtml(m) {
    var me = m.role === 'u';
    var who = me ? esc(A.uName()) : esc(partnerName() || 'TA');
    var gain = (typeof m.aff === 'number' && m.aff)
      ? '<span class="gain">好感 ' + (m.aff > 0 ? '+' : '') + m.aff + '</span>' : '';
    return '<div class="ayi2-bub ' + (me ? 'u' : 'a') + '">'
      + '<span class="who">' + who + '</span>'
      + '<span class="tx">' + esc(m.content) + '</span>' + gain
      + '<span class="tm">' + esc(m.time || '') + '</span></div>';
  }
  function msgsHtml() {
    var ms = A.S.msgs || [], st = Math.max(0, ms.length - 80), h = '';
    if (!ms.length) h = '<div class="ayi2-life-empty">還沒有對話。<br>說一句看看 —— 這裡的對話不會進微信歷史。</div>';
    for (var i = st; i < ms.length; i++) { if (ms[i] && ms[i].content) h += bubHtml(ms[i]); }
    return h;
  }
  global.ayi2RenderMsgs = function () {
    var box = el('ayi2LifeMsgs'); if (!box) return;
    box.innerHTML = msgsHtml();
    if (ST.busy) typing(true);   /* 重繪時「正在想…」不能跟著被清掉，否則又像已讀不回 */
    box.scrollTop = box.scrollHeight;
  };
  function pushMsg(role, content, extra) {
    var m = { role: role, type: 'text', content: String(content), time: A.clock() };
    if (extra) { for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) m[k] = extra[k]; }
    A.S.msgs.push(m);
    if (A.S.msgs.length > 200) A.S.msgs = A.S.msgs.slice(-200);
    A.save();
    global.ayi2RenderMsgs();
  }
  function relText() {
    return 'TA · ' + esc(partnerName() || '尚未設為伴侶') + ' · '
      + esc(A.affStage()) + ' · 好感 ' + A.affOf(A.S.partner);
  }
  function renderRel() {
    var r = el('ayi2LifeRel'); if (r) r.innerHTML = relText();
  }
  function actHtml() {
    var m = ST.mateMode, h = '<div class="ayi2-life-acts">';
    h += '<button type="button" class="' + (m === 'chat' ? 'on' : '') + '" onclick="ayi2LifeMateMode(\'chat\')">聊天</button>'
      + '<button type="button" class="' + (m === 'food' ? 'on' : '') + '" onclick="ayi2LifeMateMode(\'food\')">餵食物</button>'
      + '<button type="button" class="' + (m === 'gift' ? 'on' : '') + '" onclick="ayi2LifeMateMode(\'gift\')">送禮物</button>'
      + '</div>';
    if (m === 'chat') {
      h += '<div class="ayi2-life-inrow">'
        + '<input id="ayi2LifeInput" type="text" placeholder="想對 TA 說…" onkeydown="ayi2LifeKey(event)">'
        + '<button type="button" class="ayi2-life-btn pri" onclick="ayi2LifeSend()">送出</button></div>';
      return h;
    }
    var kind = m, have = [];
    for (var i = 0; i < GOODS.length; i++) if (GOODS[i].kind === kind && stockOf(GOODS[i].id) > 0) have.push(GOODS[i]);
    if (!have.length) {
      h += '<div class="ayi2-life-inrow"><span class="ayi2-life-empty sm">庫存空了 —— '
        + (kind === 'food' ? '買點吃的' : '買份禮物') + '再來找 TA。</span>'
        + '<button type="button" class="ayi2-life-btn pri" onclick="ayi2LifeGo(\'shop\')">去商城</button></div>';
      return h;
    }
    h += '<div class="ayi2-life-use">';
    for (var j = 0; j < have.length; j++) {
      var g = have[j];
      h += '<button type="button" class="ayi2-life-ucard" onclick="ayi2LifeUse(\'' + g.id + '\')">'
        + '<span class="ico">' + g.icon + '</span><span class="nm">' + esc(g.name) + '</span>'
        + '<span class="ct">×' + stockOf(g.id) + '</span></button>';
    }
    return h + '</div>';
  }
  function mateHtml() {
    return '<div class="ayi2-life-hd"><span class="t">陪伴</span><span class="who">'
      + esc(partnerName() || '尚未設為伴侶') + '</span></div>'
      + '<div class="ayi2-life-rel" id="ayi2LifeRel">' + relText() + '</div>'
      + '<div class="ayi2-life-tip">這裡的對話不會進微信歷史，只留在愛愛乙的記錄裡（最近 200 則）。</div>'
      + '<div class="ayi2-life-chat" id="ayi2LifeMsgs">' + msgsHtml() + '</div>'
      + '<div id="ayi2LifeAct">' + actHtml() + '</div>';
  }
  global.ayi2LifeMateMode = function (m) {
    ST.mateMode = m;
    var a = el('ayi2LifeAct'); if (a) a.innerHTML = actHtml();
  };
  global.ayi2LifeKey = function (e) {
    if (e && (e.keyCode === 13)) { e.preventDefault(); global.ayi2LifeSend(); }
  };
  /* 「正在想…」的氣泡：接口慢的時候畫面不能像死掉一樣 */
  function typing(on) {
    var box = el('ayi2LifeMsgs'); if (!box) return;
    var t = document.getElementById('ayi2LifeTyping');
    if (on) {
      if (!t) {
        t = document.createElement('div');
        t.id = 'ayi2LifeTyping'; t.className = 'ayi2-bub a typing';
        t.innerHTML = '<span class="who">' + esc(partnerName() || 'TA') + '</span><span class="tx">正在想…</span>';
        box.appendChild(t);
      }
      box.scrollTop = box.scrollHeight;
    } else if (t && t.parentNode) t.parentNode.removeChild(t);
  }
  global.ayi2LifeSend = function () {
    var i = el('ayi2LifeInput'); if (!i) return;
    var txt = String(i.value || '').replace(/^\s+|\s+$/g, '');
    if (!txt) { A.toast('先說點什麼'); return; }
    i.value = '';
    pushMsg('u', txt);
    if (!A.partner()) { A.toast('尚未設伴侶：TA 只會聽見，不會回應'); }
    if (ST.busy) { A.toast('TA 正在回你，稍等一下…'); return; }
    ST.busy = true; typing(true);
    A.aiSay(txt).then(function (t) {
      ST.busy = false; typing(false);
      if (t) { pushMsg('a', t); A.speak(String(t).replace(/[（(][^）)]*[)）]/g, '')); return; }
      if (A.canAI()) pushMsg('a', '（這一輪他沒回話——接口太慢或沒返回內容，再發一句看看。）');
      else { pushMsg('a', '（模擬）我聽見了：' + txt + ' —— 這裡還沒接上 API，先替你記著。'); A.toast('未配置 API：訊息已留下'); }
    }, function () { ST.busy = false; typing(false); pushMsg('a', '（模擬）我聽見了：' + txt + ' —— 連線失敗，訊息已留下。'); });
  };
  global.ayi2LifeUse = function (id) {
    var g = goodsById(id);
    if (!g || (g.kind !== 'food' && g.kind !== 'gift')) return;
    if (stockOf(id) <= 0) { A.toast('庫存不夠，去商城補一點'); return; }
    setStock(id, stockOf(id) - 1); A.save();
    var isF = g.kind === 'food';
    var verb = isF ? '餵' : '送';
    var pts = isF ? 6 : 8;
    var gainAff = isF ? 3 : 6;
    if (!A.S.aff) A.S.aff = {};
    if (typeof A.S.aff[A.S.partner || '_'] !== 'number') A.S.aff[A.S.partner || '_'] = 0;
    pushMsg('u', '（' + verb + g.name + '）', { aff: gainAff });
    var nowAff = A.addAff(A.S.partner, gainAff);
    renderRel();
    A.addPoints(pts, (isF ? '餵食成功' : '送禮成功') + ' · 好感 ' + nowAff);
    var nm = partnerName() || '他';
    var prompt = '（陪伴互動）用戶「' + A.uName() + '」在陪伴介面' + verb
      + '給你一份「' + g.name + '」（' + (g.desc || '') + '）。'
      + '請以' + nm + '的身份回應：先用括號寫一個接過去的動作，再說一句話，40 字以內。'
      + '你的好感度比剛剛更高了一點（約 +' + g.aff + '），但要收著，別一次說滿。';
    if (ST.busy) { global.ayi2LifeMateMode(ST.mateMode); return; }
    ST.busy = true;
    A.aiSay(prompt).then(function (t) {
      ST.busy = false;
      if (t) { pushMsg('a', t); A.speak(String(t).replace(/[（(][^）)]*[)）]/g, '')); }
      else pushMsg('a', '（模擬）我收下了「' + g.name + '」，很喜歡，謝謝你。');
      global.ayi2LifeMateMode(ST.mateMode);
    }, function () {
      ST.busy = false;
      pushMsg('a', '（模擬）我收下了「' + g.name + '」，很喜歡，謝謝你。');
      global.ayi2LifeMateMode(ST.mateMode);
    });
  };
  A.reg('mate', {
    html: mateHtml,
    boot: function () { var b = el('ayi2LifeMsgs'); if (b) b.scrollTop = b.scrollHeight; }
  });

  /* ================= 商城 ================= */
  function shopList() {
    var out = [], i;
    if (ST.shopCat === 'all' || ST.shopCat === 'food') for (i = 0; i < FOODS.length; i++) out.push(FOODS[i]);
    if (ST.shopCat === 'all' || ST.shopCat === 'gift') for (i = 0; i < GIFTS.length; i++) out.push(GIFTS[i]);
    if (ST.shopCat === 'all' || ST.shopCat === 'ticket') for (i = 0; i < PACKS.length; i++) out.push(PACKS[i]);
    return out;
  }
  function gcardHtml(g) {
    var ct = g.kind === 'ticket' ? '券' : (stockOf(g.id) > 0 ? '×' + stockOf(g.id) : '無庫存');
    var tag = g.kind === 'food' ? '食物' : g.kind === 'gift' ? '禮物' : '券禮包';
    return '<div class="ayi2-life-gcard">'
      + '<span class="ico">' + g.icon + '</span>'
      + '<span class="nm">' + esc(g.name) + '</span>'
      + '<span class="ds">' + esc(g.desc) + '</span>'
      + '<span class="rw"><i class="kind">' + tag + '</i><i class="ct">' + ct + '</i></span>'
      + '<button type="button" class="ayi2-life-btn pri buy" onclick="ayi2LifeBuy(\'' + g.id + '\')">'
      + '<b>' + g.price + '</b> 積分</button>'
      + '</div>';
  }
  function shopCatHtml() {
    var cs = [['all', '全部'], ['food', '食物 ' + FOODS.length], ['gift', '禮物 ' + GIFTS.length], ['ticket', '券禮包 ' + PACKS.length]], h = '';
    for (var i = 0; i < cs.length; i++) {
      h += '<button type="button" class="ayi2-life-tab' + (ST.shopCat === cs[i][0] ? ' on' : '') + '" onclick="ayi2LifeShopCat(\'' + cs[i][0] + '\')">' + cs[i][1] + '</button>';
    }
    return h;
  }
  function shopHtml() {
    var ls = shopList(), h = '<div class="ayi2-life-hd"><span class="t">商城</span>'
      + '<span class="who">積分 <b id="ayi2LifeShopPts">' + A.S.points + '</b></span></div>'
      + '<div class="ayi2-life-tip">食物與禮物買了會進庫存，到「陪伴」裡才能餵給 TA / 送給 TA。</div>'
      + '<div class="ayi2-life-tabs">' + shopCatHtml() + '</div>'
      + '<div class="ayi2-life-goods" id="ayi2LifeGoods">';
    for (var i = 0; i < ls.length; i++) h += gcardHtml(ls[i]);
    return h + '</div>'
      + '<div class="ayi2-life-note">積分不夠就到「經營」擺攤，或長按頭像直接調整積分。</div>';
  }
  global.ayi2LifeShopCat = function (c) {
    ST.shopCat = c;
    A.go('shop');
  };
  function grantTicket(id) {
    if (id === 't_lim5') A.addTicket('lim', 5);
    else if (id === 't_nrm10') A.addTicket('nrm', 10);
    else { A.addTicket('lim', 2); A.addTicket('nrm', 5); }
  }
  global.ayi2LifeBuy = function (id) {
    var g = goodsById(id); if (!g) return;
    if (A.S.points < g.price) {
      A.toast('積分不足，去經營賺一點');
      openSheet('<div class="ayi2-life-shd"><b>積分不足</b><button type="button" class="x" onclick="ayi2LifeCloseSheet()">✕</button></div>'
        + '<div class="ayi2-life-shbody"><div class="ayi2-life-tip">「' + esc(g.name) + '」要 ' + g.price
        + ' 積分，你現在有 ' + A.S.points + '。</div>'
        + '<div class="ayi2-life-btns"><button type="button" class="ayi2-life-btn pri" onclick="ayi2LifeGo(\'biz\')">去經營賺錢</button>'
        + '<button type="button" class="ayi2-life-btn gho" onclick="ayi2LifeCloseSheet()">再看看</button></div></div>');
      return;
    }
    A.S.points -= g.price;
    if (g.kind === 'ticket') { A.save(); grantTicket(g.id); A.toast('已購入 ' + g.name); }
    else { setStock(g.id, stockOf(g.id) + 1); A.save(); A.toast('已買下 ' + g.name); }
    var p = el('ayi2LifeShopPts'); if (p) p.textContent = A.S.points;
    A.refreshTop();
    var box = el('ayi2LifeGoods');
    if (box) { var ls = shopList(); var nh = ''; for (var i = 0; i < ls.length; i++) nh += gcardHtml(ls[i]); box.innerHTML = nh; }
  };
  A.reg('shop', { html: shopHtml, boot: function () { } });

  /* ================= 經營 ================= */
  function orderInit() {
    var pool = [];
    for (var i = 0; i < INGS.length; i++) if (INGS[i].kind === 'fill' && !ingLocked(INGS[i].id)) pool.push(INGS[i]);
    if (!pool.length) pool = [INGS[0]];
    var t = pool[Math.floor(Math.random() * pool.length)];
    var no = 10 + (A.S.biz.ordersDone || 0) + 1;
    return { no: no, ing: t.id, title: t.name + '酥', qty: 1, got: 0 };
  }
  function curOrder() { if (!ST.order) ST.order = orderInit(); return ST.order; }
  function bizHeadHtml() {
    return '<div class="ayi2-life-hd"><span class="t">經營 · 小攤</span><span class="who">Lv.'
      + (A.S.biz.level || 1) + ' · 今日已出單 ' + (A.S.biz.ordersDone || 0) + ' 筆</span></div>';
  }
  function orderHtml() {
    var o = curOrder();
    return '<div class="ayi2-life-order"><span class="cn">訂單 #' + o.no + '</span>'
      + '<span class="it">' + esc(o.title) + '</span>'
      + '<span class="pg">' + o.got + '/' + o.qty + ' 只</span>'
      + '<span class="lv">單價加成 +' + Math.round(((A.S.biz.level || 1) - 1) * 12) + '%</span></div>';
  }
  function trayHtml() {
    var h = '<div class="ayi2-life-sec">備料區</div><div class="ayi2-life-tray">';
    for (var i = 0; i < INGS.length; i++) {
      var g = INGS[i], lk = ingLocked(g.id);
      h += '<button type="button" class="ayi2-life-cell' + (lk ? ' lock' : '') + '" onclick="ayi2LifeBizAdd(\'' + g.id + '\')">'
        + '<i class="badge ' + (g.kind === 'fill' ? 'f' : 'w') + '">' + (g.kind === 'fill' ? '內餡' : '外層') + '</i>'
        + '<i class="dot" style="background:' + g.c + '"></i>'
        + '<span class="nm">' + esc(g.name) + '</span>'
        + '<span class="tr">' + new Array(g.tier + 1).join('★') + '</span>'
        + (lk ? '<span class="lk">鎖<br>' + UNLOCK_COST + '</span>' : '')
        + '</button>';
    }
    return h + '</div>';
  }
  function bowlHtml() {
    var h = '<div class="ayi2-life-sec">碗中（最多 3 樣）</div>'
      + '<div class="ayi2-life-bowl' + (ST.taken ? ' taken' : '') + '"><span class="rim"></span><span class="in">';
    if (!ST.bowl.length) h += '<i class="none">（空碗）</i>';
    for (var i = 0; i < ST.bowl.length; i++) {
      var g = ingById(ST.bowl[i]);
      if (g) h += '<i class="chip" onclick="ayi2LifeBizPop(' + i + ')"><b style="background:' + g.c + '"></b>' + esc(g.name) + ' ✕</i>';
    }
    h += '</span></div>'
      + '<div class="ayi2-life-bar"><span id="ayi2LifeBizBar" style="width:' + (ST.making ? 100 : 0) + '%"></span></div>'
      + '<div class="ayi2-life-btns">'
      + '<button type="button" class="ayi2-life-btn gho" onclick="ayi2LifeBizReset()">補料換新</button>'
      + '<button type="button" class="ayi2-life-btn' + (ST.taken ? ' dis' : ' pri') + '" onclick="ayi2LifeBizBowl()"' + (ST.taken ? ' disabled' : '') + '>取碗</button>'
      + '<button type="button" class="ayi2-life-btn' + (ST.taken && !ST.making ? ' pri' : ' dis') + '" onclick="ayi2LifeBizMake()"' + (ST.taken && !ST.making ? '' : ' disabled') + '>製作</button>'
      + '</div>';
    return h;
  }
  function bizHtml() {
    return bizHeadHtml()
      + '<div class="ayi2-life-tip">選配料 → 取碗 → 製作 → 出單收積分，每 5 單升一級，等級越高單價越高。</div>'
      + '<div id="ayi2LifeBiz">'
      + orderHtml() + trayHtml() + bowlHtml()
      + '</div>'
      + '<div class="ayi2-life-note">收入會直接進積分；每單另有 25% 機率多送一張普通券。</div>';
  }
  function renderBiz() {
    var b = el('ayi2LifeBiz'); if (!b) return;
    b.innerHTML = orderHtml() + trayHtml() + bowlHtml();
  }
  global.ayi2LifeBizAdd = function (id) {
    if (ST.making) { A.toast('正在製作中…'); return; }
    if (ingLocked(id)) {
      openSheet('<div class="ayi2-life-shd"><b>解鎖配料</b><button type="button" class="x" onclick="ayi2LifeCloseSheet()">✕</button></div>'
        + '<div class="ayi2-life-shbody"><div class="ayi2-life-tip">「' + esc(ingById(id).name) + '」是高級料，'
        + '要花 ' + UNLOCK_COST + ' 積分解鎖，解鎖後永久可用。現在積分 ' + A.S.points + '。</div>'
        + '<div class="ayi2-life-btns"><button type="button" class="ayi2-life-btn pri" onclick="ayi2LifeBizUnlock(\'' + id + '\')">花 ' + UNLOCK_COST + ' 積分解鎖</button>'
        + '<button type="button" class="ayi2-life-btn gho" onclick="ayi2LifeCloseSheet()">先不了</button></div></div>');
      return;
    }
    if (ST.bowl.length >= 3) { A.toast('一碗最多放三樣'); return; }
    ST.bowl.push(id);
    renderBiz();
  };
  global.ayi2LifeBizPop = function (i) {
    if (ST.making) return;
    ST.bowl.splice(i, 1); ST.taken = false;
    renderBiz();
  };
  global.ayi2LifeBizUnlock = function (id) {
    if (A.S.points < UNLOCK_COST) { closeSheet(); A.toast('積分不足，去湊一點'); A.go('biz'); return; }
    A.S.points -= UNLOCK_COST;
    if (!A.S.biz.unlocked) A.S.biz.unlocked = {};
    A.S.biz.unlocked[id] = 1;
    A.save(); A.refreshTop();
    closeSheet();
    A.toast('已解鎖 ' + ingById(id).name);
    renderBiz();
  };
  global.ayi2LifeBizReset = function () {
    if (ST.making) { A.toast('正在製作中…'); return; }
    ST.bowl = []; ST.taken = false;
    A.toast('已換新碗');
    renderBiz();
  };
  global.ayi2LifeBizBowl = function () {
    if (ST.making) return;
    if (!ST.bowl.length) { A.toast('先點配料放進碗裡'); return; }
    ST.taken = true;
    A.toast('碗取好了，可以開火');
    renderBiz();
  };
  function settle() {
    var o = curOrder(), tier = 0, hasTarget = false;
    for (var i = 0; i < ST.bowl.length; i++) {
      var g = ingById(ST.bowl[i]);
      if (g) tier += g.tier;
      if (ST.bowl[i] === o.ing) hasTarget = true;
    }
    var lv = A.S.biz.level || 1;
    var lo = Math.min(300, 120 + tier * 22);
    var gain = rnd(lo, Math.min(420, lo + 120));
    gain = Math.round(gain * (1 + 0.12 * (lv - 1)));
    if (hasTarget) gain = Math.round(gain * 1.3);
    var before = A.S.biz.level || 1;
    A.S.biz.ordersDone = (A.S.biz.ordersDone || 0) + 1;
    A.S.biz.level = 1 + Math.floor(A.S.biz.ordersDone / 5);
    A.save();
    A.addPoints(gain, '訂單 #' + o.no + ' 出單');
    var bonus = '';
    if (Math.random() < 0.25) { A.addTicket('nrm', 1); bonus = ' · 多送 1 張普通券'; }
    if (A.S.biz.level > before) A.toast('升到 Lv.' + A.S.biz.level + '，單價提高！');
    else A.toast('出單完成 +' + gain + ' 積分' + bonus + (hasTarget ? ' · 正中訂單' : ''));
    ST.bowl = []; ST.taken = false; ST.making = false; ST.order = orderInit();
    renderBiz();
  }
  global.ayi2LifeBizMake = function () {
    if (ST.making) return;
    if (!ST.taken) { A.toast('先取一碗'); return; }
    if (!ST.bowl.length) { A.toast('碗是空的'); return; }
    ST.making = true;
    renderBiz();
    var bar = el('ayi2LifeBizBar');
    if (bar) { bar.style.width = '0%'; setTimeout(function () { bar.style.width = '100%'; }, 30); }
    setTimeout(settle, 2000);
  };
  A.reg('biz', { html: bizHtml, boot: function () { ST.making = false; ST.order = curOrder(); } });

  /* ================= 積分面板 ================= */
  function ptsBody() {
    return '<div class="ayi2-life-shd"><b>積分與召喚券</b><button type="button" class="x" onclick="ayi2LifeCloseSheet()">✕</button></div>'
      + '<div class="ayi2-life-shbody">'
      + '<div class="ayi2-life-nums">'
      + '<span><i>積分</i><b>' + A.S.points + '</b></span>'
      + '<span><i>限定券</i><b>' + A.S.tickets.lim + '</b></span>'
      + '<span><i>普通券</i><b>' + A.S.tickets.nrm + '</b></span>'
      + '</div>'
      + '<div class="ayi2-life-btns">'
      + '<button type="button" class="ayi2-life-btn pri" onclick="ayi2LifeGo(\'biz\')">去經營賺錢</button>'
      + '<button type="button" class="ayi2-life-btn gho" onclick="ayi2LifeRedeem()">兌換（到抽卡頁）</button>'
      + '</div>'
      + '<div class="sec">直接修改 · 測試用：不耐煩就直接改</div>'
      + '<div class="ayi2-life-inrow">'
      + '<button type="button" class="ayi2-life-btn mini" onclick="ayi2PtsNudge(-1000)">−1000</button>'
      + '<input id="ayi2LifePtsIn" type="number" value="' + A.S.points + '">'
      + '<button type="button" class="ayi2-life-btn mini" onclick="ayi2PtsNudge(1000)">+1000</button>'
      + '</div>'
      + '<div class="ayi2-life-btns">'
      + '<button type="button" class="ayi2-life-btn" onclick="ayi2PtsNudge(10000)">+10000</button>'
      + '<button type="button" class="ayi2-life-btn pri" onclick="ayi2PtsApply()">確定</button>'
      + '<button type="button" class="ayi2-life-btn gho" onclick="ayi2LifeGo(\'gacha\')">去抽卡</button>'
      + '</div>'
      + '<div class="ayi2-life-note">長按主介面頭像也會叫出這個面板。</div>'
      + '</div>';
  }
  global.ayi2PtsPanel = function () {
    var s = openSheet(ptsBody());
    if (s) { var i = el('ayi2LifePtsIn'); if (i) { try { i.focus(); i.select(); } catch (e) { } } }
  };
  global.ayi2PtsNudge = function (n) {
    var i = el('ayi2LifePtsIn'); if (!i) return;
    var v = parseInt(i.value, 10); if (isNaN(v)) v = A.S.points;
    v = Math.max(0, v + n);
    i.value = v;
  };
  global.ayi2PtsApply = function () {
    var i = el('ayi2LifePtsIn'); if (!i) return;
    var v = parseInt(String(i.value).replace(/[^0-9-]/g, ''), 10);
    if (isNaN(v)) { A.toast('請填一個數字'); return; }
    v = Math.max(0, v);
    A.S.points = v; A.save(); A.refreshTop();
    A.toast('積分已設為 ' + v);
    var s = el('ayi2LifeSheet');
    if (s && s.className.indexOf('on') >= 0) s.innerHTML = '<div class="ayi2-life-sheet">' + ptsBody() + '</div>';
  };
  global.ayi2LifeRedeem = function () {
    A.toast('兌換在抽卡頁的「兌換」圓鈕');
    closeSheet();
    A.go('gacha');
  };

  /* ================= 對外 ================= */
  global.AYI2LIFE = {
    foods: FOODS.length, gifts: GIFTS.length, packs: PACKS.length,
    stockOf: stockOf, goods: GOODS
  };
})(window);

