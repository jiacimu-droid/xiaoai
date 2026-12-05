import {GIFT_STYLES} from './bedside-gift.mjs';

// Small real tabletop fixture, kept within the footprint of the old bedside
// lamp. Both the display and the take-home object share this mesh and scale.
export function buildGiftLamp(T,style,scale=1){
 const group=new T.Group(),mats=[],geos=[];
 group.name='BedsideLamp_'+style;group.scale.setScalar(scale);
 const part=(geometry,color,y,properties={})=>{
  const material=new T.MeshStandardMaterial({color,roughness:.71,...properties});
  geos.push(geometry);mats.push(material);
  const mesh=new T.Mesh(geometry,material);mesh.position.y=y;group.add(mesh);return mesh;
 };
 const tone=GIFT_STYLES[style];
 part(new T.CylinderGeometry(.078,.087,.022,18),0x8c6748,.011,{metalness:.41});
 part(new T.CylinderGeometry(.019,.028,.027,14),0xa48050,.034,{metalness:.34});
 part(new T.CylinderGeometry(.012,.012,.134,12),0x715c48,.105,{metalness:.29});
 const profile=[[.101,0],[.107,.005],[.106,.019],[.098,.053],[.087,.100],[.078,.153],[.075,.159],[.071,.155],[.079,.116],[.092,.054],[.099,.012],[.099,0],[.101,0]];
 const shade=part(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24),tone.shade,.139,
  {side:T.DoubleSide,emissive:tone.glow,emissiveIntensity:0});
 part(new T.TorusGeometry(.104,.0025,5,24),0xa28162,.145).rotation.x=Math.PI/2;
 part(new T.TorusGeometry(.074,.0025,5,24),0xa28162,.295).rotation.x=Math.PI/2;
 const bulb=part(new T.SphereGeometry(.024,12,8),0xfff3d9,.177,{emissive:tone.glow,emissiveIntensity:0});
 return {group,light(on){
  shade.material.emissiveIntensity=on?.66:0;
  bulb.material.emissiveIntensity=on?1.25:0;
 },dispose(){group.removeFromParent();mats.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());}};
}
