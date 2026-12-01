// ================== 原生流暢觸控拖拽引擎 (Touch Drag Engine) ==================
let deskPage=0;
let deskPageCount=0;
function setDeskPage(i,animate){
  const HC=document.getElementById('homeContainer');
  const TR=document.getElementById('deskTrack');
  if(!HC||!TR)return;
  deskPage=Math.max(0,Math.min(Math.max(0,deskPageCount-1),i));
  TR.style.transition=animate===false?'none':'transform .3s cubic-bezier(.22,.61,.36,1)';
  TR.style.transform='translateX('+(-deskPage*HC.clientWidth)+'px)';
  const dots=document.getElementById('pageDots');
  if(dots)dots.querySelectorAll('.pdot').forEach((d,k)=>d.classList.toggle('on',k===deskPage));
  if(typeof syncCmpFrames==='function')setTimeout(syncCmpFrames,30);if(typeof preloadCmpFrames==='function')setTimeout(preloadCmpFrames,1200);try{deskNavUpdate();}catch(e){}
}
function goDeskPage(i){setDeskPage(i,true);}
(function(){
  let sx=0,sy=0,active=false,decided=false,moving=false;
  function track(){return document.getElementById('deskTrack');}
  function homeEl(){return document.getElementById('homeContainer');}
  function offset(){const h=homeEl();return -(deskPage*(h?h.clientWidth:0));}
  function apply(dx){
    const TR=track(); if(!TR)return;
    TR.style.transition='none';
    TR.style.transform='translateX('+(offset()+dx)+'px)';
  }
  function settle(){const TR=track(); if(!TR)return;
    TR.style.transition='transform .3s cubic-bezier(.22,.61,.36,1)';
    TR.style.transform='translateX('+offset()+'px)';
  }
  document.addEventListener('touchstart',function(e){
    if(typeof isDraggingTouch!=='undefined'&&isDraggingTouch)return;
    if(!document.getElementById('home')||!document.getElementById('home').classList.contains('on'))return;
    const t=e.touches[0]; sx=t.clientX; sy=t.clientY; active=true; decided=false; moving=false;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!active)return;
    if(typeof isDraggingTouch!=='undefined'&&isDraggingTouch){active=false;return;}
    if(activeMiniMenu())return;
    const t=e.touches[0]; const dx=t.clientX-sx, dy=t.clientY-sy;
    if(!decided){
      if(Math.abs(dx)<9&&Math.abs(dy)<9)return;
      decided=true;
      moving=Math.abs(dx)>Math.abs(dy)*1.15;
    }
    if(!moving)return;
    e.preventDefault();
    apply(dx);
  },{passive:false});
  document.addEventListener('touchend',function(e){
    if(!active)return;
    const was=active; active=false;
    if(!moving)return;
    const t=e.changedTouches[0]; const dx=t.clientX-sx;
    settle();
    if(dx<-55)setDeskPage(deskPage+1,true);
    else if(dx>55)setDeskPage(deskPage-1,true);
    moving=false;
  },{passive:true});
  document.addEventListener('touchcancel',function(){active=false;moving=false;settle();},{passive:true});
})();
function activeMiniMenu(){return false;}

/* ===== 長按後「移到第幾頁」面板 ===== */
function dpsLabelFor(idx){
  const it=desktopItems[idx];
  if(!it)return '這個';
  if(it.type==='app'){
    const m=APP_INFO_MAP[it.key];
    return (m&&m.name)||it.key;
  }
  const names={widget_clock:'時鐘',widget_memo:'便簽',widget_lzpc:'舊電腦',widget_keyboard:'鍵盤',widget_weather:'天氣'};
  if(it.type&&it.type.indexOf('widget_cmp_')===0){const w=CMP_WIDGETS.find(x=>'widget_cmp_'+x.key===it.type);return w?w.name:'組件';}
  return names[it.type]||'組件';
}
function hideDeskPageSheet(){
  const s=document.getElementById('deskPageSheet');
  if(s){s.classList.remove('show');s.innerHTML='';}
  window.__dpsIdx=-1;
}
function showDeskPageSheet(idx){
  const s=document.getElementById('deskPageSheet');
  if(!s)return;
  window.__dpsIdx=idx;
  const cur=(typeof deskPageOfIdx==='function')?deskPageOfIdx(idx):0;
  let html='<div class="dps-title">把「'+esc(dpsLabelFor(idx))+'」移到…</div><div class="dps-row">';
  for(let p=0;p<Math.max(deskPageCount,1);p++){
    html+='<div class="dps-btn'+(p===cur?' on':'')+'" onclick="moveItemToPage('+idx+','+p+')">第 '+(p+1)+' 頁</div>';
  }
  html+='<div class="dps-btn new" onclick="moveItemToPage('+idx+',-1)">＋ 新開一頁</div>';
  html+='</div><div class="dps-cancel" onclick="hideDeskPageSheet()">取消</div>';
  s.innerHTML=html;
  s.classList.add('show');
  window.__dpsOpenAt=Date.now();
}
function moveItemToPage(idx,page){
  if(idx<0||idx>=desktopItems.length)return;
  const item=desktopItems.splice(idx,1)[0];
  const map=window.__deskPageMap||[];
  let at;
  if(page<0 || page>=map.length){
    at=desktopItems.length;
  }else{
    const pg=map[page];
    at=pg&&pg.length?pg[pg.length-1]+1:0;
    if(idx<at)at--;
    at=Math.max(0,Math.min(desktopItems.length,at));
  }
  if(page<0){item.forceNewPage=true;}else{delete item.forceNewPage;}
  desktopItems.splice(at,0,item);
  save();
  hideDeskPageSheet();
  renderDesktop();
  const np=(typeof deskPageOfIdx==='function')?deskPageOfIdx(at):Math.max(0,map.length-1);
  if(typeof setDeskPage==='function')setDeskPage(page<0?Math.max(0,deskPageCount-1):page,true);
  if(typeof exitHomeEditMode==='function')exitHomeEditMode();
  toast(page<0?'已放在新的一頁':'已移到第 '+(page+1)+' 頁');
}

