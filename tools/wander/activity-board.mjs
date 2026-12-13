import {BOOKSHOP_TITLE} from './bookshop-note.mjs';
import {orbitGestures} from './orbit-gestures.mjs';
import {NIGHT_MAP_TITLE} from './resident-stories.mjs';
import {programmeTitle} from './poster-programme.mjs';

const outings=[
 ['riverJogRoute','河畔并肩跑','在步道两条线上站好，两个人沿各自路线同速跑到终点。','双人跑步记录 · 纪念册','riverJog'],
 ['rehearsalRoute','街坊短片 · 老街走位','延续街坊刚定的方案，和同伴在现场试 A、B 两个机位。只走位，不录影。','双机走位记录 · 纪念册','rehearsal'],
 ['recordShopRoute','河畔唱片铺','沿步道走进屋，在唱机两侧站好，任选一张本地原创唱片一起试听。','听完才留下的唱片记录 · 纪念册','recordShop'],
 ['lostRoute','地铁西厅 · 雨伞招领','进站厅小间，两人分工，把挂牌对应的雨伞放回原格。','实物归位 · 纪念册','lost'],
 ['swatchRoute','试拍续篇 · 茶间样片','跟同伴进西边茶间，对比两边的实景灯光，只拍衣料细节。','实际拍下的服装样片 · 纪念册','swatch'],
 ['cornerShopRoute','暖灯便利店','挑一份饭团带回河畔小屋；首张体验券免费，之后可在双人街机赢取。','可回访的便利店 · 小屋共餐','cornerShop'],
 ['theatreRoute','河畔纸船剧场','各站一块踏板，同时站稳，让拉门打开，纸船渡河。','合力渡河 · 纪念册','theatre'],
 ['theatreWindRoute','纸船剧场 · 穿风挑战','同伴守住青色踏板，你站在暖色踏板上，看风向升降纸帆，让纸船穿过三段风口。','最少错调次数 · 可以重玩','theatreWind'],
 ['nightMapRoute',NIGHT_MAP_TITLE,'替小花问清镜头、器材和出镜范围，再回老街定下试拍方案。','试拍备忘 · 纪念册','nightMap'],
 ['platesRoute','小花丢掉的灯牌','去老街听小花说，和伙伴各找一块灯牌，再一起回到她身边。','灯牌装回木牌 · 纪念册','plates'],
 ['homeRoute','河畔小屋','沿茶间外的步道去小屋，进门后到书桌旁点亮台灯。','两个人一起留下的一盏灯','home'],
 ['tofuRoute','豆腐屋明信片','沿南街往西找红白店招；两个人到齐，用现场画面做一张明信片。','独立保存的店招明信片','tofu','south'],
 ['orientRoute','南街双人定向','走到原住宅门前，再由你操作同伴沿另一条路返回。两段都用摇杆。','本轮用时 · 最好成绩','orient'],
 ['parcelRoute','街角接力送包','从老屋取蓝布包，在路口交接，再把它送到贩卖机旁。','送件回执 · 可再玩','parcel'],
 ['photoRoute','街灯合影','在街灯下各站一边，拍一张真正的双人合影。','照片 · 漫游章','photo'],
 ['teaRoute','西边茶间','坐在同一张木桌旁，选两杯茶，试不同的搭配。','双人茶谱','tea'],
 ['metroRoute','地铁西口','分开认路，再到西口汇合。','双人车票','metro'],
 ['eastRoute','东广场街牌','分头查看两块街牌，把看到的记号拼起来。','明信片','east'],
 ['arcadeRoute','双人街机','对着两台街机，找出都有的图案，连通三组灯。','纪念票 · 最佳成绩','arcade','east'],
 ['southRoute','南街灯町','一个人选灯，另一个人看线路，合力点亮灯墙。','南街纪念页','south','east'],
 ['stopRoute','街角贩卖机','用合影的漫游章换两罐饮品，可以带到茶间。','两罐饮品','stop','photo'],
 ['mailRoute','老屋信箱','选一张合影、写一句话，封存给未来的你们。','一封可回看的信','mail','photo'],
];
export function activityChoices({chapter,available={},earned={}}){
 if(chapter!==4)return [];
 return outings.filter(([route])=>available[route]===true).map(([route,title,hint,reward,key,need])=>{
  const locked=need&&(!earned[need]||need==='south'&&!earned.east);
  // South itself is locked until the east-square outing is complete.
  // Don't point a newly arrived player at a hidden South route.
  const first=need==='south'&&!earned.east?'east':need;
  const unlock=first==='photo'?'photoRoute':first==='south'?'southRoute':'eastRoute';
  const status=locked?(first==='photo'?'先拍一张街灯合影':first==='south'?'先一起点亮南街灯墙':
   need==='south'?'先找东广场街牌，再点亮南街灯墙':'先完成东广场街牌'):
   earned[key]?(key==='arcade'?'已留票 · 可以再玩':key==='orient'?'已有成绩 · 可以再跑':'已有记录'):'可以出发';
  return {route,title,hint,reward,status,go:locked?(available[unlock]?unlock:null):route,
   button:locked?(first==='photo'?'先去合影':first==='south'?'先去灯町':'先找街牌'):'走过去'};
 });
}

