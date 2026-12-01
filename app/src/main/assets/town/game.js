'use strict';
const defaults={style:1,hair:'#4e4147',eye:'#48584d',wear:0},outfits=['#8ba789','#789eae','#c58d96','#746a89'];
const state={x:path(49),z:49,day:1,hour:8,energy:100,coins:65,items:{},until:{},love:{},greet:{},quest:0,delivery:'',runs:0,looks:{self:{...defaults}},bound:'',decor:{},history:{}};
try{Object.assign(state,JSON.parse(localStorage.getItem('flower-slope-v1')||'{}'))}catch{}

const headGeo=new T.SphereGeometry(1,12,7),limbGeo=new T.SphereGeometry(1,7,4);
const faceTextures=new Map();
function pixelFace(eye,kind){
 const key=eye+':'+kind;if(faceTextures.has(key))return faceTextures.get(key);
 const c=document.createElement('canvas');c.width=48;c.height=26;const p=c.getContext('2d');
 for(const x of [5,29]){
  p.fillStyle='#29232b';p.fillRect(x+2,6,12,12);p.fillRect(x,9,16,7);p.fillRect(x+3,18,10,2);
  p.fillStyle=eye;p.fillRect(x+3,12,10,7);p.fillStyle='#17151c';p.fillRect(x+3,9,10,7);
  p.fillStyle='#f7e9d9';p.fillRect(x+3,8,4,4);p.fillStyle='#b9a7a2';p.fillRect(x+10,16,2,2);
 }
 p.fillStyle='#c98e81';p.fillRect(2,20,5,2);p.fillRect(41,20,5,2);
 p.fillStyle='#724b51';p.fillRect(21,22,6,kind===2?3:1);
 if(kind===3){p.fillStyle='#302831';p.fillRect(5,3,13,2);p.fillRect(30,2,13,2)}
 const tex=new T.CanvasTexture(c);tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.2});faceTextures.set(key,mat);return mat;
}
function avatar(look){
 const root=new T.Group(),body=new T.Group(),legs=[],arms=[];root.add(body);scene.add(root);
 const k=look.doll??-1,skin='#eac7ac',cloth=outfits[look.wear]||outfits[0],hair=look.hair||defaults.hair;
 const main=k<0?cloth:['#287d83','#c4c0b7','#647243','#35343d','#c18d9a','#b6bfce'][k];
 const p=(geo,c,x,y,z,sx,sy,sz,parent=body)=>part(parent,geo,c,x,y,z,sx,sy,sz);
 for(const side of [-1,1]){
  const l=new T.Group();l.position.set(side*.135,.44,0);body.add(l);legs.push(l);
  p(box,k===3?'#514a43':'#d1b7a1',0,-.14,0,.19,.27,.19,l);
  p(limbGeo,'#493e3e',0,-.33,.045,.142,.108,.18,l);
  p(new T.CylinderGeometry(.108,.12,.09,8),'#776050',0,-.245,0,1,1,1,l);
  const a=new T.Group();a.position.set(side*.27,.82,0);body.add(a);arms.push(a);
  p(limbGeo,main,side*.035,-.08,0,.115,.17,.12,a);
  p(limbGeo,skin,side*.065,-.235,.025,.09,.115,.095,a);
 }
 p(new T.CylinderGeometry(.23,.30,.42,7),main,0,.65,0,1,1,.76);
 p(box,'#e1d7c9',0,.85,.155,.26,.08,.04);
 if(k===0||k===3)p(box,'#30313c',0,.65,.183,.055,.34,.035);
 if(k===1){p(box,'#41434b',0,.66,.183,.42,.08,.032).rotation.z=.47}
 if(k===2)for(let y of [.54,.68,.79])p(box,'#c4b357',0,y,.18,.43,.065,.025);
 if(k===5)p(box,'#394f76',0,.75,.19,.055,.16,.03);
 if(k<0){
  if(look.wear===2){
   p(new T.CylinderGeometry(.275,.29,.115,8),'#e8c786',0,.65,0,1,1,.81);
   p(limbGeo,'#c98771',0,.66,-.22,.16,.11,.07);
  }else if(look.wear===1){
   p(limbGeo,'#c09a69',0,.7,-.18,.21,.21,.13);
  }else if(look.wear===0){
   p(new T.CylinderGeometry(.24,.35,.24,9),main,0,.53,0,1,1,.8);
  }
 }
 p(headGeo,hair,0,1.43,-.10,.64,.57,.53);
 p(headGeo,skin,0,1.40,.065,.575,.49,.46);
 for(const side of [-1,1]){
  p(limbGeo,skin,side*.55,1.38,.09,.12,.15,.13);
  p(headGeo,hair,side*.49,1.53,-.02,.19,k===0||look.style===2?.41:.29,.31);
 }
 const face=new T.Mesh(new T.PlaneGeometry(.88,.43),pixelFace(look.eye||defaults.eye,k));face.position.set(0,1.36,.526);body.add(face);
 p(headGeo,hair,0,1.74,-.015,.615,.31,.48);
 // Individual faceted locks, not smooth balls or cube heads.
 const fringe=new T.BufferGeometry(), vertices=[];
 const lengths=k===3?[.26,.38,.45,.33,.17,.16,.22]:[.26,.31,.21,.35,.24,.30,.25];
 for(let i=0;i<7;i++){
  const x=(i-3)*.145, z=.46-Math.abs(x)*.36;
  const lean=k===3?.085:(i-3)*.018;
  const left=[x-.108,1.87,z-.04],right=[x+.103,1.87,z-.04];
  const ridge=[x+.012,1.72,z+.082],tip=[x+lean,1.82-lengths[i],z+.045];
  vertices.push(...left,...ridge,...right,...left,...tip,...ridge,...ridge,...tip,...right);
 }
 fringe.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 fringe.computeVertexNormals();
 p(fringe,hair,0,0,0,1,1,1);
 if(k===2){for(const x of [-.23,.23])p(box,'#51414a',x,1.83,.43,.34,.17,.09).rotation.z=x>0?-.1:.1;p(box,'#302a31',0,1.83,.47,.15,.045,.06)}
 if(k===4||look.style===1){for(const side of [-1,1]){p(headGeo,hair,side*.57,1.46,-.12,.20,.30,.21);if(k===4)for(let i=0;i<4;i++)p(limbGeo,'#d9d5ca',side*(.1+i*.12),1.97-i*i*.008,.025,.095,.085,.18)}}
 if(k===5){p(new T.CylinderGeometry(.45,.58,.20,9),'#344b73',0,1.94,-.02,1,1,.86);p(box,'#293a57',0,1.86,.41,.71,.07,.30);p(box,'#c5a55d',0,1.95,.47,.17,.075,.028)}
 if(k<0&&look.style===3)p(headGeo,hair,0,2.03,-.14,.24,.19,.23);
 return {root,body,arms,legs,phase:0};
}
const dollDefs=[
 {style:2,hair:'#24252d',eye:'#302c36',wear:0,doll:0},
 {style:0,hair:'#34313a',eye:'#29282c',wear:1,doll:1},
 {style:0,hair:'#654638',eye:'#38282a',wear:0,doll:2},
 {style:0,hair:'#c7b66b',eye:'#68504a',wear:3,doll:3},
 {style:1,hair:'#29252d',eye:'#322b34',wear:2,doll:4},
 {style:0,hair:'#513b3b',eye:'#292a33',wear:1,doll:5}
];

