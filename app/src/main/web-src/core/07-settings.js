// ===== SETTINGS =====
function renderApi(){const L=document.getElementById('apiList');document.getElementById('apiEmpty').style.display=apis.length?'none':'block';
L.innerHTML=apis.map((a,i)=>`<div class="card"><div class="row" style="justify-content:space-between"><div class="nm">${esc(a.name||'未命名')} ${a.active?'<span class="tag g">使用中</span>':''}</div></div><div class="sub">${esc(a.url)}</div><div class="sub">模型：${a.model||'未選'}</div><div class="row" style="margin-top:10px;gap:8px"><button class="btn" onclick="useApi(${i})">設為使用</button><button class="btn ghost" onclick="newApi(${i})">編輯</button><button class="btn dg" onclick="delApi(${i})">刪除</button></div></div>`).join('')}
function useApi(i){apis.forEach((a,j)=>a.active=j===i);save();renderApi()}
function delApi(i){apis.splice(i,1);save();renderApi()}
function newApi(i){const a=i>=0?apis[i]:{name:'',url:'',key:'',model:''};
modal(`<h3>${i>=0?'編輯':'新增'} API</h3>
<label class="lbl">名稱</label><input id="fn" value="${esc(a.name||'')}" placeholder="我的中轉站">
<label class="lbl">API 地址</label><input id="fu" value="${esc(a.url||'')}" placeholder="https://api.xxx.com">
<label class="lbl">密鑰</label><input id="fk" value="${esc(a.key||'')}" placeholder="sk-...">
<label class="lbl">模型（可下拉選，也可以手動填）</label><select id="fm"><option value="${esc(a.model||'')}">${esc(a.model||'-- 先拉取或直接手填 --')}</option></select>
<input id="fmManual" value="${esc(a.model||'')}" placeholder="手動填模型名，如 gpt-4o-mini / deepseek-chat" style="margin-top:8px">
<div class="row" style="gap:8px;margin-top:10px"><button class="btn ghost" style="flex:1" onclick="pullModels()">拉取模型列表</button><button class="btn ghost" style="flex:1" onclick="testApi()">測試連接</button></div>
<div id="apiTestTip" style="font-size:11px;line-height:1.5;color:var(--ink-soft);margin:8px 0 4px;white-space:pre-wrap"></div>
<div class="row" style="gap:8px"><button class="btn full" onclick="saveApi(${i})">保存</button><button class="btn full ghost" onclick="closeModal()">取消</button></div>`)}
async function pullModels(){const u=document.getElementById('fu').value,k=document.getElementById('fk').value;if(!u||!k)return toast('先填地址和密鑰');const s=document.getElementById('fm');s.innerHTML='<option>拉取中…</option>';try{const m=await fetchModels(u,k);s.innerHTML=m.map(x=>`<option value="${x}">${x}</option>`).join('')}catch(e){s.innerHTML='<option value="">失敗</option>';toast(friendly(e))}}
async function testApi(){
  const u=document.getElementById('fu').value.trim(),k=document.getElementById('fk').value.trim();
  const m=(document.getElementById('fmManual').value||'').trim()||(document.getElementById('fm').value||'').trim();
  const tip=document.getElementById('apiTestTip');
  if(!u||!k){if(tip)tip.textContent='先填地址和密鑰再測試。';return;}
  if(tip)tip.textContent='正在測試…（模型：'+(m||'默認')+'）';
  const t0=Date.now();
  try{
    let lastErr=null;
    for(const b of cands(u)){
      try{
        const r=await fetch(b+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+k},body:JSON.stringify({model:m||'gpt-3.5-turbo',messages:[{role:'user',content:'hi'}],max_tokens:8,temperature:0})});
        const txt=await r.text();
        if(!r.ok){lastErr=new Error('HTTP '+r.status+'：'+txt.slice(0,120));continue;}
        let rep='';try{const d=JSON.parse(txt);rep=(d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content)||'';}catch(e){}
        if(tip)tip.textContent='連接成功 · '+(Date.now()-t0)+'ms · 回覆：'+(rep?rep.slice(0,30):'（空）');
        return;
      }catch(e){lastErr=e;}
    }
    throw lastErr||new Error('沒有可用地址');
  }catch(e){
    if(tip)tip.textContent='連接失敗：'+(e&&e.message?e.message:e)+'\n（可能是密鑰/模型名不對，或瀏覽器攔截了跨域）';
  }
}
function saveApi(i){const o={name:document.getElementById('fn').value,url:document.getElementById('fu').value,key:document.getElementById('fk').value,model:(document.getElementById('fmManual').value||'').trim()||document.getElementById('fm').value,temperature:0.8,active:false};if(!o.url||!o.key)return toast('地址和密鑰必填');if(i>=0){o.active=apis[i].active;apis[i]=o}else{if(!apis.length)o.active=true;apis.push(o)}save();closeModal();renderApi()}
const activeApi=()=>apis.find(a=>a.active)||apis[0];