const groups=[
 ['故事',new Set(['nightMap','rehearsal','swatch','plates','south','mail'])],
 ['打工',new Set(['parcel','cornerShop'])],
 ['散步',new Set(['photo','tea','metro','east','tofu','stop','home'])],
 ['小活动',new Set(['arcade','orient','theatre','theatreWind','lost','recordShop','riverJog'])],
];
const symbols={故事:'灯',打工:'信',散步:'径',小活动:'星'};
const pageSize=7;
const firstTime='还没玩过',nearby='附近',ongoing='进行中',nearLimit=70;

export function boardActivities(state){
 const items=[];
 if(state.chapter!==4&&state.main)
  items.push({route:'main',group:'故事',title:'第一盏为你留的灯',hint:state.hint||'从两盏街灯开始，和同伴一起找回散落的信纸。',status:'故事进行中',go:'main',button:'查看当前步骤'});
 if(state.commission&&(state.chapter===4||state.commission.id==='atelierCloth')){
  const job=state.commission;
  items.push({route:'jobRecipient',group:'打工',title:job.title,hint:job.summary??('交给'+job.name+' · '+job.area+'。到了记得和对方说话，把东西交过去。'),
   status:'委托进行中',reward:'交付后获得 '+job.pay+' 枚零钱',go:'jobRecipient',button:job.label??('去找'+job.name),
   ongoing:true,jobId:job.id,walkNode:job.node});
 }
 if(state.jobs)items.push({route:'jobs',group:'打工',title:'街坊委托',hint:'找街坊接一件差事，送到指定的人手里就能拿到零钱。',go:'jobs',button:'看委托'});
 if(state.mall)items.push({route:'mall',group:'散步',title:'雾汀百货',hint:'进河畔的玻璃门，看看衣饰、饰品和家居。',go:'mall',button:'前往百货'});
 if(state.chapter!==4&&state.home)items.push({route:'homeVisit',group:'散步',title:'河畔小屋',
  hint:'不必先做故事，沿河进屋，可以去卧室休息。',go:'homeVisit',button:'看回家的路线'});
 if(state.chapter===4&&state.streetFold)items.unshift(state.streetFold);
 const picnic=state.picnicStory,step=picnic?.stage;
 if(state.chapter===4&&
    ((step==='open'||step==='shot')&&typeof picnic.node==='string'||step==='returned')){
  const done=step==='returned',returning=step==='shot';
  items.unshift({route:'eastPicnicStory',group:'故事',title:'第三份野餐',
   hint:done?'照片已经留在暖灯便利店。可以翻回当时的便签和照片。':
    returning?'照片已经拍好。回暖灯便利店的柜台，把它留给没赶上的朋友。':
    '第三份饭团给没赶上的朋友留着。和同伴去东口红木长椅坐下，拍一张照片给那位朋友。',
   status:done?'已经送到柜台':returning?'已留影 · 待交照片':'收到来信 · 待留影',
   go:'eastPicnicStory',button:done?'翻看野餐纪念':returning?'回便利店交照片':'去东口长椅',
   picnicStep:step,ongoing:!done,visited:true,...(done?{}:{walkNode:picnic.node})});
 }
 const recommendation=state.bookshopStory,bookshopStep=recommendation?.stage;
 if(state.chapter===4&&((bookshopStep==='read'||bookshopStep==='draft')&&typeof recommendation.node==='string'||bookshopStep==='sent')){
  const sent=bookshopStep==='sent',draft=bookshopStep==='draft';
  items.unshift({route:'bookshopStory',group:'故事',title:BOOKSHOP_TITLE,
   hint:sent?'荐书卡已经交给暖灯便利店，可以读到小书店的回条。':
    draft?'你的荐书卡还在。回暖灯便利店柜台交给店员。':'小书店想给下一位读者留张卡片。回河畔小屋读《等灯的人》，再挑一句推荐语。',
   status:sent?'已收到回条':draft?'荐书卡 · 待交给店员':'收到小书店的来信',
   go:'bookshopStory',button:sent?'翻看荐书卡':draft?'回柜台交卡':'去客厅茶几',
   bookshopStep,ongoing:!sent,visited:true,...(sent?{}:{walkNode:recommendation.node})});
 }
 const programme=state.programmeStory,part=programme?.step;
 if(state.chapter===4&&((['meet','posterEast','posterWest','compare','tailor'].includes(part)&&typeof programme.node==='string')||part==='album')){
  const done=part==='album',newStory=part==='meet',compare=part==='compare';
  const label=part==='posterEast'?'老街东幅海报':'老街西幅海报';
  const tailor=part==='tailor';
  const hint=done?(programme.reviewed?'封面和小花写在背面的回条都在纪念册。':'已选的封面留在纪念册，之后重拍也不会换掉。'):
   tailor?'把叶言那张印样带去老街，找到小花后亲手递给她。':
   newStory?'叶言正在做小剧场的午场节目单。去地铁西口找他，问问还缺什么。':
   compare?'两张照片都拍好了。去找叶言，一起摊开看看，选一张封面。':
   (programme.retake?'两张照片看起来是同一张，重拍':'沿街找到并拍下')+label+'。';
  items.unshift({route:'posterProgrammeStory',group:'故事',title:programmeTitle,hint,
   status:done?(programme.reviewed?'已收到小花的回条':'已定封面'):tailor?'印样 · 待交给小花':newStory?'未接下':compare?'2 / 2 已拍 · 待选封面':programme.count+' / 2 已拍',
   go:'posterProgrammeStory',button:done?'翻看节目单':tailor?'去找小花':newStory||compare?'去找叶言':(programme.retake?'重拍':'去拍')+label,
   programmeStep:part,visited:!newStory,ongoing:!newStory&&!done,...(done?{}:{walkNode:programme.node})});
 }
 const meal=state.pendingHomeMeal;
 const mealSteps={
  recipe:['调味还没做完','回书桌旁接着做；材料与上一步都还在。'],
  whole:['饭团还没分','饭团已经放在书桌上，回去可以分成两份。'],
  shared:['两份都还在','两只碟子都在。回到餐碟旁，再决定要不要邀请同伴。'],
  guest:['留给同伴的半份还在','你已经吃过自己的半份。回到餐碟旁，可以问同伴想不想吃。'],
  player:['你的半份还在','回到餐碟旁，就能接着吃自己的那半份。'],
 };
 if(state.chapter===4&&state.home&&meal?.id&&meal.node&&Object.hasOwn(mealSteps,meal.step)){
  const [status,hint]=mealSteps[meal.step];
  items.unshift({route:'homeMealResume',group:'散步',title:'回小屋吃'+meal.name,hint,status,
   go:'homeMealResume',button:'回小屋餐桌',ongoing:true,walkNode:meal.node,mealId:meal.id});
 }
 const shopWork=state.pendingShopWork;
 if(state.chapter===4&&state.available?.cornerShopRoute&&shopWork?.id&&shopWork?.node){
  const order=shopWork.kind==='order';
  items.unshift({route:'cornerShopWork',group:'打工',title:order?'暖灯便利店 · 未交的饭团订单':'暖灯便利店 · 未完成的补货',
   hint:(order?'这单还留在店里。':'货架的进度还留在店里。')+'已核对 '+shopWork.done+' / 2 格，回柜台接着做。',
   status:shopWork.done===2?'等交单领券':'暂停也会保留进度',reward:'交单后获得 1 张店内体验券',
   go:'cornerShopWork',button:'回柜台继续',ongoing:true,walkNode:shopWork.node,workId:shopWork.id});
 }
 for(const item of activityChoices(state)){
  const key=outings.find(row=>row[0]===item.route)[4];
  if(key==='cornerShop'&&state.pendingShopCheckout){
   const meal=state.pendingShopCheckout;
   items.unshift({...item,group:'打工',title:meal.name+'还没结账',
    hint:'已经在货架选好了。回柜台，和同伴站好后，再决定要不要用一张店内体验券。',
    reward:null,status:'已选 · 未结账',button:'回便利店柜台',ongoing:true,walkNode:meal.node,checkoutId:meal.id});
   continue;
  }
  if(key==='cornerShop'&&state.carrySnack){
   const meal=state.carrySnack;
   items.unshift({...item,group:'打工',title:'带'+meal.name+'回家',hint:'饭团已经在背包里。回到河畔小屋的书桌旁，再亲手把它放下。',
    reward:null,status:'带回家进行中',button:'继续带回家',ongoing:true,walkNode:meal.node,carryId:meal.id});
   continue;
  }
  const group=groups.find(([,keys])=>keys.has(key));
  if(group)items.push({...item,group:group[0],visited:state.earned?.[key]===true});
 }
 return items;
}

