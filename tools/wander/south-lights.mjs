export const SOUTH_LIGHT_SAVE = 'wander-south-lights-v1';
export const SOUTH_ORDER = Object.freeze([1,0,2]);
export const SOUTH_WIRING = Object.freeze([2,0,1]); // circuit key -> physically wired lantern
const slot = n => Number.isInteger(n)&&n>=0&&n<=2;
const validPoint = q => q&&[q.x,q.y,q.z].every(Number.isFinite);
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const southParked = (p,n) => validPoint(p)&&validPoint(n)&&p.node===n.id&&
  !p.moving&&p.target===null&&gap(p,n)<=.34&&Math.abs(p.y-n.y)<.16;
export function southPlan(config) {
 const look=config?.appearance?.southLights;
 if(!look||!config.layout?.chunks?.some(x=>x.id===look.chunk))return null;
 const nodes=new Map(config.layout.nodes?.map(p=>[p.id,p]));
 const left=nodes.get(look.lanternNode),right=nodes.get(look.circuitNode);
 if(!validPoint(left)||!validPoint(right)||left===right||gap(left,right)<1.40)return null;
 const xyz=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
 const entry=nodes.get(look.entry),returnPartner=nodes.get(look.returnPartner);
 const lamps=Array.isArray(look.lamps)&&look.lamps.length===3&&look.lamps.every(xyz)?look.lamps:[];
 const panels=Array.isArray(look.panels)&&look.panels.length===2&&look.panels.every(xyz)?look.panels:[];
 return {left,right,chunk:look.chunk,entry,returnPartner,lamps,panels};
}
export const SOUTH_FIXTURES=Object.freeze(['SouthControlPanel0','SouthControlPanel1','SouthLampGlass0','SouthLampGlass1','SouthLampGlass2']);
export function southReady(plan,view,{loaded,fixtures,unlocked}={}) {
 return !!plan&&!!unlocked&&loaded?.includes(plan.chunk)===true&&
 SOUTH_FIXTURES.every(x=>fixtures?.includes(x))&&
 southParked(view?.player,plan.left)&&southParked(view?.companion,plan.right)&&gap(view.player,view.companion)>=1.4;
}
export function readSouth(raw) {
 let v;
 try{v=typeof raw==='string'?JSON.parse(raw):raw;}catch{}
 return v?.version===1&&v.mask===7&&Number.isSafeInteger(v.rounds)&&v.rounds>0&&v.rounds<1000000?{version:1,mask:7,rounds:v.rounds}:{version:1,mask:0,rounds:0};
}
export function createSouthLights(isReady) {
 let mask=0,stage=0,turn=0,left=null,right=null,message=null,paused=false,saved=null;
 function snapshot(){return {mask,stage,turn,left,right,message,paused,done:stage===3};}
 function cancelPending(){
  if(stage===3)return;
  left=null;right=null;message=null;paused=true;turn++;
 }
 function readyAgain(){
  if(!isReady()||stage===3)return false;
  if(paused)paused=false;
  return true;
 }
 function press(from,index,atTurn=turn){
  if(!isReady()){if(!paused)cancelPending();return false;}
  if(paused||turn!==atTurn||!slot(index)||stage===3||message!==null)return false;
  if(from==='lantern'){if(left!==null)return false;left=index;}
  else if(from==='circuit'){if(right!==null)return false;right=index;}
  else return false;
  if(left!==null&&right!==null){
   if(left===SOUTH_ORDER[stage]&&SOUTH_WIRING[right]===left){mask|=1<<left;stage++;message='lit';}
   else message='retry';
  }
  return true;
 }
 function next(){
  if(!isReady()||paused||stage>=3||message===null)return false;
  message=null;left=right=null;turn++;
  return true;
 }
 function receipt(storage,last){
  if(!isReady()||stage!==3||mask!==7)return null;
  if(saved)return saved;
  const old=readSouth(last), record={version:1,mask:7,rounds:Math.min(999999,old.rounds+1)};
  storage.setItem(SOUTH_LIGHT_SAVE,JSON.stringify(record));saved=record;return record;
 }
 return {snapshot,press,next,receipt,cancelPending,readyAgain};
}
