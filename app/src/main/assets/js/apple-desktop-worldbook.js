
/* ================== v1181：蘋果適配 / 桌面編輯重做 / 世界書 docx 導入 ================== */

/* ---- 蘋果適配 ---- */
function appleModeOn(){try{return DB.get('appleMode',false)===true}catch(e){return false}}
function appleH(){
 try{const vv=window.visualViewport;let h=window.innerHeight||0;
  if(vv&&vv.height&&(!h||vv.height<h))h=vv.height;
  return Math.max(300,Math.round(h||0));}catch(e){return 0}
}
function appleSync(){
 if(!appleModeOn())return false;
 const h=appleH();if(!h)return false;
 if(window.__appH===h)return true;
 window.__appH=h;
 document.documentElement.style.setProperty('--appH',h+'px');
 return true;
}
function applyAppleMode(){
 let on=false;try{on=appleModeOn();}catch(e){}
 document.body.classList.toggle('apple',on);
 const vp=document.querySelector('meta[name="viewport"]');
 if(vp){let base=String(vp.getAttribute('content')||'').replace(/,?viewport-fit=cover/,'');
  vp.setAttribute('content',on?(base+',viewport-fit=cover'):base);}
 if(on){appleSync();}else{window.__appH=0;document.documentElement.style.removeProperty('--appH');}
 const tg=document.getElementById('tgApple');if(tg)tg.classList.toggle('on',on);
 const sub=document.getElementById('appleSub');
 if(sub)sub.textContent=on?'已開啟：畫面高度跟隨 iOS 可視區域，輸入框不再被鍵盤擠到螢幕外':'開啟後適配 iPhone：輸入框跟隨鍵盤高度、避開圓角與底部安全區';
}
function toggleAppleMode(){DB.set('appleMode',!appleModeOn());applyAppleMode();toast(appleModeOn()?'已開啟蘋果適配':'已關閉蘋果適配');}
(function(){
 try{window.addEventListener('resize',function(){appleSync();},{passive:true});}catch(e){}
 try{if(window.visualViewport){window.visualViewport.addEventListener('resize',function(){appleSync();},{passive:true});window.visualViewport.addEventListener('scroll',function(){appleSync();},{passive:true});}}catch(e){}
 document.addEventListener('focusin',function(){
  if(!appleModeOn())return;
  setTimeout(function(){try{appleSync();const a=document.activeElement;if(a&&a.scrollIntoView)a.scrollIntoView({block:'center'});}catch(e){}},140);
 },true);
})();

/* ---- 桌面：左右透明換頁按鈕 ---- */
function deskNavUpdate(){
 try{
  const L=document.getElementById('deskNavL'),R=document.getElementById('deskNavR');
  if(!L||!R)return;
  const n=Math.max(1,deskPageCount||1),cur=Math.max(0,Math.min(deskPage||0,n-1));
  const show=n>1;
  L.classList.toggle('show',show);R.classList.toggle('show',show);
  L.classList.toggle('off',cur<=0);R.classList.toggle('off',cur>=n-1);
 }catch(e){}
}
function deskNavGo(dir){
 try{
  if(isDraggingTouch)return;
  const n=Math.max(1,deskPageCount||1);
  const t=Math.max(0,Math.min(n-1,(deskPage||0)+dir));
  if(t===(deskPage||0)){deskTip(dir>0?'沒有下一頁了':'已經是第一頁');return;}
  goDeskPage(t);
 }catch(e){}
}
function deskTip(t){
 try{const el=document.getElementById('deskPageTip');if(!el)return;el.textContent=t;el.classList.add('show');clearTimeout(el.__t);el.__t=setTimeout(function(){el.classList.remove('show');},1100);}catch(e){}
}

