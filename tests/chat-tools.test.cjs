const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('app/src/main/assets/js/workbench.js','utf8');
function generator(responses){
 const calls=[];
 const context={Blob,MAX_BYTES:256*1024,unpack:s=>s.trim(),validCode:s=>new Blob([s]).size<=256*1024,
  sendChatRaw:async(cfg,messages,opts)=>{calls.push({messages:JSON.parse(JSON.stringify(messages)),maxTokens:opts.maxTokens});const [s,reason]=responses.shift();opts.onResponse({finishReason:reason});return s;}};
 vm.createContext(context);vm.runInContext(source.slice(source.indexOf('async function makeHtml('),source.indexOf('async function generateWithDeadline('))+';this.makeHtml=makeHtml;',context);
 return {calls,makeHtml:context.makeHtml};
}
test('truncated workbench response continues without regenerating prefix',async()=>{
 const {calls,makeHtml}=generator([['<!doctype html><html><title>app</title><body>','length'],['hello</body></html>','stop']]);
 assert.equal(await makeHtml({},'app','',new AbortController().signal),'<!doctype html><html><title>app</title><body>hello</body></html>');
 assert.equal(calls.length,2);assert.equal(calls[0].maxTokens,12288);assert.equal(calls[1].messages[2].role,'assistant');
});
test('incomplete response is never accepted as an application',async()=>{
 const {makeHtml,calls}=generator([['<html><body>','stop']]);
 await assert.rejects(makeHtml({},'app','',new AbortController().signal),/完整 HTML/);assert.equal(calls.length,1);
});
test('cancelled request does not call provider',async()=>{
 const {makeHtml,calls}=generator([]);const ctrl=new AbortController();ctrl.abort();
 await assert.rejects(makeHtml({},'app','',ctrl.signal),/停止/);assert.equal(calls.length,0);
});
