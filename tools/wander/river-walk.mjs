import {MALL} from './mall.mjs';
import {RIVER_BENCH} from './river-bench.mjs';
import {createWalkSurface} from './world-core.mjs';
import {attachAuthoredStreetscape,inRiverScenery,inStreetVerge,RIVER_LIGHT_Z,riverBankEmitters} from './authored-streetscape.mjs';
export {riverLamps} from './authored-streetscape.mjs';

const height=.05;
// The landing overlaps the real west tea-street survey by half a metre.
const slabs=[
 [-47.48,-44.48,7.25,13.25],
 [-51,-42,13.25,32],
 [-51,-39,32,42.5],
];
const barrier=[-51,-39,41.95,42.5];

const points=[
 ['river_entrance',-45.98,7.55],['river_landing',-45.98,12],
 ['river_path_1',-46.7,16],['river_path_2',-46.7,23],
 ['river_path_3',-46.7,30],['river_turn',-46.7,34],
 ['river_view',-42,36],['river_near_gate',-44,40.5],
 ['river_west_1',-49.1,17],['river_west_2',-49.1,23],
 ['river_west_3',-49.1,30],['river_west_4',-49.1,35],
];
const edges=[
 ['tea_street','river_entrance'],['river_entrance','river_landing'],['river_landing','river_path_1'],
 ['river_path_1','river_path_2'],['river_path_2','river_path_3'],['river_path_3','river_turn'],
 ['river_turn','river_view'],['river_view','river_near_gate'],
 ['river_path_1','river_west_1'],['river_path_2','river_west_2'],['river_path_3','river_west_3'],
 ['river_west_1','river_west_2'],['river_west_2','river_west_3'],['river_west_3','river_west_4'],
 ['river_west_4','river_turn'],
];


export function riverLayout(layout){
 if(layout.riverWalk)return layout;
 const entry=layout.nodes.find(n=>n.id==='tea_street');
 if(!entry||Math.hypot(entry.x+45.98,entry.y-height,entry.z-6.87)>.06||
    !layout.chunks.some(c=>c.id==='tea_outside')||
    layout.nodes.some(n=>points.some(([id])=>id===n.id)))return layout;
 if(!createWalkSurface(layout.terrain).clearLine(entry,{x:-45.98,z:7.55}))return layout;
 // Joined floor rectangles are represented by one flat, sampled rectangle union.
 // Real slabs and navigation use the same footprints and fence position.
 const x=-51.25,z=7,step=.25,width=51,depth=145;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const px=x+(i%width)*step,pz=z+Math.floor(i/width)*step;
  return slabs.some(([x0,x1,z0,z1])=>px>=x0+.25&&px<=x1-.25&&pz>=z0&&pz<=z1)?5:null;
 });
 const terrain={...layout.terrain,riverSurvey:{x,z,step,width,depth,cm},
  obstacles:[...(layout.terrain.obstacles??[]),barrier]};
 return {...layout,riverWalk:true,terrain,
  nodes:[...layout.nodes,...points.map(([id,x,z])=>({id,x,y:height,z}))],
  edges:[...layout.edges,...edges],
  destinations:[...(Array.isArray(layout.destinations)?layout.destinations:[]),
   {id:'river_view',label:'河畔步道'}],
 };
}

const WATER_Y=-.88, WATER_WEST=-39, WATER_EAST=-23;
export const riverBankVerge=Object.freeze([
 Object.freeze([-55,WATER_WEST,26.25,42.75]),
 Object.freeze([WATER_EAST,53,26.25,42.75]),
]);
const southCityVerge=Object.freeze([WATER_EAST,31.5,9.35,28.45]);
export function riverReflectionPoint(eye,lamp,out){
 // Ray from the eye toward the vertically mirrored emitter, intersected
 // with the surface. Works for free-look and every still-photo camera.
 const height=eye.y-WATER_Y,above=lamp.y-WATER_Y;
 const ratio=height/(height+above);
 const x=eye.x+(lamp.x-eye.x)*ratio,z=eye.z+(lamp.z-eye.z)*ratio;
 const distance=Math.hypot(lamp.x-eye.x,lamp.z-eye.z);
 out.set(x,z,distance>.001?(lamp.x-eye.x)/distance:1,
  distance>.001?(lamp.z-eye.z)/distance:0);
}
export const riverLampReflectance=(authored,glow)=>authored?.hasBankLamps===true?
 Math.max(0,Math.min(1,(.82-glow)/.55)):0;

