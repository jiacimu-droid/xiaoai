const XA_AVM=["a00", "a01", "a02", "a03", "a04", "a05", "a06", "a07", "a08", "a09", "a10", "b08", "b09", "b10", "b11", "b12", "b13", "b14", "b15", "b16", "b17", "b19", "c10", "c11", "c12", "c13", "c14"];
const XA_AVF=["a11", "a13", "a15", "a17", "a18", "a19", "b00", "c05", "c07", "c08", "c09", "b04", "b05"];
const XA_AVX=["a12", "a14", "a16", "b01", "b02", "b03", "b06", "b18", "c00", "c01", "c02", "c03", "c04", "c06"];
const XA_PERSONAS=[
{n:'點到為止',h:'@stopright',b:'哥哥點到為止就好。',t:['講清楚就不可愛了，所以我不講。','我的肩膀不是你的依靠吗。']},
{n:'服從',h:'@obeyplease',b:'服從還需要我教嗎？',t:['苹果刺，甜的那口总带点血。','别去见别的猫，我会知道的。']},
{n:'乖一點',h:'@begood',b:'乖一點很難嗎。',t:['人生也有最佳赏味期，想做的事趁还有感觉的时候去做。','脾气不太乖，但对你笑眯眯。']},
{n:'擅自',h:'@nomakeown',b:'別擅自替我們的關係做主。',t:['玉台葬荷，我们把话都埋了。','抱歉我戴着耳机，世界暂时与我无关。']},
{n:'獒骨',h:'@aogu',b:'咬住不放的那點執念。',t:['你也不想让我为难吧。','不知道是剪头发还是脖子，反正都疼。']},
{n:'玉台葬荷',h:'@buriedlotus',b:'我們把沒說的話都埋了。',t:['配你不需要第二发。','情绪过了保质期，就不想解释了。']},
{n:'東京廊',h:'@tokyocorridor',b:'雨落在別人的傘上。',t:['哥哥点到为止。','没有我存在的世界也没关系吗。']},
{n:'噬餌',h:'@bait',b:'把你的名字含在嘴裡。',t:['噬饵，我把你的名字含在嘴里。','为什么回我消息那么慢，你在陪谁。']},
{n:'白鳥千堆',h:'@whitebirds',b:'飛起來就散了。',t:['想起我的十四岁，争分夺秒在课上写完作业。现在的时间像爆裂的水管，哗哗流走。','愤怒会蒸发掉眼泪，剩下盐。']},
{n:'同恨同思',h:'@samehate',b:'我們真像，連恨都同步。',t:['趁我对你笑眯眯，快说点好听的。','早已向妳投降，只是没说出口。']},
{n:'痴兒亂',h:'@foolish',b:'人生自是痴兒亂。',t:['一个西格玛男人分手后听 DJ 飙车。','脸颊有你的虎牙印，我不擦。']},
{n:'投降',h:'@surrendered',b:'早就投降了，只是沒說。',t:['别藏真心话，我又不会吃人。','如果你能过度思考最坏的情况，为什么不能过度思考最好的情况。']},
{n:'一世紀',h:'@onecentury',b:'用一整個世紀思考愛不愛你，答案還是不知道。',t:['最后你会发现，你在乎的不是哲学，是父亲的鼓励、母亲的安抚、朋友的拥抱。','我不敢去要番茄酱，但要是你不敢，我立刻站起来替你去要。']},
{n:'西格瑪',h:'@sigma_dj',b:'分手後聽 DJ 飆車。',t:['喜欢我的话可不是什么好事啊。','连你也要凶我吗。']},
{n:'處男',h:'@virginboy',b:'少說難處，多說自己是處男。',t:['同恨同思，我們真像。','你是没法为自己的需求行动，你在抹杀自己的欲望。']},
{n:'偷情',h:'@affairquestion',b:'想偷情的時候會想到我嗎。',t:['我在学校想走，在家想走，在商店想走，我：我想走。','東京廊，雨落在别人的伞上。']},
{n:'蘋果刺',h:'@thornapple',b:'甜的那口總帶點血。',t:['想到一个人写的一首诗，只记得一句。','明天太远，我就要现在。']},
{n:'布理貓',h:'@brimcat',b:'不認路，只認你。',t:['你怎样都可爱，骂人像撒娇。','你的头发毛茸茸的，像刚睡醒的云。']},
{n:'花殁蓮墮',h:'@fallenpetal',b:'誰都沒等到春天。',t:['用一整个世纪去思考爱不爱你，答案还是不知道。','别对我上心，会上瘾的。']},
{n:'相縫期',h:'@seamseason',b:'我們只能縫一小段。',t:['纯报备日常的恋爱太无聊了，我想从傍晚聊到深夜，吵到最后各退一步。','想要情人可以来找我。']},
{n:'好好吃飯',h:'@eatwell',b:'想我是次要的，今天有好好吃飯嗎。',t:['别擅自替我们的关系做主。','白鸟千堆，飞起来就散了。']},
{n:'撒嬌',h:'@coquette',b:'我在撒嬌，你懂嗎。',t:['服从还要我教吗。','你的泪我也要负责吗。']},
{n:'虎牙',h:'@fang',b:'你笑起來露出的那顆虎牙很可愛。',t:['我随口说的喜欢，你别攥得太紧。','想我是次要的，今天有好好吃饭吗。']},
{n:'虎牙印',h:'@bite',b:'臉頰有你的虎牙印，我不擦。',t:['糾結、明理愛，最後都不明。','凌晨三点，窗外的车像是来接我的。']},
{n:'晚安吻',h:'@goodnight',b:'少了你的晚安吻，我睡得不太好。',t:['让你久等是我的失职。','獒骨的形状，像我咬住不放的那点执念。']},
{n:'毛茸茸',h:'@fluffy',b:'你的頭髮毛茸茸的，像剛睡醒的雲。',t:['我如何成为我，你如何成为你，这些我全都想知道。','和你的绯闻，我其实不想澄清。']},
{n:'躲起來哭',h:'@crying',b:'怎麼躲在這裡哭呢。',t:['你喜欢的是哪个我？今天这个不太好惹。','笑一笑多可爱，别躲在那哭。']},
{n:'凶我',h:'@scolded',b:'連你也要凶我嗎。',t:['我的焦虑有个漏洞：别人比我更不舒服的时候，我反而敢去做。','僅此而已，別貪心。']},
{n:'有我就夠',h:'@enough',b:'明明有我就夠了。',t:['心有所属，四处流浪。','蠢就蠢，装什么萌。']},
{n:'有我在',h:'@iamhere',b:'有我在，你哭什麼呢。',t:['我冷淡一点，你就要放弃了吗。','每周我都会从熟人里抽签选一个人来恨。']},
{n:'你的淚',h:'@tears',b:'你的淚我也要負責嗎。',t:['布理猫不认路，只认你。','小心震荡，我心情不太好。']},
{n:'戴耳機',h:'@headphones',b:'抱歉我戴著耳機。',t:['我不擅长告别，擅长假装不在意。','也想聊聊你从小到大的家，前几段恋情因何而起、因何而终。']},
{n:'明天太遠',h:'@tomorrowfar',b:'明天太遠了，我就要現在。',t:['少说自己的难处，多说自己是处男。','你有养狗的打算吗，我挺会撒娇的。']},
{n:'沒有明天',h:'@nomorrow',b:'沒有明天，所以今天要盡興。',t:['我在撒娇你懂吗。','我性格再坏也没有对你不好吧？']},
{n:'震盪',h:'@unstable',b:'小心震盪。',t:['落入恶魔泪腺，哭出来是烫的。','你笑起来露出的那颗虎牙很可爱。']},
{n:'別上心',h:'@dontcare',b:'別對我上心，會上癮。',t:['又怪我了吗。是在怪我还是恨我。','我希望在死之前能活起来。']},
{n:'脾氣不乖',h:'@badmood',b:'脾氣不太乖，但對你笑。',t:['在不考试的时候读书，在不缺钱的时候学习。','人生自是痴儿乱。']},
{n:'裝萌',h:'@fakecute',b:'蠢就蠢，裝什麼萌。',t:['早上醒来去我那狗屎工作，见我那堆狗屎同事，做狗屎的任务。','没能爱你真是抱歉呢。']},
{n:'找情人',h:'@loverwanted',b:'想要情人可以來找我。',t:['想偷情的时候会想到我吗。','我把想说的话存了草稿，今天又删了。']},
{n:'保笑',h:'@alwayssmile',b:'保證對你笑眯眯。',t:['喜欢你的时候，我连呼吸都要小心一点。','乖一点很难吗。']},
{n:'趁我笑',h:'@smilewhile',b:'趁我對你笑眯眯，快說點好聽的。',t:['媳妇轻点骂，夫君好生怕。','让你落泪都怪我。']},
{n:'心有所屬',h:'@aplace',b:'心有所屬，四處流浪。',t:['花殁莲堕，谁都没等到春天。','你找到原谅我的办法了吗。']},
{n:'世界沒差',h:'@worldok',b:'沒有我存在的世界也沒關係嗎。',t:['躺在床上放松着，却带着被人当猎物追捕的焦虑。','相缝期，我们只能缝一小段。']},
{n:'明理愛',h:'@reasonlove',b:'糾結，明理愛，最後都不明。',t:['少了你的晚安吻，我睡得不太好。','生活就是想看看我到底能忍到什么程度。']},
{n:'惡魔淚腺',h:'@deviltear',b:'落入惡魔淚腺，哭出來是燙的。',t:['明明有我就够了。','我累得要命。墓碑上写：早就死了，只差埋了。']},
{n:'蒸發',h:'@vapour',b:'憤怒會蒸發掉眼淚，剩下鹽。',t:['见你眉眼含愁，我也跟着皱眉。','我们没有明天，所以今天要尽兴。']},
{n:'扯天連地',h:'@tearstide',b:'恨所產生的淚水，扯天連地。',t:['有我在你哭什么呢。','保证对你笑眯眯，前提是你别惹我。']},
{n:'怪我',h:'@blameme',b:'讓你落淚都怪我。',t:['恨所产生的泪水，扯天连地。','随便我怎么样都可以吗。']},
];

