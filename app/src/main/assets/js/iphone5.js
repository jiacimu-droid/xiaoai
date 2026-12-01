/* =============================================================================
 * cx_ip5.js — iPhone5 復古朋友圈 · 可貼進聊天氣泡的「AI 可發卡片」
 * 來源元件：/tmp/suite_ip5.html（design by censy，自 docx 抽取）
 *
 * ★ 這張卡是「AI 自己的手機、AI 自己的朋友圈」：
 *   右下角大頭像＝AI 的頭像、大頭像旁名字＝AI 的名字、鎖屏壁紙與封面＝AI 的桌布。
 *   用戶的頭像是「對方」，只能出現在按讚／留言／別人那則動態上。
 *
 * 只暴露一個全域：window.CXI5
 *   CXI5.fields        [{k,d,priv}]，d 是給 AI 看的繁體說明；priv:1＝宿主專用，不進 prompt
 *   CXI5.build(data)   → '<div class="cx-wrap cx-ip5">…</div>' 字串
 *   CXI5.init(root)    冪等掛載：鎖屏鍵盤／數字鍵解鎖／Home 重新上鎖／離屏暫停
 *   CXI5.TPL           內建模板字串（phone / feed）
 *   CXI5.tpl           執行期覆蓋點（CXI5.tpl > DOM 隱藏容器 > 內建）
 *   CXI5.stop(root)    卸載單一實例（清計時器 + disconnect observer）
 *
 * 整合限制：
 *   - 除 CXI5 外不新增任何 window 全域；不碰瀏覽器儲存；不發任何請求
 *   - 不依賴 id 取元素，一律從 root 往下 querySelector
 *   - 每個實例的 id / url(#) / href(#) 都加唯一後綴（cxUid），多實例不撞
 *   - 模板與輸出零外部網址字串：封面／壁紙／頭像沒給 data:image 直鏈時退回 CSS 漸層＋首字色塊
 * ========================================================================== */