/* ---- 桌面編輯：點一下項目用方向盤移動 ---- */
function deskWidgetTap(fn){
 const h=document.getElementById('home');
 if(h&&h.classList.contains('editing'))return;
 if(window.__suppressClick)return;
 try{window[fn]();}catch(e){}
}
function deskItemTap(e, idx){
 const h=document.getElementById('home');
 if(!h||!h.classList.contains('editing'))return;
 if(isDraggingTouch)return;
 if(window.__suppressClick)return;
 try{e.preventDefault();e.stopPropagation();}catch(err){}
 const it=desktopItems[idx];if(!it)return;
 window.__mvItem=it;
 try{mvEnterArrows();}catch(err){}
}

/* ---- 桌面編輯：長按桌面（非編輯態）進入編輯模式 ---- */
(function(){
 let t=null,sx=0,sy=0;
 function homeOn(){const h=document.getElementById('home');return h&&h.classList.contains('on');}
 document.addEventListener('touchstart',function(e){
  if(!homeOn())return;
  const h=document.getElementById('home');
  if(h.classList.contains('editing'))return;
  try{if(isDraggingTouch)return;}catch(err){}
  const p=e.touches&&e.touches[0];if(!p)return;
  sx=p.clientX;sy=p.clientY;
  if(t)clearTimeout(t);
  t=setTimeout(function(){t=null;try{enterHomeEditMode();}catch(err){}},560);
 },{passive:true});
 document.addEventListener('touchmove',function(e){
  if(!t)return;
  const p=e.touches&&e.touches[0];if(!p){return;}
  if(Math.abs(p.clientX-sx)>12||Math.abs(p.clientY-sy)>12){clearTimeout(t);t=null;}
 },{passive:true});
 ['touchend','touchcancel'].forEach(function(ev){document.addEventListener(ev,function(){if(t){clearTimeout(t);t=null;}},{passive:true});});
})();

