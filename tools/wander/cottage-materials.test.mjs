import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCottageFinish,swatchValues} from './cottage-materials.mjs';
const T={CanvasTexture:class{constructor(image){this.image=image;this.repeat={set:(...r)=>{this.tile=r;}};} dispose(){this.disposed=(this.disposed??0)+1;}},
 SRGBColorSpace:'srgb',MirroredRepeatWrapping:1002};
const root=(over={})=>({traverse(fn){fn({isMesh:true,material:{name:'Street_M_storefront_traditional',map:{name:'center-Street_M_storefront_traditional',image:{width:1024,height:1024,...over}}}});}});
test('cottage swatch preserves host palette with bounded neutral shading',()=>{
 const a=new Uint8ClampedArray([10,20,30,0,220,210,200,5,250,240,250,24]);swatchValues(a,245,.86);
 assert.equal(a[0],220);assert.equal(a[8],255);
 for(let i=0;i<a.length;i+=4)assert.deepEqual([...a.slice(i,i+4)],[a[i],a[i],a[i],255]);
});
test('shared atlas swatches stay independent of donor lifetime, no remaps on reload',()=>{
 const a={},b={},wall={},calls=[];
 const canvas=()=>({getContext(type){assert.equal(type,'2d');return {
  translate(){},rotate(){},drawImage(...args){calls.push(args);},getImageData:()=>({data:new Uint8ClampedArray([200,200,200,255])}),putImageData(){},
 };}});
 const x=buildCottageFinish(T,[{floor:[a],wall:[wall]},{floor:[b,a]}],canvas);
 assert(x.needsSource({x:-34,z:10}));assert(!x.needsSource({x:4,z:10}));
 assert(x.bindSource(root()));assert.equal(calls.length,2);assert.equal(a.map,b.map);assert.notEqual(a.map,wall.map);
 assert.equal(a.map.colorSpace,'srgb');assert.equal(a.map.image.width,64);assert.equal(wall.map.image.width,128);
 assert(a.needsUpdate&&b.needsUpdate&&wall.needsUpdate);assert(!x.needsSource({x:-34,z:10}));assert(!x.bindSource(root()));
 x.dispose();x.dispose();assert.equal(a.map.disposed,1);assert.equal(wall.map.disposed,1);
});
test('unknown or unpaintable atlas leaves original materials alone',()=>{
 const m={},x=buildCottageFinish(T,[{floor:[m]}],()=>{throw Error('no canvas for wrong atlas');});
 assert(!x.bindSource(root({width:768})));assert.equal(m.map,undefined);
 const y=buildCottageFinish(T,[{floor:[m]}],()=>({getContext(){throw Error('missing');}}));
 assert(!y.bindSource(root()));assert.equal(m.map,undefined);
});
