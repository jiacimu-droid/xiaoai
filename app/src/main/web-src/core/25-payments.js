/* ===== v1201：AI 也能發紅包、轉賬、分享位置 ===== */
var CX_ACT_RE=/\[(紅包|轉賬|轉帳|位置)\][ \t]*([^\n]*)/g;
function parseActionSeg(seg){
 const out=[];const src=String(seg==null?'':seg);let last=0,m;
 CX_ACT_RE.lastIndex=0;
 while((m=CX_ACT_RE.exec(src))!==null){
  const b=src.slice(last,m.index);
  if(b.trim())out.push(...parseStickerSeg(b));
  const tag=String(m[1]),rest=String(m[2]||'').trim();
  if(tag==='位置'){
   const bits=rest.split(/[|｜]/);
   let ti=String(bits[0]||'').trim(),de=String(bits[1]||'').trim();
   if(!de&&ti.length>8){const sp=ti.indexOf(' ');if(sp>0){de=ti.slice(sp+1).trim();ti=ti.slice(0,sp).trim();}}
   out.push({type:'location',content:{title:cleanPunct(ti||'我的位置'),desc:cleanPunct(de||'')}});
  }else{
   const am=rest.match(/\d+(?:\.\d{1,2})?/);
   const isTf=tag!=='紅包';
   let note=rest.replace(am?am[0]:'','').replace(/^[|｜:：\s]+/,'').trim();
   out.push({type:isTf?'transfer':'redpacket',content:{
    amount:am?am[0]:(isTf?'520':'52.00'),
    note:cleanPunct(note||(isTf?'轉賬給你':'請你喝東西'))}});
  }
  last=CX_ACT_RE.lastIndex;
 }
 const r=src.slice(last);
 if(r.trim())out.push(...parseStickerSeg(r));
 return out;
}
function cxGateSafe(c,parts,txt){try{var _q=(typeof cxGate==='function')?cxGate(c,parts,txt):parts;return actGateSafe(c,_q,txt);}catch(eG){return parts;}}
// Sticker syntax is a delivery token, never literal spoken/translated text.
function xaStripStickerTokens(text){
 return String(text??'').replace(/\[表情[:：]\s*[^\]\r\n]+\]/g,'').trim();
}
function parseStickerSeg(seg){
 const parts=[];const re=/\[表情[:：]\s*([^\]]+)\]/g;let last=0,m;
 while((m=re.exec(seg))!==null){
  const b=seg.slice(last,m.index).trim();
  if(b)parts.push({type:'text',content:cleanPunct(b)});
  const st=stickers.find(x=>x.name===m[1].trim());
  if(st)parts.push({type:'sticker',content:st.name}); // Unknown name is not a delivered sticker or speech.
  last=re.lastIndex;
 }
 const r=seg.slice(last).trim();
 if(r)parts.push({type:'text',content:cleanPunct(r)});
 return parts;
}
function looksLikeVoiceOnly(t){
 const s=String(t||'').replace(/[\s]/g,'');
 if(s.length<8)return false;
 const kana=(s.match(/[\u3040-\u30ff]/g)||[]).length;
 const han=(s.match(/[\u4e00-\u9fff]/g)||[]).length;
 if(kana<6)return false;
 return kana/(kana+han)>0.45;
}
function replyPartsOf(c){var n=parseInt(c&&c.replyParts,10);if(n===0)return 0;if(!(n>=1&&n<=8))n=2;return n;}
function replyRangeOf(c){
 const old=replyPartsOf(c),r=c&&c.replyRange;
 const min=r&&Number.isFinite(Number(r.min))?Math.max(1,Math.min(30,Math.floor(Number(r.min)))):1;
 const max=r&&Number.isFinite(Number(r.max))?Math.max(0,Math.min(30,Math.floor(Number(r.max)))):(old===0||old===8?0:old);
 return {min,max:max?Math.max(min,max):0};
}
function replyRangePrompt(c){
 const r=replyRangeOf(c);
 return '\n\n【聊天气泡数量·硬性】本轮只要有聊天回复，至少发 '+r.min+' 条有实际内容的聊天气泡'+(r.max?'，最多 '+r.max+' 条':'，不设上限')+'。每条独立一行，按完整意思自然分条，不能用空行、重复话、单独的语气词凑数。语音也算一条，表情、红包、位置、功能卡片不算聊天句数。';
}
function applyReplyRange(parts,c){
 const r=replyRangeOf(c),out=[];
 const isSpeech=p=>p&&(p.type==='text'||p.type==='voice')&&typeof p.content==='string'&&p.content.trim();
 for(const p of parts||[]){
  if(!isSpeech(p)){out.push(p);continue;}
  // Respect model-selected lines. A voice bubble remains a single audio item.
  const ls=p.type==='text'?p.content.split(/\r?\n+/).map(x=>x.trim()).filter(Boolean):[p.content];
  for(const s of ls)out.push({...p,content:s});
 }
 const count=()=>out.filter(isSpeech).length;
 // Join surplus conversational bubbles rather than discard any words or cards.
 while(r.max&&count()>r.max){
  let a=-1,b=-1,prev=-1;
  for(let i=0;i<out.length;i++)if(isSpeech(out[i])){
   if(prev>=0){if(a<0){a=prev;b=i;}if(i===prev+1){a=prev;b=i;break;}}
   prev=i;
  }
  if(a<0)break;
  const first=out[a],second=out[b];
  out[a]={...first,type:first.type===second.type?first.type:'text',content:first.content+'\n'+second.content};
  out.splice(b,1);
 }
 // Only split at meaningful punctuation, never cut words or fabricate text.
 while(count()<r.min){
  let best=-1,at=-1,score=-1;
  for(let i=0;i<out.length;i++){
   const p=out[i];if(!isSpeech(p)||p.type!=='text')continue;
   const s=p.content;
   const re=/[。！？!?；;，,、…]+(?:[」』”）)]*)/g;let m;
   while((m=re.exec(s))){
    const k=m.index+m[0].length,left=s.slice(0,k).trim(),right=s.slice(k).trim();
    if(left.replace(/[。！？!?；;，,、…\s]/g,'').length<2||right.length<2)continue;
    const n=Math.min(left.length,right.length);
    if(n>score){best=i;at=k;score=n;}
   }
  }
  if(best<0)break;
  const p=out[best];out.splice(best,1,{...p,content:p.content.slice(0,at).trim()},{...p,content:p.content.slice(at).trim()});
 }
 return out;
}
/* 依句末標點切句（不使用 lookbehind，iOS Safari 也支援） */
function __splitSents(t){
 var out=[],buf='';
 t=String(t||'');
 for(var i=0;i<t.length;i++){
  var ch=t.charAt(i);
  buf+=ch;
  if('。！？!?…'.indexOf(ch)>=0){
   var j=i+1;
   while(j<t.length&&'。！？!?…」』”’)）'.indexOf(t.charAt(j))>=0){buf+=t.charAt(j);j++;}
   out.push(buf.trim());buf='';i=j-1;
  }
 }
 if(buf.trim())out.push(buf.trim());
 return out.filter(function(x){return x;});
}
/* 找標點當切點，把一段話盡量切成 n 條（v1183） */
function __cutAt(text,n){
 var s=String(text==null?'':text).replace(/\n{3,}/g,'\n\n');
 var plain=s.replace(/\s/g,'');
 if(plain.length<14)return [s.trim()];
 var maxByLen=Math.floor(plain.length/6);
 if(n>maxByLen)n=maxByLen;
 if(n<=1)return [s.trim()];
 var BRK='。！？!?…；;，、：—）)】」』\n';
 var cands=[],cnt=0;
 for(var i=0;i<s.length;i++){
  if(!/\s/.test(s.charAt(i)))cnt++;
  if(BRK.indexOf(s.charAt(i))>=0&&i<s.length-1)cands.push([i+1,cnt]);
 }
 if(cands.length<n-1){
  var per=Math.max(9,Math.ceil(plain.length/n)),hard=[],src=plain;
  for(var k=0;k<src.length;k+=per)hard.push(src.slice(k,k+per));
  return hard.length>=2?hard:[s.trim()];
 }
 var target=cnt/n,picks=[],last=0;
 for(var g=1;g<n;g++){
  var want=target*g,best=-1,bd=1e9;
  for(var q=0;q<cands.length;q++){
   var cd=cands[q];if(cd[0]<=last)continue;
   var d=Math.abs(cd[1]-want);
   if(d<bd){bd=d;best=cd[0];}
  }
  if(best<0)break;
  picks.push(best);last=best;
 }
 var segs=[],prev=0;
 for(var z=0;z<picks.length;z++){segs.push(s.slice(prev,picks[z]));prev=picks[z];}
 segs.push(s.slice(prev));
 segs=segs.map(function(x){return x.replace(/\s+/g,' ').trim();}).filter(function(x){return x;});
 return segs.length>=2?segs:[s.trim()];
}
/* 「多」= 不設上限，只按空行與整句自然拆 */
function __cutFree(text){
 var raw=String(text==null?'':text);
 var blocks=raw.split(/\n[ \t]*\n+/).map(function(x){return x.trim();}).filter(function(x){return x;});
 if(blocks.length<2)blocks=[raw.replace(/\s+/g,' ').trim()];
 var out=[];
 for(var i=0;i<blocks.length;i++){
  var b=blocks[i];
  if(!b)continue;
  if(b.replace(/\s/g,'').length>28){
   var s2=__splitSents(b);
   if(s2.length>=2){out=out.concat(s2);continue;}
  }
  out.push(b);
 }
 return out.filter(function(x){return x;});
}
/* v1216：內置詞裡「或者直接說『對了跟你說個事』然後說別的」「連續單字後必須拋新鉤子」那幾條，
   會讓模型每一輪都拿「对了／說起來」硬拐一個新話題，切成一顆顆氣泡之後尤其生硬。
   這裡一個字都不動內置詞原文，只在切成氣泡的那一步做兩道攔截：
   ① 整條只有轉場詞的，併進下一條；② 句子結尾掛著一個「对了」的，把那個尾巴去掉。 */
