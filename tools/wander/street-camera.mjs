import {parsePhoto,photoRecord} from './street-photo.mjs';
import {createWalkSurface} from './world-core.mjs';
import {STREET_SNAPSHOT_KIND} from './home-wall-photo.mjs';

export const STREET_CAMERA_KEY='wander-street-camera-v1';
export const STREET_CAMERA_LIMIT=3;

// Optional local pin; coordinates tie it to the same version of the map.
function readPin(p){
 if(!p||typeof p.id!=='string'||!/^[-a-zA-Z0-9_]{1,64}$/.test(p.id))return null;
 if(![p.x,p.y,p.z].every(n=>Number.isFinite(n)&&Math.abs(n)<4096))return null;
 return {id:p.id,x:p.x,y:p.y,z:p.z};
}
export function streetPhotoPins(layout){
 // The album is mounted on startup, but there is no reason to index
 // the scene's collision data until the first shot/marked photo.
 let surface;
 const walking=()=>surface??=createWalkSurface(layout?.terrain);
 const nodes=new Map((layout?.nodes??[]).map(node=>[node.id,node]));
 const connected=new Set((layout?.edges??[]).flat());
 return {
  at(player){
   if(!player||player.moving||player.target!==null||![player.x,player.y,player.z].every(Number.isFinite))return null;
   const {allowed,clearLine}=walking();
   if(!allowed(player.x,player.z))return null;
   let best=null,distance=.85;
   for(const node of nodes.values()){
    if(!connected.has(node.id)||Math.abs(node.y-player.y)>.26)continue;
    const d=Math.hypot(node.x-player.x,node.z-player.z);
    if(d>=distance||!allowed(node.x,node.z)||!clearLine(player,node))continue;
    best=node;distance=d;
   }
   return readPin(best);
  },
  resolve(pin){
   const p=readPin(pin),n=p&&nodes.get(p.id);
   return n&&connected.has(n.id)&&walking().allowed(n.x,n.z)&&
    Math.hypot(n.x-p.x,n.y-p.y,n.z-p.z)<.05?n:null;
  },
 };
}

export function sameStreetFrame(a,b){
 if(!a||!b||a.jpeg!==b.jpeg)return false;
 const p=a.pin,q=b.pin;
 return !p&&!q||!!p&&!!q&&p.id===q.id&&p.x===q.x&&p.y===q.y&&p.z===q.z;
}

export function readStreetCamera(raw){
 if(raw===null)return [];
 if(typeof raw!=='string'||raw.length>901000)return null;
 try{
  const value=JSON.parse(raw);
  if(value?.version!==1||!Array.isArray(value.photos)||value.photos.length>STREET_CAMERA_LIMIT)return null;
  const photos=value.photos.map(p=>{
   const photo=parsePhoto(JSON.stringify({version:p?.version,jpeg:p?.jpeg})),pin=readPin(p?.pin);
   return photo&&pin?{...photo,pin}:photo;
  });
  return photos.every(Boolean)?photos:null;
 }catch{return null;}
}

export function storeStreetFrame(storage,url,location=null){
 const photo=photoRecord(url),current=readStreetCamera(storage.getItem(STREET_CAMERA_KEY));
 if(!photo||!current||current.length===STREET_CAMERA_LIMIT)return null;
 const pin=readPin(location);
 const photos=[pin?{...photo,pin}:photo,...current];
 storage.setItem(STREET_CAMERA_KEY,JSON.stringify({version:1,photos}));
 return photos;
}

export function removeStreetFrame(storage,shown,index){
 const current=readStreetCamera(storage.getItem(STREET_CAMERA_KEY));
 if(!current||!Array.isArray(shown)||shown.length!==current.length||
    !current.every((p,i)=>sameStreetFrame(p,shown[i]))||!Number.isInteger(index)||!current[index])return null;
 const photos=current.filter((_,i)=>i!==index);
 storage.setItem(STREET_CAMERA_KEY,JSON.stringify({version:1,photos}));
 return photos;
}

// Make these only when the photo album is refreshed, never in the render loop.
export function streetFrameChoices(photos,storage){
 return (photos??[]).map((record,i)=>({
  key:'street-snapshot-'+(i+1),kind:STREET_SNAPSHOT_KIND,label:'街景随拍 '+(i+1),record,
  available(){
   try{return readStreetCamera(storage.getItem(STREET_CAMERA_KEY))?.some(p=>sameStreetFrame(p,record))===true;}
   catch{return false;}
  },
 }));
}

