/* Forge Stage 2 Part A: choose a conditioning stimulus before movement selection.
   Scores are transparent coaching preferences, never hard movement quotas. */
(function(root){'use strict';
const F=root.FORGE;
const DEFINITIONS=[
 {id:'aerobic',label:'Sustained aerobic effort',intensity:'easy-moderate',formats:['AMRAP','Intervals','For Time'],domains:['moderate','long'],functions:['Conditioning','Carry'],minMinutes:12},
 {id:'mixed',label:'Mixed-modal work capacity',intensity:'moderate-hard',formats:['AMRAP','For Time','EMOM','Intervals','Chipper'],domains:['short','moderate','long'],functions:['Conditioning','Pull','Press','Squat','Hinge','Core'],minMinutes:7},
 {id:'stamina',label:'Muscular stamina and pacing',intensity:'moderate-hard',formats:['AMRAP','For Time','EMOM','Intervals','Chipper'],domains:['short','moderate','long'],functions:['Squat','Hinge','Press','Pull','Core','Carry'],minMinutes:7},
 {id:'sprint',label:'Short high-intensity effort',intensity:'hard',formats:['For Time','Intervals','AMRAP'],domains:['short','moderate'],functions:['Conditioning','Press','Squat','Hinge'],minMinutes:5},
 {id:'power',label:'Repeatable explosive efforts',intensity:'hard-controlled',formats:['EMOM','Intervals','For Time'],domains:['short','moderate'],functions:['Olympic','Hinge','Squat','Press'],minMinutes:5},
 {id:'recovery',label:'Lower-intensity repeatable conditioning',intensity:'easy',formats:['Intervals','AMRAP','For Time'],domains:['short','moderate','long'],functions:['Conditioning','Carry','Core'],minMinutes:5}
];
function safeNumber(x,fallback){const n=Number(x);return Number.isFinite(n)&&n>0?n:fallback;}
function context(profile,day=[]){
 const slots=Array.isArray(day)?day:[];
 const primary=slots.filter(x=>x.role==='P');
 const total=Math.max(20,Math.min(180,safeNumber(profile?.settings?.duration,60)));
 const strengthMinutes=slots.length?Math.min(total-10,primary.length>1?35:27):0;
 const minutes=Math.max(5,Math.min(40,total-strengthMinutes-15));
 const domain=minutes<=12?'short':minutes>=24?'long':'moderate';
 const history=(profile?.wodHistory||[]).slice(-14);
 const recentStrength=(profile?.strengthHistory||[]).filter(x=>x.status==='completed'&&x.role==='P').slice(-3);
 const effort=['Easy','Normal','Hard'].includes(profile?.settings?.effort)?profile.settings.effort:'Normal';
 const stress=primary.map(x=>x.lift==='deadlift'?'hinge':x.lift==='squat'?'squat':'push');
 for(const s of recentStrength)if(s.week===3)stress.push(s.lift==='deadlift'?'hinge':s.lift==='squat'?'squat':'push');
 return {minutes,domain,effort,stress,history,primary,hasStrength:slots.length>0};
}
function score(def,c){
 let value=0;const reasons=[];
 if(!def.domains.includes(c.domain)){value+=4;reasons.push('less natural time domain');}
 if(c.minutes<def.minMinutes){value+=8;reasons.push('insufficient time for intended stimulus');}
 const recent=c.history.slice(-6);
 const repeated=recent.filter(w=>w.contract?.stimulusId===def.id||(!w.contract?.stimulusId&&w.contract?.intent===def.id)).length;
 value+=repeated*1.5;
 if(repeated)reasons.push('recent similar stimulus');
 if(c.effort==='Easy'){
  if(['power','sprint'].includes(def.id))value+=8;
  if(def.id==='recovery')value-=4;
 }
 if(c.effort==='Hard'&&def.id==='recovery')value+=3;
 if(c.stress.length){
  if(def.id==='power')value+=3;
  if(def.id==='sprint')value+=2;
  if(def.id==='aerobic')value-=1;
 }
 if(c.hasStrength&&c.minutes<=15&&def.id==='aerobic')value+=2;
 if(def.id==='recovery'&&c.effort==='Normal')value+=2;
 return {id:def.id,score:value,reasons};
}
function select(profile,day=[],rng=Math.random){
 const c=context(profile,day),evaluations=DEFINITIONS.map(d=>score(d,c));
 const best=Math.min(...evaluations.map(x=>x.score));
 const pool=evaluations.filter(x=>x.score<=best+3);
 const u=Number(rng());const pick=pool[Math.max(0,Math.min(pool.length-1,Math.floor((Number.isFinite(u)?Math.max(0,Math.min(.999999999,u)):0)*pool.length)))];
 const d=DEFINITIONS.find(x=>x.id===pick.id);
 return {id:d.id,label:d.label,intensity:d.intensity,formats:d.formats.slice(),functions:d.functions.slice(),domain:c.domain,minutes:c.minutes,
  score:pick.score,reasons:pick.reasons.slice(),candidateStimuli:pool.map(x=>x.id),stress:c.stress.slice(),effort:c.effort};
}
F.STIMULUS_DEFINITIONS=DEFINITIONS;
F.stimulusContext=context;
F.selectWodStimulus=select;
})(window);
