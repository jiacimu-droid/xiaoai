/* ===== v1209：載入完整度旗標＋體檢那行 ===== */
/* ===== v1209：頁面只載入一半時不再白畫面 ===== */

/* 體檢多一行：這頁到底是完整載入還是只載入了一半 */
function v1209PeekRows() {
  var at = '';
  try { at = String(localStorage.getItem('xaPartialAt') || ''); } catch (e) { }
  var line;
  if (at) {
    var d = new Date(parseInt(at, 10) || 0);
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    line = '上一次只載入了一半：' + (d.getMonth() + 1) + '月' + d.getDate() + '日 '
      + z(d.getHours()) + ':' + z(d.getMinutes())
      + '。那種情況按畫面上出現的「重新載入」就會整份抓完；這一次是完整的，不用理它。';
  } else {
    line = '這頁是完整載入的，主程式全部進來了。';
  }
  return '<div class="pc-row"><div class="pc-t">頁面載入完整度</div><div class="pc-s">'
    + esc(line) + '</div></div>';
}

/* 主程式跑到這裡就算齊了；檔頭那段載入守門靠這個旗標決定要不要開口 */
window.__APP_READY = 1;