function position(a,x,z){a.root.position.set(x,height(z),z)}
function pose(a,walk,dt,seated=false){a.phase+=dt*(walk?10:2);let s=Math.sin(a.phase);a.body.position.y=seated?.03:walk?Math.abs(s)*.055:s*.012;a.legs.forEach((l,i)=>l.rotation.x=seated?-1.15:walk?s*(i?-.52:.52):0);a.arms.forEach((l,i)=>l.rotation.x=walk?s*(i?.37:-.37):0)}
let hero=avatar(state.looks.self),buddy=null,roster=[],tracks=[],sit=null,inside=null,photo=false,hold=false,greeting='',nearest=[],angle=0,zoom=1;
position(hero,state.x,state.z);hero.root.rotation.y=Math.PI;
const names=['千穗','麦太','铃','凛','小满','晴子'],jobs=['花艺师','面包师','山顶画师','邮差','园丁','风铃匠'],quotes=['早上的桔梗很精神。剪花的时候，记得给它留一点叶子。','刚烤好的面包要用纸袋装，外皮才脆。','看，山脊那条白线，像不像糖霜？','山路每天走一遍，每天的花都不太一样。','昨天落了雨，今天的蝴蝶特别多。','街上安静下来，风铃就唱得更清楚了。'];
const npcs=[[-2,-7],[3.3,-17.6],[path(43)+2.8,43],[-4,20],[1,-28],[1,-38]].map(([x,z],i)=>{let a=avatar(dollDefs[i]);position(a,x,z);a.root.scale.setScalar(.88);wall(x,z,.55,.55);return site('npc',names[i],x,z,{i,a,originZ:z,direction:i%2?1:-1,pause:i*.55,collision:walls.at(-1)})});

