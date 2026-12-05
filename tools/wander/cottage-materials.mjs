// Swatches in the original west-street storefront atlas. Use only the small
// unmarked areas; colors come from the house, not the shop signs or doors.
const atlasName='center-Street_M_storefront_traditional';
const samples=Object.freeze({
 floor:Object.freeze({x:63,y:930,w:345,h:45,turn:true,base:245,amplitude:.86}),
 wall:Object.freeze({x:721,y:292,w:157,h:97,turn:false,base:249,amplitude:.80})
});
const maxMap=128;
function atlasIn(root){
 let source=null;
 root?.traverse?.(node=>{
  if(source||!node.isMesh)return;
  for(const m of Array.isArray(node.material)?node.material:[node.material]){
   const tex=m?.map,im=tex?.image;
   if(m?.name==='Street_M_storefront_traditional'&&tex?.name===atlasName&&
      im?.width===1024&&im?.height===1024){source=im;return;}
  }
 });
 return source;
}
export function swatchValues(data,base,amplitude){
 const count=data.length/4;
 if(!count)return;
 const y=i=>.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
 let sum=0;
 for(let i=0;i<data.length;i+=4)sum+=y(i);
 const mean=sum/count;
 for(let i=0;i<data.length;i+=4){
  const v=Math.max(220,Math.min(255,Math.round(base+(y(i)-mean)*amplitude)));
  data[i]=data[i+1]=data[i+2]=v;
  data[i+3]=255;
 }
}
function fromAtlas(T,im,key,canvas){
 const s=samples[key];
 try{
  canvas.width=key==='floor'?64:maxMap;canvas.height=maxMap;
  const cx=canvas.getContext('2d',{willReadFrequently:true});
  if(!cx)return null;
  const {width:w,height:h}=canvas;
  if(s.turn){cx.translate(w,0);cx.rotate(Math.PI/2);}
  cx.drawImage(im,s.x,s.y,s.w,s.h,0,0,s.turn?h:w,s.turn?w:h);
  const pixels=cx.getImageData(0,0,w,h);swatchValues(pixels.data,s.base,s.amplitude);
  cx.putImageData(pixels,0,0);
  const t=new T.CanvasTexture(canvas);t.name='CottageFurniture:'+key;
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
  t.repeat.set(key==='floor'?1:1.45,key==='floor'?1.65:1.2);
  return t;
 }catch{return null;} // Older/incompatible assets retain the existing solid materials.
}
export function buildCottageFinish(T,sets,createCanvas=()=>globalThis.document?.createElement('canvas')){
 const textures=[];let resolved=false,closed=false;
 return {needsSource(p){
  return !resolved&&!closed&&!!p&&p.x>-50&&p.x<-28&&p.z>5&&p.z<21;
 },bindSource(root){
  if(resolved||closed)return false;
  resolved=true;const source=atlasIn(root);
  if(!source)return false;
  for(const key of Object.keys(samples)){
   const mats=new Set(sets.flatMap(set=>set?.[key]??[]));
   if(!mats.size)continue;
   const map=fromAtlas(T,source,key,createCanvas());if(!map)continue;
   textures.push(map);
   for(const m of mats){m.map=map;m.needsUpdate=true;}
  }
  return textures.length>0;
 },dispose(){
  if(closed)return;
  closed=true;for(const t of textures)t.dispose();textures.length=0;
 }};
}
