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
  rice=m(0xf8e9cc),nori=m(0x24483c),pink=m(0xe7a178),green=m(0x849751),toasted=m(0xcda576),citrus=m(0xf5c873),scallion=m(0x427a42);
 const mesh=(p,mat,g,x,y,z,a,b,c)=>{
  const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;
 };
 const portions={},pose=new T.Object3D();
 for(const role of ['player','companion']){
  const q=MEAL.plates[role];
  const raise=role==='player'?.032:0;
  mesh(dishes,cedar,box,q.x,.883+raise/2,12.135,.37,.101+raise,.285);
  mesh(dishes,linen,box,q.x,.937+raise,12.135,.34,.012,.249);
  const plate=mesh(dishes,rim,circle,q.x,.944+raise,q.z+.046,.192,.018,.178);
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
  const topping=new T.Group();topping.name='YuzuAndChiveOnPortion';portion.add(topping);
  for(const [x,y,z,rz] of [[-.021,.020,-.015,.20],[.012,.030,-.015,-.24],[.009,.042,-.016,.22]])
   mesh(topping,citrus,box,x,y,z,.027,.0035,.006).rotation.z=rz;
  for(const [x,y,z,rz] of grains)
   mesh(topping,scallion,box,x,y,z-.006,.013,.003,.003).rotation.z=rz;
  portions[role]={portion,plate,marking,sesame,topping};
 }
 const ray=new T.Raycaster(),ndc=new T.Vector2();
 function pick(camera,x,y,empty=false){
  if(!group.visible||!dishes.visible||Math.abs(x)>1||Math.abs(y)>1||![x,y].every(Number.isFinite))return null;
  ray.setFromCamera(ndc.set(x,y),camera);
  let found=null,nearest=Infinity;
  for(const [role,{plate,portion}] of Object.entries(portions)){
   if(!portion.visible&&!empty)continue;
   const hit=ray.intersectObjects(empty?[plate]:[plate,portion],true).find(({object})=>{
    for(let n=object;n&&n!==dishes;n=n.parent)if(!n.visible)return false;
    return true;
   });
   if(hit&&hit.distance<nearest){nearest=hit.distance;found=role;}
  }
  return found;
 }
 let active=false;
 function set(record){
  active=['plated','eaten'].includes(record?.stage)&&record.cleared!==true;
  dishes.visible=active;
  for(const [i,r] of ['player','companion'].entries()){
   const x=portions[r];x.portion.visible=active&&!((record?.bites??0)&(1<<i));
   x.marking.material=record?.choice==='kelp'?green:pink;
   x.sesame.visible=record?.garnish==='wrapped';
   x.topping.visible=record?.garnish==='citrus';
  }
 }
 set(null);
 return {group,pick,hasDishes:()=>active,parts:Object.fromEntries(Object.entries(portions).map(([r,p])=>[r,p.portion])),set,
  frame(player){group.visible=active&&inHome(player,.02);},
  dispose(){group.removeFromParent();for(const x of Object.values(portions))x.sesame.dispose();box.dispose();circle.dispose();wedge.dispose();mats.forEach(a=>a.dispose());}};
}