document.addEventListener('click',function(e){
  const s=document.getElementById('deskPageSheet');
  if(!s||!s.classList.contains('show'))return;
  if(e.target&&e.target.closest&&e.target.closest('#deskPageSheet'))return;
  if(window.__suppressClick)return;
  if(Date.now()-(window.__dpsOpenAt||0)<900)return;
  hideDeskPageSheet();
},true);
let touchDragIdx=-1;
let touchTimer=null;
let isDraggingTouch=false;
let touchGhost=null;
let lastOverTargetIdx=-1;
let dragX=0;
let dragStartPage=0;
let edgeDir=0;
let dragEdgeTimer=null;

function deskPageOfIdx(idx){
  const map=window.__deskPageMap||[];
  for(let p=0;p<map.length;p++){ if(map[p].indexOf(idx)>=0)return p; }
  return 0;
}
document.addEventListener('click',function(e){
  if(window.__suppressClick){window.__suppressClick=false;e.stopPropagation();e.preventDefault();}
},true);

function stopEdgeScroll(){
  edgeDir=0;
  if(dragEdgeTimer){clearTimeout(dragEdgeTimer);dragEdgeTimer=null;}
}
function armEdgeFlip(delay){
  if(dragEdgeTimer){clearTimeout(dragEdgeTimer);dragEdgeTimer=null;}
  const dir=edgeDir;
  if(!dir)return;
  dragEdgeTimer=setTimeout(function(){
    dragEdgeTimer=null;
    if(!isDraggingTouch||edgeDir!==dir)return;
    if(typeof setDeskPage==='function')setDeskPage(deskPage+dir,true);
    armEdgeFlip(420);
  },delay);
}
function startEdgeScroll(){}


