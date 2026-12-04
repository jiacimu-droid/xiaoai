// Only offered when a player explicitly asks their existing
// companion to decide a station step on the already loaded real level.
// The last rendered movement frame may already be on the named node and
// have no queued target. Keep a valid invitation across that one frame.
function endingAt(body,point){
 return !!body&&!!point&&body.target===null&&body.node===point.id&&
   Math.hypot(body.x-point.x,body.z-point.z)<=.28&&Math.abs(body.y-point.y)<.33;
}
export function stationOpportunity(plan,view,state){
 if(!plan||!state?.near||!state?.ready||state.done||!view?.companion)return null;
 if(state.clues===3&&!state.exitPartner&&view.companion.target!==plan.exitPartner.id&&!endingAt(view.companion,plan.exitPartner)){
  return {phase:'reunite',expectedClues:3,node:plan.exitPartner.id,playerExit:plan.exitPlayer?.id,playerAtExit:!!state.exitPlayer||endingAt(view.player,plan.exitPlayer),label:'去西口外的同伴位，与玩家汇合'};
 }
 if(!(state.clues&2)&&!state.partnerAt&&view.companion.target!==plan.partner.id&&!endingAt(view.companion,plan.partner)){
  return {phase:'inspect',expectedClues:state.clues,node:plan.partner.id,label:'去站厅闸机旁，看看另一块指示牌'};
 }
 return null;
}
export function stationChoices(opportunity){
 if(!opportunity)return [];
 return [{id:'wait',label:'先在这里等一会儿'},{id:'follow',label:'先跟着玩家走'},
   {id:'street',label:opportunity.label,node:opportunity.node}];
}
export function sameStationChoice(previous,current){
 return !!previous&&!!current&&previous.phase===current.phase&&
   previous.expectedClues===current.expectedClues&&previous.node===current.node;
}

export function stationReplyFits(pending,view,opportunity,foreground=true){
 if(!foreground||!sameStationChoice(pending?.offer,opportunity))return false;
 const old=pending?.origin,pose=view?.player;
 if(!old||!pose)return false;
 // Walking toward the same verified rendezvous (or already stopped on it)
 // isn't walking away from the invitation. Changing route is different.
 const exit=pending.offer.playerExit;
 if(pending.offer.phase==='reunite'&&exit&&old.target===exit)
  return pose.target===exit||opportunity.playerAtExit;
 return Math.hypot(old.x-pose.x,old.z-pose.z)<=2.35;
}
