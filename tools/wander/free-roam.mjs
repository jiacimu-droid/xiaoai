const landmarkIds = [
 ['s5','西边街灯'],['n9','东边街灯'],['s12','鸟居人行道'],
];
const maxWalkMeters = 55;

// These are named public landmarks, separate from the positions used to
// collect clues or trigger an indoor activity.
export function roamLandmarks(config){
 const nodes=new Set(config.layout.nodes.map(node=>node.id));
 const destinations=Array.isArray(config.layout.destinations)?config.layout.destinations:[];
 const places=[
  ...landmarkIds.map(([id,label])=>({id,label})),
  ...destinations,
  {id:config.appearance?.teaRoom?.street,label:'茶间外的街边'},
  {id:config.appearance?.metro?.entrance,label:'地铁西口外'},
  {id:config.appearance?.eastSquare?.entrance,label:'东广场入口'},
 ];
 const seen=new Set();
 return places.filter(place=>{
  if(!nodes.has(place?.id)||typeof place.label!=='string'||!place.label.trim()||
     place.label.length>16||seen.has(place.id))return false;
  seen.add(place.id);return true;
 });
}

export function roamOptions(landmarks,routeMeters){
 const nearby=landmarks.map(place=>({...place,meters:routeMeters('companion',place.id)}))
  .filter(place=>place.meters>=1&&place.meters<=maxWalkMeters)
  .sort((a,b)=>a.meters-b.meters).slice(0,3);
 return [
  {id:'wait',label:'留在原地歇一会儿'},
  {id:'follow',label:'跟上玩家，一起走'},
  ...nearby.map(({id,label,meters},index)=>({
   id:'roam'+index,node:id,place:label,label:'走到'+label+'（约'+Math.ceil(meters)+'米）',
  })),
 ];
}

export function roamReplyFits(origin,current){
 return !current.moving&&!current.target&&Math.hypot(origin.x-current.x,origin.y-current.y,origin.z-current.z)<.75;
}

export function enactRoamChoice(runtime,offered,actionId){
 const choice=offered.find(item=>item.id===actionId);
 if(!choice)return null;
 if(choice.node){
  const meters=runtime.routeMeters('companion',choice.node);
  if(!(meters>=1&&meters<=maxWalkMeters))return null;
  return runtime.command('companion',{type:'move',node:choice.node,requireClear:true})?choice:null;
 }
 return runtime.command('companion',{type:choice.id})?choice:null;
}
