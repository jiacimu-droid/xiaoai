import {MALL_GOODS,mallCounter} from './mall.mjs';
import {HOME,inHome} from './home-room.mjs';

export const ECONOMY_KEY='wander-neighborhood-economy-v1';
export const JOBS={
 swatches:{title:'送一叠色卡',from:'xiaohua',to:'xiaoyan',pay:24,
  offer:'把这叠布料色卡带给岑灯吧。她在街角食品饮品店，等着定镜头里的颜色。'},
 battery:{title:'送一块备用电池',from:'xiaoyan',to:'ximen',pay:28,
  offer:'这里还有一块充满的电池。能帮我带给在雾汀百货值班的西门吗？'},
 tickets:{title:'送两张戏票',from:'yeyan',to:'xiaohua',pay:20,
  offer:'小花说她还没看过我们的小剧场。能帮我把这两张票带给她吗？'},
};
const blank=()=>({version:1,coins:0,job:null,deliveries:0,owned:[],display:null});
const count=n=>Number.isSafeInteger(n)&&n>=0;
const known=(table,id)=>typeof id==='string'&&Object.hasOwn(table,id);
export function readEconomy(storage){
 const raw=storage.getItem(ECONOMY_KEY);
 if(raw===null)return blank();
 const d=JSON.parse(raw);
 if(d?.version!==1||!count(d.coins)||!count(d.deliveries)||(d.job!==null&&!known(JOBS,d.job))||
    !Array.isArray(d.owned)||d.owned.some(id=>!known(MALL_GOODS,id))||
    new Set(d.owned).size!==d.owned.length||(d.display!==null&&!d.owned.includes(d.display))||
    (Object.hasOwn(d,'lanternOff')&&(d.lanternOff!==true||!d.owned.includes('lantern')))||
    (Object.hasOwn(d,'displayRight')&&(!d.owned.includes(d.displayRight)||d.displayRight===d.display)))
  throw new Error('街坊账本暂时无法读取。');
 return d;
}
export function economyAction(storage,{action,id,person,player,mallReady,homeReady,slot='left'}){
 const state=readEconomy(storage);
 const job=known(JOBS,id)?JOBS[id]:null,good=known(MALL_GOODS,id)?MALL_GOODS[id]:null;
 const desk=()=>homeReady&&inHome(player)&&!player.moving&&!player.target&&
  Math.hypot(player.x-HOME.points.lamp.x,player.z-HOME.points.lamp.z)<=.85;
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
  case 'buy':
   if(!mallReady||!good||mallCounter(player)!==good.department||state.owned.includes(id)||state.coins<good.price)return null;
   state.coins-=good.price;state.owned.push(id);
   break;
  case 'lanternPower':
   if(!desk()||(state.display!=='lantern'&&state.displayRight!=='lantern'))return null;
   if(state.lanternOff)delete state.lanternOff;
   else state.lanternOff=true;
   break;
  case 'display': {
   if(!desk()||(id!==null&&!state.owned.includes(id))||(slot!=='left'&&slot!=='right'))return null;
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
   break;
  }
  default:return null;
 }
 storage.setItem(ECONOMY_KEY,JSON.stringify(state));
 return state;
}
