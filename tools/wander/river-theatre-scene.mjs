import {THEATRE_POINTS} from './river-theatre.mjs';
import {inHome} from './home-room.mjs';

// The miniature remains entirely above the desk's blocked footprint.
export function buildRiverTheatre(T,room){
 const root=new T.Group(),stage=new T.Group(),boat=new T.Group(),shutters=[new T.Group(),new T.Group()];
 root.name='RiverPaperTheatre';room.add(root);
 boat.name='PaperBoat';shutters.forEach((s,i)=>{s.name='PaperShutter'+i;});
 stage.position.set(-41.78,1.64,12.33);root.add(stage);
 const box=new T.BoxGeometry(1,1,1),disc=new T.CylinderGeometry(.5,.5,1,32),
  hull=new T.CylinderGeometry(.43,.22,1,6),sail=new T.BufferGeometry();
 sail.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.36,0,0,0,.48,0],3));sail.computeVertexNormals();
 const mats=[];
 const mat=(color,emissive=0,extra={})=>{const a=new T.MeshStandardMaterial({color,emissive,roughness:.82,...extra});mats.push(a);return a;};
 const cedar=mat(0x855538),trim=mat(0x49392e),brass=mat(0xd0ad75),paper=mat(0xdcc091),
  wave=mat(0x70a5a3,0x416866),darkWater=mat(0x416670),ivory=mat(0xffe5ab,0x4f4120,{side:T.DoubleSide});
 const plate=[mat(0xc49353,0xeb7d2e),mat(0x619f9d,0x4ad5bb)];
 const place=(parent,m,x,y,z,a,b,c,geometry=box)=>{
  const mesh=new T.Mesh(geometry,m);mesh.position.set(x,y,z);mesh.scale.set(a,b,c);parent.add(mesh);return mesh;
 };
 place(stage,trim,0,0,.16,1.35,.93,.085);
 place(stage,darkWater,0,0,.105,1.20,.74,.04);
 place(stage,cedar,0,-.46,.005,1.40,.10,.33);place(stage,cedar,0,.46,.005,1.40,.10,.33);
 for(const x of [-.645,.645])place(stage,cedar,x,0,.005,.105,.92,.30);
 for(let i=0;i<4;i++){
  const w=place(stage,wave,(i%2?-1:1)*.24,-.30+i*.078,.064-i*.01,.57,.016,.017);
  w.rotation.z=(i%2?-1:1)*.09;
 }
 stage.add(boat);boat.position.set(-.33,-.30,-.003);
 const body=place(boat,brass,0,.04,0,.53,.10,.22,hull);body.rotation.y=Math.PI/2;
 place(boat,trim,.03,.22,0,.018,.33,.018);
 const canvas=place(boat,ivory,.03,.10,-.018,.58,.66,1,sail);canvas.rotation.y=.12;
 const pads=[];
 shutters.forEach((door,i)=>{
  const sign=i?1:-1,x=sign*.59;door.position.set(x,0,-.053);stage.add(door);
  place(door,trim,-sign*.29,0,0,.58,.79,.056);
  place(door,paper,-sign*.29,0,-.034,.49,.69,.016);
  for(const y of [-.30,-.15,0,.15,.30])place(door,cedar,-sign*.29,y,-.047,.51,.022,.014);
  place(door,brass,-sign*.48,0,-.063,.044,.060,.020);
  const p=Object.values(THEATRE_POINTS)[i];
  place(root,trim,p.x,p.y+.009,p.z,.63,.018,.63,disc);
  pads.push(place(root,plate[i],p.x,p.y+.030,p.z,.53,.027,.53,disc));
 });
 let amount=0,doorsOpen=0;
 return {frame(person,state,dt){
  root.visible=inHome(person);
  if(!root.visible){amount=doorsOpen=0;return;}
  const target=state.active&&state.mask===3?state.ratio:0;
  const rate=Math.min(1,Math.max(0,dt)*10);
  amount=state.complete?1:amount+(target-amount)*rate;
  const trim=state.mode==='wind';
  // Both pads expose the working sail immediately; the boat itself still
  // waits behind each gust until the player changes the sail.
  const opening=state.active&&state.mask===3?1:0;
  doorsOpen=trim?doorsOpen+(opening-doorsOpen)*rate:amount;
  shutters[0].rotation.y=1.42*doorsOpen;shutters[1].rotation.y=-1.42*doorsOpen;
  boat.position.x=-.34+.66*amount;boat.position.y=-.30+.10*Math.sin(Math.PI*amount);
  canvas.scale.y=trim&&state.sail==='low'?.36:.66;
  canvas.rotation.y=trim&&state.sail==='low'?.48:.12;
  boat.rotation.z=trim&&state.warning?-.22:.12*Math.sin(amount*7);
  pads.forEach((m,i)=>{
   const pressed=Boolean(state.mask&(1<<i));
   m.position.y=Object.values(THEATRE_POINTS)[i].y+(pressed?.015:.030);
   plate[i].emissiveIntensity=pressed?.42:.08;
  });
 },dispose(){root.removeFromParent();for(const g of [box,disc,hull,sail])g.dispose();mats.forEach(m=>m.dispose());}};
}