function showMoveBar(idx){
  hideMoveBar(true);
  if(typeof mvCss==='function')mvCss();
  var it=desktopItems[idx];
  if(!it)return;
  window.__mvItem=it;
  var bar=document.createElement('div');
  bar.id='mvBar';
  bar.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:2147483100;display:flex;flex-direction:column;align-items:stretch;gap:8px;background:rgba(255,255,255,.97);border-radius:20px;box-shadow:0 10px 26px rgba(80,70,60,.25);padding:10px 12px;max-width:calc(100vw - 22px)';
  bar.innerHTML='<div style="display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,36px);gap:6px;justify-items:center;align-items:center;justify-content:center">'
   +'<span></span><button class="mv-b" style="width:44px;padding:5px 0" onclick="mvStep(0,-1)">↑</button><span></span>'
   +'<button class="mv-b" style="width:44px;padding:5px 0" onclick="mvStep(-1,0)">←</button>'
   +'<button class="mv-b" style="width:44px;padding:5px 0" onclick="mvStep(0,1)">↓</button>'
   +'<button class="mv-b" style="width:44px;padding:5px 0" onclick="mvStep(1,0)">→</button></div>'
   +'<div style="display:flex;gap:6px">'
   +'<button class="mv-b" style="flex:1;padding:9px 0" onclick="mvDelete()">刪除</button>'
   +'<button class="mv-b" style="flex:1;padding:9px 0" onclick="mvNewPageShift()">新增一頁</button>'
   +'<button class="mv-b" style="flex:1;padding:9px 0" onclick="mvMoveNext()">下一頁</button></div>'
   +'<button class="mv-b" style="width:100%;background:#8a9a7c;color:#fff;border-color:#8a9a7c" onclick="hideMoveBar()">完成</button>';
  document.body.appendChild(bar);
  var st=document.createElement('style');
  st.id='mvBarCss';
  st.textContent='#mvBar .mv-b{font-family:inherit;font-size:12.5px;font-weight:700;letter-spacing:.5px;padding:10px 11px;border-radius:14px;border:1px solid #ded8cb;background:#fbf8f2;color:#4a463f;white-space:nowrap;line-height:1}';
  document.head.appendChild(st);
}
function hideMoveBar(silent){
  var b=document.getElementById('mvBar');
  if(b&&b.parentElement)b.parentElement.removeChild(b);
  if(!silent){window.__mvItem=null;if(typeof mvRemoveSheet==='function')mvRemoveSheet();}
}
function mvDelete(){
  var it=window.__mvItem;
  if(!it)return;
  if(it.type&&String(it.type).indexOf('widget_')===0){try{widgetConfig[String(it.type).replace('widget_','')]=false;}catch(e){}}
  desktopItems=desktopItems.filter(function(x){return x!==it;});
  window.__mvItem=null;
  save();renderDesktop();hideMoveBar(true);try{mvRemoveSheet();}catch(e){}try{renderBeauty();}catch(e){}toast('已刪除');
}
function mvPageFirst(p){
  var fi=-1;
  desktopItems.forEach(function(x,i){if((x.pg||0)===p&&fi<0)fi=i;});
  return fi;
}
function mvPageLast(p){
  var li=-1;
  desktopItems.forEach(function(x,i){if((x.pg||0)===p)li=i;});
  return li;
}
function mvNewPageShift(){
  var it=window.__mvItem;
  if(!it)return;
  var p=(typeof it.pg==='number')?it.pg:0;
  desktopItems.forEach(function(x){if(x!==it&&(x.pg||0)>p)x.pg=(x.pg||0)+1;});
  var fi=desktopItems.indexOf(it);
  if(fi>=0)desktopItems.splice(fi,1);
  it.pg=p+1;
  var li=mvPageLast(p);
  desktopItems.splice(li>=0?li+1:desktopItems.length,0,it);
  save();renderDesktop();
  if(typeof setDeskPage==='function')setDeskPage(p+1,true);
  window.__mvItem=it;toast('已新增一頁');
}
function mvMoveNext(){
  var it=window.__mvItem;
  if(!it)return;
  var p=(typeof it.pg==='number')?it.pg:0;
  var fi=desktopItems.indexOf(it);
  if(fi>=0)desktopItems.splice(fi,1);
  it.pg=p+1;
  var li=mvPageLast(p+1);
  desktopItems.splice(li>=0?li+1:desktopItems.length,0,it);
  save();renderDesktop();
  if(typeof setDeskPage==='function')setDeskPage(p+1,true);
  window.__mvItem=it;toast('已移到第 '+(p+2)+' 頁');
}