(function (global) {
  'use strict';

  var CARRY = 4;              /* 密碼圓點數，與模板 4 顆 .cen_dot 一致 */
  var DEFAULT_PWD = '1234';
  var DEFAULT_HINT = '請輸入密碼';
  var WRONG_HINT = '密碼錯誤，再試一次';
  var CLAMP_TEXT = 56;        /* 正文超過這個字數自動加 .cen-clamp（4 行後內滾） */
  var CLAMP_CMT = 3;          /* 留言超過這個則數自動限高 110px 內滾 */
  var FRAMES = ['gold', 'sakura', 'neon', 'film', 'star', 'ink', 'candy', 'leaf', 'wave'];
  var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var SEQ = 0;

  /* ---------------------------------------------------------------- 模板 -- */
  /* 根 class 前綴 cen_ 保留；可替換處一律用 <!--SLOT:名稱-->預設<!--/SLOT:名稱--> 包住。 */

  var TPL_PHONE =
`<div class="cen_mini_phone" id="cen_phone_container" data-i5-pwd="1234" tabindex="0" role="group" aria-label="他的 iPhone，輸入四位密碼解鎖">
<div class="cen_home_button" role="button" aria-label="重新上鎖"></div>
<div class="cen_screen_glass">
<div class="cen_status_bar" style="color:#fff;mix-blend-mode:difference"><span><!--SLOT:net_label-->4G<!--/SLOT:net_label--></span><span><!--SLOT:battery_label-->100%<!--/SLOT:battery_label--></span></div>
<div class="cen_lock_visual" id="cen_lock_screen">
<!--SLOT:wall_img--><div class="cen_lock_wall"></div><!--/SLOT:wall_img-->
<div class="cen_lock_time"><!--SLOT:lock_time-->09:05<!--/SLOT:lock_time--></div>
<div class="cen_lock_date"><!--SLOT:lock_date-->11月21日 星期五<!--/SLOT:lock_date--></div>
<div class="cen_lock_hint"><!--SLOT:lock_hint-->請輸入密碼<!--/SLOT:lock_hint--></div>
<div class="cen_dot_group" id="cen_dot_container"><div class="cen_dot"></div><div class="cen_dot"></div><div class="cen_dot"></div><div class="cen_dot"></div></div>
<div class="cen_keypad_visual" id="cen_keypad">
<div class="cen_key" data-val="1"><div class="cen_key_num">1</div><div class="cen_key_char"></div></div>
<div class="cen_key" data-val="2"><div class="cen_key_num">2</div><div class="cen_key_char">ABC</div></div>
<div class="cen_key" data-val="3"><div class="cen_key_num">3</div><div class="cen_key_char">DEF</div></div>
<div class="cen_key" data-val="4"><div class="cen_key_num">4</div><div class="cen_key_char">GHI</div></div>
<div class="cen_key" data-val="5"><div class="cen_key_num">5</div><div class="cen_key_char">JKL</div></div>
<div class="cen_key" data-val="6"><div class="cen_key_num">6</div><div class="cen_key_char">MNO</div></div>
<div class="cen_key" data-val="7"><div class="cen_key_num">7</div><div class="cen_key_char">PQRS</div></div>
<div class="cen_key" data-val="8"><div class="cen_key_num">8</div><div class="cen_key_char">TUV</div></div>
<div class="cen_key" data-val="9"><div class="cen_key_num">9</div><div class="cen_key_char">WXYZ</div></div>
<div></div>
<div class="cen_key" data-val="0"><div class="cen_key_num">0</div><div class="cen_key_char"></div></div>
<div></div>
</div>
</div>
<div class="cen_unlocked_system" id="cen_wechat_app">
<div class="cen_scroll_view">
<div class="cen_wx_header"><span class="icon_back">&#8249;</span><span class="icon_camera" role="img" aria-label="相機"></span></div>
<div class="cen_cover_area">
<!--SLOT:cover_img--><div class="cen_cover_img" role="img" aria-label="朋友圈封面"></div><!--/SLOT:cover_img-->
<div class="cen_user_info"><div class="cen_user_name"><!--SLOT:owner_name-->本人<!--/SLOT:owner_name--></div><!--SLOT:owner_avatar--><div class="cen_user_avatar_wrap"><span class="cen_user_avatar cen_avatar_ph">本</span></div><!--/SLOT:owner_avatar--></div>
</div>
<div class="cen_signature"><!--SLOT:signature-->把日子過成喜歡的樣子。<!--/SLOT:signature--></div>
<div class="cen_feed_list">
<!--SLOT:post_1--><div class="cen_post_item">
<div class="cen_post_avatar"><!--SLOT:post_1_avatar--><span class="cen_avatar_ph">我</span><!--/SLOT:post_1_avatar--></div>
<div class="cen_post_content">
<div class="cen_post_author"><!--SLOT:post_1_author-->本人<!--/SLOT:post_1_author--></div>
<!--SLOT:post_1_text--><div class="cen_post_text">今天的天氣很適合出門走走。</div><!--/SLOT:post_1_text-->
<!--SLOT:post_1_image--><div class="cen_post_images"><div class="cen_mock_img">夕陽下的河堤</div></div><!--/SLOT:post_1_image-->
<div class="cen_post_footer"><div class="cen_post_time"><!--SLOT:post_1_time-->1 小時前<!--/SLOT:post_1_time--><div class="cen_post_loc"><!--SLOT:post_1_location--><!--/SLOT:post_1_location--></div></div>
<details class="cen_action_panel"><summary class="cen_action_btn"></summary><div class="cen_action_menu"><div class="cen_action_item">&#9825; 讚</div><div class="cen_action_item">&#9993; 評論</div></div></details>
</div>
<!--SLOT:post_1_interaction--><div class="cen_interaction_area"><div class="cen_likes">友人乙、友人丙</div><div class="cen_comments"><div class="cen_comment_item"><span class="cen_comment_name">友人乙</span>: 看起來很舒服。</div></div></div><!--/SLOT:post_1_interaction-->
</div>
</div><!--/SLOT:post_1-->
<!--SLOT:post_2--><div class="cen_post_item">
<div class="cen_post_avatar"><!--SLOT:post_2_avatar--><span class="cen_avatar_ph">我</span><!--/SLOT:post_2_avatar--></div>
<div class="cen_post_content">
<div class="cen_post_author"><!--SLOT:post_2_author-->本人<!--/SLOT:post_2_author--></div>
<!--SLOT:post_2_text--><div class="cen_post_text cen-clamp">加班到半夜，走出大樓才發現街燈全熄了。這種時候只想吃一碗熱的。</div><!--/SLOT:post_2_text-->
<!--SLOT:post_2_image--><div class="cen_post_images"><div class="cen_mock_img">深夜的街角</div></div><!--/SLOT:post_2_image-->
<div class="cen_post_footer"><div class="cen_post_time"><!--SLOT:post_2_time-->3 小時前<!--/SLOT:post_2_time--><div class="cen_post_loc"><!--SLOT:post_2_location--><!--/SLOT:post_2_location--></div></div>
<details class="cen_action_panel"><summary class="cen_action_btn"></summary><div class="cen_action_menu"><div class="cen_action_item">&#9825; 讚</div><div class="cen_action_item">&#9993; 評論</div></div></details>
</div>
<!--SLOT:post_2_interaction--><div class="cen_interaction_area cen-clamp"><div class="cen_likes">友人丙、路人丁、同事戊 等 36 人讚好</div><div class="cen_comments"><div class="cen_comment_item"><span class="cen_comment_name">友人丙</span>: 早點睡。</div><div class="cen_comment_item"><span class="cen_comment_name">友人乙</span> 回覆 <span class="cen_comment_name">友人丙</span>: 你先。</div></div></div><!--/SLOT:post_2_interaction-->
</div>
</div><!--/SLOT:post_2-->
<!--SLOT:post_3--><div class="cen_post_item">
<div class="cen_post_avatar"><!--SLOT:post_3_avatar--><span class="cen_avatar_ph">我</span><!--/SLOT:post_3_avatar--></div>
<div class="cen_post_content">
<div class="cen_post_author"><!--SLOT:post_3_author-->本人<!--/SLOT:post_3_author--></div>
<!--SLOT:post_3_text--><div class="cen_post_text">有人在附近嗎？改天一起。</div><!--/SLOT:post_3_text-->
<!--SLOT:post_3_image--><div class="cen_post_images"><div class="cen_mock_img">路過的咖啡廳</div></div><!--/SLOT:post_3_image-->
<div class="cen_post_footer"><div class="cen_post_time"><!--SLOT:post_3_time-->昨天<!--/SLOT:post_3_time--><div class="cen_post_loc"><!--SLOT:post_3_location--><!--/SLOT:post_3_location--></div></div>
<details class="cen_action_panel"><summary class="cen_action_btn"></summary><div class="cen_action_menu"><div class="cen_action_item">&#9825; 讚</div><div class="cen_action_item">&#9993; 評論</div></div></details>
</div>
<!--SLOT:post_3_interaction--><div class="cen_interaction_area"><div class="cen_likes">友人甲</div><div class="cen_comments"><div class="cen_comment_item"><span class="cen_comment_name">友人甲</span>: 稍等。</div></div></div><!--/SLOT:post_3_interaction-->
</div>
</div><!--/SLOT:post_3-->
</div>
</div>
</div>
</div>
</div>`;

  var TPL_FEED =
`<div class="cen_mini_phone cen-mode-feed" data-i5-pwd="1234">
<div class="cen_screen_glass">
<div class="cen_unlocked_system active">
<div class="cen_scroll_view">
<div class="cen_cover_area">
<!--SLOT:cover_img--><div class="cen_cover_img" role="img" aria-label="朋友圈封面"></div><!--/SLOT:cover_img-->
<div class="cen_user_info"><div class="cen_user_name"><!--SLOT:owner_name-->本人<!--/SLOT:owner_name--></div><!--SLOT:owner_avatar--><div class="cen_user_avatar_wrap"><span class="cen_user_avatar cen_avatar_ph">本</span></div><!--/SLOT:owner_avatar--></div>
</div>
<div class="cen_signature"><!--SLOT:signature-->把日子過成喜歡的樣子。<!--/SLOT:signature--></div>
<div class="cen_feed_list">
<!--SLOT:post_1--><div class="cen_post_item">
<div class="cen_post_avatar"><!--SLOT:post_1_avatar--><span class="cen_avatar_ph">我</span><!--/SLOT:post_1_avatar--></div>
<div class="cen_post_content">
<div class="cen_post_author"><!--SLOT:post_1_author-->本人<!--/SLOT:post_1_author--></div>
<!--SLOT:post_1_text--><div class="cen_post_text">今天的天氣很適合出門走走。</div><!--/SLOT:post_1_text-->
<!--SLOT:post_1_image--><div class="cen_post_images"><div class="cen_mock_img">夕陽下的河堤</div></div><!--/SLOT:post_1_image-->
<div class="cen_post_footer"><div class="cen_post_time"><!--SLOT:post_1_time-->1 小時前<!--/SLOT:post_1_time--><div class="cen_post_loc"><!--SLOT:post_1_location--><!--/SLOT:post_1_location--></div></div>
<details class="cen_action_panel"><summary class="cen_action_btn"></summary><div class="cen_action_menu"><div class="cen_action_item">&#9825; 讚</div><div class="cen_action_item">&#9993; 評論</div></div></details>
</div>
<!--SLOT:post_1_interaction--><div class="cen_interaction_area"><div class="cen_likes">友人乙、友人丙</div><div class="cen_comments"><div class="cen_comment_item"><span class="cen_comment_name">友人乙</span>: 看起來很舒服。</div></div></div><!--/SLOT:post_1_interaction-->
</div>
</div><!--/SLOT:post_1-->
<!--SLOT:post_2--><div class="cen_post_item">
<div class="cen_post_avatar"><!--SLOT:post_2_avatar--><span class="cen_avatar_ph">我</span><!--/SLOT:post_2_avatar--></div>
<div class="cen_post_content">
<div class="cen_post_author"><!--SLOT:post_2_author-->本人<!--/SLOT:post_2_author--></div>
<!--SLOT:post_2_text--><div class="cen_post_text cen-clamp">加班到半夜，走出大樓才發現街燈全熄了。這種時候只想吃一碗熱的。</div><!--/SLOT:post_2_text-->
<div class="cen_post_footer"><div class="cen_post_time"><!--SLOT:post_2_time-->3 小時前<!--/SLOT:post_2_time--><div class="cen_post_loc"><!--SLOT:post_2_location--><!--/SLOT:post_2_location--></div></div>
<details class="cen_action_panel"><summary class="cen_action_btn"></summary><div class="cen_action_menu"><div class="cen_action_item">&#9825; 讚</div><div class="cen_action_item">&#9993; 評論</div></div></details>
</div>
<!--SLOT:post_2_interaction--><div class="cen_interaction_area cen-clamp"><div class="cen_likes">友人丙、路人丁、同事戊 等 36 人讚好</div><div class="cen_comments"><div class="cen_comment_item"><span class="cen_comment_name">友人丙</span>: 早點睡。</div><div class="cen_comment_item"><span class="cen_comment_name">友人乙</span> 回覆 <span class="cen_comment_name">友人丙</span>: 你先。</div></div></div><!--/SLOT:post_2_interaction-->
</div>
</div><!--/SLOT:post_2-->
</div>
</div>
</div>
</div>
</div>`;

  /* ------------------------------------------------------------ 工具函式 -- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* id / url(#) / href(#) 唯一化：同一頁多個實例必做 */
  function cxUid(html) {
    SEQ++;
    var s = '_x' + SEQ;
    return String(html)
      .replace(/ id="([A-Za-z0-9_\-]+)"/g, function (m, id) { return ' id="' + id + s + '"'; })
      .replace(/url\(#([A-Za-z0-9_\-]+)\)/g, function (m, id) { return 'url(#' + id + s + ')'; })
      .replace(/(xlink:)?href="#([A-Za-z0-9_\-]+)"/g, function (m, p, id) { return (p || 'href') + '="#' + id + s + '"'; });
  }

  function slotRe(k) {
    return new RegExp('<!--SLOT:' + k + '-->[\\s\\S]*?<!--/SLOT:' + k + '-->');
  }

  /* 填槽：字串 escape；{__html:…} 原樣插入（值在本檔內已 escape）；未給／空值 → 保留預設。
     注意：post_N 是外層整塊槽，裡面還包著 post_N_author 等內層槽，所以外層標記必須先拆掉，
     否則非貪婪的那段比對會整塊跳過內層（見 build 內的 unwrap 步驟）。 */
  function fill(html, map) {
    return String(html).replace(/<!--SLOT:([A-Za-z0-9_]+)-->([\s\S]*?)<!--\/SLOT:\1-->/g,
      function (m, k, def) {
        var v = map[k];
        if (v == null || v === false || v === '') return def;
        if (typeof v === 'object' && v.__html != null) return v.__html;
        return esc(substUser(v, map));
      });
  }

  function dropSlot(html, k) { return String(html).replace(slotRe(k), ''); }

  /* 只拆外層標記、留內容，讓內層槽能被 fill 掃到 */
  function unwrapSlot(html, k) {
    return String(html).split('<!--SLOT:' + k + '-->').join('')
      .split('<!--/SLOT:' + k + '-->').join('');
  }

  /* 正文佔位：{{me}}＝手機主人（AI 自己）、{{user}}＝對方（用戶）。
     新說法是 {{me}}＝你、{{user}}＝對方；human_name 沒給時退回「你」，不會漏成空字串。 */
  function substUser(v, map) {
    var me = (map && map.owner_name != null) ? String(map.owner_name) : '';
    var hu = (map && map.human_name != null) ? String(map.human_name) : '';
    return String(v)
      .replace(/\{\{\s*(me|i|owner|user_name)\s*\}\}/g, me || '本人')
      .replace(/\{\{\s*user\s*\}\}/g, hu || '你');
  }

  function isDataUrl(s) {
    return typeof s === 'string' && /^data:image\/[a-z0-9.+-]+(;base64)?,/i.test(s.trim());
  }

  /* 宿主傳進來的 CSS 背景值（漸層）：白名單字元、擋 url() 與 expression，最長 180 字 */
  function safeBg(v) {
    v = String(v == null ? '' : v).trim();
    if (!v || v.length > 180) return '';
    if (!/^[A-Za-z0-9#(),.%\-: ]+$/.test(v)) return '';
    if (/url\s*\(/i.test(v) || /expression/i.test(v) || /import/i.test(v)) return '';
    return v;
  }

  /* 頭像框只認宿主 AV_FRAMES 那九種，其它一律當無框 */
  function safeFrame(v) {
    v = String(v == null ? '' : v).replace(/^\s*\.?af-?/i, '').trim().toLowerCase();
    for (var i = 0; i < FRAMES.length; i++) if (FRAMES[i] === v) return ' af-' + v;
    return '';
  }

  /* 名字首字（支援 surrogate pair），當頭像色塊用 */
  function firstChar(s, fb) {
    s = String(s == null ? '' : s).replace(/^[\s@]+/, '');
    if (!s) return fb || '友';
    if (s.codePointAt && String.fromCodePoint) return String.fromCodePoint(s.codePointAt(0));
    return s.charAt(0) || fb || '友';
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* 鎖屏時間／日期一律取渲染當下，AI 沒填就不會演出假時間 */
  function nowTime() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function nowDate() {
    var d = new Date();
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEK[d.getDay()];
  }

  function toList(v) {
    if (v == null || v === false || String(v).trim() === '') return null;
    if (Array.isArray(v)) return v;
    return String(v).split(/[;,；，、\n]+/);
  }

  /* 留言：["名字: 內容"] 或 [{name,text}] 或 [{a,b,text}]（a 回覆 b）→ .cen_comment_item 清單 */
  function commentsHtml(list) {
    if (!list || !list.length) return '';
    var out = '';
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c == null || c === '') continue;
      if (typeof c === 'string') {
        var p = c.split(/[:：][ \t]*/);
        out += (p.length > 1 && p[0])
          ? '<div class="cen_comment_item"><span class="cen_comment_name">' + esc(p[0]) +
            '</span>: ' + esc(p.slice(1).join(': ')) + '</div>'
          : '<div class="cen_comment_item">' + esc(c) + '</div>';
        continue;
      }
      var body = c.text != null ? c.text : (c.content != null ? c.content : '');
      if (c.a && c.b) {
        out += '<div class="cen_comment_item"><span class="cen_comment_name">' + esc(c.a) +
          '</span> 回覆 <span class="cen_comment_name">' + esc(c.b) + '</span>: ' + esc(body) + '</div>';
      } else {
        out += '<div class="cen_comment_item"><span class="cen_comment_name">' +
          esc(c.name != null ? c.name : (c.who != null ? c.who : '')) + '</span>: ' + esc(body) + '</div>';
      }
    }
    return out;
  }

  /* --------------------------------------------------------------- 欄位說明 -- */
  /* priv:1 ＝ 宿主專用（頭像、壁紙、密碼、形態一律由系統蓋掉），不會出現在給 AI 的 prompt。 */

  var FIELDS = [
    { k: 'mode', priv: 1, d: '形態：phone＝整臺手機（鎖屏＋朋友圈）；feed＝純朋友圈卡。由系統決定，AI 不用填。' },
    { k: 'pwd', priv: 1, d: '解鎖碼，4 位數字。由使用者在「卡片設置」裡保管，AI 填了也不會生效。' },
    { k: 'unlocked', priv: 1, d: 'true＝起手就解鎖。由系統的鎖屏開關決定，AI 填了也不會生效。' },
    { k: 'wall_img', priv: 1, d: '鎖屏壁紙（dataURL），由系統自動沿用這位 AI 的手機桌布。' },
    { k: 'wall_bg', priv: 1, d: '鎖屏壁紙的 CSS 漸層（沒有桌布圖時用），由系統依 AI 自動產生。' },
    { k: 'cover_bg', priv: 1, d: '朋友圈封面的 CSS 漸層，由系統沿用壁紙。' },
    { k: 'owner_frame', priv: 1, d: '大頭像的頭像框（af-gold／af-sakura…），由系統沿用 AI 的頭像框。' },
    { k: 'human_name', priv: 1, d: '聊天對方的稱呼，由系統填入。' },
    { k: 'net_label', d: '狀態欄左側網路字樣，2～4 字，例：4G／5G／Wi-Fi。留空＝4G。' },
    { k: 'battery_label', d: '狀態欄右側電量，4 字內，例：87%。留空＝100%。' },
    { k: 'lock_time', d: '鎖屏大時間，格式 HH:MM。建議留空，會自動顯示這一刻的真實時間。' },
    { k: 'lock_date', d: '鎖屏日期行。建議留空，會自動顯示今天的日期與星期。' },
    { k: 'lock_hint', d: '鎖屏提示語，4～8 字，例：請輸入密碼／你的密碼是生日。留空用預設。' },
    { k: 'owner_name', d: '這臺手機的主人＝你自己（AI 本人）。會顯示在朋友圈右下角大頭像旁。留空即可，系統會自動用你的名字；千萬不要填用戶的名字。' },
    { k: 'owner_avatar', priv: 1, d: '你自己的頭像，同時也是右下角那顆大頭像；由系統自動沿用，不是用戶的頭像。' },
    { k: 'cover_img', priv: 1, d: '朋友圈頂部封面，由系統沿用你的手機壁紙（dataURL）。' },
    { k: 'signature', d: '你自己的簽名檔，10～20 字，用你的口吻寫你此刻的狀態，例：深夜還在線上，有事明天說。' },
    { k: 'post_count', d: '要顯示幾則「你自己」的動態：phone 1～3、feed 1～2；未給則用範本預設。' },
    { k: 'post_1_author', d: '第 1 則發文者。這是你的朋友圈，留空＝你自己；只有要讓別的角色出場時才填對方的名字。' },
    { k: 'post_1_text', d: '第 1 則內文，12～40 字（約 3 行內）。用你的第一人稱寫你自己的一天——你吃了什麼、你在幹嘛、你的心情。不要轉述用戶說了什麼、不要寫成用戶的動態。可寫 {{me}} 指你、{{user}} 指對方。' },
    { k: 'post_1_avatar', d: '第 1 則頭像：留空自動處理（是你就用你的頭像）。' },
    { k: 'post_1_image', d: '第 1 則配圖：data:image 直鏈，或一句 8～24 字的畫外描述（例：陽台上那盆快乾死的薄荷）；留空＝不顯示配圖。' },
    { k: 'post_1_time', d: '第 1 則時間戳，6 字以內，例：2 小時前／昨天。' },
    { k: 'post_1_location', d: '第 1 則定位，8 字以內，例：巷口那家店；留空＝不顯示。' },
    { k: 'post_1_likes', d: '第 1 則幫你按讚的名單，2～6 個名字（逗號或陣列）；按讚的是你列表上的其他人，可以用用戶的暱稱。' },
    { k: 'post_1_comments', d: '第 1 則留言 2～3 條：["名字: 內容"] 或 [{a,b,text}]；是別人留言給你，不是你自己在講話。按讚與留言都留空＝不顯示該區。' },
    { k: 'post_2_author', d: '第 2 則發文者；留空＝你自己。' },
    { k: 'post_2_text', d: '第 2 則內文，12～60 字；同樣是你自己的口吻，超過約 4 行自動限高內滾。' },
    { k: 'post_2_avatar', d: '第 2 則頭像：留空自動處理。' },
    { k: 'post_2_image', d: '第 2 則配圖：data:image 或一句文字描述；留空＝不顯示配圖。' },
    { k: 'post_2_time', d: '第 2 則時間戳，6 字以內。' },
    { k: 'post_2_location', d: '第 2 則定位，8 字以內；留空＝不顯示。' },
    { k: 'post_2_likes', d: '第 2 則按讚名單，2～6 個名字。' },
    { k: 'post_2_comments', d: '第 2 則留言 2～4 條，格式同第 1 則（超過 3 條自動限高 110px）。' },
    { k: 'post_3_author', d: '第 3 則發文者（僅 phone 範本有第 3 則）；留空＝你自己。' },
    { k: 'post_3_text', d: '第 3 則內文，12～40 字。' },
    { k: 'post_3_avatar', d: '第 3 則頭像：留空自動處理。' },
    { k: 'post_3_image', d: '第 3 則配圖：data:image 或一句文字描述。' },
    { k: 'post_3_time', d: '第 3 則時間戳，6 字以內。' },
    { k: 'post_3_location', d: '第 3 則定位，8 字以內。' },
    { k: 'post_3_likes', d: '第 3 則按讚名單。' },
    { k: 'post_3_comments', d: '第 3 則留言 1～2 條。' }
  ];

  /* 範本裡實際存在的 post 序號（phone 1～3、feed 1～2） */
  function postSlots(tpl) {
    var out = [];
    for (var i = 1; i <= 9; i++) {
      if (tpl.indexOf('<!--SLOT:post_' + i + '-->') < 0) break;
      out.push(i);
    }
    return out;
  }

  /* --------------------------------------------------------------- build() -- */

  /* v1201：朋友圈不該只有一兩則——把最後一個 post 區塊複製出更多槽位，宿主才塞得下別人的動態 */
  function expandSlots(t, want) {
    var html = String(t || ''), guard = 0;
    while (guard++ < 12) {
      var idx = postSlots(html);
      if (!idx.length || idx.length >= want) break;
      var last = idx[idx.length - 1];
      var openM = '<!--SLOT:post_' + last + '-->', closeM = '<!--/SLOT:post_' + last + '-->';
      var a = html.indexOf(openM), b = html.indexOf(closeM);
      if (a < 0 || b < a) break;
      var nxt = last + 1;
      if (nxt > 9) break;
      var block = html.slice(a, b + closeM.length).split('post_' + last).join('post_' + nxt);
      html = html.slice(0, b + closeM.length) + block + html.slice(b + closeM.length);
    }
    return html;
  }
  function tplFor(kind) {
    var t = API.tpl && API.tpl[kind];
    if (typeof t === 'string' && t.indexOf('cen_mini_phone') >= 0) return t;
    try {
      var n = (global.document && global.document.querySelector)
        ? global.document.querySelector('[data-cx-ip5-tpl="' + kind + '"]') : null;
      if (n && n.innerHTML.indexOf('cen_mini_phone') >= 0) return n.innerHTML;
    } catch (e) { /* 非 DOM 環境 */ }
    return kind === 'feed' ? TPL_FEED : TPL_PHONE;
  }

  function build(data) {
    data = data || {};
    var src = (data.f && typeof data.f === 'object' && !Array.isArray(data.f)) ? data.f : data;
    var kind = (data.mode || src.mode) === 'feed' ? 'feed' : 'phone';
    var tpl = tplFor(kind);
    tpl = expandSlots(tpl, kind === 'feed' ? 4 : 6);
    var idx = postSlots(tpl);
    var map = {}, i, k;

    for (i = 0; i < FIELDS.length; i++) {
      k = FIELDS[i].k;
      if (src[k] !== undefined) map[k] = src[k];
    }
    /* 宿主補的別人動態可能寫到 post_4~9，而欄位表只列到 post_3：這裡照單收，否則整塊被丟掉 */
    var _xk = Object.keys(src);
    for (i = 0; i < _xk.length; i++) {
      k = _xk[i];
      if (map[k] === undefined && /^post_[1-9]_(author|text|avatar|image|time|location|likes|comments)$/.test(k)) map[k] = src[k];
    }
    /* 舊欄位別名：user_name / user_avatar 過去被 AI 讀成「用戶」，一律併入 owner_* */
    if (map.owner_name == null && src.user_name !== undefined) {
      var legacy = String(src.user_name).trim();
      /* 舊卡常把 user_name 填成用戶的名字；跟 human_name 撞車時一律當沒填，交回宿主補 */
      map.owner_name = (map.human_name != null && legacy === String(map.human_name).trim()) ? '' : legacy;
    }
    if (map.owner_avatar == null && src.user_avatar !== undefined) map.owner_avatar = src.user_avatar;
    if (map.owner_name == null) map.owner_name = '';
    var owner = String(map.owner_name == null ? '' : map.owner_name).trim();
    map.owner_name = owner;

    /* ---- 鎖屏時間／日期：AI 沒給就用現在的時間，不會演出定在 09:05 的手機 ---- */
    if (kind === 'phone') {
      var ht = map.lock_time == null ? '' : String(map.lock_time).trim();
      map.lock_time = /^\d{1,2}[:：.]\d{2}$/.test(ht) ? ht.replace('：', ':').replace('.', ':') : nowTime();
      var hd = map.lock_date == null ? '' : String(map.lock_date).trim();
      map.lock_date = hd || nowDate();
      map.lock_hint = (map.lock_hint == null || !String(map.lock_hint).trim()) ? DEFAULT_HINT : String(map.lock_hint).trim();
    }

    /* ---- posts 陣列 → post_N_* 欄位（捷徑；欄位同名時以陣列為準） ---- */
    var posts = data.posts || src.posts;
    if (Array.isArray(posts)) {
      var cnt = Math.min(posts.length, idx.length);
      if (map.post_count == null) map.post_count = cnt;
      for (i = 0; i < cnt; i++) {
        var p = posts[i] || {}, j = i + 1;
        var set = function (f, v) { if (v !== undefined) map['post_' + j + '_' + f] = v; };
        set('author', p.author != null ? p.author : p.name);
        set('text', p.text != null ? p.text : p.content);
        set('time', p.time != null ? p.time : p.when);
        set('location', p.location != null ? p.location : p.loc);
        set('image', p.image != null ? p.image : p.photo);
        set('avatar', p.avatar);
        set('likes', p.likes);
        set('comments', p.comments);
      }
    }

    var want = map.post_count != null ? parseInt(map.post_count, 10) : idx.length;
    if (!(want >= 1)) want = 1;
    if (want > idx.length) want = idx.length;
    var kept = idx.slice(0, want), html = tpl;

    /* ---- 動態數量：不要的 post_N 整塊移除；留下的先把外層標記拆掉（否則內層槽填不到） ---- */
    for (i = want; i < idx.length; i++) html = dropSlot(html, 'post_' + idx[i]);
    for (i = 0; i < kept.length; i++) html = unwrapSlot(html, 'post_' + kept[i]);

    /* ---- 大頭像＝AI 自己的頭像：有 dataURL 才用真圖，否則首字色塊；頭像框由宿主給 ---- */
    var ownerSrc = isDataUrl(map.owner_avatar) ? String(map.owner_avatar).trim() : '';
    var ownerCls = 'cen_user_avatar' + (ownerSrc ? '' : ' cen_avatar_ph');
    var ownerInner = ownerSrc
      ? '<img class="' + ownerCls + '" src="' + esc(ownerSrc) + '" alt="">'
      : '<span class="' + ownerCls + '">' +
        esc(firstChar(typeof map.owner_avatar === 'string' ? map.owner_avatar : owner, firstChar(owner, '本'))) + '</span>';
    map.owner_avatar = { __html: '<div class="cen_user_avatar_wrap' + safeFrame(map.owner_frame) + '">' + ownerInner + '</div>' };
    map.owner_frame = null;

    /* ---- 封面：dataURL 優先，其次宿主給的漸層字串，最後內建漸層 ---- */
    if (isDataUrl(map.cover_img)) {
      map.cover_img = { __html: '<img class="cen_cover_img" src="' + esc(String(map.cover_img).trim()) + '" alt="">' };
    } else {
      var cbg = safeBg(map.cover_bg) || safeBg(map.wall_bg);
      map.cover_img = cbg
        ? { __html: '<div class="cen_cover_img" role="img" aria-label="朋友圈封面" style="background:' + esc(cbg) + ';background-size:cover;background-position:center"></div>' }
        : null;
      map.cover_bg = null;
    }

    /* ---- 鎖屏壁紙：同上，圖 > 漸層 > 內建 ---- */
    if (kind === 'phone') {
      if (isDataUrl(map.wall_img)) {
        map.wall_img = { __html: '<img class="cen_lock_wall" src="' + esc(String(map.wall_img).trim()) + '" alt="">' +
          '<div class="cen_lock_scrim"></div>' };
      } else {
        var wbg = safeBg(map.wall_bg);
        map.wall_img = wbg
          ? { __html: '<div class="cen_lock_wall" style="background:' + esc(wbg) + ';background-size:cover;background-position:center"></div>' }
          : null;
      }
      map.wall_bg = null;
    } else { map.wall_img = null; }

    /* ---- 每則動態：正文／頭像／配圖／按讚留言，都要產出原樣 HTML ---- */
    for (i = 0; i < kept.length; i++) {
      var n2 = kept[i], pre = 'post_' + n2 + '_';
      var author = map[pre + 'author'];
      /* 沒填發文者＝你自己發的（這張卡是 AI 的手機，不是用戶的朋友圈截圖） */
      if (author == null || String(author).trim() === '') author = owner || '';
      else author = String(author).trim();
      var isMe = !!owner && !!author && author === owner;

      var av = map[pre + 'avatar'];
      if ((av == null || String(av).trim() === '') && isMe) av = ownerSrc || owner;
      map[pre + 'avatar'] = { __html: isDataUrl(av)
        ? '<img src="' + esc(String(av).trim()) + '" alt="">'
        : '<span class="cen_avatar_ph">' + esc(firstChar(typeof av === 'string' ? av : author, firstChar(author, '我'))) + '</span>' };

      if (author) map[pre + 'author'] = author;

      var tx = map[pre + 'text'];
      if (tx != null && tx !== false && String(tx) !== '') {
        map[pre + 'text'] = { __html: '<div class="cen_post_text' +
          (String(tx).length > CLAMP_TEXT ? ' cen-clamp' : '') + '">' +
          esc(substUser(tx, map)).replace(/\r?\n/g, '<br>') + '</div>' };
      }

      var im = map[pre + 'image'];
      if (im == null || im === false || String(im).trim() === '') {
        html = dropSlot(html, pre + 'image');       /* 沒給配圖 → 整塊拿掉 */
        map[pre + 'image'] = null;
      } else if (isDataUrl(im)) {
        map[pre + 'image'] = { __html: '<div class="cen_post_images"><img class="cen_mock_img" src="' +
          esc(String(im).trim()) + '" alt=""></div>' };
      } else {
        map[pre + 'image'] = { __html: '<div class="cen_post_images"><div class="cen_mock_img">' +
          esc(substUser(im, map)).replace(/\r?\n/g, '<br>') + '</div></div>' };
      }

      var loc = map[pre + 'location'];
      if (loc == null || String(loc).trim() === '') html = dropSlot(html, pre + 'location');

      var lk = toList(map[pre + 'likes']);
      var cm = map[pre + 'comments'];
      var cmList = Array.isArray(cm) ? cm
        : (cm == null || cm === false || String(cm).trim() === '' ? null : [String(cm)]);
      var lkTxt = lk ? lk.map(function (x) { return x == null ? '' : String(x).trim(); })
        .filter(Boolean).map(esc).join('、') : '';
      var cmHtml = cmList ? commentsHtml(cmList) : '';
      if (!lkTxt && !cmHtml) {
        html = dropSlot(html, pre + 'interaction');  /* 無按讚也無留言 → 整塊拿掉 */
        map[pre + 'interaction'] = null;
      } else {
        map[pre + 'interaction'] = { __html: '<div class="cen_interaction_area' +
          (cmList && cmList.length > CLAMP_CMT ? ' cen-clamp' : '') + '">' +
          (lkTxt ? '<div class="cen_likes">' + lkTxt + '</div>' : '') +
          (cmHtml ? '<div class="cen_comments">' + cmHtml + '</div>' : '') + '</div>' };
      }
    }

    /* ---- 一次填齊：文字欄 escape、結構化欄原樣插入 ---- */
    html = fill(html, map);

    /* ---- 解鎖碼／起手解鎖狀態寫進根元素 ---- */
    var pwd = String(map.pwd != null ? map.pwd : DEFAULT_PWD).replace(/[^0-9]/g, '').slice(0, CARRY);
    if (pwd.length !== CARRY) pwd = DEFAULT_PWD;
    html = html.replace(/data-i5-pwd="[^"]*"/, 'data-i5-pwd="' + pwd + '"');
    var op = data.unlocked != null ? data.unlocked : map.unlocked;
    if (op === true || op === 'true' || op === 1) {
      html = html.replace(/<div class="(cen_mini_phone[^"]*)"/, '<div class="$1" data-cx-unlocked="1"');
    }

    return '<div class="cx-wrap cx-ip5" data-cx-ip5="' + kind + '">' + cxUid(html) + '</div>';
  }

  /* ---------------------------------------------------------------- init() -- */

  function reducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function init(root, options) {
    if (!root) return null;
    if (root.__cxi5) return root.__cxi5;                    /* 冪等：同一 root 只掛一次 */
    var phone = (root.classList && root.classList.contains('cen_mini_phone')) ? root
      : (root.querySelector ? root.querySelector('.cen_mini_phone') : null);
    if (!phone) return null;
    if (phone.__cxi5) { root.__cxi5 = phone.__cxi5; return phone.__cxi5; }
    options = options || {};

    var doc = global.document;
    var keypad = phone.querySelector('.cen_keypad_visual');
    var dotsBox = phone.querySelector('.cen_dot_group');
    var lockEl = phone.querySelector('.cen_lock_visual');
    var hintEl = phone.querySelector('.cen_lock_hint');
    var appEl = phone.querySelector('.cen_unlocked_system');
    var homeBtn = phone.querySelector('.cen_home_button');
    var view = phone.querySelector('.cen_scroll_view');

    var pwd = String(options.password || phone.getAttribute('data-i5-pwd') || DEFAULT_PWD)
      .replace(/[^0-9]/g, '').slice(0, CARRY);
    if (pwd.length !== CARRY) pwd = DEFAULT_PWD;
    var hintTxt = hintEl ? hintEl.textContent : DEFAULT_HINT;

    var dots = dotsBox ? Array.prototype.slice.call(dotsBox.querySelectorAll('.cen_dot')) : [];
    var buffer = '', busy = false, unlocked = false, timers = [], io = null, watch = 0, ctl;

    function alive() {
      try { return !!(doc && doc.body && doc.body.contains(root)); } catch (e) { return true; }
    }
    function destroy() {
      for (var t = 0; t < timers.length; t++) global.clearTimeout(timers[t]);
      timers = [];
      stopWatch();
      if (io) { try { io.disconnect(); } catch (e) { } io = null; }
      if (root.__cxi5) root.__cxi5 = null;
      if (phone.__cxi5) phone.__cxi5 = null;
    }
    /* 備援巡守：IntersectionObserver 只在「可見狀態改變」時送訊息，元素被移除時不一定會再送，
       所以另外用一支低頻巡守確保 root removed 之後計時器與觀察者一定被清掉；
       destroy() 會連帶停掉自己，不會殘留。 */
    function stopWatch() { if (watch) { global.clearInterval(watch); watch = 0; } }
    function startWatch() {
      if (watch) return;
      watch = global.setInterval(function () {
        if (!alive()) destroy();
      }, 400);
    }
    /* 計時一律先確認 root 還在文件裡；root 被移除 → 計時器自動清乾淨 */
    function later(fn, ms) {
      timers.push(global.setTimeout(function () {
        if (!alive()) { destroy(); return; }
        try { fn(); } catch (e) { }
      }, ms));
      startWatch();
    }

    function renderDots() {
      for (var i = 0; i < dots.length; i++) {
        if (i < buffer.length) dots[i].classList.add('filled');
        else dots[i].classList.remove('filled');
      }
    }
    function setHint(t, err) {
      if (!hintEl) return;
      hintEl.textContent = t;
      if (hintEl.classList) hintEl.classList[err ? 'add' : 'remove']('cen-err');
    }

    function unlock(silent) {
      if (unlocked || !lockEl || !appEl) return;
      unlocked = true;
      buffer = ''; busy = false; renderDots(); setHint(hintTxt, false);
      lockEl.style.opacity = '0';
      lockEl.style.pointerEvents = 'none';
      lockEl.setAttribute('aria-hidden', 'true');
      appEl.classList.add('active');
      appEl.setAttribute('aria-hidden', 'false');
      if (view) { try { view.scrollTop = 0; } catch (e) { } }
      if (!silent && typeof options.onUnlock === 'function') { try { options.onUnlock(root); } catch (e) { } }
    }

    function lock() {
      if (!lockEl || !appEl) return;
      unlocked = false; buffer = ''; busy = false;
      renderDots(); setHint(hintTxt, false);
      lockEl.style.opacity = '';
      lockEl.style.pointerEvents = '';
      lockEl.removeAttribute('aria-hidden');
      appEl.classList.remove('active');
      appEl.setAttribute('aria-hidden', 'true');
      if (view) { try { view.scrollTop = 0; } catch (e) { } }
      if (typeof options.onLock === 'function') { try { options.onLock(root); } catch (e) { } }
    }

    function shake() {
      if (!dotsBox) { buffer = ''; busy = false; renderDots(); return; }
      setHint(WRONG_HINT, true);
      dotsBox.classList.remove('cen_shake_error');
      void dotsBox.offsetWidth;                            /* 強制重排以重觸動畫 */
      if (!reducedMotion()) dotsBox.classList.add('cen_shake_error');
      later(function () {
        buffer = ''; busy = false; renderDots(); setHint(hintTxt, false);
      }, reducedMotion() ? 16 : 520);
    }

    /* 按一位數字：滑鼠點圓鈕與鍵盤敲數字共用同一條路 */
    function press(val) {
      if (busy || unlocked || !val) return;
      if (buffer.length < CARRY) { buffer += val; renderDots(); }
      if (buffer.length === CARRY) {
        busy = true;
        later(function () { if (buffer === pwd) unlock(); else shake(); }, reducedMotion() ? 16 : 150);
      }
    }

    if (keypad) {
      keypad.addEventListener('click', function (e) {
        var key = e.target && e.target.closest ? e.target.closest('.cen_key') : null;
        if (!key) return;
        press(key.getAttribute('data-val'));
      }, false);
    }
    /* 手機本體拿到焦點時，可以直接用鍵盤打四位密碼解鎖、Backspace 退格 */
    phone.addEventListener('keydown', function (e) {
      if (unlocked || busy) return;
      var k = e.key;
      if (k >= '0' && k <= '9') { press(k); e.preventDefault(); }
      else if (k === 'Backspace') { buffer = buffer.slice(0, -1); renderDots(); e.preventDefault(); }
    }, false);
    if (homeBtn) {
      homeBtn.setAttribute('role', 'button');
      homeBtn.setAttribute('aria-label', '重新上鎖');
      homeBtn.addEventListener('click', function () { lock(); }, false);
    }

    /* 離屏 → .cxi-idle 停動畫；root 已不在文件裡 → 整個卸載 */
    if (global.IntersectionObserver) {
      io = new global.IntersectionObserver(function (en) {
        for (var i = 0; i < en.length; i++) {
          if (!alive()) { destroy(); return; }
          phone.classList.toggle('cxi-idle', !en[i].isIntersecting);
        }
      }, { threshold: 0.01 });
      io.observe(root);
    }
    startWatch();

    ctl = {
      root: root, phone: phone,
      unlock: function () { unlock(); },
      lock: lock, reset: lock,
      press: press,
      isUnlocked: function () { return unlocked; },
      setPwd: function (v) {
        pwd = String(v || '').replace(/[^0-9]/g, '').slice(0, CARRY) || DEFAULT_PWD;
      },
      getPwd: function () { return pwd; },
      destroy: destroy
    };
    phone.__cxi5 = ctl;
    root.__cxi5 = ctl;

    renderDots();
    var startOpen = (options.unlocked != null) ? options.unlocked
      : (phone.getAttribute('data-cx-unlocked') === '1');
    if (startOpen) unlock(true);
    else if (options.autoUnlock) later(function () { unlock(); }, options.autoUnlock);

    return ctl;
  }

  var API = {
    version: '1.1.0',
    fields: FIELDS,
    TPL: { phone: TPL_PHONE, feed: TPL_FEED },
    tpl: {},
    build: build,
    init: init,
    stop: function (node) {
      var c = node && node.__cxi5;
      if (c && typeof c.destroy === 'function') c.destroy();
      return !!c;
    },
    util: { esc: esc, uid: cxUid, fill: fill, isDataUrl: isDataUrl, safeBg: safeBg, safeFrame: safeFrame }
  };

  global.CXI5 = API;
})(typeof window !== 'undefined' ? window : globalThis);
