const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../app/src/main/web-src/core/25-payments.js'),'utf8');
const start=source.indexOf('function replyPartsOf(');
const end=source.indexOf('/* 依句末標點切句',start);
if(start<0||end<=start)throw new Error('Missing production reply-range helpers');
const helpers=new vm.Script(source.slice(start,end),{filename:'25-payments.js#reply-range'});
module.exports=function installReplyRange(context){
 helpers.runInContext(context);
 const tokenStart=source.indexOf('function xaStripStickerTokens('),tokenEnd=source.indexOf('function parseStickerSeg(',tokenStart);
 if(tokenStart<0||tokenEnd<=tokenStart)throw new Error('Missing production sticker token helper');
 vm.runInContext(source.slice(tokenStart,tokenEnd),context);
};
