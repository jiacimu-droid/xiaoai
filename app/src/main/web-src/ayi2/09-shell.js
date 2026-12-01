/* ===== 愛愛乙 v2 外殼（主控所有）：容器、主介面、導航、設置 ===== */
(function (global) {
  'use strict';
  var A = global.AYI2;

  function icon(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  var IC = {
    gacha: icon('<path d="M4 8h16v11H4z"/><path d="M8 8V5h8v3"/><path d="M12 11v5"/>'),
    mate: icon('<path d="M4 5h16v10H9l-5 4z"/>'),
    shop: icon('<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
    gift: icon('<path d="M4 10h16v10H4z"/><path d="M4 10h16M12 10v10M9 7a2 2 0 1 1 3 3M15 7a2 2 0 1 0-3 3"/>'),
    closet: icon('<path d="M7 4h10l3 6-3 2v8H7v-8l-3-2z"/>'),
    dress: icon('<path d="M9 4l3 2 3-2 3 5-2 1v11H8V10L6 9z"/>'),
    partner: icon('<circle cx="12" cy="8" r="3.4"/><path d="M5 20c1.5-3.6 4-5 7-5s5.5 1.4 7 5"/>'),
    bond: icon('<path d="M12 20s-7-4.6-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.6C19 15.4 12 20 12 20z"/>'),
    biz: icon('<path d="M4 9h16l-2 10H6z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>'),
    gear: icon('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>'),
    home: icon('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>'),
    exit: icon('<path d="M9 4h9v16H9"/><path d="M13 12H3"/><path d="M6 9l-3 3 3 3"/>'),
    star: icon('<path d="M12 4l2.3 4.9 5.2.7-3.8 3.7.9 5.2-4.6-2.6-4.6 2.6.9-5.2L5.3 9.6l5.2-.7z"/>'),
    warn: icon('<path d="M12 4l9 16H3z"/><path d="M12 10v4"/>')
  };
  A.IC = IC;

  /* ---------- 主界面 ---------- */
  function sideBtn(v, ic, label, cls) {
    return '<div class="ayi2-side ' + (cls || '') + '" onclick="ayi2Go(\'' + v + '\')"><i>' + ic + '</i><span>' + label + '</span></div>';
  }
  function hotspots() {
    var s = '';
    A.parts.forEach(function (p) {
      var q = p.pos;
      s += '<div class="ayi2-hot" onclick="ayi2Tap(\'' + p.id + '\')" style="left:' + (q.x - q.w / 2) * 100 + '%;top:' + (q.y - q.h / 2) * 100 + '%;width:' + q.w * 100 + '%;height:' + q.h * 100 + '%" aria-label="' + p.name + '"></div>';
    });
    return s;
  }
  function stageHtml() {
    var c = A.partner();
    if (!c) return '<div class="ayi2-nopartner"><div class="t">還沒有伴侶</div><div class="s">去「戀人」挑一位 AI，TA 就會常駐在這裡</div><div class="ayi2-btn" onclick="ayi2Lovers()">去選戀人</div></div>';
    var body = A.figureHtml('a');
    var prog = A.setProgress(A.S.dress.a.set);
    return '<div class="ayi2-figure">' + body + hotspots() + '</div>'
      + '<div class="ayi2-nameplate"><b>' + A.esc(c.remark || c.name) + '</b>'
      + '<span>' + A.esc((A.setOf(A.S.dress.a.set) || {}).name || '') + (prog.have < prog.total ? ' ' + prog.have + '/' + prog.total : ' 已集齊') + '</span>'
      + '<i onclick="ayi2Go(\'dress\')">換裝</i></div>';
  }
  /* 左下角那排：場景與人物都能自己換，摸他要不要出聲也在這裡 */
  function toolHtml() {
    var v = A.tapVoiceOn();
    return '<div class="ayi2-tools">'
      + '<i onclick="ayi2Imp(\'bg\')" title="導入背景">景</i>'
      + '<i onclick="ayi2Imp(\'fig\')" title="導入 TA 的立繪">人</i>'
      + '<i onclick="ayi2Imp(\'avatar\')" title="換你的頭像">像</i>'
      + '<i onclick="ayi2FigEdit()" title="調位置大小">位</i>'
      + '<i class="' + (v ? 'on' : '') + '" onclick="ayi2TapVoice()" title="摸他時要不要出聲">' + (v ? '聲' : '靜') + '</i>'
      + '</div>';
  }
  A.reg('home', {
    html: function () {
      return '<div class="ayi2-top"><div class="ayi2-ava" onclick="ayi2Imp(\'avatar\')" oncontextmenu="ayi2PtsPanel();return false;" ontouchend="ayi2AvaTap(event)">'
        + '<div class="ayi2-ava-in">' + A.avatarHtml() + '</div><span class="badge">' + A.S.points + '</span></div>'
        + '<div class="ayi2-curs">' + A.money() + '</div></div>'
        + '<div class="ayi2-left">' + sideBtn('gacha', IC.gacha, '抽卡') + sideBtn('mate', IC.mate, '陪伴') + sideBtn('shop', IC.shop, '商城') + '<div class="ayi2-side love" onclick="ayi2Lovers()"><i>' + IC.bond + '</i><span>戀人</span></div>' + '</div>'
        + '<div class="ayi2-right">' + sideBtn('closet', IC.closet, '衣櫥') + sideBtn('dress', IC.dress, '換裝') + sideBtn('partner', IC.partner, '伴侶') + sideBtn('bond', IC.bond, '羈絆') + sideBtn('biz', IC.biz, '經營') + sideBtn('settings', IC.gear, '設置') + '</div>'
        + '<div class="ayi2-center" id="ayi2Fig">' + stageHtml() + '</div>'
        + '<div class="ayi2-talk" id="ayi2Talk"></div>'
        + toolHtml()
        + '<div class="ayi2-adventure" onclick="ayi2Go(\'biz\')"><span class="lbl">冒險</span><span class="go">START</span></div>';
    },
    boot: function () { }
  });
  A.refreshFigure = function () { var f = document.getElementById('ayi2Fig'); if (f && A.view === 'home') f.innerHTML = stageHtml(); };

  /* ---------- 导入：背景／立繪／頭像／卡池封面（一律走 AYI2IMP，透明底不會變白底） ---------- */
  var IMP_SPEC = {
    bg: { max: 1100, label: '背景', set: function (d) { A.S.bg = d; }, get: function () { return A.S.bg; }, clear: function () { A.S.bg = null; } },
    fig: { max: 1000, label: 'TA 的立繪', set: function (d) { var c = A.partner(); if (!c) return false; if (!A.S.portrait) A.S.portrait = {}; A.S.portrait[c.id] = d; return true; }, get: function () { return A.figSrc('a'); }, clear: function () { var c = A.partner(); if (c && A.S.portrait) delete A.S.portrait[c.id]; } },
    figU: { max: 1000, label: '你的立繪', set: function (d) { A.S.portraitU = d; }, get: function () { return A.S.portraitU || ''; }, clear: function () { A.S.portraitU = null; } },
    avatar: { max: 360, label: '你的頭像', set: function (d) { A.S.avatar = d; }, get: function () { return A.S.avatar || ''; }, clear: function () { A.S.avatar = null; } },
    lim: { max: 760, label: '限定卡池封面', set: function (d) { A.S.cover.lim = d; }, get: function () { return A.S.cover.lim || ''; }, clear: function () { A.S.cover.lim = null; } },
    nrm: { max: 760, label: '常駐卡池封面', set: function (d) { A.S.cover.nrm = d; }, get: function () { return A.S.cover.nrm || ''; }, clear: function () { A.S.cover.nrm = null; } }
  };
  /* 卡池封面可以掛影片：檔案本體在素材庫（IndexedDB），存檔只記一個 id */
  function vidSlot(pool) {
    return {
      setVid: function (v) { if (!A.S.coverVid) A.S.coverVid = {}; A.S.coverVid[pool] = v || null; },
      getVid: function () { return (A.S.coverVid || {})[pool] || ''; },
      clearVid: function () { if (A.S.coverVid) A.S.coverVid[pool] = null; }
    };
  }
  (function () {
    var k, sp, v;
    for (k in IMP_SPEC) if (Object.prototype.hasOwnProperty.call(IMP_SPEC, k)) {
      sp = IMP_SPEC[k]; sp.kind = k;
      if (k === 'lim' || k === 'nrm') { v = vidSlot(k); sp.setVid = v.setVid; sp.getVid = v.getVid; sp.clearVid = v.clearVid; }
    }
  })();

  /* 除了固定的幾種，還支援 scn:<套ID> —— 每套羈絆場景自己的背景 */
  function impSpec(kind) {
    var sp = IMP_SPEC[kind];
    if (sp) return sp;
    if (typeof kind === 'string' && kind.indexOf('scn:') === 0) {
      var sid = kind.slice(4), st = A.setOf(sid), nm = st ? st.name : '場景';
      return {
        kind: kind, max: 1100, label: nm + ' 的場景背景',
        set: function (d) { if (!A.S.sceneBg) A.S.sceneBg = {}; A.S.sceneBg[sid] = d; },
        get: function () { return A.sceneBgSrc(sid); },
        clear: function () { if (A.S.sceneBg) delete A.S.sceneBg[sid]; }
      };
    }
    return null;
  }
  function impDone(kind) {
    var sp = impSpec(kind); if (!sp) return;
    A.save(); A.toast('已換好' + sp.label);
    if (kind.indexOf('scn:') === 0) { if (typeof window.ayi2SceneRepaint === 'function') window.ayi2SceneRepaint(); return; }
    if (kind === 'fig') { global.ayi2FigEdit(true); return; }
    if (A.view === 'home') A.go('home'); else if (A.view === 'gacha') A.go('gacha'); else A.go(A.view);
  }
  /* 套用在圖片上：走原本那條 set → 重繪 */
  function applyData(kind, d) {
    var sp = impSpec(kind); if (!sp) return;
    if (kind === 'fig' && !A.partner()) { A.toast('先選一位戀人，再傳他的立繪'); global.ayi2Lovers(); return; }
    if (sp.clearVid) sp.clearVid();     /* 換回圖片時，影片封面要一起撤掉，否則看到的還是影片 */
    if (sp.set(d) === false) return;
    impDone(kind);
  }
  /* 套用在影片上：存檔只記素材庫 id，實際播放由抽卡模組那層常駐 <video> 負責 */
  function applyVid(kind, id) {
    var sp = impSpec(kind); if (!sp || !sp.setVid) { A.toast('這個位置只能用圖片'); return; }
    sp.setVid(id); impDone(kind);
  }
  global.ayi2ImpApply = applyData;
  global.ayi2ImpApplyVid = applyVid;
  /* 導入钮一律先開素材庫：庫裡點一下就換好，沒有再「上傳新的」 */
  global.ayi2Imp = function (kind) {
    var sp = impSpec(kind); if (!sp) return;
    var L = global.AYI2LIB;
    if (!L || !L.open) { A.toast('素材庫還沒就緒'); return; }
    L.open(sp);
  };
  global.ayi2ImpClear = function (kind) {
    var sp = impSpec(kind); if (!sp) return;
    sp.clear(); if (sp.clearVid) sp.clearVid(); A.save(); A.toast('已還原' + sp.label);
    if (typeof kind === 'string' && kind.indexOf('scn:') === 0) { if (typeof window.ayi2SceneRepaint === 'function') window.ayi2SceneRepaint(); return; }
    if (A.view === 'home') A.go('home'); else if (A.view === 'gacha') A.go('gacha'); else A.go(A.view);
  };

  /* ---------- 素材庫：設置頁那一格的状态列與清空 ---------- */
  function libNote() {
    var L = global.AYI2LIB, st = L && L.stats ? L.stats() : { n: 0, bytes: 0 };
    if (!L || !L.ok || !L.ok()) return '這個瀏覽器不支援大檔案存放，素材庫只能用圖片。';
    if (!st.n) return '目前庫裡是空的。';
    return '庫裡 ' + st.n + ' 個素材 · 共 ' + (st.bytes / 1048576).toFixed(1) + ' MB。';
  }
  global.ayi2LibClear = function () {
    var L = global.AYI2LIB;
    if (!L || !L.clear) { A.toast('素材庫還沒就緒'); return; }
    if (!L.stats().n) { A.toast('庫裡本來就空的'); return; }
    L.clear().then(function () {
      A.toast('素材庫已清空');
      if (A.view === 'settings') A.go('settings');
    });
  };

  /* ---------- 立繪擺位：整屏所見即所得，拖＝移動，雙指／滑桿＝大小 ---------- */
  global.ayi2FigEdit = function (quiet) {
    if (!A.partner()) { A.toast('先選一位戀人'); global.ayi2Lovers(); return; }
    if (!A.figSrc('a')) { if (!quiet) A.toast('還沒有自訂立繪，先導入一張'); global.ayi2Imp('fig'); return; }
    var root = document.getElementById('ayi2');
    var host = document.querySelector('#ayi2Fig .ayi2-figure');
    var el = host && host.querySelector('.ayi2-figimg');
    if (!root || !host || !el) { A.toast('回首頁才能調位置'); return; }
    var box = A.figBox('a');
    A._ebox = box;
    root.classList.add('editing');
    var bar = document.getElementById('ayi2EdBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'ayi2EdBar'; bar.className = 'ayi2-edbar';
      bar.innerHTML = '<span class="t">拖動擺位</span>'
        + '<input class="ayi2-edsl" id="ayi2EdS" type="range" min="25" max="350" value="' + Math.round(box.s * 100) + '">'
        + '<i onclick="ayi2EdSize(-10)">－</i><i onclick="ayi2EdSize(10)">＋</i>'
        + '<b onclick="ayi2EdReset()">歸位</b>'
        + '<b onclick="ayi2Imp(\'fig\')">換圖</b>'
        + '<b onclick="ayi2ImpClear(\'fig\')">清除</b>'
        + '<b class="ok" onclick="ayi2FigDone()">完成</b>';
      root.appendChild(bar);
    }
    var sl = document.getElementById('ayi2EdS');
    if (sl) sl.oninput = function () { A._ebox.s = (parseInt(this.value, 10) || 100) / 100; paint(); };
    function paint() {
      el.style.left = (A._ebox.x * 100) + '%'; el.style.top = (A._ebox.y * 100) + '%';
      el.style.transform = 'translate(-50%,-50%) scale(' + A._ebox.s + ')';
      var s2 = document.getElementById('ayi2EdS'); if (s2) s2.value = String(Math.round(A._ebox.s * 100));
    }
    A._epaint = paint;
    if (global.AYI2IMP && global.AYI2IMP.drag) {
      global.AYI2IMP.drag(el, host, function () { return A._ebox; }, function (b) { A._ebox = b; paint(); }, function () { A.setFig('a', A._ebox); });
    }
    paint();
    if (!quiet) A.toast('拖一拖、雙指縮放；調好點完成');
  };
  global.ayi2EdSize = function (d) { if (!A._ebox) return; A._ebox.s = Math.min(3.5, Math.max(.25, A._ebox.s + d / 100)); if (A._epaint) A._epaint(); };
  global.ayi2EdReset = function () { if (!A._ebox) return; A._ebox = { x: .5, y: .52, s: 1 }; if (A._epaint) A._epaint(); };
  global.ayi2FigDone = function () {
    var root = document.getElementById('ayi2');
    if (A._ebox) A.setFig('a', A._ebox);
    if (root) root.classList.remove('editing');
    var bar = document.getElementById('ayi2EdBar'); if (bar) bar.remove();
    A._ebox = null; A.toast('立繪位置已保存');
    if (A.view === 'home') A.go('home');
  };

  /* ---------- 摸他要不要出聲 ---------- */
  global.ayi2TapVoice = function () {
    A.S.tapVoice = A.tapVoiceOn() ? '0' : '1';
    if (!A.tapVoiceOn()) A.stopSpeak();
    A.save(); A.toast(A.tapVoiceOn() ? '摸他會出聲（用你 TTS 裝的音色）' : '摸他不出聲，只顯示字幕');
    if (A.view === 'home') A.go('home');
  };

  /* ---------- 戀人：左下那格，直接挑人 ---------- */
  global.ayi2Lovers = function () {
    var cs = A.chars(), h = '<div class="ayi2-sh-hd">戀人<i onclick="ayi2SheetClose()">✕</i></div><div class="ayi2-sh-body">';
    if (!cs.length) h += '<div class="ayi2-life-empty">主機裡還沒有 AI 角色。<br>先回微信頁面建立一個角色，再回來挑。</div>';
    cs.forEach(function (c) {
      if (!c) return;
      var on = A.S.partner === c.id, has = !!(A.S.portrait && A.S.portrait[c.id]);
      h += '<div class="ayi2-love-row' + (on ? ' on' : '') + '" onclick="ayi2LoveSet(\'' + A.esc(c.id) + '\')">'
        + '<span class="av">' + (c.avatar ? '<img src="' + c.avatar + '" alt="">' : A.esc(String(c.remark || c.name || '？').slice(0, 1))) + '</span>'
        + '<span class="mid"><b>' + A.esc(c.remark || c.name || '未命名') + (on ? '<i class="tg">當前</i>' : '') + '</b>'
        + '<em>' + A.esc(String(c.setting || c.bio || '').replace(/\s+/g, ' ').slice(0, 30) || '（沒有設定）') + (has ? ' · 有自訂立繪' : '') + '</em></span></div>';
    });
    h += '<div class="ayi2-life-note">挑完 TA 就常駐在首頁；立繪、語言、解鎖都在「伴侶」那一格。</div></div>';
    A.sheet(h);
  };
  global.ayi2LoveSet = function (id) {
    var c = A.chr(id); if (!c) return;
    A.S.partner = id; A.save(); A.closeSheet();
    A.toast('戀人：' + (c.remark || c.name));
    if (A.view === 'home') A.go('home'); else A.go('home');
  };

  /* ---------- 設置視圖（外殼自帶） ---------- */
  A.reg('settings', {
    html: function () {
      function impCard(kind, title, desc, hint) {
        var sp = IMP_SPEC[kind], cur = sp.get(), vid = sp.getVid ? sp.getVid() : '', m;
        if (vid) {
          m = global.AYI2LIB && AYI2LIB.meta(vid);
          if (m && m.thumb && !cur) cur = m.thumb;
        }
        return '<div class="ayi2-card"><div class="k">' + title + (vid ? '<em class="ayi2-libtag">影片封面</em>' : '') + '</div><div class="d">' + desc + '</div>'
          + '<div class="row"><div class="ayi2-btn sm" onclick="ayi2Imp(\'' + kind + '\')">導入' + hint + '</div>'
          + (cur || vid ? '<div class="ayi2-btn sm ghost" onclick="ayi2ImpClear(\'' + kind + '\')">還原</div>' : '')
          + (cur ? '<div class="ayi2-btn sm ghost" onclick="ayi2FigJump(\'' + kind + '\')">調位置</div>' : '') + '</div>'
          + (cur ? '<img class="ayi2-prev" src="' + cur + '" alt="">' : '') + '</div>';
      }
      var hasP = !!A.partner();
      return '<div class="ayi2-page"><div class="ayi2-hd">設置<small>OTOME SETTINGS</small></div>'
        + '<div class="ayi2-card"><div class="k">主畫面背景</div><div class="d">導一張橫的或豎的圖當場景，系統自動裁滿整屏。</div>'
        + '<div class="row"><div class="ayi2-btn sm" onclick="ayi2Imp(\'bg\')">導入背景</div>'
        + (A.S.bg ? '<div class="ayi2-btn sm ghost" onclick="ayi2ImpClear(\'bg\')">還原</div>' : '') + '</div>'
        + (A.S.bg ? '<img class="ayi2-prev" src="' + A.S.bg + '" alt="">' : '') + '</div>'
        + impCard('fig', 'TA 的立繪（' + (hasP ? A.esc(A.partner().remark || A.partner().name) : '未選戀人') + '）', '透明底 PNG 會保留透明，不會被壓成白底。上傳後主畫面直接顯示這張圖，可以拖位置、雙指縮放。', (hasP ? '立繪' : '立繪'))
        + impCard('figU', '你的立繪', '換裝／衣櫥預覽裡代表你的那張圖；不導就用捏人結果。', '圖')
        + impCard('avatar', '左上角頭像', '主畫面左上角那個圓的是「你」。不導就沿用微信頭像。', '頭像')
        + impCard('lim', '限定卡池封面', '抽卡頁上方那張大海報：圖片或影片都行（影片建議 9:16 直式、10 秒內）。傳過的都進素材庫，下次點一下就換好。', '封面')
        + impCard('nrm', '常駐卡池封面', '常駐池的大海報，跟限定池各換各的，也能各掛一段影片。', '封面')
        + '<div class="ayi2-card"><div class="k">摸他時要不要出聲</div><div class="d">關掉之後，點身體部位只出字幕，不會開口；聲音一律用你在「設置 → TTS 語音」裝的音色（他在檔案裡有自己的音色就先用他的）。</div>'
        + '<div class="row"><div class="ayi2-btn sm' + (A.tapVoiceOn() ? ' gold' : ' ghost') + '" onclick="ayi2TapVoice()">' + (A.tapVoiceOn() ? '目前：會出聲（點此關閉）' : '目前：只出字幕（點此開啟）') + '</div></div></div>'
        + '<div class="ayi2-card"><div class="k">輸出語言</div><div class="d">選定後，TA 的所有台詞、陪伴回覆、互動都用這個語言。</div><div class="row">'
        + A.langs.map(function (l) { return '<div class="ayi2-chip' + (l.id === A.S.lang ? ' on' : '') + '" onclick="ayi2Lang(\'' + l.id + '\')">' + l.name + '</div>'; }).join('') + '</div></div>'
        + '<div class="ayi2-card"><div class="k">積分</div><div class="d">積分不足可以自己去經營賺，也可以直接改。抽卡現在也能直接扣積分，不用先換券。</div>'
        + '<div class="row"><div class="ayi2-btn sm" onclick="ayi2PtsPanel()">打開積分面板</div></div></div>'
        + '<div class="ayi2-card"><div class="k">素材庫</div><div class="d">上傳過的背景、立繪、頭像、封面（含影片）都存在這裡，換的時候點一下就好，不用每次重新翻檔案。影片放在瀏覽器自己的空間（IndexedDB），不會擠爆存檔。</div>'
        + '<div class="row"><div class="ayi2-btn sm ghost" onclick="ayi2LibClear()">清空素材庫</div></div>'
        + '<div class="ayi2-note">' + libNote() + '</div></div>'
        + '<div class="ayi2-card"><div class="k">存檔</div><div class="d">清掉愛愛乙的進度重新開始（不影響微信聊天記錄）。</div>'
        + '<div class="row"><div class="ayi2-btn sm ghost" onclick="ayi2Reset()">重置進度</div></div></div>'
        + '<div class="ayi2-note">抽卡抽到的是「衣服配件」，同一件會同時給到 TA 與你。湊齊一套，羈絆那格就擦得乾淨，能進場景劇情；劇情走完還能接著聊下去。</div></div>';
    }
  });
  global.ayi2FigJump = function (kind) {
    if (kind === 'fig') { A.go('home'); setTimeout(function () { global.ayi2FigEdit(); }, 260); return; }
    A.toast('只有立繪需要調位置');
  };
  global.ayi2Lang = function (id) { A.S.lang = id; A.save(); A.toast('之後 TA 只講：' + A.lang().name); A.go('settings'); };
  global.ayi2Reset = function () { try { DB.set('ayi2', null); } catch (e) { } A.load(); A.toast('已重置'); A.go('home'); };
  global.ayi2AvaTap = function (ev) {
    var t = A._avaT || 0; A._avaT = Date.now();
    if (Date.now() - t > 600) { A._avaHold = setTimeout(function () { }, 0); }
    if (Date.now() - t < 650) { clearTimeout(A._avaL); } else { A._avaL = setTimeout(function () { }, 400); }
  };

  /* ---------- 導航外殼 ---------- */
  var TABS = [['home', '首頁', IC.home], ['partner', '伴侶', IC.partner], ['closet', '衣櫥', IC.closet], ['bond', '羈絆', IC.bond], ['mate', '陪伴', IC.mate]];
  global.ayi2Go = function (v) {
    if (v === 'gift') { A.toast('活動未開放'); return; }
    A.go(v);
  };
  /* 退出：先讓掛在外的常駐層（封面影片）停下來，再回到手機桌面 */
  global.ayi2Exit = function () {
    try { A.closeSheet(); } catch (e) { }
    try { if (typeof A.onView === 'function') A.onView(''); } catch (e) { }
    try { A.stopSpeak(); } catch (e) { }
    try { if (typeof global.home === 'function') { global.home(); return; } } catch (e) { }
    try { if (typeof global.go === 'function') global.go('home'); } catch (e) { }
  };
  global.ayi2Tap = function (p) { A.tapPart(p); };

  A.boot = function () {
    A.ASSETS = global.AYI2_ASSETS || {};
    A.MANIFEST = global.AYI2_MANIFEST || {};
    A.load();
    var root = document.getElementById('ayi2');
    if (!root) return;
    root.innerHTML = '<div class="ayi2-view" id="ayi2View"></div>'
      + '<div class="ayi2-bar">' + TABS.map(function (t) {
        return '<div class="ayi2-tab" data-v="' + t[0] + '" onclick="ayi2Go(\'' + t[0] + '\')"><i>' + t[2] + '</i><span>' + t[1] + '</span></div>';
      }).join('') + '<div class="ayi2-tab out" onclick="ayi2Exit()"><i>' + IC.exit + '</i><span>退出</span></div>' + '</div>'
      + '<div class="ayi2-mask" id="ayi2Mask" onclick="ayi2CloseMask()"><div class="ayi2-sheet" id="ayi2Sheet"></div></div>'
      + '<div class="ayi2-toast" id="ayi2Toast"></div>';
    A.go('home');
  };
  global.ayi2CloseMask = function (e) { if (!e || e.target && e.target.id === 'ayi2Mask') document.getElementById('ayi2Mask').classList.remove('on'); };
  A.sheet = function (html) {
    var m = document.getElementById('ayi2Mask'), s = document.getElementById('ayi2Sheet');
    if (!m || !s) return; s.innerHTML = html; m.classList.add('on');
  };
  A.closeSheet = function () { var m = document.getElementById('ayi2Mask'); if (m) m.classList.remove('on'); };
  global.ayi2SheetClose = function () { A.closeSheet(); };

  /* 積分面板（內核頂欄「＋」呼叫；若 mod_life 已實作則不覆蓋） */
  if (typeof global.ayi2PtsPanel !== 'function') {
    global.ayi2PtsPanel = function () {
      A.sheet('<div class="ayi2-sh-hd">積分與召喚券<i onclick="ayi2SheetClose()">✕</i></div>'
        + '<div class="ayi2-sh-body"><div class="ayi2-big">' + A.S.points + '<small>積分</small></div>'
        + '<div class="ayi2-row3"><div>限定券 <b>' + A.S.tickets.lim + '</b></div><div>普通券 <b>' + A.S.tickets.nrm + '</b></div><div>已抽 <b>' + (A.S.pulls.lim + A.S.pulls.nrm) + '</b> 次</div></div>'
        + '<div class="ayi2-lbl">不耐煩就直接改（測試用）</div>'
        + '<div class="ayi2-prow"><input class="ayi2-inp" id="ayi2PtsInp" type="number" inputmode="numeric" placeholder="自定數值" value="10000">'
        + '<div class="ayi2-btn sm" onclick="ayi2PtsAdd(1000)">+1000</div>'
        + '<div class="ayi2-btn sm" onclick="ayi2PtsAdd(10000)">+1萬</div>'
        + '<div class="ayi2-btn sm gold" onclick="ayi2PtsAdd(0,true)">套用輸入框</div></div>'
        + '<div class="ayi2-prow"><div class="ayi2-btn sm ghost" onclick="ayi2Go(\'biz\');ayi2SheetClose()">去經營賺錢</div>'
        + '<div class="ayi2-btn sm ghost" onclick="ayi2Go(\'gacha\');ayi2SheetClose()">去抽卡</div></div></div>');
    };
    global.ayi2PtsAdd = function (n, useInp) {
      var v = n;
      if (useInp) { var el = document.getElementById('ayi2PtsInp'); v = parseInt((el && el.value) || '0', 10) || 0; }
      if (!v) { A.toast('數值無效'); return; }
      A.addPoints(v, '手動');
      global.ayi2PtsPanel();
    };
  }

  global.ayiBoot = function () { try { A.boot(); } catch (e) { } };
  global.AYI2_SHELL_READY = 1;
})(window);

