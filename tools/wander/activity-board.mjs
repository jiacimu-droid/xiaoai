import {NIGHT_MAP_TITLE} from './resident-stories.mjs';

const outings=[
 ['riverJogRoute','河畔并肩跑','在步道两条线上站好，两个人沿各自路线同速跑到终点。','双人跑步记录 · 纪念册','riverJog'],
 ['rehearsalRoute','街坊短片 · 老街走位','延续街坊刚定的方案，和同伴在现场试 A、B 两个机位。只走位，不录影。','双机走位记录 · 纪念册','rehearsal'],
 ['recordShopRoute','河畔唱片铺','沿步道走进屋，在唱机两侧站好，任选一张本地原创唱片一起试听。','听完才留下的唱片记录 · 纪念册','recordShop'],
 ['lostRoute','地铁西厅 · 雨伞招领','进站厅小间，两人分工，把挂牌对应的雨伞放回原格。','实物归位 · 纪念册','lost'],
 ['swatchRoute','试拍续篇 · 茶间样片','跟同伴进西边茶间，对比两边的实景灯光，只拍衣料细节。','实际拍下的服装样片 · 纪念册','swatch'],
 ['cornerShopRoute','暖灯便利店','挑一份饭团带回河畔小屋；首张体验券免费，之后可在双人街机赢取。','可回访的便利店 · 小屋共餐','cornerShop'],
 ['theatreRoute','河畔纸船剧场','各站一块踏板，同时站稳，让拉门打开，纸船渡河。','合力渡河 · 纪念册','theatre'],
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

export function mountActivityBoard(doc,{menu,read,pickMain,goTo}){
 const make=(tag,text,parent)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  parent?.append(node);return node;
 };
 const css=make('style',`
 #activityBoard{box-sizing:border-box;width:min(650px,93vw);max-height:90dvh;margin:auto;padding:12px 14px;overflow:auto;border:1px solid #9d8156;border-radius:12px;color:#fff1d6;background:#261f22}
 #activityBoard::backdrop{background:#101321b5}
 #activityBoard header{display:flex;gap:8px;justify-content:space-between;align-items:center;position:sticky;top:-12px;background:#261f22;padding:5px 0 8px;z-index:1}
 #activityBoard h2,#activityBoard h3,#activityBoard p{margin:0}
 #activityBoard h2{font-size:18px}
 #activityBoard h3{font-size:14px}
 #activityBoard p{font-size:12px;color:#eadac3;margin:4px 0}
 #activityBoard small{display:block;color:#eec899;font-size:11px;margin-bottom:3px}
 #activityBoard .boardList{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:7px}
 #activityBoard article{min-width:0;border:1px solid #665141;border-radius:8px;padding:8px;background:#392e30}
 #activityBoard button{min-height:36px}
 #activityBoard article button{background:#ecbf80;color:#2e231d;font-weight:650}
 `,doc.head);
 const dialog=make('dialog',null,doc.body);dialog.id='activityBoard';
 dialog.setAttribute('aria-labelledby','boardTitle');
 const head=make('header',null,dialog);
 make('h2','今天去哪玩',head).id='boardTitle';
 const dismiss=make('button','返回街景',head);dismiss.autofocus=true;dismiss.onclick=()=>dialog.close();
 const info=make('p',null,dialog),list=make('section',null,dialog);list.className='boardList';
 function card({title,hint,status,reward,button,go}){
  const row=make('article',null,list);
  make('small',status,row);
  make('h3',title,row);
  make('p',hint,row);
  if(reward)make('small',reward,row);
  if(go){const link=make('button',button,row);link.onclick=()=>{
   dialog.close();
   if(go==='main')pickMain();else goTo(go);
  };}
 }
 menu.textContent='玩什么';
 doc.getElementById('routesToggle').textContent='路线';
 menu.setAttribute('aria-haspopup','dialog');
 menu.setAttribute('aria-controls','activityBoard');
 doc.querySelector('.quick').append(menu);
 return {dialog,open(){
  if(dialog.open)return;
  const state=read();list.replaceChildren();
  if(!state.ready)return;
  if(state.chapter!==4&&state.main){
   info.textContent='第一章过后解锁更多漫游活动；你也可以先自由走走。';
   card({title:'第一盏为你留的灯',hint:state.hint||'从两盏街灯开始，和同伴一起找回散落的信纸。',status:'故事进行中',reward:'开启纪念册',go:'main',button:'查看当前步骤'});
  }else{
   const choices=activityChoices(state);
   info.textContent=choices.length?'选一件想做的事。人物会沿街走过去，不会传送。':'这版街区暂无其他活动，可以先自由探索。';
   for(const item of choices)card(item);
  }
  dialog.showModal();
 }};
}


