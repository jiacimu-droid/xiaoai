
/* ===== MiniMax TTS 語音設置 ===== */
let ttsConfig=DB.get('ttsConfig',{key:'',group:'',model:'speech-02-hd',voice:'male-qn-qingse'});

function renderTts(){
  try{if(String(DB.get('ttsModelUpg',''))!=='1'){var _om=String(ttsConfig.model||'');if(!_om||/^speech-01/i.test(_om)){ttsConfig.model='speech-02-hd';DB.set('ttsConfig',ttsConfig);}DB.set('ttsModelUpg','1');}}catch(e){}
  const k=document.getElementById('ttsKey');
  if(!k)return;
  k.value=ttsConfig.key||'';
  document.getElementById('ttsGroup').value=ttsConfig.group||'';
  document.getElementById('ttsModel').value=ttsConfig.model||'speech-02-hd';
  document.getElementById('ttsVoice').value=ttsConfig.voice||'male-qn-qingse';
  const tip=document.getElementById('ttsTip');
  if(tip)tip.textContent=ttsConfig.key&&ttsConfig.group?'已配置：舊電腦的錄音會用 MiniMax 的聲音念。':'還沒配置，錄音會用本機語音代替。';
}
function readTtsForm(){
  const g=(id,dv)=>((document.getElementById(id)||{}).value||'').trim()||dv;
  let model=g('ttsModel','speech-02-hd'),voice=g('ttsVoice','male-qn-qingse');
  if(/^moss_audio/i.test(voice)&&/^speech-01/i.test(model))model='speech-02-hd';
  return {key:g('ttsKey',''),group:g('ttsGroup',''),model:model,voice:voice};
}
function saveTts(){
  ttsConfig=readTtsForm();
  DB.set('ttsConfig',ttsConfig);
  toast('TTS 設定已保存');
  renderTts();
}
async function minimaxSpeak(text,c,opt){
  c=c||DB.get('ttsConfig',ttsConfig)||{};
  if(!c.key||!c.group)throw new Error('未配置 MiniMax（請先填 API Key 和 GroupId 並保存）');
  const T=(String(text||'').replace(/\s+/g,' ').trim()).slice(0,600);
  const ctrl=new AbortController();
  const to=setTimeout(function(){ctrl.abort();},(opt&&opt.timeout)||40000);
  let r;
  try{
    r=await fetch('https://api.minimax.chat/v1/t2a_v2?GroupId='+encodeURIComponent(c.group),{
      method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.key},
      body:JSON.stringify({
        model:c.model||'speech-02-hd',
        text:T,
        stream:false,
        voice_setting:{voice_id:c.voice||'male-qn-qingse',speed:1,vol:1,pitch:0},
        audio_setting:{sample_rate:32000,bitrate:128000,format:'mp3',channel:1}
      }),
      signal:ctrl.signal
    });
  }catch(e){
    clearTimeout(to);
    if(e&&e.name==='AbortError')throw new Error('合成逾時（40 秒沒回應）');
    throw e;
  }
  clearTimeout(to);
  if(!r.ok){const t=await r.text();throw new Error('API '+r.status+'：'+t.slice(0,120));}
  const j=await r.json();
  const hex=j&&j.data&&j.data.audio;
  if(!hex)throw new Error((j&&j.base_resp&&j.base_resp.status_msg)||'沒有返回音頻');
  const n=hex.length/2|0;const bytes=new Uint8Array(n);
  for(let i=0;i<n;i++)bytes[i]=parseInt(hex.substr(i*2,2),16);
  return URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
}
function testTts(){
  const tip=document.getElementById('ttsTip');
  ttsConfig=readTtsForm();DB.set('ttsConfig',ttsConfig);
  const c=ttsConfig;
  if(!c.key||!c.group){if(tip)tip.textContent='請先填 API Key 和 GroupId';return;}
  if(tip)tip.textContent='正在合成試聽…（'+c.model+' / '+c.voice+'）';
  minimaxSpeak('測試聲音，MiniMax TTS 已經接上了。',c)
    .then(u=>{new Audio(u).play().catch(()=>{});if(tip)tip.textContent='合成成功，正在播放';})
    .catch(e=>{if(tip)tip.textContent='合成失敗：'+e.message+'（Key 或 GroupId 不對、音色不屬於該模型時會這樣）';});
}

