import test from 'node:test';
import assert from 'node:assert/strict';
import {readWanderPrefs} from './wander-menu.mjs';
test('default display settings and prior saves keep other game data independent',()=>{
 assert.deepEqual(readWanderPrefs(null),{frames:'auto',voice:true});
 assert.deepEqual(readWanderPrefs('{"frames":"battery","voice":false,"other":"ignored"}'),{frames:'battery',voice:false});
 for(const bad of ['null','3','bad','x'.repeat(260)])assert.deepEqual(readWanderPrefs(bad),{frames:'auto',voice:true});
});
