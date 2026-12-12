import {readShop,SHOP_KEY,SHOP_ITEMS,shopScope,shopMealId,shopHistory} from './corner-shop.mjs';
import {MEAL,mealAt,mealStill,beginMealRecord,finishMealRecord,clearMealDishes,prepareMealRecipe,mealRecipeFor,mealRecipePending,pendingHomeMeal} from './home-meal.mjs';
import {inHome} from './home-room.mjs';
import {KELP_RECIPE,CITRUS_RECIPE} from './neighborhood-economy.mjs';

export function mountHomeMeal(doc,{runtime,walk,notice,request,selection,available,recordChanged,storage=localStorage}){
 if(!runtime.status().mealReady)return null;
 const make=(id,title)=>{
  const b=doc.createElement('button');b.type='button';b.hidden=true;b.id=id;b.textContent=title;
  doc.querySelector('.chapterControls').append(b);return b;
 };
 const meal=make('homeMealMain','把饭团分成两份'),friend=make('homeMealInvite','问同伴要不要一起吃'),
  alone=make('homeMealAlone','先吃自己的'),cancel=make('homeMealCancel','先不吃');
 const lens=make('homeMealLens','看看餐碟');
 const style=doc.createElement('style');
 style.textContent='body[data-home-meal-inspect="yes"] .chapterControls > button:not(#homeMealLens):not(#homeMealCancel){visibility:hidden;pointer-events:none}';
 doc.body.append(style);
 const recipe=make('homeKelpRecipe','做芝麻昆布饭团');
 const sheet=doc.createElement('dialog');sheet.id='homeKelpRecipePanel';sheet.className='wander-sheet';
 sheet.setAttribute('aria-labelledby','homeKelpRecipeTitle');doc.body.append(sheet);
 const add=(tag,text,parent=sheet)=>{
  const e=doc.createElement(tag);e.textContent=text;parent.append(e);if(tag==='button')e.type='button';return e;
 };
 const recipeTitle=add('h2','');recipeTitle.id='homeKelpRecipeTitle';
 const recipeText=add('p','');
 const recipeLabel=()=>record.choice==='salmon'?CITRUS_RECIPE:KELP_RECIPE;
 const recipeStep=add('p',''),recipeError=add('p','');recipeError.setAttribute('role','status');
 const ingredients=add('section','');
 const closeRecipe=add('button','先放一放');closeRecipe.onclick=()=>sheet.close();
 const memoir=doc.createElement('p');doc.querySelector('#bookStory').prepend(memoir);
 let record=readShop(null),frame=null,turn=null,mark=null,hint=null;
 try{record=readShop(storage.getItem(SHOP_KEY));}catch{}
 function paint(r,push=true){
  record=r;
  if(push)recordChanged(r);else runtime.setHomeMeal(r);
  const h=shopHistory(r);memoir.hidden=!h.sharedMeals;
  memoir.textContent=h.sharedMeals?'小屋共餐 · '+h.sharedMeals+' 次。第一次，我们分着吃完了'+SHOP_ITEMS[h.firstShared]+'。'+
   (h.sharedMeals>1?'最近一次是'+SHOP_ITEMS[h.lastShared]+'。':'')+
   (h.cookedSharedMeals?'其中 '+h.cookedSharedMeals+' 次一起吃了自己做的芝麻昆布饭团。':'')+
   (h.citrusSharedMeals?'一起吃过 '+h.citrusSharedMeals+' 次柚香三文鱼饭团。':''):'';
 }
 paint(record,false);
 const ownAvailable=()=>frame?.visible&&frame.chapter===4&&!doc.hidden&&!doc.querySelector('dialog[open]')&&!turn&&
   record.stage==='plated'&&!(record.bites&1)&&(mealAt(runtime.snapshot())&1)!==0;
 const clearAvailable=()=>frame?.visible&&frame.chapter===4&&!doc.hidden&&!doc.querySelector('dialog[open]')&&!turn&&
   record.stage==='eaten'&&!record.cleared&&(mealAt(runtime.snapshot())&1)!==0;
 const pick=(x,y)=>(ownAvailable()||clearAvailable())&&runtime.pickHomeMeal?.(x,y,clearAvailable())==='player';
 const allowed=b=>!b.hidden&&!b.disabled&&frame?.visible&&frame?.chapter===4&&!doc.hidden;
 function valid(t){return turn===t&&frame?.visible&&frame?.chapter===4&&!doc.hidden&&selection()?.id===t.role;}
 function drop(text){
  const t=turn;turn=null;
  runtime.cancelHomeMeal();
  if(t?.phase==='walk'&&t.directed&&runtime.snapshot().companion.target===MEAL.companion.id)
   runtime.command('companion',{type:'halt'});
  if(text)notice(text);
 }
 function start(mask){
  if(!runtime.beginHomeMeal(record,mask)){drop('还没站到合适的位置，这次饭团没动。');return false;}
  if(turn)turn.phase='bite';
  else turn={phase:'bite',role:selection()?.id};
  return true;
 }
 function sync(next){
  if(!next)return;
  const old=shopHistory(record),fresh=shopHistory(next);
  const mealChanged=next.stage!==record.stage||next.choice!==record.choice||next.bites!==record.bites||next.cleared!==record.cleared||next.garnish!==record.garnish||shopMealId(next)!==shopMealId(record);
  if(!mealChanged&&old.sharedMeals===fresh.sharedMeals&&old.firstShared===fresh.firstShared&&old.lastShared===fresh.lastShared&&old.cookedSharedMeals===fresh.cookedSharedMeals&&old.citrusSharedMeals===fresh.citrusSharedMeals)return;
  if(mealChanged&&turn)drop('桌上的饭团状态变了，这次动作已停下。');
  paint(next,false);
 }
 const readFresh=()=>{try{sync(readShop(storage.getItem(SHOP_KEY)));}catch{}};
 function recipeAllowed(){
  return allowed(recipe)&&runtime.status().mealReady===true&&shopScope(runtime.snapshot()).home&&
    record.stage==='home'&&!!mealRecipeFor(record.choice)&&record.garnish!==mealRecipeFor(record.choice).done;
 }
 function renderRecipe(){
  const choice=record.choice,steps=mealRecipeFor(choice),{title,text}=recipeLabel();
  if(!steps)return;
  recipeTitle.textContent=title;recipeText.textContent=text;
  recipeStep.textContent=record.garnish===steps.partial?steps.middle:steps.start;
  recipeError.textContent='';ingredients.replaceChildren();
  for(const {id,label} of steps.actions){
   const b=add('button',label,ingredients);b.dataset.recipeIngredient=id;
   b.onclick=()=>{
    readFresh();if(!sheet.open||!recipeAllowed()||record.choice!==choice)return;
    try{
     const next=prepareMealRecipe(storage,runtime.snapshot(),choice,id,true);
     if(!next){recipeError.textContent='这一步不对，饭团没动。再看看食谱上的顺序。';return;}
     paint(next);
     if(next.garnish===steps.done){sheet.close();notice(steps.finish);}
     else renderRecipe();
    }catch{recipeError.textContent='没存好，材料和进度都还在原处。';}
   };
  }
 }
 recipe.onclick=()=>{
  readFresh();if(!recipeAllowed()||doc.querySelector('dialog[open]'))return;
  renderRecipe();sheet.showModal();
 };
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden&&sheet.open)sheet.close();});
 meal.onclick=()=>{
  if(!allowed(meal))return;
  readFresh();
  const v=runtime.snapshot();
  if(record.stage==='home'){
   try{const r=beginMealRecord(storage,v,runtime.status().mealReady&&frame.chapter===4);
    if(r){paint(r);notice('饭团已经分在两只碟子上了，一人一半。');}}
   catch{notice('这次没存住，饭团还是原来的一整份。');}
  }else if((record.stage==='plated'||record.stage==='eaten'&&!record.cleared)&&!(mealAt(v)&1)&&!walk('player',MEAL.player.id))notice('桌边有点挤，先挪一步。');
 };
 friend.onclick=async()=>{
  if(!allowed(friend)||turn)return;
  readFresh();
  const v=runtime.snapshot(),who=selection();
  if(!(mealAt(v)&1)||record.stage!=='plated'||record.bites&2)return;
  if(!who){
   if((mealAt(v)&2)===0){if(!walk('companion',MEAL.companion.id))notice('还走不到另一边，先让一下。');return;}
   start(record.bites&1?2:3);return;
  }
  if(!available()||v.companion.moving||v.companion.target!==null)return;
  const meters=(mealAt(v)&2)?0:runtime.routeMeters('companion',MEAL.companion.id);
  if(!Number.isFinite(meters)||meters>34){notice('同伴还在太远的地方，走近一点再问。');return;}
  const t={phase:'asking',role:who.id,name:who.name,origin:v,choice:record.choice,bites:record.bites,mealId:shopMealId(record)};
  turn=t;
  notice('在等'+who.name+'想不想一起吃。');
  try{
   const answer=await request(who.id,v,t.choice);
   if(!valid(t))return;
   readFresh();
   if(!valid(t))return;
   const now=runtime.snapshot();
   if(!mealStill(t.origin.player,now.player)||!mealStill(t.origin.companion,now.companion)||
       !(mealAt(now)&1)||record.choice!==t.choice||record.bites!==t.bites||shopMealId(record)!==t.mealId){drop('位置已经变了，饭团还在原处。');return;}
   const words=typeof answer?.speech==='string'?answer.speech.trim().slice(0,130):'';
   if(answer.actionId==='wait'){drop(who.name+(words?'：'+words:'想先不吃。两份都还在。'));return;}
   if(answer.actionId!=='homeMeal'){drop('这次没选出能做的动作，饭团还在。');return;}
   if(mealAt(now)&2){if(start(record.bites&1?2:3)&&words)notice(who.name+'：'+words);return;}
   if(!walk('companion',MEAL.companion.id,true)){drop('桌边过不去，饭团还在。');return;}
   Object.assign(t,{phase:'walk',directed:true,last:performance.now(),at:now.companion});
   notice(who.name+'愿意一起吃，正走来桌边。'+(words?' '+who.name+'：'+words:''));
  }catch(e){if(valid(t))drop(e.message);}
 };
 lens.onclick=()=>{
  readFresh();if(!allowed(lens)||!ownAvailable()&&!clearAvailable())return;
  const focused=runtime.homeMealFocused?.()===true;
  if(runtime.focusHomeMeal?.(!focused)&&!focused)notice(clearAvailable()?'点空餐碟，把桌上的两只碟子收好。':'点自己的那只餐碟，就能拿起半份饭团。');
 };
 alone.onclick=()=>{
  if(!allowed(alone)||turn)return;
  readFresh();
  if(!(mealAt(runtime.snapshot())&1)||record.stage!=='plated'||record.bites&1)return;
  start(1);
 };
 cancel.onclick=()=>{if(allowed(cancel))drop('先不吃了，饭团还在碟子里。');};
 return {refresh(f){
  frame=f;mark=hint=null;
  const enabled=f.visible&&f.chapter===4&&f.status.mealReady&&!doc.hidden,v=f.view,mask=mealAt(v);
  meal.hidden=friend.hidden=alone.hidden=cancel.hidden=recipe.hidden=lens.hidden=true;
  if(!enabled||(mask&1)===0||!(record.stage==='plated'&&!(record.bites&1)||record.stage==='eaten'&&!record.cleared))runtime.focusHomeMeal?.(false);
  if(sheet.open&&(!enabled||!shopScope(v).home))sheet.close();
  const inspecting=enabled&&runtime.homeMealFocused?.()===true?'yes':'no';
  if(doc.body.dataset.homeMealInspect!==inspecting)doc.body.dataset.homeMealInspect=inspecting;
  const phase=record.stage+':'+(record.bites??0);
  if(doc.body.dataset.homeMeal!==phase)doc.body.dataset.homeMeal=phase;
  if(turn&&!valid(turn)){drop();return;}
  if(!enabled)return;
  if(turn){
   cancel.hidden=false;
   if(turn.phase==='asking'&&(!mealStill(turn.origin.player,v.player)||!mealStill(turn.origin.companion,v.companion))){
    drop('这次邀请已经取消，饭团还在。');return;
   }
   if(turn.phase==='walk'){
    if(!(mask&1)){drop('你走开了，先把饭团留在桌上。');return;}
    if(mask&2){start(record.bites&1?2:3);return;}
    else{
     const other=v.companion,near=Math.hypot(other.x-MEAL.companion.x,other.z-MEAL.companion.z)<.42;
     if(other.target!==MEAL.companion.id&&!(near&&other.target===null&&other.moving)){drop('同伴没有走到，饭团还在。');return;}
     if(Math.hypot(other.x-turn.at.x,other.z-turn.at.z)>.06){turn.at=other;turn.last=performance.now();}
     else if(!other.moving&&performance.now()-turn.last>12000){drop('同伴被挡住了，饭团还在。');return;}
    }
   }
   if(turn.phase==='bite'){
    if(!f.status.mealBusy){drop('刚才的动作停下了，饭团还在。');return;}
    const receipt=f.status.mealReceipt;
    if(receipt){
     try{
      const n=finishMealRecord(storage,runtime.snapshot(),receipt.mask,receipt,true);
      if(!n){drop('刚才没吃完，饭团还在。');return;}
      drop();paint(n);
      notice(n.shared?'你们把两份都吃完了，纪念册记下了这顿小食。':
       n.stage==='eaten'?'最后半份饭团也吃完了。':'这一份吃完了。没动过的那份还留着。');
      return;
     }catch{drop('这次没存住，食物还在原样。');return;}
    }
   }
   hint=turn.phase==='asking'?'先听听同伴自己的意思。':turn.phase==='walk'?'等同伴真的走到另一边。':'正在吃饭团，走开会中止。';
   return;
  }
  if(!inHome(v.player))return;
  if(record.stage==='home'&&shopScope(v).home){
   meal.hidden=mealRecipePending(record.garnish);meal.disabled=false;meal.textContent='把饭团分成两份';
   recipe.hidden=!mealRecipeFor(record.choice)||record.garnish===mealRecipeFor(record.choice).done;
   recipe.textContent=(mealRecipePending(record.garnish)?'继续做':'做')+recipeLabel().title;
   return;
  }
  if(record.stage==='eaten'&&!record.cleared){
   if(!(mask&1)){
    meal.hidden=false;meal.disabled=v.player.moving||!!v.player.target;
    meal.textContent='走到桌边收餐碟';mark=MEAL.player;
   }else{
    lens.hidden=false;lens.textContent=runtime.homeMealFocused?.()?'放下镜头':'看看空餐碟';
   }
   return;
  }
  if(record.stage!=='plated')return;
  if(!(mask&1)){
   meal.hidden=false;meal.disabled=v.player.moving||!!v.player.target;
   meal.textContent='走到餐碟旁';mark=MEAL.player;
  }else{
   if(!(record.bites&1)){
    alone.hidden=false;alone.disabled=false;
    lens.hidden=false;lens.textContent=runtime.homeMealFocused?.()?'放下镜头':'看看餐碟';
   }
   if(!(record.bites&2)){
    friend.hidden=false;
    friend.disabled=v.companion.moving||!!v.companion.target||!!selection()&&!available();
    friend.textContent=selection()?(record.bites&1?'问同伴想不想吃那半份':'问同伴要不要一起吃'):mask&2?(record.bites&1?'让同伴吃剩下的半份':'在桌边吃饭团'):'请同伴到另一边';
   }
  }
  hint=record.bites===0?'桌上有两份饭团，可以一起吃，也可以先留一份。':record.bites&1?'你已经吃过自己的半份，同伴的还在碟子里。':'你的半份还留在碟子里。';
 },pick,tap(x,y){
  const expected=record;readFresh();if(!pick(x,y))return false;
  if(!clearAvailable())return expected.stage==='plated'&&shopMealId(record)===shopMealId(expected)&&start(1);
  try{
   const next=clearMealDishes(storage,runtime.snapshot(),expected,true);
   if(next){runtime.focusHomeMeal?.(false);paint(next);notice('餐碟收好了，桌子空出来了。');}
   return !!next;
  }catch{notice('这次没存好，餐碟还留在桌上。');return false;}
 },sync,pending:()=>pendingHomeMeal(record),
 resume(id){
  if(turn||doc.hidden||doc.querySelector('dialog[open]')||!frame?.visible||frame.chapter!==4)return;
  readFresh();
  const plan=pendingHomeMeal(record),status=runtime.status(),view=runtime.snapshot();
  if(!plan||plan.id!==id||!status.mealReady||status.recovering)return;
  const ready=plan.node===MEAL.player.id?(mealAt(view)&1)!==0:shopScope(view).home;
  if(ready){notice('饭团还在桌上。你可以决定现在要不要继续。');return;}
  if(!walk('player',plan.node))notice('暂时走不到桌边，饭团还留在原处。');
 },
 cancel(){drop();},active:()=>!!turn,goal:()=>hint,marker:()=>mark};
}
