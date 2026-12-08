import {SHOP,SHOP_KEY,readShop,shopScope,shopMealId,shopHistory} from './corner-shop.mjs';
import {HOME,inHome} from './home-room.mjs';
import {createWalkSurface} from './world-core.mjs';

export const MEAL=Object.freeze({
 player:Object.freeze({id:'home_meal_you',x:-42.05,y:.05,z:11.75}),
 companion:Object.freeze({id:'home_meal_guest',x:-39.95,y:.05,z:11.75}),
 plates:Object.freeze({
  player:Object.freeze({x:-42.184,y:1.019,z:12.076}),
  companion:Object.freeze({x:-39.751,y:1.015,z:12.076}),
 }),
 duration:2.86,
});
const stand=(p,n,r=.075)=>!!p&&inHome(p)&&p.node===n.id&&p.target===null&&!p.moving&&
 Math.hypot(p.x-n.x,p.z-n.z)<r&&Math.abs(p.y-n.y)<.14;
export function mealAt(view){return (stand(view?.player,MEAL.player)?1:0)|(stand(view?.companion,MEAL.companion)?2:0);}
export function mealStill(p,q){return !!p&&!!q&&!q.moving&&q.target===null&&
 Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.42;}
export function homeMealLayout(layout){
 if(!layout.riverHome||!layout.cornerShop||layout.homeMeal)return layout;
 const g=createWalkSurface(layout.terrain),nodes=[MEAL.player,MEAL.companion],links=[
  [HOME.points.threshold.id,MEAL.player.id],[HOME.points.lamp.id,MEAL.player.id],
  [HOME.points.companion.id,MEAL.companion.id],[SHOP.points.home.id,MEAL.companion.id],
 ];
 const all=[...layout.nodes,...nodes],by=new Map(all.map(n=>[n.id,n]));
 if(by.size!==all.length||nodes.some(p=>!g.allowed(p.x,p.z)||Math.abs(g.heightAt(p.x,p.z)-p.y)>.019)||
  links.some(([a,b])=>!by.get(a)||!by.get(b)||!g.clearLine(by.get(a),by.get(b))||!g.clearLine(by.get(b),by.get(a))))return layout;
 return {...layout,homeMeal:true,nodes:all,edges:[...layout.edges,...links]};
}
export const mealRecipeActions=Object.freeze([
 {id:'sesame',label:'撒一点芝麻'},{id:'nori',label:'把海苔包上'},{id:'sauce',label:'淋上酱汁'},
].map(Object.freeze));
export function prepareKelpRecipe(storage,view,action,enabled){
 if(!enabled||!view?.player||!shopScope(view).home)return null;
 const old=readShop(storage.getItem(SHOP_KEY));
 if(old.stage!=='home'||old.choice!=='kelp')return null;
 const garnish=!old.garnish&&action==='sesame'?'mixed':old.garnish==='mixed'&&action==='nori'?'wrapped':null;
 if(!garnish)return null;
 const next={...old,...shopHistory(old),version:2,garnish};
 storage.setItem(SHOP_KEY,JSON.stringify(next));return next;
}
export function beginMealRecord(storage,view,enabled){
 if(!enabled||!shopScope(view).home)return null;
 const old=readShop(storage.getItem(SHOP_KEY));if(old.stage!=='home'||old.garnish==='mixed')return null;
 const n={...old,stage:'plated',bites:0,shared:false};
 storage.setItem(SHOP_KEY,JSON.stringify(n));return n;
}
export function finishMealRecord(storage,view,mask,token,enabled){
 if(!enabled||!token||token.rendered!==true||mask!==token.mask||![1,2,3].includes(mask)||
    (mealAt(view)&mask)!==mask)return null;
 const old=readShop(storage.getItem(SHOP_KEY));
 if(old.stage!=='plated'||old.choice!==token.choice||old.bites!==token.before||(token.mealId??(old.version===1?1:0))!==shopMealId(old)||(old.bites&mask)!==0)return null;
 const bites=old.bites|mask,next={...old,bites,stage:bites===3?'eaten':'plated',shared:mask===3};
 if(old.version===2&&next.shared){
  next.sharedMeals++;next.firstShared??=old.choice;next.lastShared=old.choice;
  if(old.garnish==='wrapped')next.cookedSharedMeals=(old.cookedSharedMeals??0)+1;
 }
 storage.setItem(SHOP_KEY,JSON.stringify(next));return next;
}
