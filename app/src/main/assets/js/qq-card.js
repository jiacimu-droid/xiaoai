
/* ============================================================================
 *  CXQQ v2 —— QQ秀氣泡卡
 *  这张卡不再自己画版式：它把 CMP_WIDGETS 里 key='qqshow' 的那份原始码
 *  （YANJUE 的 QQ2006 换装商城，逐字落地、素材已本机化）解码后塞进 iframe srcdoc，
 *  于是聊天气泡里出现的，跟桌面上那个 4×4 组件是同一个东西。
 *  对外仍只暴露一个 window.CXQQ，接口 build/init/initAll/stop/stopAll/fields 不变，
 *  [組件:qq]…[/組件] 协议、letter / iphone 两条路径一律不动。
 * ========================================================================== */
(function (global) {
  'use strict';

  var KEY = 'qqshow';
  var SEQ = 0;
  var LIVE = [];            /* 已挂上的卡片根节点，供 stopAll 回收 */
  var CACHE = '';           /* 解码＋节流后的整份 HTML，全檔只弄一次 */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
    });
  }
  function jesc(o) {        /* 塞進 script 標籤裡的 JSON：小於號一律轉義，防止提前閉合 */
    return JSON.stringify(o == null ? {} : o).replace(/</g, '\\u003c');
  }

  /* ---- 取元件本體：優先走宿主 cmpDecode（帶快取），退回自己解 b64 ---- */
  function raw() {
    try { if (typeof global.cmpDecode === 'function') { var h = global.cmpDecode(KEY); if (h) return h; } } catch (e) {}
    try {
      var W = [];
      try { W = (typeof CMP_WIDGETS !== 'undefined' && CMP_WIDGETS) ? CMP_WIDGETS : []; } catch (e0) {}
      for (var i = 0; i < W.length; i++) {
        if (W[i].key !== KEY) continue;
        var bin = atob(W[i].b64), u = new Uint8Array(bin.length);
        for (var j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
        return new TextDecoder('utf-8').decode(u);
      }
    } catch (e2) {}
    return '';
  }
  function doc(payload) {
    var h = CACHE;
    if (!h) {
      var t = raw();
      if (!t) return '';
      try { if (typeof global.cmpPerf === 'function') t = global.cmpPerf(t); } catch (e) {}
      CACHE = t;
    }
    if (!payload) return CACHE;
    var inj = '<script>window.__QQX_BOOT=' + jesc(payload) + ';<\/script>';
    /* 必須插在 <body> 之後、元件自己的腳本之前：橋在末尾才讀得到這份啟動資料 */
    var out = CACHE.replace(/<body(\s[^>]*)?>/, function (m0) { return m0 + inj; });
    if (out === CACHE) out = CACHE.replace('</body>', function () { return inj + '</body>'; });
    return out;
  }

  /* ---- 讀宿主即時資料（角色／真實聊天記錄），AI 沒填的就地補 ---- */
  function hostChar() { try { var c = (typeof cur !== 'undefined' && cur) ? cur : null; return c || null; } catch (e) { return null; } }
  function hostLog() {
    var c = hostChar(); var out = [];
    try {
      if (!c || !Array.isArray(c.msgs)) return out;
      var me = '我';
      try { if (typeof userProfile !== 'undefined' && userProfile && userProfile.name) me = String(userProfile.name); } catch (e) {}
      var nm = String(c.remark || c.name || '他');
      c.msgs.forEach(function (m) {
        if (!m) return;
        if (m.type && m.type !== 'text') return;
        var t = String(m.content == null ? '' : m.content);
        t = t.replace(/\[組件[\s\S]*?\[\/組件\]/g, ' ').replace(/\s+/g, ' ').trim();
        if (!t) return;
        var tm = '';
        try {
          var s = String(m.time || '');
          if (/^\d{1,2}:\d{2}/.test(s)) tm = s.slice(0, 5);
          else if (s) { var d = new Date(s); if (!isNaN(d)) tm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
        } catch (e2) {}
        out.push({ me: m.role === 'u', who: m.role === 'u' ? me : nm, text: t.slice(0, 120), time: tm });
      });
    } catch (e3) {}
    return out.slice(-8);
  }

  var BG_OK = ['透明无底', '舞台背景01', '舞台背景02', '舞台背景03', '舞台背景04', '舞台背景05', '舞台背景06',
    '舞台背景07', '舞台背景08', '舞台背景09', '舞台背景10', '舞台背景11', '舞台背景12'];
  var WEAR_OK = ['碧波短袄', '晴岚罗裙', '仙姿飘逸', '暗香短袖', '清雅轻纱', '墨染风华',
    '灵秀盘云', '紫烟垂髻', '惊鸿梳影', '冷香拂柳', '流云绾髻', '垂丝轻鬟', '踏雪飞仙', '冷月幽华',
    '朱砂花钿', '烟波秋水', '盛世红颜',
    '紫晶坠', '幻蝶链', '赤凰翎', '素心环', '月灵佩', '凌霜簪', '幽夜羽', '金丝络', '流萤结'];
  var FX_OK = ['星芒', '樱花', '粉心', '扫描线'];

  function listOf(v) {
    if (v == null) return [];
    if (Array.isArray(v)) { var o = []; v.forEach(function (x) { o = o.concat(listOf(x)); }); return o; }
    return String(v).split(/[\s,、;；|]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  /* 元件素材名是簡體（原版逐字保留），AI 給的繁體名先折回來再比對 */
  var FOLD = {'墜':'坠','妝':'妆','掃':'扫','櫻':'樱','無':'无','煙':'烟','環':'环','發':'发','盤':'盘','紅':'红','結':'结','絡':'络','絲':'丝','綰':'绾','線':'线','臺':'台','華':'华','螢':'萤','輕':'轻','鈿':'钿','鏈':'链','雲':'云','靈':'灵','顏':'颜','飛':'飞','飾':'饰','驚':'惊','鴻':'鸿'};
  function fold(s) {
    var t = String(s == null ? '' : s), o = '';
    for (var i = 0; i < t.length; i++) o += FOLD[t[i]] || t[i];
    return o;
  }
  function pickName(v, pool) {
    var cands = [String(v == null ? '' : v).trim(), fold(v)];
    for (var i = 0; i < pool.length; i++) {
      for (var j = 0; j < cands.length; j++) if (cands[j] && cands[j] === pool[i]) return pool[i];
    }
    for (var k = 0; k < pool.length; k++) {
      for (var j2 = 0; j2 < cands.length; j2++) if (cands[j2] && cands[j2].indexOf(pool[k]) >= 0) return pool[k];
    }
    return '';
  }

  /** AI 填的 JSON → 元件吃的那份 payload；缺的欄位一律由宿主即時資料補 */
  function norm(d) {
    d = d || {};
    var c = hostChar();
    var p = {}; var hl = [];
    p.title = String(d.title || d.window_title || '').trim();
    p.sig = String(d.sig || d.signature || '').trim();
    p.look = String(d.look || d.outfit_name || d.outfit || '').trim();
    var g = String(d.gender || d.sex || '').trim();
    if (g) p.gender = /男|male/i.test(fold(g)) ? '男' : '女';
    if (d.bg != null) { var b = pickName(d.bg, BG_OK); if (b) p.bg = b; }
    var w = listOf(d.wear || d.parts || d.outfit_parts).map(function (x) { return pickName(x, WEAR_OK); }).filter(Boolean);
    if (w.length) p.wear = w;
    var f = listOf(d.fx || d.fx_on || d.fx_settings);
    if (d.fx && typeof d.fx === 'object' && !Array.isArray(d.fx)) {
      f = [];
      if (d.fx.star) f.push('星芒'); if (d.fx.sakura) f.push('樱花');
      if (d.fx.heart) f.push('粉心'); if (d.fx.crt) f.push('扫描线');
    }
    if (d.fx != null || d.fx_on != null) p.fx = f;
    /* H 批：左欄內容不許 AI 自己編（log／lines／msgs 三個口子全部忽略）；
       要嘛是宿主剛抓到的真實對話，要嘛就是元件裡那份原版固定示例。 */
    hl = hostLog();
    if (hl.length) { p.msgs = hl; p.msgs_src = 'host'; }
    p.user_name = cmpQQMe();
    if (c) { p.name = String(c.remark || c.name || '').trim(); p.persona = String(c.setting || '').trim(); }
    p.outfit_name = p.look;          /* cxHarvest 記回憶時讀這個 */
    return p;
  }

  var CXQQ = {};
  CXQQ.version = '2.0';

  /** 給 AI 看的欄位說明：只列元件真的會吃的東西 */
  CXQQ.fields = [
    { k: 'gender', d: '素體性別，填「女」或「男」。留空就跟著你的人物設定自動判。它同時決定整套素材的尺寸與位置。' },
    { k: 'title', d: '視窗標題列。**留空就好**，系統會自動顯示「与 （你的名字） 聊天中」，不需要你填，也不准照抄別人的名字。' },
    { k: 'sig', d: '個性簽名那行，格式「名字：簽名」，建議 6–22 字。留空會從你的人物設定裡抓一句。' },
    { k: 'look', d: '這套造型的名字（舞臺上方那行），建議 4–16 字，例：紫烟垂髻 · 碧波短袄。' },
    { k: 'bg', d: '背景，只能從這 13 個真名字裡選一個：' + BG_OK.join('、') + '。填錯會退回你現在用的那張。' },
    { k: 'wear', d: '穿戴清單（陣列或逗號字串），只能從下列 26 個真素材裡選——衣服 6：' + WEAR_OK.slice(0, 6).join('、') + '；髮型 8：' + WEAR_OK.slice(6, 14).join('、') + '；妝容 3：' + WEAR_OK.slice(14, 17).join('、') + '；配件 9：' + WEAR_OK.slice(17).join('、') + '。整套的會自動頂掉上衣下裳；髮型與妝容各只能一件，配件可疊。留空＝沿用你衣柜裡已存的造型。' },
    { k: 'fx', d: '千禧古早特效（陣列或逗號字串），可選：' + FX_OK.join('、') + '；填「无」全關。預設只有星芒亮著。' },
    { k: 'chat', d: '左側聊天欄現在純顯示、你改不了：那裡只會有系統放進去的固定示例，或是你們真的聊過的那幾句。所以你不用填，也編不出來；力氣請放在造型（bg／wear／fx／look）與簽名上。' }
  ];

  CXQQ.defaults = { bg: BG_OK[1], wear: [], fx: ['星芒'] };
  CXQQ.pools = { bg: BG_OK, wear: WEAR_OK, fx: FX_OK };

  /** build(data) → 卡殼字串（iframe 由 init 掛，避免把 15 萬字元塞进气泡字串） */
  CXQQ.build = function (data) {
    SEQ += 1;
    var u = '_cq' + SEQ;
    var p = norm(data);
    return '<div class="cx-wrap cx-qq" data-cxqq-uid="' + u + '" data-cxqq-payload="' + esc(jesc(p)) + '">'
      + '<div class="cx-qq-shell"><div class="cx-qq-load">正在打開你的 QQ秀視窗…</div></div>'
      + '<span class="cx-qq-hint">這是真的 QQ秀：可以直接換裝、調特效；點視窗右上「□」放大全螢幕。</span>'
      + '</div>';
  };

  /* ---- iframe 掛載與尺寸（同宿主 cmpFitCalc 的量法） ---- */
  function fit(f) {
    try {
      var d = f.contentDocument || (f.contentWindow && f.contentWindow.document);
      if (!d || !d.body) return;
      var de = d.documentElement, shell = f.parentNode;
      var cw = shell ? shell.clientWidth : 0;
      if (!cw) return;
      de.style.minHeight = '0'; d.body.style.minHeight = '0';
      f.style.width = cw + 'px';
      var sh = 0, k, cc;
      for (k = 0; k < d.body.children.length; k++) {
        cc = d.body.children[k];
        if (cc.tagName === 'STYLE' || cc.tagName === 'SCRIPT') continue;
        sh = Math.max(sh, (cc.offsetTop || 0) + (cc.offsetHeight || 0));
      }
      if (!sh) sh = d.body.scrollHeight || 0;
      if (sh > 40) f.style.height = (sh + 2) + 'px';
      de.style.overflow = 'hidden';
    } catch (e) {}
  }
  function mkframe(host, payload, big) {
    var html = doc(payload || null);
    if (!html) { host.innerHTML = '<div class="cx-qq-load">QQ秀元件還沒裝進本機。</div>'; return null; }
    var f = document.createElement('iframe');
    f.className = 'cx-qq-frame';
    f.setAttribute('frameborder', '0');
    f.setAttribute('scrolling', 'no');
    f.setAttribute('title', 'QQ秀');
    f.name = big ? (KEY + '_full') : (KEY + '_card');
    if (big) { var w = Math.min(460, Math.max(260, (window.innerWidth || 480) - 40)); f.style.width = w + 'px'; }
    host.innerHTML = '';
    host.appendChild(f);
    f.addEventListener('load', function () {
      fit(f); setTimeout(function () { fit(f); }, 260); setTimeout(function () { fit(f); }, 900);
      if (payload) { try { f.contentWindow.postMessage({ key: KEY, type: 'cxqq', data: payload }, '*'); } catch (e) {} }
    });
    f.srcdoc = html;
    return f;
  }

  /* ---- 全螢幕 ---- */
  var FULL = null;
  function closeFull() {
    if (!FULL) return;
    try { document.removeEventListener('keydown', onKey); } catch (e) {}
    if (FULL.parentNode) FULL.parentNode.removeChild(FULL);
    FULL = null;
  }
  function onKey(e) { if (e && (e.key === 'Escape' || e.keyCode === 27)) closeFull(); }
  function openFull(payload) {
    closeFull();
    var ov = document.createElement('div');
    ov.className = 'cx-qq-full';
    var inner = document.createElement('div');
    inner.className = 'cx-qq';
    inner.style.width = '100%';
    inner.style.maxWidth = '460px';
    var box = document.createElement('div');
    box.className = 'cx-qq-shell';
    inner.appendChild(box);
    ov.appendChild(inner);
    var x = document.createElement('div');
    x.className = 'cx-qq-fx-btn'; x.textContent = '×'; x.title = '關閉（Esc）';
    ov.appendChild(x);
    document.body.appendChild(ov);
    FULL = ov;
    mkframe(box, payload, true);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeFull(); });
    x.addEventListener('click', closeFull);
    try { document.addEventListener('keydown', onKey); } catch (e) {}
  }
  CXQQ.openFull = openFull;
  CXQQ.closeFull = closeFull;

  /* ---- 卡內「□」→ 放大；雙擊標題列同效 ---- */
  function bindExpand(f) {
    try {
      var d = f.contentDocument; if (!d) return;
      var btns = d.querySelectorAll('.title-bar .win-btn');
      if (btns[1]) btns[1].addEventListener('click', function (e) {
        e.stopPropagation();
        openFull(JSON.parse(f.parentNode.parentNode.getAttribute('data-cxqq-payload') || '{}'));
      });
      var bar = d.querySelector('.title-bar');
      if (bar) bar.addEventListener('dblclick', function () {
        openFull(JSON.parse(f.parentNode.parentNode.getAttribute('data-cxqq-payload') || '{}'));
      });
    } catch (e) {}
  }

  function mount(root) {
    try {
      var B = (root && root.querySelectorAll) ? root : document;
      var ns = B.querySelectorAll('.cx-qq[data-cxqq-payload]:not([data-cxqq-go])');
      for (var i = 0; i < ns.length; i++) {
        var n = ns[i];
        n.setAttribute('data-cxqq-go', '1');
        var shell = n.querySelector('.cx-qq-shell');
        if (!shell) continue;
        var p = {};
        try { p = JSON.parse(n.getAttribute('data-cxqq-payload') || '{}'); } catch (e) {}
        var f = mkframe(shell, p, false);
        if (!f) continue;
        LIVE.push(n);
        (function (fr) {
          fr.addEventListener('load', function () { bindExpand(fr); setTimeout(function () { fit(fr); }, 1200); });
        })(f);
      }
    } catch (e2) {}
  }

  CXQQ.init = function (root) { mount(root); };
  CXQQ.initAll = function (scope) { mount(scope || document); };
  CXQQ.stop = function (node) {
    try {
      if (!node) return false;
      var ns = node.querySelectorAll ? node.querySelectorAll('.cx-qq') : [];
      for (var i = 0; i < ns.length; i++) {
        var f = ns[i].querySelector('iframe.cx-qq-frame');
        if (f) { try { f.srcdoc = '<!doctype html><body></body>'; } catch (e) {} if (f.parentNode) f.parentNode.removeChild(f); }
        var k = LIVE.indexOf(ns[i]); if (k >= 0) LIVE.splice(k, 1);
      }
      return ns.length > 0;
    } catch (e2) { return false; }
  };
  CXQQ.stopAll = function () {
    closeFull();
    var all = LIVE.slice();
    for (var i = 0; i < all.length; i++) CXQQ.stop(all[i]);
    LIVE.length = 0;
  };
  CXQQ.esc = esc;
  CXQQ.norm = norm;
  CXQQ.util = { esc: esc, fold: fold, pickName: pickName, norm: norm };

  global.CXQQ = CXQQ;

  /* 卡片內 .title-bar 在「氣泡卡模式」會上傳 expand（保險做法，□ 之外再多一條路） */
  if (global.addEventListener) {
    global.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.type !== 'cmp' || d.key !== KEY) return;
      /* 全螢幕裡按「×」：元件上傳 collapse，由這裡關掉浮層（不再把視窗 display:none） */
      if (d.msg === 'collapse') { closeFull(); return; }
      if (d.msg !== 'expand') return;
      var f = null;
      try { f = e.source && e.source.frameElement; } catch (err) {}
      var p = {};
      try {
        var n = f && f.closest ? f.closest('.cx-qq') : null;
        if (n) p = JSON.parse(n.getAttribute('data-cxqq-payload') || '{}');
      } catch (err2) {}
      openFull(p);
    });
  }
})(typeof window !== 'undefined' ? window : this);
