import {BEDROOM as B,inBedroom} from './home-bedroom.mjs';
import {inHome} from './home-room.mjs';
import {cabinetCenter,drawerPose} from './bedroom-decor.mjs';
import {GIFT_STYLES,giftStyles} from './bedside-gift.mjs';
import {buildGiftLamp} from './bedside-gift-scene.mjs';
import {WINDOW,curtainShape,windowLight} from './bedroom-window.mjs';

export function buildBedroom(T){
 const group=new T.Group(),roof=new T.Group(),cabinet=new T.Group();
 group.name='RiverBedroom';roof.name='BedroomRoof';cabinet.name='MoveableBedsideCabinet';group.add(roof,cabinet);
 const box=new T.BoxGeometry(1,1,1),soft=new T.SphereGeometry(.5,16,8),mats=[];
 const mat=(color,e={})=>{const m=new T.MeshStandardMaterial({color,roughness:.82,...e});mats.push(m);return m;};
 const oak=mat(0x9a7354),walnut=mat(0x5a4135),larch=mat(0xc9a48d),white=mat(0xe4d8c6),
  indigo=mat(0x3f6373),sage=mat(0x7e9480),thread=mat(0xd5c4a0),rust=mat(0x9d5a50),
  roofColor=mat(0x48595c),fabric=mat(0xe6d5bb,{side:T.DoubleSide,emissive:0x675039,emissiveIntensity:.10}),
  pane=mat(0xb0cdde,{transparent:true,opacity:.12,depthWrite:false,roughness:.29,side:T.DoubleSide}),
  cord=mat(0xa27854),
  brass=mat(0xbc995d),leaf=mat(0x638b63),wool=mat(0x7a6a5e),paper=mat(0xf1d9af,{emissive:0xffcf8c,emissiveIntensity:.12});
 const paints=[oak,larch,mat(0xb69677)];
 function part(m,x,y,z,sx,sy,sz,parent=group,geometry=box){
  const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
 }
 const rectangle=(m,a,b,c,d,lo,hi,parent=group)=>part(m,(a+b)/2,(lo+hi)/2,(c+d)/2,b-a,hi-lo,d-c,parent);
 const {west:w,east:e,south:s,north:n,floor:y,wall:t}=B,mx=(w+e)/2,mz=(s+n)/2,ceiling=2.5;
 rectangle(walnut,w-.07,e+.07,s-.05,n+.05,y-.22,y-.014);
 for(let k=0;k<18;k++){
  const from=w+(e-w)*k/18,to=w+(e-w)*(k+1)/18;
  rectangle(paints[k%3],from+.001,to-.001,s,n,y-.013,y);
 }
 for(const x of [w+.21,e-.27])for(const z of [s+.30,n-.30])
  part(walnut,x,-.68,z,.27,1.23,.27);
 for(const z of [s,n-t]){
  rectangle(white,w,e,z,z+t,y,ceiling);
  part(walnut,mx,y+.56,z+t/2,e-w,.065,t+.028);
  part(oak,mx,y+.26,z+t/2,e-w,.48,t+.012);
 }
 rectangle(white,e-t,e,s,n,y,.94);
 rectangle(white,e-t,e,s,n,2.07,ceiling);
 rectangle(white,e-t,e,s,s+.72,.94,2.07);rectangle(white,e-t,e,n-.72,n,.94,2.07);
 const windowGroup=new T.Group();windowGroup.name='EastBedroomWindow';group.add(windowGroup);
 const paneMesh=part(pane,e-t*.29,1.505,mz,.011,1.108,WINDOW.right-WINDOW.left,windowGroup);
 paneMesh.name='TransparentBedroomPane';
 part(brass,e-.125,2.081,mz,.032,.026,WINDOW.right-WINDOW.left+.07,windowGroup);
 const panels=[],segments=36;
 for(const side of [1,-1]){
  const geo=new T.BufferGeometry(),points=new Float32Array((segments+1)*2*3),indices=[];
  for(let i=0;i<segments;i++){const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3);}
  const attr=new T.BufferAttribute(points,3);attr.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',attr);geo.setIndex(indices);
  const mesh=new T.Mesh(geo,fabric);mesh.name=side===1?'LinenCurtainLeft':'LinenCurtainRight';
  mesh.frustumCulled=false;windowGroup.add(mesh);
  const pull=part(cord,e-.185,1.49,mz,.036,.135,.034,windowGroup,soft);
  panels.push({side,geo,attr,pull});
 }
 const beam=new T.SpotLight(0xffe9c5,0,3.55,.67,.73,1.65);beam.name='BedroomWindowLight';
 beam.position.set(e-.17,1.73,mz);beam.target.position.set(e-3.25,.12,mz-.20);
 windowGroup.add(beam,beam.target);
 let lastOpening=-1;
 function windowFrame(opening,keyI,keyColor,inside){
  if(opening!==lastOpening){
   for(const {side,geo,attr,pull} of panels){
    for(let i=0;i<=segments;i++)for(let j=0;j<2;j++)attr.setXYZ(i*2+j,...curtainShape(opening,side,i/segments,j));
    attr.needsUpdate=true;geo.computeVertexNormals();
    const tip=curtainShape(opening,side,1,.47);
    pull.position.set(tip[0]-.018,tip[1],tip[2]-side*.033);
   }
   lastOpening=opening;
  }
  const lighting=windowLight(opening,keyI);
  pane.opacity=lighting.glassOpacity;
  beam.visible=inside;beam.intensity=inside?lighting.strength:0;
  if(keyColor?.isColor){beam.color.copy(keyColor);fabric.emissive.copy(keyColor).multiplyScalar(.19);}
 }

 for(let i=0;i<9;i++)part(walnut,e-t-.012,1.51,s+.72+i*(n-s-1.44)/8,.063,1.16,.025);
 for(const hy of [.94,1.32,1.70,2.08])part(walnut,e-t-.012,hy,mz,.063,.033,n-s-1.40);
 for(const z of [s+.06,n-.06])for(const x of [w+.06,e-.06])part(walnut,x,1.25,z,.16,2.50,.16);
 for(const sign of [-1,1]){
  const o=part(roofColor,mx,2.75,mz+sign*(n-s)*.27,e-w+.28,.13,(n-s)*.60,roof);
  o.rotation.x=sign*.20;
 }
 for(const [a,b,c,d] of [B.footSouth,B.footNorth]){
  const bx=(a+b)/2,bz=(c+d)/2,color=c===B.footSouth[2]?indigo:sage;
  rectangle(walnut,a,b,c,d,.22,.35);
  for(const x of [a+.13,b-.13])for(const z of [c+.11,d-.11])part(walnut,x,.14,z,.16,.21,.15);
  rectangle(white,a+.08,b-.07,c+.055,d-.055,.34,B.bedTop);
  part(oak,b-.035,.60,bz,.14,.64,d-c+.03);
  part(white,b-.32,B.bedTop+.052,bz,.47,.14,d-c-.26,group,soft);
  rectangle(color,a+.11,b-.62,c+.065,d-.065,B.bedTop-.008,B.bedTop+.025);
  for(const x of [a+.22,a+.29,b-.72])part(thread,x,B.bedTop+.027,bz,.014,.006,d-c-.14);
  for(const z of [c+.074,d-.074])part(color,bx-.22,B.bedTop-.046,z,b-a-.56,.13,.036);
 }
 part(wool,-37.42,y+.007,10.45,1.83,.012,1.17);
 for(const z of [9.94,10.96])part(thread,-37.42,y+.014,z,1.81,.005,.034);
 for(const x of [-38.27,-36.57])part(thread,x,y+.015,10.45,.038,.006,1.12);
 // A real chest with a drawer and a little paper lamp; one object, two legal positions.
 part(walnut,0,.208,0,.51,.24,.44,cabinet);part(oak,0,.552,0,.57,.065,.48,cabinet);
 for(const x of [-.194,.194])for(const z of [-.18,.18])part(walnut,x,.085,z,.08,.12,.083,cabinet);
 for(const z of [-.20,.20])part(walnut,.005,.432,z,.53,.16,.036,cabinet);
 part(walnut,.239,.433,0,.035,.164,.372,cabinet);
 part(larch,-.254,.23,0,.021,.16,.36,cabinet);part(brass,-.276,.23,0,.033,.030,.11,cabinet);
 const drawer=new T.Group();drawer.name='MovingWoodenDrawer';cabinet.add(drawer);
 part(larch,-.254,.420,0,.021,.154,.362,drawer);
 part(brass,-.276,.417,0,.033,.030,.11,drawer);
 part(oak,-.082,.343,0,.335,.022,.34,drawer);
 for(const z of [-.16,.16])part(larch,-.082,.376,z,.335,.057,.016,drawer);
 part(larch,.078,.376,0,.017,.057,.34,drawer);
 const vase=new T.Group();vase.name='CeladonKeepsake';cabinet.add(vase);
 const ceramic=mat(0x7da190,{roughness:.31,metalness:.04}),lip=mat(0xd6c39e,{roughness:.44});
 const pot=new T.LatheGeometry([[.027,0],[.036,.012],[.045,.042],[.043,.068],[.033,.084],
  [.021,.095],[.023,.106],[.015,.108],[.014,.098],[.022,.088],[.030,.068],[.028,.036],[0,.020]]
  .map(([r,h])=>new T.Vector2(r,h)),20);
 part(ceramic,0,0,0,1,1,1,vase,pot);
 part(lip,0,.014,0,.063,.010,.063,vase,soft);
 for(const [x,z] of [[-.018,.016],[.021,-.014],[-.027,-.010]])
  part(white,x,.059,z,.012,.010,.012,vase,soft);
 const originalLamp=new T.Group();
 originalLamp.name='OriginalPaperLamp';cabinet.add(originalLamp);
 part(walnut,0,.607,0,.20,.035,.18,originalLamp);part(paper,0,.746,0,.23,.25,.22,originalLamp,soft);
 for(const z of [-.098,.098])part(walnut,0,.748,z,.012,.26,.011,originalLamp);
 const gifts=new Map(giftStyles.map(style=>{
  const lamp=buildGiftLamp(T,style);lamp.group.visible=false;
  lamp.group.position.set(0,.5845,-.012);cabinet.add(lamp.group);
  return [style,lamp];
 }));
 // Batch repeated wood, floorboards and paper without changing geometry.
 // The cabinet is its own batch space, so moving it never rebuilds the room.
 const instances=[];
 for(const parent of [group,roof,cabinet,originalLamp]){
  const batches=new Map();
  for(const mesh of [...parent.children]){
   if(!mesh.isMesh)continue;
   const key=mesh.geometry.uuid+':'+mesh.material.uuid;
   if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);
  }
  for(const copies of batches.values()){
   if(copies.length<2)continue;
   const first=copies[0],b=new T.InstancedMesh(first.geometry,first.material,copies.length);
   copies.forEach((mesh,i)=>{mesh.updateMatrix();b.setMatrixAt(i,mesh.matrix);mesh.removeFromParent();});
   b.computeBoundingSphere();instances.push(b);parent.add(b);
  }
 }
 const glow=new T.PointLight(0xffcb91,.7,2.25,2);glow.position.set(-.07,.82,0);cabinet.add(glow);
 function setGift(record){
  const installed=record?.spot==='cabinet'&&gifts.has(record.style);
  originalLamp.visible=!installed;
  for(const [style,lamp] of gifts){
   lamp.group.visible=installed&&style===record.style;lamp.light(lamp.group.visible&&record.lit);
  }
  glow.color.setHex(installed?GIFT_STYLES[record.style].glow:0xffcb91);
  glow.intensity=installed?(record.lit?1.15:0):.7;
 }
 function set(slot){const c=cabinetCenter(slot);if(c)cabinet.position.set(c[0],0,c[1]);}
 set('south');
 return {group,set,setGift,frame(player,ornament=false,run=null,opening=0,tone={}){
  const p=drawerPose(ornament,run);
  drawer.position.x=-p.pull;vase.position.set(p.x,p.y,p.z);
  group.visible=player.x>-57&&player.x<-27&&player.z>-1&&player.z<27;
  roof.visible=!(inBedroom(player,.02)||inHome(player,.02));
  const inThisRoom=group.visible&&inBedroom(player,.02);
  glow.visible=inThisRoom&&glow.intensity>0;
  windowFrame(opening,tone.keyI,tone.key,inThisRoom);
 },lens(camera){
  const {x,z}=cabinet.position;camera.position.set(x-.90,1.08,z+.51);
  camera.lookAt(x-.096,.57,z+.053);
 },windowLens(camera){
  camera.position.set(WINDOW.east-1.16,1.57,WINDOW.middle-.36);
  camera.lookAt(WINDOW.east,1.48,WINDOW.middle);
 },dispose(){group.removeFromParent();for(const p of panels)p.geo.dispose();gifts.forEach(g=>g.dispose());glow.dispose();beam.dispose();instances.forEach(b=>b.dispose());box.dispose();soft.dispose();pot.dispose();mats.forEach(m=>m.dispose());}};
}
