import {SHOP,SHOP_ITEMS,SHOP_KEY,shopScope,readShop,changeShop} from './corner-shop.mjs';
import {inHome} from './home-room.mjs';

export function mountCornerShop(doc,{runtime,walk,pauseOthers,notice,storage=localStorage}){
 if(!runtime.status().cornerShopReady)return null;
 const button=(selector,id,text)=>{
  const b=doc.createElement('button');b.type='button';b.hidden=true;b.id=id;b.textContent=text;doc.querySelector(selector).append(b);return b;
 };
 const route=button('.routeButtons','cornerShopRoute','暖灯便利店');
 const p=button('.chapterControls','cornerShopAction','去货架看一看');
 const partner=button('.chapterControls','cornerShopPartner','请同伴进店');
 const exit=button('.chapterControls','cornerShopExit','走回街上');
 const kelp=button('.chapterControls','cornerShopKelp','选昆布饭团');
 const salmon=button('.chapterControls','cornerShopSalmon','选三文鱼饭团');
 const journal=doc.createElement('p');doc.querySelector('#bookStory').prepend(journal);
 let record=readShop(null),frame=null,focus=false,guide=null,goal=null;
 try{record=readShop(storage.getItem(SHOP_KEY));}catch{}
 function paint(){runtime.setCornerShop(record);journal.hidden=!['home','plated','eaten'].includes(record.stage);journal.textContent=journal.hidden?'':'带回家的第一份便利店小食：'+SHOP_ITEMS[record.choice]+'，带回了河畔小屋。';}
 paint();
 const go=(role,n)=>{if(!walk(role,n.id)){notice('前面有点挤，挪一步再试。');return false;}return true;};
 function advance(action,choice){
  try{
   const s=runtime.status(),n=changeShop(storage,{action,choice,view:runtime.snapshot(),ready:s.cornerShopReady,chapter:frame?.chapter,loaded:s.loaded});
   if(!n)return false;
   record=n;paint();
   if(n.stage==='selected')notice('选了'+SHOP_ITEMS[n.choice]+'，接下来去柜台。');
   if(n.stage==='bag')notice(SHOP_ITEMS[n.choice]+'装进了游戏背包。用掉一张店内体验券，没有现实扣款。');
   if(n.stage==='home'){focus=false;notice('把'+SHOP_ITEMS[n.choice]+'放上家里的书桌了。');}
   return true;
  }catch{notice('这次没存住，饭团和体验券还在原来的状态。');return false;}
 }
 function allowed(b){return !b.hidden&&!b.disabled&&frame?.visible&&!doc.hidden;}
 route.onclick=()=>{
  if(!allowed(route))return;
  pauseOthers();focus=true;
  if(record.stage==='bag')go('player',SHOP.points.home);else go('player',SHOP.points.inside);
 };
 route.addEventListener('focus',()=>{route.textContent=record.stage==='bag'?'便利店：把小食带回家':'暖灯便利店';});
 kelp.onclick=()=>{if(allowed(kelp))advance('select','kelp');};
 salmon.onclick=()=>{if(allowed(salmon))advance('select','salmon');};
 partner.onclick=()=>{if(allowed(partner))go('companion',SHOP.points.guest);};
 exit.onclick=()=>{if(allowed(exit)){focus=false;go('player',SHOP.points.porch);}};
 p.onclick=()=>{
  if(!allowed(p))return;
  const v=runtime.snapshot(),s=shopScope(v);
  if(record.stage==='bag'){
   if(s.home)advance('keep');
   else go('player',SHOP.points.home);
  }else if(record.stage==='selected'){
   if(!s.till)go('player',SHOP.points.till);
   else if(s.partner)advance('buy');
  }else if(record.stage==='empty'&&!s.shelf)go('player',SHOP.points.aisle);
 };
 return {refresh(f){
  frame=f;guide=goal=null;
  const active=f.visible&&f.chapter===4&&f.status.cornerShopReady,v=f.view,s=shopScope(v);
  route.hidden=!active;route.textContent=record.stage==='bag'?'便利店：把小食带回家':'暖灯便利店';
  p.hidden=partner.hidden=kelp.hidden=salmon.hidden=exit.hidden=true;
  doc.body.dataset.cornerShop=s.inside?'inside':'outside';doc.body.dataset.shopSnack=record.stage;
  if(!active)return;
  if(!s.inside&&record.stage!=='bag'&&focus&&!v.player.target&&Math.hypot(v.player.x-58,v.player.z-17.25)>9)focus=false;
  const far=record.stage==='bag'&&!s.inside&&!inHome(v.player);
  if(far){if(focus){goal='饭团在背包里，沿路回河畔小屋。';guide=SHOP.points.home;}return;}
  if(!(s.inside||record.stage==='bag'&&inHome(v.player)))return;
  exit.hidden=!s.inside;exit.disabled=!!v.player.target||v.player.moving;
  if(record.stage==='empty'||record.stage==='selected'){
   partner.hidden=s.partner;partner.disabled=!!v.companion.target||v.companion.moving;
   kelp.hidden=salmon.hidden=!s.shelf;
   p.hidden=record.stage==='empty'&&s.shelf;
   p.disabled=!!v.player.target||v.player.moving||record.stage==='selected'&&s.till&&!s.partner;
   p.textContent=record.stage==='empty'?'走到饭团货架':!s.till?'带'+SHOP_ITEMS[record.choice]+'去柜台':
    !s.partner?'等同伴到柜台旁':'用一张店内体验券';
   goal=record.stage==='empty'?'在货架旁挑一个饭团。':!s.till?'饭团在柜台，和伙伴到齐后结账。':!s.partner?'请伙伴到柜台旁陪你。':'你们都到柜台了，可以用体验券把饭团带走。';
   guide=record.stage==='empty'&&!s.shelf?SHOP.points.aisle:record.stage==='selected'&&!s.till?SHOP.points.till:null;
  }else if(record.stage==='bag'){
   p.hidden=false;p.disabled=v.player.moving||!!v.player.target;
   p.textContent=s.home?'把饭团放到书桌上':s.inside?'带饭团回河畔小屋':'走到书桌另一端';
   goal=s.home?'把买来的小食放到桌上吧。':'把背包里的饭团带回小屋。';
   guide=s.home?null:SHOP.points.home;
  }else if(s.inside)goal='饭团已经带回家。你们还可以在店里逛一逛。';
 },sync(next){record=next;paint();},pause(){focus=false;},done:()=>['home','plated','eaten'].includes(record.stage),goal:()=>goal,marker:()=>guide};
}
