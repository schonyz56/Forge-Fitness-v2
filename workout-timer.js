/* Forge workout clock: independent of the workout generator and local history. */
(function(root){'use strict';
function plan(w){
 if(!w||w.unavailable)return null;
 const format=w.format,minutes=Number(w.timeTarget)||0;
 if(!Number.isFinite(minutes)||minutes<=0)return null;
 if(format==='AMRAP')return {format,kind:'countdown',total:Math.round(minutes*60)};
 if(format==='EMOM'){
  const count=Math.round(minutes),schedule=w.emom?.schedule;
  if(!Array.isArray(schedule)||schedule.length!==count)return null;
  return {format,kind:'emom',total:count*60,schedule:schedule.slice(),stations:w.emom.stations.length};
 }
 if(format==='Intervals'){
  const x=w.interval||{},work=Number(x.workSeconds),rest=Number(x.restSeconds),cycles=Number(x.cycles);
  if(!Number.isInteger(cycles)||cycles<1||!Number.isFinite(work)||work<=0||!Number.isFinite(rest)||rest<0)return null;
  return {format,kind:'intervals',work,rest,cycles,total:Math.round(cycles*(work+rest))};
 }
 return {format,kind:'stopwatch',total:Math.round(minutes*60)};
}
function snapshot(p,elapsed){
 const e=Math.max(0,Math.floor(elapsed)),done=p.kind!=='stopwatch'&&e>=p.total;
 if(p.kind==='stopwatch')return {done:false,elapsed:e,seconds:e,phase:'Elapsed',step:0};
 if(p.kind==='countdown')return {done,elapsed:Math.min(e,p.total),seconds:Math.max(0,p.total-e),phase:done?'Finished':'Time remaining',step:0};
 if(p.kind==='emom'){
  const minute=Math.min(p.schedule.length-1,Math.floor(Math.min(e,p.total-1)/60));
  return {done,elapsed:Math.min(e,p.total),seconds:done?0:60-e%60,phase:done?'Finished':`Minute ${minute+1} · Station ${p.schedule[minute]+1}`,step:minute+1};
 }
 const cycle=p.work+p.rest,position=Math.min(e,p.total-1),index=Math.floor(position/cycle),within=position%cycle;
 const active=within<p.work,remaining=active?p.work-within:cycle-within;
 return {done,elapsed:Math.min(e,p.total),seconds:done?0:remaining,phase:done?'Finished':`${active?'Work':'Rest'} · Round ${index+1} of ${p.cycles}`,step:index+1};
}
function clock(p,now=()=>Date.now()){
 let elapsed=0,started=null;
 const current=()=>elapsed+(started===null?0:Math.max(0,(now()-started)/1000));
 return {start(){if(started===null&&!(p.kind!=='stopwatch'&&current()>=p.total))started=now();},pause(){if(started!==null){elapsed=current();started=null;}},reset(){elapsed=0;started=null;},get(){const s=snapshot(p,current());if(s.done&&started!==null){elapsed=p.total;started=null;}return {...s,running:started!==null};}};
}
root.FORGE_TIMER={plan,snapshot,clock};
})(typeof window!=='undefined'?window:globalThis);
