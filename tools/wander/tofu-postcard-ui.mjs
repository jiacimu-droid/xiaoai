import {hudValue} from './hud-value.mjs';
import {TOFU_POSTCARD_KEY,TOFU_FRAME,makeTofuCard,readTofuCard,tofuState} from './tofu-postcard.mjs';
export function mountTofuPostcard({doc,plan,runtime,read,walk,hideRoutes,notice,unlocked}){
 if(!plan)return null;
 const el=(tag,text,p,id)=>{const n=doc.createElement(tag);if(id)n.id=id;if(text)n.textContent=text;p.append(n);return n;};
 const button=(text,p,id)=>{const b=el('button',text,p,id);b.type='button';return b;};
 const route=button('豆腐屋明信片',doc.querySelector('#routes .routeButtons'),'tofuRoute');route.hidden=true;
 const parent=doc.querySelector('.primary'),panel=el('section',null,parent,'tofuPostcard');parent.prepend(panel);
 panel.hidden=true;panel.setAttribute('aria-label','豆腐屋明信片');
 const label=el('p',null,panel,'tofuHint'),tools=el('div',null,panel);
 const toward=button('走到店门外',tools,'tofuWalk'),take=button('做成明信片',tools,'tofuPrint');
 const viewCard=button('看明信片',tools,'tofuView'),leave=button('先逛街',tools,'tofuLeave');
 const dialog=el('dialog',null,doc.body,'tofuCardDialog');
 const title=el('h2','豆腐屋门外',dialog);
 dialog.setAttribute('aria-label',title.textContent);
 const art=el('img',null,dialog,'tofuCardImage');art.alt='两人在原豆腐屋招牌下的实景明信片';
 button('收好',dialog,'tofuClose').onclick=()=>dialog.close();
 el('style',`
 #tofuPostcard{background:#253440f2;color:#ffe9c9;border:1px solid #b79160;border-radius:9px;padding:5px 7px;max-width:min(240px,45vw)}
 #tofuPostcard p{margin:0 0 4px;font-size:12px}#tofuPostcard div{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:4px}
 #tofuPostcard button{min-height:30px;padding:5px 7px}#tofuPrint{background:#ead29d;color:#281e10;font-weight:700}
 #tofuCardDialog{color:#f5e7c9;background:#24313d;border:1px solid #b79160;border-radius:12px;text-align:center;max-width:92vw;padding:10px}
 #tofuCardDialog::backdrop{background:#101724ba}#tofuCardDialog h2{font-size:15px;margin:0 0 5px}
 #tofuCardDialog img{display:block;width:min(70vw,720px);max-height:65dvh;object-fit:contain;margin:0 auto 5px}
 #tofuCardDialog button{min-height:32px}
 `,doc.head);
 let active=false,pending=false,serial=0,marker=null,goal=null,record=null,cardUrl=null;
 try{record=readTofuCard(localStorage.getItem(TOFU_POSTCARD_KEY));}catch{}
 const state=()=>{const p=read(),s=runtime.status();return tofuState(plan,p.view,{chapter:p.side?.index,unlocked:unlocked(),loaded:s.loaded,sign:s.tofuSign});};
 const point=s=>!s?.player?['player',plan.player]:!s?.companion?['companion',plan.companion]:null;
 function go(s){const n=point(s);if(n&&!walk(n[0],n[1].id))notice('这会儿走不到，往旁边挪一步再试。');}
 function pause(){active=false;serial++;marker=goal=null;panel.hidden=true; if(dialog.open)dialog.close();}
 function open(){
  if(!record||doc.hidden||dialog.open)return;
  if(cardUrl)URL.revokeObjectURL(cardUrl);
  cardUrl=URL.createObjectURL(new Blob([Uint8Array.from(atob(record.jpeg),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
  art.src=cardUrl;dialog.showModal();
 }
 dialog.addEventListener('close',()=>{art.removeAttribute('src');if(cardUrl)URL.revokeObjectURL(cardUrl);cardUrl=null;});
 route.onclick=()=>{const s=state();if(!s)return;active=true;hideRoutes();go(s);};
 toward.onclick=()=>{if(!pending)go(state());};
 viewCard.onclick=open;leave.onclick=pause;
 take.onclick=async()=>{
  if(!active||pending||doc.hidden||!state()?.canPrint)return;
  const turn=++serial;pending=true;
  try{
   const shot=await runtime.takePhoto(TOFU_FRAME);
   if(turn!==serial||!active||doc.hidden||!state()?.canPrint)return;
   const card=makeTofuCard(shot?.url);if(!card)throw Error('capture');
   localStorage.setItem(TOFU_POSTCARD_KEY,JSON.stringify(card));record=card;
   notice('豆腐屋明信片已收好，不会覆盖原来的街灯合影。');open();
  }catch{if(turn===serial)notice('这张没有保存，原来的照片仍在。');}
  finally{pending=false;}
 };
 function refresh(ok,{view,chapter,status}){
  const s=tofuState(plan,view,{chapter,unlocked:unlocked(),loaded:status.loaded,sign:status.tofuSign});
  hudValue(route,'hidden',!s);hudValue(panel,'hidden',!active||!ok||!s);
  marker=null;goal=null;
  if(panel.hidden){if(active&&(!s||!ok))pause();return;}
  const mark=point(s);marker=mark?.[1]??null;goal='豆腐屋街巷 · '+(s.canPrint?'两人都到了':mark?'沿南街西边走':'等待店面载入');
  hudValue(label,'textContent',s.canPrint?'两个人都在原招牌下。':mark?(mark[0]==='player'?'走到豆腐屋门外。':'让同伴到你旁边的另一处标记。'):'等真实招牌载入，就能拍了。');
  hudValue(toward,'hidden',!mark);hudValue(toward,'textContent',mark?.[0]==='companion'?'让同伴走到招牌下':'去豆腐屋门外');
  hudValue(take,'hidden',!s.canPrint);hudValue(take,'disabled',pending);
  hudValue(viewCard,'hidden',!record);hudValue(take,'textContent',pending?'正在取景…':'做成明信片');
 }
 return {refresh,pause,marker:()=>marker,goal:()=>goal,done:()=>!!record};
}
