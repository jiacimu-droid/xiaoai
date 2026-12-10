import {RAIN_STORY_NAME,rainInspection,canWorkRainTable,rainTableLabel} from './weather-story.mjs';

export function mountRainStory(doc,{plan,story,runtime,walk,returnToTailor,notice}){
 if(!plan||!story)return null;
 const button=doc.createElement('button');button.type='button';button.id='tailorRainTrace';button.hidden=true;
 doc.querySelector('.chapterControls').append(button);
 const memo=doc.createElement('p');memo.id='tailorRainMemo';doc.querySelector('#bookStory').append(memo);
 function refreshMemo(state){memo.hidden=state.stage==='idle';memo.textContent=memo.hidden?'':RAIN_STORY_NAME+' · '+story.memo();}
 story.watch(refreshMemo);refreshMemo(story.state());
 let frame=null,choice=null,goal=null,tableFocus=false;
 const finish=doc.createElement('button');finish.type='button';finish.id='tailorRainBack';finish.hidden=true;
 finish.textContent='放下，回到茶间';button.after(finish);
 function setFocus(value){tableFocus=value&&runtime.rainTableFocus(true)===true;if(!tableFocus)runtime.rainTableFocus(false);}
 finish.onclick=()=>{if(authorized()&&!finish.hidden)setFocus(false);};
 const authorized=()=>frame?.visible&&!doc.hidden&&!doc.querySelector('dialog[open]');
 button.onclick=()=>{
  if(!authorized()||button.hidden)return;
  if(choice==='back'){returnToTailor();return;}
  if(choice==='table-enter'){setFocus(true);return;}
  if(choice==='table-walk'){if(!walk(plan.player))notice('这会儿走不到茶桌，先让出茶间的门。');return;}
  if(choice==='table-work'){
   try{
    const updated=story.work(plan,runtime.snapshot(),runtime.status(),runtime.rainTableDrawn());
    if(updated)notice(updated.table===2?story.memo():'第一步做好了，还差一步。');
   }catch{notice('没能保存，桌上的衣料没改变。');}
   return;
  }
  if(choice==='inside'){
   if(!walk(plan.player))notice('茶间里暂时走不过去，可以沿院门自己走进来。');
   return;
  }
  if(!choice)return;
  try{
   const step=story.inspect(plan,choice,runtime.snapshot(),runtime.status(),runtime.weatherStatus());
   if(step)notice(story.memo());
  }catch{notice('这次见到的雨况没存住，前面的记号还在。');}
 };
 return {goal:()=>goal,refresh(f){
  frame=f;choice=null;goal=null;
  const state=story.state(),p=f.view.player,near=Math.hypot(p.x-plan.street.x,p.z-plan.street.z)<11;
  let label='';
  const table=state.stage==='done'?{ending:state.ending,step:state.table??0}:null;
  runtime.setRainTable(table);
  const atTable=table&&canWorkRainTable(plan,state,f.view,f.status);
  if(tableFocus&&(!authorized()||!atTable||!runtime.rainTableFocused()))setFocus(false);
  finish.hidden=!tableFocus;
  if(table&&authorized()&&near&&!f.status.recovering){
   if(atTable){
    if(!tableFocus&&runtime.rainTableReady()){choice='table-enter';label=table.step<2?'在茶桌处理衣料':'看看上次留下的衣料';}
    if(tableFocus){
     if(table.step<2&&runtime.rainTableDrawn()===table.ending+':'+table.step){
      choice='table-work';label=rainTableLabel(table.ending,table.step);
     }
     goal=table.step===2?story.memo():table.step===0?'先照你们在老街说好的方法处理衣料。':'最后一步，处理好就留在茶桌上。';
    }
   }else if(table.step<2&&Math.hypot(p.x-plan.player.x,p.z-plan.player.z)<11&&!p.moving&&p.target===null){
    choice='table-walk';label='去雨天裁缝的茶桌';
   }
  }
  if(authorized()&&near&&!f.status.recovering&&['asked','outside','sheltered'].includes(state.stage)){
   const arrived=rainInspection(plan,state,f.view,f.status,f.weather);
   if(arrived){
    choice=arrived;
    label=arrived==='outside'?'看一眼街口的雨':'看看茶桌旁有没有落雨';
   }else if(state.stage==='outside'&&f.weather.mode==='drizzle'&&!p.moving&&p.target===null&&
            Math.hypot(p.x-plan.player.x,p.z-plan.player.z)>.58){
    choice='inside';label='从院门走到茶桌旁';
   }else if(state.stage==='sheltered'&&!p.moving&&p.target===null){
    choice='back';label='回老街告诉小花';
   }
   goal=state.stage!=='sheltered'&&f.weather.mode!=='drizzle'?'下小雨时才能比较。可在设置里切到「小雨」。':story.memo();
  }
  if(button.hidden!==!choice)button.hidden=!choice;
  if(label&&button.textContent!==label)button.textContent=label;
 }};
}
