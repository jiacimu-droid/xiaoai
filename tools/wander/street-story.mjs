// Shared deterministic story. The host may decide where its own role goes, but
// only real map positions plus a player interaction advance the journal.
export const LETTER = Object.freeze({entrance:'newstreet_0',playerClue:'newstreet_24',partnerClue:'newstreet_22',gate:'n12',partnerGates:Object.freeze(['s12','north_12'])});
export const storyLabels=Object.freeze([
 '鸟居旁的旧纪念册夹着一张便签。靠近鸟居，读读它。',
 '沿新街走到尽头，找便签上提到的夹页。',
 '还有半张夹页。你在街尾，请同伴到街尾前的落脚点，一起拼合。',
 '把拼好的夹页带回鸟居，两个人到齐后，把今晚写进纪念册。',
 '「第一盏为你留的灯」已收入纪念册。今晚的街仍然可以自由散步。',
]);
const verbs=['读便签','拾起夹页','一起拼合','写入纪念册'];
export function createStreetStory(nodes, initial=0){
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const available=Object.values(LETTER).flat().every(id=>byId.has(id));
 let progress=Number.isInteger(initial)&&initial>=0&&initial<=4?initial:0;
 const at=(actor,id,r=.68)=>{
  const n=byId.get(id);
  return n&&actor&&!actor.moving&&actor.target===null&&Math.hypot(n.x-actor.x,n.z-actor.z)<r;
 };
 function inspect(view,lanternStage){
  if(!available||lanternStage!==2)return null;
  const p=view.player,c=view.companion,index=progress;
  const node=index===1||index===2?LETTER.playerClue:LETTER.gate;
  const playerReady=at(p,node);
  const partnerReady=index===2?at(c,LETTER.partnerClue):index===3?LETTER.partnerGates.some(id=>at(c,id)):true;
  return {index,node:index<4?node:null,verb:verbs[index]||null,label:storyLabels[index],canAct:index<4&&playerReady&&partnerReady,
   needsPartner:playerReady&&!partnerReady,partnerNode:index===2?LETTER.partnerClue:index===3?LETTER.partnerGates[0]:null};
 }
 return {inspect,advance(view,lanternStage){
   const state=inspect(view,lanternStage);
   if(!state?.canAct)return null;
   progress++;
   return inspect(view,lanternStage);
 },serialize:()=>({progress})};
}
