// ===== 自定義組件添加系統 =====
/* ================== 桌面預設：多套桌面一鍵切換 ================== */
let deskPresets=DB.get('deskPresets',[]);
try{(deskPresets||[]).forEach(function(p,i){if(!p.no)p.no=i+1;});}catch(e){}
const DESK_CORE=[{type:'app',key:'wechat',span:1},{type:'app',key:'world',span:1},{type:'app',key:'mail',span:1},{type:'app',key:'beauty',span:1},{type:'app',key:'settings',span:1}];
function dpSnap(){
 let wpv=DB.get('wp','none');
 if(String(wpv).length>30000)wpv='keep';   // 自選壁紙太大 → 預設裡只記「沿用目前」
 return {items:JSON.parse(JSON.stringify(desktopItems||[])),
   customs:JSON.parse(JSON.stringify(customWidgets||[])),
   widgets:JSON.parse(JSON.stringify(widgetConfig||{})),
   icon:DB.get('iconShape','round'),ink:DB.get('deskTextColor',''),wp:wpv,theme:DB.get('theme','莫蘭迪'),ts:Date.now()};
}
function dpSave(){try{DB.set('deskPresets',deskPresets);}catch(e){toast('儲存空間不足，預設沒存進去');}renderDeskPresets();}
function dpCount(){let m=0;deskPresets.forEach(function(p){m=Math.max(m,+p.no||0);});return m+1;}
function deskSavePreset(name){
 modal('<h3>儲存目前桌面</h3><label class="lbl">預設名稱</label>'
  +'<input id="dpNameInp" value="'+esc(name||('桌面 '+dpCount()))+'">'
  +'<div class="row" style="gap:8px;margin-top:12px"><button class="btn full" onclick="deskSavePresetDo()">儲存</button>'
  +'<button class="btn full ghost" onclick="closeModal()">取消</button></div>');
 setTimeout(function(){try{document.getElementById('dpNameInp').focus();}catch(e){}},80);
}
function deskSavePresetDo(){
 const nm=(document.getElementById('dpNameInp')||{}).value||('桌面 '+dpCount());
 const snap=dpSnap();
 const id='dp'+Date.now();
 deskPresets.push({id:id,no:dpCount(),name:String(nm).trim().slice(0,20),n:snap.items.length,cur:true,data:snap});
 deskPresets.forEach(function(p){p.cur=(p.id===id);});
 dpSave();closeModal();
 const p=deskPresets.filter(function(x){return x.id===id;})[0];
 toast(p?('已儲存「'+p.name+'」'):'已儲存');
}
function deskNewPreset(){
 if(!deskPresets.length){
  deskPresets.push({id:'dp0'+Date.now(),no:1,name:'桌面 1',n:desktopItems.length,cur:true,data:dpSnap()});
  toast('原本那套已先存成「桌面 1」');
 }else{
  deskPresets.forEach(function(p){p.cur=false;});
 }
 const id='new'+Date.now();
 // 用戶選定的語義（F 批）：「新建桌面之后软件都留着，里面的聊天也都留着」＋「新建桌面的时候就是按照一开始的就行。没有其他组件」
 // → 內容層＝現值：桌面項只留 type==='app'，順序不動、一個 App 都不能少；聊天記錄完全沒碰。
 // → 組件層做到底：type 不是 'app' 的桌面項一律剔掉（widget_clock / widget_memo / widget_lzpc /
 //   widget_together / widget_cmp_* / custom_widget 這類只由 desktopItems 決定、不看 widgetConfig 開關的，
 //   不從 items 裡剔就還會顯示）。判別用 type 欄，不是 id。
 // → 舊桌面連組件一起原樣存在第一套「桌面 1」那份 dpSnap() 全量快照裡，點名字就切得回去，東西沒被毀掉。
 // → 美化層（圖標外形 / 桌面字色 / 主題）＝出廠默認常量；壁紙固定 'keep'，絕不亂蓋用戶的圖。
 var _nd=dpSnap();
 _nd.items=JSON.parse(JSON.stringify((desktopItems||[]).filter(function(x){return x&&x.type==='app';})));
 _nd.customs=[];
 _nd.widgets={clock:false,memo:false,keyboard:false,weather:false};
 _nd.icon='round';
 _nd.ink='';
 _nd.theme='莫蘭迪';
 _nd.wp='keep';
 deskPresets.push({id:id,no:dpCount(),name:'桌面 '+dpCount(),n:_nd.items.length,cur:true,isNew:true,data:_nd});
 // deskApplyPreset 是靜默套用（silent=true 不寫 DB），所以三個美化層默認值這裡自己落盤，
 // 否則重開 App 又會變回用戶原本的圖標外形／桌面字色，「美化回到默認」就不算數。
 try{DB.set('iconShape',_nd.icon);DB.set('deskTextColor',_nd.ink);DB.set('theme',_nd.theme);}catch(e){}
 dpSave();deskApplyPreset(id,true);
 toast('已新建一套桌面：'+_nd.items.length+' 個 App 與聊天全部保留，組件已清掉、美化回到默認（原本那套連組件存在「桌面 1」，點名字就切得回來）');
}
function deskApplyPreset(id,silent){
 const p=deskPresets.filter(function(x){return x.id===id;})[0];if(!p)return;
 const d=p.data||{};
 if(Array.isArray(d.items)&&d.items.length)desktopItems=JSON.parse(JSON.stringify(d.items));
 addWorkbenchIcon();
 if(d.customs){customWidgets=JSON.parse(JSON.stringify(d.customs));try{DB.set('customWidgets',customWidgets);}catch(e){}}
 const w=d.widgets||{};
 Object.keys(w).forEach(function(k){widgetConfig[k]=w[k];});
 deskPresets.forEach(function(x){x.cur=(x.id===id);});
 try{DB.set('desktopItems',desktopItems);DB.set('widgetConfig',widgetConfig);DB.set('deskPresets',deskPresets);}catch(e){}
 try{if(typeof deskPage!=='undefined')deskPage=0;}catch(e){}
 if(d.icon&&typeof setIconShape==='function')setIconShape(d.icon,true);
 if(typeof applyDeskInk==='function')applyDeskInk(d.ink||'',true);
 if(d.theme&&THEMES[d.theme]&&typeof applyTheme==='function')applyTheme(d.theme);
 if(d.wp&&d.wp!=='keep'&&typeof applyWp==='function')applyWp(d.wp);
 try{if(typeof save==='function')save();}catch(e){}
 try{renderDesktop();if(typeof syncCmpFrames==='function')syncCmpFrames();}catch(e){}
 renderDeskPresets();
 if(!silent){toast('已回到「'+p.name+'」');home();}
}
function deskRenamePreset(id){
 const p=deskPresets.filter(function(x){return x.id===id;})[0];if(!p)return;
 modal('<h3>改名</h3><input id="dpReName" value="'+esc(p.name)+'">'
  +'<div class="row" style="gap:8px;margin-top:12px"><button class="btn full" onclick="(function(){const v=document.getElementById(\'dpReName\').value.trim();if(v)p2name(\''+id+'\',v);closeModal()})()">確定</button>'
  +'<button class="btn full ghost" onclick="closeModal()">取消</button></div>');
}
function p2name(id,v){const p=deskPresets.filter(function(x){return x.id===id;})[0];if(!p)return;p.name=String(v).slice(0,20);dpSave();}
function deskDeletePreset(id){
 const p=deskPresets.filter(function(x){return x.id===id;})[0];if(!p)return;
 deskPresets=deskPresets.filter(function(x){return x.id!==id;});
 dpSave();toast('已刪除「'+p.name+'」');
}
function renderDeskPresets(){
 const box=document.getElementById('deskPresetRow');if(!box)return;
 if(!deskPresets.length){box.innerHTML='<div style="font-size:11px;color:var(--ink-soft)">還沒有存過的桌面。點「＋ 儲存目前桌面」存第一套。</div>';return;}
 box.innerHTML=deskPresets.map(function(p){
  return '<div class="dp-chip'+(p.cur?' on':'')+'"><span class="dp-n" onclick="deskApplyPreset(\''+p.id+'\')">'+esc(p.name)+'</span>'
   +'<span class="dp-c">'+((p.data&&p.data.items)?p.data.items.length:0)+'件</span>'
   +'<span class="dp-x" onclick="deskRenamePreset(\''+p.id+'\')">✎</span>'
   +'<span class="dp-x" onclick="deskDeletePreset(\''+p.id+'\')">✕</span></div>';
 }).join('');
}

