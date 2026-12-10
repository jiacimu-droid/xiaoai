import assert from 'node:assert/strict';
import test from 'node:test';
import {activityChoices,boardActivities,mountActivityBoard,rankFirstOutings,rankNearbyOutings,visibleActivities} from './activity-board.mjs';
const routes=['photoRoute','teaRoute','metroRoute','eastRoute','arcadeRoute','southRoute','stopRoute','mailRoute'];
const available=Object.fromEntries(routes.map(r=>[r,true]));
const lookup=(choices,route)=>choices.find(c=>c.route===route);
test('early chapter reveals no launch shortcut past story',()=>{
 assert.deepEqual(activityChoices({chapter:2,available}),[]);
 assert.deepEqual(activityChoices({chapter:undefined,available}),[]);
});
test('old worlds only list usable destinations',()=>{
 const list=activityChoices({chapter:4,available:{photoRoute:true,teaRoute:false,arcadeRoute:1}});
 assert.deepEqual(list.map(c=>c.route),['photoRoute']);
});
test('links locked outings to their real prerequisites instead of entering them',()=>{
 const list=activityChoices({chapter:4,available});
 assert.equal(lookup(list,'arcadeRoute').go,'eastRoute');
 assert.equal(lookup(list,'southRoute').go,'eastRoute');
 assert.equal(lookup(list,'stopRoute').go,'photoRoute');
 assert.equal(lookup(list,'mailRoute').go,'photoRoute');
 assert.equal(lookup(activityChoices({chapter:4,available:{stopRoute:true}}),'stopRoute').go,null);
});
test('records unlock routes independently and replay never awards a receipt',()=>{
 const before=activityChoices({chapter:4,available,earned:{east:true,arcade:true}});
 assert.equal(lookup(before,'arcadeRoute').go,'arcadeRoute');
 assert.equal(lookup(before,'arcadeRoute').status,'已留票 · 可以再玩');
 assert.equal(lookup(before,'stopRoute').go,'photoRoute');
 const after=activityChoices({chapter:4,available,earned:{photo:true,mail:true}});
 assert.equal(lookup(after,'stopRoute').go,'stopRoute');
 assert.equal(lookup(after,'mailRoute').status,'已有记录');
});
test('the tofu outing guides a fresh post-story save to East Square before the locked South route',()=>{
 const destinations={...available,tofuRoute:true};
 const item=(earned,override=destinations)=>lookup(activityChoices({chapter:4,available:override,earned}),'tofuRoute');
 assert.equal(item({}).go,'eastRoute');
 assert.equal(item({south:true}).go,'eastRoute');
 assert.match(item({}).status,/东广场.*南街/);
 assert.equal(item({east:true}).go,'southRoute');
 assert.equal(item({east:true,south:true}).go,'tofuRoute');
 assert.equal(item({},{...destinations,eastRoute:false}).go,null);
 assert.equal(item({},{...destinations,tofuRoute:false}),undefined);
});

test('a packed takeaway resumes toward the home table without counting as an unplayed shop outing',()=>{
 const state={chapter:4,available:{cornerShopRoute:true},carrySnack:{id:2,name:'昆布饭团',node:'corner_shop_home'}};
 const item=boardActivities(state)[0];
 assert.equal(item.title,'带昆布饭团回家');
 assert.equal(item.walkNode,'corner_shop_home');
 assert.equal(item.carryId,2);
 assert.equal(item.go,'cornerShopRoute');
 assert.deepEqual(visibleActivities(boardActivities(state),'还没玩过'),[]);
 assert.equal(rankNearbyOutings(boardActivities(state),(_route,node)=>node===item.walkNode?35:null)[0].walkMeters,35);
 assert.equal(boardActivities({...state,available:{cornerShopRoute:false}}).length,0);
 assert.equal(boardActivities({...state,carrySnack:null})[0].title,'暖灯便利店');
});
test('the orbit uses actual game activities and preserves their prerequisite routes',()=>{
 const first=boardActivities({main:true,jobs:true,mall:true,chapter:1,available});
 assert.deepEqual(first.map(item=>[item.group,item.go]),[['故事','main'],['打工','jobs'],['散步','mall']]);
 const unlocked=boardActivities({chapter:4,available,earned:{east:true,arcade:true}});
 assert.equal(lookup(unlocked,'arcadeRoute').group,'小活动');
 assert.equal(lookup(unlocked,'arcadeRoute').visited,true);
 assert.equal(lookup(unlocked,'mailRoute').go,'photoRoute');
 assert.deepEqual(boardActivities({chapter:1}),[]);
});

