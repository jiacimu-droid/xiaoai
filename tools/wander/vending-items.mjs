import {drinkDisplay} from './street-stop.mjs';

// Authored travel-size cans in the measured retrieval bay of the Tokyo model.
// Keep the existing GLB and its shop art; old/alternate models fail closed.
const factory={oolong:[0x9f744a,0xead5ae],peach:[0xa04964,0xf4b2bc],yuzu:[0x63813c,0xd5e692]};
export function drinkCan(T,group=new T.Group()){
  // Bevels, shoulder, bottom lip, oval foil tab and separate wrap.
  const body=new T.Mesh(new T.LatheGeometry([
   [0,0],[.038,0],[.045,.006],[.047,.014],[.047,.121],[.044,.132],[.041,.141],[0,.141],
  ].map(([r,y])=>new T.Vector2(r,y)),28),new T.MeshStandardMaterial({color:0xc7bdb2,metalness:.49,roughness:.33}));
 group.add(body);
  const wrap=new T.Mesh(new T.CylinderGeometry(.0476,.0476,.102,28,1,true),
   new T.MeshStandardMaterial({roughness:.57,metalness:.12}));
  wrap.position.y=.069;group.add(wrap);
  const band=new T.Mesh(new T.CylinderGeometry(.048,.048,.028,28,1,true),
   new T.MeshStandardMaterial({roughness:.68}));
  band.position.y=.091;group.add(band);
  const lid=new T.Mesh(new T.TorusGeometry(.039,.002,6,22),body.material);
  lid.position.y=.142;lid.rotation.x=-Math.PI/2;group.add(lid);
  const tab=new T.Mesh(new T.TorusGeometry(.011,.0026,6,16),body.material);
  tab.position.set(0,.145,.006);tab.rotation.x=-Math.PI/2;tab.scale.x=.71;group.add(tab);
 return {group,wrap,band};
}
export function paintCan(can,id){
 if(typeof id!=='string'||!Object.hasOwn(factory,id))return false;
 const paint=factory[id];
 can.wrap.material.color.setHex(paint[0]);can.band.material.color.setHex(paint[1]);return true;
}
export function vendingItems(T,root,point){
 if(!point||Math.hypot(point.x-57.75,point.z-10.02)>.02)return null;
 const cabinet=root.getObjectByName('Box580');
 const glass=cabinet?.children.find(o=>o.isMesh&&o.material?.name==='Street_M_plastic_seethrough');
 if(!glass)return null;
 const size=new T.Box3().setFromObject(glass),center=size.getCenter(new T.Vector3());
 const span=size.getSize(new T.Vector3());
 if(Math.hypot(center.x-57.6686,center.y-.86535,center.z-10.2237)>.007||
    Math.abs(span.x-.636)>.007||Math.abs(span.y-.1842)>.007)return null;
 const items=new T.Group();items.name='WanderVendingPickup';root.add(items);
 const lip=new T.Mesh(new T.BoxGeometry(.526,.016,.146),new T.MeshStandardMaterial({color:0x282d37,roughness:.71}));
 lip.name='WanderPickupLip';lip.position.set(center.x,size.min.y+.014,10.384);
 lip.visible=false;items.add(lip);
 const make=(x)=>{
  const group=new T.Group();items.add(group);
  group.position.set(center.x+x,size.min.y+.022,10.423);
  const {wrap,band}=drinkCan(T,group);
  group.visible=false;
  return {group,wrap,band};
 };
 const slots=[make(-.155),make(.155)];
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 let order=null,elapsed=0,seen=0;
 return {
  set(receipt){
   const prev=order;order=receipt?.version===2?receipt:null;
   lip.visible=!!order&&order.picked!==3;
   if(!order){elapsed=0;seen=0;slots.forEach(({group})=>{group.visible=false;});return;}
   if(!prev||prev.myDrink!==order.myDrink||prev.friendDrink!==order.friendDrink){elapsed=0;seen=0;}
   for(let i=0;i<2;i++){
    const can=slots[i];
    can.group.visible=paintCan(can,i?order.friendDrink:order.myDrink)&&!(order.picked&(1<<i));
   }
  },
  frame(dt){
   if(!order)return;
   elapsed+=dt;
   for(let i=0;i<2;i++){
    const {group}=slots[i],fraction=Math.min(1,Math.max(0,(elapsed-i*.11)/.39));
    group.position.z=10.25+.173*fraction;
    group.rotation.y=(1-fraction)*(i?-.35:.49);
    if(fraction>=1)seen|=(1<<i);
   }
  },
  picks(){return seen;},
  pick(camera,rect,x,y){
   if(!rect.width||!rect.height||x<rect.left||y<rect.top||x>rect.right||y>rect.bottom)return null;
   pointer.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
   ray.setFromCamera(pointer,camera);
   let best=Infinity,index=-1;
   slots.forEach(({group},i)=>{
    if(!group.visible||!(seen&(1<<i)))return;
    const hit=ray.intersectObject(group,true)[0];
    if(hit&&hit.distance<best){best=hit.distance;index=i;}
   });
   return index===0?'player':index===1?'companion':null;
  },
  count(){return slots.filter(({group})=>group.visible).length;},
  aim(camera){camera.position.set(center.x+.12,1.05,11.08);camera.lookAt(center.x,.88,10.46);},
 };
}

