import {MEAL} from './home-meal.mjs';
import {inHome} from './home-room.mjs';

export function buildHomeMeal(T){
 const group=new T.Group(),dishes=new T.Group();
 group.name='HomeMeal';group.add(dishes);
 const box=new T.BoxGeometry(1,1,1),circle=new T.CylinderGeometry(.5,.48,1,28);
 const tri=new T.Shape();tri.moveTo(-.053,-.031);tri.lineTo(.053,-.031);tri.lineTo(.005,.06);tri.closePath();
 const wedge=new T.ExtrudeGeometry(tri,{depth:.038,bevelSegments:1,bevelThickness:.003,bevelSize:.005});
 const mats=[],m=(color)=>{const x=new T.MeshStandardMaterial({color,roughness:.72});mats.push(x);return x;};
 const cedar=m(0x977253),linen=m(0xaeb49a),ware=m(0xe7d8b7),rim=m(0x8daba1),
  rice=m(0xf8e9cc),nori=m(0x24483c),pink=m(0xe7a178),green=m(0x849751),toasted=m(0xcda576);
 const mesh=(p,mat,g,x,y,z,a,b,c)=>{
  const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;
 };
 const portions={},pose=new T.Object3D();
 for(const role of ['player','companion']){
  const q=MEAL.plates[role];
  const raise=role==='player'?.032:0;
  mesh(dishes,cedar,box,q.x,.883+raise/2,12.135,.37,.101+raise,.285);
  mesh(dishes,linen,box,q.x,.937+raise,12.135,.34,.012,.249);
  mesh(dishes,rim,circle,q.x,.944+raise,q.z+.046,.192,.018,.178);
  mesh(dishes,ware,circle,q.x,.955+raise,q.z+.046,.168,.019,.154);
  const portion=new T.Group();dishes.add(portion);portion.position.set(q.x,q.y+.009,q.z);
  portion.name=role==='player'?'OnigiriHalfPlayer':'OnigiriHalfCompanion';
  mesh(portion,rice,wedge,0,.014,-.005,1,1,1);
  mesh(portion,nori,box,0,-.003,-.007,.042,.038,.006);
  const marking=mesh(portion,pink,box,.029,.036,-.009,.021,.009,.009);
  const grains=[[-.027,.025,-.014,.3],[.021,.050,-.014,-.5],[.005,.036,-.014,.8],[-.010,.052,-.014,-.9],
    [.036,.019,-.014,-.4],[-.034,.015,-.014,.5],[.017,.021,-.015,-.17]];
  const sesame=new T.InstancedMesh(box,toasted,grains.length);
  sesame.name='SesameOnPortion';portion.add(sesame);
  pose.scale.set(.007,.003,.005);
  for(const [i,[x,y,z,r]] of grains.entries()){
   pose.position.set(x,y,z);pose.rotation.set(0,0,r);pose.updateMatrix();sesame.setMatrixAt(i,pose.matrix);
  }
  sesame.computeBoundingSphere();
  portions[role]={portion,marking,sesame};
 }
 let active=false;
 function set(record){
  active=['plated','eaten'].includes(record?.stage);
  dishes.visible=active;
  for(const [i,r] of ['player','companion'].entries()){
   const x=portions[r];x.portion.visible=active&&!((record?.bites??0)&(1<<i));
   x.marking.material=record?.choice==='kelp'?green:pink;
   x.sesame.visible=record?.garnish==='wrapped';
  }
 }
 set(null);
 return {group,parts:Object.fromEntries(Object.entries(portions).map(([r,p])=>[r,p.portion])),set,
  frame(player){group.visible=active&&inHome(player,.02);},
  dispose(){group.removeFromParent();for(const x of Object.values(portions))x.sesame.dispose();box.dispose();circle.dispose();wedge.dispose();mats.forEach(a=>a.dispose());}};
}
