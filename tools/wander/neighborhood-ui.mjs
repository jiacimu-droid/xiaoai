import {hudValue} from './hud-value.mjs';
import {ownLoungeTea,sameLoungeTea} from './lounge-sip.mjs';
import {atLoungeDisplay,loungeItem} from './lounge-display.mjs';
import {HOME_LOUNGE,inHomeLounge} from './home-bedroom.mjs';
import {ECONOMY_KEY,JOBS,LOUNGE_TEAS,DESK_RECIPES,BOTTLE_NOTE_LIMIT,BOTTLE_NOTE_CHARS,ATELIER_ORDER_ID,ATELIER_FEE,ATELIER_SWATCHES,plantDay,gardenCanClip,gardenFlowerPlace,atAtelierRack,atAtelierTable,atAtelierLamp,atelierPairReady,atelierLightLabel,readEconomy,economyAction} from './neighborhood-economy.mjs';
import {MALL,MALL_ATELIER,MALL_GOODS,MALL_NAME,inMall,inMallAtelier,mallCounter} from './mall.mjs';
import {HOME,inHome} from './home-room.mjs';
import {inShop} from './corner-shop.mjs';

export function mountNeighborhood(doc,{runtime,walk,openResident,sites,stopDrive,walkCompanion,outfits,notice=()=>{},clothControls=()=>true,storage=localStorage}){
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
 let frame=null,mode=null,record=null,returning=null,compared=0,lampPreview=null;
 const teaMemo=add('p',doc.querySelector('#bookStory'));teaMemo.id='loungeTeaMemo';teaMemo.hidden=true;
 const flowerMemo=add('p',doc.querySelector('#bookStory'),'暖灯便利店 · 把亲手养的一束花送给岑灯，她留在了收银台。');flowerMemo.hidden=true;
 function load(){
  try{return readEconomy(storage);}catch{return null;}
 }
 const clothTitle='给雨夜短片配布',clothNote='西门：旧戏服缺两块不抢镜的布。找像雨后树根的绿色，以及一块不反光的浅色棉布。';
 const atelierClerk=()=>{const p=find('ximen');return p?.zone==='mall'?p:null;};
 function clothTask(saved){
  const phase=saved?.atelierOrder?.phase,to=atelierClerk();
  if(!phase||phase==='closed'||!to||!runtime.status().mallReady)return null;
  const pick=phase==='pickedUp',hand=phase==='ready';
  return {id:ATELIER_ORDER_ID,title:clothTitle,area:'雾汀百货',
   name:hand?to.name:pick?'布料架':'裁布台',pay:ATELIER_FEE,
   node:hand?to.meet.id:pick?MALL_ATELIER.bench.id:MALL_ATELIER.work.id,
   label:hand?'去找西门':pick?'去布料架':'去裁布台',
   summary:hand?'样布已经包好了，回去当面交给西门。':pick?'先去布料架辨认布样。':'去裁布台选齐两块布并打包。'};
 }
 function followCloth(job){
  if(job?.id!==ATELIER_ORDER_ID)return;
  const merchant=atelierClerk();
  if(merchant&&job.node===merchant.meet.id){dialog.close();openResident(merchant);}
  else if(walk({id:job.node,name:job.name})){if(dialog.open)dialog.close();}
  else if(dialog.open)error.textContent='现在走不到，先挪到宽一点的地方。';
 }
 function currentCommission(){
  const saved=load(),job=saved?.job&&JOBS[saved.job],to=job&&find(job.to);
  if(!to)return clothTask(saved);
  return {id:saved.job,title:job.title,name:to.name,area:to.area,pay:job.pay,node:to.meet.id};
 }
 const atFitting=department=>{
  const {player}=runtime.snapshot(),status=runtime.status();
  return !!frame?.visible&&!doc.hidden&&!!status.mallReady&&!player.moving&&!player.target&&mallCounter(player)===department;
 };
 function fitItem(id){
  const goods=MALL_GOODS[id];
  if(!goods||!dialog.open||mode!=='mall'||!atFitting(goods.department)||!outfits.canFit(id))return;
  const saved=load();
  if(!saved||saved.owned.includes(id))return;
  const valid=()=>atFitting(goods.department);
  dialog.close();
  let result='';
  const reopen=()=>{
   if(!valid())return;
   open('mall');if(result)error.textContent=result;
  };
  if(!outfits.fit(id,{valid,buy:()=>!!apply('buy',id),afford:saved.coins>=goods.price,
   onReturn:reopen,onResult:words=>{result=words;}})){
   reopen();error.textContent='现在不能试穿，先结束正在做的动作。';
  }
 }
 const arrange=()=>{
  const tea=record?.loungeTea;
  const brewed=Object.values(LOUNGE_TEAS).filter(v=>((record?.loungeTeaServed??0)&v.mark)!==0).map(v=>v.label);
  teaMemo.hidden=!brewed.length;
  teaMemo.textContent=brewed.length?'临水客厅 · 同伴在旁时，给两只杯子斟过'+brewed.join('和')+'。':'';
  flowerMemo.hidden=!Number.isSafeInteger(record?.shopFlowerGift);
  runtime.setHomeKeepsake({shopFlowerGift:record?.shopFlowerGift,left:record?.display??null,right:record?.displayRight??null,lounge:record?.displayLounge??null,lanternOn:record?.lanternOff!==true,teaFilled:record?.teaFilled===true,recipePage:record?.recipePage??0,plantCare:record?.plantCare??null,flowerCut:record?.flowerCut??null,bottleBack:record?.bottleBack===true,loungeTea:tea?{cups:tea.cups,partnerOnly:tea.partnerOnly===true,color:LOUNGE_TEAS[tea.kind].color}:null});
 };
 function apply(action,id,person,slot){
  const status=runtime.status(),{player,companion}=runtime.snapshot();
  if(doc.hidden)return null;
  const atMerchant=person==='ximen'&&!!atelierClerk()&&runtime.nearbyResident(player,person)?.id===person;
  const shopGiftReady=action==='giftGardenFlowers'&&status.shopGiftReady&&status.cornerShopReady&&
   person==='xiaoyan'&&find(person)?.zone==='food'&&inShop(player)&&runtime.nearbyResident(player,person)?.id===person;
  const next=economyAction(storage,{action,shopGiftReady,id,person,slot,expectedPlantSlot:action==='waterPlant'?slot:null,player,mallReady:status.mallReady,homeReady:status.homeReady,loungeReady:!!status.bedroomReady,atMerchant,companion,comparedLights:compared,plantReady:status.plantReady,bottleReady:status.bottleReady,bedroomReady:!!status.bedroomReady&&!status.decoration&&!status.curtain&&!status.restBusy?.player,bouquetReady:status.bouquetReady});
  if(next&&action.startsWith('atelier'))runtime.setAtelierOrder?.(next.atelierOrder);
  if(next){record=next;if(['display','loungeDisplay','lanternPower','teaTray','loungeTea','loungeTeaSip','recipePage','waterPlant','clipGardenFlowers','storeGardenFlowers','moveGardenFlowers','giftGardenFlowers','bottleTurn'].includes(action))arrange();}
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
 const canGiftFlowers=saved=>!Number.isSafeInteger(saved?.shopFlowerGift)&&
  runtime.status().shopGiftReady&&find('xiaoyan')?.zone==='food';
 function flowerControls(parent,here){
  const place=gardenFlowerPlace(record),status=runtime.status();
  if(!status.bouquetReady||!status.bedroomReady||!['vase','carried'].includes(place))return;
  const into=place==='vase'?'carried':'vase';
  const move=button(parent,into==='carried'?'拿起这一束小花':'把小花插回铃兰瓶',()=>{
   if(!dialog.open||doc.hidden||mode!==here)return;
   try{
    if(!apply('moveGardenFlowers',into)){error.textContent='站到花瓶旁再试。';return;}
    render();if(into==='carried')error.textContent=canGiftFlowers(record)?
    '小花带上了。可以插进卧室的青瓷瓶，也可以带去暖灯便利店送给岑灯。':
    '小花带上了。可以插进卧室的青瓷瓶，或带回铃兰花瓶。';
   }catch{error.textContent='这次没存住，小花仍留在原处。';}
  });
  move.id='moveGardenFlowers-'+here;
  if(place==='carried'&&canGiftFlowers(record)){
   const visit=button(parent,'带花去找岑灯',()=>{
    const saved=load();
    if(!dialog.open||doc.hidden||mode!==here||gardenFlowerPlace(saved)!=='carried'||!canGiftFlowers(saved))return;
    dialog.close();openResident(find('xiaoyan'));
   });
   visit.id='shopFlowerRoute-'+here;
  }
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
   const task=clothTask(record),clerk=atelierClerk();
   if(task)row(task.title,task.summary,task.label,()=>followCloth(task));
   else if(clerk&&status.mallReady&&!record.atelierOrder)row(clothTitle,'去雾汀百货找西门接单 · 完工 '+ATELIER_FEE+' 枚','去找西门',()=>{dialog.close();openResident(clerk);});
   else if(record.atelierOrder?.phase==='closed'){
    row(clothTitle,'已交付 · 西门收到了两块布。');
    if(status.mallReady)row('两个人试灯',record.atelierLighting?'上次定下的是'+atelierLightLabel[record.atelierLighting]+'。':'回裁布台和同伴试出一版夜景光。','去裁布台',()=>go(MALL_ATELIER.work.id,'裁布台'));
   }
   if(status.mallReady)row(MALL_NAME,'衣饰、饰品和家居','前往百货',()=>go(MALL.lobby.id,MALL_NAME));
  }else if(mode==='atelier'){
   title.textContent=clothTitle;
   const work=record.atelierOrder;
   row('西门的便笺',clothNote);
   const update=(action,id)=>{
    if(!dialog.open||mode!=='atelier')return false;
    try{
     if(!apply(action,id)){hudValue(error,'textContent',action==='atelierSelect'?'这块和便笺里的要求不符。可以再看标签。':'先停在对应的工作台前。');return false;}
     render();list.querySelector('[data-atelier-next]')?.focus({preventScroll:true});
    }catch{hudValue(error,'textContent','没存住，原来的进度和零钱都没动。');return false;}
   };
   if(!work||work.phase==='closed'){
    const clerk=atelierClerk();
    if(!work)row('还有一张待领的单子','先去柜台找西门。',clerk?'去找西门':null,()=>{dialog.close();openResident(clerk);});
    else {
     const {companion}=runtime.snapshot(),saved=record.atelierLighting;
     row('雨夜短片 · 两个人试灯',saved?'上次定下的是'+atelierLightLabel[saved]+'。可以重新对照。':
      '你在裁布台看纹路，同伴到桌子另一头的灯位配合。试过两种光，再一起定一版。');
     if(!atAtelierTable(player))row('先到裁布台','你负责看布料。','走到裁布台',()=>go(MALL_ATELIER.work.id,'裁布台'));
     else if(companion.target===MALL_ATELIER.lightSpot.id)row('同伴正在去灯位','到位后再来试灯。');
     else if(!atAtelierLamp(companion))row('另一头是灯位','由你指路，同伴沿路走过去。','带同伴去灯位',()=>{
      if(!frame?.visible||doc.hidden||!atAtelierTable(runtime.snapshot().player))return;
      if(walkCompanion?.(MALL_ATELIER.lightSpot.id))dialog.close();
      else error.textContent='同伴还走不到灯位。给门口让点位置，或先结束正在做的动作。';
     });
     else {
      for(const [tone,label] of Object.entries(atelierLightLabel)){
       const b=row(label,tone==='warm'?'试试暖光下的布面。':'试试偏蓝的夜景光。','切换'+label,()=>{
        const snap=runtime.snapshot();
        if(!dialog.open||doc.hidden||!frame?.visible||!runtime.status().mallReady||!atelierPairReady(snap.player,snap.companion))return;
        compared|=tone==='warm'?1:2;lampPreview=tone;runtime.setAtelierLighting(tone,true);
        dialog.close();
       });b.dataset.atelierLight=tone;
      }
      if(lampPreview&&compared===3&&saved!==lampPreview){
       const b=row('定下'+atelierLightLabel[lampPreview],'保存试灯结果。不会重复结算上一张订单。','就选这版',()=>{
        update('atelierLighting',lampPreview);
       });b.id='saveAtelierLight';
      }else if(lampPreview)row('现在是'+atelierLightLabel[lampPreview],compared===3?'这已经是上次保存的灯光。':'再试另一盏，回到这里就能确认。');
     }
    }
   }else if(work.phase==='pickedUp'){
    const rack=atAtelierRack(player);
    const b=row('第一步：认布样','布料架保存了每块布的标签。',rack?'查看四块布的标签':'走到布料架',
     ()=>rack?update('atelierCheck'):go(MALL_ATELIER.bench.id,'布料架'));b.dataset.atelierNext='';
   }else if(work.phase==='checked'){
    const table=atAtelierTable(player);
    if(!table){const b=row('第二步：上裁布台','带着认过的标签去桌前。','走到裁布台',()=>go(MALL_ATELIER.work.id,'裁布台'));b.dataset.atelierNext='';}
    if(table)row('看看桌上的实物','直接点布面挑选，也可以用下面的文字选项。','近看裁布台',()=>{
     if(!canChooseCloth(true))return;
     dialog.close();if(runtime.focusAtelierCloth(true))notice('点布样挑选：不反光的浅色棉布、雨后树根色的绿布。');
    });
    for(const sample of ATELIER_SWATCHES){
     const picked=work.selected.includes(sample.id);
     const b=row(sample.name,sample.note,table?picked?'已选':'选这块':null,()=>update('atelierSelect',sample.id));
     if(b){b.disabled=picked;b.dataset.atelierSample=sample.id;}
    }
    if(table&&work.selected.length===2){
     const b=row('两块布配齐了','打包后把它交给西门。','包好两块布',()=>update('atelierPack'));b.dataset.atelierNext='';
    }
   }else{
    const b=row('第三步：交给西门','样布已经包好，回柜台交单。','去找西门',()=>followCloth(clothTask(record)));b.dataset.atelierNext='';
   }
  }else if(mode==='mall'){
   title.textContent=MALL_NAME;
   const at=mallCounter(player);
   for(const dept of MALL.counters){
    if(at!==dept.id){
     row(dept.name,'到柜台旁选货。','走到柜台',()=>go(MALL[dept.id].id,dept.name));continue;
    }
    for(const [id,goods] of Object.entries(MALL_GOODS)){
     if(goods.department!==dept.id)continue;
     if(id==='windowPlant'&&!status.plantReady){if(dept.id===at)row(goods.name,'原街花盆素材尚不可用，不会扣零钱。');continue;}
     if(id==='streetBottle'&&!status.bottleReady){row(goods.name,'这个街区暂时没有合适的原瓶素材，不会扣零钱。');continue;}
     const owned=record.owned.includes(id);
     const buy=row(goods.name,goods.description,owned?'已买下':'购买 · '+goods.price+' 枚',()=>{
      try{
       if(apply('buy',id)){outfits.refresh();render();}
       else error.textContent='请在柜台旁停好，确认零钱够用。';
      }catch{error.textContent='这笔购买没存下来。';}
     });
     buy.disabled=owned||record.coins<goods.price;
     if(id==='lantern'&&status.hasCounterSample){
      const trial=button(buy.parentElement,'试灯 · 不扣零钱',()=>{
       if(!dialog.open||mode!=='mall'||doc.hidden||!frame?.visible||!runtime.status().mallReady||
          mallCounter(runtime.snapshot().player)!=='home')return;
       if(runtime.tryCounterLamp(true))dialog.close();
       else error.textContent='请先结束手上的动作，再来试灯。';
      });
      trial.id='tryCounterLamp';
     }
     if(!owned&&buy.disabled)buy.textContent='需要 '+goods.price+' 枚';
     if(!owned&&outfits.canFit(id)){
      const label=id==='brooch'?'试戴':'试穿';
      const fit=button(buy.parentElement,label,()=>fitItem(id));fit.dataset.mallFitting=id;
      fit.setAttribute('aria-label',label+goods.name);
     }
     if(id==='brooch'&&owned){
      const pin=outfits.brooch?.();
      if(pin?.can){
       const action=button(buy.parentElement,pin.down?'已摆在书桌上':pin.worn?'取下胸针':'戴上胸针',()=>{
        if(!dialog.open||doc.hidden||mode!=='mall'||!runtime.status().mallReady||
           mallCounter(runtime.snapshot().player)!=='jewelry')return;
        const changed=outfits.setBrooch(!pin.worn);render();
        error.textContent=changed?(pin.worn?'已把胸针收进衣柜。':'胸针已别在衣服上。'):'这次没有换上，原状态保持不变。';
       });
       action.id='mallMoonBrooch';action.disabled=!!pin.down;
      }else add('small',buy.parentElement,'当前人物模型不能佩戴，只能收藏或摆在书桌。');
     }
     if(owned&&goods.uniform)button(buy.parentElement,'换穿',()=>{
      error.textContent=outfits.wear(id)?'已换穿'+goods.name+'。':'当前主角的模型无法使用这款配色。';
     });
    }
   }
  }else if(mode==='lounge'){
   title.textContent='临水客厅 · 茶几';
   if(!atLoungeDisplay(player)){
    row('在茶几的窗侧摆东西','这里不挡原来的杯子和书。','走到茶几旁',()=>go(HOME_LOUNGE.points.aisle.id,'客厅茶几'));
    return;
   }
   const id=record.displayLounge??null;
   const applyHere=(action,value)=>{
    if(!dialog.open||mode!=='lounge'||doc.hidden||!frame?.visible)return;
    try{
     if(!apply(action,value)){error.textContent='这次没能整理茶几，物品保持原样。';return;}
     render();
    }catch{error.textContent='没有存住，茶几保持原样。';}
   };
   if(id){
    const placed=row(MALL_GOODS[id].name,'就摆在茶几窗侧，原有的位置已经腾出来。','收起摆件',()=>applyHere('loungeDisplay',null));
    placed.id='loungeStore';
    if(id!=='windowPlant'||status.plantReady)button(placed.parentElement,'近看'+MALL_GOODS[id].name,()=>{
     if(!dialog.open||doc.hidden||mode!=='lounge')return;
     if(runtime.inspectDesk('lounge',id))dialog.close();
     else error.textContent='站到茶几外侧，等挡在前面的人让一点。';
    }).id='loungeInspect';
    if(id==='lantern'){
     const power=button(placed.parentElement,record.lanternOff?'点亮小夜灯':'熄灭小夜灯',()=>{
      applyHere('lanternPower','lantern');list.querySelector('#loungeLanternPower')?.focus();
     });
     power.id='loungeLanternPower';
    }
    if(id==='teaTray'){
     const tea=record.loungeTea;
     if(tea){
      add('p',placed.parentElement,LOUNGE_TEAS[tea.kind].label+' · '+(tea.partnerOnly?'还留着同伴那杯':tea.cups+' / 2 杯'));
      if(!tea.partnerOnly)button(placed.parentElement,'喝自己的茶',()=>startSip(true)).id='loungeTeaSip';
      if(tea.cups===1)button(placed.parentElement,tea.partnerOnly?'给自己续一杯':'再斟一杯',()=>applyHere('loungeTea','second')).id='loungeTeaSecond';
      button(placed.parentElement,'倒空茶杯',()=>applyHere('loungeTea','clear')).id='loungeTeaClear';
     }else for(const [key,value] of Object.entries(LOUNGE_TEAS)){
      button(placed.parentElement,'斟一杯'+value.label,()=>applyHere('loungeTea',key)).id='loungeTea-'+key;
     }
    }
    if(id==='vase')flowerControls(placed.parentElement,'lounge');
    if(id==='vase'&&gardenFlowerPlace(record)==='vase'){
     add('p',placed.parentElement,'花瓶里插着你从书桌花盆剪来的小花。');
     button(placed.parentElement,'取下这束花',()=>applyHere('storeGardenFlowers','vase')).id='clearLoungeBouquet';
    }
    if(id==='windowPlant'&&status.plantReady){
     const cared=record.plantCare?.care??0,watered=(record.plantCare?.lastDay??-1)>=plantDay();
     add('p',placed.parentElement,cared===3?'花都开了，今天依然能照料。':'已照料 '+cared+' / 3 天，搬位置不会重算。');
     const water=button(placed.parentElement,watered?'今天浇过了':'浇一点水',()=>applyHere('waterPlant','windowPlant'));
     water.disabled=watered;water.id='waterLoungePlant';
    }
   }else{
    const available=record.owned.filter(loungeItem);
    if(!available.length)row('窗边留了个空位','可摆雾汀百货的小夜灯、茶盘、花盆或铃兰花瓶。');
    for(const option of available){
     const can=option!=='windowPlant'||status.plantReady,onDesk=record.display===option||record.displayRight===option;
     const b=row(MALL_GOODS[option].name,can?(onDesk?'目前在书桌，挪过来会腾出原位。':'在你的收藏里。'):'原街素材未加载，花盆仍在收藏。',can?'摆到茶几':null,
      ()=>applyHere('loungeDisplay',option));
     if(b)b.dataset.loungeDisplay=option;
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
    const main=row(MALL_GOODS[id].name,placed?'正在书桌'+names[placed]:record.displayLounge===id?'正在临水客厅的茶几上':'在你的收藏里',
     placed?'收起来':'摆到左边',()=>put(first,placed?null:id));
    main.dataset.shelfItem=id;
    if(id==='brooch'&&record.wornBrooch){main.disabled=true;main.textContent='正戴在身上';continue;}
    const other=first==='left'?'right':'left';
    button(main.parentElement,(placed?'移到':'摆到')+names[other],()=>put(other,id));
    if(placed)button(main.parentElement,'近看'+MALL_GOODS[id].name,()=>{
     if(mode!=='home'||!dialog.open||doc.hidden)return;
     if(runtime.inspectDesk(placed,id))dialog.close();
     else error.textContent='请在书桌旁停好。如果有人挡住，等对方让一步。';
    });
    if(id==='streetBottle'){
     const where=main.parentElement,notes=record.bottleNotes??[];
     if(!status.bottleReady)add('p',where,'瓶子模型暂时没加载，收藏和便笺会保留。');
     if(notes.length){
      const history=add('details',where);add('summary',history,'瓶里的便笺 · '+notes.length+' 张');
      for(const entry of [...notes].reverse())add('p',history,entry);
     }
     if(placed&&status.bottleReady){
      button(where,record.bottleBack?'把瓶签转回来':'把瓶子转半圈',()=>{
       if(!dialog.open||mode!=='home'||doc.hidden)return;
       try{if(!apply('bottleTurn')){error.textContent='走到书桌旁停好再转。';return;}render();}
       catch{error.textContent='没有保存，瓶子还朝着原来的方向。';}
      }).id='streetBottleTurn';
      if(notes.length>=BOTTLE_NOTE_LIMIT)add('p',where,'瓶里已经收好 '+BOTTLE_NOTE_LIMIT+' 张，原来的便笺仍可以翻看。');
      else {
       const input=add('input',where);input.type='text';input.id='streetBottleNote';input.maxLength=BOTTLE_NOTE_CHARS*2;
       input.placeholder='留一行想记住的话';input.setAttribute('aria-label','瓶中便笺，最多 '+BOTTLE_NOTE_CHARS+' 字');
       const save=button(where,'收进玻璃瓶',()=>{
        if(!dialog.open||mode!=='home'||doc.hidden)return;
        try{
         if(!apply('bottleNote',input.value)){error.textContent='走到书桌旁停好，写一句新的短便笺。';return;}
         render();list.querySelector('[data-shelf-item="streetBottle"]')?.parentElement.querySelector('details')?.setAttribute('open','');
        }catch{error.textContent='便笺没有保存，原来的还在。';}
       });save.id='saveStreetBottleNote';
      }
     }
    }
    if(id==='windowPlant'){
     if(!status.plantReady)add('p',main.parentElement,'这个地图包的原街花盆暂时不可用。你的花盆还在收藏里。');
     else if(placed){
      const cared=record.plantCare?.care??0,watered=(record.plantCare?.lastDay??-1)>=plantDay();
      add('p',main.parentElement,cared===3?'花开齐了。你仍然可以浇水。':'已照料 '+cared+' / 3 天；不用天天来，也不会枯萎。');
      const water=button(main.parentElement,watered?'今天浇过了':'浇一点水',()=>{
       if(!dialog.open||mode!=='home'||doc.hidden)return;
       try{
        if(!apply('waterPlant','windowPlant')){error.textContent='请在桌旁停好，或等到下一天再浇。';return;}
        render();
       }catch{error.textContent='这次没有保存，照料进度没变。';}
      });water.id='waterWindowPlant';water.disabled=watered;
      if(cared===3){
       const cut=record.flowerCut;
       add('p',main.parentElement,cut?.display?(gardenFlowerPlace(record)==='bedroom'?'小花在卧室青瓷瓶里。':gardenFlowerPlace(record)==='carried'?'你正带着这束小花。':'已经有一小束插在铃兰花瓶里。'):
        cut&&record.plantCare.lastDay<=cut.day?'等下一次浇水长出新花，再剪下一束。':'把铃兰花瓶也摆到书桌上，可以剪一小束。');
       if(gardenCanClip(record,plantDay()))button(main.parentElement,'剪一小束插进花瓶',()=>{
        if(!dialog.open||mode!=='home'||doc.hidden)return;
        try{if(apply('clipGardenFlowers','windowPlant'))render();else error.textContent='先把两件摆好，站在书桌旁。';}
        catch{error.textContent='这次没存住，花盆和花瓶保持原样。';}
       }).id='clipWindowBouquet';
      }
     }
    }
    if(id==='vase'&&placed)flowerControls(main.parentElement,'home');
    if(id==='vase'&&placed&&gardenFlowerPlace(record)==='vase'){
     add('p',main.parentElement,'从书桌花盆剪来的小花，会跟着这个花瓶一起搬。');
     button(main.parentElement,'取下这束花',()=>{
      if(!dialog.open||mode!=='home'||doc.hidden)return;
      try{if(apply('storeGardenFlowers','vase'))render();}catch{error.textContent='这次没存住，花还留在瓶里。';}
     }).id='clearDeskBouquet';
    }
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
 const toggleSample=button(deck,'熄灯看看',()=>{
  const power=runtime.status().counterPower;
  if(typeof power!=='boolean'||!frame?.visible||doc.hidden||doc.querySelector('dialog[open]'))return;
  runtime.tryCounterLamp(!power);
 });
 toggleSample.id='counterSampleSwitch';toggleSample.hidden=true;
 const shop=button(deck,'逛百货',()=>{
  if(typeof runtime.status().counterPower==='boolean'){runtime.tryCounterLamp(null);return;}
  open('mall');
 }),home=button(deck,'布置书桌',()=>{
  const p=runtime.snapshot().player,n=HOME.points.lamp;
  if(Math.hypot(p.x-n.x,p.z-n.z)>.85){walk({id:n.id,name:'小屋书桌'});return;}
  open('home');
 });
 const lounge=button(deck,'布置客厅茶几',()=>open('lounge'));lounge.id='loungeDisplayButton';lounge.hidden=true;
 const atAtelier=p=>inMallAtelier(p)&&!p.moving&&!p.target&&
  Math.hypot(p.x-MALL_ATELIER.bench.x,p.z-MALL_ATELIER.bench.z)<1.75;
 const atelier=button(deck,'在工作室试穿',()=>{
  if(atelier.hidden||!frame?.visible||doc.hidden||!atAtelier(runtime.snapshot().player))return;
  outfits.open(stopDrive);
 });atelier.id='atelierWardrobe';atelier.hidden=true;
 function resetAtelierPreview(){
  compared=0;lampPreview=null;runtime.setAtelierLighting(record?.atelierLighting??null);
 }
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)resetAtelierPreview();});
 const orderButton=button(deck,'看布料订单',()=>open('atelier'));
 orderButton.id='atelierOrder';orderButton.hidden=true;
 function canChooseCloth(fromSheet=false){
  const status=runtime.status();
  return !!frame?.visible&&clothControls()&&!doc.hidden&&status.ready&&status.mallReady&&!status.recovering&&
   atAtelierTable(runtime.snapshot().player)&&(fromSheet?dialog.open&&mode==='atelier':
    runtime.atelierClothFocused()&&!doc.querySelector('dialog[open]'));
 }
 const clothBack=button(deck,'离开裁布台',()=>runtime.focusAtelierCloth(false));
 clothBack.id='atelierClothBack';clothBack.hidden=true;
 const clothPack=button(deck,'包好两块布',()=>{
  if(!canChooseCloth())return;
  try{if(apply('atelierPack')){
   clothPack.hidden=true;notice('两块布包好了。离开裁布台，把布包带给西门。');
  }}
  catch{notice('没有保存成功，原来的布样还在。');}
 });clothPack.id='atelierClothPack';clothPack.hidden=true;
 const deskBack=button(deck,'回到原视角',()=>runtime.inspectDesk(null));
 deskBack.id='deskInspectBack';
 function deskActionAllowed(id){
  return frame?.visible&&!doc.hidden&&!doc.querySelector('dialog[open]')&&runtime.status().deskFocus===id;
 }
 let sip=null;
 function endSip(){
  if(!sip)return;
  runtime.cancelLoungeSip(sip.id);sip=null;sipCancel.hidden=true;
 }
 function startSip(menu){
  if(sip||!frame?.visible||doc.hidden||!atLoungeDisplay(runtime.snapshot().player))return false;
  if(menu?(!dialog.open||mode!=='lounge'):!deskActionAllowed('teaTray'))return false;
  const portion=ownLoungeTea(record);
  if(!portion||!sameLoungeTea(portion,load()))return false;
  const id=runtime.beginLoungeSip(portion);
  if(!id){
   const words='先空出手，站到茶几旁再端杯。';
   if(menu)error.textContent=words;else notice(words);
   return false;
  }
  sip={id,portion};if(menu)dialog.close();sipCancel.hidden=false;
  return true;
 }
 function checkSip(next){
  if(!sip)return;
  const live=next.status.loungeSip;
  if(!next.visible||doc.hidden||doc.querySelector('dialog[open]')||live?.id!==sip.id||
    !atLoungeDisplay(next.view.player)||!sameLoungeTea(sip.portion,record)){endSip();return;}
  if(!live.receipt)return;
  try{
   const saved=apply('loungeTeaSip',live.receipt);
   if(saved)notice('喝完了'+LOUNGE_TEAS[sip.portion.kind].label+'。'+(saved.loungeTea?'同伴那杯还在。':''));
   else{record=load();arrange();notice('桌上的茶换过了，这杯没动。');}
  }catch{notice('这次没存住，茶杯保持原样。');}
  finally{endSip();}
 }
 const sipCancel=button(deck,'放回茶杯',endSip);
 sipCancel.id='loungeTeaCancel';sipCancel.hidden=true;
 function pourDeskTea(direct=false){
  if(!deskActionAllowed('teaTray'))return false;
  try{
   if(atLoungeDisplay(runtime.snapshot().player)){
    if(!record?.loungeTea){runtime.inspectDesk(null);open('lounge');return true;}
    if(direct&&(record.loungeTea.cups===2||record.loungeTea.partnerOnly))return false;
    return !!apply('loungeTea',record.loungeTea.cups===1?'second':'clear');
   }
   if(direct&&record?.teaFilled)return false;
   return !!apply('teaTray','teaTray');
  }catch{deskTea.textContent='没存住，茶杯没变';return false;}
 }
 function turnDeskRecipe(direction){
  if(!deskActionAllowed('cookbook'))return false;
  try{
   const fresh=load(),page=(fresh?.recipePage??0)+direction;
   if(!fresh||!DESK_RECIPES[page]||!apply('recipePage',page))return false;
   return true;
  }catch{recipeCaption.textContent='这页没保存，书签还在原处';return false;}
 }
 const recipePrev=button(deck,'上一页',()=>turnDeskRecipe(-1));
 recipePrev.id='deskRecipePrev';recipePrev.hidden=true;
 const recipeCaption=add('span',deck);
 recipeCaption.id='deskRecipeCaption';recipeCaption.hidden=true;recipeCaption.setAttribute('aria-live','polite');
 let recipeFocusPage=null;
 const recipeNext=button(deck,'下一页',()=>turnDeskRecipe(1));
 recipeNext.id='deskRecipeNext';recipeNext.hidden=true;
 const deskTea=button(deck,'给两只杯子斟茶',()=>pourDeskTea());
 deskTea.id='deskTeaTray';deskTea.hidden=true;
 function toggleDeskLamp(){
  if(!deskActionAllowed('lantern'))return false;
  try{return !!apply('lanternPower','lantern');}
  catch{deskPower.textContent='没存住，灯没动';return false;}
 }
 function waterFromCloseup(slot){
  if(!deskActionAllowed('windowPlant'))return false;
  try{
   const fresh=load();
   if(!fresh)return false;
   if((fresh.plantCare?.lastDay??-1)>=plantDay()){notice('今天浇过了，留到明天再看看。');return true;}
   const next=apply('waterPlant','windowPlant',null,slot);
   if(!next)return false;
   notice(next.plantCare.care===3?'浇好了，花都开了。':'浇好了，照料 '+next.plantCare.care+' / 3 天。');
   return true;
  }catch{notice('这次没有保存，照料进度没变。');return false;}
 }
 const deskPlant=button(deck,'浇一点水',()=>waterFromCloseup());
 deskPlant.id='deskWaterPlant';deskPlant.hidden=true;
 const deskPower=button(deck,'熄灭小夜灯',toggleDeskLamp);
 deskPower.id='deskInspectPower';
 shop.hidden=home.hidden=deskBack.hidden=deskPower.hidden=true;
 hud.onclick=()=>open('jobs');
 record=load();arrange();runtime.setAtelierOrder?.(record?.atelierOrder);runtime.setAtelierLighting(record?.atelierLighting??null);
 doc.defaultView.addEventListener('storage',e=>{
  if(e.key!==ECONOMY_KEY||e.storageArea!==storage)return;
  record=load();arrange();runtime.setAtelierOrder?.(record?.atelierOrder);
  resetAtelierPreview();
  if(dialog.open)render();
 });
 return {pickAtelierCloth(x,y){
   return canChooseCloth()&&record?.atelierOrder?.phase==='checked'?runtime.pickAtelierCloth(x,y):null;
  },tapAtelierCloth(id,x,y){
   if(!id||!canChooseCloth()||runtime.pickAtelierCloth(x,y)!==id)return false;
   const sample=ATELIER_SWATCHES.find(s=>s.id===id);
   if(!sample)return false;
   try{
    const before=load()?.atelierOrder;
    if(before?.phase!=='checked')return false;
    if(before.selected.includes(id))notice(sample.name+'已选。'+sample.note);
    else if(apply('atelierSelect',id))notice('已选 '+sample.name+' · '+record.atelierOrder.selected.length+' / 2');
    else notice(sample.name+'：'+sample.note+' 这块和西门的要求不符。');
   }catch{notice('没有保存成功，原来的布样还在。');}
   return true;
  },pickDeskControl(x,y){
   if(!frame?.visible||doc.hidden||doc.querySelector('dialog[open]'))return null;
   return runtime.pickDeskControl(x,y);
  },tapDeskControl(target,x,y){
   if(!target||!deskActionAllowed(target.id)||runtime.pickDeskControl(x,y)!==target)return false;
   if(target.id==='lantern')return toggleDeskLamp();
   if(target.id==='teaTray'){
    if(target.slot==='lounge'&&ownLoungeTea(record)&&runtime.pickDeskControl(x,y,true)===target)return startSip(false);
    return pourDeskTea(true);
   }
   if(target.id==='windowPlant')return waterFromCloseup(target.slot);
   return target.id==='cookbook'&&turnDeskRecipe(1);
  },refreshWallet(){record=load();if(dialog.open)render();},flowerPlace:()=>gardenFlowerPlace(record),moveFlowers:place=>apply('moveGardenFlowers',place),
  openJobs:()=>open('jobs'),
  currentCommission,
  continueCommission(id){
   const job=currentCommission();
   if(frame?.visible&&job?.id===id&&!doc.hidden&&!doc.querySelector('dialog[open]')){
    if(id===ATELIER_ORDER_ID)followCloth(job);else openResident(find(JOBS[id].to));
   }
  },
  residentChoices(person){
   const current=load();
   if(!current)return [];
   const choices=[];
   if(person.id==='xiaoyan'&&runtime.status().homeReady&&runtime.status().mallReady)
    choices.push({id:'bottle-story',ask:'空瓶子也会留着吗？',run:()=>current.bottleNotes?.length?
     '你也留下一张了呀。我以前喜欢把想说的写在饮料单背面，折两道。现在嗓子不哑了，还是觉得留一点没说完的也挺好。':
     '有时候。关门前我会留一个洗干净的，写一句当天没来得及说的话。百货家居柜也有这种旧瓶。带回家以后，你想写就写，不想写就拿它接光。'});

   if(person.id==='xiaoyan'&&person.zone==='food'&&inShop(runtime.snapshot().player)&&runtime.status().shopGiftReady){
    if(Number.isSafeInteger(current.shopFlowerGift)){
     choices.push({id:'gardenGiftRecall',ask:'看看收银台上的花',run:()=>runtime.inspectShopGift()?
      '嗯。写明天的饮料单时，我把瓶子挪到手边了。右边收银台上，还看得见。':null});
    }else if(gardenFlowerPlace(current)==='carried'){
     choices.push({id:'gardenGift',ask:'送给岑灯这束自己养的花',run:()=>apply('giftGardenFlowers',null,person.id)?
      '你自己养的？那我不藏到后面去。就放收银台右边，明天早班来，也能先看见一点春天。':
      '先留着吧。等我们在店里站稳，再把花给我。'});
    }
   }
   if(atelierClerk()?.id===person.id&&runtime.status().mallReady){
    const phase=current.atelierOrder?.phase;
    if(!phase)choices.push({id:'atelierAccept',ask:'接委托 · '+clothTitle,run:()=>apply('atelierAccept',null,person.id)?clothNote:null});
    else if(phase==='ready')choices.push({id:'atelierDeliver',ask:'交给西门两块样布',run:()=>apply('atelierDeliver',null,person.id)?
     '这两块在灯下都不抢镜。正是小花要的，收下 '+ATELIER_FEE+' 枚吧。':null});
    else if(phase!=='closed')choices.push({id:'atelierHelp',ask:'再问问这张布料单',run:()=>clothNote});
   }
   if(current.job){
    const job=JOBS[current.job];
    if(job.to!==person.id)return choices;
    return [...choices,{id:'jobDeliver',ask:'交付「'+job.title+'」',run:()=>{
     if(!apply('deliver',current.job,person.id))return null;
     return '我收到了。辛苦你跑一趟，这是说好的 '+job.pay+' 枚。';
    }}];
   }
   const entry=Object.entries(JOBS).find(([,job])=>job.from===person.id&&find(job.to));
   if(!entry)return choices;
   const [id,job]=entry;
   return [...choices,{id:'jobAccept',ask:'接委托 · '+job.title+'（'+job.pay+' 枚）',run:()=>apply('accept',id,person.id)?job.offer:null}];
  },
  refresh(next){
   const previousPlantReady=frame?.status.plantReady,previousBottleReady=frame?.status.bottleReady;
   frame=next;const {player,companion}=next.view;checkSip(next);
   outfits.guardFitting();
   if((compared||lampPreview)&&(!next.visible||doc.hidden||!next.status.mallReady||!atelierPairReady(player,companion))){
    resetAtelierPreview();
   }
   if(runtime.atelierClothFocused()&&!canChooseCloth())runtime.focusAtelierCloth(false);
   const clothInView=runtime.atelierClothFocused();
   let trial=next.status.counterPower;
   if(typeof trial==='boolean'&&(!next.visible||doc.hidden||!next.status.mallReady||mallCounter(player)!=='home'||doc.querySelector('dialog[open]'))){
    runtime.tryCounterLamp(null);trial=null;
   }
   const trying=typeof trial==='boolean';
   hudValue(toggleSample,'hidden',!trying);
   if(trying)hudValue(toggleSample,'textContent',trial?'熄灯看看':'点亮看看');
   hudValue(shop,'textContent',trying?'收好样灯':'逛百货');
   hudValue(shop,'hidden',clothInView||!next.visible||!next.status.mallReady||!inMall(player)||player.moving||!!player.target);
   hudValue(atelier,'hidden',clothInView||!next.visible||!next.status.mallReady||!atAtelier(player));
   hudValue(orderButton,'hidden',clothInView||!next.visible||!next.status.mallReady||!inMallAtelier(player)||player.moving||!!player.target);
   hudValue(clothBack,'hidden',!clothInView);
   hudValue(clothPack,'hidden',!clothInView||record?.atelierOrder?.phase!=='checked'||record.atelierOrder.selected.length!==2);
   const atelierCaption=record?.atelierOrder?.phase==='closed'?'跟同伴试灯':'看布料订单';
   if(orderButton.textContent!==atelierCaption)hudValue(orderButton,'textContent',atelierCaption);
   hudValue(home,'hidden',!next.visible||!next.status.homeReady||!inHome(player)||player.moving||!!player.target);
   hudValue(lounge,'hidden',!!sip||!next.visible||!next.status.bedroomReady||!inHomeLounge(player)||player.moving||!!player.target);
   let focus=next.status.deskFocus;
   if(focus&&(!next.visible||doc.hidden||doc.querySelector('dialog[open]'))){runtime.inspectDesk(null);focus=null;}
   hudValue(deskBack,'hidden',!focus);hudValue(deskPower,'hidden',focus!=='lantern');hudValue(deskTea,'hidden',focus!=='teaTray');
   const plantFocused=focus==='windowPlant';
   hudValue(deskPlant,'hidden',!plantFocused);
   if(plantFocused){
    const watered=(record?.plantCare?.lastDay??-1)>=plantDay();
    hudValue(deskPlant,'disabled',watered);
    hudValue(deskPlant,'textContent',watered?'今天浇过了':'浇一点水');
   }
   const teaLabel=atLoungeDisplay(player)?!record?.loungeTea?'挑一种茶':record.loungeTea.partnerOnly?'给自己续一杯':record.loungeTea.cups===1?'再斟一杯':'倒空茶杯':
     record?.teaFilled?'倒空两只杯子':'给两只杯子斟茶';
   if(!deskTea.hidden&&deskTea.textContent!==teaLabel)hudValue(deskTea,'textContent',teaLabel);
   const label=record?.lanternOff?'点亮小夜灯':'熄灭小夜灯';
   if(!deskPower.hidden&&deskPower.textContent!==label)hudValue(deskPower,'textContent',label);
   const recipeFocused=focus==='cookbook',recipePage=recipeFocused?(record?.recipePage??0):null;
   hudValue(recipePrev,'hidden',!recipeFocused);hudValue(recipeCaption,'hidden',!recipeFocused);hudValue(recipeNext,'hidden',!recipeFocused);
   if(recipePage!==recipeFocusPage){
    recipeFocusPage=recipePage;
    if(recipeFocused){
     const recipe=DESK_RECIPES[recipePage];
     hudValue(recipeCaption,'textContent',(recipePage+1)+' / '+DESK_RECIPES.length+' · '+recipe.title);
     recipeCaption.title=recipe.text;
     hudValue(recipePrev,'disabled',recipePage===0);
     hudValue(recipeNext,'disabled',recipePage===DESK_RECIPES.length-1);
    }
   }
   if(focus)hudValue(home,'hidden',hudValue(lounge,'hidden',true));
   hudValue(hud,'hidden',!sites.length&&!next.status.mallReady);
   const text=record?'零钱 '+record.coins+' 枚':'街坊账本';
   if(hud.textContent!==text)hudValue(hud,'textContent',text);
   if(dialog.open&&next.visible&&(previousPlantReady!==next.status.plantReady||previousBottleReady!==next.status.bottleReady)&&(mode==='mall'||mode==='home'||mode==='lounge'))render();
   if(dialog.open&&(!next.visible||mode==='mall'&&!inMall(player)||mode==='home'&&!inHome(player)||mode==='atelier'&&!inMallAtelier(player)||mode==='lounge'&&!inHomeLounge(player)))dialog.close();
  },
 };
}
