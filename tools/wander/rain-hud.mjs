// The shared Rain Letters header, fitted to the landscape game HUD.
// Keeps the original game heading and live #cityLight, without a demo timer,
// remote fonts, extra canvas, or new inputs layered on the street.
const NS='http://www.w3.org/2000/svg';
const art=[
 ['path',{fill:'#c8e8ff','fill-opacity':'.22',d:'M31 11C18 10 7 22 4 35q5-4 10 0 5-4 11 0 6-5 12 0 5-4 10 0 5-4 9 0C54 22 44 10 31 11Z'}],
 ['path',{fill:'#65a9e4','fill-opacity':'.26',d:'M31 11Q21 16 14 35q5-4 11 0Q28 17 31 11Zm0 0q13 7 16 24-5-4-10 0-2-16-6-24Z'}],
 ['path',{fill:'none',stroke:'#e6f5ff','stroke-opacity':'.93','stroke-width':'.7','stroke-linecap':'round','stroke-linejoin':'round',d:'M31 7v4m0 0Q17 17 14 35m17-24q-6 9-6 24m6-24v24m0-24q6 9 6 24m-6-24q12 6 16 24M4 35q5-4 10 0 5-4 11 0 6-5 12 0 5-4 10 0 5-4 9 0M31 35v17q0 7-6 7-4 0-4-4'}],
 ['path',{fill:'#7bbbec','fill-opacity':'.83',d:'M7 41c0 2.8-3 4.6-3 7a3 3 0 0 0 6 0c0-2.4-2.5-4.5-3-7Z'}],
 ['path',{fill:'none',stroke:'#d8efff','stroke-width':'.65','stroke-opacity':'.68',d:'M51 11c0 1.8-2 3.6-2 4.8a2 2 0 0 0 4 0c0-1.2-2-3.1-2-4.8Z'}],
 ['path',{fill:'none',stroke:'#80b7e6','stroke-opacity':'.40','stroke-width':'.65',d:'m16 7-3 5m27-7-3 5m14 35-3 5m-10-9-3 5m-24-9-2 4'}],
];
const css=`
#chromeContent{--wander-rain-line:#9acdf44a;--wander-rain-ice:#dff2ff}
#chromeContent .top.wanderRainTop{min-width:0}
#chromeContent .top.wanderRainTop.chip{
 padding:0;background:transparent;border-color:transparent;border-radius:11px
}
#chromeContent .top.wanderRainTop.chip>:not(.wanderRainTitle){
 margin:0;padding:3px 9px;background:#081a2be8;border-inline:1px solid #9acdf43a;
 max-width:100%;overflow-wrap:anywhere
}
#chromeContent .top.wanderRainTop.chip>:last-child:not(.wanderRainTitle){border-radius:0 0 8px 8px}
#chromeContent .wanderRainTitle{
 position:relative;isolation:isolate;display:grid;align-items:center;
 grid-template-columns:clamp(42px,9vw,58px) minmax(0,1fr);
 width:min(206px,100%);min-width:0;min-height:51px;padding:0 9px 0 1px;
 border:1px solid var(--wander-rain-line);border-radius:12px;overflow:hidden;
 background:radial-gradient(85% 170% at 9% 65%,#204b70a8,transparent 65%),
  linear-gradient(105deg,#071727f3 4%,#102d47e9 58%,#0b2037eb);
 box-shadow:0 4px 14px #0209155c,inset 0 1px #cde9ff12;
 pointer-events:none
}
#chromeContent .wanderRainTitle::before{
 content:'';inset:0;position:absolute;z-index:-1;pointer-events:none;opacity:.52;
 background:repeating-linear-gradient(110deg,#b9deff21 0 1px,transparent 1px 14px),
  linear-gradient(90deg,transparent 32%,#afdcff0c 71%,transparent)
}
#chromeContent .wanderRainTitle::after{
 content:'';position:absolute;pointer-events:none;left:6px;right:6px;bottom:0;height:1px;
 background:linear-gradient(90deg,transparent,#9ccef286 44%,#577eaf4c 76%,transparent)
}
#chromeContent .wanderRainArt{
 width:100%;height:48px;display:block;transform:rotate(-9deg);
 padding:2px 1px 1px;color:#bce3ff
}
#chromeContent .wanderRainWords{min-width:0;text-shadow:none;padding:4px 0 3px}
#chromeContent .wanderRainKicker{
 display:block;font:600 7px/1.08 Georgia,serif;color:#a6cef0;white-space:nowrap;letter-spacing:.20em
}
#chromeContent .wanderRainTitle h1{
 display:flex;align-items:baseline;flex-wrap:wrap;gap:0 6px;margin:1px 0 0;color:var(--wander-rain-ice);
 font:600 clamp(14px,3.85dvh,19px)/1.2 'Songti SC','Noto Serif CJK SC',serif;
 letter-spacing:.03em;text-shadow:none
}
#chromeContent .wanderRainName{white-space:nowrap}
@supports (background-clip:text){
 #chromeContent .wanderRainName{
  background:linear-gradient(110deg,#fff 5%,#dbf0ff 39%,#8ecbff 82%,#e8f6ff 100%);
  background-clip:text;color:transparent
 }
}
#chromeContent .wanderRainTitle #cityLight{
 display:block;white-space:nowrap;font:400 10px/1.08 system-ui,sans-serif;color:#b2cef1;
 letter-spacing:.025em
}
#chromeContent .top:not(.chip) .wanderRainTitle{width:min(206px,calc(100vw - 148px))}
#chromeContent .top.wanderRainTop:not(.chip)+.messageDock{top:calc(var(--top) + 58px)}
#chromeContent .quick>#routesToggle,#chromeContent .quick>#hideHud:not(.jarButton),
#chromeContent #wanderSettingsOpen{
 background:linear-gradient(145deg,#183653ee,#0c2339f2);border-color:var(--wander-rain-line);color:#dff2ff
}
#chromeContent .quick>#routesToggle:focus-visible,
#chromeContent .quick>#hideHud:focus-visible,#chromeContent #wanderSettingsOpen:focus-visible{
 outline-color:#9bd4ff
}
body[data-arcade-round]:not([data-arcade-round="idle"]) #chromeContent .wanderRainTitle{display:none}
@media(max-width:430px){
 #chromeContent .wanderRainTitle{grid-template-columns:39px minmax(0,1fr);padding-right:5px;min-height:47px}
 #chromeContent .wanderRainArt{height:42px}
 #chromeContent .wanderRainKicker{letter-spacing:.11em}
 #chromeContent .top.wanderRainTop:not(.chip)+.messageDock{top:calc(var(--top) + 53px)}
}
`;
export function decorateRainHud(doc){
 const top=doc.getElementById('chromeContent')?.querySelector('.top');
 const heading=top?.querySelector('h1'),light=heading?.querySelector('#cityLight');
 if(!top||!heading||!light||!doc.head||top.querySelector('.wanderRainTitle'))return false;
 const name=Array.from(heading.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
 if(!name)return false;
 const make=(tag,cls)=>{const n=doc.createElement(tag);n.className=cls;return n;};
 const box=make('div','wanderRainTitle'),words=make('div','wanderRainWords'),kicker=make('span','wanderRainKicker');
 kicker.textContent='RAIN LETTERS · TOKYO';kicker.setAttribute('aria-hidden','true');
 const svg=doc.createElementNS(NS,'svg');
 svg.setAttribute('class','wanderRainArt');svg.setAttribute('viewBox','0 0 62 64');
 svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 for(const [tag,attrs] of art){
  const n=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);
 }
 const title=make('span','wanderRainName');title.textContent=name;
 top.insertBefore(box,heading);heading.replaceChildren(title,light);words.append(kicker,heading);box.append(svg,words);
 top.classList.add('wanderRainTop');
 const style=doc.createElement('style');style.id='wanderRainHudStyle';style.textContent=css;doc.head.append(style);
 return true;
}
