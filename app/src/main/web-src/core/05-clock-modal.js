// ===== CLOCK =====
setInterval(()=>{
  const d=new Date();
  const tStr=d.toTimeString().slice(0,5);
  const clockEl=document.getElementById('clock');
  if(clockEl)clockEl.textContent=tStr;
  const wClockTime=document.getElementById('wClockBigTime');
  if(wClockTime)wClockTime.textContent=tStr;
},1000);

// ===== MODAL =====
function modal(html){document.getElementById('modalBox').innerHTML=html;document.getElementById('mask').classList.add('on')}
function closeModal(){document.getElementById('mask').classList.remove('on')}
function toast(t){try{var el=document.getElementById('miniToast');if(!el){el=document.createElement('div');el.id='miniToast';el.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(8px);background:rgba(32,32,34,.9);color:#f4f0e7;font-size:12.5px;line-height:1.5;padding:9px 16px;border-radius:14px;z-index:99998;max-width:78vw;text-align:center;opacity:0;transition:opacity .22s ease,transform .22s ease;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.2);font-family:inherit';document.body.appendChild(el);}el.innerHTML=t;el.style.opacity='1';el.style.transform='translateX(-50%) translateY(0)';clearTimeout(el.__t);el.__t=setTimeout(function(){el.style.opacity='0';el.style.transform='translateX(-50%) translateY(8px)';},1900);}catch(e){}}

