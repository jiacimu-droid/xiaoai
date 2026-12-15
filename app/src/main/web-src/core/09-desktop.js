// ================== 桌面渲染與全新觸控拖拽系統 (Touch Drag & Drop) ==================
const APP_INFO_MAP={
  workbench:{name:'工作台',iconSvg:'<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 8h20M6 6h.01M9 6h.01m0 5-3 3 3 3m6-6 3 3-3 3"/></svg>'},
  cardtheatre:{name:'爱爱猫',iconSvg:`<svg viewBox="0 0 24 24"><path d="M5 10 4 4l6 3h4l6-3-1 6c1 1 2 3 2 5 0 4-4 6-9 6s-9-2-9-6c0-2 1-4 2-5Z"/><path d="M8 13h.01M16 13h.01M10.5 16 12 17l1.5-1"/></svg>`},
  ayi:{name:'愛愛乙',iconSvg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.3c-.5-.4-6.6-4.2-6.6-8.9A3.7 3.7 0 0 1 12 9.1a3.7 3.7 0 0 1 6.6 2.3c0 4.7-6.1 8.5-6.6 8.9z"/><path d="M9.5 6.3c-1.5.2-2.7-.5-2.7-1.6 0-.9.8-1.6 1.8-1.6 1.4 0 2.1 1 2.4 2.4M14.5 6.3c1.5.2 2.7-.5 2.7-1.6 0-.9-.8-1.6-1.8-1.6-1.4 0-2.1 1-2.4 2.4"/><path d="M12 6.4v2.7"/></svg>`},
  live:{name:'直播模擬器',iconSvg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3.6" width="18" height="16.8" rx="4.6"/><circle cx="8.9" cy="9.4" r="2.3"/><path d="M4.9 17.2c1.3-2.5 3.5-3.8 5.7-3.8 1.4 0 2.8.4 4 1.2"/><path d="M15.1 8.3h4.2M15.1 11.4h4.2"/></svg>`},
  benti:{name:'本體機',iconSvg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v3M12 17.2v3M3.8 12h3M17.2 12h3"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/></svg>`},
  wechat:{name:'微信',iconSvg:`<svg viewBox="0 0 24 24"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/></svg>`},
  world:{name:'世界書',iconSvg:`<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`},
  beauty:{name:'美化',iconSvg:`<svg viewBox="0 0 24 24"><circle cx="13.5" cy="6.5" r="2.5"/><circle cx="19" cy="12" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M12 2a10 10 0 0 0 0 20 2.5 2.5 0 0 0 2-4 2.5 2.5 0 0 1 2-4h1a5 5 0 0 0 5-5c0-4.4-4.5-7-10-7z"/></svg>`},
  profile:{name:'檔案',iconSvg:`<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="9" r="2.6"/><path d="M6.5 18c1.2-2.6 3.2-3.9 5.5-3.9s4.3 1.3 5.5 3.9"/></svg>`},
  phonecheck:{name:'查手機',iconSvg:`<svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/><circle cx="12" cy="8" r="2.6"/><path d="M12 10.6v3.2"/></svg>`},
  xapp:{name:'X',iconSvg:`<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M17.5 3h3.3l-7.2 8.2L21.6 21h-6.6l-5.2-6.4L4.2 21H.9l7.7-8.8L.4 3h6.8l4.7 5.9zM16.3 19h1.8L6.2 4.7H4.3z"/></svg>`},
  gamehall:{name:'遊戲廳',iconSvg:`<svg viewBox="0 0 24 24"><rect x="2.5" y="12" width="19" height="8" rx="4"/><circle cx="12" cy="6.5" r="3.2"/><path d="M12 9.7v2.6"/><circle cx="6.4" cy="16" r="1.2" fill="currentColor" stroke="none"/><circle cx="17.6" cy="16" r="1.2" fill="currentColor" stroke="none"/></svg>`},
  aigu:{name:'愛愛谷',iconSvg:`<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="11" rx="5"/><circle cx="7.5" cy="12.5" r="2.2"/><path d="M7.5 10.7v3.6M5.7 12.5h3.6"/><circle cx="16.6" cy="11.4" r="1.3" fill="currentColor"/><circle cx="19" cy="13.2" r="1.3" fill="currentColor"/></svg>`},
  mail:{name:'郵箱',iconSvg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M3 7l9 6.5L21 7"/></svg>`},
  netease:{name:'網易雲',iconSvg:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17V6.5l10-2.2V15"/><circle cx="6.6" cy="17.4" r="2.4"/><circle cx="16.6" cy="15.4" r="2.4"/></svg>`},
  settings:{name:'設置',iconSvg:`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`},
  xiaojuchang:{name:'小劇場',iconSvg:`<svg viewBox="0 0 24 24"><path d="M3.2 4.4h17.6"/><path d="M5.3 4.4v4.4c0 4.5 2.7 7.8 6.7 7.8s6.7-3.3 6.7-7.8V4.4"/><circle cx="9.4" cy="9.3" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.6" cy="9.3" r="1.1" fill="currentColor" stroke="none"/><path d="M9.5 12.6c1.5 1.2 3.5 1.2 5 0"/><path d="M8.2 19.4c1.2.9 2.4 1.4 3.8 1.4s2.6-.5 3.8-1.4"/></svg>`}
};

const DESK_CAP=740;
function deskHeight(item){
  if(item.type==='app')return 82;
  const cmp=(item.type||'').indexOf('widget_cmp')===0;
  const sz=item.sz||'4x2';
  if(cmp){
    if(sz==='4x4')return 360;
    if(sz==='4x2')return 200;
    if(sz==='2x2')return 150;
    if(sz==='1x1')return 80;
    return 150;
  }
  if(sz==='4x4')return 190;
  if(sz==='4x2')return 96;
  if(sz==='2x2')return 120;
  if(sz==='1x1')return 80;
  return 96;
}
function deskSpan(item){
  if(item.type==='app')return 1;
  const sz=item.sz||'4x2';
  if(sz==='4x4'||sz==='4x2')return 4;
  if(sz==='2x2')return 2;
  return 1;
}

function deskOwnerName(){
  const key=DB.get('pcSelected','me');
  if(key==='me')return (userProfile.name||'我');
  const c=(chars||[]).find(x=>x.id===key);
  return c?(c.remark||c.name):(userProfile.name||'我');
}