test('first-time filter excludes tried activities, prerequisites and entrances without a completion record',()=>{
 const fresh=state=>visibleActivities(boardActivities(state),'还没玩过');
 const first={chapter:4,available,jobs:true,mall:true,earned:{photo:true}};
 assert.deepEqual(fresh(first).map(item=>item.route),['teaRoute','metroRoute','eastRoute','stopRoute','mailRoute']);
 assert.deepEqual(fresh({...first,earned:{...first.earned,east:true}}).map(item=>item.route),
  ['teaRoute','metroRoute','arcadeRoute','southRoute','stopRoute','mailRoute']);
 assert.deepEqual(fresh({chapter:2,available,main:true}),[]);
 assert.equal(visibleActivities(boardActivities(first),'全部').find(item=>item.route==='photoRoute').visited,true);
 assert.equal(visibleActivities(boardActivities(first),'小活动').find(item=>item.route==='arcadeRoute').go,'eastRoute');
});

test('first outings prioritize walkable distance, not editorial order, false zeros or locked routes',()=>{
 const items=boardActivities({chapter:4,available:{...available,recordShopRoute:true,riverJogRoute:true}});
 const values={recordShopRoute:77.7,riverJogRoute:null,photoRoute:4,eastRoute:40,metroRoute:12,teaRoute:12};
 const visited=[];
 const ranked=rankFirstOutings(items,id=>(visited.push(id),values[id]));
 assert.deepEqual(ranked.map(r=>[r.route,r.walkMeters]),[
  ['photoRoute',4],['teaRoute',12],['metroRoute',12],['eastRoute',40],['recordShopRoute',77.7],['riverJogRoute',null],
 ]);
 assert(!visited.includes('arcadeRoute'));
 assert(!('walkMeters' in items[0]));
});

