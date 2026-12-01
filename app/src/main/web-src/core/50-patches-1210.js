/* ===== v1210：檔案記憶卡＋存檔實話 ===== */
/* ===== v1210：檔案裡的記憶存得下、也看得見 ===== */

/* 存檔失敗不再悶聲不響：只提醒一次，講清楚「重新整理就會不見」 */
function stoWarn(msg) {
  if (window.__stoWarned) return;
  window.__stoWarned = 1;
  try { toast(msg); } catch (e) { }
}

/* 真的落到本機了嗎？只認 localStorage 裡那串字，不要去查記憶體裡的同一個物件（那是活的參考，查得到不代表存得起來） */
function v1210MemSaved(id) {
  var s = String(id);
  try { if (String(localStorage.getItem('chars') || '').indexOf(s) >= 0) return true; } catch (e) { }
  return false;
}

/* 加入記憶後的實話：當場查得到就報成功；查不到先等一下——容量溢位那條路是慢慢落地的，
   等完兩次還沒有才承認「這次瀏覽完就沒了」，並把旗標留給檔案那張卡和體檢。 */
function v1210MemConfirm(id, n) {
  var msg = '已加入記憶：現在 ' + n + ' 條';
  if (v1210MemSaved(id)) { try { toast(msg); } catch (e) { } return; }
  try { toast('正在存進這台手機…'); } catch (e) { }
  setTimeout(function () {
    if (v1210MemSaved(id)) { try { toast(msg); } catch (e) { } return; }
    setTimeout(function () {
      if (v1210MemSaved(id)) { try { toast(msg); } catch (e) { } return; }
      window.__MEM_LOST = 1;
      try { toast('寫好了，但這台手機沒存下來——重新整理就會不見'); } catch (e) { }
      try { pfMemCardPaint((typeof pfCurChar === 'function') ? pfCurChar() : null); } catch (e) { }
    }, 1700);
  }, 900);
}

/* 檔案頁面多一張「記憶」卡：條數、最近三條、點一下就開記憶庫 */
function pfMemCardPaint(c) {
  var box = document.getElementById('pfMemCard');
  if (!box) return;
  if (!c) { box.style.display = 'none'; return; }
  box.style.display = '';
  try { memEnsure(c); } catch (e) { }
  var arr = c.memories || [];
  var cnt = document.getElementById('pfMemCardCnt');
  if (cnt) cnt.textContent = arr.length + ' 條';
  var body = document.getElementById('pfMemCardBody');
  if (!body) return;
  var last = arr.slice(-3).reverse();
  var h = '';
  if (!arr.length) {
    h = '<div class="pf-mem-empty">還沒有記憶。點這裡寫一條，例如「她對花生過敏」。</div>';
  } else {
    h = last.map(function (m) {
      return '<div class="pf-mem-li"><i>' + (m && m.type === 'auto' ? 'AI' : '我') + '</i><span>' + esc(String((m && m.text) || '')) + '</span></div>';
    }).join('');
    if (arr.length > 3) h += '<div class="pf-mem-more">還有 ' + (arr.length - 3) + ' 條，點這裡看全部</div>';
  }
  if (window.__MEM_LOST) h += '<div class="pf-mem-warn">這台瀏覽器不給存檔，剛寫的那條只活在這一次瀏覽裡 — 換個普通窗口重開，或先導出備份。</div>';
  body.innerHTML = h;
}

/* 體檢多一行：本機到底讓不讓寫、角色資料多大、這位有幾條記憶 */
function v1210PeekRows() {
  var can = '查不到', kb = '—', mem = '—', tail = '';
  try {
    var k = 'xaWriteProbe1210';
    localStorage.setItem(k, 'p');
    can = (localStorage.getItem(k) === 'p') ? '可以寫' : '寫了讀不回來';
    localStorage.removeItem(k);
  } catch (e) { can = '不能寫：' + ((e && e.name) || '未知原因'); }
  try { kb = Math.round(String(localStorage.getItem('chars') || '').length / 1024) + ' KB'; } catch (e) { }
  try {
    var c = (typeof pfCurChar === 'function') ? pfCurChar() : null;
    if (c) { try { memEnsure(c); } catch (e) { } mem = (c.memories || []).length + ' 條'; }
  } catch (e) { }
  if (window.__MEM_LOST) tail = ' 這次瀏覽裡有一次寫進去後在本機找不到，所以它只活在這裡。';
  else if (can.indexOf('不能寫') === 0 || can === '寫了讀不回來') tail = ' 這種情況下寫進去的都會在重新整理後消失，得先讓瀏覽器允許存資料（無痕模式、禁 Cookie 都會擋）。';
  return '<div class="pc-row"><div class="pc-t">記憶與本機存檔</div><div class="pc-s">'
    + esc('本機存檔' + can + '；角色資料 ' + kb + '，目前這位 ' + mem + '。') + esc(tail) + '</div></div>';
}

/* 樣式自己補一塊，不動原本那份 */
(function () {
  try {
    if (document.getElementById('v1210css')) return;
    var s = document.createElement('style');
    s.id = 'v1210css';
    s.textContent = [
      '.pf-mems{margin:14px 0 4px;background:#1c1c1e;border:1px solid #2a2a2e;border-radius:14px;padding:12px 13px;cursor:pointer}',
      '.pf-mems:active{background:#232326}',
      '.pf-mems-hd{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#fff;margin-bottom:6px}',
      '.pf-mems-hd b{font-size:11.5px;font-weight:600;color:#8fb7ff;background:#16233a;border-radius:9px;padding:2px 7px}',
      '.pf-mems-hd .go{margin-left:auto;font-size:11.5px;font-weight:500;color:#8d8d92}',
      '.pf-mem-li{display:flex;gap:7px;align-items:flex-start;padding:4px 0;font-size:12.5px;line-height:1.55;color:#dcdce0}',
      '.pf-mem-li i{flex:0 0 auto;font-style:normal;font-size:10px;line-height:16px;height:16px;padding:0 5px;border-radius:5px;background:#2f2b26;color:#cfd6e6}',
      '.pf-mem-li span{flex:1;min-width:0;word-break:break-word}',
      '.pf-mem-more{font-size:11.5px;color:#8d8d92;padding-top:4px}',
      '.pf-mem-empty{font-size:12.5px;color:#8d8d92;line-height:1.6}',
      '.pf-mem-warn{font-size:11.5px;color:#e0a29a;line-height:1.55;padding-top:7px}'
    ].join('');
    document.head.appendChild(s);
  } catch (e) { }
})();



