import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMeetup} from './meetup-ui.mjs';
import {meetupKey} from './meetup.mjs';

const point=(id,x)=>({id,x,y:0,z:0,target:null,moving:false});
const site={id:'river',name:'河畔步道',player:point('p',8),companion:point('c',10),required:['river']};

function fixture({saved=false,diskError=false,open=true}={}){
 const buttons={},hosts=new Map(),data=new Map(),arrivals=[];
 let routeReads=0,validRoute=true,time=1000;
 const atlas={open};
 const key=meetupKey('r');
 if(saved)data.set(key,'{"version":1,"places":["river"]}');
 const storage={getItem:k=>data.get(k),setItem(k,v){if(diskError)throw Error('full');data.set(k,v);}};
 const doc={hidden:false,body:{dataset:{},append(){}},
  createElement(){return {hidden:false,closest:()=>null,append(){},setAttribute(){}};},
  querySelector(k){if(k==="#routeAtlas")return atlas;if(!hosts.has(k))hosts.set(k,{append:b=>buttons[b.id]=b,prepend(){}});return hosts.get(k);}
 };
 let frame={visible:true,chapter:4,view:{player:point('from-p',0),companion:point('from-c',2)},status:{loaded:['river']}};
 let role='r',canOpen=true;
 const ui=mountMeetup(doc,{sites:[site],storage,now:()=>time,
  runtime:{snapshot:()=>frame.view,status:()=>frame.status,routeMeters:()=>{routeReads++;return validRoute?9:null;},command:(who,{node})=>{
   if(node)frame.view={...frame.view,[who]:{...frame.view[who],target:node,moving:true}};
   return true;
  }},
  request:async()=>({actionId:'roam0',speech:'我先过去。'}),selection:()=>({id:role,name:'同伴'}),
  canAsk:()=>true,canArrive:()=>!frame.menu&&canOpen,prepare(){},closeRoutes(){},notice(){},offerVoice(){},
  onArrive(v){assert(data.has(key));arrivals.push(v);}
 });
 const tick=(view,loaded=frame.status.loaded)=>{
  frame={...frame,view:{...frame.view,...view},status:{loaded}};ui.refresh(frame);
 };
 tick({});
 return {arrivals,buttons,tick,site,doc,atlas,reads:()=>routeReads,
  advance(ms){time+=ms;tick({});},blocked(){validRoute=false;},
  switchRole(){role='new-role';tick({});},menu(open){frame.menu=open;tick({});},allowGreeting(value){canOpen=value;tick({});},view:()=>frame.view, saved:()=>data.has(key)
 };
}

test('arrival opens once only after both bodies settle in loaded space',async()=>{
 const f=fixture();
 await f.buttons.meetupRoute.onclick();
 f.tick({companion:{...site.companion,moving:true}});assert.equal(f.arrivals.length,0);
 f.tick({companion:site.companion});assert.equal(f.arrivals.length,0);
 f.tick({player:site.player},[]);assert.equal(f.arrivals.length,0);
 f.tick({},['river']);f.tick({});f.tick({});
 assert.deepEqual(f.arrivals.map(x=>[x.site.id,x.role]),[['river','r']]);
});

test('saved recollection, interruption, and failed persistence do not create an arrival greeting',async()=>{
 assert.equal(fixture({saved:true}).arrivals.length,0);
 const switched=fixture();
 await switched.buttons.meetupRoute.onclick();
 switched.switchRole();switched.tick({player:site.player,companion:site.companion});
 assert.equal(switched.arrivals.length,0);
 const full=fixture({diskError:true});
 await full.buttons.meetupRoute.onclick();
 full.tick({player:site.player,companion:site.companion});full.tick({});
 assert.equal(full.arrivals.length,0);
});

test('the unopened map does not spend a path search on every world frame',()=>{
 const f=fixture({open:false});
 for(let i=0;i<30;i++)f.advance(33);
 assert.equal(f.reads(),0);
 f.atlas.open=true;f.tick({});
 assert.equal(f.buttons.meetupRoute.disabled,false);
 assert.equal(f.reads(),2);
 for(let i=0;i<6;i++)f.advance(33);
 assert.equal(f.reads(),2);
 f.atlas.open=false;f.tick({});
 for(let i=0;i<30;i++)f.advance(33);
 assert.equal(f.reads(),2);
 f.atlas.open=true;f.blocked();f.tick({});
 assert.equal(f.reads(),4);
 assert.equal(f.buttons.meetupRoute.disabled,true);
});
test('tapping a previously available option rechecks routes before asking the role',async()=>{
 const f=fixture();
 const initial=f.reads();
 f.blocked();
 await f.buttons.meetupRoute.onclick();
 assert.equal(f.reads(),initial+2);
 assert.equal(f.buttons.meetupRoute.disabled,true);
 assert.equal(f.view().companion.target,null);
});

test('meeting waits for a full-screen menu to close, then opens its greeting once',async()=>{
 const f=fixture();
 await f.buttons.meetupRoute.onclick();
 f.tick({companion:site.companion});
 f.menu(true);
 f.tick({player:site.player});
 assert.equal(f.saved(),false);assert.equal(f.arrivals.length,0);
 f.menu(false);f.tick({});
 assert.equal(f.saved(),true);assert.equal(f.arrivals.length,1);
});
test('leaving the meeting spot while the menu is open does not invent an arrival',async()=>{
 const f=fixture();
 await f.buttons.meetupRoute.onclick();
 f.tick({companion:site.companion});
 f.menu(true);f.tick({player:site.player});
 f.tick({player:point('elsewhere',1)});
 f.menu(false);
 assert.equal(f.saved(),false);assert.equal(f.arrivals.length,0);
});
test('a live conversation guard may defer delivery without consuming the meeting',async()=>{
 const f=fixture();
 await f.buttons.meetupRoute.onclick();
 f.tick({companion:site.companion});
 f.allowGreeting(false);f.tick({player:site.player});
 assert.equal(f.saved(),false);assert.equal(f.arrivals.length,0);
 f.allowGreeting(true);f.tick({});
 assert.equal(f.saved(),true);assert.equal(f.arrivals.length,1);
});
