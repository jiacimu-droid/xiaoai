/* ===== v1214：bug 掃描回來的四條真 bug ===== */

/* 直播：慢回的那一句只能回到它自己那一場。
   舊房間的 AI 回話如果落進新房間，就會看到「陳野在只有綠子的場子裡講話」這種事。 */
function lvSameRoom(L) {
  try { return !!L && LV.live === L; } catch (e) { return false; }
}

/* 體檢：把這一版修掉的東西攤開講一句，順帶讓機主看到「他這次要回的是哪一句」 */
function v1214PeekRows() {
  try {
    var bad = [];
    try {
      if (typeof lvSameRoom !== 'function') bad.push('直播場次守門沒掛上');
      if (typeof cotDesc !== 'function') bad.push('訊息描述讀不到');
    } catch (e) { bad.push('改動檢查讀不到'); }

    var ms = (typeof cur !== 'undefined' && cur && cur.msgs) ? cur.msgs : [];
    var th = 0, lastU = '';
    ms.forEach(function (m) { if (m && m.role !== 'u' && m.think) th++; });
    for (var i = ms.length - 1; i >= 0; i--) {
      var m = ms[i];
      if (!m || m.type === 'recalled' || m.role === 'sys') continue;
      if (m.role !== 'u') continue;
      lastU = (typeof cotDesc === 'function') ? String(cotDesc(m) || '') : String(m.content || '');
      break;
    }

    var out = '<div class="pc-row"><div class="pc-t">連發與慢回</div><div class="pc-s">'
      + esc('這一版（v1214）修了五處：① 妳連發兩句時，第二句原本不會再問「開口前先想」（因為最新那條已經是他剛回的話），現在會往前找到妳那一句再問；② 紅包・轉賬・位置・貼圖原本被講成「若干 塊」「[object Object]」貼進 prompt，現在讀的是卡片裡的真實金額、備註與地點名；③ 直播舊場次的慢回不會再竄進新場次；④ 把語音設成「不發」時，那條想法不會再從畫面上消失（資料本來就在，只是渲染時漏帶）；⑤ 舊資料裡用文字存下的語音・紅包，渲染時那段就地轉換原本打錯一個變數名字（_vOff）而整段壞掉，現在真的會拆成對應的氣泡。'
        + '這位身上目前有想法的訊息 ' + th + ' 條。')
      + '</div></div>';

    out += '<div class="pc-row"><div class="pc-t">他下一句要回的是</div><div class="pc-s">'
      + esc(lastU ? lastU.slice(0, 90) : '（往回找不到妳發的話，這一輪不會去問念頭）')
      + '</div></div>';

    if (bad.length) {
      out += '<div class="pc-row warn"><div class="pc-t">v1214 改動檢查</div><div class="pc-s">'
        + esc('還沒生效：' + bad.join('、')) + '</div></div>';
    }
    return out;
  } catch (e) { return ''; }
}




