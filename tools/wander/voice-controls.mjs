// Text stays in the native host. User tapping this button redeems an
// opaque receipt for that accepted role line, with no second model turn.
export function makeWanderVoice(native,session,changed){
 let line=null,active=null,generation=0,enabled=true;
 const render=(status='')=>changed({available:enabled&&!!line,playing:!!active,status});
 const payload=(type,l)=>({type,role:l.role,session,voiceReceipt:l.token});
 function stop(clear=false){
  const old=active;generation++;active=null;
  if(clear)line=null;
  if(old)native.call(payload('stopVoice',old),5000).catch(()=>{});
  render();
 }
 return {
  offer(role,token){
   stop(true);
   if(typeof role==='string'&&role&&typeof token==='string'&&/^[a-f0-9-]{36}$/.test(token)){
    line={role,token};render();
   }
  },
  clear(){stop(true);},
  setEnabled(value){enabled=value!==false;if(!enabled)stop();else render();},
  async toggle(who){
   if(!enabled||!line||who!==line.role)return;
   if(active){stop();return;}
   const turn=++generation;active=line;render('正在准备声音…');
   try{
    const result=await native.call(payload('listen',active),60000);
    if(turn!==generation)return;
    active=null;
    render(result?.played?'':result?.cancelled?'':'这句没能播出来，字幕还在。');
   }catch(error){
    if(turn!==generation)return;
    active=null;render(error?.message||'这句没能播出来，字幕还在。');
   }
  }
 };
}
