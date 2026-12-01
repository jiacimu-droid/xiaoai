// ===== BEAUTY (GLOBAL 大擴充主題配色與字體) =====
const THEMES={
'莫蘭迪':{'--bg':'#f2ede8','--paper':'#fbf8f5','--ink':'#5c5450','--ink-soft':'#948a84','--line':'#e3dad3','--rose-deep':'#b28684','--sage-deep':'#8a9a7c','--sand':'#d9c6a8'},
'馬卡龍':{'--bg':'#fff5f8','--paper':'#ffffff','--ink':'#5b4a52','--ink-soft':'#a68b95','--line':'#ffd9e6','--rose-deep':'#ff8fab','--sage-deep':'#7fdba0','--sand':'#fff2b3'},
'黑白簡約':{'--bg':'#ffffff','--paper':'#fafafa','--ink':'#111111','--ink-soft':'#6b6b6b','--line':'#e5e5e5','--rose-deep':'#000000','--sage-deep':'#000000','--sand':'#eeeeee'},
'霧藍':{'--bg':'#eef2f4','--paper':'#fbfdfe','--ink':'#3f4d55','--ink-soft':'#8397a0','--line':'#dde6ea','--rose-deep':'#6d8b99','--sage-deep':'#5f8a94','--sand':'#c7d6d9'},
'落櫻甜粉':{'--bg':'#fcf0f2','--paper':'#ffffff','--ink':'#5e454b','--ink-soft':'#a3828a','--line':'#f5d5db','--rose-deep':'#e07a8b','--sage-deep':'#e07a8b','--sand':'#fce3e7'},
'抹茶青竹':{'--bg':'#edf3ec','--paper':'#f9fcf8','--ink':'#3b4a3a','--ink-soft':'#788a76','--line':'#d5e3d3','--rose-deep':'#6d8c6b','--sage-deep':'#5b7d59','--sand':'#cde0ca'},
'焦糖琥珀':{'--bg':'#f7f0e8','--paper':'#fffcf7','--ink':'#544232','--ink-soft':'#99816d','--line':'#e8d6c3','--rose-deep':'#b87333','--sage-deep':'#9e622b','--sand':'#ebd8c5'},
'薰衣草紫':{'--bg':'#f3f0f7','--paper':'#faf8fc','--ink':'#473f54','--ink-soft':'#867b96','--line':'#ded6e8','--rose-deep':'#8a73ad','--sage-deep':'#7b62a3','--sand':'#e4dcf0'},
'暗夜極光':{'--bg':'#1a1d20','--paper':'#24292e','--ink':'#e6edf3','--ink-soft':'#8b949e','--line':'#30363d','--rose-deep':'#58a6ff','--sage-deep':'#3fb950','--sand':'#30363d'},
'薄荷奶綠':{'--bg':'#e9f5f1','--paper':'#f6fcf9','--ink':'#2d4a41','--ink-soft':'#6e9187','--line':'#cbe5dc','--rose-deep':'#4db6ac','--sage-deep':'#38988f','--sand':'#c2e3d8'},
'日落橘海':{'--bg':'#fef3ea','--paper':'#fffaf5','--ink':'#523624','--ink-soft':'#9c775d','--line':'#fadcc4','--rose-deep':'#f27a44','--sage-deep':'#e56a32','--sand':'#f5ccab'},
'深海靜謐':{'--bg':'#e8eff7','--paper':'#f4f8fd','--ink':'#24374d','--ink-soft':'#647b96','--line':'#c9d9eb','--rose-deep':'#4a7bb0','--sage-deep':'#3b6899','--sand':'#c4d5ea'},
'奶油杏子':{'--bg':'#fcf5eb','--paper':'#fffdf9','--ink':'#4f4130','--ink-soft':'#968269','--line':'#f0dec3','--rose-deep':'#d49f57','--sage-deep':'#c48c40','--sand':'#e8d0aa'},
'青檸氣泡':{'--bg':'#eef7ef','--paper':'#f9fdf8','--ink':'#32503c','--ink-soft':'#71917c','--line':'#d3ead7','--rose-deep':'#5fae74','--sage-deep':'#43a06b','--sand':'#cfe9d4'},
'海鹽芝士':{'--bg':'#f4f3ec','--paper':'#fdfcf6','--ink':'#4a4a41','--ink-soft':'#8d8d7f','--line':'#e2e0d0','--rose-deep':'#7fa6b8','--sage-deep':'#5f8ba3','--sand':'#e9e2c8'},
'黑糖奶茶':{'--bg':'#f6efe8','--paper':'#fdf8f3','--ink':'#4b3a2e','--ink-soft':'#95806e','--line':'#e6d6c6','--rose-deep':'#a56a45','--sage-deep':'#8a5a3c','--sand':'#e8d5bd'},
'栗子可可':{'--bg':'#efe6e0','--paper':'#f9f3f0','--ink':'#42302b','--ink-soft':'#8a6f66','--line':'#dbc8c0','--rose-deep':'#8c5a4a','--sage-deep':'#6f4436','--sand':'#e2cdbf'},
'青瓷月白':{'--bg':'#eaf2f1','--paper':'#f7fbfa','--ink':'#2f4a49','--ink-soft':'#6f8f8d','--line':'#cfe2df','--rose-deep':'#4f8f88','--sage-deep':'#3d7c76','--sand':'#cfe4e0'},
'灰藍霧港':{'--bg':'#eceef2','--paper':'#f8f9fb','--ink':'#38404e','--ink-soft':'#7b8595','--line':'#d8dce4','--rose-deep':'#5b718f','--sage-deep':'#486182','--sand':'#dbe0e8'},
'櫻桃粉霜':{'--bg':'#fdf0f3','--paper':'#fffafc','--ink':'#5a3b45','--ink-soft':'#a07e88','--line':'#f4d8df','--rose-deep':'#d8506f','--sage-deep':'#b84a63','--sand':'#f8dfe4'},
'暗夜色櫻':{'--bg':'#1b1720','--paper':'#252029','--ink':'#ece4f2','--ink-soft':'#9d92a8','--line':'#332b3a','--rose-deep':'#f472b6','--sage-deep':'#a78bfa','--sand':'#332b3a'}
};