export function visibleActivities(items,filter){
 if(filter==='全部')return items;
 if(filter===ongoing)return items.filter(item=>item.ongoing===true);
 // A detour to unlock a different outing is not the outing itself. Generic
 // entrances (jobs, mall) don't have a completion record and stay in 全部.
 if(filter===firstTime)return items.filter(item=>item.visited===false&&item.go===item.route);
 return items.filter(item=>item.group===filter);
}

function measuredDistance(item,distanceFor){
 if(!item?.go||item.go!==item.route)return null;
 const meters=distanceFor(item.route,item.walkNode);
 return Number.isFinite(meters)&&meters>=0?meters:null;
}

export function rankFirstOutings(items,distanceFor){
 return visibleActivities(items,firstTime)
  .map(item=>({...item,walkMeters:measuredDistance(item,distanceFor)}))
  // An unknown distance must never sort as zero. Stable sort preserves
  // editorial order for ties and non-measurable actions.
  .sort((a,b)=>(a.walkMeters??Number.MAX_VALUE)-(b.walkMeters??Number.MAX_VALUE));
}

export function rankNearbyOutings(items,distanceFor){
 return items
  .map(item=>({...item,walkMeters:measuredDistance(item,distanceFor)}))
  .filter(item=>item.walkMeters!==null&&item.walkMeters<=nearLimit)
  .sort((a,b)=>a.walkMeters-b.walkMeters);
}