function mvCss(){
  if(document.getElementById('mvCss'))return;
  var st=document.createElement('style');st.id='mvCss';
  st.textContent='#mvBack{position:fixed;inset:0;background:rgba(60,54,46,.20);z-index:2147483100}'
   +'#mvSheet{position:fixed;left:50%;transform:translateX(-50%);bottom:20px;z-index:2147483200;background:#fff;border-radius:22px;box-shadow:0 12px 34px rgba(80,70,60,.28);padding:14px 16px 12px;display:flex;flex-direction:column;gap:10px;align-items:center;width:86%;max-width:340px;box-sizing:border-box;font-family:inherit}'
   +'#mvSheet .mv-title{font-size:12px;color:#8a8478;letter-spacing:.5px}'
   +'#mvSheet .mv-btn{width:100%;padding:12px 0;border-radius:16px;border:1px solid #dcd6c9;background:#fbf8f2;color:#4a463f;font-size:14px;font-weight:700;font-family:inherit;letter-spacing:1px}'
   +'#mvSheet .mv-btn:active{background:#efe9dd}'
   +'#mvSheet .mv-row{display:flex;gap:10px;width:100%}'
   +'#mvSheet .mv-row .mv-btn{flex:1}'
   +'#mvSheet .mv-pad{display:grid;grid-template-columns:repeat(3,60px);grid-template-rows:repeat(2,50px);gap:8px;justify-items:center;align-items:center;margin:2px 0 4px}'
   +'#mvSheet .mv-arw{width:56px;height:46px;border-radius:14px;border:1px solid #d8d2c4;background:#f7f3ea;color:#5a544c;font-size:20px;font-weight:700;font-family:inherit}'
   +'#mvSheet .mv-arw:active{background:#e8e2d3}'
   +'#mvSheet .mv-cancel{width:100%;padding:8px 0;border:none;background:transparent;color:#a09a8d;font-size:12px;font-family:inherit}';
  document.head.appendChild(st);
}
function mvRemoveSheet(){
  var el=document.getElementById('mvSheet');
  if(el&&el.parentElement)el.parentElement.removeChild(el);
  var bk=document.getElementById('mvBack');
  if(bk&&bk.parentElement)bk.parentElement.removeChild(bk);
  document.querySelectorAll('.mv-selected').forEach(function(hi){hi.style.outline='';hi.style.outlineOffset='';hi.classList.remove('mv-selected');});
}
function mvStyle(){
  return 'position:fixed;left:50%;transform:translateX(-50%);bottom:22px;z-index:2147483200;background:rgba(255,255,255,.97);border-radius:20px;box-shadow:0 10px 28px rgba(80,70,60,.25);padding:12px 16px;display:flex;flex-direction:column;gap:9px;align-items:center;min-width:210px;font-family:inherit';
}
function mvBtnStyle(w){
  return 'padding:10px '+(w?'22px':'18px')+'px;border-radius:14px;border:1px solid #d9d3c7;background:#fff;color:#4a463f;font-size:'+(w?'13px':'18px')+'px;font-weight:600;font-family:inherit';
}
function mvNameOf(idx){
  var el=document.getElementById('gi_'+idx);
  if(!el)return '這個';
  var t=el.querySelector('.app-item span');
  if(t&&t.textContent.trim())return t.textContent.trim();
  var w=el.querySelector('.widget-card');
  return w?'組件':'這個';
}
function mvEl(idx){
  var el=document.getElementById('gi_'+idx);
  if(!el)return;
  document.querySelectorAll('.mv-selected').forEach(function(o){o.style.outline='';o.style.outlineOffset='';o.classList.remove('mv-selected');});
  el.classList.add('mv-selected');
  el.style.outline='2px dashed rgba(138,154,124,.95)';el.style.outlineOffset='-3px';
  try{el.scrollIntoView({block:'center'});}catch(e){}
}
function openMoveMenu(idx){
  mvRemoveSheet();
  if(idx<0||idx>=desktopItems.length)return;
  mvCss();
  window.__mvItem=desktopItems[idx];window.__mvIdx=idx;
  mvEl(idx);
  var bk=document.createElement('div');bk.id='mvBack';bk.onclick=function(){mvRemoveSheet();};document.body.appendChild(bk);
  var sh=document.createElement('div');
  sh.id='mvSheet';
  sh.style.cssText=mvStyle();
  sh.innerHTML='<div class="mv-title">要怎麼放「'+mvNameOf(idx)+'」？</div>'
   +'<button class="mv-btn" onclick="mvEnterArrows()">在本頁移動（上下左右）</button>'
   +'<div class="mv-row">'
   +'<button class="mv-btn" onclick="mvNewPage()">新增一頁</button>'
   +'<button class="mv-btn" onclick="mvToNextPage()">移到下一頁</button>'
   +'</div>'
   +'<button class="mv-cancel" onclick="mvRemoveSheet()">取消</button>';
  document.body.appendChild(sh);
}
function mvEnterArrows(){
  mvRemoveSheet();mvCss();
  var it=window.__mvItem;
  if(!it)return;
  var idx=desktopItems.indexOf(it);
  if(idx<0)return;
  window.__mvIdx=idx;mvEl(idx);
  var bk=document.createElement('div');bk.id='mvBack';bk.onclick=function(){mvRemoveSheet();};document.body.appendChild(bk);
  var sh=document.createElement('div');
  sh.id='mvSheet';
  sh.style.cssText=mvStyle();
  sh.innerHTML='<div class="mv-title">移動「'+mvNameOf(idx)+'」</div>'
   +'<div class="mv-pad">'
   +'<span></span><button class="mv-arw" onclick="mvStep(0,-1)">↑</button><span></span>'
   +'<button class="mv-arw" onclick="mvStep(-1,0)">←</button>'
   +'<button class="mv-arw" onclick="mvStep(0,1)">↓</button>'
   +'<button class="mv-arw" onclick="mvStep(1,0)">→</button>'
   +'</div>'
   +'<div class="mv-row">'
   +'<button class="mv-btn" onclick="mvNewPage()">新增一頁</button>'
   +'<button class="mv-btn" onclick="mvToNextPage()">下一頁</button>'
   +'</div>'
   +'<button class="mv-btn" onclick="mvDone()">完成</button>';
  document.body.appendChild(sh);
}
function mvDone(){
  mvRemoveSheet();
  window.__mvItem=null;window.__mvIdx=-1;
}
function mvRows(){
  var items=[].slice.call(document.querySelectorAll('.desk-page .grid-item'));
  var rows=[];
  items.forEach(function(n){
    var r=n.getBoundingClientRect();
    var row=null;
    for(var i=0;i<rows.length;i++){if(Math.abs(rows[i].top-r.top)<12){row=rows[i];break;}}
    if(!row){row={top:r.top,items:[]};rows.push(row);}
    row.items.push({el:n,r:r,idx:parseInt(n.dataset.idx,10)});
  });
  rows.sort(function(a,b){return a.top-b.top;});
  rows.forEach(function(rw){rw.items.sort(function(a,b){return a.r.left-b.r.left;});});
  return rows;
}
function mvMoveTo(itemObj, targetObj, after){
  var fi=desktopItems.indexOf(itemObj);
  if(fi<0||!targetObj)return;
  desktopItems.splice(fi,1);
  var ti=desktopItems.indexOf(targetObj);
  if(ti<0)ti=desktopItems.length;
  desktopItems.splice(after?ti+1:ti,0,itemObj);
  save();renderDesktop();
  var ni=desktopItems.indexOf(itemObj);
  window.__mvIdx=ni;mvEl(ni);
}
function mvStep(dx,dy){
  var it=window.__mvItem;
  if(!it)return;
  var idx=desktopItems.indexOf(it);
  if(idx<0)return;
  var rows=mvRows();
  var ri=-1,ci=-1,cur=null;
  for(var i=0;i<rows.length;i++){
    var k=rows[i].items.findIndex(function(o){return o.idx===idx;});
    if(k>=0){ri=i;ci=k;cur=rows[i].items[k];break;}
  }
  if(ri<0)return;

  if(dy!==0){
    var nr=rows[ri+dy];
    if(!nr)return;
    var cx=cur.r.left+cur.r.width/2;
    var best=null,bd=1e9;
    nr.items.forEach(function(o){
      var c=o.r.left+o.r.width/2,d=Math.abs(c-cx);
      if(d<bd){bd=d;best=o;}
    });
    if(!best)return;
    var tgt=desktopItems[best.idx];
    mvMoveTo(it,tgt,dy>0);
    return;
  }

  var sameRow=rows[ri].items;
  if(dx<0){
    if(ci>0){mvMoveTo(it,desktopItems[sameRow[ci-1].idx],false);}
  }else{
    if(ci<sameRow.length-1){mvMoveTo(it,desktopItems[sameRow[ci+1].idx],true);}
    else if(rows[ri+1]&&rows[ri+1].items.length){mvMoveTo(it,desktopItems[rows[ri+1].items[0].idx],false);}
  }
}
function mvNewPage(){
  var it=window.__mvItem;
  if(!it)return;
  var idx=desktopItems.indexOf(it);
  if(idx<0)return;
  it.forceNewPage=true;
  var map=window.__deskPageMap||[];
  var p=-1;
  for(var i=0;i<map.length;i++){if(map[i].indexOf(idx)>=0){p=i;break;}}
  if(p>=0){
    var lastId=map[p][map[p].length-1];
    if(lastId!==idx)mvMoveTo(it,desktopItems[lastId],true);
    else {save();renderDesktop();window.__mvIdx=desktopItems.indexOf(it);mvEl(window.__mvIdx);}
  }else{save();renderDesktop();}
  if(window.__mvItem)mvEnterArrows(); else toast('已新增一頁');
}
function mvToNextPage(){
  var it=window.__mvItem;
  if(!it)return;
  var idx=desktopItems.indexOf(it);
  var map=window.__deskPageMap||[];
  var p=-1;
  for(var i=0;i<map.length;i++){if(map[i].indexOf(idx)>=0){p=i;break;}}
  if(p<0)return;
  if(map[p+1]&&map[p+1].length){
    var firstId=map[p+1][0];
    if(firstId!==idx){mvMoveTo(it,desktopItems[firstId],false);}
    else{if(window.__mvItem)mvEnterArrows();}
    if(window.__mvItem)mvEnterArrows();
  }else{
    it.forceNewPage=true;
    var lastId=map[p][map[p].length-1];
    if(lastId!==idx)mvMoveTo(it,desktopItems[lastId],true);
    if(window.__mvItem)mvEnterArrows();
  }
  toast('已移到下一頁');
}