function stroll(resident,dt){
 const {a,collision}=resident;
 if(resident.pause>0)resident.pause-=dt;
 else if(!$('sheet').open && a.root.position.distanceTo(hero.root.position)>2.1 &&
         (!buddy || a.root.position.distanceTo(buddy.root.position)>1.2)){
  const z=resident.z+resident.direction*.48*dt;
  if(Math.abs(z-resident.originZ)<1.35 && free(resident.x,z,collision)){
   resident.z=collision.z=z;
   position(a,resident.x,z);
   a.root.rotation.y=resident.direction>0?0:Math.PI;
   pose(a,true,dt);
   return;
  }
  resident.direction*=-1;
  resident.pause=2+resident.i*.3;
 }
 pose(a,false,dt);
}
const rowZ=46.5,rowX=path(rowZ),dollNames=['青衣人偶','灰衣人偶','眼镜人偶','金发人偶','女仆人偶','蓝帽人偶'];
state.mystery??={seen:[],stage:0};
if(!Array.isArray(state.mystery.seen))state.mystery.seen=[];
const mystery=state.mystery;
const dollRow=dollDefs.map((look,i)=>{
 const x=rowX+(i-2.5)*1.27,a=avatar(look);position(a,x,rowZ);a.root.rotation.y=0;a.root.scale.setScalar(.88);
 const s=site('doll',dollNames[i],x,rowZ,{range:2.1,i,a});const collision={x,z:rowZ,w:.31,d:.31};walls.push(collision);s.collision=collision;return s;
});
const missing=dollRow[3];
function syncMystery(){
 const absent=mystery.stage>=2;missing.a.root.visible=!absent;
 missing.name=absent?'空着的位置':dollNames[3];
 const ix=walls.indexOf(missing.collision);if(absent&&ix>=0)walls.splice(ix,1);if(!absent&&ix<0)walls.push(missing.collision);
}
syncMystery();
function mysteryText(){return ['山顶有六个人偶。它们不会呼吸，也不会眨眼。逐个检查。','六个都检查过了。沿山路走远些，再回来数一遍。','数量不对了。返回山顶，检查原本金发人偶的位置。','记录完成：少了一个，但没有脚印。可以继续探索小镇。'][Math.min(3,mystery.stage)]}
function inspectDoll(s){
 if(s.i===3&&mystery.stage>=2){
  if(mystery.stage===2){mystery.stage=3;save()}
  panel('空位','地面没有脚印。你记得这里站着一个金发人偶。');line('怪谈记录 01：第六个影子');return;
 }
 if(!mystery.seen.includes(s.i)){mystery.seen.push(s.i);if(mystery.seen.length===6&&mystery.stage===0)mystery.stage=1;save()}
 panel(s.name,['衣领上没有一粒灰。','它的眼睛没有跟着你移动。','眼镜后面像画上去的眼睛。','金发下的脸始终朝着山路。','白色发饰像塑料做的。','帽檐下面没有任何表情。'][s.i]);
 line('已检查 '+mystery.seen.length+'/6');line(mysteryText());
}
function updateMystery(p){
 if(mystery.stage!==1)return;
 // Change only when the player has left the row well out of view.
 if(p.z<rowZ-15){mystery.stage=2;syncMystery();save();note('远处传来一声很轻的碰撞。')}
}

