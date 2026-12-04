import {nearbyResident} from './residents.mjs';

export function mountResidents(doc,{plan,runtime,walk,notice,closeRoutes}){
 if(!plan?.length)return null;
 const group=doc.createElement('div'),deck=doc.querySelector('.routeButtons');
 const create=(label,parent)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;parent.append(b);return b;};
 const route=create('认识街坊',deck);
 group.className='routeButtons';group.hidden=true;group.setAttribute('aria-label','附近街坊');deck.after(group);
 let context=null;
 for(const person of plan){
  const route=create(person.name+' · '+person.area,group);route.dataset.residentRoute=person.id;
  route.onclick=()=>{
   if(!context?.visible||context.chapter!==4||doc.hidden)return;
   if(walk(person.meet.id)){closeRoutes();group.hidden=true;}
   else notice('现在走不到 '+person.name+' 身边，先挪到宽一点的地方。');
  };
 }
 const greet=create('向街坊打招呼',doc.querySelector('.chapterControls'));greet.id='greetResident';greet.hidden=true;
 route.id='residentRoute';
 route.onclick=()=>{if(context?.visible&&!doc.hidden&&context.chapter===4)group.hidden=!group.hidden;};
 greet.onclick=()=>{
  if(greet.hidden||!context?.visible||doc.hidden||context.chapter!==4)return;
  const r=nearbyResident(plan,runtime.snapshot().player,runtime.status().residents);
  if(r)notice(r.name+'：'+r.greeting);
 };
 return {refresh(frame){
  context=frame;route.hidden=frame.chapter!==4||!frame.visible;
  if(route.hidden||doc.querySelector('#routes').hidden)group.hidden=true;
  const r=frame.visible&&frame.chapter===4&&nearbyResident(plan,frame.view.player,frame.status.residents);
  greet.hidden=!r;
  if(r)greet.textContent='和'+r.name+'打招呼';
  doc.body.dataset.residents=(frame.status.residents??[]).join(',');
 }};
}
