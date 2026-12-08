import {ECONOMY_KEY,JOBS,DESK_RECIPES,readEconomy,economyAction} from './neighborhood-economy.mjs';
import {MALL,MALL_ATELIER,MALL_GOODS,MALL_NAME,inMall,inMallAtelier,mallCounter} from './mall.mjs';
import {HOME,inHome} from './home-room.mjs';

export function mountNeighborhood(doc,{runtime,walk,openResident,sites,stopDrive,outfits,storage=localStorage}){
 const add=(tag,parent,words='')=>{
  const el=doc.createElement(tag);el.textContent=words;parent.append(el);return el;
 };
 const button=(parent,words,click)=>{
  const el=add('button',parent,words);el.type='button';el.onclick=click;return el;
 };
 const deck=doc.querySelector('.chapterControls'),hud=doc.getElementById('streetWallet');
 const find=id=>sites.find(r=>r.id===id);
 const dialog=add('dialog',doc.body);dialog.id='neighborhoodPanel';dialog.className='wander-sheet';
 dialog.setAttribute('aria-labelledby','neighborhoodTitle');
 const title=add('h2',dialog);title.id='neighborhoodTitle';
 const balance=add('p',dialog),list=add('section',dialog),error=add('p',dialog);
 dialog.addEventListener('close',()=>{if(!dialog.open)returning=null;});
 error.setAttribute('role','status');
 button(dialog,'回到街上',()=>dialog.close());
 let frame=null,mode=null,record=null,returning=null;
 function load(){
  try{return readEconomy(storage);}catch{return null;}
 }
 function currentCommission(){
  const saved=load(),job=saved?.job&&JOBS[saved.job],to=job&&find(job.to);
  if(!to)return null;
  return {id:saved.job,title:job.title,name:to.name,area:to.area,pay:job.pay,node:to.meet.id};
 }
 const arrange=()=>runtime.setHomeKeepsake({left:record?.display??null,right:record?.displayRight??null,lanternOn:record?.lanternOff!==true,teaFilled:record?.teaFilled===true,recipePage:record?.recipePage??0});
 function apply(action,id,person,slot){
  const status=runtime.status(),{player}=runtime.snapshot();
  const next=economyAction(storage,{action,id,person,slot,player,mallReady:status.mallReady,homeReady:status.homeReady});
  if(next){record=next;if(['display','lanternPower','teaTray','recipePage'].includes(action))arrange();}
  return next;
 }
 function row(name,detail,label,click){
  const article=add('article',list);
  add('h3',article,name);add('p',article,detail);
  if(label)return button(article,label,click);
 }
 function go(id,name){
  if(walk({id,name}))dialog.close();
  else error.textContent='现在走不到，先挪到宽一点的地方。';
 }
 function render(){
  list.replaceChildren();error.textContent='';
  record=load();
  balance.textContent=record?'零钱 '+record.coins+' 枚':'街坊账本暂时无法读取。';
  if(!record)return;
  const {player}=runtime.snapshot(),status=runtime.status();
  if(mode==='jobs'){
   title.textContent='街坊委托';
   balance.textContent+=' · 已完成 '+record.deliveries+' 趟';
   if(record.job){
    const job=JOBS[record.job],to=find(job.to);
    row(job.title,'进行中 · 交给'+(to?.name??'收件人')+' · '+job.pay+' 枚',to?'去找'+to.name:null,()=>{
     dialog.close();openResident(to);
    });
    if(returning===record.job){
     const putBack=row('确定退回这份委托？','不会扣零钱，也不会结算这份跑腿酬劳。','确认退回',()=>{
      const id=returning;
      if(!id||id!==record?.job)return;
      try{
       const updated=apply('return',id);
       returning=null;render();
       error.textContent=updated?'委托已退回，可以另接一份。':'这份委托已经变了，请重新查看。';
      }catch{error.textContent='这次没能退回，委托仍在账本上。';}
     });
     putBack.dataset.returnJob='';
     button(putBack.parentElement,'继续跑这一趟',()=>{returning=null;render();});
    }else row('暂时不做这份？','退回后就能接别的街坊委托。','退回委托',()=>{
     returning=record.job;render();
     list.querySelector('[data-return-job]')?.focus();
    });
   }else for(const job of Object.values(JOBS)){
    const from=find(job.from);
    if(from&&find(job.to))row(job.title,from.name+'（'+from.area+'） → '+find(job.to).name+'（'+find(job.to).area+'） · '+job.pay+' 枚','去找'+from.name,()=>{
     dialog.close();openResident(from);
    });
   }
   if(status.mallReady)row(MALL_NAME,'衣饰、饰品和家居','前往百货',()=>go(MALL.lobby.id,MALL_NAME));
  }else if(mode==='mall'){
   title.textContent=MALL_NAME;
   const at=mallCounter(player);
   for(const dept of MALL.counters){
    if(at!==dept.id){
     row(dept.name,'到柜台旁选货。','走到柜台',()=>go(MALL[dept.id].id,dept.name));continue;
    }
    for(const [id,goods] of Object.entries(MALL_GOODS)){
     if(goods.department!==dept.id)continue;
     const owned=record.owned.includes(id);
     const buy=row(goods.name,goods.description,owned?'已买下':'购买 · '+goods.price+' 枚',()=>{
      try{
       if(apply('buy',id)){outfits.refresh();render();}
       else error.textContent='请在柜台旁停好，确认零钱够用。';
      }catch{error.textContent='这笔购买没存下来。';}
     });
     buy.disabled=owned||record.coins<goods.price;
     if(!owned&&buy.disabled)buy.textContent='需要 '+goods.price+' 枚';
     if(owned&&goods.uniform)button(buy.parentElement,'换穿',()=>{
      error.textContent=outfits.wear(id)?'已换穿'+goods.name+'。':'当前主角的模型无法使用这款配色。';
     });
    }
   }
  }else{
   title.textContent='小屋的陈列';
   if(!record.owned.length)row('书桌还有空位','去雾汀百货挑一件喜欢的物品。');
   for(const id of record.owned){
    const placed=record.display===id?'left':record.displayRight===id?'right':null;
    const names={left:'左边',right:'右边'};
    const put=(slot,value)=>{
     try{
      if(apply('display',value,null,slot)){
       render();
       const replacement=list.querySelector('[data-shelf-item="'+id+'"]');
       replacement?.focus();
      }else error.textContent='请先走到小屋书桌旁。';
     }catch{error.textContent='陈列没有保存，物品留在原处。';}
    };
    const first=placed??'left';
    const main=row(MALL_GOODS[id].name,placed?'正在书桌'+names[placed]:'在你的收藏里',
     placed?'收起来':'摆到左边',()=>put(first,placed?null:id));
    main.dataset.shelfItem=id;
    const other=first==='left'?'right':'left';
    button(main.parentElement,(placed?'移到':'摆到')+names[other],()=>put(other,id));
    if(placed)button(main.parentElement,'近看'+MALL_GOODS[id].name,()=>{
     if(mode!=='home'||!dialog.open||doc.hidden)return;
     if(runtime.inspectDesk(placed,id))dialog.close();
     else error.textContent='请在书桌旁停好。如果有人挡住，等对方让一步。';
    });
    if(id==='teaTray'&&placed){
     const pour=button(main.parentElement,record.teaFilled?'倒空两只杯子':'给两只杯子斟茶',()=>{
      if(mode!=='home'||!dialog.open||doc.hidden)return;
      try{
       if(!apply('teaTray','teaTray')){error.textContent='请在书桌旁停好，再用茶盘。';return;}
       render();list.querySelector('[data-tea-tray]')?.focus();
      }catch{error.textContent='这次没存住，杯里的茶保持原样。';}
     });pour.dataset.teaTray='';
    }
    if(id==='cookbook'&&placed){
     const page=record.recipePage??0,recipe=DESK_RECIPES[page];
     const reading=add('p',main.parentElement,(page+1)+' / '+DESK_RECIPES.length+' · '+recipe.title+'：'+recipe.text);
     reading.setAttribute('aria-live','polite');
     const turn=button(main.parentElement,'翻到下一页',()=>{
      if(mode!=='home'||!dialog.open||doc.hidden)return;
      try{
       if(!apply('recipePage',(page+1)%DESK_RECIPES.length)){error.textContent='请在书桌旁停好，再翻食谱。';return;}
       render();list.querySelector('[data-recipe-next]')?.focus();
      }catch{error.textContent='书签没存下来，食谱留在原页。';}
     });turn.dataset.recipeNext='';
    }
    if(id==='lantern'&&placed){
     const power=button(main.parentElement,record.lanternOff?'点亮小夜灯':'熄灭小夜灯',()=>{
      try{
       if(!apply('lanternPower','lantern')){error.textContent='请站在书桌旁，先把小夜灯摆出来。';return;}
       render();
       list.querySelector('[data-lantern-power]')?.focus();
      }catch{error.textContent='这次没存住，小夜灯保持原样。';}
     });
     power.dataset.lanternPower='';
    }
   }
  }
 }
 function open(next){
  if(!frame?.visible||doc.querySelector('dialog[open]'))return;
  stopDrive();mode=next;returning=null;render();dialog.showModal();
 }
 const shop=button(deck,'逛百货',()=>open('mall')),home=button(deck,'布置书桌',()=>{
  const p=runtime.snapshot().player,n=HOME.points.lamp;
  if(Math.hypot(p.x-n.x,p.z-n.z)>.85){walk({id:n.id,name:'小屋书桌'});return;}
  open('home');
 });
 const atAtelier=p=>inMallAtelier(p)&&!p.moving&&!p.target&&
  Math.hypot(p.x-MALL_ATELIER.bench.x,p.z-MALL_ATELIER.bench.z)<1.75;
 const atelier=button(deck,'在工作室试穿',()=>{
  if(atelier.hidden||!frame?.visible||doc.hidden||!atAtelier(runtime.snapshot().player))return;
  outfits.open(stopDrive);
 });atelier.id='atelierWardrobe';atelier.hidden=true;
 const deskBack=button(deck,'回到原视角',()=>runtime.inspectDesk(null));
 deskBack.id='deskInspectBack';
 const deskTea=button(deck,'给两只杯子斟茶',()=>{
  if(deskTea.hidden||doc.hidden||doc.querySelector('dialog[open]')||runtime.status().deskFocus!=='teaTray')return;
  try{apply('teaTray','teaTray');}catch{deskTea.textContent='没存住，茶杯没变';}
 });
 deskTea.id='deskTeaTray';deskTea.hidden=true;
 const deskPower=button(deck,'熄灭小夜灯',()=>{
  if(deskPower.hidden||doc.hidden||doc.querySelector('dialog[open]')||runtime.status().deskFocus!=='lantern')return;
  try{apply('lanternPower','lantern');}catch{deskPower.textContent='没存住，灯没动';}
 });
 deskPower.id='deskInspectPower';
 shop.hidden=home.hidden=deskBack.hidden=deskPower.hidden=true;
 hud.onclick=()=>open('jobs');
 record=load();arrange();
 doc.defaultView.addEventListener('storage',e=>{
  if(e.key!==ECONOMY_KEY||e.storageArea!==storage)return;
  record=load();arrange();
  if(dialog.open)render();
 });
 return {
  openJobs:()=>open('jobs'),
  currentCommission,
  continueCommission(id){
   const job=currentCommission();
   if(frame?.visible&&job?.id===id&&!doc.hidden&&!doc.querySelector('dialog[open]')){
    openResident(find(JOBS[id].to));
   }
  },
  residentChoices(person){
   const current=load();
   if(!current)return [];
   if(current.job){
    const job=JOBS[current.job];
    if(job.to!==person.id)return [];
    return [{id:'jobDeliver',ask:'交付「'+job.title+'」',run:()=>{
     if(!apply('deliver',current.job,person.id))return null;
     return '我收到了。辛苦你跑一趟，这是说好的 '+job.pay+' 枚。';
    }}];
   }
   const entry=Object.entries(JOBS).find(([,job])=>job.from===person.id&&find(job.to));
   if(!entry)return [];
   const [id,job]=entry;
   return [{id:'jobAccept',ask:'接委托 · '+job.title+'（'+job.pay+' 枚）',run:()=>apply('accept',id,person.id)?job.offer:null}];
  },
  refresh(next){
   frame=next;const {player}=next.view;
   shop.hidden=!next.visible||!next.status.mallReady||!inMall(player)||player.moving||!!player.target;
   atelier.hidden=!next.visible||!next.status.mallReady||!atAtelier(player);
   home.hidden=!next.visible||!next.status.homeReady||!inHome(player)||player.moving||!!player.target;
   let focus=next.status.deskFocus;
   if(focus&&(!next.visible||doc.hidden||doc.querySelector('dialog[open]'))){runtime.inspectDesk(null);focus=null;}
   deskBack.hidden=!focus;deskPower.hidden=focus!=='lantern';deskTea.hidden=focus!=='teaTray';
   const teaLabel=record?.teaFilled?'倒空两只杯子':'给两只杯子斟茶';
   if(!deskTea.hidden&&deskTea.textContent!==teaLabel)deskTea.textContent=teaLabel;
   const label=record?.lanternOff?'点亮小夜灯':'熄灭小夜灯';
   if(!deskPower.hidden&&deskPower.textContent!==label)deskPower.textContent=label;
   if(focus)home.hidden=true;
   hud.hidden=!sites.length&&!next.status.mallReady;
   const text=record?'零钱 '+record.coins+' 枚':'街坊账本';
   if(hud.textContent!==text)hud.textContent=text;
   if(dialog.open&&(!next.visible||mode==='mall'&&!inMall(player)||mode==='home'&&!inHome(player)))dialog.close();
  },
 };
}