function save(){state.x=hero.root.position.x;state.z=hero.root.position.z;try{localStorage.setItem('flower-slope-v1',JSON.stringify(state));return true}catch{note('存储空间不足，进度尚未保存');return false}}
let timer;function note(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2300)}
function line(t){let p=document.createElement('p');p.textContent=t;$('body').append(p);return p}
function panel(t,msg){$('title').textContent=t;$('body').replaceChildren();if(msg)line(msg);if(!$('sheet').open)$('sheet').showModal();clearPad()}
function btn(t,fn,ok=true){let b=document.createElement('button');b.textContent=t;b.disabled=!ok;b.onclick=fn;$('body').append(b);return b}
function closePanel(){$('sheet').close()}$('close').onclick=closePanel;
const count=n=>state.items[n]||0;function add(n,d=1){state.items[n]=count(n)+d}function love(n,d=1){state.love[n]=(state.love[n]||0)+d}
function stamina(cost){if(state.energy<cost){note('有点累啦，坐长椅歇歇或吃点面包');return false}state.energy-=cost;return true}
function light(){let h=state.hour,n=h<5||h>=20,d=h>=16&&!n,col=n?'#353447':d?'#c89b91':'#b8d1ce';document.body.toggleAttribute('data-daylight',!n);scene.background=new T.Color(col);scene.fog=new T.FogExp2(col,n?.043:d?.024:.013);hemi.intensity=n?.82:d?1.03:1.22;sun.intensity=n?.32:d?.68:.95;sun.color.set(n?'#b8b3d0':d?'#ffd4a1':'#fff1d2');for(let l of lights){l.o.material.emissive.setHex(n||d?0xffce70:0);l.o.material.emissiveIntensity=.8;l.o.visible=l.lamp||((d||n)&&inside?.id!==l.house)}$('clock').textContent=(n?'☾':d?'◒':'☀')+'　'+String(h).padStart(2,'0')+':00　⌄'}
$('clock').onclick=()=>{panel('山间时刻');for(let [n,h] of [['清晨',7],['正午',12],['黄昏',18],['星夜',21]])btn(n,()=>{state.hour=h;light();save();closePanel()})};
function refresh(){let now=Date.now();for(let p of flowers){let hidden=(state.until[p.id]||0)>now;if(hidden===p.hidden)continue;p.hidden=hidden;for(let j=p.first;j<p.first+32;j++){let row=beds[p.k][j].slice();if(hidden)row[3]=.001;setInstance(flowerMeshes[p.k],j,row)}flowerMeshes[p.k].instanceMatrix.needsUpdate=true}for(let s of sites)if(s.o)s.o.visible=!(state.until[s.id]>now);decor.forEach((g,i)=>{const spot=furnishingSpots[furnishingSlot(i)];g.visible=!!spot;if(spot)g.position.set(-4+spot[1],.2,-33+spot[2])})}
function bag(){panel('随身布包','零钱 '+state.coins+' 円　·　体力 '+Math.floor(state.energy)+'/100');let items=Object.entries(state.items).filter(([,n])=>n>0);if(!items.length)line('布包空空的。山路两边可以采花，也能捡到松果。');for(let [n,q] of items){if(['蜂蜜面包','柚子汽水'].includes(n))btn(n+' ×'+q+'　吃一份',()=>{add(n,-1);state.energy=Math.min(100,state.energy+(n==='蜂蜜面包'?24:15));save();bag()},state.energy<100);else line(n+'　×'+q)}}$('bag').onclick=bag;
function buy(id,n,price){btn(n+'　'+price+' 円',()=>{state.coins-=price;add(n);save();shop(id);note('收到'+n)},state.coins>=price)}
function shop(id){panel({flower:'花乃屋',bread:'麦日和面包店',machine:'街角售货机'}[id],'零钱 '+state.coins+' 円');if(id==='machine')return buy(id,'柚子汽水',8);if(id==='bread'){buy(id,'蜂蜜面包',10);if(state.delivery)line('配送单：把封好的面包送给'+state.delivery+'。');else btn('领取面包配送单',()=>{state.delivery=names[state.runs%6];save();shop(id)});return}
 buy(id,'压花书签',12);if(!state.quest)btn('接下千穗的花束委托',()=>{state.quest=1;save();shop(id)});if(state.quest){line('包花台需要三种花，每种一枝。');btn('挑选花材，包花束',()=>wrap([]),flowerNames.filter(n=>count(n)).length>=3)}
 if(state.quest===1)btn('交付第一束花　+35 円',()=>{add('夏日花束',-1);state.coins+=35;state.quest=2;save();shop(id)},count('夏日花束')>0);
 if(state.quest===2)line('第二封委托：带一束花给山顶的画师铃。');if(state.quest===3)line('千穗把你的名字写进了花店的帮工名册。')}
