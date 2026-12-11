import {inHomeLounge} from './home-bedroom.mjs';
import {HOME,inHome} from './home-room.mjs';
import {POSTCARDS} from './postcards.mjs';
import {PROGRAMME_FRAME_KIND} from './poster-programme.mjs';
import {SCOUT_FRAME_KIND} from './scout-frame.mjs';
import {WARDROBE_PHOTO_KIND} from './wardrobe-portrait.mjs';
import {LOOK_PHOTO_TITLES} from './wardrobe-looks.mjs';
import {photoRecord} from './street-photo.mjs';

// Shared with the physical prop; this is the front face of the actual frame.
export const HOME_FRAME_POINT=Object.freeze([-40.32,HOME.floor+1.18,HOME.north-HOME.wall-.075]);
export const HOME_WALL_PHOTO='wander-home-wall-photo-v1';
export const LOUNGE_PHOTO='wander-lounge-shelf-photo-v1';
export const LOUNGE_FRAME_POINT=Object.freeze([-37.72,1.763,17.104]);
export const LOUNGE_PHOTO_LENS=Object.freeze({
 eye:Object.freeze([-37.63,1.89,16.22]),aim:Object.freeze([-37.72,1.68,17.10]),
});
// In the clear space between the rug and desk, facing the wall, not from
// behind the player or a furnishing. This is the actual room camera pose.
export const WALL_PHOTO_LENS=Object.freeze({
 eye:Object.freeze([-40.48,1.46,11.25]),
 // Aim just below the frame so bottom touch controls do not cover the photo.
 aim:Object.freeze([-40.32,1.12,12.47]),
});
export const PHOTO_DISPLAY=Object.freeze({
 study:Object.freeze({key:HOME_WALL_PHOTO,lens:WALL_PHOTO_LENS}),
 lounge:Object.freeze({key:LOUNGE_PHOTO,lens:LOUNGE_PHOTO_LENS}),
});
export function atLoungePhoto(view){
 const p=view?.player;
 return !!p&&p.target===null&&!p.moving&&inHomeLounge(p)&&
  p.x>=-37.42&&p.x<=-35.81&&p.z>=16.27&&p.z<=16.87;
}
export const atPhotoDisplay=(view,site)=>site==='study'?atWallPhoto(view):site==='lounge'&&atLoungePhoto(view);
export const STREET_SNAPSHOT_KIND='street-snapshot';
const titles=Object.freeze({sofa:'客厅合影',river:'河畔合影',street:'街灯合影',[PROGRAMME_FRAME_KIND]:'午场节目单封面',[STREET_SNAPSHOT_KIND]:'街景随拍',[WARDROBE_PHOTO_KIND]:'换装留影',...LOOK_PHOTO_TITLES,[SCOUT_FRAME_KIND]:'小花的老街取景照',...Object.fromEntries(POSTCARDS.map(p=>[p.id,p.label]))});
export const wallPhotoTitle=kind=>titles[kind]??'合影';
export const wallPhotoURL=record=>'data:image/jpeg;base64,'+record.jpeg;

export function wallPhotoRecord(kind,entry){
 if(typeof kind!=='string'||!Object.hasOwn(titles,kind)||entry?.version!==1||typeof entry.jpeg!=='string')return null;
 const pic=photoRecord(wallPhotoURL(entry));
 return pic?{...pic,kind}:null;
}
export function readWallPhoto(raw){
 if(typeof raw!=='string'||raw.length>310000)return null;
 try{const parsed=JSON.parse(raw);return wallPhotoRecord(parsed?.kind,parsed);}catch{return null;}
}
export function atWallPhoto(view){
 const p=view?.player,q=HOME.points.lamp;
 return !!p&&p.target===null&&!p.moving&&inHome(p)&&Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.53;
}
// A choice from existing album pages, never a new shoot or an export.
export function wallPhotoChoices(sofa,river,street){
 return [['sofa',sofa],['river',river],['street',street]]
  .filter(([,record])=>!!record).map(([kind,record])=>({kind,record}));
}
export function chooseWallPhoto(...records){return wallPhotoChoices(...records)[0]??null;}
export function wallPhotoObjectURL(record){
 return URL.createObjectURL(new Blob([Uint8Array.from(atob(record.jpeg),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
}

export function buildWallPhoto(T,parent,illustration,at){
 const wide=.604,high=.354,geometry=new T.PlaneGeometry(1,1);
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.98});
 const face=new T.Mesh(geometry,material);
 face.name='CottageWallPortrait';
 face.position.set(...at);face.rotation.y=Math.PI;face.visible=false;parent.add(face);
 let closed=false;
 function replace(map){
  material.map?.dispose();material.map=map;material.needsUpdate=true;
  illustration.visible=!map;face.visible=!!map;
  if(map){
   const aspect=map.image.width/map.image.height;
   face.scale.set(Math.min(wide,high*aspect),Math.min(high,wide/aspect),1);
  }
 }
 function prepare(record){
  const safe=wallPhotoRecord(record?.kind,record);
  if(!safe||closed)return Promise.resolve(null);
  return new Promise(resolve=>{
   let finished=false,url=null;
   const timeout=setTimeout(()=>end(null),5000);
   function end(result){if(finished)return;finished=true;clearTimeout(timeout);if(url)URL.revokeObjectURL(url);resolve(result);}
   try{
    // Both Android hosts allow local blob images, not data: images.
    url=wallPhotoObjectURL(safe);
    new T.TextureLoader().load(url,map=>{
     const {width=0,height=0}=map.image??{};
     if(finished||closed||!width||!height||width>1600||height>1200||width/height<.65||width/height>3.2){
      map.dispose();end(null);return;
     }
     map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
     let fresh=true;
     end({apply(persist){
      if(!fresh)return false;
      if(closed){fresh=false;map.dispose();return false;}
      // Persist only after checking the real texture can still be installed.
      // A failed write leaves the existing texture untouched for the caller.
      persist?.();fresh=false;replace(map);return true;
     },discard(){if(fresh){fresh=false;map.dispose();}}});
    },undefined,()=>end(null));
   }catch{end(null);}
  });
 }
 let ray=null;
 function pick(camera,x,y){
  if(closed||!face.visible||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return false;
  for(let item=face;item;item=item.parent)if(item.visible===false)return false;
  face.updateWorldMatrix(true,false);
  camera.updateMatrixWorld();
  ray??=new T.Raycaster();
  ray.setFromCamera({x,y},camera);
  return ray.intersectObject(face,false).length>0;
 }
 return {prepare,pick,visible:()=>!closed&&face.visible,clear:()=>{if(!closed)replace(null);},
  dispose(){if(closed)return;closed=true;material.map?.dispose();material.dispose();geometry.dispose();face.removeFromParent();}};
}
