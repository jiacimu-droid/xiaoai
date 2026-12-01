'use strict';
const T=THREE,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.1,310),canvas=$('world');
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true})}catch(e){document.body.textContent='请使用支持 WebGL 的浏览器打开花见坂。';throw e}
const height=z=>{let t=Math.min(1,Math.max(0,(z+6)/55));return 12*t*t*(3-2*t)},path=z=>(4.5*Math.sin(z*.118)+1.6*Math.sin(z*.22))*Math.min(1,Math.max(0,(z+4)/12));
let seed=371;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const geos={},mats=new Map(),colored=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
const ball=new T.SphereGeometry(1,9,6),box=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,9);
function part(p,g,c,x,y,z,w,h,d){if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}));let m=new T.Mesh(g,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
for(let [id,[v,f,colors]] of Object.entries(MODEL)){let pos=[],col=[],pal=colors.map(c=>new T.Color('#'+c));for(let i=0;i<f.length;i+=4){let c=pal[f[i+3]];for(let j=0;j<3;j++){let k=f[i+j]*3;pos.push(v[k],v[k+1],v[k+2]);col.push(c.r,c.g,c.b)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();geos[id]=g}
function model(id,x,y,z){let m=new T.Mesh(geos[id],colored);scene.add(m);m.position.set(x,y,z);return m}
const matrix=new T.Object3D();function setInstance(mesh,i,[x,y,z,s,r]){matrix.position.set(x,y,z);matrix.rotation.set(0,r,0);matrix.scale.setScalar(s);matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix)}
function batch(g,m,list){let o=new T.InstancedMesh(g,m,list.length);list.forEach((p,i)=>setInstance(o,i,p));scene.add(o);return o}

function ground(id,base){
 const m=model(id,0,0,0),p=m.geometry.attributes.position,uv=[];
 for(let i=0;i<p.count;i++)uv.push(p.getX(i)*.19,p.getZ(i)*.19);
 m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const c=document.createElement('canvas');c.width=c.height=32;const ctx=c.getContext('2d');let s=812;
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){s=(s*1664525+1013904223)>>>0;let v=base+((s>>>27)%5)*12;ctx.fillStyle='rgb('+v+','+v+','+Math.max(0,v-9)+')';ctx.fillRect(x,y,1,1)}
 const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;
 m.material=colored.clone();m.material.map=tex;m.material.color.set('#d5d1c6');
}
model('summitSnow',0,0,0);ground('meadow',154);ground('path',184);

const hemi=new T.HemisphereLight(0xdcd7ed,0x69685c,1.1),sun=new T.DirectionalLight(0xffedc8,1.4);sun.position.set(-35,55,25);scene.add(hemi,sun);
const walls=[],sites=[],houses=[],lights=[],flowers=[],wings=[],decor=[];
function wall(x,z,w,d){walls.push({x,z,w:w/2,d:d/2})}
function site(type,name,x,z,props={}){const s={type,name,x,z,...props};sites.push(s);return s}
function sign(text,x,y,z,w){let c=document.createElement('canvas');c.width=256;c.height=70;let p=c.getContext('2d');p.fillStyle='#775a44';p.fillRect(0,0,256,70);p.strokeStyle='#d4be92';p.strokeRect(4,4,248,62);p.font='bold 37px serif';p.textAlign='center';p.fillStyle='#fff0cf';p.fillText(text,128,48);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;let m=new T.Mesh(new T.PlaneGeometry(w,w*70/256),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));scene.add(m);m.position.set(x,y,z);return m}
for(let [id,name,x,z] of [['flower','花乃屋',-5,-11],['bread','麦日和',5,-21],['home','风铃小屋',-4,-33]]){
 model(id,x,0,z);let cover=[model(id+'Cover',x,0,z),model('roofTrim',x,0,z),sign(name,x,2.97,z+2.72,2.05)];houses.push({id,name,x,z,cover});site(id,name,x,z+.22,{range:2.35});wall(x,z-2.35,6,.22);for(let dx of [-2.95,2.95])wall(x+dx,z,.22,4.8);for(let dx of [-2,2])wall(x+dx,z+2.33,2,.25);wall(x-1.3,z-1.88,2.9,.62);wall(x+1.7,z-1.3,1.95,.95);wall(x-2.44,z+1.75,.68,.68);
 if(id==='home')wall(x-1.7,z+.48,1.5,2);for(let dx of [-1.98,1.98])lights.push({o:part(scene,box,'#ffda90',x+dx,1.67,z+2.536,1.36,1.23,.012),house:id});
}
model('torii',path(32),height(32),32);for(let dx of [-2.15,2.15])wall(path(32)+dx,32,.44,.44);
for(let z of [44,-28]){let x=path(z)-3.4,y=height(z);for(let dx of [-.7,.7]){part(scene,box,'#596758',x+dx,y+.42,z,.13,.84,.47)}for(let dz of [-.19,0,.19])part(scene,box,'#c39567',x,y+.58,z+dz,1.95,.1,.16);for(let dy of [.84,1.05])part(scene,box,'#be9167',x,y+dy,z-.22,1.95,.15,.1);site('bench','山路长椅',x,z+.55);wall(x,z,1.96,.6)}
for(const z of [39,24,9,-2,-15,-28,-39]){
 const x=path(z)+2.6,y=height(z);
 model('stoneLantern',x,y,z);
 const paper=part(scene,box,'#f2ce93',x,y+1.34,z,.34,.38,.34);
 lights.push({o:paper,lamp:true});
 wall(x,z,.82,.82);
}
part(scene,box,'#bd7868',4.3,1,-14,1.2,2,.8);let vending=part(scene,box,'#c9ddd4',4.3,1.42,-13.57,1,.94,.05);lights.push({o:vending,lamp:true});for(let j=0;j<3;j++)for(let i=0;i<5;i++)part(scene,box,['#e4ae66','#87b0a4','#d8adbb'][i%3],3.91+i*.195,1.1+j*.28,-13.51,.1,.18,.11);part(scene,box,'#585b54',4.3,.47,-13.57,.76,.24,.08);wall(4.3,-14,1.25,.85);site('machine','售货机',4.3,-13.25);
const forest={};for(let i=0;i<535;i++){let x=random()*68-34,z=random()*108-52;if((z>43&&Math.abs(x-path(49))<12)||Math.abs(x-path(z))<(z<0?11:8.2))continue;let id=z>26&&random()<.48?'spruce':random()<.18?'sakura':'maple',s=.68+random()*.75;(forest[id]??=[]).push([x,height(z),z,s,random()*6]);wall(x,z,.65*s,.65*s)}for(let [id,e] of Object.entries(forest))batch(geos[id],colored,e);
function mountain(x,z,w,h){let p=[],colors=[],r=Array.from({length:11},()=>.78+random()*.3),crest=r.map(()=>.52+random()*.23);
 const pt=(j,i)=>{i%=11;let t=[0,crest[i],.85,1][j],a=i*2*Math.PI/11;return [x+w*(Math.cos(a)*r[i]*(1-t)+t*.16),-4+h*t,z+w*Math.sin(a)*.46*(1-t)]};
 for(let j=0;j<3;j++)for(let i=0;i<11;i++){let c=new T.Color((j?['#e1e8e6','#f4efdf','#d5e1e0']:['#98b6b1','#acc1b7','#9fb9b9'])[i%3]);for(let v of [pt(j,i),pt(j+1,i),pt(j,i+1),pt(j,i+1),pt(j+1,i),pt(j+1,i+1)]){p.push(...v);colors.push(c.r,c.g,c.b)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();scene.add(new T.Mesh(g,colored))}
for(let i=-4;i<5;i++)mountain(i*26,-76-random()*18,32,27+random()*21);
for(let i=0;i<16;i++){let x=random()*190-95,y=25+random()*21,z=-56-random()*42;for(let j=0;j<3;j++)part(scene,ball,'#fff5de',x+j*3,y+random(),z,4+j,1.25+random(),2)}
const flowerNames=['雏菊','山茶','铃兰','桔梗','金盏花','粉蝶花'],petals=['#fff7d5','#f28894','#fffbed','#bba0df','#ffcb62','#96c5e9'],wind={value:0},flowerMat=colored.clone();
flowerMat.onBeforeCompile=s=>{s.uniforms.wind=wind;s.vertexShader='uniform float wind;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += position.y*position.y*.24*sin(wind+instanceMatrix[3].z*.55+instanceMatrix[3].x);')};
function bloom(k){let p=[],col=[];function tri(a,b,c,tint){let rgb=new T.Color(tint);p.push(...a,...b,...c);for(let j=0;j<3;j++)col.push(rgb.r,rgb.g,rgb.b)}
 let h=.36+k%3*.06;tri([-.025,0,0],[.026,0,0],[0,h,0],'#587c4f');tri([0,.1,0],[-.15,.26,.03],[0,.18,0],'#719758');tri([0,.19,0],[.14,.32,.02],[0,.24,0],'#749c5d');let n=[9,6,5,5,9,5][k];for(let i=0;i<n;i++){let a=i*6.283/n;const v=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];tri([0,h,0],v(a-.52,.13,h+.04),v(a,.18,h+.09),petals[k]);tri([0,h,0],v(a,.18,h+.09),v(a+.52,.13,h+.04),petals[k]);tri([0,h+.045,0],v(a,.05,h+.053),v(a+6.283/n,.05,h+.053),'#eabd54')}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g}
