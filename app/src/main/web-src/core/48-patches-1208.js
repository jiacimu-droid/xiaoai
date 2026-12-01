/* ===== v1208：紅包標記簡繁都認＋不會整場安靜 ===== */
/* ===== v1208：紅包／轉賬標記簡繁都認、攔紅包不能變成完全不回話、他沒回話時看得見原因 ===== */

/* ---------- A. 標記正規化：模型用簡體打字時 [红包]／[转账] 也要能被認出來 ---------- */
function cxActNorm(s) {
  s = String(s == null ? '' : s);
  if (!s) return s;
  try {
    s = s.replace(/［/g, '[').replace(/］/g, ']');
    s = s.replace(/\[[ \t]*(红包|紅包|紅苞|紅包)[ \t]*\]/g, '[紅包]');
    s = s.replace(/\[[ \t]*(转账|轉账|转帐|轉帐|轉賬|轉帳)[ \t]*\]/g, '[轉賬]');
    s = s.replace(/\[[ \t]*(位置)[ \t]*\]/g, '[位置]');
    s = s.replace(/\[[ \t]*(语音|語音)[ \t]*\]/g, '[語音]');
    s = s.replace(/\[[ \t]*(表情包?)[ \t]*[:：]/g, '[表情:');
  } catch (e) { }
  return s;
}
/* 使用者自己打的簡體話也要算「開口要紅包」 */
function rpIsAsk(t) {
  try {
    t = String(t == null ? '' : t);
    if (!t) return false;
    if (RP_ASK_RE.test(t)) return true;
    return /(红包|转账|转帐|請客|买单|没钱|饿了|生日|过年|新年|春节|圣诞|情人节|中秋|辛苦|加薪|中奖|工资|还钱|道歉|哄|小费|零用|发红包|发个红包|来个红包)/.test(t);
  } catch (e) { return false; }
}
function rpHasReason(t) {
  try {
    t = String(t == null ? '' : t);
    if (!t) return false;
    if (RP_OK_TEXT_RE.test(t)) return true;
    return /(生日|过年|新年|春节|圣诞|情人节|中秋|节|恭喜|开工|毕业|考上|请客|还钱|赌输|输了|道歉|哄|补偿|红包|加薪|中奖|工资|零用|纪念日|见面|辛苦|犒赏)/.test(t);
  } catch (e) { return false; }
}

/* ---------- B. 他沒回話時，把原因留下來給體檢看 ---------- */
function v1208Note(why) {
  try {
    window.__LASTSILENT = String(why || '') + '・' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) { }
}
function v1208SilentLine() {
  var s = '';
  try { s = String(window.__LASTSILENT || ''); } catch (e) { }
  return s;
}

/* ---------- C. 體檢多兩行證據 ---------- */
function v1208PeekRows() {
  var o = '';
  var sil = v1208SilentLine();
  o += '<div class="pc-row"><div class="pc-t">他沒回話的時候</div><div class="pc-s">'
     + (sil ? '最近一次：' + esc(sil) + '（這種情況本機現在會留一句話在氣泡裡，不會整場安靜）'
             : '這台手機目前沒記錄到「他沒回話」')
     + '</div></div>';
  o += '<div class="pc-row"><div class="pc-t">紅包標記認得哪些寫法</div><div class="pc-s">[紅包]、[轉賬]、[轉帳]、[红包]、[转账]，連全形括號［ ］都算；他回簡體時標記照樣能變成氣泡裡的卡片，攔下來時也不會一句話都不留。</div></div>';
  return o;
}


