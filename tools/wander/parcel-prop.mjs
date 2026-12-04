import {PARCEL_HANDLE_Y} from './parcel-grip.mjs';
// A small blue cloth parcel with a tied ribbon, and one reusable
// low wooden drop stand. These are additional quest props, not map geometry.
export function makeParcelProp(THREE,scene){
 const root=new THREE.Group(),parcel=new THREE.Group(),stand=new THREE.Group(),materials=[],geometries=[];
 function mat(color){const m=new THREE.MeshStandardMaterial({color,roughness:.82});materials.push(m);return m;}
 const blue=mat(0x4a647b),rim=mat(0x6786a1),linen=mat(0xf6cb86),wood=mat(0x6d4937),edge=mat(0xa0714d),label=mat(0xe6dfcd);
 function box(parent,w,h,d,x,y,z,m){
  const g=new THREE.BoxGeometry(w,h,d);geometries.push(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;
 }
 box(parcel,.26,.19,.20,0,.102,0,blue);
 box(parcel,.265,.045,.204,0,.174,0,rim);
 box(parcel,.040,.198,.204,0,.103,0,linen);
 box(parcel,.266,.198,.035,0,.103,0,linen);
 box(parcel,.083,.059,.007,.072,.136,.104,label).rotation.z=-.13;
 box(parcel,.035,.029,.05,.004,.199,0,linen);
 for(const x of [-.039,.039])box(parcel,.051,.022,.033,x,.204,0,linen).rotation.z=x<0?.42:-.42;
 const handleGeo=new THREE.TorusGeometry(.041,.007,7,16,Math.PI);
 geometries.push(handleGeo);
 const handle=new THREE.Mesh(handleGeo,linen);handle.position.y=PARCEL_HANDLE_Y-.048;parcel.add(handle);
 parcel.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 box(stand,.36,.045,.30,0,.275,0,edge);
 box(stand,.35,.037,.29,0,.253,0,wood);
 for(const x of [-.145,.145])for(const z of [-.116,.116])box(stand,.034,.244,.034,x,.122,z,wood);
 stand.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 root.visible=false;root.add(stand,parcel);scene.add(root);
 const handlePoint=new THREE.Vector3(),target=new THREE.Vector3(),from=new THREE.Vector3();
 let state=null,mode=null,blend=1;
 return {set(next){state=next;},update(snap,hand=()=>false,dt=0){
  const body=state?.role&&snap?.[state.role];
  let yaw=.21,key=null,carry=false;
  if(body&&[body.x,body.y,body.z,body.yaw].every(Number.isFinite)){
   const {x,y,z}=body;carry=true;key=state.role;yaw=body.yaw;
   if(hand(state.role,handlePoint))target.copy(handlePoint).y-=PARCEL_HANDLE_Y;
   else target.set(x+Math.cos(yaw)*.29-Math.sin(yaw)*.13,y+.72,z-Math.sin(yaw)*.29-Math.cos(yaw)*.13);
  }else if(state?.pos){
   const {x,y,z}=state.pos;key=[x,y,z].join();target.set(x,y+.30,z);
  }
  if(key===null){root.visible=false;mode=null;return;}
  if(key!==mode){
   from.copy(parcel.position);blend=mode!==null&&root.visible?0:1;mode=key;
  }
  blend=Math.min(1,blend+Math.max(0,dt)/.23);
  const ease=blend*blend*(3-2*blend);
  parcel.position.copy(from).lerp(target,ease);
  parcel.rotation.y=yaw;root.visible=true;
  const table=carry?state.source:state.pos;
  stand.visible=!!table;
  if(table){stand.position.set(table.x,table.y,table.z);stand.rotation.y=.21;}
 },dispose(){scene.remove(root);for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}};
}
