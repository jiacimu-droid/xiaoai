import {consumeLoungeSip} from './lounge-sip.mjs';
import {atLoungeDisplay,loungeItem} from './lounge-display.mjs';
import {MALL_GOODS,MALL_ATELIER,inMallAtelier,inMall,mallCounter} from './mall.mjs';
import {BEDROOM_KEY,atBedroom,inHomeLounge,readBedroom} from './home-bedroom.mjs';
import {decorSpot} from './bedroom-decor.mjs';
import {ORDER_KEY,readCornerOrder,shopScope,inShop} from './corner-shop.mjs';
import {atDisplayDesk} from './desk-look.mjs';

export const BOTTLE_NOTE_LIMIT=12;
export const BOTTLE_NOTE_CHARS=48;
const noteText=v=>typeof v==='string'&&v===v.trim()&&[...v].length>0&&[...v].length<=BOTTLE_NOTE_CHARS&&!/[\r\n]/.test(v);
export const LOUNGE_TEAS=Object.freeze({
 sencha:Object.freeze({label:'柚皮煎茶',color:0xacaa51,mark:1}),
 hojicha:Object.freeze({label:'炭香焙茶',color:0x9e542a,mark:2}),
});
const liveTea=id=>typeof id==='string'&&Object.hasOwn(LOUNGE_TEAS,id);
const validLoungeTea=tea=>tea&&liveTea(tea.kind)&&(tea.cups===1||tea.cups===2)&&
 (!Object.hasOwn(tea,'partnerOnly')||tea.partnerOnly===true&&tea.cups===1);
export const ECONOMY_KEY='wander-neighborhood-economy-v1';
export const CORNER_ORDER_PAY=12;
export const JOBS={
 swatches:{title:'送一叠色卡',from:'xiaohua',to:'xiaoyan',pay:24,
  offer:'把这叠布料色卡带给岑灯吧。她在街角食品饮品店，等着定镜头里的颜色。'},
 battery:{title:'送一块备用电池',from:'xiaoyan',to:'ximen',pay:28,
  offer:'这里还有一块充满的电池。能帮我带给在雾汀百货值班的西门吗？'},
 tickets:{title:'送两张戏票',from:'yeyan',to:'xiaohua',pay:20,
  offer:'小花说她还没看过我们的小剧场。能帮我把这两张票带给她吗？'},
};
export const ATELIER_ORDER_ID='atelierCloth',ATELIER_FEE=20;
export const ATELIER_SWATCHES=Object.freeze([
 Object.freeze({id:'linen',name:'本色棉布',note:'浅米白。压在标签下也不反光。'}),
 Object.freeze({id:'moss',name:'苔绿斜纹',note:'雨后树根旁的颜色，厚实，侧光下看得到斜纹。'}),
 Object.freeze({id:'violet',name:'雾紫薄绸',note:'斜过来看会反光，摸起来很滑。'}),
 Object.freeze({id:'rose',name:'旧玫红麻布',note:'比苔绿更粗，颜色偏红。'}),
]);
const wantedSwatch=id=>id==='moss'||id==='linen';
const deskDistance=(p,n,r)=>!!p&&inMallAtelier(p)&&!p.moving&&!p.target&&Math.hypot(p.x-n.x,p.z-n.z)<=r;
export const atAtelierRack=p=>deskDistance(p,MALL_ATELIER.bench,.83);
export const atAtelierTable=p=>deskDistance(p,MALL_ATELIER.work,.83);
export const atAtelierLamp=p=>deskDistance(p,MALL_ATELIER.lightSpot,.65);
export const atelierLightLabel=Object.freeze({warm:'暖灯',cool:'冷灯'});
export const atelierPairReady=(player,companion)=>atAtelierTable(player)&&atAtelierLamp(companion);
const validLight=id=>typeof id==='string'&&Object.hasOwn(atelierLightLabel,id);
function validAtelier(s){
 return s&&['pickedUp','checked','ready','closed'].includes(s.phase)&&Array.isArray(s.selected)&&
  s.selected.every(wantedSwatch)&&new Set(s.selected).size===s.selected.length&&
  (s.phase==='pickedUp'?s.selected.length===0:s.phase==='checked'?s.selected.length<=2:s.selected.length===2);
}
export const KELP_RECIPE=Object.freeze({title:'芝麻昆布饭团',text:'趁饭还温着拌一点芝麻。海苔临上桌才包，吃起来才脆。不加酱汁。'});
export const CITRUS_RECIPE=Object.freeze({title:'柚香三文鱼饭团',text:'用熟三文鱼饭团。先刷一层薄薄的柚子酱油，再撒细葱花。葱花最后撒，才留得住青香。'});
export const DESK_RECIPES=Object.freeze([
 Object.freeze({title:'梅干紫苏饭团',text:'温饭里拌少许芝麻。把去核梅干和切细的紫苏放中间，用湿手轻捏成团。海苔吃前再包，才有脆响。'}),
 Object.freeze({title:'柚皮煎茶',text:'一小片无白瓤的柚皮放在杯边。让烧开的水稍凉，再冲煎茶；不到一分钟就倒进两只杯子，免得第二杯发苦。'}),
 Object.freeze({title:'葱花味噌汤',text:'豆腐和裙带菜加进热汤。关火后用一勺热汤化开味噌，再倒回锅里。最后撒葱花，不再滚煮。'}),
 KELP_RECIPE,CITRUS_RECIPE,
]);
const recipePage=p=>Number.isInteger(p)&&p>=0&&p<DESK_RECIPES.length;
export function plantDay(date=new Date()){
 return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
}
function validPlant(s){
 return s&&Number.isSafeInteger(s.lastDay)&&s.lastDay>=0&&Number.isInteger(s.care)&&s.care>=1&&s.care<=3;
}
const onDesk=(s,id)=>s.display===id||s.displayRight===id;
const validCut=c=>c&&Number.isSafeInteger(c.day)&&c.day>=0&&typeof c.display==='boolean'&&
 (!Object.hasOwn(c,'place')||['carried','bedroom'].includes(c.place));