test('board suggests a first outing, honours a chosen tab, and rejects stale launch targets',()=>{
 class Node {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.open=false;this.textContent='';}
  append(node){this.children.push(node);}
  replaceChildren(){this.children=[];}
  setAttribute(name,value){this.attrs[name]=value;}
  addEventListener(){}
  getContext(){return null;}
  showModal(){this.open=true;}
  close(){this.open=false;}
  nodes(){return [this,...this.children.flatMap(n=>n.nodes())];}
 }
 const previous=globalThis.ResizeObserver, previousFrame=globalThis.requestAnimationFrame;
 globalThis.ResizeObserver=class { observe(){} };
 globalThis.requestAnimationFrame=()=>1;
 let state={ready:true,main:true,jobs:true,chapter:1,available};
 let nearMeters=null;
 const launched=[],jobTarget={id:'battery',title:'送一块备用电池',name:'西门',area:'雾汀百货',pay:28,node:'mall-resident'};
 const doc={body:new Node('body'),createElement:tag=>new Node(tag)};
 const board=mountActivityBoard(doc,{menu:new Node('button'),read:()=>state,pickMain:()=>launched.push('main'),goTo:(id,job)=>launched.push(job?[id,job]:id),distanceFor:(id,node)=>id==='jobRecipient'&&node==='mall-resident'?23.7:id==='homeVisit'?nearMeters:null});
 const find=match=>board.dialog.nodes().find(match);
 const tab=text=>find(n=>n.tag==='button'&&n.textContent===text);
 try{
  board.open();
  assert.equal(tab('还没玩过').hidden,true);
  tab('查看当前步骤').onclick();
  assert.deepEqual(launched,['main']);
  const nearbyBoard=mountActivityBoard(doc,{menu:new Node('button'),read:()=>({...state,home:true}),pickMain(){},
   goTo:id=>launched.push(id),distanceFor:id=>id==='homeVisit'?nearMeters:null});
  nearMeters=12;
  nearbyBoard.open();
  const nearTab=nearbyBoard.dialog.nodes().find(n=>n.tag==='button'&&n.textContent==='附近');nearTab.onclick();
  assert.equal(nearbyBoard.dialog.nodes().find(n=>n.id==='activityName').textContent,'河畔小屋');
  nearMeters=null;
  nearbyBoard.dialog.nodes().find(n=>n.textContent==='看回家的路线').onclick();
  assert.deepEqual(launched,['main'],'route becoming unreachable does not start a move');
  assert.equal(nearbyBoard.dialog.open,true);
  assert.equal(nearbyBoard.dialog.nodes().find(n=>n.id==='activityName').textContent,'附近暂无可走到的活动');
  nearbyBoard.dialog.close();
  state={ready:true,chapter:4,available:{photoRoute:true,arcadeRoute:true}};
  board.open();
  assert.equal(tab('还没玩过').attrs['aria-pressed'],'true');
  assert.equal(find(n=>n.id==='activityName').textContent,'街灯合影');
  state.earned={photo:true};
  tab('走过去').onclick();
  assert.deepEqual(launched,['main']);
  assert.equal(board.dialog.open,true);
  assert.equal(find(n=>n.id==='activityName').textContent,'暂时没有新的活动');
  tab('全部').onclick();
  assert.equal(tab('全部').attrs['aria-pressed'],'true');
  tab('走过去').onclick();
  assert.deepEqual(launched,['main','photoRoute']);
  board.open();
  assert.equal(tab('全部').attrs['aria-pressed'],'true');
  board.dialog.close();
  const returning=mountActivityBoard(doc,{menu:new Node('button'),read:()=>state,pickMain:()=>{},
   goTo:(id,job)=>launched.push([id,job]),distanceFor:(_id,node)=>node==='mall-resident'?23.7:null});
  state={...state,jobs:true,commission:jobTarget};
  const current=text=>returning.dialog.nodes().find(el=>el.textContent===text);
  returning.open();
  assert.equal(current('进行中').attrs['aria-pressed'],'true');
  assert.ok(current('委托进行中'));
  assert.ok(current('交付后获得 28 枚零钱'));
  assert.ok(returning.dialog.nodes().some(el=>el.textContent.includes('24 米')));
  state={...state,commission:{...jobTarget,id:'tickets',title:'送两张戏票',name:'小花'}};
  current('去找西门').onclick();
  assert.equal(returning.dialog.open,true);
  assert.equal(current('去找西门'),undefined);
  current('去找小花').onclick();
  assert.deepEqual(launched.at(-1),['jobRecipient','tickets']);
  state={...state,commission:null};returning.open();
  assert.equal(current('去找小花'),undefined);
  assert.equal(current('进行中').hidden,true);
  returning.dialog.close();
  state={...state,available:{cornerShopRoute:true},carrySnack:{id:1,name:'昆布饭团',node:'corner_shop_home'}};
  returning.open();
  assert.ok(current('带昆布饭团回家'));
  current('附近').onclick();
  assert.equal(current('附近').attrs['aria-pressed'],'true');
  assert.equal(current('进行中').hidden,false);
  current('进行中').onclick();
  assert.ok(current('带昆布饭团回家'));
  state={...state,carrySnack:{...state.carrySnack,id:2,name:'三文鱼饭团'}};
  current('继续带回家').onclick();
  assert.equal(returning.dialog.open,true,'must not act on a different purchase with a stale button');
  assert.ok(current('带三文鱼饭团回家'));
  current('继续带回家').onclick();
  assert.deepEqual(launched.at(-1),['cornerShopRoute',undefined]);
  state={...state,carrySnack:null,pendingShopWork:{id:'order:2026-12-09:1:0',kind:'order',done:1,node:'corner_shop_till'}};
  returning.open();assert.equal(current('进行中').attrs['aria-pressed'],'true');
  assert.ok(current('暖灯便利店 · 未交的饭团订单'));
  state={...state,pendingShopWork:{...state.pendingShopWork,id:'order:2026-12-09:1:2',done:2}};
  current('回柜台继续').onclick();
  assert.equal(returning.dialog.open,true,'a stale progress snapshot cannot be resumed');
  assert.ok(current('等交单领券'));
  current('回柜台继续').onclick();
  assert.deepEqual(launched.at(-1),['cornerShopWork','order:2026-12-09:1:2']);
  state={...state,pendingShopWork:null};returning.open();
  assert.equal(current('进行中').hidden,true);
  returning.dialog.close();
  state={ready:true,chapter:4,programmeStory:{step:'meet',node:'resident-yeyan',count:0}};
  returning.open();current('故事').onclick();
  assert.ok(current('叶言的午场节目单'));
  state.programmeStory={step:'posterEast',node:'east_poster',count:0};
  current('去找叶言').onclick();
  assert.equal(returning.dialog.open,true,'must not start an obsolete leg');
  current('去拍老街东幅海报').onclick();
  assert.deepEqual(launched.at(-1),['posterProgrammeStory','posterEast']);
 }finally{
  if(previous===undefined)delete globalThis.ResizeObserver;else globalThis.ResizeObserver=previous;
  if(previousFrame===undefined)delete globalThis.requestAnimationFrame;else globalThis.requestAnimationFrame=previousFrame;
 }
});

