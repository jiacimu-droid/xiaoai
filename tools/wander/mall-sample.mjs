import {mallCounter} from './mall.mjs';

// Samples share only the original stock geometry and immutable finishes. Neither
// a player's displayed items nor their saved lamp/book settings are touched.
export function counterSample(T,group,parcels,light,room,origin){
 const parts=id=>room?.getObjectByName('WanderDeskItem-'+id)?.children.filter(x=>x.isInstancedMesh);
 const lamp=parts('lantern'),book=parts('cookbook');
 const shade=lamp?.find(p=>p.material.emissive?.getHex()===0xffaa52);
 if(!origin||lamp?.length!==3||book?.length!==4||!shade||parcels.length!==10)return null;
 const samples=[...lamp,...book];
 if(samples.some(p=>!p.geometry?.isBufferGeometry||!p.visible||p.children.length||p.morphTexture))return null;
 const initial=light.position.clone(),color=light.color.clone(),reach=light.distance,output=light.intensity;
 let tray=null,cover=null,power=null;
 function show(){
  tray=new T.Group();tray.name='MallReadingTray';
  cover=shade.material.clone();
  for(const [pieces,x,z] of [[lamp,-69.81,23.235],[book,-69.65,22.81]]){
   const holder=new T.Group();
   holder.position.set(x,1.0225,z);holder.rotation.y=Math.PI/2;
   tray.add(holder);
   for(const stock of pieces){
    // Each instance matrix is local to the left slot, even when stored away.
    const sample=stock.clone(false);
    sample.position.set(-origin.x,-origin.y,-origin.z);
    if(stock===shade)sample.material=cover;
    holder.add(sample);
   }
  }
  group.add(tray);
 }
 function close(){
  if(power===null)return;
  power=null;group.remove(tray);
  for(const mesh of parcels)mesh.visible=true;
  light.position.copy(initial);light.color.copy(color);light.distance=reach;light.intensity=output;
 }
 function set(player,on){
  if(typeof on!=='boolean'||!group.visible||mallCounter(player)!=='home'){
   close();return false;
  }
  if(!tray)show();else if(!tray.parent)group.add(tray);
  for(const mesh of parcels)mesh.visible=false;
  power=on;cover.emissiveIntensity=on ? .68 : .035;
  if(on){
   light.position.set(-69.81,1.2075,23.235);light.color.setHex(0xffbf81);light.distance=1.5;light.intensity=1.2;
  }else{
   light.position.copy(initial);light.color.copy(color);light.distance=reach;light.intensity=output;
  }
  return true;
 }
 return {get power(){return power;},close,set,
  frame(player,normal){
   if(power!==null&&mallCounter(player)!=='home')close();
   light.intensity=power===true?1.2:normal;
  },
  focus(camera){
   camera.position.set(-68.95,1.584,23.065);
   camera.lookAt(-69.73,1.144,23.02);
  },
  dispose(){
   close();
   tray?.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
   cover?.dispose();tray=cover=null;
  },
 };
}
