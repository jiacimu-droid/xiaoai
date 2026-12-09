const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('app/src/main/web-src/core/58-card-theatre.js','utf8');
const ctx=vm.createContext({document:{addEventListener(){}},console});
vm.runInContext(src,ctx);
const run=s=>vm.runInContext(s,ctx);
test('both prose and HTML retained, HTML not split at blank lines',()=>{
 ctx.msg='前文\n'+String.fromCharCode(96).repeat(3)+'html\n<div>内容\n\n第二段</div>\n'+String.fromCharCode(96).repeat(3)+'\n后文';
 assert.equal(run('stgParts(msg).length'),3);
 assert.equal(run('stgSplit({mode:"online"},msg).length'),1);
 assert.match(run('stgMessageHTML(msg)'),/前文.*data-stg-preview.*后文/s);
});
test('plain text escaped and state parsed',()=>{
 ctx.msg='a < b';
 assert.equal(run('stgMessageHTML(msg)'),'a &lt; b');
 ctx.msg=String.fromCharCode(96).repeat(3)+'theatre-state\n{"mood":"开心"}\n'+String.fromCharCode(96).repeat(3);
 assert.equal(run('stgStateOf(msg).mood'),'开心');
 assert.equal(run('stgStripState(msg)'),'');
 assert.equal(run('stgTemplate("{{mood}}",{mood:"<script>"})'),'&lt;script&gt;');
});
test('preview security contract',()=>{
 assert.match(src,/setAttribute\('sandbox',''\)/);
 assert.match(src,/default-src \\'none\\'/);
 assert.doesNotMatch(src,/allow-scripts|allow-same-origin/);
});

test('legacy and new theatre are separate apps and data stores',()=>{
 const legacy=fs.readFileSync('app/src/main/web-src/core/04-theatre.js','utf8');
 const index=fs.readFileSync('app/src/main/assets/index.html','utf8');
 const desktop=fs.readFileSync('app/src/main/web-src/core/09-desktop.js','utf8');
 assert.match(legacy,/xjcTheaters/);assert.match(legacy,/xjcRecords/);
 assert.doesNotMatch(legacy,/stageCardsV1|stageSessionsV1/);
 assert.doesNotMatch(src,/xjcTheaters|xjcRecords|xjcMasks|userProfile|buildSys\(/);
 assert.match(src,/stageCardsV1/);assert.match(src,/stageSessionsV1/);assert.match(src,/stageMasksV1/);
 assert.match(index,/id="xiaojuchang"/);assert.match(index,/id="cardtheatre"/);
 assert.match(desktop,/xiaojuchang:\{name:'小劇場'/);assert.match(desktop,/cardtheatre:\{name:'劇場'/);
});