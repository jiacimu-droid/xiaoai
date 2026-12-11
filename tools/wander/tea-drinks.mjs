import {drinkCan,paintCan} from './vending-items.mjs';
import {drinkDisplay} from './street-stop.mjs';

const table={x:-44.30,z:-1.135,y:.692,w:.325,d:.075};
const cabinet={x:-44.17,z:-2.85,y:.71,w:.117,d:.075};
const rackName='Interior_batch_·_Warm_walnut';
export function teaDrinks(T,root,plan){
 if(plan?.chunk!=='tea_room'||Math.hypot(plan.player.x+44.65,plan.player.z+2.39)>.025)return null;
 const walnut=root.getObjectByName(rackName);
 if(!walnut?.isMesh)return null;
 root.updateWorldMatrix(true,true);
 const down=new T.Vector3(0,-1,0),ray=new T.Raycaster(),probe=new T.Vector3();
 const solid=[];
 root.traverse(o=>{if(o.isMesh)solid.push(o);});
 function clearFootprint(p,others){
  const heights=[];
  for(const dx of [-p.w,0,p.w])for(const dz of [-p.d,0,p.d]){
   ray.set(probe.set(p.x+dx,1.16,p.z+dz),down);
   const hit=ray.intersectObjects(others,false)[0];
   if(!hit||hit.object!==walnut||Math.abs(hit.point.y-p.y)>.008)return null;
   heights.push(hit.point.y);
  }
  return heights.every(y=>Math.abs(y-heights[4])<.003)?{...p,y:heights[4]}:null;
 }
 const top=clearFootprint(table,[walnut]);
 if(!top)return null;
 // At the cabinet, inspect the whole scene, not just the walnut support.
 // That rejects a vase, photo stand, or different furniture on the footprint.
 const shelf=clearFootprint(cabinet,solid);
 const slots=shelf?['table','cabinet']:['table'];
 const tray=new T.Group(),board=new T.Group();tray.name='WanderDrinksTray';board.name='WanderDrinksTrayBoard';tray.add(board);root.add(tray);
 const wood=new T.MeshStandardMaterial({color:0x67402d,roughness:.65});
 const rim=new T.MeshStandardMaterial({color:0x986a44,roughness:.59});
 const box=(w,h,d,cx,y,cz,mat=wood)=>{
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(cx,y,cz);board.add(o);return o;
 };
 box(.64,.011,.144,0,.0055,0);
 for(const i of [-1,1]){box(.64,.020,.008,0,.015,i*.066,rim);box(.009,.020,.132,i*.314,.015,0,rim);}
 const cans=[drinkCan(T),drinkCan(T)];
 for(const [i,c] of cans.entries()){c.group.name=i===0?'WanderTrayPlayer':'WanderTrayPartner';tray.add(c.group);}
 tray.visible=false;
 let active=null,shown=null,used=false,turn=null;
 function set(receipt){
  const next=drinkDisplay(receipt),point=next==='table'?top:next==='cabinet'?shelf:null;
  tray.visible=!!(point&&paintCan(cans[0],receipt.myDrink)&&paintCan(cans[1],receipt.friendDrink));
  if(!tray.visible){active=null;return;}
  used=receipt.playerDrank===true;
  const tab=cans[0].group.children.at(-1);if(tab){tab.rotation.x=used?-1.05:-Math.PI/2;tab.position.y=used?.152:.145;}
  active=next;
  if(shown===next)return;
  shown=next;
  tray.position.copy(root.worldToLocal(new T.Vector3(point.x,point.y+.0003,point.z)));
  const spread=next==='cabinet'?.0525:.167;
  board.scale.x=next==='cabinet'?.35:1;
  cans[0].group.position.set(-spread,.011,0);
  cans[1].group.position.set(spread,.011,0);
 }
 function take(mug){
  if(turn||used||active!=='table'||!tray.visible||!mug?.o?.visible)return null;
  const o=cans[0].group,basePosition=o.position.clone(),baseRotation=o.quaternion.clone();
  const at=mug.at.clone(),end=tray.worldToLocal(at.clone());
  const sealed={o,at,rimHeight:.144,basePosition:end.clone(),baseRotation:o.quaternion.clone()};
  const stage={
   sealed,
   ready(t){
    mug.o.visible=false;
    o.position.copy(basePosition).lerp(end,Math.max(0,Math.min(1,t)));
    o.updateWorldMatrix(false,true);
   },
   restore(){
    if(turn!==stage)return;
    turn=null;mug.o.visible=true;o.position.copy(basePosition);o.quaternion.copy(baseRotation);o.updateWorldMatrix(false,true);
   },
  };
  turn=stage;return stage;
 }
 return {
  set,slots,take,
  ownsUnopenedCan(object){
   if(turn||used||active!=='table'||!tray.visible)return false;
   for(let o=object;o&&o!==tray;o=o.parent)if(o===cans[0].group)return true;
   return false;
  },
  get readyToSip(){return active==='table'&&tray.visible&&!turn&&!used;},

  get visible(){return tray.visible;},
  get slot(){return active;},
  aim(camera){
   if(active==='cabinet'&&shelf){camera.position.set(shelf.x+.31,1.30,shelf.z+.83);camera.lookAt(shelf.x+.055,shelf.y+.074,shelf.z);}
   else{camera.position.set(top.x-.34,1.66,top.z+.81);camera.lookAt(top.x,top.y+.04,top.z-.105);}
  },
 };
}
