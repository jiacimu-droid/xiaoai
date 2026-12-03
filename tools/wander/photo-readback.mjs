// Center the already-rendered landscape frame without stretching.
export function photoCrop(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2)return null;
 const aspect=16/9;
 const w=Math.floor(Math.min(width,height*aspect)),h=Math.floor(Math.min(height,width/aspect));
 if(w<2||h<2)return null;
 return {x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),w,h};
}
