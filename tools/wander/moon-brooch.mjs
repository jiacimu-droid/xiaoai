// The same design and scale ratio as the little object on the home display.
export const MOON_BROOCH=Object.freeze({major:.078,tube:.016,arc:Math.PI*1.48,turn:.75,stone:.041,stoneX:.027,stoneY:.012});
export function broochMesh(T){
 const q=MOON_BROOCH,root=new T.Group();root.name='WanderMoonBrooch';
 const metal=new T.MeshStandardMaterial({color:0x946e4d,metalness:.6,roughness:.31});
 const gem=new T.MeshStandardMaterial({color:0xf6dbad,roughness:.17,emissive:0xffbb62,emissiveIntensity:.17});
 const ring=new T.Mesh(new T.TorusGeometry(q.major,q.tube,10,24,q.arc),metal);
 ring.rotation.z=q.turn;root.add(ring);
 const stone=new T.Mesh(new T.SphereGeometry(q.stone*.5,12,8),gem);stone.position.set(q.stoneX,q.stoneY,.006);root.add(stone);
 return root;
}
export function bindMoonBrooch(T,root,config){
 if(config?.customAvatar||config?.url!=='models/player.glb'||(config.scale??1)!==1)return null;
 const chest=root.getObjectByName('spine_03'),body=root.getObjectByName('Body_cut');
 const shirt=root.getObjectByName('Wardrobe_Shirt'),uniform=root.getObjectByName('School_Uniform_cut');
 if(!chest?.isBone||body?.skeleton?.bones?.length!==216||!body.skeleton.bones.includes(chest)||
    !uniform?.isSkinnedMesh||!uniform.skeleton?.bones?.includes(chest))return null;
 root.updateMatrixWorld(true);
 const ray=new T.Raycaster(root.localToWorld(new T.Vector3(.081,1.137,.23)),
    new T.Vector3(0,0,-1).transformDirection(root.matrixWorld),.018,.20);
 function anchor(cloth){
  if(!cloth?.isSkinnedMesh||!cloth.skeleton?.bones?.includes(chest))return null;
  cloth.skeleton.update();
  const collision=ray.intersectObject(cloth,false)[0];
  if(!collision)return null;
  const front=root.getWorldQuaternion(new T.Quaternion());
  const pos=collision.point.clone().add(new T.Vector3(0,0,.009).applyQuaternion(front));
  return chest.worldToLocal(pos);
 }
 const anchors={uniform:anchor(uniform),casual:anchor(shirt)};
 if(!anchors.uniform)return null;
 const clip=broochMesh(T);clip.visible=false;clip.scale.setScalar(.255);
 clip.quaternion.copy(chest.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion())));
 chest.add(clip);
 let style='uniform',worn=false;
 function apply(){const at=anchors[style];clip.visible=worn&&!!at;if(at)clip.position.copy(at);}
 return {set(on){if(typeof on!=='boolean'||on&&!anchors[style])return false;worn=on;apply();return true;},
  supported:()=>!!anchors[style],current:()=>worn,
  style(id){style=id;apply();}
 };
}
