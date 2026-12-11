import {hudValue} from './hud-value.mjs';
import {SHOP,SHOP_ITEMS,SHOP_KEY,shopScope,readShop,changeShop,shopHistory,shopMealId,shopBalance,canShopSelect,SHIFT_KEY,readShift,changeShift,ORDER_KEY,readCornerOrder,orderDay,cornerOrderMenu,cornerOrderStories,changeCornerOrder,cornerPackingFlavor,cornerPackingCount} from './corner-shop.mjs';
import {inHome} from './home-room.mjs';
import {ECONOMY_KEY,cornerWagesDue,claimCornerWages} from './neighborhood-economy.mjs';
import {CHECKOUT_INVITATION,shopWorkInvitation,checkoutCanAsk,checkoutReachable,checkoutChoice,checkoutProgress} from './checkout-invite.mjs';

export function mountCornerShop(doc,{runtime,walk,pauseOthers,notice,arcadeOffer,rolePort,recordChanged,onWalletChanged,storage=localStorage}){
 if(!runtime.status().cornerShopReady)return null;
 const button=(selector,id,text)=>{
  const b=doc.createElement('button');b.type='button';b.hidden=true;b.id=id;b.textContent=text;doc.querySelector(selector).append(b);return b;
 };
 const route=button('.routeButtons','cornerShopRoute','暖灯便利店');
 const p=button('.chapterControls','cornerShopAction','去货架看一看');
 const partner=button('.chapterControls','cornerShopPartner','请同伴进店');
 const cancelInvite=button('.chapterControls','cornerShopInviteCancel','取消这次邀请');
 const taskInvite=button('.chapterControls','cornerShopWorkInvite','问同伴要不要一起帮忙');
 const earn=button('.chapterControls','cornerShopEarn','去双人街机赢体验券');
 const exit=button('.chapterControls','cornerShopExit','走回街上');
 const kelp=button('.chapterControls','cornerShopKelp','选昆布饭团');
 const salmon=button('.chapterControls','cornerShopSalmon','选三文鱼饭团');
 const shelfLens=button('.chapterControls','cornerShopShelfLens','近看饭团货架');
 const shiftButton=button('.chapterControls','cornerShopShift','两人帮忙补货');
 const shiftA=button('.chapterControls','cornerShopShiftA','昆布饭团');
 const shiftB=button('.chapterControls','cornerShopShiftB','三文鱼饭团');
 const shiftStop=button('.chapterControls','cornerShopShiftStop','暂停补货');
 const orderButton=button('.chapterControls','cornerDailyOrder','接便利店订单');
 const orderPause=button('.chapterControls','cornerDailyOrderPause','暂停这单');
 const orderRead=button('.chapterControls','cornerDailyOrderRead','看订单');
 const packOpen=button('.chapterControls','cornerPackingOpen','逐个装饭团');
 const packClose=button('.chapterControls','cornerPackingClose','回到原视角');
 const packConfirm=button('.chapterControls','cornerPackingConfirm','装入订单');
 const collectPay=button('.chapterControls','cornerCollectWages','领订单工钱');
 const quantities=[1,2,3].map(n=>button('.chapterControls','cornerDailyOrderQty'+n,n+' 份'));
 const journal=doc.createElement('p'),pay=doc.createElement('p'),orderJournal=doc.createElement('p');
 const letters=doc.createElement('section');letters.id='cornerOrderLetters';letters.hidden=true;
 const lettersTitle=doc.createElement('h3');lettersTitle.textContent='街坊的回条';
 const letterList=doc.createElement('div');letters.append(lettersTitle,letterList);
 doc.querySelector('#bookStory').prepend(orderJournal,letters,pay,journal);
 const letterPages=new Map();
 function paintLetters(){
  const stories=cornerOrderStories(order),keep=new Set(stories.map(row=>row.id));
  for(const [id,page] of letterPages)if(!keep.has(id)){page.remove();letterPages.delete(id);}
  for(const [i,row] of stories.entries()){
   let page=letterPages.get(row.id);
   if(!page){
    page=doc.createElement('details');
    const title=doc.createElement('summary'),body=doc.createElement('p'),sender=doc.createElement('small');
    title.textContent=row.title;body.textContent=row.letter;sender.textContent='来自：'+row.sender;
    page.append(title,body,sender);letterPages.set(row.id,page);
   }
   if(letterList.children[i]!==page)letterList.insertBefore(page,letterList.children[i]??null);
  }
  letters.hidden=!stories.length;
 }

 let order=readCornerOrder(null),orderFocus=false,resumingWork=null,wages=0,packing=null,mask=0;
 function closePacking(){if(packing){packing=null;mask=0;runtime.clearPacking();}}

 const refreshWages=()=>{try{wages=cornerWagesDue(storage);}catch{wages=0;}};
 try{order=readCornerOrder(storage.getItem(ORDER_KEY));}catch{order=null;}
 function paintOrder(){
  closePacking();runtime.setCornerOrder(order);
  orderJournal.hidden=!order?.total;
  orderJournal.textContent=order?.total?'暖灯便利店 · 你们一起交了 '+order.total+' 单饭团订单，最近一次是 '+order.finished+'。':'';
  paintLetters();refreshWages();
 }
 paintOrder();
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
  hudValue(journal,'hidden',!h.brought);
  hudValue(journal,'textContent',h.brought?'便利店小食 · 带回家 '+h.brought+' 次。第一份是'+SHOP_ITEMS[h.first]+'。':'');
 }
 const balance=()=>{try{return shopBalance(storage);}catch{return null;}};
 doc.defaultView.addEventListener('storage',e=>{
  if(e.storageArea===storage&&(e.key===SHOP_KEY||e.key===null)){dropCheckout();record=readShop(e.newValue);paint();recordChanged?.(record);}
  if(e.storageArea===storage&&(e.key===ORDER_KEY||e.key===null)){order=readCornerOrder(e.newValue);paintOrder();}
  if(e.storageArea===storage&&(e.key===ECONOMY_KEY||e.key===null))refreshWages();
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
   if(n.stage==='bag')notice(SHOP_ITEMS[n.choice]+'装进了纸袋。用掉一张店内体验券，没有现实扣款。');
   if(n.stage==='home'){focus=false;notice('把'+SHOP_ITEMS[n.choice]+'放上家里的书桌了。');}
   return true;
  }catch{notice('这次没存住，饭团和体验券还在原来的状态。');return false;}
 }
 function pendingWork(){
  if(record.stage==='selected')return null;
  if(order?.work&&shift?.stage==='done'){
   const {day,kelp,salmon}=order.work;
   return {id:'order:'+day+':'+kelp+':'+salmon,kind:'order',done:Number(!!kelp)+Number(!!salmon),node:SHOP.points.till.id};
  }
  if(shift?.stage==='sorting')
   return {id:'shift:'+shift.stock,kind:'shift',done:Number(!!(shift.stock&1))+Number(!!(shift.stock&2)),node:SHOP.points.till.id};
  return null;
 }
 function workFocus(kind){
  resumingWork=null;focus=false;orderFocus=kind==='order';shiftFocus=kind==='shift';
 }
 function resumeWork(id){
  const work=pendingWork(),s=runtime.status();
  if(!work||work.id!==id||frame?.chapter!==4||!s.cornerShopReady||s.recovering||doc.hidden)return false;
  dropCheckout();pauseOthers();focus=shiftFocus=orderFocus=false;resumingWork=null;
  if(shopScope(runtime.snapshot()).till){workFocus(work.kind);return true;}
  if(!go('player',SHOP.points.till))return false;
  resumingWork=work;
  return true;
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
 collectPay.onclick=()=>{
  if(!allowed(collectPay)||doc.hidden||doc.querySelector('dialog[open]'))return;
  const s=runtime.status();
  try{
   const pay=claimCornerWages(storage,{view:runtime.snapshot(),chapter:frame?.chapter,
    ready:s.cornerShopReady&&!s.recovering,loaded:s.loaded});
   refreshWages();
   if(pay){onWalletChanged?.();notice('订单工钱 '+pay.paid+' 枚已进街坊账本。可以去雾汀百货买茶盘、食谱或小花盆。');}
  }catch{notice('工钱还没存好，交单记录仍在。可以在柜台重试。');}
 };
 function orderAct(action,quantity){
  try{
   const s=runtime.status(),n=changeCornerOrder(storage,{action,quantity,day:orderDay(),view:runtime.snapshot(),
    ready:s.cornerShopReady&&!s.recovering,chapter:frame?.chapter,loaded:s.loaded});
   if(!n){
    const hint=order?.work&&cornerOrderMenu(order.work.day);
    notice(hint&&quantity?'数量对不上。看订单上的份数，再核一次。':'还不能交接。等人站稳，再核对订单。');return;
   }
   const newLetter=(n.letters?.length??0)>(order?.letters?.length??0);
   order=n;paintOrder();
   if(!n.work){
    orderFocus=false;
    notice(newLetter?'交单了！拿到店内体验券。柜台可领工钱，客人的回条在纪念册。':'交单了！拿到店内体验券，柜台还可以领这单的工钱。');
   }
   else if(action==='start')showOrder();
   else notice((action==='kelp'?'木架':'冷柜')+'装好了 '+quantity+' 份'+SHOP_ITEMS[action]+'。');
  }catch{notice('这次没存住，订单和体验券都没动。');}
 }
 function showOrder(){
  const menu=cornerOrderMenu(order?.work?.day);
  if(menu)notice(menu.note+' 昆布 '+menu.kelp+' 份，三文鱼 '+menu.salmon+' 份。');
 }
 orderRead.onclick=()=>{if(allowed(orderRead)&&orderFocus)showOrder();};
 const pendingFlavor=()=>order?.work?(!order.work.kelp?'kelp':!order.work.salmon?'salmon':null):null;
 const packingKind=()=>orderFocus&&frame?.visible&&frame.chapter===4&&!doc.hidden&&!doc.querySelector('dialog[open]')?
  cornerPackingFlavor(order,runtime.snapshot()):null;
 packOpen.onclick=()=>{
  const kind=packingKind();
  if(allowed(packOpen)&&kind&&runtime.setPacking(kind,0)){
   packing=kind;mask=0;
   notice(kind==='kelp'?'点一个饭团就拿起一份，再点就放回。':'镜头切到同伴旁边的冷柜。点选需要的三文鱼饭团。');
  }
 };
 packClose.onclick=()=>{if(allowed(packClose))closePacking();};
 packConfirm.onclick=()=>{
  if(allowed(packConfirm)&&packing&&packingKind()===packing&&runtime.packingFlavor()===packing)
   orderAct(packing,cornerPackingCount(mask));
 };
 function pickPacking(x,y){
  return packing&&packingKind()===packing?runtime.pickPacking(x,y):null;
 }
 function tapPacking(index,x,y){
  if(!Number.isInteger(index)||index<0||index>2||index!==pickPacking(x,y))return false;
  const next=mask^(1<<index);
  if(!runtime.setPacking(packing,next))return false;
  mask=next;return true;
 }
 quantities.forEach((b,i)=>b.onclick=()=>{
  const kind=pendingFlavor();
  if(kind&&allowed(b)&&orderFocus)orderAct(kind,i+1);
 });
 orderButton.onclick=()=>{
  if(!allowed(orderButton)||!order)return;
  const v=runtime.snapshot(),s=shopScope(v);
  if(!orderFocus){dropCheckout();pauseOthers();shiftFocus=focus=false;orderFocus=true;}
  if(!order.work){if(s.till)orderAct('start');else go('player',SHOP.points.till);}
  else if(!s.partner){if(rolePort?.role()){if(!s.till)go('player',SHOP.points.till);}else go('companion',SHOP.points.guest);}
  else if(pendingFlavor()){if(!s.shelf)go('player',SHOP.points.aisle);}
  else if(!s.till)go('player',SHOP.points.till);
  else orderAct('finish');
 };
 orderPause.onclick=()=>{if(allowed(orderPause)){dropCheckout();orderFocus=false;closePacking();notice('订单进度留在店里，下回来可以接着做。');}};
 shiftButton.onclick=()=>{
  if(!allowed(shiftButton)||!shift)return;
  const s=shopScope(runtime.snapshot());
  if(!shiftFocus){dropCheckout();pauseOthers();orderFocus=focus=false;shiftFocus=true;}
  if(shift.stage==='off'){if(s.till)shiftAct('start');else go('player',SHOP.points.till);}
  else if(!s.partner){if(rolePort?.role()){if(!s.till)go('player',SHOP.points.till);}else go('companion',SHOP.points.guest);}
  else if(shift.stock<3){if(!s.shelf)go('player',SHOP.points.aisle);}
  else if(!s.till)go('player',SHOP.points.till);
  else shiftAct('finish');
 };
 shiftStop.onclick=()=>{if(allowed(shiftStop)){dropCheckout();shiftFocus=false;notice('补货进度已保留，回店就能接着做。');}};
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
  dropCheckout();pauseOthers();resumingWork=null;orderFocus=shiftFocus=false;focus=true;
  if(record.stage==='selected'){
   if(shopScope(runtime.snapshot()).till)p.focus();
   else go('player',SHOP.points.till);
  }else if(record.stage!=='bag')go('player',SHOP.points.inside);
  else if(shopScope(runtime.snapshot()).home){p.focus();}
  else go('player',SHOP.points.home);
 };
 route.addEventListener('focus',()=>{route.textContent=record.stage==='bag'?'便利店：把小食带回家':'暖灯便利店';});
 function selectSample(flavor){
  const control=flavor==='kelp'?kelp:salmon;
  if(!allowed(control)||doc.querySelector('dialog[open]'))return false;
  runtime.clearSample();dropCheckout();
  return !!advance('select',flavor);
 }
 shelfLens.onclick=()=>{
  if(!allowed(shelfLens))return;
  if(runtime.sampleShelfOpen())runtime.clearSample();
  else if(!runtime.inspectSampleShelf())notice('等货架前让出一点位置，再近看饭团。');
 };
 kelp.onclick=()=>selectSample('kelp');
 salmon.onclick=()=>selectSample('salmon');
 function pickSample(x,y){
  return (!kelp.hidden||!salmon.hidden)&&frame?.visible?runtime.pickShopSample(x,y):null;
 }
 function tapSample(choice,x,y){
  return (choice==='kelp'||choice==='salmon')&&choice===pickSample(x,y)&&selectSample(choice);
 }
 const invitationKey=kind=>{
  if(kind==='checkout')return record.stage==='selected'?'snack:'+record.choice:null;
  if(kind==='order')return orderFocus&&order?.work&&record.stage!=='selected'
   ?'order:'+order.work.day+':'+order.work.kelp+':'+order.work.salmon:null;
  if(kind==='shift')return shiftFocus&&shift?.stage==='sorting'&&record.stage!=='selected'?'shift:'+shift.stock:null;
  return null;
 };
 const canRespond=t=>checkout===t&&rolePort?.role()===t.role&&frame?.visible&&frame.chapter===4&&!doc.hidden&&
  !doc.querySelector('dialog[open]')&&!runtime.status().recovering&&invitationKey(t.kind)===t.key;
 function dropCheckout(words){
  const t=checkout;checkout=null;
  if(t?.phase==='walking'&&runtime.snapshot().companion.target===SHOP.points.guest.id)runtime.command('companion',{type:'halt'});
  if(words)notice(words);
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)dropCheckout();});
 doc.defaultView.addEventListener('pagehide',()=>dropCheckout());
 cancelInvite.onclick=()=>{if(allowed(cancelInvite))dropCheckout('先不问了，店里的进度留在原处。');};
 partner.onclick=()=>inviteShop(partner,'checkout');
 taskInvite.onclick=()=>inviteShop(taskInvite,orderFocus?'order':'shift');
 async function inviteShop(button,kind){
  if(!allowed(button)||checkout||doc.querySelector('dialog[open]'))return;
  const role=rolePort?.role(),key=invitationKey(kind);
  if(!key)return;
  if(!role){if(kind==='checkout')go('companion',SHOP.points.guest);return;}
  const work=kind!=='checkout',options=work?shopWorkInvitation(kind,order?.work):CHECKOUT_INVITATION;
  if(!options)return;
  const origin=runtime.snapshot(),guest=SHOP.points.guest.id;
  if(!rolePort.available()||!checkoutCanAsk(origin)||!checkoutReachable(runtime.routeMeters('companion',guest))){
   notice('等你在柜台停好、同伴也在附近，再问问。');return;
  }
  const t={role,kind,key,phase:'asking',origin};checkout=t;
  notice('等同伴自己决定要不要过来。');
  try{
   const answer=await rolePort.ask(role,origin,options);
   if(!canRespond(t)){if(checkout===t)dropCheckout();return;}
   const view=runtime.snapshot(),decision=checkoutChoice(origin,view,answer,runtime.routeMeters('companion',guest));
   if(decision!=='accept'){
    dropCheckout(decision==='declined'?(work?'同伴这次不来帮忙。进度留在店里。':'同伴这次没过来，体验券还没用。'):
     decision==='stale'?'位置变了，这次邀请没有继续。':'没有收到明确选择，不会让同伴走过来。');
    return;
   }
   if(!runtime.command('companion',{type:'move',node:guest,requireClear:true})){
    dropCheckout('同伴想过来，但柜台旁暂时走不通。');return;
   }
   Object.assign(t,{phase:'walking',last:view.companion,progress:performance.now()});
   notice(work?'同伴愿意来帮忙。等他在冷柜旁站稳，再核对货架。':'同伴愿意过来。等走到柜台，再由你决定要不要用体验券。');
  }catch(e){if(checkout===t)dropCheckout(canRespond(t)?(e.message||'这次邀请没送到。'):null);}
 }
 earn.onclick=()=>{
  if(!allowed(earn)||balance()!==0)return;
  const offer=arcadeOffer?.();
  if(offer){focus=false;offer.go();}
 };
 exit.onclick=()=>{if(allowed(exit)){dropCheckout();resumingWork=null;focus=shiftFocus=orderFocus=false;go('player',SHOP.points.porch);}};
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
 return {pickPacking,tapPacking,pickSample,tapSample,refresh(f){
  frame=f;guide=goal=null;
  const active=f.visible&&f.chapter===4&&f.status.cornerShopReady,v=f.view,s=shopScope(v);
  hudValue(route,'hidden',!active);hudValue(route,'textContent',record.stage==='bag'?'便利店：把小食带回家':'暖灯便利店');
  hudValue(p,'hidden',hudValue(partner,'hidden',hudValue(kelp,'hidden',hudValue(salmon,'hidden',hudValue(exit,'hidden',hudValue(earn,'hidden',true))))));
  hudValue(shiftButton,'hidden',hudValue(shiftA,'hidden',hudValue(shiftB,'hidden',hudValue(shiftStop,'hidden',hudValue(cancelInvite,'hidden',true)))));
  hudValue(orderButton,'hidden',hudValue(orderPause,'hidden',hudValue(orderRead,'hidden',hudValue(taskInvite,'hidden',hudValue(collectPay,'hidden',true)))));
  hudValue(packOpen,'hidden',hudValue(packClose,'hidden',hudValue(packConfirm,'hidden',true)));
  hudValue(shelfLens,'hidden',true);
  if(runtime.sampleShelfOpen()){
   if(active&&s.shelf&&!f.status.recovering&&!checkout&&!doc.hidden&&canShopSelect(record)&&balance()>0){
    hudValue(shelfLens,'hidden',hudValue(kelp,'hidden',hudValue(salmon,'hidden',false)));
    hudValue(shelfLens,'textContent','回到原视角');
    goal='点货架上的饭团就能选择；走到柜台后才用体验券。';
    return;
   }
   runtime.clearSample();
  }
  if(packing&&(!active||!orderFocus||!s.shelf||!s.partner||f.status.recovering||doc.hidden||runtime.packingFlavor()!==packing))closePacking();quantities.forEach(b=>{hudValue(b,'hidden',true);});
  if(checkout){
   const t=checkout;
   if(!canRespond(t)||!s.till)dropCheckout();
   else if(t.phase==='asking'){
    if(!checkoutCanAsk(v)||checkoutChoice(t.origin,v,null,0)==='stale')dropCheckout('位置变了，这次邀请没有继续。');
   }else{
    const next=checkoutProgress(t,v,performance.now());
    if(next==='arrived'){
     checkout=null;notice(t.kind==='checkout'?'同伴已经走到柜台旁。要结账时再用体验券。':'同伴已经到冷柜旁。现在可以走到货架核对。');
    }else if(next==='blocked'||next==='left')dropCheckout(t.kind==='checkout'?'同伴还没到柜台，体验券没扣。':'同伴还没走到冷柜，店里的进度没有变。');
   }
  }
  hudValue(doc.body.dataset,'cornerShop',s.inside?'inside':'outside');hudValue(doc.body.dataset,'shopSnack',record.stage);
  hudValue(doc.body.dataset,'cornerTakeaway',f.status.cornerTakeaway?'in-hand':'stowed');
  if(resumingWork){
   const resume=resumingWork;
   if(!active||f.status.recovering||pendingWork()?.id!==resume.id)resumingWork=null;
   else if(s.till)workFocus(resume.kind);
   else if(v.player.target===resume.node){goal='回暖灯便利店柜台，继续刚才那单。';guide=SHOP.points.till;return;}
   else if(!v.player.moving)resumingWork=null;
  }
  if(!active)return;
  if(!s.inside&&record.stage!=='bag'&&focus&&!v.player.target&&Math.hypot(v.player.x-58,v.player.z-17.25)>9)focus=false;
  if(!s.inside)shiftFocus=orderFocus=false;
  const far=record.stage==='bag'&&!s.inside&&!inHome(v.player);
  if(far){
   if(focus){
    hudValue(p,'hidden',false);hudValue(p,'disabled',v.player.moving||!!v.player.target||f.status.recovering);
    hudValue(p,'textContent','带饭团回河畔小屋');
    goal='饭团已经打包，沿路回河畔小屋。';guide=SHOP.points.home;
   }
   return;
  }
  if(!(s.inside||record.stage==='bag'&&inHome(v.player)))return;
  hudValue(exit,'hidden',!s.inside);hudValue(exit,'disabled',!!v.player.target||v.player.moving);
  hudValue(collectPay,'hidden',!s.till||f.status.recovering||doc.hidden||wages<=0||!!checkout);
  if(!collectPay.hidden)hudValue(collectPay,'textContent','领订单工钱 '+wages+' 枚');
  const workPartner=(button,list='')=>{
   const bound=!!rolePort?.role();
   if(!bound){hudValue(button,'textContent','请同伴站到冷柜旁');goal='等同伴在冷柜旁站好。'+list;guide=SHOP.points.guest;return;}
   if(!s.till){hudValue(button,'textContent','回柜台和同伴碰头');goal='回柜台，再问同伴想不想帮忙。'+list;guide=SHOP.points.till;return;}
   hudValue(button,'hidden',true);
   hudValue(cancelInvite,'hidden',!checkout);
   hudValue(taskInvite,'hidden',!!checkout);
   hudValue(taskInvite,'disabled',!rolePort.available()||!checkoutCanAsk(v));
   goal=(checkout?'等同伴回应或走到冷柜旁。':'你可以问同伴想不想一起来；他可以拒绝。')+list;
  };
  if(s.inside&&order&&shift?.stage==='done'&&record.stage!=='selected'&&!f.status.recovering){
   const day=orderDay(),work=order.work,kind=pendingFlavor();
   hudValue(orderButton,'hidden',!work&&!!order.finished&&day<=order.finished);
   hudValue(orderButton,'disabled',exit.disabled||!!(orderFocus&&work&&!s.partner&&(v.companion.moving||v.companion.target)));
   hudValue(orderButton,'textContent',work?'继续便利店订单':'接便利店今日订单');
   if(orderFocus&&!orderButton.hidden){
    hudValue(orderPause,'hidden',false);hudValue(orderRead,'hidden',!work);
    const menu=cornerOrderMenu(work?.day??day);
    const list=menu?' 订单：昆布 '+menu.kelp+' 份，三文鱼 '+menu.salmon+' 份。':'';
    if(!work){
     goal=(menu?.note??'今日订单')+list;
     hudValue(orderButton,'textContent',s.till?'接单':'到柜台接单');guide=s.till?null:SHOP.points.till;
    }else if(!s.partner){
     workPartner(orderButton,list);
    }else if(kind&&!s.shelf){
     hudValue(orderButton,'textContent','走到木货架');goal='同伴到了，你去木架核对数量。'+list;guide=SHOP.points.aisle;
    }else if(kind){
     hudValue(orderButton,'hidden',true);
     if(packing===kind){
      hudValue(packClose,'hidden',hudValue(packConfirm,'hidden',false));
      const n=cornerPackingCount(mask);hudValue(packConfirm,'disabled',!n);
      const text='装入订单 · '+n+' 份';if(packConfirm.textContent!==text)hudValue(packConfirm,'textContent',text);
      goal=SHOP_ITEMS[kind]+'：点选饭团，再装入订单。'+list;
     }else{
      hudValue(packOpen,'hidden',false);quantities.forEach(b=>{hudValue(b,'hidden',false);});
      goal=(kind==='kelp'?'你这格放几份昆布饭团？':'冷柜这格需要核对：三文鱼放几份？')+list;
     }
    }else{
     hudValue(orderButton,'textContent',s.till?'核对完毕，交单':'回柜台交单');
     goal='两格饭团都按单装好了。回柜台交单，别漏了体验券。';guide=s.till?null:SHOP.points.till;
    }
    return;
   }
  }
  if(s.inside&&shift&&shift.stage!=='done'&&record.stage!=='selected'&&!f.status.recovering){
   hudValue(shiftButton,'hidden',false);hudValue(shiftButton,'disabled',exit.disabled||(shiftFocus&&shift.stage==='sorting'&&!s.partner&&
    (!!v.companion.target||v.companion.moving)));
   hudValue(shiftButton,'textContent',shift.stage==='sorting'?'继续两人补货':'两人帮忙补货');
   if(shiftFocus){
    hudValue(shiftStop,'hidden',false);
    if(shift.stage==='off'){
     hudValue(shiftButton,'textContent',s.till?'接下这次补货':'到柜台接活');
     guide=s.till?null:SHOP.points.till;goal='店里有两格空架。你们可以一起整理，交班后领一张店内体验券。';
    }else if(!s.partner){
     workPartner(shiftButton);
    }else if(shift.stock<3&&!s.shelf){
     hudValue(shiftButton,'textContent','你去木架');guide=SHOP.points.aisle;goal='同伴已在冷柜，你到木架前分货。';
    }else if(shift.stock<3){
     hudValue(shiftButton,'hidden',true);hudValue(shiftA,'hidden',hudValue(shiftB,'hidden',false));
     goal=shift.stock&1?'木架已补齐。你来核对冷柜粉标签：该放哪种？':'轮到你：木架绿标签放哪种？';
    }else{
     hudValue(shiftButton,'textContent',s.till?'核对两格，交班领券':'回柜台交班');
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
    hudValue(earn,'hidden',!offer);hudValue(earn,'textContent',offer?.label??'去双人街机赢体验券');
    goal=shiftButton.hidden?'没有体验券了。和同伴在双人街机完整接通三组灯，就能拿一张。':
     '没有体验券了。可以在店里一起补货领一张，也可以去双人街机赢。';return;
   }
   const bound=!!rolePort?.role();
   hudValue(partner,'hidden',s.partner||!selected||!!checkout||bound&&!s.till);
   hudValue(partner,'disabled',bound?(!rolePort.available()||!checkoutCanAsk(v)):!!v.companion.target||v.companion.moving);
   hudValue(partner,'textContent',bound?'问同伴要不要来柜台':'请同伴进店');
   hudValue(cancelInvite,'hidden',!checkout);
   hudValue(kelp,'hidden',hudValue(salmon,'hidden',!s.shelf));
   hudValue(shelfLens,'hidden',!s.shelf||f.status.recovering||!!checkout);
   hudValue(shelfLens,'textContent','近看饭团货架');
   hudValue(p,'hidden',!selected&&s.shelf);
   hudValue(p,'disabled',!!v.player.target||v.player.moving||selected&&s.till&&!s.partner);
   hudValue(p,'textContent',!selected?'走到饭团货架':!s.till?'带'+SHOP_ITEMS[record.choice]+'去柜台':
    !s.partner?'等同伴到柜台旁':'用一张店内体验券');
   goal=(!selected?'在货架旁挑一种饭团。':!s.till?'饭团在柜台，和同伴到齐后结账。':
    !s.partner?'请同伴到柜台旁陪你。':'可以用一张体验券把饭团带走。')+' 还剩 '+credits+' 张。';
   guide=!selected&&!s.shelf?SHOP.points.aisle:selected&&!s.till?SHOP.points.till:null;
  }else if(record.stage==='bag'){
   hudValue(p,'hidden',false);hudValue(p,'disabled',v.player.moving||!!v.player.target);
   hudValue(p,'textContent',s.home?'把饭团放到书桌上':s.inside?'带饭团回河畔小屋':'走到书桌另一端');
   goal=s.home?'把买来的小食放到桌上吧。':'把背包里的饭团带回小屋。';
   guide=s.home?null:SHOP.points.home;
  }else if(s.inside)goal='小屋还留着上次的饭团。吃完桌上那份，再来挑新的。';
 },hasOrderLetter:id=>!!order?.letters?.includes(id),pendingCheckout(){
  return record.stage==='selected'?{id:record.choice+':'+shopMealId(record),name:SHOP_ITEMS[record.choice],node:SHOP.points.till.id}:null;
 },pendingCarry(){
  return record.stage==='bag'?{id:shopMealId(record),name:SHOP_ITEMS[record.choice],node:SHOP.points.home.id}:null;
 },pendingWork,resumeWork,sync(next){dropCheckout();record=next;paint();},pause(){runtime.clearSample();closePacking();dropCheckout();resumingWork=null;focus=shiftFocus=orderFocus=false;},working:()=>!!resumingWork||shiftFocus||orderFocus,done:()=>shopHistory(record).brought>0,goal:()=>goal,marker:()=>guide};
}
