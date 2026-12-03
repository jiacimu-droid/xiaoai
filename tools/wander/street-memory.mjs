import {LETTER} from './street-story.mjs';

// Transient attribution is not part of the save. Only the actual game's
// settled chapter, in this session, can offer a role memory to its host.
export function createWanderMemory(session){
 let journey=null,settled=null;
 return {
  cancelAction(){journey=null;},
  clear(){journey=null;settled=null;},
  track({chapter,stage,role,node,action,receipt}){
   journey=stage===2&&chapter===3&&action==='gate'&&node===LETTER.partnerGates[0]
    &&typeof receipt==='string'&&/^[a-f0-9-]{36}$/.test(receipt)&&role
    ?{role,node,receipt,arrived:false}:null;
  },
  observe(e){
   if(journey&&e.type==='arrived'&&e.role==='companion'&&e.node===journey.node)journey.arrived=true;
  },
  settle({index,saved,view,role}){
   const j=journey;
   journey=null;
   if(!saved||index!==4||!j?.arrived||role!==j.role||view?.companion?.node!==j.node||
    view.companion.moving||view.companion.target!==null)return false;
   settled={type:'remember',event:'first-lantern',role,session,receipt:j.receipt};
   return true;
  },
  offer(role){return settled?.role===role?{...settled}:null;}
 };
}
