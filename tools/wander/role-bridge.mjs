import {LETTER} from './street-story.mjs';
import {PHOTO} from './street-photo.mjs';
const ACTIONS=new Set(['wait','follow','west','east','gate','street','end']);
export function roleOptions(stage,nodes,destinations=[],story=null,stopNode=null,mailNode=null,nextNode=null){
 const have=new Set(nodes.map(n=>n.id));const o=[{id:'wait',label:'暂时原地等待'},{id:'follow',label:'跟在玩家旁边'}];
 function add(id,label,node){if(have.has(node))o.push({id,label,node});}
 if(stage===0){add('west','走到西灯点位','s5');add('east','走到东灯点位','n9');}
 if(stage===1)add('gate','走到鸟居人行道会合','s12');
 if(stage===2&&story===2){add('end','去街尾前的落脚点，和玩家拼合夹页',LETTER.partnerClue);}
 else if(stage===2&&story===3){add('gate','到鸟居人行道会合，一起写纪念册',LETTER.partnerGates[0]);}
 else if(stage===2&&story===4&&mailNode&&have.has(mailNode)){add('street','走到老屋信箱旁的同伴位',mailNode);}
 else if(stage===2&&story===4&&stopNode&&have.has(stopNode)){add('street','走到贩卖机旁的同伴位',stopNode);}
 else if(stage===2&&story===4&&nextNode&&have.has(nextNode)){add('end','去第二条街的灯下路口等你',nextNode);}
 else if(stage===2&&story===4&&have.has(PHOTO.player)&&have.has(PHOTO.partner)){add('street','去街灯下的合影位，和玩家合影',PHOTO.partner);add('gate','走到鸟居人行道','s12');}
 else if(stage===2){add('gate','走到鸟居人行道','s12');add('street','走到新街入口',destinations[0]?.id);add('end','走到原景街尾',destinations[1]?.id);}
 return o;
}
export function enactRoleChoice(runtime,result,offered){
 if(!result||!ACTIONS.has(result.actionId))return null;
 const opt=offered.find(x=>x.id===result.actionId);if(!opt)return null;
 const cmd=opt.node?{type:'move',node:opt.node}:{type:opt.id};
 if(!runtime.command('companion',cmd))return null;
 return opt;
}
export function makeRoleRequests(transport,wait=23000){
 let serial=0;const pending=new Map();
 function receive(ev){
  let p;try{p=JSON.parse(ev.data);}catch{return;}
  const req=pending.get(p.id);if(!req)return;
  if(p.kind==='voiceLevel'){
   if(req.progress&&Number.isInteger(p.ms)&&p.ms>=0&&p.ms<=60000&&p.ms>req.last&&Number.isFinite(p.level)&&p.level>=0&&p.level<=1){
    req.last=p.ms;req.progress(p.level);
   }
   return;
  }
  pending.delete(p.id);clearTimeout(req.timeout);
  if(typeof p.error==='string'&&p.error)req.reject(new Error(p.error));else req.resolve(p);
 }
 if(transport)transport.onmessage=receive;
 return {call(payload,deadline=wait,progress=null){return new Promise((resolve,reject)=>{
  if(!transport){reject(new Error('当前预览没有应用角色接口'));return;}
  const id=++serial;const timeout=setTimeout(()=>{pending.delete(id);reject(new Error(payload?.type==='listen'?'声音没能及时播放，字幕还在。':'角色本轮未回应，未让他执行动作'));},deadline);
  pending.set(id,{resolve,reject,timeout,progress:payload.type==='listen'&&payload.mouthSync===true&&typeof progress==='function'?progress:null,last:-1});
  try{transport.postMessage(JSON.stringify({...payload,id}));}catch(e){pending.delete(id);clearTimeout(timeout);reject(e);}
 });},close(){for(const req of pending.values()){clearTimeout(req.timeout);req.reject(new Error('已离开街区'));}pending.clear();}};
}
