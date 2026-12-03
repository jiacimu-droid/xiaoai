/* ==================== v1223 後台回信接續 ====================
   她發完一句就切去別的手機 App，回來卻看到「生成失敗」，等於他被斷在半路——
   陪伴這件事最怕的就是「我明明在跟你說話，你忽然沒了」。

   這裡做三件事：
   1) 聊天回信這條路不再被 120 秒的死計時掐斷：切到後台時先讓它活著，
      等她回來、網路自己接上，該回的話照樣回；
   2) 真的斷了（斷網、App 被系統凍住、接口暫不可用）就自動重試，
      後台失敗不彈「生成失敗」嚇她，回到前台再默默接著回；
   3) 回覆在她看不見的時候到達，發一條通知，讓她知道「他回了」。

   只在聊天回信（帶 signal、非輔助呼叫）上生效，推特、組件、劇場那些小呼叫照舊。 */
(function () {
  if (window.__xaReplyKeep) return;
  var orig = window.sendChat;
  if (typeof orig !== 'function') return;
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
  window.__xaReplyKeep = true;
  window.__xaBgAbort = 0;

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function isChatReply(o) { return !!(o && o.signal && !o.auxiliary); }

  /* 誰正在被回：runAutoReply 會把 _replying 掛在他身上，用這個認人，比 cur 準 */
  function replyingChar() {
    try {
      var cs = (typeof chars !== 'undefined' && chars) ? chars : [];
      for (var i = 0; i < cs.length; i++) if (cs[i] && cs[i]._replying) return cs[i];
    } catch (e) { }
    return (typeof cur !== 'undefined' && cur) ? cur : null;
  }

  function preview(t) {
    var s = String(t == null ? '' : t);
    s = s.replace(/\[(紅包|轉賬|轉帳|位置|語音|語音訊息)\]/g, ' ');
    s = s.replace(/【[^】]{0,60}】/g, ' ');
    s = s.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^[-*•·]?\s*$/.test(x); }).join(' ');
    s = s.replace(/[*_`#>]/g, '').replace(/^\s*[「『"]|[」』"]\s*$/g, '').replace(/\s+/g, ' ').trim();
    return s.slice(0, 120);
  }

  function notifyBack(text) {
    try {
      if (!document.hidden) return;
      var body = preview(text); if (!body) return;
      var c = replyingChar();
      var title = (c && (c.remark || c.name)) ? (c.remark || c.name) : '他回你了';
      if (window.xaNotifyPost) window.xaNotifyPost(title, body, 'chat');
    } catch (e) { }
  }

  async function hold(cfg, msgs, OO) {
    var tries = 0, lastErr = null;
    while (tries < 3) {
      tries++;
      var own = new AbortController(), cancelled = false, watchdog = false;
      var caller = OO.signal;
      var onCaller = function () {
        cancelled = true;
        if (document.hidden) { window.__xaBgAbort++; return; } /* 後台不掐：它還在路上 */
        try { own.abort(); } catch (e) { }
      };
      if (caller && caller.aborted && !document.hidden) throw new Error('本機計時到了');
      try { if (caller && caller.addEventListener) caller.addEventListener('abort', onCaller, { once: true }); } catch (e) { }
      var wd = setTimeout(function () { watchdog = true; try { own.abort(); } catch (e) { } }, document.hidden ? 600000 : 150000);
      try {
        var r = await orig(cfg, msgs, Object.assign({}, OO, { signal: own.signal }));
        clearTimeout(wd);
        try { if (caller && caller.removeEventListener) caller.removeEventListener('abort', onCaller); } catch (e) { }
        // Notification is posted after the role-bound reply has been saved.
        return r;
      } catch (e) {
        clearTimeout(wd);
        lastErr = e;
        try { if (caller && caller.removeEventListener) caller.removeEventListener('abort', onCaller); } catch (e2) { }
        /* 她自己在前面按了停、或前台計時到了：尊重，不再偷偷重試 */
        if (cancelled && !document.hidden && !watchdog) throw e;
        if (tries >= 3) throw e;
        await wait(document.hidden ? 800 : (tries === 1 ? 1000 : 2600));
      }
    }
    throw lastErr || new Error('請求失敗');
  }

  window.sendChat = function (cfg, msgs, opts) {
    if (!isChatReply(opts)) return orig(cfg, msgs, opts);
    return hold(cfg, msgs, opts);
  };

  /* 回到前台：還有哪句是發了卻沒人等到的，替他接著回。
     只認「最後一句是使用者說的、他不是正在回、也不是按⚡才回的」，不亂替他發話。 */
  function catchUp() {
    try {
      if (typeof chars === 'undefined' || !chars || !chars.length) return;
      if (typeof activeApi === 'function' && !activeApi()) return;
      var n = 0;
      chars.forEach(function (c) {
        if (!c || c.blocked || c._replying || (c._q || 0) > 0) return;
        if (typeof replyModeOf === 'function' && replyModeOf(c) === 'flash') return;
        var ms = c.msgs || [];
        var last = ms[ms.length - 1];
        if (!last || last.role !== 'u') return;
        if (!last.time) return;
        if (c._missAt && Date.now() - c._missAt < 4000) return;
        c._missAt = Date.now();
        c._q = 1;
        n++;
        window.runAutoReply(c);
      });
      if (n && typeof chatVisible === 'function' && chatVisible((typeof cur !== 'undefined') ? cur : null) && typeof toast === 'function') {
        toast('剛才斷了一下，他正在接著回…');
      }
    } catch (e) { }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    setTimeout(catchUp, 260);
  });

  /* 冷啟動也接一次：App 在後台被系統收掉、再打開時，那句還沒回的話不能就這麼沒了 */
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(catchUp, 2200); });
    else setTimeout(catchUp, 2200);
  }
})();
