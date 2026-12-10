import test from 'node:test';
import assert from 'node:assert/strict';
import * as Three from '../live2d/node_modules/three/build/three.module.js';
import {cabinetTile,createArcadeDisplay} from './arcade-display.mjs';

test('only the three drawn symbol rectangles are touch targets',()=>{
 const uv=(x,y)=>({x:x/384,y:1-y/192});
 for(const [i,x] of [72,192,312].entries())assert.equal(cabinetTile(uv(x,102)),i);
 for(const [x,y] of [[0,100],[131,102],[253,102],[192,27],[192,176],[-1,5]])assert.equal(cabinetTile(uv(x,y)),null);
 assert.equal(cabinetTile({x:NaN,y:.5}),null);
 assert.equal(cabinetTile(null),null);
});

test('the real ray can select a visible 3D screen only during its active round',()=>{
 const prev=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>null})};
 const scene=new Three.Scene(),d=createArcadeDisplay(Three,scene);
 try{
  for(const aspect of [1.94,2.22,.46]){
   const camera=new Three.PerspectiveCamera(49,aspect,.1,135);
   for(const side of [0,1]){
    d.aim(camera,side);camera.updateMatrixWorld(true);
    const hit=(k,y=102)=>new Three.Vector3(177.702,1.79+(96-y)*.363/192,[44.04,46.13][side]+(72+120*k-192)*.684/384).project(camera);
    const probe=(k,mat=side,y=102)=>{const p=hit(k,y);return d.pick(camera,mat,p.x,p.y);};
    d.set(null);d.present(true,true);scene.updateMatrixWorld(true);
    assert.equal(probe(0),null);
    d.set({round:0,leftRow:[0,1,2],rightRow:[2,3,5]});
    for(const i of [0,1,2])assert.equal(probe(i),i);
    assert.equal(probe(1,1-side),null);
    assert.equal(probe(1,side,25),null);
    d.set({kind:'sequence',phase:'preview',leftRow:[0,1,null],rightRow:[null,null,null]});
    assert.equal(probe(1),null);
    d.set({kind:'sequence',phase:'input',leftRow:[null,null,null],rightRow:[2,3,0]});
    assert.equal(probe(1),side===1?1:null);
    d.present(true,false);assert.equal(probe(1),null);
    d.present(true,true);d.set({round:0,left:1,right:0,feedback:'miss',leftRow:[0,1,2],rightRow:[2,3,5]});
    assert.equal(probe(1),null);
   }
  }
 }finally{d.dispose();if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
 assert.equal(scene.children.length,0);
});