const beds=flowerNames.map(()=>[]);for(let i=0;i<220;i++){let z=i<24?49-Math.floor(i/2)*2:random()*57-4,x=path(z)+(i%2?1:-1)*(i<24?2.85:2.6+random()*10),k=i%6,e=beds[k],first=e.length;for(let j=0;j<32;j++){let xx=x+(random()-.5)*2,zz=z+(random()-.5)*1.8;e.push([xx,height(zz)+.045,zz,.78+random()*.58,random()*6])}flowers.push(site('pick',flowerNames[k],x,z,{id:'f'+i,k,first,range:1.6}))}
const flowerMeshes=beds.map((e,k)=>batch(bloom(k),flowerMat,e));
for(let i=0;i<18;i++){let z=48-i*4.8,x=path(z)+(i%2?1.4:-1.4);const o=new T.Group();scene.add(o);const w=[-1,1].map(s=>part(o,ball,i%2?'#f4b56c':'#ab9bd7',s*.1,0,0,.14,.025,.12));wings.push(site('catch','夏蝶',x,z,{o,w,id:'b'+i}));let zz=z-1.2,xx=path(zz)+.85;site('drop',i%2?'松果':'海纹石',xx,zz,{id:'d'+i,o:part(scene,ball,i%2?'#9f7958':'#95b9b2',xx,height(zz)+.14,zz,.19,.15,.2)})}
for(let i=0;i<3;i++){let g=new T.Group();scene.add(g);g.position.set(-4+[1.75,-.4,1.1][i],.2,-33+[1.5,-1.2,.15][i]);if(!i){part(g,ball,'#cf9a79',0,.2,0,.23,.24,.22);for(let j=0;j<6;j++)part(g,ball,petals[j],Math.cos(j)*.16,.52,Math.sin(j)*.16,.13,.14,.13)}else if(i===1){part(g,box,'#a38360',0,.27,0,.55,.54,.55);part(g,ball,'#ffdd95',0,.74,0,.28,.3,.28)}else part(g,ball,'#c39797',0,.08,0,.41,.12,.4);decor.push(g)}
// Flagstones, scattered seeds and a weathered split-rail fence follow the hillside.
const gravel=[],turf=[],posts=[],rails=[],treeShades=[];
for(let i=0;i<870;i++){let z=random()*94-42,x=path(z)+(random()-.5)*4;gravel.push([x,height(z)+.069,z,.032+random()*.078,random()*6])}
const pebble=new T.IcosahedronGeometry(1,0);pebble.scale(1,.18,.67);batch(pebble,new T.MeshLambertMaterial({color:'#ceba91'}),gravel);
for(let z=4;z<=30;z+=2.25){let x=path(z)-3.15,y=height(z);posts.push([x,y+.48,z,1,0]);wall(x,z,.16,.16);
 if(z+2.25<=30){let end=new T.Vector3(path(z+2.25)-3.15,height(z+2.25)+.62,z+2.25),start=new T.Vector3(x,y+.62,z),dir=end.clone().sub(start),m=part(scene,box,'#b39d73',0,0,0,.095,.1,dir.length());m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.normalize());wall(m.position.x,m.position.z,.2,1.25)}}
