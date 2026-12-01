// ===== 對話美化 =====
const CHAT_BGS=[
{name:'預設',val:''},
{name:'冷灰Ins',val:'linear-gradient(180deg,#f3f4f6,#e5e7eb)'},
{name:'柔粉甜系',val:'linear-gradient(180deg,#fff0f3,#ffe3e8)'},
{name:'鼠尾草綠',val:'linear-gradient(180deg,#f0f4ee,#e1eae0)'},
{name:'暖杏微光',val:'linear-gradient(180deg,#fdf6ed,#f5e6d3)'},
{name:'微光暮藍',val:'linear-gradient(180deg,#edf2f7,#dbe4ee)'}
];

const BUBBLE_STYLES=[
{id:'imessage',name:'iMessage 經典藍',desc:'iOS 原生圓角，清爽高亮',ubg:'linear-gradient(180deg,#2997ff,#007aff)',abg:'#e9e9eb'},
{id:'wechat',name:'微信 經典綠',desc:'經典氣泡小尾巴，乾淨親切',ubg:'#95ec69',abg:'#ffffff'},
{id:'whatsapp',name:'WhatsApp 護眼綠',desc:'雙勾已讀標記，簡約自然',ubg:'#dcf8c6',abg:'#ffffff'},
{id:'ins',name:'Instagram 炫彩',desc:'漸變紫紅，極簡高級',ubg:'linear-gradient(135deg,#f09433,#dc2743,#bc1888)',abg:'#ffffff'},
{id:'morandi',name:'莫蘭迪 治癒綠',desc:'溫潤復古，文藝舒適',ubg:'#8a9a7c',abg:'#fbf8f5'},
{id:'dark',name:'極簡曜石黑',desc:'黑白反差，乾淨冷冽',ubg:'#222222',abg:'#f1f1f3'},
{id:'custom',name:'自定義色彩',desc:'自由調試專屬氣泡',ubg:'#007aff',abg:'#e9e9eb'}
];

function toggleReadStatus(){
if(!cur)return;
cur.showReadStatus=!(cur.showReadStatus!==false);
document.getElementById('drwReadToggle').classList.toggle('on',cur.showReadStatus);
save();
renderMsgs();
}

function renderChatBeautyTab(){
if(!cur)return;
document.getElementById('drwReadToggle').classList.toggle('on',cur.showReadStatus!==false);

const timeMode = cur.timeDisplay || 'center';
const btnCenter = document.getElementById('tbTimeCenter');
const btnSide = document.getElementById('tbTimeSide');
const btnNone = document.getElementById('tbTimeNone');
if(btnCenter && btnSide && btnNone){
  btnCenter.className = `btn sm ${timeMode==='center'?'':'ghost'}`;
  btnSide.className = `btn sm ${timeMode==='side'?'':'ghost'}`;
  btnNone.className = `btn sm ${timeMode==='none'?'':'ghost'}`;
}

const bgG=document.getElementById('chatBgGrid');
bgG.innerHTML=CHAT_BGS.map(b=>{
const sel=(cur.chatBg||'')===b.val;
return`<div class="bg-opt ${sel?'sel':''}" style="background:${b.val||'var(--bg)'}" onclick="setChatBg('${b.val}')"><span>${b.name}</span></div>`;
}).join('');

const bl=document.getElementById('bubbleStyleList');
const curSt=cur.bubbleTheme||'imessage';
bl.innerHTML=BUBBLE_STYLES.map(s=>{
const sel=curSt===s.id;
return`<div class="style-opt ${sel?'sel':''}" onclick="setBubbleTheme('${s.id}')">
  <div><div class="title">${s.name}</div><div style="font-size:10px;color:var(--ink-soft)">${s.desc}</div></div>
  <div class="style-prev"><div class="sp-bub" style="background:${s.ubg}"></div><div class="sp-bub" style="background:${s.abg};border:1px solid #ddd"></div></div>
</div>`;
}).join('');

const cBox=document.getElementById('customBubbleBox');
cBox.style.display=curSt==='custom'?'block':'none';
if(curSt==='custom'&&cur.customBubble){
document.getElementById('cbUserBg').value=cur.customBubble.userBg||'#007aff';
document.getElementById('cbUserCol').value=cur.customBubble.userColor||'#ffffff';
document.getElementById('cbAiBg').value=cur.customBubble.aiBg||'#e9e9eb';
document.getElementById('cbAiCol').value=cur.customBubble.aiColor||'#000000';
}
}

function setChatBg(val){
if(!cur)return;
cur.chatBg=val;save();
applyChatStyle();
renderChatBeautyTab();
}
function clearChatBg(){setChatBg('')}
function uploadChatBg(inp){
const f=inp.files[0];if(!f)return;
compressHD(f,1440,d=>{setChatBg('url('+d+')');toast('背景已換（高清）');});
}

function setBubbleTheme(t){
if(!cur)return;
cur.bubbleTheme=t;
if(t==='custom'&&!cur.customBubble){
cur.customBubble={userBg:'#007aff',userColor:'#ffffff',aiBg:'#e9e9eb',aiColor:'#000000',radius:'18px 18px 4px 18px'};
}
save();
applyChatStyle();
renderChatBeautyTab();
}

function applyCustomBubbleColors(){
if(!cur)return;
cur.customBubble={
userBg:document.getElementById('cbUserBg').value,
userColor:document.getElementById('cbUserCol').value,
aiBg:document.getElementById('cbAiBg').value,
aiColor:document.getElementById('cbAiCol').value,
radius:'18px 18px 4px 18px'
};
save();
applyChatStyle();
toast('自定義氣泡色彩已生效');
}

function applyChatStyle(){
if(!cur)return;
const win=document.getElementById('chatwin');
if(cur.chatBg){
win.style.backgroundImage=cur.chatBg.startsWith('url')||cur.chatBg.startsWith('linear')?cur.chatBg:`url(${cur.chatBg})`;
win.classList.add('has-bg');
}else{
win.style.backgroundImage='';
win.classList.remove('has-bg');
}
win.className='has-bg-check';
if(cur.chatBg)win.classList.add('has-bg');
const st=cur.bubbleTheme||'imessage';
win.classList.add('bubble-'+st);

if(st==='custom'&&cur.customBubble){
win.style.setProperty('--cb-ubg',cur.customBubble.userBg);
win.style.setProperty('--cb-ucol',cur.customBubble.userColor);
win.style.setProperty('--cb-abg',cur.customBubble.aiBg);
win.style.setProperty('--cb-acol',cur.customBubble.aiColor);
win.style.setProperty('--cb-radius',cur.customBubble.radius||'18px');
}
}