function openAddCustomWidgetModal(){
  modal(`<h3>添加自定義桌面組件</h3>
  <label class="lbl">組件類型</label>
  <select id="acwType" onchange="switchAcwTypeInput(this.value)">
    <option value="image">🖼️ 圖片組件 (相冊導入)</option>
    <option value="html">💻 HTML / CSS 代碼組件</option>
  </select>

  <label class="lbl">組件尺寸大小</label>
  <select id="acwSize">
    <option value="2x2">2 × 2 (半屏方塊 · 佔2列)</option>
    <option value="4x2" selected>4 × 2 (全屏橫幅 · 佔4列)</option>
    <option value="4x4">4 × 4 (大方塊 · 佔4列)</option>
    <option value="1x1">1 × 1 (迷你小圖 · 佔1列)</option>
  </select>

  <div id="acwImageArea">
    <label class="lbl">選擇組件圖片</label>
    <button class="btn ghost full sm" style="margin-bottom:10px" onclick="document.getElementById('acwImgFile').click()">從相冊選取圖片</button>
    <div id="acwImgPrev" style="text-align:center;margin-bottom:10px"></div>
    <input type="file" id="acwImgFile" accept="image/*" style="display:none" onchange="handleAcwImageChosen(this)">
  </div>

  <div id="acwHtmlArea" style="display:none">
    <label class="lbl">粘貼自定義 HTML / CSS 代碼</label>
    <textarea id="acwHtmlCode" style="min-height:90px" placeholder="<div><p style='color:red;'>自定義組件</p></div>"></textarea>
  </div>

  <div class="row" style="gap:8px;margin-top:10px">
    <button class="btn full" onclick="submitAddCustomWidget()">加入桌面</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}

let tmpAcwImg=null;
function switchAcwTypeInput(v){
  document.getElementById('acwImageArea').style.display=v==='image'?'block':'none';
  document.getElementById('acwHtmlArea').style.display=v==='html'?'block':'none';
}
function handleAcwImageChosen(inp){
  const f=inp.files[0];if(!f)return;
  compress(f,d=>{
    tmpAcwImg=d;
    document.getElementById('acwImgPrev').innerHTML=`<img src="${d}" style="max-height:80px;border-radius:10px">`;
  });
}

function submitAddCustomWidget(){
  const wType=document.getElementById('acwType').value;
  const sz=document.getElementById('acwSize').value;
  let span=4;
  if(sz==='2x2')span=2;
  if(sz==='1x1')span=1;

  let content='';
  if(wType==='image'){
    if(!tmpAcwImg)return toast('請先從相冊選擇一張圖片');
    content=tmpAcwImg;
  }else{
    content=document.getElementById('acwHtmlCode').value.trim();
    if(!content)return toast('請填寫 HTML 代碼');
  }

  const newWid='cw_'+Date.now();
  customWidgets.push({id:newWid,wType,sz,span,content});
  desktopItems.push({type:'custom_widget',widgetId:newWid,span,sz});
  tmpAcwImg=null;
  save();closeModal();renderDesktop();renderBeauty();toast('已成功將自定義組件添加至桌面！');
}

function deleteCustomWidgetDirect(wid){
  if(!confirm('確定要刪除這個自定義組件嗎？'))return;
  customWidgets=customWidgets.filter(w=>w.id!==wid);
  desktopItems=desktopItems.filter(item=>!(item.type==='custom_widget'&&item.widgetId===wid));
  save();renderDesktop();renderBeauty();toast('已刪除組件');
}

// 預設系統組件開關切換
function toggleWidgetOpt(wKey){
  widgetConfig[wKey]=!widgetConfig[wKey];
  const itemType='widget_'+wKey;
  const reg=CMP_WIDGETS.find(x=>'cmp_'+x.key===wKey);
  const sz=reg?reg.sz:'4x2';
  const exists=desktopItems.some(it=>it.type===itemType);

  if(widgetConfig[wKey] && !exists){
    desktopItems.unshift({type:itemType,span:4,sz:sz});
  }else if(!widgetConfig[wKey] && exists){
    desktopItems=desktopItems.filter(it=>it.type!==itemType);
  }

  save();renderDesktop();renderBeauty();
  toast(widgetConfig[wKey]?`已將組件添加至桌面！`:`已從桌面移除組件`);
}

// 應用圖標替換邏輯
function renderAppIconChanger(){
  const L=document.getElementById('appIconChangeList');
  if(!L)return;
  L.innerHTML=Object.keys(APP_INFO_MAP).map(key=>{
    const info=APP_INFO_MAP[key]||{name:key,iconSvg:'📱'};
    const customImg=customAppIcons[key];
    const prevHtml=customImg?`<img src="${customImg}">`:info.iconSvg;
    return`<div class="icon-change-card">
      <div class="icon-change-left">
        <div class="icon-prev-box">${prevHtml}</div>
        <div>
          <div style="font-size:13.5px;font-weight:700">${info.name}</div>
          <div style="font-size:11px;color:var(--ink-soft)">${customImg?'自定義圖片':'系統默認'}</div>
        </div>
      </div>
      <div class="row" style="gap:6px">
        <button class="btn sm" onclick="triggerChangeAppIcon('${key}')">更換圖片</button>
        ${customImg?`<button class="btn sm ghost" onclick="resetSingleAppIcon('${key}')">復原</button>`:''}
      </div>
    </div>`;
  }).join('');
}

function triggerChangeAppIcon(appKey){
  targetAppToChangeIcon=appKey;
  document.getElementById('iconUploadInput').click();
}

function handleAppIconUploaded(inp){
  const f=inp.files[0];if(!f||!targetAppToChangeIcon)return;
  compress(f,d=>{
    customAppIcons[targetAppToChangeIcon]=d;
    save();
    renderDesktop();
    renderAppIconChanger();
    toast(`已成功更換「${APP_INFO_MAP[targetAppToChangeIcon]?.name}」的桌面圖標！`);
    targetAppToChangeIcon=null;
    inp.value='';
  });
}

function resetSingleAppIcon(key){
  delete customAppIcons[key];
  save();renderDesktop();renderAppIconChanger();toast('已恢復默認圖標');
}

function resetAllAppIcons(){
  if(!confirm('確定要復原所有應用的默認圖標嗎？'))return;
  customAppIcons={};
  save();renderDesktop();renderAppIconChanger();toast('已恢復所有默認圖標');
}