test('nearby admits a revisitable location, requires a direct route, and uses the walked distance',()=>{
 const items=boardActivities({chapter:4,mall:true,available:{...available,recordShopRoute:true},earned:{photo:true}});
 const measured={mall:52,photoRoute:4,teaRoute:null,metroRoute:71,eastRoute:29,stopRoute:8,mailRoute:0,recordShopRoute:14,arcadeRoute:3};
 assert.deepEqual(rankNearbyOutings(items,id=>measured[id]).map(i=>i.route),
  ['mailRoute','photoRoute','stopRoute','recordShopRoute','eastRoute','mall']);
 const early=boardActivities({chapter:0,main:true,home:true,mall:true});
 assert.deepEqual(rankNearbyOutings(early,id=>({homeVisit:3,mall:15})[id]).map(i=>i.route),['homeVisit','mall']);
});

test('ongoing isolates saved errands and packed food without counting finished or unavailable trips',()=>{
 const job={id:'tickets',title:'送两张戏票',name:'小花',area:'老街',pay:20,node:'target'};
 const bag={id:7,name:'昆布饭团',node:'home'};
 const state={chapter:4,jobs:true,commission:job,carrySnack:bag,available:{...available,cornerShopRoute:true}};
 const tasks=s=>visibleActivities(boardActivities(s),'进行中');
 assert.deepEqual(tasks(state).map(i=>[i.route,i.jobId??i.carryId]),[['cornerShopRoute',7],['jobRecipient','tickets']]);
 assert.deepEqual(tasks({...state,carrySnack:null}).map(i=>i.route),['jobRecipient']);
 assert.deepEqual(tasks({...state,commission:null,carrySnack:null}),[]);
 assert.deepEqual(tasks({...state,chapter:1,main:true}),[]);
 assert.deepEqual(tasks({...state,available}),tasks({...state,carrySnack:null}));
});

