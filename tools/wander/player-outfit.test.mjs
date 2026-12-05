import test from 'node:test';
import assert from 'node:assert/strict';
import {bindPlayerOutfit} from './player-outfit.mjs';
function avatar(missing=null, broken=false){
 const names=['Body_cut','Pantie','School_Uniform_cut','Wardrobe_Body','Wardrobe_Shirt','Wardrobe_Trousers'];
 const bones=[{name:'spine'},{name:'ankle'}];
 const data=new Map(names.filter(n=>n!==missing).map(n=>[n,{
  visible:n!=='Pantie',isSkinnedMesh:true,userData:n.startsWith('Wardrobe_')?{wanderOutfit:'casual'}:{},
  skeleton:{bones:broken&&n==='Wardrobe_Trousers'?[...bones].reverse():[...bones]},
 }]));
 return {getObjectByName:n=>data.get(n)};
}
const config={url:'models/player.glb'};
test('the shared stock rig can toggle real garment variants without changing the underlying hidden defaults',()=>{
 const actor=avatar(),set=bindPlayerOutfit(actor,config);
 assert.equal(actor.getObjectByName('Wardrobe_Shirt').visible,false);
 assert.equal(set('casual'),true);
 assert.equal(actor.getObjectByName('Body_cut').visible,false);
 assert.equal(actor.getObjectByName('Wardrobe_Shirt').visible,true);
 assert.equal(set('unknown'),false);
 assert.equal(actor.getObjectByName('Wardrobe_Shirt').visible,true);
 assert.equal(set('uniform'),true);
 assert.equal(actor.getObjectByName('Body_cut').visible,true);
 assert.equal(actor.getObjectByName('Pantie').visible,false);
 assert.equal(actor.getObjectByName('Wardrobe_Shirt').visible,false);
});
test('legacy, unpinned, custom and mismatched rigs cannot show a partial or false outfit',()=>{
 for(const [a,c] of [[avatar('Wardrobe_Body'),config],[avatar(null,true),config],[avatar(),{...config,customAvatar:true}],[avatar(),{url:'models/custom.glb'}]]){
  assert.equal(bindPlayerOutfit(a,c),null);
  assert.equal(a.getObjectByName('Body_cut').visible,true);
  assert.equal(a.getObjectByName('Wardrobe_Shirt').visible,false);
 }
});
