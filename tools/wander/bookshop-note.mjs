import {ORDER_KEY,SHOP,readCornerOrder,shopScope} from './corner-shop.mjs';
import {BOOK_PAGES,BOOK_STAND,LOUNGE_BOOK_KEY,atLoungeBook,readLoungeBook} from './lounge-book.mjs';

export const BOOKSHOP_NOTE_KEY='wander-bookshop-note-v1';
export const BOOKSHOP_TITLE='给下一位读者';
export const bookshopChoices=Object.freeze({
 clock:Object.freeze({action:'推荐给赶时间的人',note:'推荐给赶时间的人。读到钟没被拨回准点那一页，可以慢一点。',reply:'我就把它放在车站游记旁吧。来问时刻表的读者，也可以坐下来翻两页。'}),
 lamp:Object.freeze({action:'推荐给晚归的人',note:'推荐给晚归的人。认错窗也不要紧，有人给你留着灯。',reply:'那就放窗边。下班晚的人从街上路过，还能看见书架上那盏灯。'}),
});
const knows=id=>typeof id==='string'&&Object.hasOwn(bookshopChoices,id);
export function readBookshopNote(raw){
 if(raw===null)return {stage:'read'};
 if(typeof raw!=='string'||raw.length>128)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version===1&&['draft','sent'].includes(r.stage)&&knows(r.choice))
   return {version:1,stage:r.stage,choice:r.choice};
 }catch{}
 return null;
}
export const bookshopEligible=storage=>readCornerOrder(storage.getItem(ORDER_KEY))?.letters?.includes('book-count')===true;
export const bookshopDestination=stage=>stage==='read'?BOOK_STAND.id:stage==='draft'?SHOP.points.till.id:null;
export function changeBookshopNote(storage,{action,choice,chapter,foreground,view,status}){
 if(chapter!==4||foreground!==true||!status?.ready||status.recovering||!view?.player||!bookshopEligible(storage))return null;
 const old=readBookshopNote(storage.getItem(BOOKSHOP_NOTE_KEY));
 if(!old)return null;
 let next;
 if(action==='write'&&old.stage==='read'&&knows(choice)&&status.bedroomReady&&status.loungeBook===BOOK_PAGES.length-1&&atLoungeBook(view.player)){
  const book=readLoungeBook(storage.getItem(LOUNGE_BOOK_KEY));
  if(!book?.finished||book.page!==BOOK_PAGES.length-1)return null;
  next={version:1,stage:'draft',choice};
 }else if(action==='send'&&old.stage==='draft'&&status.cornerShopReady&&
  status.loaded?.some(id=>id==='new_street_surface'||id==='new_street_facades')&&shopScope(view).till){
  next={...old,stage:'sent'};
 }else return null;
 storage.setItem(BOOKSHOP_NOTE_KEY,JSON.stringify(next));
 return next;
}
