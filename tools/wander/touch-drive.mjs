// Normalize a circular dead zone and rotate the input into the view plane.
export function stickVector(x,z,radius,dead=.16){
 const r=Math.hypot(x,z);
 if(!Number.isFinite(r)||!(radius>0)||r<=radius*dead)return {x:0,z:0};
 const power=Math.min(1,(r/radius-dead)/(1-dead));
 return {x:x/r*power,z:z/r*power};
}
export function cameraDrive(x,z,yaw){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(yaw))return {x:0,z:0};
 const n=Math.max(1,Math.hypot(x,z)),sin=Math.sin(yaw),cos=Math.cos(yaw);
 return {x:(x*cos+z*sin)/n,z:(z*cos-x*sin)/n};
}
