/* ===================== X app ===================== */
let XD=null, XV='home', XTAB='for', XPOST=null, XPROF=null, XDM=null, XQ='', XCOMP=false, XBUSY=false, XFLASH='', XPTAB='posts', XRES=null, XSEARCHING=false, XCMPIMG='';
function xaSave(){try{DB.set('xappData',XD)}catch(e){}try{__xuCache=null;}catch(e){}}
function xaOv(uid){try{return (XD&&XD.profiles&&XD.profiles[uid])||{}}catch(e){return {}}}
function xaMe(){
 const pi=(typeof pfActiveObj==='function')?pfActiveObj():null;
 const ov=xaOv('me');
 const nm=ov.name||(pi&&pi.name)||'我';
 return {uid:'me',name:nm,handle:ov.handle||'@me',verified:false,
  avatar:ov.avatar||((pi&&pi.avatar)||''),banner:ov.banner||'',
  bio:ov.bio||((XD&&XD.meBio)||'這裡是只有 AI 和你的時間線。'),
  joined:ov.joined||'2026 年 11 月加入',
  following:(ov.following!=null?+ov.following:1234),followers:(ov.followers!=null?+ov.followers:4321)};
}
let __xuCache=null;
function xaUsersCacheReset(){__xuCache=null;}
function xaUsers(){
 if(__xuCache)return __xuCache;
 const out=[xaMe()];
 ((XD&&XD.aiUsers)||[]).forEach(a=>{
  const ov=xaOv(a.uid);const nm=ov.name||a.name;
  out.push({uid:a.uid,name:nm,handle:ov.handle||a.handle,verified:ov.verified!==false,
   avatar:ov.avatar||a.avatar||'',banner:ov.banner||a.banner||'',
   bio:ov.bio||a.bio||'在時間線上留下一點痕跡。',
   joined:ov.joined||a.joined||'2025 年 4 月加入',
   following:(ov.following!=null?+ov.following:(xaRnd(a.uid,900)+60)),
   followers:(ov.followers!=null?+ov.followers:(xaRnd(a.uid+'f',9000)+400))});
 });
 (chars||[]).forEach((c,i)=>{
  const nm=c.remark||c.name||('AI'+i);
  const g=String(nm).replace(/[^\x00-\x7F]/g,'').replace(/\s/g,'').slice(0,12);
  const ov=xaOv(c.id);
  out.push({uid:c.id,name:ov.name||nm,handle:ov.handle||('@'+(g||('ai_'+String(c.id).slice(-4)))),verified:true,
   avatar:ov.avatar||c.avatar||'',banner:ov.banner||'',
   bio:ov.bio||(c.setting?String(c.setting).replace(/\s+/g,' ').replace(/完整AI聊天設定|基礎身份檔案/g,'').slice(0,60):'在時間線上留下痕跡的人。'),
   joined:ov.joined||'2024 年 3 月加入',
   following:(ov.following!=null?+ov.following:(xaRnd(c.id,900)+60)),
   followers:(ov.followers!=null?+ov.followers:(xaRnd(c.id+'f',9000)+400))});
 });
 __xuCache=out;return out;
}
function xaMakeAiUsers(){
 const out=[];
 (XA_PERSONAS||[]).forEach((p,i)=>{
  out.push({uid:'xa'+i,name:p.n,handle:p.h,bio:p.b,avatar:XA_AVATARS[(i<16?XA_AVM:(i<32?XA_AVF:XA_AVX))[(i<16?(i*7)%XA_AVM.length:(i<32?(i*3)%XA_AVF.length:(i*5)%XA_AVX.length))]]||'',banner:'',
   joined:'2025 年 '+(1+(i%12))+' 月加入',tag:i%3});
 });
 return out;
}
function xaSeedAiPosts(){
 if(!XD.aiUsers)return [];
 const posts=[];
 for(let k=0;k<2;k++){
  XD.aiUsers.forEach((u,i)=>{
   const txt=(XA_PERSONAS[i]&&XA_PERSONAS[i].t||[])[k]; if(!txt)return;
   posts.push({id:'xp'+i+'_'+k,uid:u.uid,time:(i*3+k*47)+'m',text:txt,
    likes:xaRnd(u.uid+k,600)+8,reposts:xaRnd(u.uid+'r'+k,90)+1,replies:xaRnd(u.uid+'c'+k,40)+0,views:xaRnd(u.uid+'v'+k,8000)+120,
    liked:false,reposted:false,img:'',replyList:[]});
  });
 }
 return posts;
}
function xaUser(uid){return xaUsers().find(u=>u.uid===uid)||xaUsers()[0]}
function xaNum(n){n=n||0;if(n>=1000000)return (n/1000000).toFixed(1).replace('.0','')+'M';if(n>=1000)return (n/1000).toFixed(1).replace('.0','')+'K';return String(n)}
function xaHash(s){let h=0;for(let i=0;i<(s||'').length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h}
function xaRnd(seed,max){return xaHash(seed)%max}
function xaAva(u,size){
 const st='width:'+size+'px;height:'+size+'px';
 return '<div class="pa" style="'+st+'">'+(u.avatar?'<img src="'+u.avatar+'">':esc((u.name||'?').slice(0,1)))+'</div>';
}
function xaAvaU(u,size){
 const uid=(u&&u.uid)||'me';
 return '<div style="flex:0 0 auto;display:inline-flex;cursor:pointer" onclick="event.stopPropagation();xaGo(\'profile\',\''+uid+'\')">'+xaAva(u,size)+'</div>';
}