function wrap(chosen){panel('包花台','已选：'+(chosen.join('、')||'挑第一枝吧'));for(let n of flowerNames.filter(n=>count(n)&&!chosen.includes(n)))btn(n,()=>{let next=chosen.concat(n);if(next.length<3)return wrap(next);if(!stamina(3))return;next.forEach(f=>add(f,-1));add('夏日花束');save();shop('flower');note('系上丝带，花束包好了')})}
function gift(id,back){panel('挑份礼物','好感 '+(state.love[id]||0));let opts=Object.keys(state.items).filter(n=>count(n)>0);if(!opts.length)line('先采枝花，或去街上的店里买份礼物吧。');opts.forEach(n=>btn(n+' ×'+count(n),()=>{add(n,-1);love(id,n==='夏日花束'?5:2);save();back();note('对方收下了'+n)}))}
function npc(s){let n=s.name;panel(n,jobs[s.i]+'　·　好感 '+(state.love[n]||0));btn('聊聊天',()=>{if(state.greet[n]!==state.day){state.greet[n]=state.day;love(n)}save();npc(s);line(quotes[s.i])});btn('送礼物',()=>gift(n,()=>npc(s)));if(state.delivery===n)btn('交付面包　+22 円',()=>{state.coins+=22;state.delivery='';state.runs++;love(n,2);save();npc(s)});
 if(s.i===2&&state.quest===2&&count('夏日花束'))btn('送上千穗托付的花束',()=>{add('夏日花束',-1);state.quest=3;state.coins+=50;love(n,5);save();npc(s)})}
function wardrobe(id){let look=state.looks[id]??={...defaults};panel('整理仪容');let options=[['发型','style',['短碎发','双丸子','披肩发','高发髻']],['衣服','wear',['茶园连衣裙','海盐旅行装','樱色浴衣','葡萄色便装']]];function update(){let a=id==='self'?hero:buddy;if(!a)return;let pos=a.root.position.clone(),r=a.root.rotation.y;scene.remove(a.root);let b=avatar(look);b.root.position.copy(pos);b.root.rotation.y=r;if(id==='self')hero=b;else buddy=b;save()}
 for(let [label,k,opts] of options){let l=document.createElement('label'),sel=document.createElement('select');l.textContent=label;opts.forEach((v,i)=>sel.add(new Option(v,i)));sel.value=look[k];sel.onchange=()=>{look[k]=Number(sel.value);update()};l.append(sel);$('body').append(l)}
 for(let [name,k] of [['发色','hair'],['瞳色','eye']]){let l=document.createElement('label'),input=document.createElement('input');input.type='color';input.value=look[k];l.textContent=name;input.onchange=()=>{look[k]=input.value;update()};l.append(input);$('body').append(l)}btn('照镜子',()=>{angle=(id==='self'?hero:buddy).root.rotation.y;zoom=.52;closePanel()})}