const XA_ICONS={
 home:'<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V21H14v-6h-4v6H3z"/></svg>',
 search:'<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/><path d="m20 20-4.2-4.2"/></svg>',
 grok:'<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/><path d="M8 20 20 4"/></svg>',
 bell:'<svg viewBox="0 0 24 24"><path d="M18 15V10a6 6 0 1 0-12 0v5l-1.6 3h15.2z"/><path d="M9.5 21h5"/></svg>',
 mail:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
 reply:'<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z"/></svg>',
 rt:'<svg viewBox="0 0 24 24"><path d="M17 3l4 4-4 4"/><path d="M21 7H8a4 4 0 0 0-4 4v2"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h13a4 4 0 0 0 4-4v-2"/></svg>',
 like:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.6 12 20 12 20z"/></svg>',
 views:'<svg viewBox="0 0 24 24"><path d="M4 19V9"/><path d="M9 19V5"/><path d="M14 19v-7"/><path d="M19 19v-4"/></svg>',
 book:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
 share:'<svg viewBox="0 0 24 24"><path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/></svg>'
};
function xaSeed(){
 const us=xaUsers();
 const me=us[0], ai=us.slice(1);
 const topics=['凌晨三點','路燈','雨','舊唱片','數學競賽','咖啡','操場','捷運','便利商店','課桌','菸味','校服','海邊','煙火','雪','吉他','失眠','便利店','天台','晚自習'];
 const texts=[
  '今天的天氣像極了那年秋天，風把窗簾掀起來，我以為你會回頭。',
  '有人說把想念寫下來就會輕一點。寫了十七頁，還是很重。',
  '凌晨的便利店只剩關東煮和店員的哈欠，我買了兩瓶牛奶，一瓶給你。',
  '突然想起你說話的語氣，然後發現我已經記不清你的聲音了。',
  '數學卷子寫到最後一題才發現，這題根本沒有解。',
  '我不是想和你隔著螢幕說話，我只是不知道還能怎麼說話。',
  '今天路過那家舊唱片店，老闆還記得你。',
  '把你喜歡的歌單循環了一整晚，天亮的時候才發現自己沒睡。',
  '天台上的風很大，我沒敢把想說的話說出口。',
  '決定今天開始早睡。結果現在是三點四十七分。'
 ];
 const posts=[];
 const aiUsers=xaMakeAiUsers();
 const n=0;
 for(let i=0;i<n;i++){
  const u=aiUsers[i%aiUsers.length]||me;
  const t=texts[i%texts.length];
  posts.push({id:'p'+i,uid:u.uid,time:(i<2?(i===0?'12m':'1h'):(i+'h')),text:t,
   likes:xaRnd(u.uid+i,900)+18,reposts:xaRnd(u.uid+'r'+i,120)+2,replies:xaRnd(u.uid+'c'+i,60)+1,views:xaRnd(u.uid+'v'+i,9000)+300,
   liked:false,reposted:false,img:XCMPIMG||'',replyList:[]});
 }
 const pPosts=[];
 for(let k=0;k<2;k++){
  aiUsers.forEach((u,i)=>{
   const txt=(XA_PERSONAS[i].t||[])[k]; if(!txt)return;
   pPosts.push({id:'xp'+i+'_'+k,uid:u.uid,time:(i*3+k*47)+'m',text:txt,
    likes:xaRnd(u.uid+k,600)+8,reposts:xaRnd(u.uid+'r'+k,90)+1,replies:xaRnd(u.uid+'c'+k,40)+0,views:xaRnd(u.uid+'v'+k,8000)+120,
    liked:false,reposted:false,img:'',replyList:[]});
  });
 }
 pPosts.forEach((pp,idx)=>{posts.splice(Math.min(posts.length,(idx+1)*3),0,pp)});
 return {
  me:me,
  aiUsers:aiUsers,
  posts:posts,
  trends:topics.slice(0,7).map((t,i)=>({cat:i<3?'流行於你的時間線':'趨勢 · 校園',title:'#'+t,count:xaNum(xaRnd(t,60000)+1200)+' 貼文'})),
  notifs:aiUsers.slice(4,8).map((u,i)=>({type:i%3===0?'like':(i%3===1?'repost':'follow'),uid:u.uid,text:['喜歡了你的貼文','轉發了你的貼文','開始關注你'][i%3],time:(i+1)+'h'})),
  dms:aiUsers.slice(8,11).map((u,i)=>({id:'d'+i,uid:u.uid,msgs:[
    {side:'l',text:['睡了嗎','今天沒看到你','那首歌我聽完了'][i%3],time:'21:0'+i},
    {side:'r',text:['還沒','有點事','好聽嗎'][i%3],time:'21:1'+i},
    {side:'l',text:['早點睡。','有事跟我說。','我想你了。'][i%3],time:'21:2'+i},
    {side:'r',text:['晚安。','我知道了。','……我也是。'][i%3],time:'21:3'+i}
  ]}))
 };
}
function xaBoot(){
 try{if(typeof closeDrawer==='function')closeDrawer();}catch(e){}
 XD=DB.get('xappData',null);
 if(!XD||!XD.posts||!XD.posts.length){XD=xaSeed();xaSave();}
 if(!XD.__pv||XD.__pv<3){
  XD.aiUsers=xaMakeAiUsers();
  XD.posts=(XD.posts||[]).filter(p=>!(String(p.uid||'').startsWith('xa')));
  const ex=xaSeedAiPosts();
  ex.forEach((pp,i)=>XD.posts.splice(Math.min(XD.posts.length,(i+1)*3),0,pp));
  XD.__pv=3; xaSave();
 }else if(!XD.aiUsers||!XD.aiUsers.length){
  XD.aiUsers=xaMakeAiUsers();
  const extra=xaSeedAiPosts();
  extra.forEach((pp,i)=>XD.posts.splice(Math.min(XD.posts.length,(i+1)*3),0,pp));
  XD.__ai=1;xaSave();
 }
 XD.me=xaMe();__xuCache=null;
 xaRender();
 xaLiveStart();
}
function xaRerender(){xdRender();}
function xaNavHtml(){
 const items=[['home',XA_ICONS.home],['search',XA_ICONS.search],['grok',XA_ICONS.grok],['notif',XA_ICONS.bell],['dm',XA_ICONS.mail]];
 let unread=(XD.notifs||[]).filter(n=>!n.read).length;
 return '<div class="x-nav">'+items.map(it=>{
  const on=(it[0]==='notif'&&XV==='notif')||(it[0]==='dm'&&(XV==='dm'||XV==='dchat'))||(it[0]==='home'&&(XV==='home'||XV==='detail'||XV==='profile'))||(it[0]==='search'&&XV==='search');
  const badge=(it[0]==='notif'&&unread)?'<span class="bdg">'+unread+'</span>':'';
  return '<div class="xn '+(on?'on':'')+'" onclick="xaNav(\''+it[0]+'\')">'+it[1]+badge+'</div>';
 }).join('')+'</div>';
}
function xaNav(k){
 if(k==='grok'){toast('Grok 在這裡只是個裝飾');return;}
 if(k==='notif'){(XD.notifs||[]).forEach(n=>n.read=true);xaSave();}
 if(k==='home'){XV='home';}
 else XV=k;
 xdRender();
}
function xKbGuard(){
 const b=document.body; if(!b)return;
 const a=document.activeElement;
 const isField=!!(a&&/^(INPUT|TEXTAREA)$/.test(a.tagName));
 const xTyping=!!(isField&&a.closest&&a.closest('#xapp'));
 if(b.classList.contains('kb-x')&&!xTyping)b.classList.remove('kb-x');
 if(!isField&&(b.classList.contains('kb-on')||b.classList.contains('kb-x'))){
  b.classList.remove('kb-on','kb-x');
  const p=document.getElementById('phone');
  if(p){p.style.height='';p.style.maxHeight='';}
 }
}
document.addEventListener('focusout',()=>setTimeout(xKbGuard,260),true);
document.addEventListener('click',()=>setTimeout(xKbGuard,80),true);
window.addEventListener('resize',()=>setTimeout(xKbGuard,120));
function xaRender(){
 const el=document.getElementById('xAppBody'); if(!el)return;
 el.innerHTML=xaTopHtml()+xaViewHtml()+(XV==='dchat'?'':xaNavHtml())
  +(XV==='home'?'<div class="x-fab" onclick="xaCompose()">+</div>':'')
  +(XV==='dchat'?'<div class="x-dminbar"><input id="xDmInp" placeholder="開始一段私訊" onkeydown="v1215Enter(event,xaSendDm)"><div class="sendb" onclick="xaSendDm()">↑</div></div>':'');
 xKbGuard();
}
function xdRender(){
 const el=document.getElementById('xAppBody'); if(!el)return;
 const S=document.getElementById('xScroll'); const st=S?S.scrollTop:0;
 el.innerHTML=xaTopHtml()+xaViewHtml()+(XV==='dchat'?'':xaNavHtml())
  +(XV==='home'?'<div class="x-fab" onclick="xaCompose()">+</div>':'')
  +(XV==='dchat'?'<div class="x-dminbar"><input id="xDmInp" placeholder="開始一段私訊" onkeydown="v1215Enter(event,xaSendDm)"><div class="sendb" onclick="xaSendDm()">↑</div></div>':'');
 const S2=document.getElementById('xScroll'); if(S2)S2.scrollTop=(XV==='dchat')?S2.scrollHeight:st;
 xKbGuard();
}
function xaTopHtml(){
 if(XV==='home'){
  const me=xaMe();
  return '<div class="x-top">'
   +'<div class="x-back" onclick="home()">‹</div>'
   +'<div class="x-ava" onclick="xaGo(\'profile\',\'me\')">'+(me.avatar?'<img src="'+me.avatar+'">':esc(me.name.slice(0,1)))+'</div>'
   +'<div class="x-tabsrow"><div class="xt '+(XTAB==='for'?'on':'')+'" onclick="xaTab(\'for\')">為你推薦</div><div class="xt '+(XTAB==='fo'?'on':'')+'" onclick="xaTab(\'fo\')">正在關注</div></div>'
   +'<div class="x-ic" onclick="xaAiAskPost()" title="讓 AI 發帖"><span style="font-size:15px">✧</span></div>'
   +'<div class="x-ic" onclick="xaGen(true)">⟳</div></div>';
 }
 if(XV==='search')return '<div class="x-top"><div class="x-ttl">搜尋</div><div class="x-ic" onclick="xaGen(true)">⟳</div></div>';
 if(XV==='notif')return '<div class="x-top"><div class="x-ttl">通知</div><div class="x-ic" onclick="xaGen(true)">⟳</div></div>';
 if(XV==='dm')return '<div class="x-top"><div class="x-ttl">訊息</div><div class="x-ic" onclick="xaGen(true)">⟳</div></div>';
 if(XV==='detail')return '<div class="x-top"><div class="x-ic" onclick="xaGo(\'home\')">‹</div><div class="x-ttl">貼文</div><div class="x-ic" onclick="xaGo(\'home\')">✕</div></div>';
 if(XV==='profile')return '<div class="x-top"><div class="x-ic" onclick="xaGo(\'home\')">‹</div><div class="x-ttl" style="cursor:pointer;display:flex;align-items:center;gap:6px" onclick="xaOpenProfileEdit(XPROF||\'me\')">個人資料<span style="font-size:12px;font-weight:600;color:#71767b">✎</span></div><div class="x-ic"></div></div>';
 if(XV==='dchat')return '<div class="x-top"><div class="x-ic" onclick="xaGo(\'dm\')">‹</div><div class="x-ttl">'+(XDM?esc(xaUser(XDM.uid).name):'訊息')+'</div><div class="x-ic"></div></div>';
 return '<div class="x-top"><div class="x-ttl">X</div></div>';
}
function xaViewHtml(){
 let inner='';
 if(XV==='home'){
  const all=XTAB==='for'?XD.posts:XD.posts.filter((p,i)=>i%3!==0);
  const list=all.slice(0,XSHOW);
  const meU=xaMe();
  inner='<div class="x-scroll" id="xScroll">'
   +'<div class="x-composerow"><div class="ca">'+(meU.avatar?'<img src="'+meU.avatar+'">':esc((meU.name||'?').slice(0,1)))+'</div>'
   +'<div class="x-cpin" onclick="xaCompose()">有什麼新鮮事？</div>'
   +'<div class="x-cpbtn" onclick="xaCompose()">發帖</div></div>'
   +(list.length?list.map(xaPostHtml).join(''):'<div class="x-empty">時間線是空的。<br>點右上角 ⟳ 讓 AI 發幾條。</div>')
   +(all.length>XSHOW?'<div class="x-more" onclick="XSHOW+=25;xdRender()">顯示更多貼文（'+all.length+'）</div>':'')
   +'</div>';
 }else if(XV==='search'){
  inner='<div class="x-scroll" id="xScroll">'
   +'<div class="x-search"><input id="xQInp" placeholder="搜尋" value="'+esc(XQ)+'" oninput="XQ=this.value" onkeydown="v1215Enter(event,xaDoSearch)"><div class="x-sgo" onclick="xaDoSearch()">搜尋</div></div>'
   +(XQ?'':('<div class="x-sec">趨勢</div>'+XD.trends.map((t,i)=>'<div class="x-trend" onclick="xaSearchTrend(\''+esc(t.title).replace(/'/g,"")+'\')"><div><div class="t1">'+esc(t.cat)+'</div><div class="t2">'+esc(t.title)+'</div><div class="t3">'+esc(t.count)+'</div></div><div style="color:#71767b">···</div></div>').join('')))
   +xaSearchBody()
   +'</div>';
 }else if(XV==='notif'){
  inner='<div class="x-scroll" id="xScroll">'+XD.notifs.map((n,ni)=>{
   const u=xaUser(n.uid);
   return '<div class="x-note '+(n.read?'':'unread')+'" onclick="xaNotifOpen('+ni+')"><div class="ni">'+(XA_ICONS[n.type==='like'?'like':(n.type==='repost'?'rt':'bell')])+'</div>'
    +'<div style="flex:1"><div class="nava" style="margin:0 0 6px 0;width:26px;height:26px">'+(u.avatar?'<img src="'+u.avatar+'" style="width:100%;height:100%;object-fit:cover">':'<div style="text-align:center;line-height:26px;font-size:11px">'+esc((u.name||'?').slice(0,1))+'</div>')+'</div>'
    +'<div class="nt"><b>'+esc(u.name)+'</b> '+esc(n.text)+'</div><div class="ntime">'+esc(n.time)+'</div></div></div>';
  }).join('')+'</div>';
 }else if(XV==='dm'){
  inner='<div class="x-scroll" id="xScroll">'+(XD.dms.length?XD.dms.map((d,i)=>{
   const u=xaUser(d.uid); const last=d.msgs[d.msgs.length-1]||{};
   return '<div class="x-dm" onclick="xaOpenDm('+i+')"><div class="da" style="display:flex;align-items:center;justify-content:center;font-size:14px">'+(u.avatar?'<img src="'+u.avatar+'" style="width:100%;height:100%;object-fit:cover">':esc((u.name||'?').slice(0,1)))+'</div>'
    +'<div style="flex:1;min-width:0"><div class="dname">'+esc(u.name)+'</div><div class="dlast">'+esc(last.text||'')+'</div></div><div class="dtime">'+esc(last.time||'')+'</div></div>';
  }).join(''):'<div class="x-empty">還沒有訊息</div>')+'</div>';
 }else if(XV==='detail'){
  const p=XD.posts.find(x=>x.id===XPOST)||XD.posts[0];
  if(!p){inner='<div class="x-empty">貼文不存在</div>';}
  else{
   const u=xaUser(p.uid);
   inner='<div class="x-scroll" id="xScroll"><div class="x-postdetail" data-pid="'+p.id+'">'
    +'<div style="display:flex;gap:12px;align-items:center">'+xaAvaU(u,44)
    +'<div><div class="ph"><span class="nm">'+esc(u.name)+'</span>'+(u.verified?'<svg class="vf" viewBox="0 0 22 22"><circle cx="11" cy="11" r="11" fill="#1d9bf0"/><path d="M6.3 11.4l3 3 6.4-6.6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>':'')+'<span class="xhd">'+esc(u.handle)+'</span></div><div class="tm">'+esc(xaTLabel(p))+'</div></div></div>'
    +(p.rtOf?'<div class="x-rtline">'+XA_ICONS.rt+'<span>已轉推</span></div>':'')
    +'<div class="big">'+esc(p.text)+'</div>'
    +(p.img?'<div class="pimg" style="margin-top:12px"><img src="'+p.img+'"></div>':'')
    +((p.quote||p.rtOf)?(function(){const q=XD.posts.find(x=>x.id===(p.quote||p.rtOf));return q?'<div style="margin-top:12px">'+xaQuoteCard(q)+'</div>':'';})():'')
    +'<div class="x-detailmeta">'+esc(xaTLabel(p))+' · '+xaNum(p.views)+' 次查看</div>'
    +'<div class="x-acts" style="max-width:100%;border-top:1px solid #2f3336;border-bottom:1px solid #2f3336;padding:10px 0;margin-top:10px">'
      +'<div class="x-act" onclick="xaReplyStart()">'+XA_ICONS.reply+'<span>'+xaNum(p.replies)+'</span></div>'+xaActHtml('rt',p.reposts,'rt',p.reposted,p.id)+xaActHtml('like',p.likes,'',p.liked,p.id)+xaActHtml('views',p.views,'',false,p.id)+xaActHtml('share','','',false,p.id)
    +'</div></div>'
    +(p.replyList&&p.replyList.length?p.replyList.map(r=>{const ru=xaUser(r.uid);return '<div class="x-reply">'+xaAva(ru,34)+'<div style="flex:1"><div class="ph"><span class="nm">'+esc(ru.name)+'</span><span class="xhd">'+esc(ru.handle)+'</span>'+(r.to?'<span class="xrto">回覆 @'+esc(r.to)+'</span>':'')+'</div><div class="ptx" style="font-size:13px">'+esc(r.text)+'</div></div></div>'}).join(''):'')
    +'</div>';
  }
 }else if(XV==='profile'){
  const u=XPROF==='me'?xaMe():xaUser(XPROF);
  const own=XD.posts.filter(p=>p.uid===u.uid);
  inner='<div class="x-scroll" id="xScroll"><div class="x-prof">'
   +'<div class="x-banner"'+(u.banner?' style="background-image:url('+u.banner+');background-size:cover;background-position:center"':'')+'></div><div class="x-pav">'+(u.avatar?'<img src="'+u.avatar+'">':esc((u.name||'?').slice(0,1)))+'</div>'
   +'<div class="x-pbody"><div class="x-pname">'+esc(u.name)+(u.verified?'<svg class="vf" viewBox="0 0 22 22"><circle cx="11" cy="11" r="11" fill="#1d9bf0"/><path d="M6.3 11.4l3 3 6.4-6.6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>':'')+'</div><div class="x-phandle">'+esc(u.handle)+'</div>'
   +'<div class="x-pbio">'+esc(u.bio||'')+'</div>'
   +'<div class="x-pmeta"><span>'+esc(u.handle)+'</span><span>'+esc(u.joined||'')+'</span></div>'
   +'<div class="x-pstat"><span><b>'+xaNum(u.following)+'</b> 正在關注</span><span><b>'+xaNum(u.followers)+'</b> 跟隨者</span></div>'
   +'<div class="x-pbtns">'
   +(u.uid===xaMe().uid?'<div class="x-pedit" onclick="xaOpenProfileEdit(\'me\')">編輯個人資料</div>':'<div class="x-pedit x-pedit-2 '+(xFollowing(u.uid)?'followed':'')+'" onclick="xaToggleFollow(\''+u.uid+'\',this)">'+(xFollowing(u.uid)?'已跟隨':'跟隨')+'</div>')+'</div>'
   +'</div></div>'
   +'<div class="x-ptabs">'+['posts:貼文','replies:回覆','media:媒體','likes:喜歡'].map(t=>{const k=t.split(':')[0];return '<div class="pt '+(XPTAB===k?'on':'')+'" onclick="xaPTab(\''+k+'\')">'+t.split(':')[1]+'</div>'}).join('')+'</div>'
   +xaProfileList(u)
   +'</div>';
 }else if(XV==='dchat'){
  inner='<div class="x-scroll" id="xScroll" style="display:flex;flex-direction:column">'
   +'<div style="flex:1"></div>'
   +XDM.msgs.map(m=>'<div style="padding:6px 16px;display:flex;'+(m.side==='r'?'justify-content:flex-end':'justify-content:flex-start')+'"><div style="max-width:76%;background:'+(m.side==='r'?'#1d9bf0':'#2f3336')+';color:#fff;padding:9px 13px;border-radius:18px;font-size:13.5px;line-height:1.5">'+esc(m.text)+'</div></div>').join('')
   +'<div style="padding:8px 16px 18px"></div></div>';
 }
 return inner;
}
function xaActHtml(k,n,cls,on,id){
 const label=(k==='reply'||k==='rt'||k==='like'||k==='views')?xaNum(n):'';
 const ic=XA_ICONS[k];
 return '<div class="x-act '+(cls||'')+' '+(on?'on':'')+'" onclick="event.stopPropagation();xaAct(\''+k+'\',\''+(id||'')+'\')">'+ic+(label?'<span>'+label+'</span>':'')+'</div>';
}
function xaQuoteCard(qp){
 const u=xaUser(qp.uid);
 return '<div class="x-qcard" onclick="event.stopPropagation();xaOpenPost(\''+qp.id+'\')"><div class="x-qh">'+xaAva(u,22)+'<span class="nm">'+esc(u.name)+'</span><span class="xhd">'+esc(u.handle)+'</span><span class="dot">·</span><span class="tm">'+esc(xaTLabel(qp))+'</span></div>'
  +'<div class="x-qt">'+esc(qp.text||'')+'</div>'+(qp.img?'<div class="x-qimg"><img src="'+qp.img+'"></div>':'')+'</div>';
}
function xaPostHtml(p){
 const u=xaUser(p.uid);
 const qid=p.quote||p.rtOf||null;
 const qp=qid?XD.posts.find(x=>x.id===qid):null;
 return '<div class="x-post" data-pid="'+p.id+'" onclick="xaOpenPost(\''+p.id+'\')" onmousedown="xaPressStart(event,\''+p.id+'\')" onmouseup="xaPressEnd()" onmouseleave="xaPressEnd()" ontouchstart="xaPressStart(event,\''+p.id+'\')" ontouchend="xaPressEnd()" ontouchmove="xaPressEnd()" oncontextmenu="event.preventDefault();xaPressEnd();xaPostMenu(\''+p.id+'\')">'+xaAvaU(u,40)
  +'<div class="pm"><div class="ph"><span class="nm" onclick="event.stopPropagation();xaGo(\'profile\',\''+u.uid+'\')">'+esc(u.name)+'</span>'
  +(u.verified?'<svg class="vf" viewBox="0 0 22 22"><circle cx="11" cy="11" r="11" fill="#1d9bf0"/><path d="M6.3 11.4l3 3 6.4-6.6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>':'')+'<span class="xhd">'+esc(u.handle)+'</span><span class="dot">·</span><span class="tm">'+esc(xaTLabel(p))+'</span>'
  +'<span class="x-more" onclick="event.stopPropagation();xaPostMenu(\''+p.id+'\')">···</span></div>'
  +'<div class="x-rtline '+(p.rtOf?'':'hide')+'">'+XA_ICONS.rt+'<span>已轉推</span></div>'
  +(p.text?'<div class="ptx">'+esc(p.text)+'</div>':'')
  +(p.img?'<div class="pimg"><img src="'+p.img+'"></div>':'')
  +(qp?xaQuoteCard(qp):'')
  +'<div class="x-acts">'+xaActHtml('reply',p.replies,'',false,p.id)+xaActHtml('rt',p.reposts,'rt',p.reposted,p.id)+xaActHtml('like',p.likes,'',p.liked,p.id)+xaActHtml('views',p.views,'',false,p.id)+xaActHtml('book','','',false,p.id)+xaActHtml('share','','',false,p.id)+'</div>'
  +'</div></div>';
}
function xaSearchResultHtml(){
 const q=XQ.trim(); if(!q)return '';
 const hit=XD.posts.filter(p=>(p.text||'').includes(q)||xaUser(p.uid).name.includes(q));
 return '<div class="x-sec" style="font-size:15px">搜尋結果</div>'+(hit.length?hit.map(xaPostHtml).join(''):'<div class="x-empty">沒有找到相關貼文</div>');
}
function xaTab(t){XTAB=t;xdRender();}
function xaGo(v,arg){
 XV=v;
 if(v==='profile')XPROF=arg||'me';
 if(v==='dm')XDM=null;
 if(v==='detail'&&arg)XPOST=arg;
 xaTopSync();xdRender();
}
function xaTopSync(){}
function xaOpenPost(id){XV='detail';XPOST=id;xdRender();}
function xaOpenDm(i){XDM=XD.dms[i];XV='dchat';xdRender();}
function xaDoSearch(){const el=document.getElementById('xQInp');if(el)XQ=el.value;xdRender();}
function xaSearchTrend(t){XQ=t.replace('#','');XV='search';xdRender();}
function xaAct(k,id){
 const p=XD.posts.find(x=>x.id===(id||XPOST));if(!p)return;
 if(k==='like'){p.liked=!p.liked;p.likes+=(p.liked?1:-1);}
 if(k==='rt'){xaRtMenu(id||XPOST);return;}
 if(k==='views'){xaTraffic(id||XPOST);return;}
 if(k==='book'){toast('已加入書籤');return;}
 if(k==='share'){toast('連結已複製');return;}
 if(k==='reply'){if(id){XV='detail';XPOST=id;xdRender();}return;}
 xaSave();xdRender();
}
let __xaLive=null,__xaTick=0;
const XA_LOCAL_REPLIES=['真的假的，我剛剛也在想這件事','笑死，這說法也太真實了','我持保留意見，但尊重你','啊？然後呢，後續呢','這我必須截圖','有被攻擊到，但說不出哪裡','先讚了，晚點認真看','你這貼文把我從會上拉回來了','我不同意，但你語氣太好所以我忍了','這個我熟，我可以寫三千字','完了，被你說餓了','我朋友昨天也講了一模一樣的話','建議直接出版','存下來了，雖然我不會做','別難過，難過也沒用（不是）','好直接的說法，我喜歡','我這邊剛 opposite，正好相反','這句我要用在明天簡報','你這個角度我沒想過','看完只想吃冰'];
function xaOtherUids(){return xaUsers().filter(function(u){return u.uid!=='me';});}
function xaLocalReply(seed){return XA_LOCAL_REPLIES[Math.abs(xaHash(String(seed)))%XA_LOCAL_REPLIES.length];}
function xaPushReplies(p,arr){
 (arr||[]).forEach(function(r){if(!r||!r.text)return;p.replyList=p.replyList||[];p.replyList.unshift({uid:r.uid,text:r.text,time:xaNowHM(),to:r.to||''});p.replies=(p.replies||0)+1;});
 p.likes=(p.likes||0)+Math.floor(Math.random()*7);p.views=(p.views||0)+Math.floor(Math.random()*140)+30;
 xaSave();
 if(XV!=='detail'||XPOST!==p.id){XV='detail';XPOST=p.id;}
 xdRender();
}
function xaTraffic(id){
 const p=XD.posts.find(function(x){return x.id===id;});if(!p)return;
 const u=xaUser(p.uid);
 const rate=p.views?Math.round((p.likes+p.reposts+p.replies)/Math.max(1,p.views)*1000)/10:0;
 modal('<div style="padding:2px">'
  +'<div style="font-size:15px;font-weight:800;margin-bottom:4px">貼文流量</div>'
  +'<div style="font-size:11px;color:#71767b;margin-bottom:12px">'+esc(u.name)+' · '+esc(xaTLabel(p))+'</div>'
  +'<div class="x-tgrid"><div><b>'+xaNum(p.views)+'</b><span>查看</span></div><div><b>'+xaNum(p.likes)+'</b><span>喜歡</span></div><div><b>'+xaNum(p.replies)+'</b><span>回覆</span></div><div><b>'+xaNum(p.reposts)+'</b><span>轉推</span></div></div>'
  +'<div style="font-size:12px;color:#71767b;margin:10px 0 12px">互動率 '+rate+'% · '+(p.views>6000?'正在進更多人的時間線':'流量平穩，可以讓 AI 來評論熱一熱')+'</div>'
  +'<div style="border:1px solid #eaeaea;border-radius:12px;padding:10px;margin-bottom:12px;background:#fafafa"><div style="font-size:12.5px;color:#444;line-height:1.5;max-height:66px;overflow:hidden">'+esc(p.text||'')+'</div></div>'
  +'<div onclick="closeModal();xaAiComment(\''+p.id+'\',false)" style="padding:13px;border-radius:12px;background:#1d9bf0;color:#fff;font-weight:700;text-align:center;margin-bottom:8px">讓 AI 來評論這條</div>'
  +'<div onclick="closeModal();xaAiComment(\''+p.id+'\',true)" style="padding:13px;border-radius:12px;background:#fff;border:1px solid #ddd;color:#1d9bf0;font-weight:700;text-align:center;margin-bottom:8px">AI 自己蓋樓（互相回覆）</div>'
  +'<div onclick="closeModal();xaBoost(\''+p.id+'\')" style="padding:13px;border-radius:12px;background:#fff;border:1px solid #ddd;color:#17a24b;font-weight:700;text-align:center;margin-bottom:8px">推一把流量</div>'
  +'<div onclick="closeModal()" style="padding:10px;text-align:center;color:#888;font-size:13px">取消</div></div>');
}
function xaBoost(id){
 const p=XD.posts.find(function(x){return x.id===id;});if(!p)return;
 p.views=(p.views||0)+Math.floor(Math.random()*1800)+400;
 p.likes=(p.likes||0)+Math.floor(Math.random()*90)+10;
 if(Math.random()<0.6)p.reposts=(p.reposts||0)+Math.floor(Math.random()*8)+1;
 xaSave();xdRender();toast('流量推上去了');
}
async function xaAiComment(id,thread){
 const p=XD.posts.find(function(x){return x.id===id;});if(!p)return;
 const _mx=(typeof xMineUsers==='function')?xMineUsers():[];
 const _oth=xaOtherUids();
 const _npcF=_mx.length?_oth.filter(function(u){return !xIsMine(u.uid);}):_oth;
 const _on=!!(_mx.length&&xMineFirst());
 const pool=_on?_mx.concat(_npcF):_oth;
 if(!pool.length)return toast('時間線裡還沒有其他 AI 帳號');
 const cnt=thread?3:Math.min(3,Math.max(2,1+Math.floor(Math.random()*2)));
 const picks=_on?xMixUsers(_mx,_npcF,cnt):pool.slice().sort(function(){return Math.random()-0.5;}).slice(0,cnt);
 const au=xaUser(p.uid);
 const cfg=activeApi();
 if(!cfg){
  xaPushReplies(p,picks.map(function(u){return {uid:u.uid,text:xaLocalReply(u.uid+p.id)};}));
  if(thread){const b=picks[1]||picks[0];p.replyList.unshift({uid:b.uid,text:xaLocalReply(b.uid+'t'+p.id),to:picks[0].name,time:xaNowHM()});p.replies++;xaSave();xdRender();}
  return toast('沒接 API，先用內置語料讓 AI 評論了');
 }
 const roster=picks.map(function(u,i){return (i+1)+'. '+(typeof xaWho==='function'?xaWho(u):(u.name+'（@'+u.handle+'，'+(u.bio||'普通使用者')+'）'));}).join('\n');
 const ctx=(typeof xaPostCtx==='function')?xaPostCtx(p):String(p.text||'').slice(0,420);
 const _xr=(typeof xaRuleBlock==='function')?xaRuleBlock(picks):'';/* v1213：機主自己捏的那幾位帳號，規則與世界書要整份進 prompt */
 const prompt='先仔細讀完 X（推特）上這條貼文到底在講什麼：\n['+au.name+' @'+au.handle+'] '+ctx+'\n\n'
  +'請'+(thread?'模擬下面這幾位使用者真的看完這條貼文之後彼此蓋樓回覆（後面的要寫明是在回覆前面哪一位，也要接得住上面已經有人講過的內容）':'讓下面這幾位使用者各寫一條看完這條貼文才講得出來的回覆')
  +'，全部繁體中文，只輸出合法 JSON 陣列，不要解釋。\n'
  +'硬性要求：每一條都要落到這條貼文裡真的出現的人、事、物或某個點；不准用「說得好」「支持」「哈哈」「＋1」這種換任何一條貼文都通用的萬用話；上面列過「底下已經有人說過」的句子不要照抄重覆。\n'
  +'可用帳號（第幾號就是 no 欄位的數字）：\n'+roster+'\n'
  +'每項欄位：{no(第幾號帳號),text(12-45字，像真人在 X 上留言，口語、有立場、可吐槽可共鳴，不要客套),to(回覆對象的帳號名，若沒有就空字串)}\n'
  +'共 '+(thread?picks.length+1:picks.length)+' 項。'
  +(_xr?'\n\n下面這份是機主親手設的寫作規則與世界觀原文，被點名那幾位帳號講的每一句都要守（優先級高於上面所有口吻說明）：'+_xr+'\n讀完照樣只輸出那個 JSON 陣列，項數與欄位不變，不准把規則裡的字句抄進留言。':'');
 const sysX='你是 X 留言生成器。對方會給你一條真實貼文，你要先讀懂它在講什麼，再替下面這幾位帳號各寫一條只有這條貼文才適用的留言。只回合法 JSON 陣列，不要代碼塊標記，不要解釋。';
 let arr=null,lastErr='',done=false;
 for(let k=0;k<2&&!arr;k++){
  try{
   const raw=await sendChat(cfg,[{role:'system',content:sysX},{role:'user',content:prompt+(k?'\n\n（上一次你回的東西解析不出 JSON 陣列。這一次請只輸出以 [ 開頭、以 ] 結尾的陣列，項與項之間用逗號，前後不要任何多餘文字。）':'')}]);
   const got=(typeof xaJsonArr==='function')?xaJsonArr(raw):(function(){const j=parseJsonLoose(raw);return Array.isArray(j)?j:(j&&Array.isArray(j.replies)?j.replies:null);})();
   if(!got||!got.length){lastErr='他回的不是能解析的 JSON 陣列';continue;}
   arr=got;
  }catch(e){lastErr=String((e&&e.message)||'請求失敗').slice(0,44);}
 }
 if(arr){
  const out=[];
  arr.forEach(function(r,i){
   const u=picks[Math.min(picks.length-1,Math.max(0,(+r.no||i+1)-1))];
   if(!u)return;
   let tx=String(r.text||r.t||r.content||'').trim();
   tx=tx.replace(/^\s*[\(（]?\d+[\.\、\)）]\s*/,'');
   tx=tx.replace(/^\s*[【\[「『]([^\]」』】]{1,18})[】\]」』]\s*[:：]?\s*/,'$1：');
   for(let z=0;z<picks.length;z++){const nn=picks[z]&&picks[z].name;if(!nn)continue;if(tx.indexOf(nn+'：')===0||tx.indexOf(nn+':')===0){tx=tx.replace(/^.{2,20}?[:：]\s*/,'');break}}
   tx=tx.replace(/^["'「『]+|["'」』]+$/g,'').trim().slice(0,90);
   if(!tx)return;
   out.push({uid:u.uid,text:tx,to:r.to?String(r.to).slice(0,18):(i>0&&thread?picks[i-1].name:'')});
  });
  if(out.length){
   done=true;
   xaPushReplies(p,out);
   if(typeof xaCmtFail==='function')xaCmtFail('');
   toast('AI 讀完這條貼文，來留了 '+out.length+' 條言');
  }else lastErr='解析出來卻是空的';
 }
 if(!done){
  if(typeof xaCmtFail==='function')xaCmtFail(lastErr||'他沒有回出可用的留言');
  xaPushReplies(p,picks.map(function(u){return {uid:u.uid,text:xaLocalReply(u.uid+p.id+'x')};}));
  toast('AI 這次沒讀成功（'+String(lastErr||'回的是空的').slice(0,24)+'）—補上的這幾條是內置語料，不是 AI 寫的');
 }
}
function xaAiReplyToMe(p,myText){
 const pool=xaOtherUids();if(!pool.length)return;
 const u=(p.uid!=='me'&&pool.some(function(x){return x.uid===p.uid;}))?xaUser(p.uid):pool[Math.floor(Math.random()*pool.length)];
 const cfg=activeApi();
 if(!cfg){p.replyList.unshift({uid:u.uid,text:xaLocalReply(u.uid+myText),to:xaMe().name,time:xaNowHM()});p.replies=(p.replies||0)+1;xaSave();xdRender();return;}
 const prompt='你在 X（推特）上的帳號是「'+u.name+'」@'+u.handle+'。'+(u.bio||'')+'\n'
  +'你剛發了這條貼文：'+String(p.text||'').slice(0,200)+'\n'
  +'使用者「'+xaMe().name+'」在底下回覆你：「'+String(myText||'').slice(0,120)+'」\n'
  +'請用繁體中文寫一條你的回應，20-45字，像真人網路口吻，符合你的人設，直接輸出內文，不要引號不要說明。';
 sendChat(cfg,[{role:'system',content:'你在扮演一位 X 使用者，只輸出回覆內文。'+((typeof xaRuleBlock==='function')?xaRuleBlock([u]):'')},{role:'user',content:prompt}])/* v1213：機主角色的內置詞與世界書 */
  .then(function(raw){
   const t=String(raw||'').replace(/^["'「『]|["'」』]$/g,'').trim().slice(0,120);
   if(!t)return;
   p.replyList=p.replyList||[];
   p.replyList.unshift({uid:u.uid,text:t,to:xaMe().name,time:xaNowHM()});
   p.replies=(p.replies||0)+1;xaSave();xdRender();
  }).catch(function(){});
}
function xaLiveStart(){
 if(__xaLive)return;
 __xaLive=setInterval(xaLiveTick,4200);
 setTimeout(xaLiveTick,900);
}
function xaLiveStop(){if(__xaLive){clearInterval(__xaLive);__xaLive=null;}}
function xaLiveTick(){
 try{
  const x=document.getElementById('xapp');
  if(!x||!x.classList.contains('on')){xaLiveStop();return;}
  if(!XD||!XD.posts||!XD.posts.length)return;
  const mask=document.getElementById('mask');
  if(mask&&mask.classList.contains('on'))return;
  if(document.querySelector('#xRpBar,#xComposer,#xCmp'))return;
  const n=2+Math.floor(Math.random()*4);
  for(let i=0;i<n;i++){
   const p=XD.posts[Math.floor(Math.random()*XD.posts.length)];if(!p)continue;
   p.views=(p.views||0)+Math.floor(Math.random()*46)+4;
   if(Math.random()<0.6)p.likes=(p.likes||0)+Math.floor(Math.random()*5);
   if(Math.random()<0.16)p.replies=(p.replies||0)+1;
   if(Math.random()<0.09)p.reposts=(p.reposts||0)+1;
  }
  xaPaintStats();
  if((++__xaTick%5)===0)xaSave();
 }catch(e){}
}
function xaPaintStats(){
 const el=document.getElementById('xAppBody');if(!el)return;
 [].slice.call(el.querySelectorAll('[data-pid]')).forEach(function(box){
  const p=XD.posts.find(function(x){return x.id===box.getAttribute('data-pid');});if(!p)return;
  const acts=box.querySelectorAll('.x-act');
  const vals=[p.replies,p.reposts,p.likes,p.views];
  for(let i=0;i<4;i++){
   const sp=acts[i]?acts[i].querySelector('span'):null;if(!sp)continue;
   const t=xaNum(vals[i]);
   if(sp.textContent!==t){sp.textContent=t;sp.classList.add('bump');(function(s){setTimeout(function(){s.classList.remove('bump')},750);})(sp);}
  }
 });
}

function xaRtMenu(id){
 const p=XD.posts.find(x=>x.id===id);if(!p)return;
 const u=xaUser(p.uid);
 modal('<div style="padding:2px">'
  +'<div style="font-size:15px;font-weight:800;margin-bottom:10px">轉推</div>'
  +'<div style="border:1px solid #eee;border-radius:12px;padding:10px;margin-bottom:12px;background:#fafafa">'
   +'<div style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700">'+(u.avatar?'<img src="'+u.avatar+'" style="width:24px;height:24px;border-radius:50%;object-fit:cover;flex:0 0 24px">':'')+'<span>'+esc(u.name)+'</span> <span style="color:#888;font-weight:400">'+esc(u.handle)+'</span></div>'
   +'<div style="font-size:12.5px;color:#444;line-height:1.5;margin-top:3px;max-height:64px;overflow:hidden">'+esc(p.text||'')+'</div></div>'
  +'<div onclick="xaDoRepost(\''+id+'\')" style="padding:13px;border-radius:12px;background:'+(p.reposted?'#f2f2f2':'#1d9bf0')+';color:'+(p.reposted?'#666':'#fff')+';font-weight:700;text-align:center;margin-bottom:8px">'+(p.reposted?'撤銷轉推':'立即轉推')+'</div>'
  +'<div onclick="xaQuoteRepost(\''+id+'\')" style="padding:13px;border-radius:12px;background:#fff;border:1px solid #ddd;color:#1d9bf0;font-weight:700;text-align:center;margin-bottom:8px">引用轉推 · 配文字</div>'
  +'<div onclick="closeModal()" style="padding:12px;text-align:center;color:#888;font-size:13px">取消</div></div>');
}
function xaDoRepost(id){
 const p=XD.posts.find(x=>x.id===id);if(!p)return;
 closeModal();
 if(p.reposted){
  p.reposted=false;p.reposts=Math.max(0,(p.reposts||0)-1);
  XD.posts=XD.posts.filter(x=>!(x.uid==='me'&&x.rtOf===id&&!x.text));
  xaSave();xdRender();toast('已撤銷轉推');return;
 }
 p.reposted=true;p.reposts=(p.reposts||0)+1;
 XD.posts.unshift({id:'rt'+Date.now(),uid:'me',rtOf:id,text:'',ts:Date.now(),time:clockOf(Date.now()),likes:0,reposts:0,replies:0,views:0,liked:false,reposted:false,img:'',replyList:[]});
 xaSave();xdRender();toast('已轉推');
}
function xaQuoteRepost(id){
 closeModal();xaCompose(null,{quote:id});
}
function xaLikePost(e,id){
 e.stopPropagation();const p=XD.posts.find(x=>x.id===id);if(!p)return;
 p.liked=!p.liked;p.likes+=(p.liked?1:-1);xaSave();xdRender();
}
let XEDIT=null, XQUOTE=null, XSHOW=30;
function xaCompose(editId,opts){XCOMP=true;XEDIT=editId||null;XQUOTE=(opts&&opts.quote)||null;XCMPIMG='';
 const el=document.getElementById('xAppBody'); if(!el)return;
 const old=XEDIT?XD.posts.find(x=>x.id===XEDIT):null;if(old&&old.img)XCMPIMG=old.img;
 el.insertAdjacentHTML('beforeend','<div class="x-compose" id="xCmp">'
  +'<div class="ch"><div class="cl" onclick="xaCloseCompose()">取消</div><div class="ct">'+(old?'編輯貼文':'新貼文')+'</div><div class="cl" style="color:#1d9bf0;font-weight:700" onclick="xaSubmitPost()">'+(old?'儲存':'發佈')+'</div></div>'
  +'<textarea id="xCmpTxt" placeholder="有什麼新鮮事？" oninput="xaCnt()">'+(old?esc(old.text):'')+'</textarea>'
  +'<div id="xCmpImgBox" style="padding:0 16px">'+(old&&old.img?'<div class="pimg"><img src="'+old.img+'"></div>':'')+'</div>'
  +'<div id="xCmpQuote" style="padding:0 16px"></div>'
  +'<div class="cf"><span onclick="xaPickPostImg()" style="color:#1d9bf0;font-size:18px;cursor:pointer">▣</span><span onclick="xaAiAskPost()" style="color:#71767b;font-size:12px">✨ 讓 AI 寫一條</span><span style="color:#71767b;font-size:12px">所有人可見 ⌄</span><span style="color:#71767b;font-size:12px" id="xCmpCnt">0/280</span></div></div>');
 if(XQUOTE)xaPaintQuote();
 setTimeout(()=>{const t=document.getElementById('xCmpTxt');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);xaCnt();}},60);
}
function xaPaintQuote(){
 const box=document.getElementById('xCmpQuote');if(!box)return;
 const p=XD.posts.find(x=>x.id===XQUOTE);
 if(!p){box.innerHTML='';return;}
 const u=xaUser(p.uid);
 box.innerHTML='<div class="x-qcard"><div class="x-qh">'+xaAva(u,22)+'<span class="nm">'+esc(u.name)+'</span><span class="xhd">'+esc(u.handle)+'</span><span class="dot">·</span><span class="tm">'+esc(xaTLabel(p))+'</span></div>'
  +'<div class="x-qt">'+esc(p.text||'')+'</div>'+(p.img?'<div class="x-qimg"><img src="'+p.img+'"></div>':'')+'</div>';
}
function xaCnt(){const t=document.getElementById('xCmpTxt'),c=document.getElementById('xCmpCnt');if(t&&c)c.textContent=t.value.length+'/280';}
function xaCloseCompose(){const c=document.getElementById('xCmp');if(c)c.remove();XCOMP=false;}
function xaSubmitPost(){
 const t=document.getElementById('xCmpTxt'); const txt=(t?t.value:'').trim();
 if(!txt)return toast('先寫點東西');
 if(txt.length>280)return toast('超過 280 字了');
 if(XEDIT){
  const p=XD.posts.find(x=>x.id===XEDIT);
  if(p){p.text=txt;p.edited=true;if(XCMPIMG)p.img=XCMPIMG;}
  xaSave();xaCloseCompose();xdRender();toast('已更新');return;
 }
 const np={id:'u'+Date.now(),uid:'me',ts:Date.now(),time:clockOf(Date.now()),text:txt,likes:0,reposts:0,replies:0,views:xaRnd(txt+'v',900)+60,liked:false,reposted:false,img:'',replyList:[]};
 if(XQUOTE){const q=XD.posts.find(x=>x.id===XQUOTE);if(q){np.quote=XQUOTE;q.reposts=(q.reposts||0)+1;q.reposted=q.reposted||false;}}
 XD.posts.unshift(np);
 XQUOTE=null;
 xaSave();xaCloseCompose();XV='home';XTAB='for';xdRender();toast('已發佈');
}
async function xaAiAskPost(){
 const cfg=activeApi();
 if(!cfg)return toast('先去設置裡填 API');
 const _mx=(typeof xMineUsers==='function')?xMineUsers():[];
 const _np=(typeof xNpcUsers==='function')?xNpcUsers():((XD.aiUsers||[]).map(function(a){return a;}));
 if(!_mx.length&&!_np.length)return toast('還沒有 AI 使用者');
 const pick=(xMineFirst()&&_mx.length)?xMixUsers(_mx,_np,3):_np.slice().sort(()=>Math.random()-0.5).slice(0,3);
 if(XCOMP)xaCloseCompose();
 toast('正在讓 AI 發文…');
 try{
  const list=pick.map(u=>{
   return u.name+'（'+u.handle+'）：'+((typeof xBioOf==='function')?xBioOf(u):(u.bio||''))+(((typeof xIsMine==='function')&&xIsMine(u.uid))?'【機主親手創造的角色，務必寫得像他】':'');
  }).join('\n');
  const prompt='你要模仿下面幾位 X（推特）使用者各寫一條貼文，繁體中文，只輸出 JSON 陣列，不要解釋。\n'
   +'人物：\n'+list+'\n'
   +'上面每一個人各寫一條，name 這一欄務必照抄清單上的名字，一個字都不要改，也不准自己發明新帳號。\n'
   +'每條 {name,text}，text 30-70 字，第一人稱、口語、有具體細節與情緒，不要雞湯、不要廣告、不要 emoji 濫用，偶爾帶 #話題。\n'
   +'像同一群人今天各自發的，彼此不要重複。';
  const raw=await sendChat(cfg,[{role:'system',content:'你只回合法 JSON。'},{role:'user',content:prompt}]);
  let arr=null;
  let t=String(raw||'').replace(/```+[a-zA-Z]*/g,'').trim();
  const a1=t.indexOf('['),a2=t.lastIndexOf(']');
  if(a1>=0&&a2>a1){try{arr=JSON.parse(t.slice(a1,a2+1))}catch(e){}}
  if(!arr){const j=parseJsonLoose(raw);arr=Array.isArray(j)?j:(j&&(j.posts||j.items))||null;}
  if(!Array.isArray(arr)||!arr.length)throw new Error('解析失敗');
  arr.slice(0,3).forEach((o,i)=>{
   const nm=String(o.name||'').trim();
   const u=(nm&&pick.find(x=>x.name===nm))||(nm&&xaUsers().find(function(x){return x.uid!=='me'&&x.name===nm;}))||pick[i]||pick[0];
   if(!u||u.uid==='me'||u.uid===xaMe().uid)return;
   const txt=String(o.text||o.content||'').trim();if(!txt)return;
   XD.posts.unshift({id:'ai'+Date.now()+i,uid:u.uid,ts:Date.now(),time:clockOf(Date.now()),text:txt,likes:xaRnd(txt,90),reposts:xaRnd(txt+'r',30),replies:xaRnd(txt+'c',20),views:xaRnd(txt+'v',2000)+80,liked:false,reposted:false,img:'',replyList:[]});
  });
  try{if(xMineFirst()&&_mx.length){var _k3=arr.slice(0,3).length;xRebalance(XD.posts.slice(0,_k3),Math.min(2,_mx.length),_mx);if(typeof xMineTop==='function')xMineTop(XD.posts,_k3);}}catch(e){}
  xaSave();XV='home';XTAB='for';xdRender();toast('AI 已經發了 '+arr.slice(0,3).length+' 條'+((xMineFirst()&&_mx.length)?'（你創造的角色 '+xMineCount(XD.posts.slice(0,arr.slice(0,3).length))+' 條）':''));
 }catch(e){toast('生成失敗：'+(e&&e.message?String(e.message).slice(0,30):'未知'));}
}
async function xaGen(interactive){
 if(XBUSY)return; const cfg=activeApi();
 if(!cfg){if(interactive)toast('先去設置裡加 API');return;}
 XBUSY=true;if(interactive)toast('正在讓 AI 刷 X…');
 const us=xaUsers(); const me=xaMe();
 const _mx=(typeof xMineUsers==='function')?xMineUsers():[];
 const _np=(typeof xNpcUsers==='function')?xNpcUsers():us.slice(1);
 /* v1206 之前把 48 個內置 NPC 跟機主自己的角色攤成同一串名單，模型永遠先撿前面的路人 */
 const _rl=(typeof xRosterLines==='function')?xRosterLines(me.name,_mx,_np,
   'posts 8 條裡至少 '+xQuota(8)+' 條的 name 必須是①裡的、notifs 6 條裡至少 '+xQuota(6)+' 條來自①、dms 3 個發信人裡至少 '+xQuota(3)+' 個來自①'):('角色名單：'+us.slice(1).map(function(u){return u.name;}).join('、')+'。\n');
 const prompt='你要產生一個 X（推特）時間線的資料，全部用繁體中文，只輸出合法 JSON，不要解釋、不要代碼塊。\n'
  +_rl
  +'紅線：「'+me.name+'」這個帳號由使用者本人掌管，你不能替他發貼文，也不能替他在私信裡說話——posts 與 notifs 的 name 一律不准寫「'+me.name+'」；dms 裡的每一條都是對方單方面發給他、留給他的小訊息，他還沒有回。\n'
  +'發私信來的人可以是認識他的，也可以是完全不認識的陌生人（第一次來搭話）。\n'
  +'要求：像真實 X，口語、短句、有情緒、有私心，不要露骨。\n'
  +'欄位：posts(8條,每條{name(名單裡的名字),time(如"2h"/"18m"/"昨天"),text(40-100字,第一人稱,可含情緒與日常細節,偶爾帶#話題),likes,reposts,replies,views})；\n'
  +'trends(6條,每條{cat(如"流行於你的時間線"),title(帶#),count})；\n'
  +'notifs(6條,每條{name,type(like/repost/follow),text(如"喜歡了你的貼文"),time})；\n'
  +'dms(3條,每條{name(發私信來的那個AI),msgs(3~5條,每一條都是TA主動發給我、留給我的話,不准有我回的內容,所以每條只有{text(10-35字),time}兩個欄位,不准出現side})。\n'
  +'所有內容要彼此呼應，像同一群人同一天在一個時間線上。';
 try{
  const raw=await sendChat(cfg,[{role:'system',content:'你是 X 時間線資料生成器，只回 JSON。'},{role:'user',content:prompt}]);
  const j=parseJsonLoose(raw);
  if(!j||!j.posts)throw new Error('解析失敗');
  const _pick=(typeof xUidRotator==='function')?xUidRotator(_mx,_np,us):function(nn){const u=us.find(function(x){return x.uid!=='me'&&x.name===String(nn||'').trim();});return u?u.uid:((us[1]||us[0]||{}).uid||'');};
  const orAI=()=>_pick('')||((us[1]||us[0]||{}).uid||'');
  const nameToUid=n=>{const nn=String(n==null?'':n).trim();if(!nn||nn===me.name||(me.handle&&nn===me.handle))return orAI();return _pick(nn)||orAI();};
  XD.posts=[];
  (j.posts||[]).forEach((p,i)=>{const uu=nameToUid(p.name);if(!uu||uu==='me')return;XD.posts.push({id:'g'+Date.now()+i,uid:uu,time:p.time||'1h',text:p.text||'',likes:+(p.likes||0),reposts:+(p.reposts||0),replies:+(p.replies||0),views:+(p.views||0),liked:false,reposted:false,img:'',replyList:[]});});
  if(Array.isArray(j.trends)&&j.trends.length)XD.trends=j.trends.map(t=>({cat:t.cat||'流行於你的時間線',title:t.title||'#',count:t.count||''}));
  if(Array.isArray(j.notifs)&&j.notifs.length)XD.notifs=j.notifs.map(n=>({type:n.type||'like',uid:nameToUid(n.name),text:n.text||'',time:n.time||''})).filter(n=>n.uid&&n.uid!=='me');
  if(Array.isArray(j.dms)&&j.dms.length)XD.dms=j.dms.map((d,i)=>({id:'g'+i,uid:nameToUid(d.name),msgs:(d.msgs||[]).map(m=>({side:'l',text:String((m&&m.text)||'').trim(),time:(m&&m.time)||''})).filter(m=>m.text)})).filter(d=>d.uid&&d.uid!=='me'&&d.msgs.length);
  try{
    if(xMineFirst()&&_mx.length){
      xRebalance(XD.posts,Math.min(xQuota(8),(XD.posts||[]).length),_mx);
      xRebalance(XD.notifs,Math.min(xQuota(6),(XD.notifs||[]).length),_mx);
      xRebalance(XD.dms,Math.min(xQuota(3),(XD.dms||[]).length),_mx);
      if(typeof xMineTop==='function'){xMineTop(XD.posts,8);xMineTop(XD.notifs,6);xMineTop(XD.dms,3);}
    }
  }catch(e){}
  XD.me=me; xaSave(); xdRender();
  if(interactive)toast((typeof xMixNote==='function')?xMixNote(XD.posts,_mx):'時間線已刷新');
 }catch(e){ if(interactive)toast('生成失敗：'+(e&&e.message?e.message.slice(0,40):'未知')); }
 finally{ XBUSY=false; }
}
async function xaSendDm(){
 const inp=document.getElementById('xDmInp'); const txt=(inp?inp.value:'').trim();
 if(!txt||!XDM)return;
 XDM.msgs.push({side:'r',text:txt,time:xaNowHM()}); inp.value='';
 xaSave(); xdRender();
 setTimeout(()=>{const S=document.getElementById('xScroll');if(S)S.scrollTop=S.scrollHeight;},50);
 const cfg=activeApi(); if(!cfg)return;
 const u=xaUser(XDM.uid);
 const ctx=XDM.msgs.slice(-6).map(m=>(m.side==='r'?xaMe().name:u.name)+'：'+m.text).join('\n');
 try{
  const raw=await sendChat(cfg,[{role:'system',content:'你在扮演「'+u.name+'」和「'+xaMe().name+'」在 X 私訊聊天。只用角色口吻回一句話，20-45字，繁體中文，不要旁白、不要引號、不要露骨。'+(u.bio?'角色設定：'+u.bio:'')+((typeof xaRuleBlock==='function')?xaRuleBlock([u]):'')},{role:'user',content:ctx}]);/* v1213 */
  const r=(raw||'').trim().replace(/^["「]/,'').replace(/["」]$/,'');
  XDM.msgs.push({side:'l',text:r.slice(0,120),time:xaNowHM()}); xaSave(); xdRender();
 }catch(e){}
}
let XPRESS=null,XEUID='me',XEIMG={};
function xaPressStart(e,id){
 if(e&&e.type==='mousedown'&&e.button!==0)return;
 xaPressEnd();
 XPRESS=setTimeout(()=>{XPRESS=null;xaPostMenu(id);},520);
}
function xaPressEnd(){if(XPRESS){clearTimeout(XPRESS);XPRESS=null;}}
function xaPostMenu(id){
 xaPressEnd();
 const p=XD.posts.find(x=>x.id===id);if(!p)return;
 const u=xaUser(p.uid);
 modal('<div style="padding:4px 2px">'
  +'<div style="font-size:12px;color:#8a8a8a;margin-bottom:10px">'+esc(u.name)+' 的貼文</div>'
  +'<div style="font-size:13.5px;color:#333;line-height:1.6;background:#f6f4f0;border-radius:12px;padding:12px;margin-bottom:14px;max-height:120px;overflow:auto">'+esc(p.text)+'</div>'
  +'<div class="xa-sheetbtn" onclick="closeModal();xaCompose(\''+id+'\')">編輯貼文</div>'
  +'<div class="xa-sheetbtn danger" onclick="xaDelPost(\''+id+'\')">刪除貼文</div>'
  +'<div class="xa-sheetbtn" onclick="closeModal()">取消</div></div>');
}
function xaDelPost(id){
 const i=XD.posts.findIndex(x=>x.id===id);
 if(i<0)return;
 XD.posts.splice(i,1);xaSave();closeModal();
 if(XV==='detail'&&XPOST===id){XV='home';XPOST=null;}
 xdRender();toast('已刪除');
}
function xaOpenProfileEdit(uid){
 XEUID=uid||'me';XEIMG={};
 const u=XEUID==='me'?xaMe():xaUser(XEUID);
 const inStyle='width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #ddd;border-radius:10px;margin-bottom:10px;font-size:13.5px;font-family:inherit';
 const lb='font-size:11px;color:#8a8a8a;margin:0 0 4px 2px;display:block';
 modal('<div style="padding:2px 2px 6px">'
  +'<div style="font-size:15px;font-weight:800;margin-bottom:12px">編輯資料 · '+esc(u.name)+'</div>'
  +'<div style="display:flex;gap:10px;margin-bottom:12px">'
    +'<div onclick="xaPickEditImg(\'avatar\')" style="flex:0 0 64px;height:64px;border-radius:50%;background:#eee center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:11px;color:#888;overflow:hidden" id="xaEav">'+(u.avatar?'<img src="'+u.avatar+'" style="width:100%;height:100%;object-fit:cover">':'換頭像')+'</div>'
    +'<div onclick="xaPickEditImg(\'banner\')" style="flex:1;height:64px;border-radius:12px;background:#eee center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:11px;color:#888;overflow:hidden" id="xaEbn">'+(u.banner?'<img src="'+u.banner+'" style="width:100%;height:100%;object-fit:cover">':'換背景圖')+'</div>'
  +'</div>'
  +'<label style="'+lb+'">名稱</label><input id="xaEname" value="'+esc(u.name)+'" style="'+inStyle+'">'
  +'<label style="'+lb+'">ID</label><input id="xaEhandle" value="'+esc(u.handle)+'" style="'+inStyle+'">'
  +'<label style="'+lb+'">簡介</label><textarea id="xaEbio" rows="3" style="'+inStyle+'">'+esc(u.bio||'')+'</textarea>'
  +'<label style="'+lb+'">加入時間</label><input id="xaEjoined" value="'+esc(u.joined||'')+'" style="'+inStyle+'">'
  +'<div style="display:flex;gap:8px">'
   +'<div style="flex:1"><label style="'+lb+'">正在關注</label><input id="xaEfolg" type="number" value="'+u.following+'" style="'+inStyle+'"></div>'
   +'<div style="flex:1"><label style="'+lb+'">跟隨者</label><input id="xaEfolr" type="number" value="'+u.followers+'" style="'+inStyle+'"></div>'
  +'</div>'
  +'<div style="display:flex;gap:8px;margin-top:8px"><button onclick="closeModal()" style="flex:1;padding:11px;border-radius:12px;border:1px solid #ddd;background:#fff">取消</button><button onclick="xaSaveProfile()" style="flex:1;padding:11px;border-radius:12px;border:0;background:#1d9bf0;color:#fff;font-weight:700">儲存</button></div></div>');
}
function xaPickEditImg(kind){
 const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
 inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;compress(f,d=>{
  XEIMG[kind]=d; const el=document.getElementById(kind==='avatar'?'xaEav':'xaEbn');
  if(el)el.innerHTML='<img src="'+d+'" style="width:100%;height:100%;object-fit:cover">';
 });};
 inp.click();
}
function xaSaveProfile(){
 const g=id=>{const e=document.getElementById(id);return e?e.value:''};
 const nm=g('xaEname').trim()||'我';
 let hd=g('xaEhandle').trim(); if(!hd)hd='@me'; if(hd[0]!=='@')hd='@'+hd;
 XD.profiles=XD.profiles||{};
 const ov=XD.profiles[XEUID]||{};
 XD.profiles[XEUID]=Object.assign(ov,{name:nm,handle:hd,bio:g('xaEbio').trim(),joined:g('xaEjoined').trim(),
  following:Math.max(0,parseInt(g('xaEfolg'))||0),followers:Math.max(0,parseInt(g('xaEfolr'))||0),
  avatar:XEIMG.avatar||ov.avatar||'',banner:XEIMG.banner||ov.banner||''});
 if(XEUID==='me'){
  try{const pi=(typeof pfActiveObj==='function')?pfActiveObj():null;if(pi&&pi.name){pi.name=nm;if(pi.handle)pi.handle=hd;}}catch(e){}
  XD.meBio=XD.profiles.me.bio;
 }
 xaSave();closeModal();xdRender();toast('資料已更新');
}

function xaPTab(k){XPTAB=k;xdRender();}
function xaProfileList(u){
 let list=[];
 if(XPTAB==='replies'){
  const arr=[];
  XD.posts.forEach(p=>{(p.replyList||[]).forEach(r=>{if(r.uid===u.uid)arr.push({p:p,r:r})})});
  if(!arr.length)return '<div class="x-empty">還沒有回覆</div>';
  return arr.map(o=>'<div class="x-rquote"><div class="x-rqhead">回覆 '+esc(xaUser(o.p.uid).name)+' 的貼文</div>'+xaPostHtml(o.p)+'<div class="x-rqme">'+esc(u.name)+'：'+esc(o.r.text)+'</div></div>').join('');
 }
 if(XPTAB==='media'){list=XD.posts.filter(p=>p.uid===u.uid&&p.img);return list.length?list.map(xaPostHtml).join(''):'<div class="x-empty">還沒有媒體</div>';}
 if(XPTAB==='likes'){list=XD.posts.filter(p=>p.liked);return list.length?list.map(xaPostHtml).join(''):'<div class="x-empty">還沒有喜歡的貼文</div>';}
 list=XD.posts.filter(p=>p.uid===u.uid);
 return list.length?list.map(xaPostHtml).join(''):'<div class="x-empty">還沒有貼文</div>';
}
function xaNotifOpen(i){
 const n=XD.notifs[i];if(!n)return;
 n.read=true;xaSave();
 if(n.pid&&XD.posts.some(p=>p.id===n.pid)){XV='detail';XPOST=n.pid;}
 else{XV='profile';XPROF=n.uid;}
 xdRender();
}
function xFollowing(uid){return !!(XD&&XD.follows&&XD.follows[uid])}
function xaToggleFollow(uid,el){
 XD.follows=XD.follows||{};
 const on=!XD.follows[uid];XD.follows[uid]=on;
 XD.profiles=XD.profiles||{};const ov=XD.profiles[uid]=XD.profiles[uid]||{};
 ov.followers=Math.max(0,(ov.followers!=null?+ov.followers:xaUser(uid).followers)+(on?1:-1));
 xaSave();
 if(el){el.textContent=on?'已跟隨':'跟隨';el.classList.toggle('followed',on);}
 const st=document.querySelector('#xapp .x-pstat');if(st)st.innerHTML='<span><b>'+xaNum(xaUser(uid).following)+'</b> 正在關注</span><span><b>'+xaNum(ov.followers)+'</b> 跟隨者</span>';
}
function xaReplyStart(){
 if(document.getElementById('xRpBar')){document.getElementById('xRpInp').focus();return;}
 const el=document.getElementById('xAppBody');if(!el)return;
 el.insertAdjacentHTML('beforeend','<div class="x-rpbar" id="xRpBar"><input id="xRpInp" placeholder="發佈你的回覆" onkeydown="v1215Enter(event,xaReplySend)"><div class="sendb" onclick="xaReplySend()">↑</div></div>');
 setTimeout(()=>{const i=document.getElementById('xRpInp');if(i)i.focus();},50);
}
function xaReplySend(){
 const inp=document.getElementById('xRpInp');const t=(inp?inp.value:'').trim();
 if(!t)return;
 const p=XD.posts.find(x=>x.id===XPOST);if(!p)return;
 p.replyList=p.replyList||[];
 p.replyList.unshift({uid:'me',text:t,time:xaNowHM()});
 p.replies=(p.replies||0)+1;
 xaSave();
 const bar=document.getElementById('xRpBar');if(bar)bar.remove();
 xdRender();toast('已回覆');
 try{xaAiReplyToMe(p,t);}catch(e){}
}
function xaSearchBody(){
 if(XSEARCHING)return '<div class="x-empty">正在讓 AI 搜尋「'+esc(XQ)+'」…</div>';
 if(XRES&&XRES.length)return '<div class="x-sec" style="font-size:15px">搜尋結果 · '+esc(XQ)+'</div>'+XRES.map(xaPostHtml).join('');
 if(XQ&&XRES)return '<div class="x-empty">沒有找到相關貼文</div>';
 return XQ?'<div class="x-empty">按「搜尋」讓 AI 生成這一刻的討論</div>':'';
}
function xaSearchResultHtml(){return xaSearchBody()}
function xaDoSearch(){
 const inp=document.getElementById('xQInp');if(inp)XQ=inp.value.trim();
 if(inp){try{inp.blur();}catch(e){}}
 if(!XQ){XRES=null;XSEARCHING=false;xdRender();return;}
 XSEARCHING=true;XRES=null;xdRender();
 kbSync();
 xaRunSearch();
}
async function xaRunSearch(){
 const q=XQ;
 const local=()=>XD.posts.filter(p=>(p.text||'').includes(q)||xaUser(p.uid).name.includes(q));
 const cfg=activeApi();
 if(!cfg){XSEARCHING=false;XRES=local();xdRender();toast('沒有 API，先用本地結果');return;}
 const us=xaUsers();
 const _mx=(typeof xMineUsers==='function')?xMineUsers():[];
 const _np=(typeof xNpcUsers==='function')?xNpcUsers():us.slice(1);
 const _on=!!(_mx.length&&xMineFirst());
 const roster=_on?_mx.concat(_np.slice(0,10)).map(u=>u.name).join('、'):(us.slice(1).map(u=>u.name).join('、')||'幾位 AI');
 const prompt='你要模擬 X（推特）上搜尋「'+q+'」之後的即時時間線，全部繁體中文，只輸出合法 JSON，不要解釋、不要代碼塊。\n'
  +'可用帳號：'+roster+'。\n'
  +(_on?('其中「'+_mx.map(function(u){return u.name;}).join('、')+'」是機主自己創造的角色，6 條裡至少 '+xQuota(6)+' 條要由他們發言，name 照抄不準改。\n'):'')
  +'輸出 posts：6 條與「'+q+'」相關的貼文，每條{name(上面的帳號名),time(如"12m"/"1h"),text(30-90字,口語,真的在討論這個搜尋詞,可帶#),likes,reposts,replies,views}。\n'
  +'要求：像真實搜尋結果頁，有人分享經驗、有人吐槽、有人問問題，彼此不完全重複。';
 try{
  const raw=await sendChat(cfg,[{role:'system',content:'你是 X 搜尋結果生成器，只回 JSON。'},{role:'user',content:prompt}]);
  const j=parseJsonLoose(raw);
  if(!j||!Array.isArray(j.posts))throw new Error('解析失敗');
  const _pick=(typeof xUidRotator==='function')?xUidRotator(_mx,_np,us):null;
  const findU=n=>({uid:(_pick?_pick(n):'')||((_mx[0]||us[1]||us[0]||{}).uid||'')});
  XRES=(j.posts||[]).map((pp,i)=>({id:'s'+Date.now()+i,uid:findU(pp.name).uid,time:pp.time||'1h',text:pp.text||'',
   likes:+(pp.likes||0),reposts:+(pp.reposts||0),replies:+(pp.replies||0),views:+(pp.views||0),liked:false,reposted:false,img:'',replyList:[]}));
  try{if(_on&&Array.isArray(XRES)){xRebalance(XRES,Math.min(xQuota(6),XRES.length),_mx);if(typeof xMineTop==='function')xMineTop(XRES);}}catch(e){}
  if(!XRES.length)XRES=local();
 }catch(e){XRES=local();}
 finally{XSEARCHING=false;if(XV==='search')xdRender();}
}
function xaPickPostImg(){
 const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
 inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;compress(f,d=>{
  XCMPIMG=d;
  const box=document.getElementById('xCmpImgBox');
  if(box)box.innerHTML='<div class="pimg"><img src="'+d+'"></div>';
 });};
 inp.click();
}
function xaNowHM(){const d=new Date();const p=n=>(n<10?'0':'')+n;return p(d.getHours())+':'+p(d.getMinutes())}

/* ===== 一起聽 · 音樂島組件 ===== */
const TL_SONGS=[
 {t:'好像那是一个秋天夕阳西下',a:'',u:'https://music.163.com/song/media/outer/url?id=2624151607.mp3'},
 {t:'恋痛（穿孔的痛感划过舌尖）',a:'',u:'https://music.163.com/song/media/outer/url?id=2643121166.mp3'},
 {t:'Again（我不是想要和你隔着屏幕说话）',a:'',u:'https://music.163.com/song/media/outer/url?id=1295009639.mp3'},
 {t:'梗 概',a:'',u:'https://music.163.com/song/media/outer/url?id=2093236174.mp3'},
 {t:'百合花般的她',a:'',u:'https://music.163.com/song/media/outer/url?id=2726327524.mp3'},
 {t:'读心术 (R&B)',a:'',u:'https://music.163.com/song/media/outer/url?id=3335860773.mp3'},
 {t:'Меньше чем три（少于三个）',a:'',u:'https://music.163.com/song/media/outer/url?id=2673818927.mp3'},
 {t:'さくら（小樱）',a:'',u:'https://music.163.com/song/media/outer/url?id=28283665.mp3'},
 {t:'森羅清浄事祓',a:'',u:'https://music.163.com/song/media/outer/url?id=1399108186.mp3'},
 {t:'表白',a:'',u:'https://music.163.com/song/media/outer/url?id=307081.mp3'},
 {t:'You Are All I Need（氛围版）',a:'',u:'https://music.163.com/song/media/outer/url?id=3445501726.mp3'},
 {t:'大小姐',a:'',u:'https://music.163.com/song/media/outer/url?id=3437557114.mp3'},
 {t:'红叶寺',a:'',u:'https://music.163.com/song/media/outer/url?id=527384408.mp3'},
 {t:'背对背 (feat. scarletchoir)',a:'',u:'https://music.163.com/song/media/outer/url?id=3339257959.mp3'},
 {t:'想想念念',a:'',u:'https://music.163.com/song/media/outer/url?id=3358052974.mp3'},
 {t:'惦念你',a:'',u:'https://music.163.com/song/media/outer/url?id=2666966672.mp3'},
 {t:'和你',a:'',u:'https://music.163.com/song/media/outer/url?id=420401511.mp3'},
 {t:'如果這份愛',a:'',u:'https://music.163.com/song/media/outer/url?id=2605031670.mp3'},
 {t:'沉淪（不如在這模糊中沉淪）',a:'',u:'https://music.163.com/song/media/outer/url?id=3334251785.mp3'},
 {t:'殘留的溫度',a:'',u:'https://music.163.com/song/media/outer/url?id=2133566304.mp3'},
 {t:'徹夜的痛',a:'',u:'https://music.163.com/song/media/outer/url?id=2661417976.mp3'},
 {t:'雪下',a:'',u:'https://music.163.com/song/media/outer/url?id=3328043618.mp3'},
];
const TL_DEFAULT={on:false,quote:'你根本就沒有用力握緊我的手',imgA:'https://s1.oururl.cn/autoupload/5qqim/20260904/quc4/848X1007/IMG_0634.jpeg/webp',imgB:'https://s1.oururl.cn/autoupload/5qqim/20260904/sYAr/997X1102/IMG_0635.jpeg/webp',song:0,bg:'1',letter:'後來，我再也沒有問過雨什麼時候停。\n只是每次經過那盞路燈，\n還是會把手空出來。\n像你下一秒就會牽住我一樣。'};
let TL=Object.assign({},TL_DEFAULT,DB.get('togetherListen',{}));
let tlA=null, tlIdx=TL.song||0, tlPlaying=false, tlTried=0;
function tlSave(){DB.set('togetherListen',TL)}
function tlAudio(){
 if(tlA)return tlA;
 tlA=new Audio();
 tlA.preload='none';
 tlA.addEventListener('timeupdate',()=>{tlPaint();});
 tlA.addEventListener('ended',()=>{tlNext(true);});
 tlA.addEventListener('play',()=>{tlPlaying=true;tlErrShown=false;tlStage=0;tlStroke(null);tlPaint();});
 tlA.addEventListener('pause',()=>{tlPlaying=false;tlPaint();});
 tlA.addEventListener('error',()=>{
  tlPlaying=false;tlPaint();
  // 第一層失敗 → 換第二層（直鏈）
  if(tlStage===0&&tlIdx>=0){
   tlStage=1;const a=tlA;a.pause();a.src=tlSrcOf(tlIdx,1);a.__src=tlSrcOf(tlIdx,1);a.load();
   a.play().catch(()=>{});
   return;
  }
  tlStroke('這首暫時播不了');
  if(!tlErrShown){tlErrShown=true;setTimeout(()=>{tlErrShown=false;tlErrSheet();},350);}
 });
 return tlA;
}
let tlStage=0;
// 0 = https 解析接口（不會被混合內容攔），1 = 網易雲直鏈
function tlSrcOf(i,stage){
 const s=TL_SONGS[i]||{};const m=((s.u||'').match(/id=(\d+)/)||[])[1]||'';
 if(stage===0&&m)return 'https://api.qijieya.cn/meting/?type=url&id='+m;
 return s.u||'';
}
function tlStroke(msg){
 const e=document.getElementById('tlTitle'); if(!e)return;
 e.textContent=msg||((TL_SONGS[tlIdx]||{}).t||'選一首歌');
}
let tlErrShown=false;
function tlSongId(i){const u=(TL_SONGS[i]||{}).u||'';const m=u.match(/id=(\d+)/);return m?m[1]:''}
function tlErrSheet(){
 const s=TL_SONGS[tlIdx]||{};
 const sid=tlSongId(tlIdx);
 modal('<div class="mhd">這首暫時播不了</div>'
  +'<div style="font-size:11.5px;color:var(--ink-soft);line-height:1.8;margin:4px 0 12px">《'+esc(s.t||'')+'》的直鏈失效了——多半是付費／下架，或者手機把 http 跳轉攔了。可以換一首，或去網易雲聽原曲。</div>'
  +'<button class="btn full" style="margin-bottom:8px" onclick="closeModal();tlNext(true)">換下一首</button>'
  +'<button class="btn ghost full" style="margin-bottom:8px" onclick="closeModal();tlOpenList()">打開歌單</button>'
  +(sid?'<button class="btn ghost full" onclick="window.open(\'https://music.163.com/song?id='+sid+'\',\'_blank\')">去網易雲聽</button>':''));
}
function tlPaint(){
 const icon=document.getElementById('tlPlayIcon');
 if(icon)icon.textContent=tlPlaying?'❚❚':'▶';
 const ti=document.getElementById('tlTitle');
 if(ti){const s=TL_SONGS[tlIdx]||{};ti.textContent=s.t||'選一首歌';}
 const bar=document.getElementById('tlBar');
 const a=tlA;
 if(bar&&a&&a.duration){bar.style.width=Math.max(0,Math.min(100,(a.currentTime/a.duration)*100))+'%';}
 const ct=document.getElementById('tlCur'),du=document.getElementById('tlDur');
 const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 if(ct&&a)ct.textContent=fmt(a.currentTime);
 if(du&&a)du.textContent=a.duration?fmt(a.duration):'--:--';
}
function tlWidgetHtml(){
 const on=TL.imgA||TL.imgB;
 return '<div class="w-tl-wrap bg'+(TL.bg||'1')+'" onclick="event.stopPropagation();tlOpenList()">'
  +'<div class="w-tl-pics">'
  +'<div class="w-tl-pic a" onclick="event.stopPropagation();tlTapPic(\'A\')">'+(TL.imgA?'<img src="'+TL.imgA+'" onerror="this.style.display=\'none\'">':'<div class="ph">＋</div>')+'</div>'
  +'<div class="w-tl-pic b" onclick="event.stopPropagation();tlTapPic(\'B\')">'+(TL.imgB?'<img src="'+TL.imgB+'" onerror="this.style.display=\'none\'">':'<div class="ph">＋</div>')+'</div>'
  +'</div>'
  +'<div class="w-tl-main">'
  +'<div class="w-tl-hd"><span class="en">Together Listen</span><span class="cn">一起聽</span><span class="w-tl-badge">TOGETHER</span></div>'
  +'<div class="w-tl-quote">'+esc(TL.quote||'')+'</div>'
  +'<div class="w-tl-player" onclick="event.stopPropagation()">'
  +'<div class="w-tl-btn sm" onclick="event.stopPropagation();tlPrev()">‹</div>'
  +'<div class="w-tl-btn" id="tlPlayBtn" onclick="event.stopPropagation();tlTogglePlay()"><span id="tlPlayIcon">'+(tlPlaying?'❚❚':'▶')+'</span></div>'
  +'<div class="w-tl-btn sm" onclick="event.stopPropagation();tlNext()">›</div>'
  +'<div class="w-tl-info"><div class="w-tl-title" id="tlTitle">'+esc((TL_SONGS[tlIdx]||{}).t||'選一首歌')+'</div>'
  +'<div class="w-tl-bar"><i id="tlBar"></i></div></div>'
  +'</div>'
  +'<div class="w-tl-foot"><span id="tlCur">0:00</span><span id="tlDur">--:--</span></div>'
  +'</div></div>';
}
function tlEnsureAudioSrc(){
 const a=tlAudio();
 if(a.__idx!==tlIdx||!a.__src){
  a.pause();
  tlStage=0;
  a.__idx=tlIdx;
  a.__src=tlSrcOf(tlIdx,0);
  a.src=a.__src;
  try{a.load()}catch(e){}
 }
 return a;
}
function tlTogglePlay(){
 const a=tlEnsureAudioSrc();
 if(!TL_SONGS[tlIdx]||!TL_SONGS[tlIdx].u)return toast('這首先沒有連結，去歌單換一首');
 if(a.paused){a.play().catch(()=>{tlStroke('載入中…');});}
 else a.pause();
 tlPaint();
}
function tlNext(auto){
 tlIdx=(tlIdx+1)%TL_SONGS.length;tlSetSong(tlIdx,true,auto);
}
function tlPrev(){tlIdx=(tlIdx-1+TL_SONGS.length)%TL_SONGS.length;tlSetSong(tlIdx,true);}
function tlSetSong(i,play,auto){
 tlIdx=i;TL.song=i;tlSave();
 const a=tlAudio(); a.pause(); a.__idx=null; a.__src='';
 tlEnsureAudioSrc();
 tlPaint();
 if(play)tlTogglePlay();
 if(!auto)toast('換成：'+((TL_SONGS[i]||{}).t||''));
}
function tlOpenList(){
 modal('<div class="mhd">一起聽 · 歌單</div>'
  +'<div class="tl-item on" onclick="closeModal();tlOpenEdit()"><div class="dot"></div><div class="n">編輯文字與圖片</div><span>›</span></div>'
  +'<div class="tl-list">'+TL_SONGS.map((s,i)=>'<div class="tl-item '+(i===tlIdx?'on':'')+'" onclick="tlSetSong('+i+',true)"><div class="dot"></div><div class="n">'+esc(s.t)+'</div><span style="font-size:9px;opacity:.55">'+(i===tlIdx?'播放中/已選':'')+'</span></div>').join('')+'</div>'
  +'<button class="btn full" style="margin-top:14px" onclick="closeModal()">收起</button>');
}
function bgS(k){return (TL.bg||'1')===k?'background:#5c7a62;color:#fff;border-color:#5c7a62':''}
function tlSetBg(k){
 const q=document.getElementById('tlQuoteIn'), l=document.getElementById('tlLetterIn');
 if(q)TL.quote=q.value.trim(); if(l)TL.letter=l.value;
 TL.bg=k;tlSave();renderDesktop();closeModal();tlOpenEdit();
}
function tlOpenEdit(){
 modal('<div class="mhd">一起聽 · 設定</div>'
  +'<div style="font-size:10.5px;color:var(--ink-soft);margin:2px 0 6px">那句台詞（顯示在島上，會自動加「」）</div>'
  +'<textarea id="tlQuoteIn" rows="2" style="width:100%;border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:12.5px;font-family:var(--font);background:#fff;resize:none">'+esc(TL.quote||'')+'</textarea>'
  +'<div style="display:flex;gap:10px;margin-top:12px">'
  +'<div style="flex:1"><div style="font-size:10.5px;color:var(--ink-soft);margin-bottom:6px">左邊第一張</div><div style="height:74px;border-radius:10px;overflow:hidden;background:#efe8dc;display:flex;align-items:center;justify-content:center;font-size:11px;color:#8b8172" onclick="document.getElementById(\'tlImgA\').click()">'+(TL.imgA?'<img src="'+TL.imgA+'" style="width:100%;height:100%;object-fit:cover">':'點擊選圖')+'</div></div>'
  +'<div style="flex:1"><div style="font-size:10.5px;color:var(--ink-soft);margin-bottom:6px">左邊第二張</div><div style="height:74px;border-radius:10px;overflow:hidden;background:#efe8dc;display:flex;align-items:center;justify-content:center;font-size:11px;color:#8b8172" onclick="document.getElementById(\'tlImgB\').click()">'+(TL.imgB?'<img src="'+TL.imgB+'" style="width:100%;height:100%;object-fit:cover">':'點擊選圖')+'</div></div>'
  +'</div>'
  +'<input type="file" id="tlImgA" accept="image/*" style="display:none" onchange="tlPickImg(this,\'A\')">'
  +'<input type="file" id="tlImgB" accept="image/*" style="display:none" onchange="tlPickImg(this,\'B\')">'
  +'<div style="display:flex;gap:8px;margin-top:10px"><div class="len-chip" onclick="tlClearImg(\'A\')">清空第一張</div><div class="len-chip" onclick="tlClearImg(\'B\')">清空第二張</div></div>'
  +'<div style="font-size:10.5px;color:var(--ink-soft);margin:14px 0 6px">背景樣式（透明就是浮在桌布上）</div>'
  +'<div style="display:flex;gap:8px">'
  +'<div class="len-chip" style="'+bgS('1')+'" onclick="tlSetBg(\'1\')">透明</div>'
  +'<div class="len-chip" style="'+bgS('2')+'" onclick="tlSetBg(\'2\')">磨砂</div>'
  +'<div class="len-chip" style="'+bgS('3')+'" onclick="tlSetBg(\'3\')">紙質</div>'
  +'</div>'
  +'<div style="font-size:10.5px;color:var(--ink-soft);margin:14px 0 6px">背景小字（打開信紙時顯示）</div>'
  +'<textarea id="tlLetterIn" rows="4" style="width:100%;border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:12px;line-height:1.7;font-family:var(--font);background:#fff;resize:none">'+esc(TL.letter||'')+'</textarea>'
  +'<div style="display:flex;gap:8px;margin-top:16px"><button class="btn ghost" style="flex:1" onclick="closeModal()">取消</button><button class="btn full" style="flex:1" onclick="tlSaveEdit()">保存</button></div>');
}
function tlTapPic(which){
  const old=document.getElementById('tlTapInput');
  if(old&&old.parentElement)old.parentElement.removeChild(old);
  const inp=document.createElement('input');
  inp.type='file';inp.accept='image/*';inp.id='tlTapInput';inp.style.display='none';
  inp.onchange=function(){tlPickImg(inp,which);};
  document.body.appendChild(inp);
  inp.click();
}
function tlPickImg(inp,which){
 const f=inp.files&&inp.files[0];if(!f)return;
 /* 這兩張圖在桌面上只有 50×66，用大圖壓縮會撐爆 5MB 配額 → 頭像會被挪進 IndexedDB 讀不回來 */
 compressIcon(f,d=>{
  if(which==='A')TL.imgA=d;else TL.imgB=d;
  tlSave();closeModal();renderDesktop();toast('圖片已換上');
 });
}
function tlClearImg(which){
 if(which==='A')TL.imgA='';else TL.imgB='';
 tlSave();closeModal();renderDesktop();toast('已清空');
}
function tlSaveEdit(){
 const q=(document.getElementById('tlQuoteIn')||{}).value||'';
 const l=(document.getElementById('tlLetterIn')||{}).value||'';
 TL.quote=q.trim();TL.letter=l;
 tlSave();closeModal();renderDesktop();toast('已保存');
}
function tlTogglePc(el){
 const on=el.classList.toggle('on');
 TL.on=on;tlSave();
 const idx=desktopItems.findIndex(x=>x.type==='widget_together');
 if(on&&idx<0)desktopItems.splice(Math.min(1,desktopItems.length),0,{type:'widget_together',span:4,sz:'4x2'});
 if(!on&&idx>=0)desktopItems.splice(idx,1);
 save();renderDesktop();
 // 同步美化頁的按鈕狀態
 const tg=document.getElementById('tgTogether'); if(tg)tg.classList.toggle('on',on);
}

function deskItemHtml(item, idx, d, dateStr, sqClass){
  const spanClass='span-'+(item.span||1);
  const szClass='sz-'+(item.sz||'4x2');
  let innerHtml='';
  let removeBtn=`<div class="item-remove-badge" onclick="removeDesktopItem(${idx}, event)">✕</div>`;

  if(item.type==='widget_clock'){
    if(!widgetConfig.clock)return'';
    innerHtml=`<div class="widget-card ${szClass} wt-${widgetConfig.clockTone||'paper'}" onclick="deskWidgetTap('openEditClockModal')">
      <div class="w-clock-box">
        <div>
          <div class="w-clock-time" id="wClockBigTime">${d.toTimeString().slice(0,5)}</div>
          <div class="w-clock-date">${dateStr}</div>
        </div>
        <div class="w-clock-tag">${esc(widgetConfig.clockTag||'Tokyo · Kyoto')}</div>
      </div>
    </div>`;
  }
  else if(item.type==='widget_memo'){
    if(!widgetConfig.memo)return'';
    innerHtml=`<div class="widget-card w-memo ${szClass} wt-${widgetConfig.memoTone||'cream'}" onclick="deskWidgetTap('openEditMemoModal')">
      <div class="w-memo-hd"><span>${esc(widgetConfig.memoTitle||'📌 小紙條')}</span><span>${esc(widgetConfig.memoHint||'點擊修改')}</span></div>
      <div class="w-memo-body">${esc(widgetConfig.memoText||'')}</div>
    </div>`;
  }
  else if(item.type==='widget_keyboard'){
    if(!widgetConfig.keyboard)return'';
    innerHtml=`<div class="widget-card ${szClass}">
      <div class="w-kbd-hd"><span>⌨️ 機械解壓鍵盤</span><span>TAP</span></div>
      <div class="w-kbd-keys">
        ${['Q','W','E','R','T','Y','A','S','D','F','G','H'].map(k=>`<div class="w-key" onclick="event.stopPropagation();tapKbdKey('${k}')">${k}</div>`).join('')}
      </div>
    </div>`;
  }
  else if(item.type==='widget_weather'){
    if(!widgetConfig.weather)return'';
    innerHtml=`<div class="widget-card ${szClass} wt-${widgetConfig.weatherTone||'paper'}" onclick="deskWidgetTap('openEditWeatherModal')">
      <div class="w-weather-box">
        <div>
          <div class="w-weather-temp">${esc(widgetConfig.weatherTemp)} ☀️</div>
          <div class="w-weather-desc">${esc(widgetConfig.weatherCity)} · ${esc(widgetConfig.weatherCondition)}</div>
        </div>
        <div class="tag g">${esc(widgetConfig.weatherMood)}</div>
      </div>
    </div>`;
  }
  else if(item.type==='widget_lzpc'){
    const owner=deskOwnerName();
    const mini=[['相冊文件','◇'],['當年論壇','◎'],['Video','▷'],['回收站','▤'],['備忘錄','☰'],['音頻錄音','♪']]
      .map(x=>`<span><b></b>${x[0]}</span>`).join('');
    innerHtml=`<div class="widget-card sz-4x4 w-lzpc" onclick="event.stopPropagation();openLzpcModal()">
      <div class="w-lzpc-frame">
        <div class="w-lzpc-bar"><span>LIQUID-ZOO // OLD PC</span><i></i></div>
        <div class="w-lzpc-screen">
          <div class="w-lzpc-icons">${mini}</div>
          <div class="w-lzpc-task"><span>桌面</span><span>[${esc(owner)}的電腦]</span></div>
        </div>
        <div class="w-lzpc-foot"><span>CRT-98</span><span>點擊進入 ›</span></div>
      </div>
    </div>`;
  }
  else if(item.type&&item.type.indexOf('widget_cmp_')===0){
 const key=item.type.slice('widget_cmp_'.length);
 innerHtml='<div class="widget-card cmp-widget '+szClass+'" style="padding:0;position:relative">'
  +'<div class="cmp-grip" ontouchstart="handleTouchStartItem(event,'+idx+')" ontouchmove="handleTouchMoveItem(event)" ontouchend="handleTouchEndItem(event)" onmousedown="event.stopPropagation()" title="拖動組件">⠿</div>'
  +'<iframe id="cmpFrame_'+key+'" data-cmpkey="'+key+'" style="width:100%;height:100%;border:0;background:transparent"></iframe></div>';
}
  else if(item.type==='custom_widget'){
    const cw=customWidgets.find(x=>x.id===item.widgetId);
    if(!cw)return'';
    if(cw.wType==='image'){
      innerHtml=`<div class="widget-card ${szClass}" style="padding:0">
        <img src="${cw.content}" class="w-custom-img">
      </div>`;
    }else{
      innerHtml=`<div class="widget-card ${szClass}">
        <div class="w-custom-html-container">${cw.content}</div>
      </div>`;
    }
  }
  else if(item.type==='widget_together'){
    if(typeof TL==='undefined'||!TL.on)return '';
    innerHtml='<div class="widget-card w-tl sz-4x2">'+tlWidgetHtml()+'</div>';
  }
  else if(item.type==='app'){
    const info=APP_INFO_MAP[item.key]||{name:item.key,iconSvg:'📱'};
    const customImg=customAppIcons[item.key];
    const iconInner=customImg?`<img src="${customImg}">`:info.iconSvg;
    removeBtn='';
    innerHtml=`<div class="app-item" onclick="handleAppClick('${item.key}')">
      <div class="ic ${sqClass}">${iconInner}</div>
      <span>${info.name}</span>
    </div>`;
  }

  return`<div class="grid-item ${spanClass}" id="gi_${idx}" data-idx="${idx}"
    oncontextmenu="enterHomeEditMode(event)"
    onclick="deskItemTap(event, ${idx})"
    ontouchstart="handleTouchStartItem(event, ${idx})"
    ontouchmove="handleTouchMoveItem(event)"
    ontouchend="handleTouchEndItem(event)">
    ${removeBtn}
    ${innerHtml}
  </div>`;
}
function renderPageDots(n){
  const dots=document.getElementById('pageDots');
  if(!dots)return;
  dots.innerHTML=n>1?Array.from({length:n},(_,i)=>`<div class="pdot ${i===0?'on':''}" data-p="${i}" onclick="goDeskPage(${i})"></div>`).join(''):'';
}
function goDeskPage(i){ if(typeof setDeskPage==='function')setDeskPage(i,true); }
function ensureItemPages(){
  var missing=false;
  desktopItems.forEach(function(it){if(typeof it.pg!=='number')missing=true;});
  if(!missing)return;
  var CAP=DESK_CAP;
  try{var pg0=document.querySelector('.desk-page');if(pg0&&pg0.clientHeight>260)CAP=pg0.clientHeight-62;}catch(e){}
  var p=0,used=0,col=0,rowH=0;
  desktopItems.forEach(function(item){
    var u=deskHeight(item),span=deskSpan(item);
    if(item.forceNewPage&&used>0){p++;used=0;col=0;rowH=0;delete item.forceNewPage;}
    if(col>0&&col+span>4){used+=rowH+14;col=0;rowH=0;}
    if(used>0&&col===0&&used+u>CAP){p++;used=0;}
    item.pg=p;
    col+=span;if(u>rowH)rowH=u;
    if(col>=4){used+=rowH+14;col=0;rowH=0;}
  });
  save();
}
function deskMaxPage(){
  var m=0;
  desktopItems.forEach(function(it){var p=(typeof it.pg==='number')?it.pg:0;if(p>m)m=p;});
  return m;
}
function renderDesktop(){
  const HC=document.getElementById('homeContainer');
  if(!HC)return;
  ensureItemPages();
  const d=new Date();
  const dateStr=`${d.getMonth()+1}月${d.getDate()}日 星期${['日','一','二','三','四','五','六'][d.getDay()]}`;
  const sh=DB.get('iconShape','round');
  const sqClass=icShapeClass(sh);

  const maxPg=deskMaxPage();
  const pages=[];
  for(let p=0;p<=maxPg;p++){
    const row=[];
    desktopItems.forEach((item,idx)=>{
      if((typeof item.pg==='number'?item.pg:0)!==p)return;
      const html=deskItemHtml(item, idx, d, dateStr, sqClass);
      if(html)row.push({idx:idx,html:html});
    });
    pages.push(row);
  }
  window.__deskPageMap=pages.map(pg=>pg.map(x=>x.idx));

  const TR=document.getElementById('deskTrack');
  try{if(typeof cmpPreserve==='function')cmpPreserve();}catch(e){}
  if(TR)TR.innerHTML=pages.map((items,pi)=>`<div class="desk-page" data-page="${pi}"><div class="desk-grid">${items.map(x=>x.html).join('')}</div></div>`).join('');
  try{if(typeof cmpRestore==='function')cmpRestore();}catch(e){}
  deskPageCount=pages.length;
  if(typeof setDeskPage==='function')setDeskPage(deskPage,false);
  renderPageDots(pages.length);

  const tg=document.getElementById('tgWgtLzpc');
  if(tg)tg.classList.toggle('on', desktopItems.some(x=>x.type==='widget_lzpc'));
  const tg2=document.getElementById('tgTogether');
  if(tg2)tg2.classList.toggle('on', desktopItems.some(x=>x.type==='widget_together'));
  if(typeof tlPaint==='function')setTimeout(tlPaint,0);
  if(typeof syncCmpFrames==='function')syncCmpFrames();
  try{deskNavUpdate();}catch(e){}
}
function handleAppClick(appKey){
  const __h=document.getElementById('home');
  if(__h&&__h.classList.contains('editing'))return;
  go(appKey);
}

// 進入與退出桌面編輯模式
function enterHomeEditMode(e){
  if(e)e.preventDefault();
  document.getElementById('home').classList.add('editing');
  toast('已進入桌面編輯模式：拖動可換位，點一下可用方向盤，左右透明按鈕換頁');try{deskNavUpdate();}catch(e){}
}
function exitHomeEditMode(){
  document.getElementById('home').classList.remove('editing');
  try{hideMoveBar(true);}catch(e){}
  try{mvRemoveSheet();}catch(e){}
  try{deskNavUpdate();}catch(e){}
  save();
}

// 移除桌面項目
function removeDesktopItem(idx, e){
  if(e)e.stopPropagation();
  const item=desktopItems[idx];
  if(item.type.startsWith('widget_')){
    const k=item.type.replace('widget_','');
    widgetConfig[k]=false;
  }
  desktopItems.splice(idx,1);
  save();renderDesktop();renderBeauty();
}

