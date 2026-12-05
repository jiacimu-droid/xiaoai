// Local presentation only: the original book still owns records, photo URLs,
// chapter gates and actions. No assets, fonts or demo stories are requested.
const pages=[
 ['story','01','CHAPTER / I','第一盏为你留的灯','一起走过的故事和收下的小事。','序章'],
 ['photo','02','PHOTO','街灯旁的合影','两个人在街灯下留下的实景合影。','合影'],
 ['stop','03','TICKET','街角的小票','贩卖机前留下的两杯饮品。','小票'],
 ['mail','04','LETTER','给未来的我们','把那时的照片和你写的话封存起来。','来信'],
 ['station','05','STATION','西口见','沿不同的岔路，在同一个出口重逢。','车票'],
 ['river-photo','06','RIVERSIDE','河畔长椅的合影','在河边并肩坐下时拍的实景。','河畔'],
 ['sofa-photo','07','AT HOME','客厅沙发的合影','回到家，在临水客厅并肩坐一会儿。','家'],
];
const styles=`
dialog#book.winterMemoir{
 --ice:#c9e0f4;--ink:#f1f6ff;--dim:#a9bdd0;--line:#b9d6ef45;
 box-sizing:border-box;width:min(920px,calc(100vw - 24px));max-width:none;
 max-height:calc(100dvh - 22px);padding:0;margin:auto;overflow:auto;overscroll-behavior:contain;
 border:1px solid #a4c4e461;border-radius:2px;background:#081322;color:var(--ink);
 font-family:"Noto Serif CJK SC","Songti SC",SimSun,serif;
 scrollbar-color:#728ba2 #081322;box-shadow:0 22px 90px #02060fc9;
}
dialog#book.winterMemoir::backdrop{background:#030a15d9}
#book.winterMemoir .memoirShell{position:relative;isolation:isolate;
 background:radial-gradient(ellipse at 50% 10%,#a4cbed24,transparent 46%),
 radial-gradient(ellipse at 93% 72%,#45729b34,transparent 65%),
 linear-gradient(180deg,#101d2e,#0a1725 57%,#081221);
}
#book.winterMemoir .memoirShell:before{
 position:absolute;content:"";inset:7px;border:1px solid #b1cef721;z-index:-1;pointer-events:none;
}
#book.winterMemoir .memoirCorners{position:absolute;inset:3px;pointer-events:none;background:
 linear-gradient(var(--ice),var(--ice)) left top/15px 1px,linear-gradient(var(--ice),var(--ice)) left top/1px 15px,
 linear-gradient(var(--ice),var(--ice)) right top/15px 1px,linear-gradient(var(--ice),var(--ice)) right top/1px 15px,
 linear-gradient(var(--ice),var(--ice)) left bottom/15px 1px,linear-gradient(var(--ice),var(--ice)) left bottom/1px 15px,
 linear-gradient(var(--ice),var(--ice)) right bottom/15px 1px,linear-gradient(var(--ice),var(--ice)) right bottom/1px 15px;
 background-repeat:no-repeat;opacity:.6}
#book.winterMemoir .memoirHeader{position:relative;min-width:0;display:grid;justify-items:center;text-align:center;
 padding:18px 54px 15px;border-bottom:1px solid var(--line);overflow:hidden}
#book.winterMemoir .memoirHeader:after{position:absolute;content:"";border-top:1px solid #a4caef35;
 width:124%;height:160px;border-radius:50%;top:48px;left:-12%;pointer-events:none;z-index:-1}
#book.winterMemoir .memoirHeader p{margin:0;color:#d8e6f3;font-size:clamp(11px,1.7vw,14px);letter-spacing:.17em}
#book.winterMemoir .memoirKicker{font:italic 10px/1.5 Georgia,serif;letter-spacing:.19em;color:var(--ice);
 min-width:0;text-align:center;text-transform:uppercase;margin-top:3px}
#book.winterMemoir .memoirHero{position:relative}
#book.winterMemoir .memoirHero:before{content:"MEMORIAL ALBUM";position:absolute;left:50%;top:33%;transform:translateX(-50%);
 font:600 clamp(27px,8.2vw,75px)/.9 Georgia,serif;white-space:nowrap;letter-spacing:.1em;color:#9cb7dc2c;pointer-events:none;z-index:-1}
#book.winterMemoir .memoirHeader h2{font-family:inherit;margin:10px 0 0;font-size:clamp(43px,8.6vw,73px);
 text-indent:.16em;letter-spacing:.16em;line-height:1.10;color:#f0f7ff;text-shadow:0 0 18px #77a5d173}
#book.winterMemoir .memoirHero span{display:inline-block}
#book.winterMemoir .memoirHero span:nth-child(2){transform:translateY(.11em)}
#book.winterMemoir .memoirHero span:nth-child(3){transform:translateY(-.05em)}
#book.winterMemoir .memoirStars{font:12px/1 Georgia,serif;letter-spacing:.78em;color:#b8d6f3;margin-top:14px}
#book.winterMemoir .memoirSnow{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:-1;background:
 radial-gradient(circle at 9% 12%,#cae3ff8a 0 1px,transparent 1.6px),radial-gradient(circle at 16% 35%,#cae3ff63 0 1px,transparent 1.6px),
 radial-gradient(circle at 87% 14%,#cae3ff82 0 1px,transparent 1.5px),radial-gradient(circle at 82% 45%,#bcd9f284 0 .8px,transparent 1.5px),
 radial-gradient(circle at 69% 81%,#d2e8ff5c 0 1px,transparent 1.5px),radial-gradient(circle at 24% 74%,#cae3ff68 0 .8px,transparent 1.5px)}
#book.winterMemoir .memoirSnow i{position:absolute;top:0;color:#cde5fe85;animation:memoirDrift 11s linear infinite;
 font:12px/1 Georgia,serif;text-shadow:0 0 9px #b6d6f5}
#book.winterMemoir .memoirSnow i:nth-child(1){left:15%;animation-delay:-3s}#book.winterMemoir .memoirSnow i:nth-child(2){left:52%;animation-delay:-7s;font-size:7px}
#book.winterMemoir .memoirSnow i:nth-child(3){left:78%;animation-delay:-9s}#book.winterMemoir .memoirSnow i:nth-child(4){left:93%;animation-delay:-5s;font-size:8px}
@keyframes memoirDrift{0%{transform:translate3d(12px,-13px,0);opacity:0}12%,84%{opacity:.75}
100%{transform:translate3d(-62px,410px,0) rotate(135deg);opacity:0}}
#book.winterMemoir .memoirViewport{overflow-x:auto;overscroll-behavior-x:contain;
 scrollbar-width:thin;scrollbar-color:#adc8e38c transparent;scroll-snap-type:x proximity;
 padding:14px 14px 14px;min-width:0}
#book.winterMemoir .memoirViewport:focus-visible{outline:2px solid var(--ice);outline-offset:-5px}
#book.winterMemoir .memoirTrack{display:flex;position:relative;align-items:flex-start;gap:14px;
 width:max-content;min-width:100%;padding:26px 4px 4px;}
#book.winterMemoir .memoirTrack:before{position:absolute;content:"";top:2px;left:-7px;right:-7px;height:26px;
 border-bottom:1px solid #d2e4fb7a;border-radius:0 0 57% 48%;pointer-events:none}
#book.winterMemoir button.memoirCard{width:clamp(144px,29vw,195px);min-height:126px;box-sizing:border-box;white-space:normal;
 color:var(--ink);text-align:left;scroll-snap-align:center;border:1px solid #b5cde16e;border-radius:1px;margin:0;
 display:grid;align-content:space-between;gap:6px;padding:13px 12px 9px;background:
 radial-gradient(ellipse at 88% 10%,#aacbe820,transparent 58%),linear-gradient(156deg,#283c54,#152538);
 box-shadow:0 9px 17px #020c1988;position:relative;transform:rotate(-.8deg);font-family:inherit}
#book.winterMemoir button.memoirCard:nth-child(even){transform:rotate(.8deg)}
#book.winterMemoir button.memoirCard:before{content:"";position:absolute;left:50%;top:-15px;width:8px;height:23px;
 transform:translateX(-50%) rotate(12deg);border-radius:2px;box-shadow:0 1px 3px #07101c;
 background:linear-gradient(90deg,#7792a7,#d6e8f2 45%,#7897af);pointer-events:none}
#book.winterMemoir button.memoirCard:after{content:"";position:absolute;inset:4px;border:1px solid #bed8ef2b;pointer-events:none}
#book.winterMemoir button.memoirCard[aria-pressed="true"]{border-color:#c9e4f9;background:linear-gradient(155deg,#3d536b,#192e47);
 box-shadow:0 0 18px #a4caeb42,0 9px 17px #020c1988}
#book.winterMemoir button.memoirCard:disabled{opacity:.64;cursor:default;box-shadow:none}
#book.winterMemoir .memoirCardTop{display:flex;align-items:center;gap:7px;color:var(--ice);font:italic 10px/1.2 Georgia,serif;letter-spacing:.14em}
#book.winterMemoir .memoirCardTop b{font:400 20px/.9 Georgia,serif;color:var(--ink);letter-spacing:0}
#book.winterMemoir .memoirCard strong{font-size:clamp(15px,2.4vw,18px);line-height:1.25}
#book.winterMemoir .memoirBlurb{color:#d1dfec;font-size:11px;line-height:1.4}
#book.winterMemoir .memoirTag{font-size:10px;color:#bad5eb;border-top:1px solid #c2d7ee4d;display:block;padding-top:5px;letter-spacing:.10em}
#book.winterMemoir .memoirDetail{margin:4px clamp(13px,4vw,42px) 1px;
 border:1px solid #c1d7ee35;padding:clamp(10px,2.5vw,20px);background:#122335d6;min-width:0}
#book.winterMemoir .memoirDetail>section{max-width:650px;margin:0 auto;min-width:0}
#book.winterMemoir .memoirDetail .memoirBack{display:inline-block;margin:0 0 9px;min-height:40px}
#book.winterMemoir .memoirDetail h2{margin:3px 0 8px;line-height:1.3;color:#eef7ff}
#book.winterMemoir .memoirDetail p{margin:6px 0 11px;color:#dce7f2;line-height:1.55}
#book.winterMemoir .memoirDetail small{color:var(--ice)}
#book.winterMemoir .postcard img{background:#091424;border-radius:1px;border:1px solid #bfd9ed32}
#book.winterMemoir .postcard figcaption{color:#cfe2f1}
#book.winterMemoir [hidden]{display:none!important}
#book.winterMemoir .bookNav{justify-content:center;padding:5px 13px 11px}
#book.winterMemoir :is(#showStation,#showMail,#showPhoto,#showRiverPhoto,#showSofaPhoto,#showStop,#showStory){display:none!important}
#book.winterMemoir .bookNav button:not(.memoirCard),#book.winterMemoir .memoirDetail button,#book.winterMemoir .memoirClose{
 color:#e9f4fe;background:#263e55;border:1px solid #c0d9f06b;border-radius:2px;
 margin-top:3px;white-space:normal}
#book.winterMemoir .memoirClose{position:absolute;top:10px;right:10px;min-width:44px;min-height:44px;
 margin-top:0;font:24px/1 Georgia,serif;padding:0}
#book.winterMemoir button:focus-visible{outline:2px solid #e0f3ff;outline-offset:3px}
#book.winterMemoir .memoirFooter{border-top:1px solid var(--line);padding:8px 12px 14px;text-align:center;
 color:#c2d8ed;font:italic clamp(10px,1.7vw,13px)/1.35 Georgia,serif}
#book.winterMemoir .memoirFooter small{display:block;color:#9bb8d3;font:9px/1.4 Georgia,serif;letter-spacing:.18em;margin-top:4px}
@media(max-height:480px) and (orientation:landscape){
 #book.winterMemoir .memoirHeader{padding-top:7px;padding-bottom:9px}
 #book.winterMemoir .memoirHeader h2{font-size:40px;margin-top:4px}
 #book.winterMemoir .memoirStars{margin-top:8px}
 #book.winterMemoir .memoirViewport{padding-top:5px;padding-bottom:8px}
 #book.winterMemoir button.memoirCard{min-height:106px;padding-top:8px}
}
@media(prefers-reduced-motion:reduce){#book.winterMemoir .memoirSnow i{animation:none;display:none}}
`;