function handleTouchStartItem(e, idx){
  const __h=document.getElementById('home');
  if(!__h||!__h.classList.contains('editing'))return;
  const touch=e.touches[0];
  dragX=touch.clientX;
  dragStartPage=deskPageOfIdx(idx);
  if(touchTimer){clearTimeout(touchTimer);touchTimer=null;}
  touchTimer=setTimeout(function(){
    touchTimer=null;
    window.__suppressClick=true;
    setTimeout(function(){window.__suppressClick=false;},1200);
    startDeskDrag(idx,touch.clientX,touch.clientY);
    showMoveBar(idx);
  },420);
}

function startDeskDrag(idx,x,y){
  const sourceEl=document.getElementById('gi_'+idx);
  if(!sourceEl)return;
  window.__suppressClick=true;
  setTimeout(function(){window.__suppressClick=false;},1200);
  isDraggingTouch=true;touchDragIdx=idx;lastOverTargetIdx=-1;lastPhKey='';
  window.__dragRefs=desktopItems.slice();
  window.__dragSrcEl=sourceEl;
  const homeEl=document.getElementById('home');
  if(homeEl)homeEl.classList.add('dragging');

  const srcW=sourceEl.offsetWidth,srcH=sourceEl.offsetHeight;
  srcHd=srcH;
  const ph=document.createElement('div');
  ph.id='deskPh';
  ph.className='grid-ph';
  ph.style.cssText='position:fixed;z-index:2147482900;pointer-events:none;border:2.5px dashed rgba(138,154,124,.9);border-radius:20px;background:rgba(138,154,124,.16);display:flex;align-items:center;justify-content:center';
  ph.innerHTML='<span style="font-size:11px;font-weight:700;color:rgba(90,120,80,.8);letter-spacing:1px">放這裡</span>';
  document.body.appendChild(ph);
  const srt=sourceEl.getBoundingClientRect();
  ph.style.left=srt.left+'px';ph.style.top=srt.top+'px';
  ph.style.width=srt.width+'px';ph.style.height=srt.height+'px';
  sourceEl.style.display='none';
  lastDropRef=null;lastDropPageEl=sourceEl.closest('.desk-page');

  touchGhost=document.getElementById('touchDragGhost');
  if(touchGhost){
    document.body.appendChild(touchGhost);
    let nm=(sourceEl.querySelector('.app-item span')||{}).textContent||'';
    if(!nm){
      const cell=desktopItems[touchDragIdx];
      if(cell&&cell.type==='widget_cmp_'+ (cell.key||'') ){}
      if(cell&&cell.key&&typeof CMP_WIDGETS!=='undefined'){
        const w=CMP_WIDGETS.find(function(x){return x.key===cell.key;});
        if(w)nm=w.name;
      }
      if(!nm&&cell&&cell.type==='widget_memo')nm='小紙條';
      if(!nm&&cell&&cell.type==='widget_together')nm='一起聽';
      if(!nm&&cell&&cell.type==='widget_lzpc')nm='老照片';
      if(!nm)nm='組件';
    }
    touchGhost.innerHTML='<div style="min-width:86px;max-width:150px;padding:10px 14px;border-radius:16px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.95);border:1px solid rgba(138,154,124,.55);box-shadow:0 8px 18px rgba(90,84,76,.22);font-size:12.5px;font-weight:700;color:#5a544c;white-space:nowrap;overflow:hidden">'+(nm||'移動中')+'</div>';
    touchGhost.style.display='block';
    touchGhost.style.width='auto';
    touchGhost.style.height='auto';
    dragGhostW=0;dragGhostH=0;
    requestAnimationFrame(function(){dragGhostW=touchGhost.offsetWidth;dragGhostH=touchGhost.offsetHeight;});
    touchGhost.style.left=(x-32)+'px';
    touchGhost.style.top=(y-40)+'px';
  }
  if(!window.__globalDragBound){
    window.__globalDragBound=true;
    window.__dragMoveDoc=function(e){
      if(!isDraggingTouch)return;
      if(e.cancelable)e.preventDefault();
      const t=e.touches&&e.touches[0];if(!t)return;
      dragTouchX=t.clientX;dragTouchY=t.clientY;
      if(!dragRAF)dragRAF=requestAnimationFrame(updateDeskDrag);
    };
    window.__dragEndDoc=function(e){
      if(!isDraggingTouch)return;
      handleTouchEndItem(e||{});
    };
    document.addEventListener('touchmove',window.__dragMoveDoc,{passive:false});
    document.addEventListener('touchend',window.__dragEndDoc,{passive:false});
    document.addEventListener('touchcancel',window.__dragEndDoc,{passive:false});
  }
  if(dragScrollTimer){clearInterval(dragScrollTimer);}
  dragScrollTimer=setInterval(dragAutoScroll,60);
  startEdgeScroll();
}

