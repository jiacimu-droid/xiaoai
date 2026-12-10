// An alternate fringe/side silhouette shaped on the original textured stock
// hair. Reapply after the mixer so authored walking motion remains intact.
export const PLAYER_HAIR_KEY='wander-player-hairstyle-v1';
export const PLAYER_HAIR_LABELS=Object.freeze({original:'原版短发',swept:'露额侧分',tucked:'挂耳短发'});
const sweep=[
 ['hair_bang_1_1',[[0,0,1,64],[1,0,0,-12]],.82],
 ['hair_bang_1_2',[[0,0,1,20]],1],
 ['hair_bang_2_1_R',[[0,0,1,38],[1,0,0,-14]],.82],
 ['hair_bang_2_1_L',[[0,0,1,25],[1,0,0,-10]],1],
 ['hair_side_1_1_R',[[1,0,0,23],[0,0,1,-9]],1],
 ['hair_side_1_2_R',[[1,0,0,8]],.73],
 ['hair_side_2_1_R',[[1,0,0,9]],1],
 ['hair_side_1_2_L',[],.83],
 ['hair_side_2_2_R',[],.82],
 ['hair_side_2_2_L',[],.87],
];
// Shape the side locks behind the ears, keeping the crown, back and hairline.
const tuck=[
 ['hair_bang_1_1',[[1,0,0,5],[0,0,1,8]],.96],
 ['hair_bang_2_1_L',[[1,0,0,8],[0,0,1,11]],.91],
 ['hair_bang_2_1_R',[[1,0,0,8],[0,0,1,-11]],.91],
 ['hair_side_1_1_L',[[1,0,0,39],[0,1,0,10]],.93],
 ['hair_side_1_1_R',[[1,0,0,39],[0,1,0,-10]],.93],
 ['hair_side_1_2_L',[[1,0,0,14]],.83],
 ['hair_side_1_2_R',[[1,0,0,14]],.83],
 ['hair_side_2_1_L',[[1,0,0,21],[0,1,0,8]],.95],
 ['hair_side_2_1_R',[[1,0,0,21],[0,1,0,-8]],.95],
 ['hair_side_2_2_L',[[1,0,0,10]],.87],
 ['hair_side_2_2_R',[[1,0,0,10]],.87],
];
export function bindPlayerHair(T,root,config){
 if(config.customAvatar||config.url!=='models/player.glb'||!T?.Quaternion||!T?.Vector3)return null;
 const hair=root.getObjectByName('Hair'),bones=new Set();
 hair?.traverse(o=>{if(o.isSkinnedMesh)for(const b of o.skeleton.bones)bones.add(b);});
 if(bones.size!==216)return null;
 root.updateMatrixWorld(true);
 const compile=spec=>{
 const plan=[];
 for(const [name,axes,shorten] of spec){
  const bone=root.getObjectByName(name);
  if(!bones.has(bone)||!bone?.isBone||!bone.parent?.getWorldQuaternion)return null;
  const basis=bone.parent.getWorldQuaternion(new T.Quaternion()).invert(),q=new T.Quaternion();
  for(const [x,y,z,angle] of axes){
   const axis=new T.Vector3(x,y,z).applyQuaternion(basis);
   q.premultiply(new T.Quaternion().setFromAxisAngle(axis,angle*Math.PI/180));
  }
  plan.push({bone,q,shorten,restoreQ:new T.Quaternion(),restoreY:1});
 }
 return plan;
 };
 const swept=compile(sweep);if(!swept)return null;
 const tucked=compile(tuck),styles={original:[],swept,...(tucked?{tucked}:{})};
 let plan=styles.original,applied=false;
 function clear(){
  if(!applied)return;
  for(const p of plan){p.bone.quaternion.copy(p.restoreQ);p.bone.scale.y=p.restoreY;}
  applied=false;
 }
 function apply(){
  if(!plan.length||applied)return;
  for(const p of plan){
   const {bone,q,shorten}=p;
   p.restoreQ.copy(bone.quaternion);p.restoreY=bone.scale.y;
   bone.quaternion.premultiply(q);bone.scale.y*=shorten;
  }
  applied=true;
 }
 return {clear,apply,options:()=>Object.keys(styles),select(id){
  if(!Object.hasOwn(styles,id))return false;
  clear();plan=styles[id];apply();return true;
 }};
}
