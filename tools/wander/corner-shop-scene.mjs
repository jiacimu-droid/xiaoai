import {SHOP as S,SHOP_CANOPY,inShop,readShop,cornerOrderMenu,CORNER_PACKING_VIEW,SHOP_ITEMS} from './corner-shop.mjs';
import {giftStyles} from './bedside-gift.mjs';
import {buildGiftLamp} from './bedside-gift-scene.mjs';
import {inHome} from './home-room.mjs';
export function buildCornerShop(T,giftReady=false){
 const group=new T.Group(),roof=new T.Group(),homeSnack=new T.Group(),stock=new T.Group();
 group.name='LampSideCornerShop';homeSnack.name='OnigiriOnHomeDesk';group.add(roof,stock);
 const box=new T.BoxGeometry(1,1,1),mats=[];
 const paperTriangle=new T.Shape();
 paperTriangle.moveTo(-.075,-.05);paperTriangle.lineTo(.075,-.05);paperTriangle.lineTo(.003,.083);paperTriangle.closePath();
 const triangular=new T.ExtrudeGeometry(paperTriangle,{depth:.047,bevelEnabled:true,bevelSegments:1,bevelThickness:.005,bevelSize:.004});
 const mat=(color,e={})=>{const m=new T.MeshStandardMaterial({color,roughness:.81,...e});mats.push(m);return m;};
 const timber=mat(0x9b7657),coffee=mat(0x49413a),cream=mat(0xe4d8bc),tan=mat(0xcdbd9f),
  sea=mat(0x496e63),jade=mat(0x62877c),copper=mat(0xad6a42),porcelain=mat(0xc2d3c2),
  rice=mat(0xffeccb),nori=mat(0x294c43),tuna=mat(0xe89f86),kelp=mat(0x8aaa75),
  glass=mat(0x9bcbc6,{transparent:true,opacity:.19,depthWrite:false,roughness:.26}),
  lit=mat(0xfce6ae,{emissive:0xffcc81,emissiveIntensity:.44});
 const canv=typeof document==='object'&&T.CanvasTexture?document.createElement('canvas'):null;
 let signTex=null;
 if(canv){canv.width=512;canv.height=104;const c=canv.getContext('2d');
  if(c){c.fillStyle='#efe7ce';c.fillRect(0,0,512,104);c.fillStyle='#547266';c.fillRect(0,79,512,13);
   c.fillStyle='#714c36';c.font='bold 47px sans-serif';c.textAlign='center';c.fillText('暖 灯 便 利 店',256,68);
   signTex=new T.CanvasTexture(canv);signTex.colorSpace=T.SRGBColorSpace;}
 }
 function part(m,x,y,z,sx,sy,sz,parent=group,geometry=box){
  const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);
  parent.add(o);return o;
 }
 const {west:w,east:e,south:s,north:n,doorWest:dw,doorEast:de,floor:y,wall:t}=S,mx=(w+e)/2,mz=(s+n)/2;
 const slab=(m,a,b,c,d,lo,hi,g=group)=>part(m,(a+b)/2,(lo+hi)/2,(c+d)/2,b-a,hi-lo,d-c,g);
 slab(coffee,w,e,s,n,y-.24,y-.04);slab(tan,w,e,s,n,y-.046,y);
 slab(tan,57.01,59.11,15.02,s+.12,y-.25,y);
 for(let k=0;k<12;k++)part(k%2===0?cream:tan,w+.20+k*.43,y+.002,mz,.414,.007,n-s-.08);
 slab(cream,w,e,n-t,n,y,2.64);slab(cream,w,w+t,s,n,y,2.64);slab(cream,e-t,e,s,n,y,2.64);
 for(const [a,b] of [[w,dw],[de,e]]){
  slab(cream,a,b,s,s+t,y,.69);slab(glass,a,b,s+.02,s+.066,.69,2.29);
  slab(sea,a,b,s,s+t,2.29,2.64);
  for(let x=a+.10;x<b;x+=.64)part(coffee,x,1.51,s,.036,1.61,.073);
  for(const h of [.69,1.16,2.29])part(timber,(a+b)/2,h,s,b-a,.038,.078);
 }
 slab(sea,dw,de,s,s+t,2.29,2.64);
 for(const x of [dw,de])part(coffee,x,1.25,s,.065,2.14,.11);
 const {back,front,width,y:canopyY,thickness}=SHOP_CANOPY;
 part(sea,mx,canopyY,s+(back-front)/2,e-w+width,thickness,back+front,roof);
 part(timber,mx,2.38,s-1.55,e-w+.15,.09,.075,roof);
 part(coffee,mx,2.69,mz,e-w+.18,.16,n-s+.18,roof);
 for(const z of [18.60,20.56])part(lit,mx,2.48,z,2.94,.051,.098);
 const sign=part(mat(0xffffff,signTex?{map:signTex}:{color:0xf0e5c5}),mx,2.37,s-1.54,2.8,.44,.040);
 sign.name='CornerShopSign';
 for(const b of [S.shelf,S.cold]){
  const [a,c,f,h]=b,side=b===S.shelf?timber:jade;
  for(const y of [.29,.62,.94,1.27]){
   slab(side,a,c,f,h,y,y+.06);
   for(let j=0;j<8;j++){
    const z=f+.12+j*(h-f-.25)/7;
    if(y===1.27&&Math.abs(z-(b===S.shelf?19.56:19.83))<.42)continue;
    part([kelp,tuna,porcelain,cream][j%4],(a+c)/2,y+.16,z,.19,.20,.149);
   }
  }
  for(const zz of [f+.05,h-.05])part(coffee,(a+c)/2,.80,zz,c-a,1.40,.095);
 }
 const [a,b,c,d]=S.counter;
 slab(sea,a,b,c,d,y,.87);
 slab(timber,a-.08,b+.08,c-.06,d+.05,.87,.951);
 part(coffee,58.63,1.042,21.04,.38,.182,.28);
 part(lit,58.63,1.13,20.902,.27,.085,.008);
 homeSnack.position.set(S.snack.x,S.snack.y,S.snack.z);
 const samples=(giftReady?giftStyles:[]).map((style,i)=>{
  const item=buildGiftLamp(T,style);item.group.position.set(57.07+i*.25,.950,21.128);group.add(item.group);
  return item;
 });
 function snack(container,x,y,z,taste){
  const roll=part(rice,x,y,z,1,1,1,container,triangular);
  part(nori,x,y-.013,z-.006,.053,.055,.008,container);
  part(taste==='kelp'?kelp:tuna,x+.031,y+.030,z-.007,.041,.016,.009,container);
  return roll;
 }
 function modelBoth(target,x,y,z){
  const k=new T.Group(),t=new T.Group();target.add(k,t);
  snack(k,x,y,z,'kelp');snack(t,x,y,z,'salmon');
  return {kelp:k,salmon:t};
 }
 const garnish=new T.Group();garnish.name='ToastedSesamePrep';homeSnack.add(garnish);
 const sesame=mat(0xd2b087);
 const grains=[[-.045,-.039],[-.017,-.044],[.017,-.040],[.039,-.031],[-.028,-.019],[.007,-.025]];
 const sesameBatch=new T.InstancedMesh(box,sesame,grains.length),grainPose=new T.Object3D();
 grainPose.scale.set(.009,.004,.004);
 grains.forEach(([x,z],i)=>{grainPose.position.set(x,.094,z);grainPose.rotation.y=x*27;grainPose.updateMatrix();sesameBatch.setMatrixAt(i,grainPose.matrix);});
 sesameBatch.computeBoundingSphere();garnish.add(sesameBatch);
 const looseNori=part(nori,.104,.014,-.03,.036,.006,.080,garnish);
 const labels=[];
 const shelfK=new T.Group(),shelfS=new T.Group();stock.add(shelfK,shelfS);
 for(const [bin,z,taste] of [[shelfK,18.72,'kelp'],[shelfS,19.42,'salmon']]){
  bin.position.set(56.22,1.058,z);bin.rotation.y=-Math.PI/2;snack(bin,0,0,0,taste);
  if(canv){
   const label=document.createElement('canvas');label.width=128;label.height=40;
   const c=label.getContext('2d');
   if(c){
    c.fillStyle=taste==='kelp'?'#486343':'#9f4d43';c.fillRect(0,0,128,40);
    c.fillStyle='#fff4df';c.font='bold 26px sans-serif';c.textAlign='center';
    c.fillText(taste==='kelp'?'昆布':'三文鱼',64,29);
    const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;labels.push(tex);
    // This tag is on the front edge of the existing shelf rather than a
    // floating UI marker. It shares the serving's real touch target.
    const tag=part(mat(0xffffff,{map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.18}),0,-.111,-.013,.237,.074,.008,bin);
    tag.rotation.y=Math.PI;
   }
  }
 }
 function pickSample(camera,x,y){
  if(!group.visible||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return null;
  ray??=new T.Raycaster();screen??=new T.Vector2();
  camera.updateMatrixWorld();
  stock.updateWorldMatrix(true,true);
  ray.setFromCamera(screen.set(x,y),camera);
  const hit=ray.intersectObjects([...shelfK.children,...shelfS.children],false)[0]?.object;
  return hit?.parent===shelfK?'kelp':hit?.parent===shelfS?'salmon':null;
 }
 const counter=modelBoth(stock,57.57,1.020,20.97),house=modelBoth(homeSnack,0,.062,0);
 // Two actual display bays. Leave the original customer samples in place.
 const bays=new T.Group();bays.name='CornerShopShiftBays';group.add(bays);
 const pantry=new T.Group(),fridge=new T.Group();bays.add(pantry,fridge);
 pantry.position.set(55.985,1.332,19.56);pantry.rotation.y=Math.PI/2;
 fridge.position.set(59.912,1.332,19.83);fridge.rotation.y=-Math.PI/2;
 const cartons=[['kelp',pantry],['salmon',fridge]].map(([taste,bin])=>{
  const edge=taste==='kelp'?kelp:tuna;
  part(edge,0,.026,0,.54,.041,.26,bin);
  for(const x of [-.257,.257])part(edge,x,.064,0,.023,.052,.25,bin);
  part(edge,0,.063,.122,.54,.051,.023,bin);
  if(canv){
   const label=document.createElement('canvas');label.width=128;label.height=32;
   const ctx=label.getContext('2d');
   if(ctx){
    ctx.fillStyle=taste==='kelp'?'#5c773c':'#b76b54';ctx.fillRect(0,0,128,32);
    ctx.fillStyle='#fff7df';ctx.font='bold 23px sans-serif';ctx.textAlign='center';
    ctx.fillText(taste==='kelp'?'昆布':'三文鱼',64,24);
    const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;labels.push(tex);
    part(mat(0xffffff,{map:tex}),0,.066,.135,.29,.078,.003,bin);
   }
  }
  const food=new T.Group();food.name=taste==='kelp'?'RestockedKelp':'RestockedSalmon';bin.add(food);
  const servings=[-.163,0,.163].map(x=>{
   const from=food.children.length;snack(food,x,.099,-.018,taste);
   const serving=food.children.slice(from);
   // These shelf bays face positive local Z. Reuse the original wrapper
   // and filling mark on the visible side, past the extruded rice face.
   serving[1].position.z=.037;serving[2].position.z=.038;
   return serving;
  });
  return {food,servings,positions:servings.map(meshes=>meshes.map(o=>[o.position.y,o.position.z]))};
 });
 let shift=null,order=null,packing=null,mask=0,ray,screen;
 function setPacking(flavor,value=0){
  const next=Object.hasOwn(CORNER_PACKING_VIEW,flavor)?flavor:null;
  const bits=Number.isInteger(value)&&value>=0&&value<8?value:0;
  if(packing===next&&mask===bits)return;
  packing=next;mask=bits;stockBays();
 }
 function packingLens(camera){
  const shot=CORNER_PACKING_VIEW[packing];
  if(!shot||!group.visible||!bays.visible)return false;
  camera.position.set(...shot.eye);camera.lookAt(...shot.aim);return true;
 }
 function pickServing(camera,x,y){
  if(!group.visible||!bays.visible||!packing||!Number.isFinite(x)||!Number.isFinite(y)||
     Math.abs(x)>1||Math.abs(y)>1)return null;
  const {food,servings}=cartons[packing==='kelp'?0:1];
  if(!food.visible)return null;
  ray??=new T.Raycaster();screen??=new T.Vector2();
  food.updateWorldMatrix(true,true);
  ray.setFromCamera(screen.set(x,y),camera);
  const hit=ray.intersectObjects(food.children,false)[0]?.object;
  const index=servings.findIndex(items=>items.includes(hit));
  return index<0?null:index;
 }
 function stockBays(){
  bays.visible=!!order?.work||shift?.stage==='sorting'||shift?.stage==='done';
  const counts=order?.work??cornerOrderMenu(order?.last);
  cartons.forEach(({food,servings,positions},i)=>{
   const preview=packing===(i===0?'kelp':'salmon');
   const n=preview?3:counts?(i===0?counts.kelp:counts.salmon):shift?.stock&(1<<i)?3:0;
   food.visible=n>0;
   servings.forEach((meshes,j)=>{
    const raised=preview&&(mask&(1<<j))!==0;
    meshes.forEach((o,k)=>{
     const [y,z]=positions[j][k];o.position.y=y+(raised?.055:0);o.position.z=z+(raised?.115:0);o.visible=j<n;
    });
   });
  });
 }
 function setShift(next){shift=next;stockBays();}
 function setOrder(next){order=next;stockBays();}
 stockBays();
 // The one purchased serving is represented by the shop's folded paper
 // bag. The handle origin sits on the real palm, not on a moving guess.
 let carryScene=null,carry=null,carryArc=null,carryMarks=null;
 const gripPoint=new T.Vector3();
 function buildCarry(){
  const bag=new T.Group();bag.name='CornerShopTakeaway';bag.visible=false;
  const kraft=mat(0xceaa76),folded=mat(0xb38959),tie=mat(0x64452f);
  const body=part(kraft,0,-.153,0,.20,.163,.112,bag);
  body.rotation.z=-.025;
  part(folded,0,-.221,0,.205,.026,.117,bag);
  part(folded,0,-.076,0,.206,.026,.117,bag);
  for(const x of [-.095,.095]){
   part(folded,x,-.152,0,.012,.144,.110,bag);
   part(kraft,x,-.150,.055,.008,.143,.006,bag);
  }
  carryArc=new T.TorusGeometry(.044,.0055,6,15,Math.PI);
  for(const side of [-1,1]){
   const handle=new T.Mesh(carryArc,tie);
   handle.scale.set(1.10,1.53,1);handle.position.set(0,-.071,side*.039);bag.add(handle);
  }
  const face=signTex?mat(0xfff2d7,{map:signTex}):cream;
  carryMarks={
   kelp:part(kelp,0,-.175,.059,.046,.014,.004,bag),
   salmon:part(tuna,0,-.175,.059,.046,.014,.004,bag),
  };
  const label=part(face,0,-.144,.058,.143,.031,.003,bag);
  label.rotation.z=-.04;
  carryScene.add(bag);return bag;
 }
 function frameCarry(player,grip){
  if(carry)carry.visible=false;
  if(!carryScene||record.stage!=='bag'||!Object.hasOwn(SHOP_ITEMS,record.choice)||
     ![player?.x,player?.y,player?.z,player?.yaw].every(Number.isFinite)||!grip?.(gripPoint)||
     ![gripPoint.x,gripPoint.y,gripPoint.z].every(Number.isFinite))return false;
  const height=gripPoint.y-player.y;
  if(height<.51||height>1.45||Math.hypot(gripPoint.x-player.x,gripPoint.z-player.z)>.76)return false;
  carry??=buildCarry();
  carryMarks.kelp.visible=record.choice==='kelp';carryMarks.salmon.visible=record.choice==='salmon';
  carry.position.copy(gripPoint);carry.rotation.y=player.yaw;carry.visible=true;
  return true;
 }
 let record=readShop(null);
 function set(next){
  record=next;
  if(next.stage!=='bag'&&carry)carry.visible=false;
  if(next.stage!=='home')homeSnack.visible=false;
  garnish.visible=record.choice==='kelp'&&!!record.garnish;looseNori.visible=record.garnish==='mixed';
  for(const type of ['kelp','salmon']){
   counter[type].visible=record.stage==='selected'&&record.choice===type;
   house[type].visible=record.stage==='home'&&record.choice===type;
  }
 }
 set(record);
 // Group the repeated shelf products and trim into a small number of draws.
 const instances=[];
 for(const parent of [group,roof]){
  const batches=new Map();
  for(const o of [...parent.children]){
   if(!o.isMesh||o.material.transparent)continue;
   const k=o.geometry.uuid+':'+o.material.uuid;
   if(!batches.has(k))batches.set(k,[]);batches.get(k).push(o);
  }
  for(const copies of batches.values())if(copies.length>1){
   const o=new T.InstancedMesh(copies[0].geometry,copies[0].material,copies.length);
   copies.forEach((mesh,i)=>{mesh.updateMatrix();o.setMatrixAt(i,mesh.matrix);mesh.removeFromParent();});
   o.computeBoundingSphere();instances.push(o);parent.add(o);
  }
 }
 return {group,homeSnack,set,setCarryScene:scene=>{carryScene=scene;},frameCarry,carryVisible:()=>carry?.visible===true,setShift,setOrder,setPacking,packingLens,pickServing,pickSample,frame(p){
   group.visible=p.x>36&&p.x<81&&p.z>-1&&p.z<40;
   roof.visible=!inShop(p,-.07);homeSnack.visible=record.stage==='home'&&inHome(p);
  },dispose(){group.removeFromParent();homeSnack.removeFromParent();carry?.removeFromParent();carryArc?.dispose();sesameBatch.dispose();samples.forEach(o=>o.dispose());instances.forEach(o=>o.dispose());box.dispose();triangular.dispose();signTex?.dispose();labels.forEach(t=>t.dispose());mats.forEach(m=>m.dispose());}};
}