var srcHd=0,dragRAF=0,dragTouchX=0,dragTouchY=0,lastPhKey='',dragScrollTimer=null,dragGhostW=0,dragGhostH=0,lastDropRef=null,lastDropPageEl=null;
function handleTouchMoveItem(e){
  if(!isDraggingTouch||touchDragIdx<0)return;
  e.preventDefault();
  const t=e.touches[0];
  dragX=t.clientX;dragTouchX=t.clientX;dragTouchY=t.clientY;
  if(dragRAF)return;
  dragRAF=requestAnimationFrame(updateDeskDrag);
}
function dragAutoScroll(){
  if(!isDraggingTouch)return;
  const pg=document.querySelector('.desk-page[data-page="'+(typeof deskPage==='number'?deskPage:0)+'"]');
  if(!pg)return;
  const r=pg.getBoundingClientRect();
  let d=0;
  if(dragTouchY>r.bottom-90)d=14;
  else if(dragTouchY<r.top+90)d=-14;
  if(!d)return;
  const before=pg.scrollTop;
  pg.scrollTop=before+d;
  if(pg.scrollTop!==before){
    if(!dragRAF)dragRAF=requestAnimationFrame(updateDeskDrag);
  }
}
function normDropRef(ref,grid){
  const kids=Array.prototype.slice.call(grid.querySelectorAll('.grid-item')).filter(function(x){return x!==window.__dragSrcEl;});
  if(!ref)return null;
  if(kids.indexOf(ref)>=0)return ref;
  for(var i=0;i<kids.length;i++){
    try{if(ref.compareDocumentPosition(kids[i])&4)return kids[i];}catch(e){}
  }
  return null;
}

