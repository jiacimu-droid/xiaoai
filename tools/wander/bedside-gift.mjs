import {BEDROOM,atBedroom,inBedroom} from './home-bedroom.mjs';
import {SHOP,SHOP_KEY,readShop,shopHistory,shopScope} from './corner-shop.mjs';

export const GIFT_KEY='wander-bedside-gift-v1';
export const GIFT_STYLES=Object.freeze({
 honey:Object.freeze({name:'蜜色台灯',shade:0xecc595,glow:0xffbc75}),
 moss:Object.freeze({name:'苔绿台灯',shade:0x94ad9b,glow:0xd0ebe0}),
});
export const giftStyles=['honey','moss'];
const known=id=>typeof id==='string'&&Object.hasOwn(GIFT_STYLES,id);
const n=Object.freeze({version:1,style:null,spot:'none',lit:false});
function parse(raw){
 if(raw===null)return n;
 if(typeof raw!=='string'||raw.length>128)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version!==1||!known(r.style)||!['bag','cabinet'].includes(r.spot)||
      typeof r.lit!=='boolean'||r.spot==='bag'&&r.lit)return null;
  return {version:1,style:r.style,spot:r.spot,lit:r.lit};
 }catch{return null;}
}
export const readGift=raw=>parse(raw)??n;
export const canEarnGift=storage=>shopHistory(readShop(storage.getItem(SHOP_KEY))).brought>0;
export const giftAtCabinet=v=>!!inBedroom(v?.player)&&atBedroom(v.player,BEDROOM.points.furnish,.35);
export const giftAtCounter=v=>!!v?.player&&shopScope(v).till;
export const giftCounter=SHOP.points.till;

export function changeGift(storage,{action,style,view,chapter,ready,loaded}){
 if(ready!==true||chapter!==4)return null;
 const old=parse(storage.getItem(GIFT_KEY));if(!old)return null;
 let next;
 if(action==='claim'&&old.spot==='none'&&known(style)&&giftAtCounter(view)&&
    (loaded?.includes('new_street_surface')||loaded?.includes('new_street_facades'))&&canEarnGift(storage)){
  next={version:1,style,spot:'bag',lit:false};
 }else if(giftAtCabinet(view)){
  if(action==='place'&&old.spot==='bag')next={...old,spot:'cabinet',lit:true};
  else if(action==='toggle'&&old.spot==='cabinet')next={...old,lit:!old.lit};
  else if(action==='stow'&&old.spot==='cabinet')next={...old,spot:'bag',lit:false};
 }
 if(!next)return null;
 storage.setItem(GIFT_KEY,JSON.stringify(next));return next;
}
