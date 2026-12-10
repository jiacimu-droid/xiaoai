import {knownRecord,RECORD_TRACKS} from './record-shop.mjs';

/** The same walnut-shop deck, scaled for its loan case at home. One source of geometry. */
export function buildRecordDeck(T){
 const group=new T.Group(),disc=new T.Group(),arm=new T.Group(),owned=[];
 group.name='RiverRecordDeck';group.add(disc,arm);
 const own=o=>(owned.push(o),o);
 const box=own(new T.BoxGeometry(1,1,1)),lathe=own(new T.CylinderGeometry(1,1,1,40));
 const groove=own(new T.TorusGeometry(1,.016,5,36));
 const material=(color,extra={})=>own(new T.MeshStandardMaterial({color,roughness:.68,...extra}));
 const dark=material(0x262f35),black=material(0x161d24),silver=material(0xb4b8ae,{metalness:.45}),paper=material(0xdccaa8);
 const label=material(0x64bfb5,{emissive:0x64bfb5,emissiveIntensity:.34});
 const part=(m,x,y,z,w,h,d,parent=group,geometry=box)=>{
  const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
 };
 part(dark,0,.05,0,1.02,.10,.62);
 part(silver,0,.094,0,.89,.031,.565);
 disc.position.set(-.12,.123,0);
 part(black,0,0,0,.245,.022,.245,disc,lathe);
 part(label,0,.012,0,.080,.004,.080,disc,lathe);
 part(silver,0,.020,0,.009,.024,.009,disc,lathe);
 part(paper,.061,.018,0,.024,.005,.010,disc);
 for(const r of [.126,.163,.196,.224])part(dark,0,.016,0,r,r,1,disc,groove).rotation.x=-Math.PI/2;
 arm.position.set(.324,.181,.10);
 part(silver,-.152,0,0,.31,.013,.014,arm);
 part(black,-.316,0,0,.041,.021,.036,arm);
 const pivot=part(dark,.324,.120,.10,.098,.052,.098,group,lathe);
 // Only the visible disc and the tonearm count; touching the cabinet
 // or the desk underneath it isn't a playback command.
 let ray,screen;
 function pick(camera,x,y){
  if(!group.visible||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return null;
  ray??=new T.Raycaster();screen??=new T.Vector2();
  group.updateWorldMatrix(true,true);
  ray.setFromCamera(screen.set(x,y),camera);
  let part=ray.intersectObject(group,true)[0]?.object;
  for(;part&&part!==group;part=part.parent){
   if(part===arm||part===pivot)return 'arm';
   if(part===disc)return 'disc';
  }
  return null;
 }
 let previousKey,previousBeat;
 return {
  group,pick,
  frame(clock,last,beat=false){
   const key=clock?.track??last;
   disc.rotation.y=-(clock?.elapsed??0)*Math.PI*2*33/60;
   arm.rotation.y=clock?.track?-.29+clock.fraction*.22:-1.16;
   if(previousKey!==key){
    previousKey=key;
    label.color.setHex(knownRecord(key)?RECORD_TRACKS[key].color:0x596e65);
    label.emissive.copy(label.color);
   }
   if(previousBeat!==beat){previousBeat=beat;label.emissiveIntensity=beat?.78:.34;}
  },
  dispose(){group.removeFromParent();owned.forEach(o=>o.dispose());owned.length=0;},
 };
}
