
/* ================= 約會全套狀態美化：落梅 / 古風（v1184→1185） =================
   版頭在 AI 正文之前，狀態卡在正文之後；兩套都來自用戶提供的组件文件。 */
var DS_UID = 0;
var DS_GLYPH = ['勾','挑','抹','挑','撮','注','上','尺','工','凡','六'];
var DS_SCALE = ['宮','商','角','徵','羽'];
var DS_MODE  = ['慢板','入拍','散序'];
var DS_KICK  = ['今夜雪','寒江雨','落花風','舊時月','長亭雪','隔水聞笛'];
var DS_TUNEC = ['黃鐘','太簇','姑洗','蕤賓','夷則','無射','夾鐘','林鐘'];
var DS_NOTE  = ['未寄出的信','天明獨自掃雪','隔江聽見笛聲','把燈留到三更','雪落滿肩不語'];
var DS_HEX   = ['☵坎水 暗流無聲','☲離火 焚音','☶艮山 止於無言','☴巽風 未斷','☳震雷 初動'];
var DS_ALB   = ['長夜將盡','舊書店後篇','雪落滿山','門前落花','深夜回信','隔水有人吹笛'];
var DS_SUB   = ['成調三闋 · 雪夜','殘譜未校 · 燈下','舊錄 · 三更','手稿 · 未署名'];
var DS_TAG   = ['未校','殘譜','手抄','孤本'];
var DS_SONG  = ['碣石調 · 幽蘭','廣陵止息','平沙落雁','梅花三弄','陽關三疊'];
var DS_LINE  = ['他頭也沒抬','雪落在肩上沒有化','燈還亮著','我把信壓在書下','風把門吹開又關上','他先一步下樓'];
var DS_WEA   = ['朔風凜冽','夜來雪','微雨','陰','風起','月明','雪止'];
var DS_DAY   = ['歲在甲辰 · 冬','壬寅冬 · 記','丙午 · 三月','庚申 · 秋深','癸卯 · 暮春'];
var DS_BIG   = ['不歸','未寄','掃雪','關門','聽笛','留燈'];
function dsH(s){s=String(s==null?'':s);var h=2166136261,i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return Math.abs(h);}
function dsPick(a,seed){return a[dsH(seed)%a.length];}
var DS_CN='零一二三四五六七八九十';
function dsCn(n){n=Math.abs(parseInt(n,10)||0)%100;if(n<10)return DS_CN.charAt(n);if(n<20)return '十'+(n%10?DS_CN.charAt(n%10):'');return DS_CN.charAt(Math.floor(n/10))+'十'+(n%10?DS_CN.charAt(n%10):'');}
function dsTpl(k){var n=document.getElementById('dsTpl_'+k);return n?n.innerHTML:'';}
function dsUid(html){
 DS_UID++;var s='_d'+DS_UID;
 html=String(html).replace(/ id="([A-Za-z0-9_\-]+)"/g,function(m,id){return ' id="'+id+s+'"';});
 html=html.replace(/url\(#([A-Za-z0-9_\-]+)\)/g,'url(#$1'+s+')');
 html=html.replace(/(xlink:)?href="#([A-Za-z0-9_\-]+)"/g,function(m,p,id){return (p||'href')+'="#'+id+s+'"';});
 return html;
}
function dsFill(html,map){
 return String(html).replace(/<!--SLOT:([A-Za-z0-9_]+)-->([\s\S]*?)<!--\/SLOT:\1-->/g,function(m,k,def){
  var v=map[k];
  if(v==null||v===false||v==='')return def;
  return esc(String(v));
 });
}
function dsBox(kind,inner,cap){
 return '<div class="ds-wrap ds-'+kind+'">'+inner+(cap?('<span class="ds-cap">'+esc(cap)+'</span>'):'')+'</div>';
}
function dsWho(c){return c?(c.remark||c.name||''):'';}
/* ---- 落梅：版頭（AI 說話前） ---- */
function dsLmHead(st,c){
 var t=dsTpl('lm_head'); if(!t)return '';
 st=st||{}; var sd=dsWho(c)+'|lmh|'+(st._k||'');
 var m={
  bannerArchiveNo:'卷'+dsCn(dsH(sd+'a')%99+1),
  bannerCipher:st.hc||dsPick(['寒·七','雪·三','梅·九','月·五','歸·二'],sd+'c'),
  bannerKicker:st.hk||dsPick(DS_KICK,sd+'k'), bannerHeadline:st.hl||dsPick(DS_BIG,sd+'l'), bannerLead:st.hd||dsPick(DS_LINE,sd+'e'),
  bannerVerse1:st.v1||DS_LINE[dsH(sd+'v')%6], bannerVerse2:st.v2||DS_LINE[(dsH(sd+'v')+1)%6], bannerVerse3:st.v3||DS_LINE[(dsH(sd+'v')+2)%6],
  bannerPunch:st.hp||dsPick(DS_KICK,sd+'p'),
  bannerGhostChar:st.hg||dsPick(['寒','雪','梅','月','靜','愁','歸'],sd+'g'),
  bannerTuneMode:st.hm||dsPick(DS_TUNEC,sd+'t'),
  bannerStampSeal:st.hs||'平安', bannerStampHollow:st.hh||'不寐',
  bannerPlumNote1:'卷', bannerPlumNote2:'第'+dsCn(dsH(sd+'n')%40+1)+'頁',
  bannerFootNote:st.hf||dsPick(DS_NOTE,sd+'f'),
  bannerEndMark:'終'
 };
 return dsBox('lm',dsUid(dsFill(t,m)));
}
/* ---- 落梅：此刻音律（AI 說話後） ---- */
function dsLmTail(st,c){
 var t=dsTpl('lm_tail'); if(!t)return '';
 st=st||{}; var sd=dsWho(c)+'|lmt|'+(st._k||''),i,mg={};
 for(i=1;i<=11;i++)mg['playerGlyph'+i]=DS_GLYPH[(dsH(sd+'g'+i))%DS_GLYPH.length];
 for(i=1;i<=5;i++)mg['playerPipeScale'+i]=DS_SCALE[(i+dsH(sd+'s'))%5];
 var m={
  playerBoardTitle:'此刻音律',
  playerAlbumTitle:st.pl||dsPick(DS_ALB,sd+'A'), playerAlbumSub:st.tm||dsPick(DS_SUB,sd+'S'), playerAlbumTag:st.we||dsPick(DS_TAG,sd+'T'),
  playerScoreName:st.song||dsPick(DS_SONG,sd+'G'), playerPipeLabel:'律管',
  playerTrackName1:st.ac||DS_LINE[dsH(sd+'k')%6], playerTrackDesc1:'眼下', playerTrackMode1:DS_MODE[0],
  playerTrackName2:st.mo||DS_LINE[(dsH(sd+'k')+1)%6], playerTrackDesc2:'心裡', playerTrackMode2:DS_MODE[1],
  playerTrackName3:st.wr||DS_LINE[(dsH(sd+'k')+2)%6], playerTrackDesc3:'身上', playerTrackMode3:DS_MODE[2],
  playerPickTxt1:'上疊', playerPickTxt2:'下疊', playerVolLabel:'音量',
  playerCanopySeal1:'律', playerCanopySeal2:'呂'
 };
 for(var k in mg)m[k]=mg[k];
 return dsBox('lm',dsUid(dsFill(t,m)),st.os?('「'+st.os+'」'):dsPick(DS_NOTE,sd+'n'));
}
/* ---- 古風：版頭（AI 說話前） ---- */
function dsGfHead(st,c){
 var t=dsTpl('gf_head'); if(!t)return '';
 st=st||{}; var sd=dsWho(c)+'|gfh|'+(st._k||'');
 var m={
  zis_date:st.gd||('歲在 · '+dsPick(['甲辰','乙巳','丙午','丁未','庚申','壬寅'],sd+'d')+' · 記'+dsWho(c).slice(0,2)),
  zis_stamp:st.gs||dsPick(['殘','憶','密','絕','靜'],sd+'g'),
  verse1:st.gv1||DS_LINE[dsH(sd+'v')%6], verse2:st.gv2||DS_LINE[(dsH(sd+'v')+1)%6], verse_main:st.gm||dsPick(DS_BIG,sd+'m'),
  zis_annotation:st.ga||dsPick(DS_NOTE,sd+'a')
 };
 return dsBox('gf',dsUid(dsFill(t,m)));
}
/* ---- 古風：天氣心境（AI 說話後） ---- */
function dsGfTail(st,c){
 var t=dsTpl('gf_tail'); if(!t)return '';
 st=st||{}; var sd=dsWho(c)+'|gft|'+(st._k||'');
 var m={
  scen_word:st.gw||String(st.mo||'無語').slice(0,2),
  scen_date:st.gt||st.tm||dsPick(DS_DAY,sd+'d'), scen_weather:st.gq||st.we||dsPick(DS_WEA,sd+'q'), scen_title:st.gp||st.pl||dsPick(DS_ALB,sd+'p'),
  scen_hex:st.gg||dsPick(DS_HEX,sd+'h'), scen_stamp:st.gz||st.gs||'記',
  scen_roll:st.gr||('卷錄 · '+dsCn(dsH(sd+'r')%60+1)),
  scen_note:st.gn||st.wr||st.ac||dsPick(DS_LINE,sd+'n')
 };
 return dsBox('gf',dsUid(dsFill(t,m)),st.os?('「'+st.os+'」'):'');
}
/* ---- 狀態卡載入 / 失敗 ---- */
function dsPending(st,kind){
 if(st&&st.error)return dsBox(kind,'<div class="ds-err">狀態美化生成失敗，下一則會再試。</div>');
 return dsBox(kind,'<div class="ds-load">狀態美化生成中 …</div>');
}
function dsTailHtml(st){
 var k=(st&&st.style==='gf')?'gf':'lm';
 if(!st||st.loading||st.error)return dsPending(st,k);
 return k==='gf'?dsGfTail(st,cur):dsLmTail(st,cur);
}
function statusHead(st){
 if(!st||!st.style)return '';
 if(st.style!=='lm'&&st.style!=='gf')return '';
 if(st.loading)return dsPending(st,st.style);
 if(st.error)return '';
 return st.style==='gf'?dsGfHead(st,cur):dsLmHead(st,cur);
}
/* ---- 古風粒子：只在卡片可見時跑 ---- */
function dsGfLive(root){
 try{
  if(!root||root.getAttribute('data-dslive'))return;
  root.setAttribute('data-dslive','1');
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var layer=root.querySelector('.devilZisu_particles'); if(!layer)return;
  var timer=null,io=null;
  function stop(){if(timer){clearInterval(timer);timer=null;}if(io){try{io.disconnect();}catch(e){}io=null;}}
  function spawn(){
   if(!document.body.contains(layer)){stop();return;}
   var d=document.createElement('div'); d.className='devilZisu_dust';
   var gold=Math.random()>0.6;
   d.style.background=gold?'rgba(var(--gf-accent-rgb), 0.6)':'rgba(var(--gf-ink-mute-rgb), 0.5)';
   if(gold)d.style.boxShadow='0 0 3px rgba(var(--gf-accent-rgb), 0.4)';
   d.style.left=(Math.random()*80+10)+'%'; d.style.bottom='-5px';
   layer.appendChild(d);
   var dur=3000+Math.random()*4000;
   if(d.animate){try{d.animate([{transform:'translateY(0) scale(1)',opacity:0},{opacity:1,offset:.4},{opacity:0,transform:'translateY(-'+(60+Math.random()*80).toFixed(0)+'px) translateX('+(Math.random()*40-20).toFixed(0)+'px) scale(.5)'}],{duration:dur,easing:'ease-out'});}catch(e){}}
   setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},dur);
  }
  function start(){if(timer||!document.body.contains(layer))return;spawn();timer=setInterval(function(){if(!document.hidden)spawn();},900);}
  if(window.IntersectionObserver){io=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting)start();else if(timer){clearInterval(timer);timer=null;}});},{threshold:.15});io.observe(root);}
  else start();
 }catch(e){}
}
function dsInView(root){
 try{
  if(root.getAttribute('data-dsinview'))return;
  root.setAttribute('data-dsinview','1');
  var t=root.querySelector('.devilZisu_root,.devilScenery_root'); if(!t)return;
  var f=function(){try{t.classList.add('devil_inView');}catch(e){}};
  if(window.requestAnimationFrame)requestAnimationFrame(function(){requestAnimationFrame(f);});else setTimeout(f,30);
  setTimeout(f,1600);
 }catch(e){}
}
function dsLiveScan(){
 try{
  var B=document.getElementById('dateBody'); if(!B)return;
  var ns=B.querySelectorAll('.ds-gf'),i;
  for(i=0;i<ns.length;i++){dsGfLive(ns[i]);dsInView(ns[i]);}
 }catch(e){}
}

