
/* 啟動即套用：全屏模式 / 蘋果適配 */
try{applyAppleMode();}catch(e){}
try{applyFsMode();}catch(e){}
try{deskNavUpdate();}catch(e){}

/* First paint is committed only after the desktop's stored appearance is ready.
   No fixed splash duration: local data and visible image decoding can finish immediately. */
(function(){
 let shown=false;
 function waitForImage(img){
  if(!img)return Promise.resolve();
  try{
   if(typeof img.decode==='function')return img.decode().catch(()=>{});
   if(img.complete)return Promise.resolve();
   return new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});});
  }catch(_){return Promise.resolve();}
 }
 window.xaRevealStartup=async function(){
  if(shown)return;
  shown=true;
  try{
   if(typeof renderDesktop==='function')renderDesktop();
   if(typeof syncCmpFrames==='function')syncCmpFrames();
   if(typeof deskNavUpdate==='function')deskNavUpdate();
   const track=document.getElementById('deskTrack');
   const page=track&&track.children[Math.max(0,typeof deskPage==='number'?deskPage:0)];
   const visibleImgs=page?Array.from(page.querySelectorAll('img')):[];
   const wp=document.getElementById('home')?.style.backgroundImage||'';
   const match=wp.match(/^url\(["']?(.*?)["']?\)$/);
   if(match&&match[1]){const img=new Image();img.src=match[1];visibleImgs.push(img);}
   // Broken/remote images may not respond; they must never lock the whole app.
   let timer;
   await Promise.race([Promise.all(visibleImgs.map(waitForImage)),new Promise(r=>{timer=setTimeout(r,1800);})]);
   clearTimeout(timer);
  }catch(e){console.warn('桌面首屏恢复失败',e);}
  finally{document.documentElement.removeAttribute('data-xa-starting');}
 };
})();