var XA_LEAD_BARE=/^(对了|對了|说起|說起|说起来|說起來|话说|話說|话说回来|話說回來|哦对|哦對|噢对|噢對|然后|然後|还有|還有|突然想起|忽然想起|想起一件事|跟你说个事|跟你說個事)[，,、。.!！?？~～…\s]*$/;
var XA_LEAD_TAIL=/[，,、\s]+(对了|對了|说起来|說起來|话说|話說|说起|說起|突然想起)$/;
function xaFuseLead(arr){
  try{
    if(!Array.isArray(arr)||arr.length<2)return arr;
    var out=[],i;
    for(i=0;i<arr.length;i++){
      var p=arr[i];
      var txt=(p&&p.type==='text')?String(p.content||'').trim():'';
      if(txt&&XA_LEAD_BARE.test(txt)){
        var nx=arr[i+1];
        if(nx&&nx.type==='text'){
          out.push({type:'text',content:cleanPunct(txt.replace(/[，,、。.!！?？~～…\s]+$/,'')+'，'+String(nx.content||''))});
          window.__xaFuse=(window.__xaFuse||0)+1;i++;continue;
        }
        var pv=out.length?out[out.length-1]:null;
        if(pv&&pv.type==='text'){
          pv.content=cleanPunct(String(pv.content||'')+'，'+txt.replace(/[，,、。.!！?？~～…\s]+$/,''));
          window.__xaFuse=(window.__xaFuse||0)+1;continue;
        }
      }
      if(txt&&XA_LEAD_TAIL.test(txt)){
        var cut=txt.replace(XA_LEAD_TAIL,'').trim();
        if(cut.length>=4){p={type:'text',content:cut};window.__xaFuse=(window.__xaFuse||0)+1;}
      }
      out.push(p);
    }
    return out;
  }catch(e){return arr}
}
function v1216PeekRows(){
  try{
    return '<div class="pc-row"><div class="pc-t">生硬轉場攔截（v1216）</div><div class="pc-s">'+esc(
      '內置詞原文一個字沒改。攔了兩道：① 給每一次回覆追加【轉場·硬性】，一輪最多開一個新話頭，且要先接住機主那一句；'
      +'② 切成氣泡時，整條只剩「对了／說起來／話說」這種轉場詞的會併進下一條，句尾掛著一個「对了」的會把尾巴剪掉。'
      +'這一時間段已經併掉 '+(window.__xaFuse||0)+' 次。')+'</div></div>';
  }catch(e){return ''}
}
function spreadParts(arr,n){
 arr=arr||[];n=parseInt(n,10);if(isNaN(n))n=1;
 if(n<=1&&n!==0)return arr;
 if(n===0){                                    /* AI 自己決定：照它自己換的行發，一條一行 */
  var o0=[];
  for(var i0=0;i0<arr.length;i0++){
   var p0=arr[i0];
   if(!p0||p0.type!=='text'||!p0.content){o0.push(p0);continue;}
   var raw0=String(p0.content);
   var ls=raw0.split(/\r?\n+/).map(function(x){return x.replace(/\s+$/,'').trim();}).filter(function(x){return x;});
   if(ls.length<2){o0.push({type:'text',content:cleanPunct(raw0.replace(/\s+/g,' ').trim())});continue;}
   for(var j0=0;j0<ls.length;j0++)o0.push({type:'text',content:cleanPunct(ls[j0])});
  }
  return xaFuseLead(o0);
 }
 var free=(n>=8);
 var out=[];
 for(var i=0;i<arr.length;i++){
  var p=arr[i];
  if(!p||p.type!=='text'||!p.content){out.push(p);continue;}
  var raw=String(p.content);
  var segs=free?__cutFree(raw):__cutAt(raw,n);
  if(!segs.length)segs=[raw.trim()];
  if(!free&&segs.length>n){
   var tail=segs.slice(n-1).join('');
   segs=segs.slice(0,n-1);segs.push(tail);
  }
  if(segs.length<2){out.push({type:'text',content:cleanPunct(raw.replace(/\s+/g,' ').trim())});continue;}
  for(var z=0;z<segs.length;z++)out.push({type:'text',content:cleanPunct(segs[z])});
 }
 return xaFuseLead(out);
}
var XA_TR_RE=/[\[［(（【]\s*(?:譯|翻譯|訳|翻訳|Translate|translate)[\]］)）】]\s*[:：]?\s*([\s\S]+)$/;
function xaSplitTrans(txt,c){
 var s2=String(txt==null?'':txt);
 if(!(c&&c.translate))return {body:s2,tr:''};
 var m=XA_TR_RE.exec(s2);
 if(!m)return {body:s2,tr:''};
 var tr=xaStripStickerTokens(m[1]||'');
 var body=s2.slice(0,m.index).trim();
 if(!body)return {body:s2,tr:''};
 return {body:body,tr:tr};
}
function parseReplyF(txt,c){
 var _tp=xaSplitTrans(txt,c||cur);txt=_tp.body;var r=applyReplyRange(cxGateSafe(c||cur,xaFuseLead(parseReply(txt)),txt),c||cur);var f=DB.get('voiceFreq','normal');if(f==='off')r.forEach(x=>{if(x.type==='voice')x.type='text'});else if(f==='often'){if(!r.some(x=>x.type==='voice')){var t=r.find(x=>x.type==='text');if(t)t.type='voice';}}try{if(_tp.tr&&r.length){var _ti=-1;for(var _z=r.length-1;_z>=0;_z--){if(r[_z]&&r[_z].type!=='card'){_ti=_z;break;}}if(_ti<0)_ti=r.length-1;r[_ti].tr=_tp.tr;}}catch(e){}
return r;}
function parseReply(txt){
 const out=[];const src=String((typeof cxActNorm==='function')?cxActNorm(txt):(txt||''));
 const vre=/(?:\[語音\]|[（(]\s*(?:[^）)\n]{0,10}語音|語音|voice)\s*[）)])/gi;
 let pos=0;
 while(pos<src.length){
  vre.lastIndex=pos;
  const m=vre.exec(src);
  if(!m){out.push(...parseTextSeg(src.slice(pos)));break;}
  if(m.index>pos)out.push(...parseTextSeg(src.slice(pos,m.index)));
  const start=vre.lastIndex;
  vre.lastIndex=start;
  const m2=vre.exec(src);
  const end=m2?m2.index:src.length;
  let chunk=src.slice(start,end);
  let rest='';
  const nl=chunk.indexOf('\n');
  if(nl>=0){rest=chunk.slice(nl+1);chunk=chunk.slice(0,nl);}
  let spoken=chunk.trim().replace(/^[「『“"]/,'').replace(/[」』”"]$/,'').trim();
  if(spoken)out.push(...parseStickerSeg(spoken).map(p=>p.type==='text'?{...p,type:'voice'}:p));
  if(rest.trim())out.push(...parseTextSeg(rest));
  pos=end;
  if(!m2)break;
 }
 if(out.length===1&&out[0].type==='text'&&looksLikeVoiceOnly(out[0].content)){
  return [{type:'voice',content:out[0].content}];
 }
 return out;
}


