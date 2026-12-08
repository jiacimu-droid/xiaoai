// A sample is never a saved outfit. Only the shop owns the purchase boundary.
export function createFittingSession({valid,showSample,restore,checkout}){
 let active=true,sample=false;
 function compare(on){
  if(!active||!valid()||typeof on!=='boolean')return false;
  if(on===sample)return true;
  if(!(on?showSample():restore()))return false;
  sample=on;
  return true;
 }
 return {
  compare,sample:()=>sample,
  buy(){
   if(!active||!sample||!valid())return null;
   const receipt=checkout();
   if(!receipt)return null;
   active=false;sample=false;
   return receipt;
  },
  close(){
   if(!active)return;
   active=false;sample=false;restore();
  },
 };
}