test('a selected meal has an unpaid resume card at the exact shop counter',()=>{
 const state={chapter:4,available:{cornerShopRoute:true},pendingShopCheckout:{
  id:'kelp:0',name:'昆布饭团',node:'corner_shop_till'}};
 const cards=boardActivities(state);
 const [resume]=visibleActivities(cards,'进行中');
 assert.equal(resume.go,'cornerShopRoute');
 assert.equal(resume.title,'昆布饭团还没结账');
 assert.equal(resume.status,'已选 · 未结账');
 assert.equal(resume.reward,null);
 assert.equal(resume.checkoutId,'kelp:0');
 assert.equal(cards.filter(x=>x.route==='cornerShopRoute').length,1);
 const near=rankNearbyOutings(cards,(route,node)=>{
  assert.equal(route,'cornerShopRoute');assert.equal(node,'corner_shop_till');return 11;
 });
 assert.equal(near[0].walkMeters,11);
 assert.equal(visibleActivities(boardActivities({...state,pendingShopCheckout:null}),'进行中').length,0);
 const after=boardActivities({...state,pendingShopCheckout:null,carrySnack:{id:1,name:'昆布饭团',node:'corner_shop_home'}});
 assert.equal(visibleActivities(after,'进行中')[0].walkNode,'corner_shop_home');
 assert.equal(boardActivities({...state,available:{}}).length,0);
});


test('the activity board routes the actual picnic stage, then keeps the finished page without another route',()=>{
 const current=(stage,node,chapter=4)=>boardActivities({chapter,picnicStory:{stage,node}}).find(x=>x.route==='eastPicnicStory');
 assert.equal(current('open','bench').walkNode,'bench');
 assert.equal(current('open','bench').button,'去东口长椅');
 assert.equal(current('shot','till').walkNode,'till');
 assert.equal(current('shot','till').button,'回便利店交照片');
 assert.equal(current('returned',null).ongoing,false);
 assert.equal(current('returned',null).walkNode,undefined);
 assert.equal(current('open','bench',3),undefined);
 assert.equal(current('open',null),undefined);
 assert.equal(current('corrupt','bench'),undefined);
 assert.deepEqual(visibleActivities([current('open','bench')],'进行中').map(x=>x.picnicStep),['open']);
 assert.deepEqual(visibleActivities([current('returned',null)],'进行中'),[]);
});

test('programme follows chapter availability and groups only unfinished accepted stories as ongoing',()=>{
 const read=programmeStory=>boardActivities({chapter:4,programmeStory});
 const start={step:'meet',node:'west_metro',count:0};
 assert.equal(boardActivities({chapter:3,programmeStory:start}).length,0);
 assert.equal(visibleActivities(read(start),'还没玩过').length,1);
 assert.equal(visibleActivities(read(start),'进行中').length,0);
 assert.equal(visibleActivities(read({step:'posterWest',node:'west',count:1}),'进行中')[0].walkNode,'west');
 const album=read({step:'album',count:2})[0];
 assert.equal(album.button,'翻看节目单');
 assert.equal(album.walkNode,undefined);
 assert.equal(album.ongoing,false);
});
test('unfinished food at home is discoverable with an exact destination, without inventing an award',()=>{
 const pendingHomeMeal={id:'one-guest-half',name:'昆布饭团',node:'home_meal_you',step:'guest'};
 const state={chapter:4,home:true,pendingHomeMeal};
 const [item]=visibleActivities(boardActivities(state),'进行中');
 assert.equal(item.walkNode,'home_meal_you');
 assert.equal(item.mealId,'one-guest-half');
 assert.equal(item.status,'留给同伴的半份还在');
 assert.equal(item.reward,undefined);
 assert.equal(boardActivities({...state,home:false}).length,0);
 assert.equal(boardActivities({...state,chapter:3}).some(i=>i.mealId),false);
});