export function mountWinterMemoir(doc,openPage){
 const book=doc.querySelector('#book');
 if(!book||typeof openPage!=='function')return null;
 const nav=book.querySelector('.bookNav'),sections=['bookStory','bookPhoto','bookStop','bookMail','bookStation'].map(id=>book.querySelector('#'+id));
 if(!nav||sections.some(section=>!section)||book.classList.contains('winterMemoir'))return null;
 const make=(tag,parent,cls=null,label=null)=>{
  const node=doc.createElement(tag);
  if(cls)node.className=cls;if(label!==null)node.textContent=label;
  parent?.append(node);return node;
 };
 const style=make('style',doc.head);style.textContent=styles;
 const shell=make('div',book,'memoirShell');book.classList.add('winterMemoir');
 for(const config of [['memoirCorners',[]],['memoirSnow',['✻','✦','✽','·']]]){
  const art=make('div',shell,config[0]);art.setAttribute('aria-hidden','true');for(const flake of config[1])make('i',art,null,flake);
 }
 const header=make('header',shell,'memoirHeader');
 make('p',header,null,'把关于你的冬天，装订成册');
 make('small',header,'memoirKicker','A Winter Kept in Memory');
 const hero=make('h2',header,'memoirHero');hero.id='winterMemoirTitle';hero.setAttribute('aria-label','纪念册');
 for(const char of '纪念册')make('span',hero,null,char);
 const stars=make('span',header,'memoirStars','✦ · ✧');stars.setAttribute('aria-hidden','true');
 const close=make('button',header,'memoirClose','×');close.type='button';close.setAttribute('aria-label','关闭纪念册');
 close.onclick=()=>book.close();
 book.setAttribute('aria-labelledby',hero.id);book.removeAttribute('aria-label');
 const viewport=make('div',shell,'memoirViewport');viewport.tabIndex=0;viewport.setAttribute('aria-label','纪念页，横向滚动');
 const track=make('div',viewport,'memoirTrack');
 const detail=make('div',shell,'memoirDetail');detail.id='winterMemoirDetail';detail.tabIndex=-1;
 const back=make('button',detail,'memoirBack','‹ 返回纪念卡片');back.type='button';back.hidden=true;
 let selected='story';
 back.onclick=()=>{
  book.scrollTop+=viewport.getBoundingClientRect().top-book.getBoundingClientRect().top-8;
  cards.get(selected)?.card.focus({preventScroll:true});
 };
 for(const section of sections)detail.append(section);shell.append(nav);
 const foot=make('footer',shell,'memoirFooter','May the frost melt where your footsteps fall.');
 make('small',foot,null,'MEMORIAL ALBUM / A WINTER ARCHIVE');
 let ignoreClickUntil=0,drag=null;
 viewport.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button===0)drag={id:e.pointerId,start:e.clientX,left:viewport.scrollLeft,sliding:false};
 });
 viewport.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||e.buttons!==1)return;
  const dx=e.clientX-drag.start;
  if(!drag.sliding&&Math.abs(dx)<8)return;
  if(!drag.sliding){drag.sliding=true;viewport.setPointerCapture?.(e.pointerId);}
  e.preventDefault();viewport.scrollLeft=drag.left-dx;
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(type,e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.sliding)ignoreClickUntil=Date.now()+200;
  drag=null;
 });
 const cards=new Map();
 for(const [key,index,chapter,title,description,tag] of pages){
  const card=make('button',track,'memoirCard');card.type='button';card.dataset.page=key;
  card.setAttribute('aria-controls',detail.id);
  const top=make('span',card,'memoirCardTop');make('b',top,null,index+'.');make('span',top,null,chapter);
  make('strong',card,null,title);
  const blurb=make('span',card,'memoirBlurb',description),state=make('span',card,'memoirTag','✦ '+tag);
  card.onclick=e=>{if(e.detail>0&&Date.now()<ignoreClickUntil)return;openPage(key);};
  cards.set(key,{card,description,tag,blurb,state});
 }
 function sync(key,available={}){
  if(!cards.has(key)||key!=='story'&&!available[key])key='story';
  selected=key;back.hidden=key==='story';
  for(const [page,{card,description,tag,blurb,state}] of cards){
   const unlocked=Boolean(available[page]);
   card.disabled=page!=='story'&&!unlocked;card.setAttribute('aria-pressed',String(page===key));
   blurb.textContent=unlocked?description:page==='story'?'沿街走走，把第一段故事留在这里。':'有了这段漫游记录，就会挂上这一页。';
   state.textContent=unlocked?'✦ '+tag:'◇ 尚未收录';
  }
  const target=cards.get(key).card,{left,right}=viewport.getBoundingClientRect(),box=target.getBoundingClientRect();
  if(box.left<left+12||box.right>right-12)viewport.scrollLeft+=box.left-left-18;
  // A selected photo must actually be visible on short landscape
  // screens. Only scroll this modal, never the gameplay document.
  if(key!=='story'){
   const view=book.getBoundingClientRect(),panel=detail.getBoundingClientRect();
   if(panel.top>view.bottom-114||panel.top<view.top-18){
    book.scrollTop+=panel.top-view.top-8;
    detail.focus({preventScroll:true});
   }
  }
 }
 return {sync};
}
