// Guides toward existing scene rules. It never grants rewards, moves an
// avatar, or claims that a character accepted an invitation.
import {lanternAt} from './puzzle.mjs';
import {LETTER} from './street-story.mjs';

// Only the reviewed gate departure gets a two-person shortcut. Both actors
// must be standing there, not routed from another activity or role selection.
export function openingPairDeparture(view,stage,story,nodes,hasRole){
 if(hasRole||stage!==2||story?.index!==1||!nodes.has(LETTER.playerClue)||!nodes.has(LETTER.partnerClue))return null;
 const at=(body,id)=>{
  const n=nodes.get(id);
  return n&&body?.node===id&&!body.moving&&body.target===null&&Math.hypot(body.x-n.x,body.z-n.z)<.40;
 };
 return at(view.player,LETTER.gate)&&LETTER.partnerGates.some(id=>at(view.companion,id))
  ?{player:LETTER.playerClue,companion:LETTER.partnerClue}:null;
}

export function firstWalk(view,stage,story,nodes){
 const {player,companion}=view;
 const walk=(role,node,title,place)=>{
  if(!nodes.has(node))return null;
  const moving=view[role].target===node;
  return {title,kind:moving?'travelling':'walk',role,node,place,
   hint:moving?(role==='player'?'正走向':'同伴正走向')+place+'。':null};
 };
 if(stage===0){
  const title='第一站 · 点亮两盏灯';
  if(!nodes.has('s5')||!nodes.has('n9'))return null;
  const lamp=body=>['s5','n9'].find(id=>lanternAt(body,id));
  const here=lamp(player),friend=lamp(companion);
  const mine=here||(friend==='s5'?'n9':'s5'),theirs=mine==='s5'?'n9':'s5';
  const step=here?walk('companion',theirs,title,theirs==='s5'?'西灯':'东灯'):
                 walk('player',mine,title,mine==='s5'?'西灯':'东灯');
  step.hint??=here?'你已经站好，让同伴去另一盏灯。':'两个人分站两盏灯，先走到标记处。';
  return step;
 }
 if(stage===1){
  const title='第二站 · 鸟居会合';
  const playerGate=['n12','s12','north_12'].find(id=>lanternAt(player,id));
  const peerGate=['n12','s12','north_12'].find(id=>lanternAt(companion,id));
  const step=playerGate?walk('companion',playerGate==='n12'?'s12':'n12',title,'鸟居另一侧'):
    walk('player',peerGate==='n12'?'s12':'n12',title,'鸟居');
  if(step)step.hint??=playerGate?'你到鸟居了，两人要站在不同的位置。':'两盏灯亮了，沿街到鸟居会合。';
  return step;
 }
 if(!story||story.index>=4)return null;
 const titles=['第三站 · 鸟居读信','第四站 · 找到夹页','第四站 · 找到夹页','最后一站 · 纪念册'];
 const title=titles[story.index];
 if(story.canAct)return {title,kind:'story',node:story.node,hint:story.label};
 if(story.index===3){
  // The two clue marks share a narrow path toward the gate. Send the
  // nearer-to-exit character out first rather than making the bodies jam.
  const entry=nodes.get(LETTER.entrance);
  if(entry&&(companion.x>=entry.x||LETTER.partnerGates.includes(companion.target))){
   const step=walk('companion',LETTER.partnerGates[0],title,'鸟居另一侧');
   if(step)step.hint??='夹页拼好了。巷子窄，让同伴先回鸟居。';
   if(step)return step;
  }
 }
 if(story.needsPartner){
  const step=walk('companion',story.partnerNode,title,story.index===2?'另一片夹页旁':'鸟居另一侧');
  if(step)step.hint??=story.label;
  return step;
 }
 const step=walk('player',story.node,title,story.index===3||story.index===0?'鸟居':'夹页所在的街尾');
 if(step)step.hint??=story.label;
 return step;
}

export function mountFirstWalkHud(doc){
 const $=id=>doc.getElementById(id);
 const el=(tag,id,content)=>{
  const node=doc.createElement(tag);if(id)node.id=id;if(content)node.textContent=content;return node;
 };
 const style=el('style',null,`
 #firstTitle{display:block;color:#e3d6b9;font-size:11px;font-weight:650;letter-spacing:.06em}
 .firstSteps{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:4px 0}
 .firstSteps button,#exploreNext{font-size:12px;padding:4px 8px}
 .firstSteps .firstGo{background:var(--gold);color:#30251d;font-weight:650}
 .firstSteps #firstLocal{background:transparent;border-color:#f1dfba6b}
 `);
 doc.head.append(style);
 const guide=el('div','firstGuide'), title=el('small','firstTitle'), row=el('div');
 const move=el('button','firstMove'), local=el('button','firstLocal','自己操作同伴');
 const explore=el('button','exploreNext','下一站玩什么'), story=$('storyAction'), goal=$('goal');
 row.className='firstSteps';move.className='firstGo';story.classList.add('firstGo');
 for(const item of [guide,move,local,explore])item.hidden=true;
 row.append(move,local,story);guide.append(title,row);goal.before(guide);goal.after(explore);
 const routes=$('routes');const label=el('p',null,'漫游路线 · 点地点会实际走过去');
 routes.prepend(label);
 for(const [id,name] of Object.entries({teaRoute:'去茶间坐坐',eastRoute:'东广场找街牌',arcadeRoute:'双人街机',
   metroRoute:'地铁西口找线索',mailRoute:'给未来写封信',stopRoute:'贩卖机换饮品'}))$(id).textContent=name;
 return {guide,title,move,local,explore};
}