function updateDeskDrag(){
  dragRAF=0;
  if(!isDraggingTouch||touchDragIdx<0)return;
  if(touchGhost){
    const gw=dragGhostW||64,gh=dragGhostH||64;
    touchGhost.style.left=Math.max(4,Math.min(window.innerWidth-gw, dragTouchX-gw/2))+'px';
    touchGhost.style.top=Math.max(4,Math.min(window.innerHeight-gh, dragTouchY-gh/2))+'px';
  }
  const HC=document.getElementById('homeContainer');
  if(HC){
    const r=HC.getBoundingClientRect();
    const zone=72;
    const dir=(dragTouchX<r.left+zone)?-1:((dragTouchX>r.right-zone)?1:0);
    if(dir!==edgeDir){edgeDir=dir;armEdgeFlip(300);}
  }
  if(touchGhost)touchGhost.style.display='none';
  const elUnder=document.elementFromPoint(dragTouchX,dragTouchY);
  if(touchGhost)touchGhost.style.display='block';

  let pageEl=elUnder&&elUnder.closest?elUnder.closest('.desk-page'):null;
  if(!pageEl)pageEl=document.querySelector('.desk-page[data-page="'+(typeof deskPage==='number'?deskPage:0)+'"]');
  if(!pageEl)return;
  const grid=pageEl.querySelector('.desk-grid');
  const ph=document.getElementById('deskPh');
  if(!grid||!ph)return;

  let ref=null;
  const hit=elUnder&&elUnder.closest?elUnder.closest('.grid-item,.grid-ph'):null;
  if(hit&&hit!==ph&&hit!==window.__dragSrcEl&&hit.parentElement===grid){
    const r=hit.getBoundingClientRect();
    ref=(dragTouchX<r.left+r.width/2)?hit:hit.nextSibling;
  }else{
    let best=null,bd=1e9,maxBottom=-1e9;
    grid.querySelectorAll('.grid-item').forEach(function(it){
      if(it===window.__dragSrcEl)return;
      const r=it.getBoundingClientRect();
      if(r.height<=0)return;
      if(r.bottom>maxBottom)maxBottom=r.bottom;
      if(r.bottom<0||r.top>window.innerHeight)return;
      const dx=Math.max(r.left-dragTouchX,0,dragTouchX-r.right);
      const dy=Math.max(r.top-dragTouchY,0,dragTouchY-r.bottom);
      const d=Math.sqrt(dx*dx+dy*dy);
      if(d<bd){bd=d;best=it;}
    });
    if(dragTouchY>maxBottom-8){ref=null;}
    else if(best&&bd<70){
      const r=best.getBoundingClientRect();
      const after=(dragTouchY>r.top+r.height*0.6)||(dragTouchX>r.left+r.width*0.6);
      ref=after?best.nextSibling:best;
    }else{ref=null;}
  }
  ref=normDropRef(ref,grid);
  lastDropRef=ref;lastDropPageEl=pageEl;
  const target=ref||null;
  let tr=null;
  if(target&&target.getBoundingClientRect){tr=target.getBoundingClientRect();}
  else{
    const its=grid.querySelectorAll('.grid-item');
    const last=its.length?its[its.length-1]:null;
    if(last){const lr=last.getBoundingClientRect();tr={left:lr.left,top:lr.bottom+12,width:lr.width,height:Math.min(srcHd||80,lr.height)};}
  }
  if(tr&&ph){
    ph.style.left=tr.left+'px';ph.style.top=tr.top+'px';
    ph.style.width=tr.width+'px';ph.style.height=(srcHd?Math.min(srcHd,Math.max(tr.height,60)):tr.height)+'px';
  }
}

function handleTouchEndItem(e){
  if(touchTimer){clearTimeout(touchTimer);touchTimer=null;}
  stopEdgeScroll();
  if(dragScrollTimer){clearInterval(dragScrollTimer);dragScrollTimer=null;}
  if(dragRAF){cancelAnimationFrame(dragRAF);dragRAF=0;}
  const src=touchDragIdx;
  const ph=document.getElementById('deskPh');
  const homeEl=document.getElementById('home');
  if(homeEl)homeEl.classList.remove('dragging');

  if(isDraggingTouch&&src>=0){
    try{
      const moved=desktopItems[src];
      if(moved){
        let pg=moved.pg;
        const tpEl=lastDropPageEl;
        if(tpEl&&tpEl.dataset&&tpEl.dataset.page!=null)pg=parseInt(tpEl.dataset.page,10);
        let refObj=null;
        if(lastDropRef&&lastDropRef.dataset&&lastDropRef.dataset.idx!=null){
          const rid=parseInt(lastDropRef.dataset.idx,10);
          refObj=desktopItems[rid]||null;
          if(refObj&&refObj!==moved)pg=refObj.pg;
        }
        const fi=desktopItems.indexOf(moved);
        if(fi>=0)desktopItems.splice(fi,1);
        moved.pg=pg;
        let ins=-1;
        if(refObj){ins=desktopItems.indexOf(refObj);}
        if(ins<0){
          let last=-1;
          desktopItems.forEach(function(x,i){if((x.pg||0)===pg)last=i;});
          ins=last>=0?last+1:desktopItems.length;
        }
        desktopItems.splice(ins,0,moved);
        save();renderDesktop();
        const np=(typeof moved.pg==='number')?moved.pg:0;
        if(typeof setDeskPage==='function')setDeskPage(np,false);
        window.__mvItem=moved;
        const tip=document.getElementById('deskPageTip');
        if(tip){tip.textContent='已放好 ✓';tip.classList.add('show');setTimeout(function(){tip.classList.remove('show');},800);}
      }
    }catch(err){window.__mvErr=err.message;}
  }
  if(ph&&ph.parentElement)ph.parentElement.removeChild(ph);
  lastDropRef=null;lastDropPageEl=null;
  if(window.__dragSrcEl){window.__dragSrcEl.style.display='';window.__dragSrcEl=null;}
  if(touchGhost){touchGhost.style.display='none';touchGhost.innerHTML='';}
  isDraggingTouch=false;touchDragIdx=-1;lastOverTargetIdx=-1;
}

