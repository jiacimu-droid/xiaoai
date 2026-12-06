import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMeetup} from './meetup-ui.mjs';
import {meetupKey} from './meetup.mjs';

const point=(id,x)=>({id,x,y:0,z:0,target:null,moving:false});
const site={id:'river',name:'河畔步道',player:point('p',8),companion:point('c',10),required:['river']};

function fixture({saved=false,diskError=false}={}){
 const buttons={},hosts=new Map(),data=new Map(),arrivals=[];
 const key=meetupKey('r');
 if(saved)data.set(key,'{"version":1,"places":["river"]}');
 const storage={getItem:k=>data.get(k),setItem(k,v){if(diskError)throw Error('full');data.set(k,v);}};
 const doc={hidden:false,body:{dataset:{},append(){}},
  createElement(){return {hidden:false,closest:()=>null,append(){},setAttribute(){}};},
  querySelector(k){if(!hosts.has(k))hosts.set(k,{append:b=>buttons[b.id]=b,prepend(){}});return hosts.get(k);}
 };
 let frame={visible:true,chapter:4,view:{player:point('from-p',0),companion:point('from-c',2)},status:{loaded:['river']}};
 let role='r';
 const ui=mountMeetup(doc,{sites:[site],storage,now:()=>1000,
  runtime:{snapshot:()=>frame.view,status:()=>frame.status,routeMeters:()=>9,command:(who,{node})=>{
   if(node)frame.view={...frame.view,[who]:{...frame.view[who],target:node,moving:true}};
   return true;
  }},
  request:async()=>({actionId:'roam0',speech:'我先过去。'}),selection:()=>({id:role,name:'同伴'}),
  canAsk:()=>true,prepare(){},closeRoutes(){},notice(){},offerVoice(){},
  onArrive(v){assert(data.has(key));arrivals.push(v);}
 });
 const tick=(view,loaded=frame.status.loaded)=>{
  frame={...frame,view:{...frame.view,...view},status:{loaded}};ui.refresh(frame);
 };
 tick({});
 return {arrivals,buttons,tick,site,doc,
  switchRole(){role='new-role';tick({});},view:()=>frame.view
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
