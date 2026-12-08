import {SHOP,SHOP_ITEMS,SHOP_KEY,shopScope,readShop,changeShop,shopHistory,shopMealId,shopBalance,canShopSelect,SHIFT_KEY,readShift,changeShift} from './corner-shop.mjs';
import {inHome} from './home-room.mjs';
import {CHECKOUT_INVITATION,checkoutCanAsk,checkoutReachable,checkoutChoice,checkoutProgress} from './checkout-invite.mjs';

export function mountCornerShop(doc,{runtime,walk,pauseOthers,notice,arcadeOffer,rolePort,recordChanged,storage=localStorage}){
 if(!runtime.status().cornerShopReady)return null;
 const button=(selector,id,text)=>{
  const b=doc.createElement('button');b.type='button';b.hidden=true;b.id=id;b.textContent=text;doc.querySelector(selector).append(b);return b;
 };
 const route=button('.routeButtons','cornerShopRoute','暖灯便利店');
 const p=button('.chapterControls','cornerShopAction','去货架看一看');
 const partner=button('.chapterControls','cornerShopPartner','请同伴进店');
 const cancelInvite=button('.chapterControls','cornerShopInviteCancel','取消这次邀请');
 const earn=button('.chapterControls','cornerShopEarn','去双人街机赢体验券');
 const exit=button('.chapterControls','cornerShopExit','走回街上');
 const kelp=button('.chapterControls','cornerShopKelp','选昆布饭团');
 const salmon=button('.chapterControls','cornerShopSalmon','选三文鱼饭团');
 const shiftButton=button('.chapterControls','cornerShopShift','两人帮忙补货');
 const shiftA=button('.chapterControls','cornerShopShiftA','昆布饭团');
 const shiftB=button('.chapterControls','cornerShopShiftB','三文鱼饭团');
 const shiftStop=button('.chapterControls','cornerShopShiftStop','暂停补货');
 const journal=doc.createElement('p'),pay=doc.createElement('p');
 doc.querySelector('#bookStory').prepend(pay,journal);
 let shift=readShift(null),shiftFocus=false;
 try{shift=readShift(storage.getItem(SHIFT_KEY));}catch{shift=null;}
 function paintShift(){
  runtime.setCornerShift(shift);
  pay.hidden=shift?.stage!=='done';
  pay.textContent=pay.hidden?'':'暖灯便利店 · 两人一起理好两格饭团，交班时领了一张店内体验券。';
 }
 paintShift();
 let record=readShop(null),frame=null,focus=false,guide=null,goal=null,checkout=null;
 try{record=readShop(storage.getItem(SHOP_KEY));}catch{}
 function paint(){
  runtime.setCornerShop(record);
  const h=shopHistory(record);
  journal.hidden=!h.brought;
  journal.textContent=h.brought?'便利店小食 · 带回家 '+h.brought+' 次。第一份是'+SHOP_ITEMS[h.first]+'。':'';
 }
 const balance=()=>{try{return shopBalance(storage);}catch{return null;}};
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea===storage&&(e.key===SHOP_KEY||e.key===null)){dropCheckout();record=readShop(e.newValue);paint();recordChanged?.(record);}
  if(e.storageArea===storage&&e.key===SHIFT_KEY){shift=readShift(e.newValue);paintShift();}
 });
 paint();
 const go=(role,n)=>{if(!walk(role,n.id)){notice('前面有点挤，挪一步再试。');return false;}return true;};
 function advance(action,choice){
  try{
   const s=runtime.status(),n=changeShop(storage,{action,choice,view:runtime.snapshot(),ready:s.cornerShopReady,chapter:frame?.chapter,loaded:s.loaded});
   if(!n){if(action==='select'||action==='buy')notice('没能结算。看看还有没有体验券，或先处理带回家的上一份。');return false;}
   record=n;paint();recordChanged?.(record);
   if(n.stage==='selected')notice('选了'+SHOP_ITEMS[n.choice]+'，接下来去柜台。');
   if(n.stage==='bag')notice(SHOP_ITEMS[n.choice]+'装进了游戏背包。用掉一张店内体验券，没有现实扣款。');
   if(n.stage==='home'){focus=false;notice('把'+SHOP_ITEMS[n.choice]+'放上家里的书桌了。');}
   return true;
  }catch{notice('这次没存住，饭团和体验券还在原来的状态。');return false;}
 }
 function allowed(b){return !b.hidden&&!b.disabled&&frame?.visible&&!doc.hidden;}
 function shiftAct(action,role,choice){
  try{
   const s=runtime.status(),n=changeShift(storage,{action,role,choice,view:runtime.snapshot(),
    ready:s.cornerShopReady&&!s.recovering,chapter:frame?.chapter,loaded:s.loaded});
   if(!n){notice('还不能交接，先看两个人的位置和货架标签。');return;}
   shift=n;paintShift();
   if(action==='start')notice('接下补货。两个人各整理一格。');
   if(action==='stock')notice(role==='player'?'昆布饭团已放好。':'三文鱼饭团已放好。');
   if(n.stage==='done'){shiftFocus=false;notice('交班完成！领到一张暖灯便利店体验券，纪念册也记下了这次帮忙。');}
  }catch{notice('这次没存住，货架和体验券维持原状。');}
 }
 shiftButton.onclick=()=>{
  if(!allowed(shiftButton)||!shift)return;
  const s=shopScope(runtime.snapshot());
  if(!shiftFocus){pauseOthers();focus=false;shiftFocus=true;}
  if(shift.stage==='off'){if(s.till)shiftAct('start');else go('player',SHOP.points.till);}
  else if(!s.partner)go('companion',SHOP.points.guest);
  else if(shift.stock<3){if(!s.shelf)go('player',SHOP.points.aisle);}
  else if(!s.till)go('player',SHOP.points.till);
  else shiftAct('finish');
 };
 shiftStop.onclick=()=>{if(allowed(shiftStop)){shiftFocus=false;notice('补货进度已保留，回店就能接着做。');}};
 function sortStock(button,choice){
  if(!allowed(button)||!shiftFocus||shift?.stage!=='sorting'||shift.stock===3)return;
  const role=shift.stock&1?'companion':'player';
  if(choice!==(role==='player'?'kelp':'salmon')){
   notice(role==='player'?'看一下木架的绿标签：这一栏放昆布饭团。':'冷柜的粉标签写着三文鱼，这边别放错啦。');return;
  }
  shiftAct('stock',role,choice);
 }
 shiftA.onclick=()=>sortStock(shiftA,'kelp');
 shiftB.onclick=()=>sortStock(shiftB,'salmon');
 route.onclick=()=>{
  if(!allowed(route))return;
  dropCheckout();pauseOthers();shiftFocus=false;focus=true;
  if(record.stage==='selected'){
   if(shopScope(runtime.snapshot()).till)p.focus();
   else go('player',SHOP.points.till);
  }else if(record.stage!=='bag')go('player',SHOP.points.inside);
  else if(shopScope(runtime.snapshot()).home){p.focus();}
  else go('player',SHOP.points.home);
 };
 route.addEventListener('focus',()=>{route.textContent=record.stage==='bag'?'便利店：把小食带回家':'暖灯便利店';});
 kelp.onclick=()=>{if(allowed(kelp)){dropCheckout();advance('select','kelp');}};
 salmon.onclick=()=>{if(allowed(salmon)){dropCheckout();advance('select','salmon');}};
 const canRespond=t=>checkout===t&&rolePort?.role()===t.role&&frame?.visible&&frame.chapter===4&&!doc.hidden&&
  !doc.querySelector('dialog[open]')&&!runtime.status().recovering&&record.stage==='selected'&&record.choice===t.snack;
 function dropCheckout(words){
  const t=checkout;checkout=null;
  if(t?.phase==='walking'&&runtime.snapshot().companion.target===SHOP.points.guest.id)runtime.command('companion',{type:'halt'});
  if(words)notice(words);
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)dropCheckout();});
 doc.defaultView.addEventListener('pagehide',()=>dropCheckout());
 cancelInvite.onclick=()=>{if(allowed(cancelInvite))dropCheckout('先不问了，饭团和体验券都没动。');};
 partner.onclick=async()=>{
  if(!allowed(partner)||checkout)return;
  const role=rolePort?.role();
  if(!role){go('companion',SHOP.points.guest);return;}
  const origin=runtime.snapshot(),guest=SHOP.points.guest.id;
  if(!rolePort.available()||!checkoutCanAsk(origin)||!checkoutReachable(runtime.routeMeters('companion',guest))){
   notice('等你在柜台停好、同伴也在附近，再问问。');return;
  }
  const t={role,phase:'asking',snack:record.choice,origin};checkout=t;
  notice('等同伴自己决定要不要过来。');
  try{
   const answer=await rolePort.ask(role,origin,CHECKOUT_INVITATION);
   if(!canRespond(t)){if(checkout===t)dropCheckout();return;}
   const view=runtime.snapshot(),decision=checkoutChoice(origin,view,answer,runtime.routeMeters('companion',guest));
   if(decision!=='accept'){
    dropCheckout(decision==='declined'?'同伴这次没过来，体验券还没用。':
     decision==='stale'?'位置变了，这次邀请没有继续。':'没有收到明确选择，不会让同伴走过来。');
    return;
   }
   if(!runtime.command('companion',{type:'move',node:guest,requireClear:true})){
    dropCheckout('同伴想过来，但柜台旁暂时走不通。');return;
   }
   Object.assign(t,{phase:'walking',last:view.companion,progress:performance.now()});
   notice('同伴愿意过来。等走到柜台，再由你决定要不要用体验券。');
  }catch(e){if(checkout===t)dropCheckout(canRespond(t)?(e.message||'这次邀请没送到。'):null);}
 };
 earn.onclick=()=>{
  if(!allowed(earn)||balance()!==0)return;
  const offer=arcadeOffer?.();
  if(offer){focus=false;offer.go();}
 };
 exit.onclick=()=>{if(allowed(exit)){dropCheckout();focus=shiftFocus=false;go('player',SHOP.points.porch);}};
 p.onclick=()=>{
  if(!allowed(p))return;
  const v=runtime.snapshot(),s=shopScope(v);
  if(record.stage==='bag'){
   if(s.home)advance('keep');
   else go('player',SHOP.points.home);
  }else if(record.stage==='selected'){
   if(!s.till)go('player',SHOP.points.till);
   else if(s.partner)advance('buy');
  }else if(canShopSelect(record)&&!s.shelf)go('player',SHOP.points.aisle);
 };
 return {refresh(f){
  frame=f;guide=goal=null;
  const active=f.visible&&f.chapter===4&&f.status.cornerShopReady,v=f.view,s=shopScope(v);
  route.hidden=!active;route.textContent=record.stage==='bag'?'便利店：把小食带回家':'暖灯便利店';
  p.hidden=partner.hidden=kelp.hidden=salmon.hidden=exit.hidden=earn.hidden=true;
  shiftButton.hidden=shiftA.hidden=shiftB.hidden=shiftStop.hidden=cancelInvite.hidden=true;
  if(checkout){
   const t=checkout;
   if(!canRespond(t)||!s.till)dropCheckout();
   else if(t.phase==='asking'){
    if(!checkoutCanAsk(v)||checkoutChoice(t.origin,v,null,0)==='stale')dropCheckout('位置变了，这次邀请没有继续。');
   }else{
    const next=checkoutProgress(t,v,performance.now());
    if(next==='arrived'){
     checkout=null;notice('同伴已经走到柜台旁。要结账时再用体验券。');
    }else if(next==='blocked'||next==='left')dropCheckout('同伴还没到柜台，体验券没扣。');
   }
  }
  doc.body.dataset.cornerShop=s.inside?'inside':'outside';doc.body.dataset.shopSnack=record.stage;
  if(!active)return;
  if(!s.inside&&record.stage!=='bag'&&focus&&!v.player.target&&Math.hypot(v.player.x-58,v.player.z-17.25)>9)focus=false;
  if(!s.inside)shiftFocus=false;
  const far=record.stage==='bag'&&!s.inside&&!inHome(v.player);
  if(far){
   if(focus){
    p.hidden=false;p.disabled=v.player.moving||!!v.player.target||f.status.recovering;
    p.textContent='带饭团回河畔小屋';
    goal='饭团在背包里，沿路回河畔小屋。';guide=SHOP.points.home;
   }
   return;
  }
  if(!(s.inside||record.stage==='bag'&&inHome(v.player)))return;
  exit.hidden=!s.inside;exit.disabled=!!v.player.target||v.player.moving;
  if(s.inside&&shift&&shift.stage!=='done'&&record.stage!=='selected'&&!f.status.recovering){
   shiftButton.hidden=false;shiftButton.disabled=exit.disabled||(shiftFocus&&shift.stage==='sorting'&&!s.partner&&
    (!!v.companion.target||v.companion.moving));
   shiftButton.textContent=shift.stage==='sorting'?'继续两人补货':'两人帮忙补货';
   if(shiftFocus){
    shiftStop.hidden=false;
    if(shift.stage==='off'){
     shiftButton.textContent=s.till?'接下这次补货':'到柜台接活';
     guide=s.till?null:SHOP.points.till;goal='店里有两格空架。你们可以一起整理，交班后领一张店内体验券。';
    }else if(!s.partner){
     shiftButton.textContent='让同伴走到冷柜';guide=SHOP.points.guest;goal='同伴去冷柜旁，等两人都在各自货架前再补货。';
    }else if(shift.stock<3&&!s.shelf){
     shiftButton.textContent='你去木架';guide=SHOP.points.aisle;goal='同伴已在冷柜，你到木架前分货。';
    }else if(shift.stock<3){
     shiftButton.hidden=true;shiftA.hidden=shiftB.hidden=false;
     goal=shift.stock&1?'木架已补齐。轮到同伴：冷柜粉标签放哪种？':'轮到你：木架绿标签放哪种？';
    }else{
     shiftButton.textContent=s.till?'核对两格，交班领券':'回柜台交班';
     guide=s.till?null:SHOP.points.till;goal='两格都补好了。你到柜台核对，同伴留在冷柜旁。';
    }
    return;
   }
  }
  if(canShopSelect(record)){
   const credits=balance(),selected=record.stage==='selected';
   if(credits===null){goal='读不到体验券记录。这次不会扣券，也不会动之前的小食。';return;}
   if(credits===0){
    const offer=arcadeOffer?.();
    earn.hidden=!offer;earn.textContent=offer?.label??'去双人街机赢体验券';
    goal=shiftButton.hidden?'没有体验券了。和同伴在双人街机完整接通三组灯，就能拿一张。':
     '没有体验券了。可以在店里一起补货领一张，也可以去双人街机赢。';return;
   }
   const bound=!!rolePort?.role();
   partner.hidden=s.partner||!selected||!!checkout||bound&&!s.till;
   partner.disabled=bound?(!rolePort.available()||!checkoutCanAsk(v)):!!v.companion.target||v.companion.moving;
   partner.textContent=bound?'问同伴要不要来柜台':'请同伴进店';
   cancelInvite.hidden=!checkout;
   kelp.hidden=salmon.hidden=!s.shelf;
   p.hidden=!selected&&s.shelf;
   p.disabled=!!v.player.target||v.player.moving||selected&&s.till&&!s.partner;
   p.textContent=!selected?'走到饭团货架':!s.till?'带'+SHOP_ITEMS[record.choice]+'去柜台':
    !s.partner?'等同伴到柜台旁':'用一张店内体验券';
   goal=(!selected?'在货架旁挑一种饭团。':!s.till?'饭团在柜台，和同伴到齐后结账。':
    !s.partner?'请同伴到柜台旁陪你。':'可以用一张体验券把饭团带走。')+' 还剩 '+credits+' 张。';
   guide=!selected&&!s.shelf?SHOP.points.aisle:selected&&!s.till?SHOP.points.till:null;
  }else if(record.stage==='bag'){
   p.hidden=false;p.disabled=v.player.moving||!!v.player.target;
   p.textContent=s.home?'把饭团放到书桌上':s.inside?'带饭团回河畔小屋':'走到书桌另一端';
   goal=s.home?'把买来的小食放到桌上吧。':'把背包里的饭团带回小屋。';
   guide=s.home?null:SHOP.points.home;
  }else if(s.inside)goal='小屋还留着上次的饭团。吃完桌上那份，再来挑新的。';
 },pendingCheckout(){
  return record.stage==='selected'?{id:record.choice+':'+shopMealId(record),name:SHOP_ITEMS[record.choice],node:SHOP.points.till.id}:null;
 },pendingCarry(){
  return record.stage==='bag'?{id:shopMealId(record),name:SHOP_ITEMS[record.choice],node:SHOP.points.home.id}:null;
 },sync(next){dropCheckout();record=next;paint();},pause(){dropCheckout();focus=shiftFocus=false;},working:()=>shiftFocus,done:()=>shopHistory(record).brought>0,goal:()=>goal,marker:()=>guide};
}
