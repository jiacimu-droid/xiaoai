// ===== WORLD BOOK =====
const WB_STYLES=[['card','卡片'],['polaroid','拍立得'],['letter','舊信件'],['paper','宣紙直排'],['sticky','便條牆']];
let wbFilter='';
function wbStyleNow(){var k=DB.get('wbStyle','card');var ok=false;WB_STYLES.forEach(function(x){if(x[0]===k)ok=true;});return ok?k:'card';}
function wbSideToggle(on){
 var s=document.getElementById('wbSide'),k=document.getElementById('wbSideMask');if(!s)return;
 if(on){renderWbSide();s.classList.add('open');k&&k.classList.add('on');}
 else{s.classList.remove('open');k&&k.classList.remove('on');}
}
function renderWbSide(){
 var gs=document.getElementById('wbSideGroups'),ss=document.getElementById('wbSideStyles');
 if(gs){
  var map={},tot=0;
  wbs.forEach(function(w){var g=w.group||'默認分組';map[g]=(map[g]||0)+1;tot++;});
  var keys=Object.keys(map);
  if(wbFilter&&!(wbFilter in map))wbFilter='';
  gs.innerHTML='<div class="wbs-g'+(wbFilter===''?' on':'')+'" onclick="setWbFilter(\'\')"><span>全部</span><i>'+tot+'</i></div>'
   +keys.map(function(g){
     return '<div class="wbs-g'+(wbFilter===g?' on':'')+'" onclick="setWbFilter(\''+jesc(g)+'\')"><span>'+esc(g)+'</span><i>'+map[g]+'</i></div>';
   }).join('');
 }
 if(ss){
  var cur=wbStyleNow();
  ss.innerHTML=WB_STYLES.map(function(x){
   return '<div class="wbs-s'+(cur===x[0]?' on':'')+'" onclick="setWbStyle(\''+x[0]+'\')">'+x[1]+'</div>';
  }).join('');
 }
}
function setWbFilter(g){wbFilter=g;renderWb();}
function setWbStyle(k){DB.set('wbStyle',k);renderWb();wbSideToggle(false);var x=WB_STYLES.filter(function(v){return v[0]===k;})[0];toast('世界書形式：'+(x?x[1]:''));}
function renderWb(){
 const L=document.getElementById('wbList');if(!L)return;
 const E=document.getElementById('wbEmpty');
 const list=[];
 wbs.forEach(function(w,i){const g=w.group||'默認分組';if(wbFilter===''||g===wbFilter)list.push({w:w,i:i});});
 L.className='wb-'+wbStyleNow();
 if(E)E.style.display=list.length?'none':'block';
 try{renderWbSide();}catch(e){}
 if(!list.length){L.innerHTML='';return;}
 L.innerHTML=list.map(function(o){
  const w=o.w,i=o.i;
  return '<div class="wb-item">'
   +'<div class="wb-side"><div class="wb-name">'+esc(w.name)+'</div><div class="wb-tags">'
   +(w.group?'<span class="wb-grp">'+esc(w.group)+'</span>':'')
   +(w.scope==='global'?'<span class="tag g">全局</span>':'<span class="tag">局部</span>')
   +'</div></div>'
   +'<div class="wb-main"><div class="wb-text">'+(esc(w.content||'')||'（空）')+'</div>'
   +'<div class="wb-ft"><div class="wb-btns">'
   +'<button class="btn ghost sm" onclick="newWb('+i+')">編輯</button>'
   +'<button class="btn dg sm" onclick="delWb('+i+')">刪除</button>'
   +'</div><div class="tg '+(w.scope==='global'?'on':'')+'" onclick="tgWb('+i+')"><div class="kn"></div></div></div>'
   +'</div></div>';
 }).join('');
}
function tgWb(i){wbs[i].scope=wbs[i].scope==='global'?'local':'global';save();renderWb()}
function delWb(i){wbs.splice(i,1);save();renderWb()}
function newWb(i){const w=i>=0?wbs[i]:{name:'',content:'',scope:'local',group:''};
modal(`<h3>${i>=0?'編輯':'新增'}世界書</h3>
<label class="lbl">名稱</label><input id="wn" value="${esc(w.name||'')}">
<label class="lbl">分組</label><input id="wg" value="${esc(w.group||'')}" placeholder="默認分組">
<label class="lbl">內容（角色必須遵守的守則）</label><textarea id="wc">${esc(w.content||'')}</textarea>
<div class="chk ${w.scope==='global'?'sel':''}" id="wgl" onclick="this.classList.toggle('sel')"><div class="box"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg></div>設為全局默認生效</div>
<div class="row" style="gap:8px;margin-top:14px"><button class="btn full" onclick="saveWb(${i})">保存</button><button class="btn full ghost" onclick="closeModal()">取消</button></div>`)}
function saveWb(i){const o={name:document.getElementById('wn').value,group:document.getElementById('wg').value||'默認分組',content:document.getElementById('wc').value,scope:document.getElementById('wgl').classList.contains('sel')?'global':'local',id:i>=0?wbs[i].id:'wb_'+Date.now()};if(!o.name)return toast('名稱必填');if(i>=0)wbs[i]=o;else wbs.push(o);save();closeModal();renderWb()}

