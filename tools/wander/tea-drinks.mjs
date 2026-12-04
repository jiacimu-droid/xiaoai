import {drinkCan,paintCan} from './vending-items.mjs';

const x=-44.30,z=-1.135;
// Place only on the real horizontal walnut tabletop, not its visual bounds
// (the same original mesh includes separate window/shelf pieces).
export function teaDrinks(T,root,plan){
 if(plan?.chunk!=='tea_room'||Math.hypot(plan.player.x+44.65,plan.player.z+2.39)>.025)return null;
 const tabletop=root.getObjectByName('Interior_batch_·_Warm_walnut');
 if(!tabletop?.isMesh)return null;
 tabletop.updateWorldMatrix(true,false);
 const down=new T.Vector3(0,-1,0),ray=new T.Raycaster();
 const hitAt=(px,pz)=>{
  ray.set(new T.Vector3(px,1.37,pz),down);
  return ray.intersectObject(tabletop,false)[0]?.point.y;
 };
 const floor=hitAt(x,z);
 if(!(Math.abs(floor-.692)<.015)||
  [[-.325,-.075],[.325,-.075],[-.325,.075],[.325,.075]].some(([dx,dz])=>!(Math.abs(hitAt(x+dx,z+dz)-floor)<.007)))return null;
 const tray=new T.Group();tray.name='WanderDrinksTray';root.add(tray);
 tray.position.set(x,floor+.0003,z);
 const wood=new T.MeshStandardMaterial({color:0x67402d,roughness:.65});
 const rim=new T.MeshStandardMaterial({color:0x986a44,roughness:.59});
 const box=(w,h,d,cx,y,cz,mat=wood)=>{
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(cx,y,cz);tray.add(o);return o;
 };
 box(.64,.011,.144,0,.0055,0);
 for(const i of [-1,1]){box(.64,.020,.008,0,.015,i*.066,rim);box(.009,.020,.132,i*.314,.015,0,rim);}
 const cans=[-.167,.167].map(dx=>{
  const c=drinkCan(T);c.group.position.set(dx,.011,0);tray.add(c.group);return c;
 });
 tray.visible=false;
 return {
  set(receipt){
   tray.visible=!!(receipt?.version===2&&receipt.picked===3&&receipt.table===true&&
     paintCan(cans[0],receipt.myDrink)&&paintCan(cans[1],receipt.friendDrink));
  },
  get visible(){return tray.visible;},
  aim(camera){camera.position.set(x-.34,1.66,z+.81);camera.lookAt(x,floor+.04,z-.105);},
 };
}
