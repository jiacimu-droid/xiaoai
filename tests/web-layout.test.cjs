const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {readScript,readSourceHtml,check}=require('../tools/build-web.cjs');
test('split entry retains ordered classic scripts and payloads',()=>{
 check();
 const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
 assert.ok(html.length<200000);
 const scripts=[...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1]);
 for(const name of ['js/core.js','js/ayi2.js','phone-bridge.js','floating-window.js','runtime-log.js'])assert.ok(scripts.includes(name),name);
 assert.ok(scripts.indexOf('js/core.js')<scripts.indexOf('js/ayi2.js'));
 assert.ok(scripts.indexOf('js/ayi2.js')<scripts.indexOf('phone-bridge.js'));
 assert.match(readScript('js/core.js'),/const XA_AVATARS=/);
 assert.match(readScript('js/core.js'),/const CMP_WIDGETS=/);
 assert.match(readScript('js/ayi2.js'),/window\.AYI2_ASSETS=/);
 assert.match(readSourceHtml(),/function buildSys\(/);
});
