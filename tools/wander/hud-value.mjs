// Repeated WebView HUD refreshes shouldn't re-write the same DOM values.
// Return the assigned value so chained HUD flags keep their evaluation order.
export function hudValue(node,key,value){
 const next=key==='hidden'||key==='disabled'||key==='checked'?Boolean(value):
  key==='textContent'?(value==null?'':String(value)):String(value);
 if(node[key]!==next)node[key]=next;
 return value;
}
