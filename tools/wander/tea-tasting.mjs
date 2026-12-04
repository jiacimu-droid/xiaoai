export const TEA_BOOK='wander-tea-tasting-v1';
export const TEAS=Object.freeze({
 hojicha:Object.freeze({name:'焙茶',description:'烘烤茶香',color:0x9a4d21}),
 matcha:Object.freeze({name:'抹茶',description:'清新的茶香',color:0x739d47}),
 blossom:Object.freeze({name:'花果茶',description:'酸甜的花果香',color:0xbf5278}),
});
const isTea=x=>typeof x==='string'&&Object.hasOwn(TEAS,x);
const actionTea=Object.freeze(Object.fromEntries(Object.keys(TEAS).map(id=>['tea_'+id,id])));
export const TASTING_ACTIONS=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不喝'}),
 ...Object.entries(actionTea).map(([id,tea])=>Object.freeze({id,label:'我喝'+TEAS[tea].name})),
]);
export function teaOrderResult(player,result){
 if(!isTea(player))return null;
 if(result?.actionId==='wait')return {kind:'declined'};
 const id=result?.actionId;
 if(typeof id!=='string'||!Object.hasOwn(actionTea,id))return null;
 return {kind:'drink',pair:{player,companion:actionTea[id]}};
}
export function teaPair(x){
 if(!isTea(x?.player)||!isTea(x?.companion))return null;
 return {player:x.player,companion:x.companion};
}
export const teaPairKey=x=>[x.player,x.companion].sort().join('+');
export const teaPairTitle=x=>TEAS[x.player].name+' × '+TEAS[x.companion].name;
const keys=new Set(Object.keys(TEAS).flatMap(player=>Object.keys(TEAS).map(companion=>teaPairKey({player,companion}))));
const blank=()=>({version:1,recipes:[],last:null});
export function parseTeaBook(raw){
 if(typeof raw!=='string'||raw.length>512)return blank();
 try{
  const data=JSON.parse(raw),last=teaPair(data?.last);
  if(data?.version!==1||!Array.isArray(data.recipes)||data.recipes.length>keys.size||
   new Set(data.recipes).size!==data.recipes.length||!data.recipes.every(x=>keys.has(x))||
   (!!data.recipes.length!==!!last)||(last&&!data.recipes.includes(teaPairKey(last))))return blank();
  return {version:1,recipes:[...data.recipes],last};
 }catch{return blank();}
}
// Only the matching shared, finished physical cup play may leave a recipe.
export function writeTeaTasting(storage,play,event){
 const pair=teaPair(play?.tasting);
 if(!pair||!Number.isSafeInteger(play.id)||play.id<1||event?.id!==play.id||
    play.shared!==true||event.shared!==true||event.completed!==true)return null;
 const old=parseTeaBook(storage.getItem(TEA_BOOK)),k=teaPairKey(pair);
 const added=!old.recipes.includes(k);
 const book={version:1,recipes:added?[...old.recipes,k]:old.recipes,last:pair};
 const previous=old.last;
 if(added||previous?.player!==pair.player||previous?.companion!==pair.companion)
  storage.setItem(TEA_BOOK,JSON.stringify(book));
 return {book,added};
}

export function mountTeaTasting(document,button,bookPanel){
 const make=(tag,id,text)=>{
  const e=document.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;
 };
 const menu=make('dialog','teaTastingMenu');
 menu.setAttribute('aria-labelledby','teaTastingTitle');
 const title=make('h2','teaTastingTitle','西边茶间 · 配茶');
 const intro=make('p',null,'先挑一杯你想喝的茶。');
 function picker(id,label){
  const group=make('label',null,label+' '), select=make('select',id);
  for(const [k,tea] of Object.entries(TEAS)){
   const option=make('option',null,tea.name+' · '+tea.description);option.value=k;select.append(option);
  }
  group.append(select);
  return {group,select};
 }
 const p=picker('tastingPlayer','我喝'),c=picker('tastingCompanion','给同伴');
 const note=make('p','tastingPreview');note.setAttribute('aria-live','polite');
 let book=blank(),withRole=false;
 c.select.value='blossom';
 const actions=make('div');actions.className='bookNav';
 const go=make('button','tastingGo'),back=make('button','tastingBack','下次再试');
 actions.append(go,back);menu.append(title,intro,p.group,c.group,note,actions);
 const sheet=make('p','bookTeaTasting'),list=make('small','bookTeaTastingList');
 sheet.hidden=list.hidden=true;bookPanel.append(sheet,list);
 const chosen=()=>teaPair({player:p.select.value,companion:c.select.value});
 function preview(){
  const x=chosen();if(!x)return;
  if(withRole){note.textContent='同伴会自己选喝哪杯，也可以不喝。';return;}
  note.textContent=book.recipes.includes(teaPairKey(x))?'这一对在茶谱里了。':'这是还没尝过的一对。';
 }
 p.select.onchange=c.select.onchange=preview;
 document.body.append(menu);
 const css=make('style',null,`
 #teaTastingMenu{width:min(370px,90vw);max-height:92dvh;overflow:auto;border:1px solid #d7bd8c;border-radius:14px;padding:12px 15px;background:#f2e6d2;color:#30271d}
 #teaTastingMenu::backdrop{background:#172226a6}#teaTastingMenu h2{font-size:18px;margin:0}
 #teaTastingMenu p{font-size:13px;margin:6px 0 9px}#teaTastingMenu label{display:block;margin:4px 0;line-height:1.15;font-size:13px}
 #teaTastingMenu label[hidden]{display:none}
 #teaTastingMenu select,#teaTastingMenu button{color:#30271d;background:#fff8e9;border-color:#a78d62;font-size:13px}
 #teaTastingMenu select{min-height:36px;width:min(215px,64vw)}#teaTastingMenu .bookNav{margin-top:8px}
 #teaTastingMenu #tastingGo{background:#45563d;color:#fff1cd}#bookTeaTastingList{display:block;color:#eed4ac} #tastingPreview{color:#664b31}
 `);
 document.head.append(css);
 back.onclick=()=>menu.close();
 return {
  menu,go,
  open(role,book){
   if(menu.open)return;
   const last=book.last;
   if(last){p.select.value=last.player;c.select.value=last.companion;}
   withRole=role===true;c.group.hidden=withRole;
   intro.textContent=withRole?'先选你的茶，再问同伴想喝什么。':'给两人各挑一种茶，一起喝完才会留下这对茶谱。';
   preview();go.textContent=withRole?'请同伴选茶':'一起喝这两杯';
   menu.showModal();
  },
  chosen,
  render(next){
   book=next;
   const s=book.last;
   sheet.hidden=list.hidden=!s;
   const t=s?'双人茶谱 · '+book.recipes.length+' / '+keys.size+' 种。上次：'+teaPairTitle(s)+'。':'';
   if(sheet.textContent!==t)sheet.textContent=t;
   const recipes=book.recipes.map(k=>k.split('+').map(id=>TEAS[id].name).join('＋')).join('、');
   if(list.textContent!==recipes)list.textContent=recipes;
   if(s)button.title='已尝过 '+book.recipes.length+' 种组合';
  },
 };
}

