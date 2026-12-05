import {GIFT_KEY,GIFT_STYLES,giftStyles,canEarnGift,changeGift,giftAtCabinet,giftAtCounter,giftCounter,readGift} from './bedside-gift.mjs';
import {BEDROOM,inBedroom} from './home-bedroom.mjs';
import {inShop,SHOP_KEY} from './corner-shop.mjs';

export function mountBedsideGift(doc,{runtime,walk,pauseOthers,notice,hasShopHistory,storage=localStorage}){
 const stat=runtime.status();
 if(!stat.bedroomReady||!stat.cornerShopReady)return null;
 function button(where,id,title){
  const b=doc.createElement('button');
  b.id=id;b.type='button';b.textContent=title;b.hidden=true;
  doc.querySelector(where).append(b);return b;
 }
 const deck='.chapterControls',route=button('.routeButtons','giftHomeRoute','带新台灯回卧室'),
  get=button(deck,'lampToCounter','去柜台看看赠送的台灯'),
  back=button(deck,'lampWalkHome','带台灯回家'),setup=button(deck,'lampSetup','在床头柜摆台灯'),
  stow=button(deck,'lampStow','把新台灯收好');
 const select=giftStyles.map(k=>button(deck,'lampClaim_'+k,'领取'+GIFT_STYLES[k].name));
 let record=readGift(null),earned=false,frame=null,marker=null,goal=null;
 const journal=doc.createElement('p');doc.querySelector('#bookStory').prepend(journal);
 function sync(){
  try{record=readGift(storage.getItem(GIFT_KEY));earned=canEarnGift(storage);}catch{}
  runtime.setBedsideGift(record);
  journal.hidden=!record.style;
  journal.textContent=record.style?'河畔小屋 · '+GIFT_STYLES[record.style].name+(record.spot==='cabinet'?'摆在床头柜上。':'已收在背包里。'):'';
 }
 sync();
 doc.defaultView.addEventListener('storage',e=>{if(e.storageArea===storage&&[GIFT_KEY,SHOP_KEY].includes(e.key))sync();});
 const active=()=>frame?.visible&&frame.chapter===4&&!doc.hidden&&!doc.querySelector('dialog[open]');
 const valid=b=>active()&&!b.hidden&&!b.disabled&&!runtime.status().recovering;
 const go=n=>{if(!walk(n.id))notice('前面有点挤，先留点空再走。');};
 function act(action,style){
  if(!active())return;
  try{
   const s=runtime.status();
   const next=changeGift(storage,{action,style,view:runtime.snapshot(),chapter:frame.chapter,loaded:s.loaded,
    ready:s.bedroomReady&&s.cornerShopReady&&!s.recovering&&!s.restBusy.player&&!s.decoration&&!s.curtain});
   if(!next)return;
   sync();
   notice(action==='claim'?GIFT_STYLES[next.style].name+'收进背包了，不扣饭团体验券。':
    action==='place'?'新台灯摆好了，下次回家还在。':
    action==='stow'?'新台灯收回背包了。':next.lit?'台灯亮了。':'台灯关了。');
  }catch{notice('这次没有保存，台灯还在原来的状态。');}
 }
 get.onclick=()=>{if(valid(get)){pauseOthers();go(giftCounter);}};
 select.forEach((b,i)=>{b.onclick=()=>{if(valid(b))act('claim',giftStyles[i]);};});
 for(const b of [route,back])b.onclick=()=>{if(valid(b)){pauseOthers();go(BEDROOM.points.furnish);}};
 setup.onclick=()=>{
  if(!valid(setup))return;
  if(!giftAtCabinet(runtime.snapshot())){pauseOthers();go(BEDROOM.points.furnish);}
  else act(record.spot==='bag'?'place':'toggle');
 };
 stow.onclick=()=>{if(valid(stow))act('stow');};
 return {sync,marker:()=>marker,goal:()=>goal,refresh(f){
  frame=f;marker=goal=null;
  const {player}=f.view,s=f.status;
  doc.body.dataset.bedsideGift=record.spot;
  doc.body.dataset.bedsideLight=record.spot==='cabinet'?(record.lit?'on':'off'):'original';
  route.hidden=get.hidden=back.hidden=setup.hidden=stow.hidden=true;
  select.forEach(b=>b.hidden=true);
  if(!active()||s.recovering)return;
  const still=!player.target&&!player.moving,bed=inBedroom(player),shop=inShop(player);
  if(record.spot==='bag'){route.hidden=bed;route.disabled=!still;back.hidden=!shop;back.disabled=!still;}
  if(shop&&record.spot==='none'){
   if(hasShopHistory?.()??earned){
    if(giftAtCounter(f.view)){
     select.forEach(b=>{b.hidden=false;b.disabled=!s.loaded.includes('new_street_surface')&&!s.loaded.includes('new_street_facades');});
     goal='给以前来过的客人留了两盏台灯。挑一盏带回家，不扣体验券。';
    }else{get.hidden=false;get.disabled=!still;if(player.target===giftCounter.id)marker=giftCounter;}
   }
  }
  if(bed&&record.spot!=='none'){
   const at=giftAtCabinet(f.view);
   setup.hidden=false;setup.disabled=!still||!!s.restBusy.player||!!s.decoration||!!s.curtain;
   setup.textContent=!at?'到床头柜边整理台灯':record.spot==='bag'?'把新台灯摆在柜面':record.lit?'关掉台灯':'打开台灯';
   stow.hidden=!at||record.spot!=='cabinet';stow.disabled=setup.disabled;
   if(player.target===BEDROOM.points.furnish.id)marker=BEDROOM.points.furnish;
  }
 }};
}