const furnishingNames=['陶瓶花束','木架夜灯','手织软垫'];
const furnishingSpots=[
 ['窗边',1.75,1.5],['书架旁',-.4,-1.2],['地毯旁',1.1,.15],['床尾',-1.7,1.7]
];
function furnishingSlot(i){
 const value=state.decor[i];
 return value===true?i:Number.isInteger(value)?value:-1;
}
function arrangeHome(){
 panel('摆放装饰');
 furnishingNames.forEach((name,i)=>btn(name,()=>{
  panel(name,'选一个摆放位置');
  furnishingSpots.forEach(([label],slot)=>btn(label,()=>{
   state.decor[i]=slot;refresh();save();arrangeHome();
  },!decor.some((_,j)=>j!==i&&furnishingSlot(j)===slot)));
  if(furnishingSlot(i)>=0)btn('收起来',()=>{state.decor[i]=false;refresh();save();arrangeHome()});
 }));
}
function home(){panel('风铃小屋','第 '+state.day+' 天');btn('睡到清晨并存档',()=>{state.energy=100;state.hour=7;state.day++;light();if(save())note('睡醒啦，进度已保存');closePanel()});btn('打开衣柜',()=>wardrobe('self'));btn('摆放装饰',arrangeHome);btn('保存当前进度',()=>{if(save())note('已存档');closePanel()})}
const hosted=parent!==window,offline={id:'local-guide',name:'小夏（本地向导）'},pending=new Map();
function host(type,extra={}){if(hosted)parent.postMessage({channel:'hanamizaka',type,...extra},'*')}
function companionName(){return roster.find(c=>c.id===state.bound)?.name||offline.name}
function free(x,z,ignore){return Math.abs(x)<31&&z<54.7&&z>-48&&!walls.some(w=>w!==ignore&&Math.abs(x-w.x)<w.w+.24&&Math.abs(z-w.z)<w.d+.24)}
function bind(id){if(buddy)scene.remove(buddy.root);state.bound=id;buddy=null;tracks=[];hold=false;if(id){buddy=avatar(state.looks[id]??={...defaults,style:0,wear:1});let p=hero.root.position;position(buddy,p.x,p.z);for(let [x,z] of [[.85,0],[-.85,0],[0,.8],[0,-.8]])if(free(p.x+x,p.z+z)){position(buddy,p.x+x,p.z+z);break}}save()}
addEventListener('message',e=>{if(e.source!==parent||e.data?.channel!=='hanamizaka-host')return;let d=e.data;if(d.type==='exit-request'){save();host('exit');return}if(d.type==='roster'){roster=d.list;if(state.bound&&roster.some(c=>c.id===state.bound)&&!buddy)bind(state.bound);if($('sheet').open&&$('title').textContent==='选择旅伴')choose()}if(d.type==='reply'){let fn=pending.get(d.rid);if(fn){pending.delete(d.rid);fn(d)}}});
function choose(){panel('选择旅伴',hosted?'与通讯录角色一起旅行。':'独立试玩可带上本地向导。小爱机内可选择通讯录 AI。');for(let c of [...roster,offline])btn((state.bound===c.id?'✓　':'')+c.name,()=>{bind(c.id);pal()});if(state.bound)btn('暂时独行',()=>{bind('');closePanel()})}
function companionFind(type){
 if(!buddy)return;
 const p=buddy.root.position;
 return sites.filter(s=>s.type===type&&!(state.until[s.id]>Date.now())&&Math.hypot(s.x-p.x,s.z-p.z)<3.5)
  .sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
}
function pal(){if(!buddy)return choose();panel(companionName(),'好感 '+(state.love[state.bound]||0));btn('一起说说话',chat);btn('送礼物',()=>gift(state.bound,pal));btn(hold?'继续同行':'在此等我',()=>{hold=!hold;closePanel();note(hold?'旅伴停下来等你':'一起走吧')});for(const [type,label] of [['pick','一起采花'],['catch','一起捕蝶'],['drop','一起拾物']]){
 const target=companionFind(type);
 btn(label,()=>{if(target){collect(target,true);closePanel()}},!!target);
 }btn('为旅伴换装',()=>wardrobe(state.bound));btn('更换旅伴',choose)}
$('pal').onclick=()=>{host('roster');if(!buddy||Math.hypot(hero.root.position.x-buddy.root.position.x,hero.root.position.z-buddy.root.position.z)<3)pal();else choose()};
function chat(){const id=state.bound;panel(companionName());let hist=state.history[id]||[];hist.slice(-4).forEach(m=>line((m.role==='user'?'我：':'旅伴：')+m.content));let input=document.createElement('input');input.placeholder='想和旅伴说什么？';input.maxLength=600;$('body').append(input);let send=btn('说给旅伴听',async()=>{let msg=input.value.trim();if(!msg)return;input.disabled=true;send.disabled=true;send.textContent='旅伴在想…';let response;
 if(id===offline.id)response={reply:'我陪你呀。'+($('area').textContent==='山顶花原'?'你看，风一吹，花就轻轻晃起来了。':'我们沿着小路走一会儿吧。')};
 else{const rid=Date.now()+'-'+Math.random();response=await new Promise(resolve=>{let timeout=setTimeout(()=>{pending.delete(rid);resolve({error:'旅伴回复超时，可重新发送。'})},45000);pending.set(rid,d=>{clearTimeout(timeout);resolve(d)});host('chat',{rid,id,msg,history:hist.slice(-8),place:$('area').textContent,hour:state.hour,available:['pick','catch','drop'].filter(type=>companionFind(type))})})}
 if(response.reply){state.history[id]=hist.concat({role:'user',content:msg},{role:'assistant',content:response.reply}).slice(-16);if(id===state.bound){if(response.action==='follow')hold=false;if(response.action==='wait')hold=true;if(['pick','catch','drop'].includes(response.action)){const target=companionFind(response.action);if(target)collect(target,true)}}save()}
 if(send.isConnected){if(response.error){line(response.error);send.disabled=false;input.disabled=false;send.textContent='重新发送'}else chat()}})}
