import {readShop,SHOP_KEY,shopHistory} from './corner-shop.mjs';

export const RECIPE_KEEPSAKE_KEY='wander-recipe-keepsake-v1';
export const RECIPE_KEEPSAKE_TITLE='岑灯的两份食谱';
const dishes=Object.freeze({
 kelp:Object.freeze({id:'keepsake-kelp',ask:'告诉岑灯：我们做了芝麻昆布饭团',
  title:'芝麻昆布饭团',steps:'芝麻先拌进温饭，海苔最后包。',
  line:'海苔最后贴，才脆。我刚来店里，岑叔也掰了半份给我。来，这做法我抄给你。'}),
 salmon:Object.freeze({id:'keepsake-salmon',ask:'告诉岑灯：我们做了柚香三文鱼饭团',
  title:'柚香三文鱼饭团',steps:'先刷一层柚子酱油，再撒细葱花。',
  line:'这层柚子酱油，是西门有次忘了留饭、赔我半个饭团时加的。来，给你食谱。'}),
});
const ids=Object.keys(dishes);
const final={id:'keepsake-again',ask:'再看看那两张食谱',line:'小的那张是芝麻昆布，大的那张我写了柚子酱油。别折在一起，油渍会把字印到另一张上。'};

function parse(raw){
 if(raw===null)return [];
 if(typeof raw!=='string'||raw.length>90)return null;
 try{
  const row=JSON.parse(raw),cards=row?.cards;
  return row?.version===1&&Array.isArray(cards)&&cards.length<=ids.length&&new Set(cards).size===cards.length&&
   cards.every(id=>ids.includes(id))?[...cards]:null;
 }catch{return null;}
}
function served(meal,id){
 const history=shopHistory(meal);
 return Boolean((id==='kelp'?history.cookedSharedMeals:history.citrusSharedMeals)||
  (meal.stage==='eaten'&&meal.shared&&meal.choice===id&&meal.garnish===(id==='kelp'?'wrapped':'citrus')));
}

export function createRecipeKeepsake(storage){
 const saved=()=>parse(storage.getItem(RECIPE_KEEPSAKE_KEY));
 const cards=()=>{try{return (saved()??[]).map(id=>dishes[id]);}catch{return [];}};
 function choices(person){
  if(person!=='xiaoyan')return [];
  try{
   const old=saved();if(!old)return [];
   if(old.length===ids.length)return [final];
   const meal=readShop(storage.getItem(SHOP_KEY));
   return ids.filter(id=>!old.includes(id)&&served(meal,id)).map(id=>dishes[id]);
  }catch{return [];}
 }
 function talk(person,choice,atCounter){
  if(person!=='xiaoyan'||atCounter!==true)return null;
  const old=saved();if(!old)return null;
  if(choice===final.id&&old.length===ids.length)return final.line;
  const id=ids.find(key=>dishes[key].id===choice);
  if(!id||old.includes(id)||!served(readShop(storage.getItem(SHOP_KEY)),id))return null;
  storage.setItem(RECIPE_KEEPSAKE_KEY,JSON.stringify({version:1,cards:[...old,id]}));
  return dishes[id].line;
 }
 return {choices,talk,cards};
}
