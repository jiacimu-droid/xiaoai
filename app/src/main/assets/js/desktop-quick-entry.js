
function openLzpcModal(){
  document.getElementById('lzpc_global_modal').classList.add('show');
  var t=document.getElementById('tgWgtLzpc'); if(t)t.classList.add('on');
}
function closeLzpcModal(){document.getElementById('lzpc_global_modal').classList.remove('show');}
function toggleLzpcPc(el){
  var on=el.classList.toggle('on');
  var idx=(typeof desktopItems!=='undefined')?desktopItems.findIndex(function(x){return x.type==='widget_lzpc'}):-1;
  if(on&&idx<0){desktopItems.splice(Math.min(2,desktopItems.length),0,{type:'widget_lzpc',span:4,sz:'4x4'});}
  if(!on&&idx>=0){desktopItems.splice(idx,1);}
  if(typeof save==='function')save();
  if(typeof applyFsMode==='function')applyFsMode();
  if(typeof renderDesktop==='function')renderDesktop();
  if(typeof toast==='function')toast(on?'已放上桌面第一頁，可長按拖動位置':'已從桌面移除');
}