export const gardenFlowerPlace=state=>state?.flowerCut?.display?(state.flowerCut.place??'vase'):null;
export const gardenCanClip=(s,today)=>s?.plantCare?.care===3&&
 onDesk(s,'windowPlant')&&onDesk(s,'vase')&&(!s.flowerCut||
  (!s.flowerCut.display&&s.plantCare.lastDay>s.flowerCut.day))&&
 Number.isSafeInteger(today)&&today>=s.plantCare.lastDay;
const blank=()=>({version:1,coins:0,job:null,deliveries:0,owned:[],display:null});
const count=n=>Number.isSafeInteger(n)&&n>=0;
const known=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id);
export function readEconomy(storage){
 const raw=storage.getItem(ECONOMY_KEY);
 if(raw===null)return blank();
 const d=JSON.parse(raw);
 if(d?.version!==1||!count(d.coins)||!count(d.deliveries)||(d.job!==null&&!known(JOBS,d.job))||
    (Object.hasOwn(d,'cornerOrdersPaid')&&(!count(d.cornerOrdersPaid)||d.cornerOrdersPaid>1000000))||
    !Array.isArray(d.owned)||d.owned.some(id=>!known(MALL_GOODS,id))||
    new Set(d.owned).size!==d.owned.length||(d.display!==null&&!d.owned.includes(d.display))||
    (Object.hasOwn(d,'lanternOff')&&(d.lanternOff!==true||!d.owned.includes('lantern')))||
    (Object.hasOwn(d,'loungeTea')&&(!d.owned.includes('teaTray')||!validLoungeTea(d.loungeTea)))||
    (Object.hasOwn(d,'loungeTeaRevision')&&(!count(d.loungeTeaRevision)||!d.owned.includes('teaTray')))||
    (Object.hasOwn(d,'loungeTeaServed')&&(!d.owned.includes('teaTray')||![1,2,3].includes(d.loungeTeaServed)))||
    (Object.hasOwn(d,'teaFilled')&&(d.teaFilled!==true||!onDesk(d,'teaTray')))||
    (Object.hasOwn(d,'atelierOrder')&&!validAtelier(d.atelierOrder))||
    (Object.hasOwn(d,'atelierLighting')&&(d.atelierOrder?.phase!=='closed'||!validLight(d.atelierLighting)))||
    (Object.hasOwn(d,'bottleBack')&&(d.bottleBack!==true||!d.owned.includes('streetBottle')))||
    (Object.hasOwn(d,'bottleNotes')&&(!d.owned.includes('streetBottle')||!Array.isArray(d.bottleNotes)||
      d.bottleNotes.length>BOTTLE_NOTE_LIMIT||!d.bottleNotes.every(noteText)))||
    (Object.hasOwn(d,'plantCare')&&(!d.owned.includes('windowPlant')||!validPlant(d.plantCare)))||
    (Object.hasOwn(d,'flowerCut')&&(!validCut(d.flowerCut)||!d.owned.includes('windowPlant')||
      !d.owned.includes('vase')||d.plantCare?.care!==3))||
    (Object.hasOwn(d,'shopFlowerGift')&&(!count(d.shopFlowerGift)||d.shopFlowerGift>(d.flowerCut?.day??-1)||
      (d.shopFlowerGift===d.flowerCut.day&&d.flowerCut.display)))||
    (Object.hasOwn(d,'recipePage')&&(!d.owned.includes('cookbook')||!recipePage(d.recipePage)))||
    (Object.hasOwn(d,'displayRight')&&(!d.owned.includes(d.displayRight)||d.displayRight===d.display)))
  throw new Error('街坊账本暂时无法读取。');
 // Old builds can set the now-wearable object on the desk. In that case
 // honor that physical inventory location without rejecting their entire save.
 if(d.wornBrooch!==true||!d.owned.includes('brooch')||onDesk(d,'brooch'))delete d.wornBrooch;
 // A pre-lounge APK can move the item back to the desk without knowing
 // the new field. Respect that desk position without discarding its ledger.
 if(Object.hasOwn(d,'displayLounge')&&(!loungeItem(d.displayLounge)||!d.owned.includes(d.displayLounge)||
    d.display===d.displayLounge||d.displayRight===d.displayLounge))delete d.displayLounge;
 if(d.displayLounge!=='teaTray')delete d.loungeTea;
 // Old builds may clear the bouquet without knowing about its location.
 if(d.flowerCut?.display===false)delete d.flowerCut.place;
 return d;
}
export function cornerWagesDue(storage){
 const economy=readEconomy(storage),order=readCornerOrder(storage.getItem(ORDER_KEY));
 return order?Math.max(0,order.total-(economy.cornerOrdersPaid??0))*CORNER_ORDER_PAY:0;
}