/* ---- 世界書：docx / txt 導入 ---- */
function wbImportPick(){const i=document.getElementById('wbDocxFile');if(i)i.click();else toast('找不到導入按鈕');}
function wbDocExt(n){return String(n||'').toLowerCase().replace(/\s+$/,'');}
async function wbReadDoc(f){
 const n=wbDocExt(f.name);
 if(/\.txt$|\.md$|\.csv$|\.log$/.test(n)){const s=await f.text();return s;}
 if(/\.doc$/.test(n))throw new Error('舊版 .doc 讀不了，請另存為 .docx 或 .txt');
 if(/\.docx$/.test(n)){return await docxToTxt(await f.arrayBuffer());}
 const buf=await f.arrayBuffer();
 try{return await docxToTxt(buf);}catch(e){try{return new TextDecoder('utf-8').decode(buf);}catch(e2){throw e;}}
}
async function docxToTxt(buf){
 const u8=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder('utf-8');
 if(u8.length<22)throw new Error('檔案太小');
 let e=-1;const low=Math.max(0,u8.length-22-65535);
 for(let i=u8.length-22;i>=low;i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break;}}
 if(e<0)throw new Error('不是有效的 docx（找不到 ZIP 目錄）');
 const cnt=dv.getUint16(e+10,true);let off=dv.getUint32(e+16,true);
 let tgt=null;
 for(let i=0;i<cnt&&off+46<=u8.length;i++){
  if(dv.getUint32(off,true)!==0x02014b50)break;
  const method=dv.getUint16(off+10,true),csize=dv.getUint32(off+20,true),
        nlen=dv.getUint16(off+28,true),elen=dv.getUint16(off+30,true),clen=dv.getUint16(off+32,true),
        lho=dv.getUint32(off+42,true);
  const name=td.decode(u8.subarray(off+46,off+46+nlen));
  if(name==='word/document.xml')tgt={method:method,csize:csize,lho:lho};
  off+=46+nlen+elen+clen;
 }
 if(!tgt)throw new Error('檔案裡找不到 word/document.xml');
 if(tgt.lho+30>u8.length)throw new Error('docx 結構異常');
 const ln=dv.getUint16(tgt.lho+26,true),le=dv.getUint16(tgt.lho+28,true);
 const ds=tgt.lho+30+ln+le;
 let raw=u8.subarray(Math.min(ds,u8.length),Math.min(ds+tgt.csize,u8.length));
 let bytes=raw;
 if(tgt.method===8){
  if(typeof DecompressionStream!=='function')throw new Error('這台瀏覽器不支持 docx 解析，請改用 .txt');
  const out=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  bytes=new Uint8Array(out);
 }else if(tgt.method!==0){throw new Error('不支持的 docx 壓縮方式');}
 return docxXmlToText(td.decode(bytes));
}
function docxXmlToText(xml){
 let s=String(xml||'');
 s=s.replace(/<w:(instrText|delText)\b[^>]*>[\s\S]*?<\/w:\1>/g,'');
 s=s.replace(/<w:tab\b[^>]*\/?>/g,'\t');
 s=s.replace(/<w:br\b[^>]*\/?>/g,'\n');
 s=s.replace(/<w:cr\b[^>]*\/?>/g,'\n');
 s=s.replace(/<\/w:p>/g,'\n\n');
 s=s.replace(/<[^>]+>/g,'');
 s=s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
 s=s.replace(/&#(\d+);/g,function(m,d){try{return String.fromCharCode(+d);}catch(e){return '';}});
 s=s.replace(/&amp;/g,'&');
 s=s.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n');
 return s.trim();
}
window.__wbImpBuf=null;
function importWbDocx(inp){
 const fs=Array.prototype.slice.call(inp.files||[]);
 inp.value='';
 if(!fs.length)return;
 toast('正在讀取 '+(fs.length>1?fs.length+' 個檔案':'檔案')+'…');
 Promise.all(fs.map(function(f){
  return wbReadDoc(f).then(function(t){return {name:(f.name||'世界書').replace(/\.[^.]+$/,''),content:String(t||'')};})
            .catch(function(err){return {err:(err&&err.message)||'讀取失敗',name:f.name};});
 })).then(function(rs){
  const ok=rs.filter(function(r){return r.content&&r.content.trim();});
  const bad=rs.filter(function(r){return !r.content||!r.content.trim();});
  if(!ok.length){toast('沒有讀到內容<br><span style="font-size:11px;color:#8a8a8f">'+esc((bad.map(function(b){return b.err||b.name;}).join('；')||'檔案是空的')).slice(0,140)+'</span>');return;}
  window.__wbImpBuf=ok;
  modal('<h3>導入世界書</h3>'
   +'<div class="lbl">共 '+ok.length+' 份'+(bad.length?(' · '+bad.length+' 份失敗'):'')+'</div>'
   +ok.map(function(o){return '<div class="card" style="padding:10px 12px;margin-bottom:8px"><div class="nm">'+esc(o.name)+'</div><div class="sub">'+esc(String(o.content).slice(0,48)).replace(/\n/g,' ')+'…　'+o.content.length+' 字</div></div>';}).join('')
   +(bad.length?('<div class="sub" style="font-size:11px;color:#8a8a8f;margin:4px 0">'+esc(bad.map(function(b){return b.err||b.name;}).join('；'))+'</div>'):'')
   +'<div class="chk sel" id="wbImpGlobal" onclick="this.classList.toggle(\'sel\')"><div class="box"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg></div>設為全局默認生效</div>'
   +'<div class="row" style="gap:8px;margin-top:14px"><button class="btn full" onclick="applyWbImport()">確認導入</button><button class="btn full ghost" onclick="closeModal()">取消</button></div>');
 });
}
function applyWbImport(){
 const buf=window.__wbImpBuf||[];
 if(!buf.length){closeModal();return;}
 let scope='local';
 try{scope=document.getElementById('wbImpGlobal').classList.contains('sel')?'global':'local';}catch(e){}
 const base=Date.now();
 buf.forEach(function(o,i){
  wbs.push({name:o.name,group:'默認分組',content:o.content,scope:scope,id:'wb_'+base+'_'+i});
 });
 window.__wbImpBuf=null;
 save();closeModal();renderWb();
 toast('已導入 '+buf.length+' 份世界書');
}