export function mountStreetCamera(doc,{runtime,prepare,restore,isAllowed,layout,visit,storage=localStorage}){
 const el=(tag,parent,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;parent.append(e);return e;};
 const button=(parent,id,label)=>{const e=el('button',parent,label);e.id=id;e.type='button';return e;};
 const entry=button(doc.getElementById('potionMenu'),'streetCameraOpen','随手拍');entry.className='potionButton';
 const controls=el('section',doc.getElementById('chrome'));controls.id='streetCameraControls';controls.hidden=true;
 controls.setAttribute('aria-label','随手拍控制');
 const shutter=button(controls,'streetCameraShutter','拍下这一幕'),done=button(controls,'streetCameraDone','退出取景');
 const result=el('span',controls);result.setAttribute('role','status');
 const book=doc.getElementById('book');
 const album=el('details',doc.getElementById('bookStory'));album.id='streetCameraAlbum';
 const count=el('summary',album,'街景随拍');
 const image=el('img',album);image.hidden=true;image.alt='取自当时游戏画面的街景照片';image.style.cssText='display:block;max-width:100%;max-height:54dvh;margin:auto;object-fit:contain';
 const actions=el('div',album);
 const previous=button(actions,'streetCameraPrevious','上一张'),next=button(actions,'streetCameraNext','下一张');
 const revisit=button(actions,'streetCameraRevisit','走回拍摄地');
 const erase=button(actions,'streetCameraDelete','删除这张');
 const pins=streetPhotoPins(layout);
 const albumNote=el('p',album);albumNote.setAttribute('role','status');
 const css=el('style',doc.head);
 css.textContent='#streetCameraControls{position:absolute;z-index:4;inset:auto max(10px,var(--right)) max(10px,var(--bottom)) auto;display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;align-items:center;max-width:94vw;pointer-events:none}#streetCameraControls button{pointer-events:auto;min-height:44px;background:#282333eb;color:#fff8f0;border:1px solid #e6cfcf70}#streetCameraControls span:not(:empty){padding:6px 9px;background:#211d2ced;border-radius:6px;color:white}#streetCameraControls[hidden],#streetCameraAlbum img[hidden]{display:none}#streetCameraAlbum>div{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:5px;margin:6px 0}#streetCameraAlbum summary{cursor:pointer}';
 let photos=[],choices=[],index=0,confirm=false,active=false,epoch=0,busy=false,url=null;
 function clearImage(){image.hidden=true;image.removeAttribute('src');if(url!==null){URL.revokeObjectURL(url);url=null;}}
 function refreshAlbum(){
  try{photos=readStreetCamera(storage.getItem(STREET_CAMERA_KEY));}catch{photos=null;}
  choices=streetFrameChoices(photos,storage);
  index=Math.min(index,Math.max(0,(photos?.length??1)-1));
  count.textContent='街景随拍 · '+(photos?.length??'—')+'/'+STREET_CAMERA_LIMIT;
  clearImage();
  const current=album.open&&photos?.[index];
  previous.hidden=next.hidden=erase.hidden=!current;
  revisit.hidden=!current||!visit||!pins.resolve(current.pin);
  previous.disabled=index===0;next.disabled=index>=(photos?.length??0)-1;
  erase.textContent=confirm?'确认删除这张':'删除这张';
  if(!current){albumNote.textContent=photos?'从漫游菜单打开「随手拍」。':'相册暂时无法读取，原照片未改动。';return;}
  try{
   url=URL.createObjectURL(new Blob([Uint8Array.from(atob(current.jpeg),c=>c.charCodeAt(0))],{type:'image/jpeg'}));
   image.src=url;image.hidden=false;albumNote.textContent=(index+1)+' / '+photos.length+' · 仅保存在当前游戏';
  }catch{albumNote.textContent='这张暂时打不开，原照片未改动。';}
 }
 function step(by){confirm=false;index+=by;refreshAlbum();}
 previous.onclick=()=>step(-1);next.onclick=()=>step(1);
 revisit.onclick=()=>{
  if(!album.open||!book.open||doc.hidden||!photos?.[index])return;
  try{
   const saved=readStreetCamera(storage.getItem(STREET_CAMERA_KEY))?.[index];
   const point=sameStreetFrame(saved,photos[index])&&pins.resolve(saved.pin);
   if(!point){refreshAlbum();albumNote.textContent='这张照片的拍摄点不在当前地图，照片还在。';return;}
   if(visit?.(point)===true){book.close();return;}
   albumNote.textContent='这里暂时走不到拍摄点，照片还在。';
  }catch{albumNote.textContent='没能读取拍摄点，照片还在。';}
 };
 erase.onclick=()=>{
  if(!album.open||!book.open||doc.hidden||!photos?.[index])return;
  if(!confirm){confirm=true;erase.textContent='确认删除这张';return;}
  confirm=false;
  try{if(!removeStreetFrame(storage,photos,index))throw Error('stale album');refreshAlbum();}
  catch{refreshAlbum();albumNote.textContent='没能删除，请重新确认；原照片未改动。';}
 };
 album.addEventListener('toggle',()=>{confirm=false;refreshAlbum();});
 book.addEventListener('close',()=>{album.open=false;confirm=false;clearImage();});
 function exit(){
  if(!active)return;
  epoch++;active=false;controls.hidden=true;restore();
 }
 done.onclick=exit;
 entry.onclick=()=>{
  if(active||busy||!isAllowed())return;
  prepare();active=true;controls.hidden=false;result.textContent='拖动镜头，取景后再拍';
  shutter.focus({preventScroll:true});
 };
 shutter.onclick=async()=>{
  if(!active||busy||!isAllowed())return;
  try{
   const current=readStreetCamera(storage.getItem(STREET_CAMERA_KEY));
   if(!current){result.textContent='相册暂时无法读取，未改动照片';return;}
   if(current.length===STREET_CAMERA_LIMIT){result.textContent='相册已满，到纪念册删一张再拍';return;}
  }catch{result.textContent='相册暂时无法读取，未改动照片';return;}
  const own=epoch;busy=true;shutter.disabled=true;result.textContent='正在冲印…';
  try{
   const pin=pins.at(runtime.snapshot().player);
   const shot=await runtime.captureLivePhoto();
   if(own!==epoch||!active||!isAllowed())return;
   if(!storeStreetFrame(storage,shot?.url,pin))throw Error('capture not saved');
   result.textContent='已存到纪念册 · 街景随拍';index=0;refreshAlbum();
  }catch{if(own===epoch&&active)result.textContent='这张没有存下来，原照片未改动';}
  finally{busy=false;shutter.disabled=false;}
 };
 doc.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();exit();}});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)exit();});
 doc.defaultView.addEventListener('pagehide',()=>{exit();clearImage();});
 refreshAlbum();
 return {exit,photoChoices:()=>choices,refresh(allowed){entry.disabled=!allowed;if(!allowed&&active)exit();}};
}