export function mountActivityBoard(doc,{menu,read,pickMain,goTo,distanceFor=()=>null}){
 const make=(tag,text,parent)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  parent?.append(node);return node;
 };
 const button=(text,parent,activate)=>{
  const el=make('button',text,parent);el.type='button';el.onclick=activate;return el;
 };
 const dialog=make('dialog',null,doc.body);dialog.id='activityBoard';
 dialog.setAttribute('aria-labelledby','boardTitle');
 const head=make('header',null,dialog);
 make('h2','玩什么',head).id='boardTitle';
 button('返回街景',head,()=>dialog.close()).autofocus=true;
 const tabs=make('nav',null,dialog);tabs.className='activityTabs';tabs.setAttribute('aria-label','活动分类');
 const board=make('div',null,dialog);board.className='activityBoardBody';
 const side=make('section',null,board);side.className='activityStage';
 const orbit=make('div',null,side);orbit.className='activityOrbit';orbit.setAttribute('aria-label','活动星盘');
 const canvas=make('canvas',null,orbit);canvas.setAttribute('aria-hidden','true');
 const points=make('div',null,orbit);points.className='activityPoints';
 const orbitTools=make('div',null,side);orbitTools.className='activityOrbitTools';
 const caption=make('small','拖动星盘旋转 · 点活动看详情',orbitTools);
 const detail=make('article',null,board);detail.className='activityDetail';
 const category=make('small',null,detail);
 const name=make('h3',null,detail);name.id='activityName';name.setAttribute('aria-live','polite');
 // Keep the real action immediately below the title, above descriptions that
 // can run below the fold on short landscape phone displays.
 const go=button('',detail,()=>{
  if(!chosen?.go)return;
  const all=boardActivities(read());
  const fresh=(active===nearby?rankNearbyOutings(all,distanceFor):visibleActivities(all,active)).find(item=>item.route===chosen.route);
  if(!fresh?.go||fresh.go!==chosen.go||fresh.jobId!==chosen.jobId||fresh.carryId!==chosen.carryId||fresh.checkoutId!==chosen.checkoutId||fresh.workId!==chosen.workId||fresh.mealId!==chosen.mealId||fresh.picnicStep!==chosen.picnicStep||fresh.programmeStep!==chosen.programmeStep||fresh.bookshopStep!==chosen.bookshopStep){render();return;}
  const id=fresh.go;
  dialog.close();
  if(id==='main')pickMain();else goTo(id,fresh.jobId??fresh.workId??fresh.mealId??fresh.picnicStep??fresh.programmeStep??fresh.bookshopStep);
 });
 const distance=make('small',null,detail);
 const hint=make('p',null,detail),status=make('small',null,detail),reward=make('small',null,detail);
 const steps=make('div',null,side);steps.className='activityPages';
 const prev=button('上一组',steps,()=>{page--;render();});
 const pageStatus=make('small',null,steps);pageStatus.setAttribute('aria-live','polite');
 const next=button('下一组',steps,()=>{page++;render();});
 let active='全部',chosen=null,visible=[],page=0,yaw=0,tilt=.70,frame=0,filterPicked=false;
 const filters=['全部',ongoing,nearby,firstTime,...groups.map(([label])=>label)].map(label=>[label,button(label,tabs,()=>{
  filterPicked=true;active=label;page=0;chosen=null;render();
 })]);
 const ctx=canvas.getContext('2d');
 function schedule(){
  if(!frame&&dialog.open)frame=requestAnimationFrame(()=>{frame=0;draw();});
 }
 function draw(){
  const w=orbit.clientWidth,h=orbit.clientHeight;
  if(!ctx||!w||!h)return;
  const dpi=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){
   canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
  }
  ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h);
  const rx=Math.max(32,w*.40-19),ry=Math.max(24,(h/2-26)*tilt);
  const point=(angle,ring=1)=>({
   x:w/2+Math.cos(angle+yaw)*rx*ring,
   y:h/2+Math.sin(angle+yaw)*ry*ring,
  });
  ctx.fillStyle='#c9afdb66';
  for(let i=0;i<42;i++){
   const x=10+((i*119.23)%(w-16)),y=7+((i*85.78)%(h-14));
   const radius=i%9===0?1.3:.55;
   ctx.fillRect(x,y,radius,radius);
  }
  for(const ring of [.74,1]){
   ctx.strokeStyle=ring===1?'#9d78ae8c':'#9d78ae46';ctx.lineWidth=1;
   ctx.setLineDash(ring===1?[]:[3,5]);ctx.beginPath();
   ctx.ellipse(w/2,h/2,rx*ring,ry*ring,0,0,2*Math.PI);ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle='#d3a4c2';ctx.beginPath();ctx.arc(w/2,h/2,3,0,2*Math.PI);ctx.fill();
  for(const [i,entry] of visible.entries()){
   const angle=2*Math.PI*i/Math.max(visible.length,1)-1.57;
   const position=point(angle),selected=entry.item===chosen;
   entry.node.style.left=position.x+'px';entry.node.style.top=position.y+'px';
   entry.node.style.zIndex=String(selected?12:1+Math.round(5*position.y/h));
   ctx.strokeStyle=selected?'#ffcee3bb':entry.item.visited?'#b9abdf95':'#a293ac62';
   ctx.lineWidth=selected?1.65:.9;ctx.setLineDash(entry.item.go?[]:[3,4]);ctx.beginPath();ctx.moveTo(w/2,h/2);
   ctx.lineTo(position.x,position.y);ctx.stroke();
  }
  ctx.setLineDash([]);
 }
 function choose(item){
  chosen=item;
  for(const entry of visible)entry.node.setAttribute('aria-pressed',String(entry.item===item));
  category.hidden=!item;category.textContent=item?.group??'';
  name.textContent=item?.title??(active===nearby?'附近暂无可走到的活动':active===firstTime?'暂时没有新的活动':'这一类活动还没开放');
  hint.textContent=item?.hint??(active===nearby?'只列沿路约 70 米内、目前能到的地点。去「全部」看看更远的活动。':
   active===firstTime?'去「全部」看看还能重玩什么，或查看尚未解锁的路线。':'可以先选其他活动，或沿街继续探索。');
  status.hidden=!item?.status;status.textContent=item?.status??'';
  reward.hidden=!item?.reward;reward.textContent=item?.reward??'';
  go.hidden=!item?.go;go.textContent=item?.button??'';
  const meters=item&&Object.hasOwn(item,'walkMeters')?item.walkMeters:measuredDistance(item,distanceFor);
  distance.hidden=meters===null;
  distance.textContent=meters===null?'':meters<1?'就在附近':'沿路约 '+Math.round(meters)+' 米';
  schedule();
 }
 function render(state=read()){
  const all=boardActivities(state);
  const hasOngoing=all.some(item=>item.ongoing);
  if((state.chapter!==4&&active===firstTime)||(active===ongoing&&!hasOngoing)){
   active='全部';page=0;chosen=null;
  }
  const items=active===nearby?rankNearbyOutings(all,distanceFor):active===firstTime?rankFirstOutings(all,distanceFor):visibleActivities(all,active);
  const maxPage=Math.max(0,Math.ceil(items.length/pageSize)-1);
  page=Math.max(0,Math.min(page,maxPage));
  const segment=items.slice(page*pageSize,(page+1)*pageSize);
  filters.forEach(([label,tab])=>{
   tab.hidden=(label===firstTime&&state.chapter!==4)||(label===ongoing&&!hasOngoing);
   tab.setAttribute('aria-pressed',String(label===active));
  });
  points.replaceChildren();
  visible=segment.map(item=>{
   const node=button('',points,()=>choose(item));node.className='orbitNode';
   node.setAttribute('aria-label',item.title);node.title=item.title;
   const glyph=make('span',symbols[item.group],node);glyph.setAttribute('aria-hidden','true');
   const label=make('small',item.title,node);label.className='orbitLabel';label.setAttribute('aria-hidden','true');
   return {item,node};
  });
  steps.hidden=maxPage===0;prev.disabled=page===0;next.disabled=page===maxPage;
  pageStatus.textContent=(page+1)+' / '+(maxPage+1);
  caption.hidden=!segment.length;
  choose(segment.find(item=>item.route===chosen?.route)??segment[0]??null);
 }
 orbitGestures(orbit,{rotate(dx,dy){
  yaw=(yaw+dx*.012)%(2*Math.PI);tilt=Math.max(.43,Math.min(1.14,tilt+dy*.006));schedule();
 }});
 orbit.tabIndex=0;
 orbit.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;
  event.preventDefault();
  if(event.key==='Home'){yaw=0;tilt=.70;}
  else if(event.key==='ArrowLeft'||event.key==='ArrowRight')yaw+=event.key==='ArrowLeft'?-.18:.18;
  else tilt=Math.max(.43,Math.min(1.14,tilt+(event.key==='ArrowUp'?.10:-.10)));
  schedule();
 });
 new ResizeObserver(schedule).observe(orbit);
 menu.textContent='玩什么';
 menu.setAttribute('aria-haspopup','dialog');menu.setAttribute('aria-controls','activityBoard');
 return {dialog,open(){
  if(dialog.open)return;
  const state=read();
  if(!state.ready)return;
  if(!filterPicked&&(state.chapter===4||state.commission?.id==='atelierCloth')){
   const all=boardActivities(state);
   const next=all.some(item=>item.ongoing)?ongoing:visibleActivities(all,firstTime).length?firstTime:'全部';
   if(next!==active){active=next;page=0;chosen=null;}
  }
  dialog.showModal();render(state);
 }};
}