function tapKbdKey(k){
  toast(`按下了 [${k}] 鍵 🎵 噠噠~`);
}

const WTONES=[['cream','米黃'],['sky','天藍'],['moss','苔綠'],['blush','粉紅'],['rose','玫瑰'],['lilac','丁香'],['mint','薄荷'],['sand','麥色'],['ink','墨黑'],['paper','原色']];
function toneRow(cur){
  return `<div class="lbl">配色</div><div class="tone-row" id="toneRowBox" data-tone="${esc(cur||'cream')}">`
   +WTONES.map(t=>`<button class="tone-dot wt-${t[0]} ${(cur||'cream')===t[0]?'on':''}" data-tone="${t[0]}" onclick="pickTone(this)">${t[1]}</button>`).join('')
   +`</div>`;
}
function pickTone(el){
  const box=el.parentNode;
  box.querySelectorAll('.tone-dot').forEach(x=>x.classList.remove('on'));
  el.classList.add('on');box.setAttribute('data-tone',el.getAttribute('data-tone'));
}
function readTone(){const b=document.getElementById('toneRowBox');return b?(b.getAttribute('data-tone')||'cream'):'cream';}

function openEditMemoModal(){
  modal(`<h3>編輯便簽小紙條</h3>
  <label class="lbl">標題（左上那行）</label><input id="memoTitleArea" value="${esc(widgetConfig.memoTitle||'📌 小紙條')}">
  <label class="lbl">右上角小字</label><input id="memoHintArea" value="${esc(widgetConfig.memoHint||'點擊修改')}">
  <label class="lbl">紙條內文</label>
  <textarea id="memoInputArea" style="min-height:100px">${esc(widgetConfig.memoText||'')}</textarea>
  ${toneRow(widgetConfig.memoTone)}
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="saveMemoText()">保存紙條</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}
function saveMemoText(){
  widgetConfig.memoText=document.getElementById('memoInputArea').value;
  widgetConfig.memoTitle=document.getElementById('memoTitleArea').value.trim()||'📌 小紙條';
  widgetConfig.memoHint=document.getElementById('memoHintArea').value.trim();
  widgetConfig.memoTone=readTone();
  save();closeModal();renderDesktop();toast('小紙條已更新！');
}
function openEditClockModal(){
  modal(`<h3>編輯大字時鐘</h3>
  <label class="lbl">右下角小標籤</label><input id="clockTagArea" value="${esc(widgetConfig.clockTag||'Tokyo · Kyoto')}">
  ${toneRow(widgetConfig.clockTone)}
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="saveClockSettings()">保存</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}
function saveClockSettings(){
  widgetConfig.clockTag=document.getElementById('clockTagArea').value.trim()||'Tokyo · Kyoto';
  widgetConfig.clockTone=readTone();
  save();closeModal();renderDesktop();toast('時鐘已更新！');
}

function openEditWeatherModal(){
  modal(`<h3>自定義天氣與心情卡</h3>
  <label class="lbl">城市地點</label><input id="wtCity" value="${esc(widgetConfig.weatherCity)}">
  <label class="lbl">即時溫度</label><input id="wtTemp" value="${esc(widgetConfig.weatherTemp)}">
  <label class="lbl">天氣狀況</label><input id="wtCond" value="${esc(widgetConfig.weatherCondition)}">
  <label class="lbl">心情標籤</label><input id="wtMood" value="${esc(widgetConfig.weatherMood)}">
  ${toneRow(widgetConfig.weatherTone)}
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="saveWeatherSettings()">保存</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}
function saveWeatherSettings(){
  widgetConfig.weatherCity=document.getElementById('wtCity').value.trim()||'東京';
  widgetConfig.weatherTemp=document.getElementById('wtTemp').value.trim()||'18°C';
  widgetConfig.weatherCondition=document.getElementById('wtCond').value.trim()||'晴';
  widgetConfig.weatherMood=document.getElementById('wtMood').value.trim()||'心情良好';
  widgetConfig.weatherTone=readTone();
  save();closeModal();renderDesktop();toast('天氣心情卡已更新！');
}