// The two cans remain in the original paid receipt. This carrier is only
// their physical projection between the pickup bay and the tea furniture.
export function vendingCarry(T,scene){
 const palm=new T.Vector3(),ink=[null,null];
 let carrier=null,cans=[],picked=0,visible=0,receipt=null;
 function build(){
  const group=new T.Group();group.name='WanderVendingCarry';group.visible=false;
  const kraft=new T.MeshStandardMaterial({color:0xbf9e71,roughness:.87});
  const fold=new T.MeshStandardMaterial({color:0x725337,roughness:.71});
  const box=(x,y,z,w,h,d,mat)=>{
   const part=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
   part.position.set(x,y,z);group.add(part);
  };
  box(.020,-.206,0,.145,.033,.244,kraft);
  box(.029,-.149,0,.016,.108,.228,kraft);
  box(.029,-.09,0,.016,.021,.194,fold);
  for(const z of [-.078,.078])box(.029,-.043,z,.013,.083,.019,fold);
  box(.029,-.009,0,.018,.014,.176,fold);
  cans=[drinkCan(T),drinkCan(T)];
  cans.forEach(({group:can},i)=>{
   can.position.set(i===0?-.021:.082,-.189,i===0?-.061:.061);
   group.add(can);
  });
  scene.add(group);return group;
 }
 function set(value){
  receipt=value;
  picked=value?.version===2&&!drinkDisplay(value)&&Number.isInteger(value.picked)&&
    value.picked>0&&value.picked<=3?value.picked:0;
  visible=0;if(carrier)carrier.visible=false;
 }
 function frame(player,grip){
  visible=0;if(carrier)carrier.visible=false;
  if(!picked||!grip||![player?.x,player?.y,player?.z,player?.yaw].every(Number.isFinite)||
     !grip(palm)||![palm.x,palm.y,palm.z].every(Number.isFinite))return 0;
  if(palm.y-player.y<.51||palm.y-player.y>1.45||Math.hypot(palm.x-player.x,palm.z-player.z)>.76)return 0;
  carrier??=build();

  for(let i=0;i<2;i++){
   const can=cans[i],id=i?receipt.friendDrink:receipt.myDrink;
   if(ink[i]!==id)ink[i]=paintCan(can,id)?id:null;
   can.group.visible=!!ink[i]&&!!(picked&(1<<i));if(can.group.visible)visible++;
  }
  const tab=cans[0].group.children.at(-1),open=receipt.playerDrank===true;
  tab.rotation.x=open?-1.05:-Math.PI/2;tab.position.y=open?.152:.145;
  carrier.position.copy(palm);carrier.rotation.y=player.yaw;carrier.visible=visible>0;
  return visible;
 }
 function dispose(){
  if(!carrier)return;
  const geometries=new Set(),materials=new Set();
  carrier.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  carrier.removeFromParent();carrier=null;cans=[];ink.fill(null);picked=visible=0;
 }
 return {set,frame,dispose,count:()=>visible};
}
