import test from 'node:test';
import assert from 'node:assert/strict';
import {BOOKSHOP_NOTE_KEY,bookshopDestination,changeBookshopNote,readBookshopNote} from './bookshop-note.mjs';
import {BOOK_PAGES,BOOK_STAND,LOUNGE_BOOK_KEY} from './lounge-book.mjs';
import {ORDER_KEY,SHOP} from './corner-shop.mjs';
import {boardActivities} from './activity-board.mjs';
const last=BOOK_PAGES.length-1,day='2026-12-11';
const position=p=>({...p,node:p.id,target:null,moving:false});
const ctx=(p=BOOK_STAND)=>({chapter:4,foreground:true,view:{player:position(p)},
 status:{ready:true,recovering:false,bedroomReady:true,loungeBook:last,cornerShopReady:true,loaded:['new_street_surface']}});
function fixture(id='book-count',finished=true){
 const saved=new Map([[ORDER_KEY,JSON.stringify({version:1,total:1,finished:day,last:day,work:null,letters:[id]})],
  [LOUNGE_BOOK_KEY,JSON.stringify({version:1,page:last,finished})]]);
 return {saved,getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
}
test('bookshop card requires the actual order, last page read in the 3D room, and an explicit choice',()=>{
 const base=ctx(),action={...base,action:'write',choice:'lamp'};
 for(const s of [fixture('early-bus'),fixture('book-count',false)])assert.equal(changeBookshopNote(s,action),null);
 const s=fixture();
 for(const a of [{...action,foreground:false},{...action,chapter:3},{...action,choice:'toString'},
  {...action,view:ctx(SHOP.points.till).view},{...action,status:{...base.status,loungeBook:null}}])
  assert.equal(changeBookshopNote(s,a),null);
 assert.equal(s.getItem(BOOKSHOP_NOTE_KEY),null);
 assert.deepEqual(changeBookshopNote(s,action),{version:1,stage:'draft',choice:'lamp'});
 assert.equal(changeBookshopNote(s,{...action,choice:'clock'}),null);
});
test('delivery is single, persists across reload, and leaves source book and order receipts untouched',()=>{
 const s=fixture(),order=s.getItem(ORDER_KEY),book=s.getItem(LOUNGE_BOOK_KEY);
 changeBookshopNote(s,{...ctx(),action:'write',choice:'clock'});
 assert.equal(changeBookshopNote(s,{...ctx(),action:'send'}),null);
 const at=ctx(SHOP.points.till);
 assert.equal(changeBookshopNote(s,{...at,status:{...at.status,loaded:[]},action:'send'}),null);
 assert.equal(changeBookshopNote(s,{...at,view:{player:{...at.view.player,moving:true}},action:'send'}),null);
 const prior=s.getItem(BOOKSHOP_NOTE_KEY);
 assert.throws(()=>changeBookshopNote({...s,setItem(){throw Error('full');}},{...at,action:'send'}),/full/);
 assert.equal(s.getItem(BOOKSHOP_NOTE_KEY),prior);
 const sent=changeBookshopNote(s,{...at,action:'send'});
 assert.deepEqual(readBookshopNote(s.getItem(BOOKSHOP_NOTE_KEY)),{version:1,stage:'sent',choice:'clock'});
 assert.equal(sent.stage,'sent');assert.equal(changeBookshopNote(s,{...at,action:'send'}),null);
 assert.equal(s.getItem(ORDER_KEY),order);assert.equal(s.getItem(LOUNGE_BOOK_KEY),book);
});

test('story route goes from the exact existing tea table to the real shop and ends in the journal',()=>{
 const find=state=>boardActivities({chapter:4,bookshopStory:state}).find(x=>x.route==='bookshopStory');
 assert.equal(find(),undefined);
 assert.equal(find({stage:'read',node:bookshopDestination('read')}).walkNode,BOOK_STAND.id);
 assert.equal(find({stage:'draft',node:bookshopDestination('draft')}).walkNode,SHOP.points.till.id);
 assert.equal(find({stage:'sent'}).button,'翻看荐书卡');
 assert.equal(readBookshopNote('{"version":1,"stage":"draft","choice":"constructor"}'),null);
});
