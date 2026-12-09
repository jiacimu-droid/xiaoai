const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('app/src/main/web-src/core/04-theatre.js','utf8');
const ctx=vm.createContext({document:{addEventListener(){}},console});
vm.runInContext(src,ctx);
const run=s=>vm.runInContext(s,ctx);
test('both prose and HTML retained, HTML not split at blank lines',()=>{
 ctx.msg='前文\n'+String.fromCharCode(96).repeat(3)+'html\n<div>内容\n\n第二段</div>\n'+String.fromCharCode(96).repeat(3)+'\n后文';
 assert.equal(run('xjcParts(msg).length'),3);
 assert.equal(run('xjcSplit({mode:"online"},msg).length'),1);
 assert.match(run('xjcMessageHTML(msg)'),/前文.*data-xjc-preview.*后文/s);
});
test('plain text escaped and state parsed',()=>{
 ctx.msg='a < b';
 assert.equal(run('xjcMessageHTML(msg)'),'a &lt; b');
 ctx.msg=String.fromCharCode(96).repeat(3)+'theatre-state\n{"mood":"开心"}\n'+String.fromCharCode(96).repeat(3);
 assert.equal(run('xjcStateOf(msg).mood'),'开心');
 assert.equal(run('xjcStripState(msg)'),'');
 assert.equal(run('xjcTemplate("{{mood}}",{mood:"<script>"})'),'&lt;script&gt;');
});
test('preview security contract',()=>{
 assert.match(src,/setAttribute\('sandbox',''\)/);
 assert.match(src,/default-src \\'none\\'/);
 assert.doesNotMatch(src,/allow-scripts|allow-same-origin/);
});
