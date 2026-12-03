// A scene-local game rule. No in-app chat, model calls, or simulated AI authorship.
export function createLanternWalk(savedStage=0){
  let lit=savedStage===1||savedStage===2, reunited=savedStage===2;
  const landmarks={s5:[-7,2.34],n9:[7,0],n12:[19,0]};
  const on=(actor,node)=>actor.node===node&&!actor.moving&&actor.target===null&&Math.hypot(actor.x-landmarks[node][0],actor.z-landmarks[node][1])<.65;
  const statuses=[
    '两人分别站上西灯和东灯，同时点亮街区。点「我」或「同伴」再选目的地。', 
    '双灯亮了。点「跟随」，两人一起走到东边鸟居。', 
    '抵达鸟居！今晚的故事已找到。你们仍可以自由散步。',
  ];
  return {
    step(s){
      if(!lit)lit=(on(s.player,'s5')&&on(s.companion,'n9'))||(on(s.player,'n9')&&on(s.companion,'s5'));
      if(lit&&on(s.player,'n12')&&on(s.companion,'n12'))reunited=true;
      return reunited?2:lit?1:0;
    },
    label:n=>statuses[n],
  };
}
