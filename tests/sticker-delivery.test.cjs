const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(require.resolve('../app/src/main/web-src/core/25-payments.js'),'utf8');
function fixture(){
 const sandbox={stickers:[{name:'known'}],cleanPunct:s=>s.trim()};
 sandbox.parseTextSeg=s=>sandbox.parseStickerSeg(s);
 vm.createContext(sandbox);vm.runInContext(code,sandbox);return sandbox;
}
const json=x=>JSON.parse(JSON.stringify(x));
test('unknown sticker filename is not plain text, while known stickers still deliver',()=>{
 const s=fixture();
 assert.deepEqual(json(s.parseStickerSeg('你好[表情:Screenshot_20261125_170014.jpg]晚安[表情:known]')),[
  {type:'text',content:'你好'},{type:'text',content:'晚安'},{type:'sticker',content:'known'}
 ]);
});
test('voice parser separates real stickers and skips unknown names, retains speech',()=>{
 const s=fixture();
 assert.deepEqual(json(s.parseReply('[語音]おう。[表情:Screenshot_20261125_170014.jpg]またね。[表情:known]')),[
  {type:'voice',content:'おう。'},{type:'voice',content:'またね。'},{type:'sticker',content:'known'}
 ]);
});
test('translation and historical display strip echoed marker but keep actual text',()=>{
 const s=fixture();
 assert.deepEqual(json(s.xaSplitTrans('おう。\n[譯]你好[表情:Screenshot_20261125_170014.jpg]晚安',{translate:true})),{body:'おう。',tr:'你好晚安'});
 assert.deepEqual(json(s.xaSplitTrans('おう。\n[譯][表情:unknown]',{translate:true})),{body:'おう。',tr:''});
 assert.equal(s.xaStripStickerTokens('正常[API]和[表情:known]文字'),'正常[API]和文字');
});
