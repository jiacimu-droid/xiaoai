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
 box(stand,.36,.045,.30,0,.275,0,edge);
 box(stand,.35,.037,.29,0,.253,0,wood);
 for(const x of [-.145,.145])for(const z of [-.116,.116])box(stand,.034,.244,.034,x,.122,z,wood);
 root.visible=false;root.add(stand,parcel);scene.add(root);
 let state=null;
 return {set(next){state=next;},update(snap){
  const body=state?.role&&snap?.[state.role];
  if(body&&[body.x,body.y,body.z,body.yaw].every(Number.isFinite)){
   const {x,y,z,yaw}=body,side=.29,back=.13;
   root.position.set(x+Math.cos(yaw)*side-Math.sin(yaw)*back,y+.72,z-Math.sin(yaw)*side-Math.cos(yaw)*back);
   root.rotation.y=yaw;parcel.position.y=0;stand.visible=false;root.visible=true;
  }else if(state?.pos){
   const {x,y,z}=state.pos;root.position.set(x,y,z);root.rotation.y=.21;
   stand.visible=true;parcel.position.y=.30;root.visible=true;
  }else root.visible=false;
 },dispose(){scene.remove(root);for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}};
}