batch(new T.BoxGeometry(.14,.95,.15),new T.MeshLambertMaterial({color:'#a68c60'}),posts);
for(const list of Object.values(forest))for(const [x,y,z,s] of list)treeShades.push([x,y+.026,z,s,0]);
const shadeGeo=new T.CircleGeometry(1,11);shadeGeo.rotateX(-Math.PI/2);shadeGeo.scale(1.5,1,1.12);
batch(shadeGeo,new T.MeshBasicMaterial({color:'#90ac76',side:T.DoubleSide}),treeShades);

// A weathered fence and unlit observation shelter behind the mannequin row.
const ridgeZ=44.9,ridgeX=path(46.5);
for(let i=0;i<9;i++){const x=ridgeX+(i-4)*1.2,y=height(ridgeZ);part(scene,box,'#514a47',x,y+.65,ridgeZ,.12,1.3,.13);wall(x,ridgeZ,.16,.17)}
for(const y of [.35,.92])part(scene,box,'#635952',ridgeX,height(ridgeZ)+y,ridgeZ,9.7,.10,.10);
for(let i=0;i<6;i++){let x=ridgeX+(i-2.5)*1.27;part(scene,box,'#716b64',x,height(46.5)+.04,46.5,1.06,.08,.78)}
const sx=ridgeX+6.5,sz=45,sy=height(sz);
part(scene,box,'#746d65',sx,sy+1.1,sz,2.3,2.2,.16);
for(const dx of [-1.08,1.08]){part(scene,box,'#514945',sx+dx,sy+1.1,sz+.65,.15,2.2,1.45);wall(sx+dx,sz+.65,.2,1.5)}
part(scene,box,'#514b50',sx,sy+2.27,sz+.6,2.7,.17,1.8);wall(sx,sz,2.3,.2);
sign('人偶观察区',sx,sy+1.78,sz+.1,1.8);