export function buildRiverWalk(THREE,pairedBench=false,mall=false){
 const group=new THREE.Group(),walkGroup=new THREE.Group(),verge=new THREE.Group();
 group.name='StreetScenery';walkGroup.name='RiverWalk';verge.name='DistrictVerge';group.add(walkGroup,verge);
 const materials=new Set(),batches=new Map();
 const surface=(col,extra={})=>{const m=new THREE.MeshStandardMaterial({color:col,roughness:.87,...extra});materials.add(m);return m;};
 const pavement=surface(0x959493),edging=surface(0xc5b6a1),retaining=surface(0x475456);
 const detailMap=document.createElement('canvas');detailMap.width=detailMap.height=96;
 const detail=detailMap.getContext('2d');let grain=null;
 if(detail){
  const pixels=detail.createImageData(96,96);
  let rng=19;
  for(let i=0;i<pixels.data.length;i+=4){
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;
   const speck=209+(rng>>>27);
   pixels.data.set([speck,speck,speck-3,255],i);
  }
  detail.putImageData(pixels,0,0);
  grain=new THREE.CanvasTexture(detailMap);grain.colorSpace=THREE.SRGBColorSpace;
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  pavement.map=grain;
  // Texture in world metres so joints and grain remain the same size across slabs.
  pavement.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 streetGrain;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nstreetGrain=(modelMatrix*instanceMatrix*vec4(position,1.)).xz*.64;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 streetGrain;')
    .replace('#include <map_fragment>','diffuseColor *= texture2D(map,streetGrain);');
  };
 }
 const metal=surface(0x3c5054,{metalness:.21}),timber=surface(0x95705b);
 const embankment=surface(0x4b6556),land=surface(0x354c46);
 const warning=surface(0xb68b45),black=surface(0x2c3437),joints=surface(0x5d6063);
 const box=new THREE.BoxGeometry(1,1,1);
 let activeBatches=batches;
 function part(material,x,y,z,w,h,d,rotation=0,geometry=box){
  let list=activeBatches.get(material);
  if(!list)activeBatches.set(material,list={geometry,items:[]});
  list.items.push([x,y,z,w,h,d,rotation]);
 }
 for(const [x0,x1,z0,z1] of slabs){
  const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
  part(pavement,x,height-.12,z,w,.24,d);
  for(const side of [x0+.10,x1-.10])part(edging,side,height+.018,z,.20,.035,d);
  for(let k=z0+1.55;k<z1-.2;k+=1.55)part(joints,x,height+.0008,k,w-.42,.002,.018);
 }
 // The water sits between two solid retaining walls, with a lower bank on
 // each side. It has no walk surface or navigation edges.
 const water=new THREE.ShaderMaterial({
  uniforms:{time:{value:0},glow:{value:.44},fogColor:{value:new THREE.Color()},
   fogEnd:{value:83},lamplight:{value:0},lamps:{value:riverBankEmitters.map(()=>new THREE.Vector4())}},
  vertexShader:`varying vec3 vWorld; varying float vDepth;
    void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mv=modelViewMatrix*vec4(position,1.); vDepth=-mv.z; gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec3 vWorld; varying float vDepth;
    uniform float time; uniform float glow; uniform vec3 fogColor;
    uniform float fogEnd; uniform float lamplight; uniform vec4 lamps[3];
    void main(){
      vec2 p=vWorld.xz;
      float wave=sin(p.y*2.8+p.x*.48-time*1.2)+sin(p.y*6.-p.x*1.6+time*.83)*.34;
      float ripple=smoothstep(.74,1.24,wave)*(.63+.37*sin(p.x*2.1-p.y*.4));
      vec3 tint=mix(vec3(.021,.041,.068),vec3(.059,.134,.158),glow);
      vec3 c=tint+ripple*mix(vec3(.009,.019,.036),vec3(.028,.055,.073),glow);
      if(lamplight>.001){
        float sheen=0.;
        for(int i=0;i<3;i++){
          vec4 lamp=lamps[i];
          vec2 d=p-lamp.xy;
          float along=dot(d,lamp.zw), across=dot(d,vec2(-lamp.w,lamp.z));
          if(abs(along)<5.3&&abs(across)<1.3){
            float spread=.56+.12*abs(along);
            float streak=1.-smoothstep(.12,spread,abs(across+wave*.16));
            float falloff=1.-smoothstep(.25,5.2,abs(along));
            sheen+=streak*falloff*(.26+.74*ripple);
          }
        }
        c+=vec3(.68,.29,.092)*min(sheen,1.)*lamplight;
      }
      gl_FragColor=vec4(mix(c,fogColor,smoothstep(24.,fogEnd,vDepth)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
 });
 materials.add(water);
 const waterPlane=new THREE.PlaneGeometry(WATER_EAST-WATER_WEST,47);
 const river=new THREE.Mesh(waterPlane,water);river.rotation.x=-Math.PI/2;river.position.set((WATER_WEST+WATER_EAST)/2,WATER_Y,34);walkGroup.add(river);
 const eye=new THREE.Vector3();
 river.onBeforeRender=(_renderer,_scene,camera)=>{
  if(water.uniforms.lamplight.value<=.001)return;
  eye.setFromMatrixPosition(camera.matrixWorld);
  if(eye.y<=WATER_Y)return;
  for(let i=0;i<riverBankEmitters.length;i++)riverReflectionPoint(eye,riverBankEmitters[i],water.uniforms.lamps.value[i]);
  water.uniformsNeedUpdate=true;
 };
 part(retaining,-39.5,-.41,36.75,1.05,1.0,11.5);
 part(retaining,-42.5,-.40,22.62,1.0,1.0,18.75);
 part(embankment,-40.64,-.59,22.63,2.75,.35,18.8);
 part(embankment,-22.3,-.55,34,2.1,.55,47);
 part(land,-15,-.57,35,12,.45,49);
 part(land,-56,-.44,32,10,.43,45);
 part(land,-46,-.51,51,14,.50,16);
 part(embankment,-42,-1.24,31,47,.54,54);
 part(land,-35,-.18,10.1,20,.22,5.6);
 function rail(x,z,length,alongZ){
  for(let i=0;i<=Math.ceil(length/2.2);i++){
   const t=Math.min(length,2.2*i)-length/2;
   part(metal,x+(alongZ?0:t),.55,z+(alongZ?t:0),.078,1.0,.078);
  }
  for(const y of [.33,.76,1.04])part(metal,x,y,z,alongZ?.062:length,.067,alongZ?length:.062);
 }
 if(mall){rail(-50.87,17.125,7.75,true);rail(-50.87,33.475,16.95,true);}
 else rail(-50.87,27.6,28.7,true);
 rail(-42.13,22.7,18.7,true);
 rail(-39.15,37.24,10.45,true);
 rail(-40.5,32.15,2.7,false);
 rail(-45,42.1,11.9,false);
 // Full-width closure sits on top of the same solid obstacle as collision.
 for(const x of [-49,-45,-41]){
  part(black,x+.88,.37,41.99,.14,.70,.20);
  part(black,x-.88,.37,41.99,.14,.70,.20);
  part(warning,x,.79,41.99,2.0,.31,.13);
  for(const offset of [-.72,-.24,.24,.72])part(black,x+offset,.79,41.907,.13,.34,.025);
 }
 for(const z of RIVER_LIGHT_Z){
  if(pairedBench&&z===23){
   const b=RIVER_BENCH,seat=b.floor+b.seatHeight,h=seat-.046;
   // Slats and narrow joints stay on the same measured collision footprint.
   for(const offset of [-.19,0,.19])part(timber,b.x+offset,h,b.z,.18,.092,b.length);
   for(const dz of [-1.06,1.06]){
    part(metal,b.x,h/2,b.z+dz,.48,h-.03,.095);
    part(metal,b.x-.245,.56,b.z+dz,.068,1.02,.065);
   }
   for(const y of [.77,.925])part(timber,b.x-.244,y,b.z,.070,.12,b.length);
  }else if(!mall||z!==23){
   part(timber,-49.7,.45,z+1.7,.65,.10,1.46);
   for(const dz of [-.54,.54])part(metal,-49.72,.235,z+1.7+dz,.56,.40,.07);
  }
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
 const ctx=canvas.getContext('2d');
 let sign=null;
 if(ctx){
  ctx.fillStyle='#e8dabc';ctx.fillRect(0,0,512,192);
  ctx.fillStyle='#222f35';ctx.fillRect(0,0,512,25);
  ctx.textAlign='center';ctx.fillStyle='#242d30';ctx.font='bold 65px sans-serif';ctx.fillText('前方施工',256,92);
  ctx.font='38px sans-serif';ctx.fillText('请沿步道返回',256,151);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map:texture});materials.add(material);
  sign=new THREE.Mesh(new THREE.PlaneGeometry(1.44,.54),material);sign.rotation.y=Math.PI;
  sign.position.set(-45,1.23,41.84);walkGroup.add(sign);
 }
 // Existing starter streets stop at narrow terrain slices. Give both sides
 // a continuous verge and a low skyline, leaving the authored roads and
 // collision surfaces to the city pack.
 const vergeBatches=new Map();activeBatches=vergeBatches;
 for(const side of [-1,1]){
  if(side>0){
   // Do not cover the lower water plane with the opaque city skirt. Keep
   // the terrain up to each retaining wall, including beneath the paths.
   const plate=(material,[x0,x1,z0,z1],y,height)=>
    part(material,(x0+x1)/2,y,(z0+z1)/2,x1-x0,height,z1-z0);
   plate(embankment,southCityVerge,-.27,.27);
   for(const span of riverBankVerge)plate(land,span,-.50,.42);
  }else{
   part(embankment,0,-.27,-18.9,63,.27,19.1);
   part(land,-1,-.50,-34.5,108,.42,16.5);
  }
  const z=side*11.7;
  part(retaining,0,.035,z,61,.48,.38);

 }
 const marker=new THREE.Object3D();
 for(const [target,entries] of [[walkGroup,batches],[verge,vergeBatches]]){
  for(const [material,{geometry,items}] of entries){
   const mesh=new THREE.InstancedMesh(geometry,material,items.length);
   for(const [i,[x,y,z,w,h,d,turn]] of items.entries()){
    marker.position.set(x,y,z);marker.scale.set(w,h,d);marker.rotation.set(0,turn,0);marker.updateMatrix();
    mesh.setMatrixAt(i,marker.matrix);
   }
   mesh.receiveShadow=true;target.add(mesh);
  }
 }
 let authored=null,sourceTried=false;
 return {group,
  needsSource(p){return !sourceTried&&(inRiverScenery(p)||inStreetVerge(p));},
  bindSource(root){
   if(sourceTried)return;
   sourceTried=true;
   authored=attachAuthoredStreetscape(THREE,root,walkGroup,verge,{mall,mallSouth:MALL.south,mallNorth:MALL.north});
  },
  frame(p,dt,light,fog,fogEnd=83){
  const near=inRiverScenery(p);
  walkGroup.visible=near;verge.visible=inStreetVerge(p);
  if(near){water.uniforms.time.value=(water.uniforms.time.value+dt)%120;
   water.uniforms.glow.value=light;water.uniforms.fogColor.value.copy(fog);
   water.uniforms.fogEnd.value=fogEnd;
   water.uniforms.lamplight.value=riverLampReflectance(authored,light);authored?.frame(light);}
 },dispose(){
  group.removeFromParent();
  group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
  authored?.dispose();box.dispose();waterPlane.dispose();grain?.dispose();sign?.geometry.dispose();sign?.material.map.dispose();
  for(const material of materials)material.dispose();
 }};
}