const WPS=['none','linear-gradient(160deg,#f2ede8,#e6dcd2)','linear-gradient(160deg,#fbe8ef,#e8dff5)','linear-gradient(160deg,#e3ecef,#d6e2e0)','linear-gradient(160deg,#f5efe3,#e8ddc8)','linear-gradient(160deg,#fdfbfb,#ebedee)','linear-gradient(160deg,#fce3e7,#e8eaec)','linear-gradient(160deg,#e0f2fe,#bae6fd)','linear-gradient(160deg,#fef3c7,#fde68a)'];

const FONTS={
  '默認':'"PingFang SC","Microsoft YaHei",sans-serif',
  '圓潤黑體':'"Yuanti SC","Microsoft YaHei",sans-serif',
  '復古宋體':'"Songti SC","SimSun",serif',
  '優雅楷體':'"Kaiti SC","KaiTi",serif',
  '日系文藝':'"Hiragino Mincho ProN","Yu Mincho",serif',
  '極簡無襯線':'"Helvetica Neue",Arial,sans-serif',
  '手寫可愛體':'"Caveat","Comic Sans MS",cursive',
  '打字機復古':'"Courier New",Courier,monospace',
  '溫暖黑體':'"苹方-简","苹方",sans-serif'
};

function switchBeautyTab(t){
  document.querySelectorAll('.beauty-tab-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('btTabTheme').classList.toggle('active',t==='theme');
  document.getElementById('btTabWidgets').classList.toggle('active',t==='widgets');
  document.getElementById('btTabIcons').classList.toggle('active',t==='icons');

  document.getElementById('beautyPaneTheme').style.display=t==='theme'?'block':'none';
  document.getElementById('beautyPaneWidgets').style.display=t==='widgets'?'block':'none';
  document.getElementById('beautyPaneIcons').style.display=t==='icons'?'block':'none';
}

function loadBeauty(){
  const t=DB.get('theme','莫蘭迪');applyTheme(t);
  const wp=DB.get('wp','none');applyWp(wp);
  const f=DB.get('font','默認');applyFont(f);
  const sh=DB.get('iconShape','round');setIconShape(sh,true);
  applyDeskInk(DB.get('deskTextColor',''),true);
}

function applyTheme(name){
  const t=THEMES[name];if(!t)return;
  Object.entries(t).forEach(([k,v])=>document.documentElement.style.setProperty(k,v));
  DB.set('theme',name);
}
function applyWp(v){
  const h=document.getElementById('home');
  const isNone=(!v||v==='none');
  // 关键：只能用 background-image，不能再用 background 简写（简写会把 background-size 重置成 auto，导致图片按原始像素显示＝被放大）
  h.style.backgroundImage=isNone?'':(/^(url|linear-gradient|radial-gradient)/.test(v)?v:`url(${v})`);
  h.style.backgroundSize='cover';
  h.style.backgroundPosition='center center';
  h.style.backgroundRepeat='no-repeat';
  try{DB.set('wp',v)}catch(e){toast('壁紙太大，瀏覽器存不下了，換一張小一點的圖吧');}
}
function applyFont(name){document.documentElement.style.setProperty('--font',FONTS[name]);DB.set('font',name)}
const IC_SHAPES=[['round','圓角方形'],['circle','圓形'],['rect','直角方形'],['tall','長方形'],['pill','長圓形'],['diamond','菱形'],['origin','原圖形狀']];
const IC_CLS=['sq','sq-rect','sq-tall','sq-pill','sq-diamond','sq-origin'];
function icShapeClass(s){
  if(s==='circle')return 'sq';
  if(!s||s==='round')return '';
  return 'sq-'+s;
}
function setIconShape(s,silent){
  if(!IC_SHAPES.some(function(x){return x[0]===s}))s='round';
  const cls=icShapeClass(s);
  document.querySelectorAll('.desk-grid .ic').forEach(e=>{
    IC_CLS.forEach(function(c){e.classList.remove(c);});
    if(cls)e.classList.add(cls);
  });
  document.querySelectorAll('#icShapeRow .btn').forEach(function(b){
    b.classList.toggle('ghost',b.getAttribute('data-sh')!==s);
  });
  if(!silent){try{DB.set('iconShape',s);}catch(e){}const f=IC_SHAPES.filter(function(x){return x[0]===s})[0];toast('圖標外形：'+(f?f[1]:'圓角方形'));}
}
/* ---- 桌面文字顏色（app 名稱等） ---- */
const DESK_INKS=[['','跟隨主題'],['#ffffff','純白'],['#f5f5f5','米白'],['#111111','純黑'],['#4b3a2e','深咖'],['#5c5450','霧灰'],['#3f4d55','霧藍'],['#5e454b','莓紫'],['#2d4a41','松綠'],['#b8476a','桃紅'],['#c9a227','麥金'],['#7b5aa6','紫羅蘭']];
function __inkLum(hex){
  const m=/^#?([0-9a-f]{6})$/i.exec(String(hex||'').trim());
  if(!m)return 0;
  const v=parseInt(m[1],16);
  const r=(v>>16&255)/255,g=(v>>8&255)/255,b=(v&255)/255;
  return 0.2126*r+0.7152*g+0.0722*b;
}
function applyDeskInk(v,silent){
  const st=document.documentElement.style;
  v=String(v||'').trim();
  if(!v||v==='auto'){st.removeProperty('--desk-ink');st.removeProperty('--desk-sh');v='';}
  else{
    st.setProperty('--desk-ink',v);
    st.setProperty('--desk-sh',__inkLum(v)>0.55?'0 1px 3px rgba(0,0,0,.6)':'0 1px 2px rgba(255,255,255,.65)');
  }
  if(!silent){try{DB.set('deskTextColor',v);}catch(e){toast('顏色存不下去');}renderDeskInkRow();}
}
function renderDeskInkRow(){
  const row=document.getElementById('deskInkRow');if(!row)return;
  const cur=DB.get('deskTextColor','');
  row.innerHTML=DESK_INKS.map(function(x){
    const v=x[0];
    if(!v)return '<div class="ink-swatch auto '+(cur?'':'on')+'" onclick="applyDeskInk(\'\')">自動</div>';
    return '<div class="ink-swatch '+(cur===v?'on':'')+'" style="background:'+v+';color:'+(__inkLum(v)>0.55?'#333':'#fff')+'" onclick="applyDeskInk(\''+v+'\')" title="'+x[1]+'">Aa</div>';
  }).join('')+'<label class="ink-swatch auto" style="padding:0;overflow:hidden" title="自選顏色"><input type="color" id="deskInkPick" value="'+(cur||'#5c5450')+'" style="width:100%;height:100%;border:0;background:transparent;padding:0" onchange="applyDeskInk(this.value)"></label>';
}
// 通用：讀圖並等比縮放到 max 邊長，避免原圖塞進 localStorage 爆掉
function readImageScaled(file,max,cb,Q){
  Q=Q||0.92;
  const r=new FileReader();
  r.onload=()=>{
    const img=new Image();
    img.onload=()=>{
      let w=img.width,h=img.height;
      if(w>h&&w>max){h=h*max/w;w=max}
      else if(h>=w&&h>max){w=w*max/h;h=max}
      const cv=document.createElement('canvas');
      cv.width=Math.round(w);cv.height=Math.round(h);
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      cb(cv.toDataURL('image/jpeg',Q));
    };
    img.onerror=()=>toast('這張圖片讀不出來，換一張試試');
    img.src=r.result;
  };
  r.readAsDataURL(file);
}

function uploadWp(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  readImageScaled(f,1600,d=>{
    applyWp('url('+d+')');
    renderBeauty();
    toast('壁紙已更換');
  });
  inp.value='';
}

function renderBeauty(){
  const curT=DB.get('theme','莫蘭迪');
  document.getElementById('themeRow').innerHTML=Object.keys(THEMES).map(n=>`<div class="sw ${n===curT?'sel':''}" style="background:${THEMES[n]['--sage-deep']}" onclick="applyTheme('${n}');renderBeauty()" title="${n}">${n.slice(0,2)}</div>`).join('');
  const curW=DB.get('wp','none');
  document.getElementById('wpRow').innerHTML=WPS.map(w=>`<div class="wp ${w===curW?'sel':''}" style="background:${w==='none'?'var(--paper)':w}" onclick="applyWp('${w}');renderBeauty()"></div>`).join('');
  renderDeskInkRow();
  const curF=DB.get('font','默認');
  document.getElementById('fontList').innerHTML=Object.keys(FONTS).map(n=>`<div class="font-opt ${n===curF?'sel':''}" style="font-family:${FONTS[n]}" onclick="applyFont('${n}');renderBeauty()">${n} — 治癒系小手機 Aa 123</div>`).join('');

  const tgClock=document.getElementById('tgWgtClock');
  if(tgClock)tgClock.classList.toggle('on',!!widgetConfig.clock);
  const tgMemo=document.getElementById('tgWgtMemo');
  if(tgMemo)tgMemo.classList.toggle('on',!!widgetConfig.memo);
  const tgKbd=document.getElementById('tgWgtKeyboard');
  if(tgKbd)tgKbd.classList.toggle('on',!!widgetConfig.keyboard);
  const tgWt=document.getElementById('tgWgtWeather');
  if(tgWt)tgWt.classList.toggle('on',!!widgetConfig.weather);

  renderDeskPresets();
  // 渲染自定義組件管理列表
  const mList=document.getElementById('customWidgetListManage');
  if(mList){
    if(!customWidgets.length){
      mList.innerHTML='<div style="font-size:12px;color:var(--ink-soft);padding:6px 0">暫無添加的自定義組件，點上方按鈕添加</div>';
    }else{
      mList.innerHTML=customWidgets.map((cw,i)=>`<div class="card" style="padding:10px 12px;margin-bottom:8px">
        <div class="row" style="justify-content:space-between">
          <div>
            <div style="font-size:13px;font-weight:700">${cw.wType==='image'?'🖼️ 圖片組件':'💻 HTML 代碼組件'} (${cw.sz})</div>
            <div style="font-size:11px;color:var(--ink-soft);margin-top:2px">${cw.wType==='image'?'相冊圖片':'自定義代碼片段'}</div>
          </div>
          <button class="btn sm dg" onclick="deleteCustomWidgetDirect('${cw.id}')">刪除</button>
        </div>
      </div>`).join('');
    }
  }

  renderAppIconChanger();
  renderCmpList();
  renderCmpImgPanel();
}

// INIT
loadBeauty();
renderDesktop();

