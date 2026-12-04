// A scene-local game rule. No in-app chat, model calls, or simulated AI authorship.
const landmarks={s5:[-7,2.34],n9:[7,0],n12:[19,0],s12:[19,2.34],north_12:[19,-2.34]};
export function lanternAt(actor,node){
  const point=landmarks[node];
  return !!(point&&actor?.node===node&&!actor.moving&&actor.target===null&&Math.hypot(actor.x-point[0],actor.z-point[1])<.65);
}

export function createLanternWalk(savedStage=0){
  let lit=savedStage===1||savedStage===2, reunited=savedStage===2;
  const statuses=[
    '两人分别站上西灯和东灯，同时点亮街区。点「我」或「同伴」再选目的地。', 
    '双灯亮了。到东边鸟居会合：一个站路边，一个站人行道，别挤在同一个点。', 
    '抵达鸟居！今晚的故事已找到。你们仍可以自由散步。',
  ];
  return {
    step(s){
      if(!lit)lit=(lanternAt(s.player,'s5')&&lanternAt(s.companion,'n9'))||(lanternAt(s.player,'n9')&&lanternAt(s.companion,'s5'));
      const sidewalk=a=>lanternAt(a,'s12')||lanternAt(a,'north_12');
      if(lit&&((lanternAt(s.player,'n12')&&sidewalk(s.companion))||(sidewalk(s.player)&&lanternAt(s.companion,'n12'))))reunited=true;
      return reunited?2:lit?1:0;
    },
    label:n=>statuses[n],
  };
}
