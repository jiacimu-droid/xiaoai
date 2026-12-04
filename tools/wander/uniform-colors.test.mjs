import test from 'node:test';
import assert from 'node:assert/strict';
import {Color} from '../live2d/node_modules/three/build/three.module.js';
import {createUniformColors} from './uniform-colors.mjs';

test('uniform previews affect only the stock uniform material and restore its original color',()=>{
 const cloth={name:'Mobile_M_School_Uniform',color:new Color(0xe7e4df)};
 const skin={name:'Mobile_M_Body',color:new Color(0xf6c2a6)};
 const skinOriginal=skin.color.getHex(),clothOriginal=cloth.color.getHex();
 const root={traverse(cb){cb({material:[cloth,skin]});cb({material:cloth});}};
 assert.equal(createUniformColors(root,{url:'avatars/sanemi.glb',customAvatar:true}),null);
 const wear=createUniformColors(root,{url:'models/player.glb'});
 assert(wear('navy'));assert.notEqual(cloth.color.getHex(),clothOriginal);
 assert.equal(skin.color.getHex(),skinOriginal);
 assert(!wear('other'));
 assert(wear('original'));assert.equal(cloth.color.getHex(),clothOriginal);
});
