import {SHOP,SHOP_KEY,SHOP_ITEMS,readShop,shopScope,shopMealId,shopHistory} from './corner-shop.mjs';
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
const citrusActions=Object.freeze([
 {id:'yuzu',label:'刷一层柚子酱油'},{id:'chive',label:'撒上细葱花'},{id:'sesame',label:'拌进芝麻'},
].map(Object.freeze));
export const mealRecipePending=garnish=>garnish==='mixed'||garnish==='brushed';
const recipes=Object.freeze({
 kelp:Object.freeze({partial:'mixed',done:'wrapped',first:'sesame',last:'nori',actions:mealRecipeActions,
  start:'先选一样拌进温饭。',middle:'芝麻已经拌进温饭。现在选收尾做法。',finish:'海苔刚贴好。可以把饭团分成两份了。'}),
 salmon:Object.freeze({partial:'brushed',done:'citrus',first:'yuzu',last:'chive',actions:citrusActions,
  start:'三文鱼已经熟了。先选一层调味刷在表面。',middle:'柚子酱油刷好了。趁饭还温着，完成最后一步。',finish:'细葱花撒好了。可以把两份柚香三文鱼饭团端上桌。'}),
});
export const mealRecipeFor=choice=>typeof choice==='string'&&Object.hasOwn(recipes,choice)?recipes[choice]:null;
export const prepareKelpRecipe=(storage,view,action,enabled)=>prepareMealRecipe(storage,view,'kelp',action,enabled);
export function prepareMealRecipe(storage,view,choice,action,enabled){
 if(!enabled||!view?.player||!shopScope(view).home)return null;
 const old=readShop(storage.getItem(SHOP_KEY));
 const recipe=mealRecipeFor(choice);
 if(!recipe||old.stage!=='home'||old.choice!==choice)return null;
 const garnish=!old.garnish&&action===recipe.first?recipe.partial:
  old.garnish===recipe.partial&&action===recipe.last?recipe.done:null;
 if(!garnish)return null;
 const next={...old,...shopHistory(old),version:2,garnish};
 storage.setItem(SHOP_KEY,JSON.stringify(next));return next;
}
// A read-only resume target, not a reservation or a meal receipt.
export function pendingHomeMeal(record){
 if(!record||!Object.hasOwn(SHOP_ITEMS,record.choice))return null;
 const {stage,choice,bites=0,garnish=null}=record;
 if(!(stage==='home'||stage==='plated'&&bites<3))return null;
 const id=JSON.stringify([shopMealId(record),choice,stage,bites,garnish]);
 const name=SHOP_ITEMS[choice];
 if(stage==='home')return {id,name,node:SHOP.points.home.id,step:mealRecipePending(garnish)?'recipe':'whole'};
 return {id,name,node:MEAL.player.id,step:bites===0?'shared':bites===1?'guest':'player'};
}
export function beginMealRecord(storage,view,enabled){
 if(!enabled||!shopScope(view).home)return null;
 const old=readShop(storage.getItem(SHOP_KEY));if(old.stage!=='home'||mealRecipePending(old.garnish))return null;
 const n={...old,stage:'plated',bites:0,shared:false};
 storage.setItem(SHOP_KEY,JSON.stringify(n));return n;
}
export function finishMealRecord(storage,view,mask,token,enabled){
 if(!enabled||!token||token.rendered!==true||mask!==token.mask||![1,2,3].includes(mask)||
    (mealAt(view)&mask)!==mask)return null;
 const old=readShop(storage.getItem(SHOP_KEY));
 if(old.stage!=='plated'||old.garnish==='citrus'&&token.garnish!=='citrus'||
    token.garnish!==undefined&&token.garnish!==(old.garnish??null)||old.choice!==token.choice||old.bites!==token.before||(token.mealId??(old.version===1?1:0))!==shopMealId(old)||(old.bites&mask)!==0)return null;
 const bites=old.bites|mask,next={...old,bites,stage:bites===3?'eaten':'plated',shared:mask===3};
 if(old.version===2&&next.shared){
  next.sharedMeals++;next.firstShared??=old.choice;next.lastShared=old.choice;
  if(old.garnish==='wrapped')next.cookedSharedMeals=(old.cookedSharedMeals??0)+1;
  if(old.garnish==='citrus')next.citrusSharedMeals=(old.citrusSharedMeals??0)+1;
 }
 storage.setItem(SHOP_KEY,JSON.stringify(next));return next;
}

export function clearMealDishes(storage,view,expected,enabled){
 if(!enabled||!(mealAt(view)&1)||expected?.stage!=='eaten'||expected.cleared)return null;
 const old=readShop(storage.getItem(SHOP_KEY));
 if(old.stage!=='eaten'||old.cleared||old.choice!==expected.choice||old.garnish!==expected.garnish||
    shopMealId(old)!==shopMealId(expected))return null;
 const next={...old,cleared:true};
 storage.setItem(SHOP_KEY,JSON.stringify(next));return next;
}
