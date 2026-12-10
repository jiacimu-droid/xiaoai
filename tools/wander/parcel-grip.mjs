// Named wrist and middle knuckle on the two authored rigs and the imported
// Hashira rigs. Never attach to mesh bounds or change a custom rig's motion.
const grips=[
 ['handr','middle1r'],['hand_r','middle_01_r'],
 ['r_hand_1','r_fingerc_1'],['arm_right_wrist','arm_right_finger_3a'],
];
export const PARCEL_HANDLE_Y=.253;
const normalize=name=>name.toLowerCase().replace(/[^a-z0-9]/g,'');
function isDescendant(node,ancestor){
 for(let o=node?.parent;o;o=o.parent)if(o===ancestor)return true;
 return false;
}
export function bindParcelGrip(THREE,root){
 const joints=new Map();
 root.traverse(node=>{
  if(node.isBone){const name=normalize(node.name);joints.set(name,joints.has(name)?null:node);}
 });
 for(const [a,b] of grips){
  const wrist=joints.get(normalize(a)),knuckle=joints.get(normalize(b));
  if(!wrist||!knuckle||!isDescendant(knuckle,wrist))continue;
  const point=new THREE.Vector3(),tip=new THREE.Vector3(),side=new THREE.Vector3();
  return (target,bias=.022)=>{
   wrist.getWorldPosition(point);knuckle.getWorldPosition(tip);
   if(![point.x,point.y,point.z,tip.x,tip.y,tip.z].every(Number.isFinite)||point.distanceToSquared(tip)>.025)return false;
   // Halfway to the middle knuckle is the palm. Push the handle a little
   // towards the outer edge; it hangs beside the wrist rather than in cloth.
   side.set(point.x-root.position.x,0,point.z-root.position.z);
   if(side.lengthSq()>.001)side.setLength(bias);else side.set(0,0,0);
   target.copy(point).lerp(tip,.58).add(side);
   return true;
  };
 }
 return null;
}