// An order receipt is committed by the shop first. Payment is a single
// ledger write of both credited coins and the claimed receipt watermark.
// An interrupted write leaves the exact same completed order claimable.
export function claimCornerWages(storage,{view,chapter,ready,loaded}){
 if(!ready||chapter!==4||!view?.player||
    !loaded?.some(id=>id==='new_street_surface'||id==='new_street_facades')||
    !shopScope(view).till)return null;
 const economy=readEconomy(storage),order=readCornerOrder(storage.getItem(ORDER_KEY));
 const countPaid=economy.cornerOrdersPaid??0;
 if(!order||order.total<=countPaid)return null;
 const paid=(order.total-countPaid)*CORNER_ORDER_PAY,coins=economy.coins+paid;
 if(!count(coins))return null;
 storage.setItem(ECONOMY_KEY,JSON.stringify({...economy,coins,cornerOrdersPaid:order.total}));
 return {paid,coins};
}
export function economyAction(storage,{action,id,person,player,mallReady,homeReady,loungeReady=false,slot='left',atMerchant=false,companion,comparedLights,plantReady=false,bottleReady=false,bedroomReady=false,bouquetReady=false,shopGiftReady=false,expectedPlantSlot,today=plantDay()}){
 const state=readEconomy(storage);
 const job=known(JOBS,id)?JOBS[id]:null,good=known(MALL_GOODS,id)?MALL_GOODS[id]:null;
 const desk=()=>homeReady&&atDisplayDesk(player);
 switch(action){
  case 'accept':
   if(state.job||!job||job.from!==person)return null;
   state.job=id;
   break;
  case 'return':
   if(!job||state.job!==id)return null;
   state.job=null;
   break;
  case 'deliver':
   if(!job||state.job!==id||job.to!==person||!count(state.coins+job.pay)||!count(state.deliveries+1))return null;
   state.job=null;state.coins+=job.pay;state.deliveries++;
   break;
  case 'wearBrooch':
   if(typeof id!=='boolean'||!state.owned.includes('brooch')||onDesk(state,'brooch')||
      id===(state.wornBrooch===true))return null;
   if(id)state.wornBrooch=true;else delete state.wornBrooch;
   break;
  case 'buy':
   if(!mallReady||!good||id==='windowPlant'&&!plantReady||id==='streetBottle'&&!bottleReady||mallCounter(player)!==good.department||state.owned.includes(id)||state.coins<good.price)return null;
   state.coins-=good.price;state.owned.push(id);
   break;
  case 'atelierAccept':
   if(!mallReady||!atMerchant||person!=='ximen'||!inMall(player)||state.atelierOrder)return null;
   state.atelierOrder={phase:'pickedUp',selected:[]};
   break;
  case 'atelierCheck':
   if(!mallReady||!atAtelierRack(player)||state.atelierOrder?.phase!=='pickedUp')return null;
   state.atelierOrder.phase='checked';
   break;
  case 'atelierSelect':
   if(!mallReady||!atAtelierTable(player)||state.atelierOrder?.phase!=='checked'||
      !wantedSwatch(id)||state.atelierOrder.selected.includes(id))return null;
   state.atelierOrder.selected.push(id);
   break;
  case 'atelierPack':
   if(!mallReady||!atAtelierTable(player)||state.atelierOrder?.phase!=='checked'||state.atelierOrder.selected.length!==2)return null;
   state.atelierOrder.phase='ready';
   break;
  case 'atelierDeliver':
   if(!mallReady||!atMerchant||person!=='ximen'||!inMall(player)||state.atelierOrder?.phase!=='ready'||
      !count(state.coins+ATELIER_FEE)||!count(state.deliveries+1))return null;
   state.atelierOrder.phase='closed';state.coins+=ATELIER_FEE;state.deliveries++;
   break;
  case 'atelierLighting':
   if(!mallReady||state.atelierOrder?.phase!=='closed'||!atelierPairReady(player,companion)||
      comparedLights!==3||!validLight(id)||state.atelierLighting===id)return null;
   state.atelierLighting=id;
   break;
  case 'waterPlant':
   if(expectedPlantSlot!=null&&
      (expectedPlantSlot==='left'?state.display:expectedPlantSlot==='right'?state.displayRight:
       expectedPlantSlot==='lounge'?state.displayLounge:null)!=='windowPlant')return null;
   if(!plantReady||!state.owned.includes('windowPlant')||
      !(desk()&&onDesk(state,'windowPlant')||loungeReady&&atLoungeDisplay(player)&&state.displayLounge==='windowPlant')||
      !Number.isSafeInteger(today)||today<0||today<=(state.plantCare?.lastDay??-1))return null;
   state.plantCare={lastDay:today,care:Math.min(3,(state.plantCare?.care??0)+1)};
   break;
  case 'clipGardenFlowers':
   if(!desk()||!plantReady||!gardenCanClip(state,today))return null;
   state.flowerCut={day:today,display:true};
   break;
  case 'giftGardenFlowers':
   if(!shopGiftReady||!bouquetReady||person!=='xiaoyan'||!inShop(player)||player.target!==null||player.moving||
      Object.hasOwn(state,'shopFlowerGift')||gardenFlowerPlace(state)!=='carried')return null;
   state.shopFlowerGift=state.flowerCut.day;
   state.flowerCut={day:state.flowerCut.day,display:false};
   break;
  case 'storeGardenFlowers':
   if(gardenFlowerPlace(state)!=='vase'||!(desk()&&onDesk(state,'vase')||
      loungeReady&&atLoungeDisplay(player)&&state.displayLounge==='vase'))return null;
   state.flowerCut={...state.flowerCut,display:false};
   break;
  case 'moveGardenFlowers': {
   if(!bouquetReady)return null;
   const current=gardenFlowerPlace(state);
   const atVase=desk()&&onDesk(state,'vase')||loungeReady&&atLoungeDisplay(player)&&state.displayLounge==='vase';
   const bedroom=bedroomReady?readBedroom(storage.getItem(BEDROOM_KEY)):null;
   const atCabinet=bedroom?.ornament===true&&atBedroom(player,decorSpot(bedroom.cabinet),.30);
   const allowed=current==='vase'&&id==='carried'&&atVase||
    current==='bedroom'&&id==='carried'&&atCabinet||
    current==='carried'&&(id==='bedroom'&&atCabinet||id==='vase'&&atVase);
   if(!allowed)return null;
   state.flowerCut={day:state.flowerCut.day,display:true,...(id==='vase'?{}:{place:id})};
   break;
  }
  case 'lanternPower':
   if(id!=null&&id!=='lantern'||!(desk()&&onDesk(state,'lantern')||
      loungeReady&&atLoungeDisplay(player)&&state.displayLounge==='lantern'))return null;
   if(state.lanternOff)delete state.lanternOff;
   else state.lanternOff=true;
   break;
  case 'teaTray':
   if(!desk()||id!=='teaTray'||!onDesk(state,id))return null;
   if(state.teaFilled)delete state.teaFilled;
   else state.teaFilled=true;
   break;
  case 'loungeTeaSip':
  case 'loungeTea': {
   if(!loungeReady||!atLoungeDisplay(player)||state.displayLounge!=='teaTray')return null;
   const old=state.loungeTea;
   // A refill of the same blend is a new portion, even for a legacy v1 tray.
   const revision=(state.loungeTeaRevision??0)+1;
   if(!Number.isSafeInteger(revision))return null;
   if(action==='loungeTeaSip'){
    if(!consumeLoungeSip(id,state))return null;
    if(old.cups===2)state.loungeTea={kind:old.kind,cups:1,partnerOnly:true};
    else delete state.loungeTea;
   }else if(id==='clear'&&old)delete state.loungeTea;
   else if(!old&&liveTea(id))state.loungeTea={kind:id,cups:1};
   else if(id==='second'&&old?.cups===1){
    state.loungeTea={kind:old.kind,cups:2};
    if(!old.partnerOnly&&inHomeLounge(companion)&&!companion.moving&&companion.target===null&&
       Math.hypot(companion.x-player.x,companion.z-player.z)<2.6)
     state.loungeTeaServed=(state.loungeTeaServed??0)|LOUNGE_TEAS[old.kind].mark;
   }else return null;
   state.loungeTeaRevision=revision;
   break;
  }
  case 'recipePage':
   if(!desk()||!onDesk(state,'cookbook')||!recipePage(id)||id===(state.recipePage??0))return null;
   if(id===0)delete state.recipePage;
   else state.recipePage=id;
   break;
  case 'bottleTurn':
   if(!desk()||!bottleReady||!onDesk(state,'streetBottle'))return null;
   if(state.bottleBack)delete state.bottleBack;
   else state.bottleBack=true;
   break;
  case 'bottleNote': {
   const text=typeof id==='string'?id.trim():null,old=state.bottleNotes??[];
   if(!desk()||!bottleReady||!onDesk(state,'streetBottle')||!noteText(text)||
      old.length>=BOTTLE_NOTE_LIMIT||old.at(-1)===text)return null;
   state.bottleNotes=[...old,text];
   break;
  }
  case 'loungeDisplay':
   if(!loungeReady||!atLoungeDisplay(player)||(id??null)===(state.displayLounge??null))return null;
   if(id===null){
    delete state.displayLounge;
    delete state.loungeTea;
   }
   else {
    if(state.displayLounge||!loungeItem(id)||!state.owned.includes(id)||id==='windowPlant'&&!plantReady)return null;
    if(state.display===id)state.display=null;
    if(state.displayRight===id)delete state.displayRight;
    state.displayLounge=id;
    if(id==='teaTray')delete state.teaFilled;
   }
   break;
  case 'display':
   if(id==='brooch'&&state.wornBrooch)return null; {
   if(!desk()||id==='windowPlant'&&!plantReady||id==='streetBottle'&&!bottleReady||(id!==null&&!state.owned.includes(id))||(slot!=='left'&&slot!=='right'))return null;
   if(slot==='left'){
    if(state.display===id)return null;
    state.display=id;
    if(state.displayRight===id)delete state.displayRight;
   }else{
    if((state.displayRight??null)===id)return null;
    if(id===null)delete state.displayRight;
    else{
     state.displayRight=id;
     if(state.display===id)state.display=null;
    }
   }
   if(id!==null&&state.displayLounge===id){
    delete state.displayLounge;
    if(id==='teaTray')delete state.loungeTea;
   }
   if(state.teaFilled&&!onDesk(state,'teaTray'))delete state.teaFilled;
   break;
  }
  default:return null;
 }
 storage.setItem(ECONOMY_KEY,JSON.stringify(state));
 return state;
}