function collect(s,partner=false){if(state.until[s.id]>Date.now())return;if(!stamina(partner?0:s.type==='catch'?4:2))return;state.until[s.id]=Date.now()+(s.type==='pick'?120000:180000);add(s.name);refresh();save();note((partner?'旅伴收集到了':'收到了')+s.name)}
function interact(s){if(!s)return journal();if(s.type==='doll')inspectDoll(s);else if(['pick','drop','catch'].includes(s.type))collect(s);else if(s.type==='npc')npc(s);else if(s.type==='pal')pal();else if(s.type==='bench'){sit=s;position(hero,s.x,s.z-.38);hero.root.rotation.y=0;note('坐下歇一会儿，推动摇杆起身')}else if(s.type==='home')home();else shop(s.type)}
function journal(){panel('调查手帐','左下摇杆移动，拖动画面转动镜头。沿山路下行，穿过鸟居就是花店。');line('怪谈：'+mysteryText());line('花店：'+['去花乃屋找千穗接委托','包一束三色花交给花店','送一束花给山顶的铃','已完成'][state.quest]+'\n面包配送：'+(state.delivery?'送给'+state.delivery:'到麦日和柜台接单'));line(names.map(n=>n+' '+(state.love[n]||0)).join('　'));if(localStorage.getItem('hanamizaka-photo'))btn('翻看最近的留影',()=>{panel('小镇相册');const img=new Image();img.src=localStorage.getItem('hanamizaka-photo');$('body').append(img)});btn('主角造型',()=>wardrobe('self'));btn('恢复行走视角',()=>{angle=0;zoom=1;closePanel()});btn('保存进度',()=>{if(save())note('已保存');closePanel()});if(hosted)btn('返回小爱机桌面',()=>{save();host('exit')})}
$('journal').onclick=journal;
function setPhoto(v){photo=v;$('hud').hidden=v;$('photo').hidden=!v;clearPad()}$('camera').onclick=()=>setPhoto(true);$('back').onclick=()=>setPhoto(false);$('snap').onclick=()=>{renderer.render(scene,cam);let url=canvas.toDataURL('image/png'),snapshot=canvas.toDataURL('image/jpeg',.8);panel('夏日留影');let img=new Image();img.src=url;$('body').append(img);let a=document.createElement('a');a.href=url;a.download='花见坂-'+Date.now()+'.png';a.textContent='保存照片';$('body').append(a);btn('存入小镇相册',()=>{try{localStorage.setItem('hanamizaka-photo',snapshot);note('已保存最近一张照片')}catch{note('照片存储空间不足')}})};
const keys=new Set();let joyX=0,joyZ=0,pointer=null,drag=null;
function clearPad(){joyX=joyZ=0;pointer=null;$('pad').firstChild.style.transform='';keys.clear()}
function steer(e){let r=$('pad').getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/31,dz=(e.clientY-r.top-r.height/2)/31,mag=Math.max(1,Math.hypot(dx,dz));joyX=dx/mag;joyZ=dz/mag;$('pad').firstChild.style.transform='translate('+joyX*25+'px,'+joyZ*25+'px)'}
$('pad').onpointerdown=e=>{pointer=e.pointerId;$('pad').setPointerCapture(pointer);steer(e)};$('pad').onpointermove=e=>{if(pointer===e.pointerId)steer(e)};$('pad').onlostpointercapture=clearPad;
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,start:e.clientX,sy:e.clientY};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag.x)*.011;zoom=Math.max(.46,Math.min(1.65,zoom+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY};
canvas.onpointerup=e=>{if(drag&&!photo&&buddy&&Math.hypot(e.clientX-drag.start,e.clientY-drag.sy)<7){const ray=new T.Raycaster();ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);if(ray.intersectObject(buddy.root,true).length&&hero.root.position.distanceTo(buddy.root.position)<3)pal()}drag=null};canvas.onpointercancel=()=>drag=null;
addEventListener('keydown',e=>{if($('sheet').open)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.key===' '&&!e.repeat)$('act').click()});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',clearPad);
$('act').onclick=()=>{if(sit){position(hero,sit.x,sit.z+.32);sit=null;return}if(nearest.length<=1)return interact(nearest[0]);panel('附近');nearest.forEach(s=>btn(s.name,()=>{closePanel();interact(s)}))};
function updateNearby(){let p=hero.root.position;nearest=sites.filter(s=>!(s.id&&state.until[s.id]>Date.now())&&(!['flower','bread','home'].includes(s.type)||inside?.id===s.type)&&Math.hypot(p.x-s.x,p.z-s.z)<(s.range||1.95));nearest.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));if(buddy&&p.distanceTo(buddy.root.position)<2.25)nearest.push({type:'pal',name:companionName()});$('act').textContent=sit?'起身':nearest.length>1?'附近互动':nearest[0]?.name||'手帐';$('energy').textContent='体力 '+Math.floor(state.energy)+'　·　'+state.coins+' 円'}
function walk(a,dx,dz){let p=a.root.position,x=p.x,z=p.z;if(free(x+dx,z))x+=dx;if(free(x,z+dz))z+=dz;position(a,x,z);if(Math.abs(dx)+Math.abs(dz)>.001)a.root.rotation.y=Math.atan2(dx,dz);return true}
function follow(dt){if(!buddy)return;let p=hero.root.position,b=buddy.root.position,last=tracks.at(-1);if(!last||Math.hypot(last.x-p.x,last.z-p.z)>.22)tracks.push({x:p.x,z:p.z});let moving=false;if(!hold&&tracks.length&&(tracks.length>4||b.distanceTo(p)>1.25)){let t=tracks[0],dx=t.x-b.x,dz=t.z-b.z,d=Math.hypot(dx,dz),v=Math.min(5*dt,d);if(d>.09){walk(buddy,dx*v/d,dz*v/d);moving=true}else tracks.shift()}pose(buddy,moving,dt)}
let elapsed=0,last=performance.now(),tick=-1;
function resize(){let w=innerWidth,h=innerHeight;renderer.setPixelRatio(1);const scale=Math.min(1,416/w,256/h);renderer.setSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),false);cam.aspect=w/h;cam.updateProjectionMatrix()}resize();addEventListener('resize',resize);
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.07,(now-last)/1000);last=now;if(document.hidden)return;elapsed+=dt;wind.value=elapsed;let p=hero.root.position;
 let dx=joyX+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),dz=joyZ+(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0),moving=!$('sheet').open&&!photo&&Math.hypot(dx,dz)>.08;
 if(moving){if(sit)position(hero,sit.x,sit.z+.32);sit=null;let v=4.9*dt/Math.max(1,Math.hypot(dx,dz));walk(hero,(dx*Math.cos(angle)+dz*Math.sin(angle))*v,(-dx*Math.sin(angle)+dz*Math.cos(angle))*v)}else if(sit)state.energy=Math.min(100,state.energy+dt*4);
 pose(hero,moving,dt,!!sit);follow(dt);updateMystery(p);npcs.forEach(resident=>stroll(resident,dt));
 let b=houses.find(b=>Math.abs(p.x-b.x)<2.85&&Math.abs(p.z-b.z)<2.5);if(b!==inside){inside=b;houses.forEach(h=>h.cover.forEach(m=>m.visible=h!==inside));light()}
 $('area').textContent=inside?.name||(p.z>32?'山顶花原':p.z>3?'风过鸟居':'花见坂商店街');
 wings.forEach((s,i)=>{s.o.position.set(s.x+.24*Math.cos(elapsed+i),height(s.z)+.85+.22*Math.sin(elapsed*2+i),s.z+.22*Math.sin(elapsed+i));s.w.forEach((w,j)=>w.rotation.z=Math.sin(elapsed*13+i)*(j?1:-1)*.85)});
 let radius=(inside?4.1:5.8)*zoom,dxCam=Math.sin(angle)*radius,dzCam=Math.cos(angle)*radius;
 let target=new T.Vector3(p.x+dxCam,p.y+(inside?5.1:2.3)*zoom+.68,p.z+dzCam);cam.position.lerp(target,elapsed<.1?1:1-Math.exp(-dt*9));cam.lookAt(p.x-Math.sin(angle)*1.25,p.y+1.1,p.z-Math.cos(angle)*1.25);
 if(Math.floor(elapsed*5)!==tick){tick=Math.floor(elapsed*5);updateNearby();if(tick%5===0)refresh();if(tick%25===0)save()}
 renderer.render(scene,cam)}
addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});refresh();light();if(state.bound===offline.id)bind(state.bound);host('roster');requestAnimationFrame(frame);
