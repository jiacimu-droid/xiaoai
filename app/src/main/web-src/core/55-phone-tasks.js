/* iOS: historical task records are read-only; no real phone task execution. */
function xaTaskMasterOn(){return false;}
function xaTaskOn(){return false;}
function xaTaskEntry(){}
function v1215DrawerRender(){}
function v1215SettingsRender(){}
function xaTaskLine(){return '[旧版手机操作记录（历史）]';}
function xaTaskCardHtml(tid){var c=typeof cur!=='undefined'?cur:null;var t=(c?.tasks||[]).find(x=>x.id===tid);return '<div class="bub">'+esc(t?('旧版手机操作记录：'+String(t.goal||t.q||'')+' · '+String(t.done||'已结束')):'旧版手机操作记录')+'</div>';}
/* ---- 輸入框的回車：把瀏覽器的「預設動作」掐掉 ----
   安卓鍵盤上那顆「確定／搜索」點下去時，除了 keydown Enter，瀏覽器還會順手補一次
   不是真人點的點擊；那一記可能落在已經看不見的聊天頁按鈕上，約會頁按回車會彈出聊天側欄就是這麼來的。 */
function v1215Enter(e,fn){
  try{
    if(!e)return;
    if(e.key!=='Enter'&&e.keyCode!==13)return;
    if(e.isComposing===true||e.keyCode===229)return;/* 還在組字，這一記是提交拼音，不是發送 */
    e.preventDefault();
    e.stopPropagation();
    window.__xaEnterAt=Date.now();
    if(typeof fn==='function')fn();
  }catch(err){console.warn('回車處理失敗',err)}
}
/* 回車之後 0.7 秒內，這種補發的點擊只要落在看不見的元素上，一律吃掉 */
try{
  document.addEventListener('click',function(e){
    try{
      if(e.isTrusted)return;
      if(!window.__xaEnterAt||Date.now()-Number(window.__xaEnterAt)>700)return;
      var t=e.target;
      if(!t||t.nodeType!==1)return;
      if(t.tagName==='INPUT'&&t.type==='file')return;
      if(t.getClientRects&&t.getClientRects().length===0){e.stopPropagation();e.preventDefault()}
    }catch(err){}
  },true);
}catch(e){}


/* ---------- G. 樣式 ---------- */
(function () {
  try {
    if (document.getElementById('v1206css')) return;
    var s = document.createElement('style');
    s.id = 'v1206css';
    s.textContent = [
      '.rp-sheet{position:fixed;inset:0;z-index:99997;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);opacity:0;transition:opacity .22s ease}',
      '.rp-sheet.on{opacity:1}',
      '.rp-page{width:78%;max-width:320px;border-radius:18px;padding:22px 18px 18px;text-align:center;color:#f7e6c8;background:linear-gradient(165deg,#c8402f,#a02a1f 55%,#8b2018);box-shadow:0 18px 44px rgba(0,0,0,.45);transform:translateY(10px) scale(.97);transition:transform .24s ease}',
      '.rp-sheet.on .rp-page{transform:none}',
      '.rp-close{position:absolute;top:14px;right:16px;color:#f7e6c8;font-size:18px;cursor:pointer}',
      '.rp-sheet{position:fixed}.rp-page{position:relative}',
      '.rp-from{display:flex;align-items:center;gap:8px;justify-content:center;margin-bottom:14px}',
      '.rp-av{width:30px;height:30px;border-radius:50%;background:#f7e6c8;color:#a02a1f;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:14px}',
      '.rp-nm{font-size:13px;opacity:.95}',
      '.rp-card{border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(247,230,200,.22);padding:16px 12px}',
      '.rp-bless{font-size:13.5px;line-height:1.6;min-height:20px}',
      '.rp-money{margin:10px 0 4px;font-weight:900;letter-spacing:-1px}',
      '.rp-money small{font-size:16px;font-weight:800;vertical-align:6px;margin-right:2px}',
      '.rp-money b{font-size:38px}',
      '.rp-tip{font-size:11px;opacity:.8}',
      '.rp-tail{margin-top:10px;font-size:10.5px;opacity:.55}',
      '.rp-btn{margin-top:16px;background:#f7e6c8;color:#8b2018;font-weight:800;font-size:14px;padding:11px 0;border-radius:24px;cursor:pointer}',
      '.rp-fine{margin-top:9px;font-size:10.5px;opacity:.6}',
      '.card-redpacket.opened{opacity:.72}',
      '.stkgrid .cell i.emo{display:block;font-style:normal;font-size:9.5px;color:#8a8a8f;margin-top:1px}',
      '#stkTabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;-webkit-overflow-scrolling:touch}',
      '.stk-t{flex:0 0 auto;font-size:11.5px;padding:5px 10px;border-radius:14px;background:#f1f1f4;color:#3a3a3c;cursor:pointer;white-space:nowrap}',
      '.stk-t i{font-style:normal;opacity:.55;margin-left:3px}',
      '.stk-t.on{background:#07c160;color:#fff}',
      '.stk-m{padding:8px 0;border-bottom:1px solid var(--line)}',
      '.stk-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}',
      '.stk-c{font-size:11px;padding:3px 9px;border-radius:12px;background:#f1f1f4;color:#3a3a3c;cursor:pointer}',
      '.stk-c.on{background:#07c160;color:#fff}',
      '.pc-row{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line)}',
      '.pc-t{flex:0 0 96px;font-size:12px;font-weight:700}',
      '.pc-s{flex:1;min-width:0;font-size:11.5px;line-height:1.55;color:var(--ink-soft);word-break:break-word}',
      '.pc-row.warn .pc-t,.pc-row.warn .pc-s{color:#c8402f}',
      '.pc-sum{font-size:11.5px;color:var(--ink-soft);line-height:1.6;margin-top:10px}',
      '.pc-a{display:inline-block;margin-left:6px;color:#07c160;font-weight:700;cursor:pointer}',
      '.pc-wb{display:flex;align-items:center;gap:10px;margin-top:12px}',
      '.pc-wb .tg{margin-left:auto}'
    ].join('');
    document.head.appendChild(s);
  } catch (e) { }
})();



