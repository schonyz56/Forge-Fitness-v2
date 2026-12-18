/* Forge WOD engine: stimulus contracts, candidate search, volume/time estimation, and scaling. */
(function(root){'use strict';
const F=root.FORGE;
const records=root.FORGE_MOVEMENT_METADATA?.movements||[];
const byName=new Map(records.map(x=>[x.name,x]));
function record(m){return byName.get(m.name)||null;}
function timing(m,quantity,unit){
 const r=record(m),t=r?.prescription?.timeModel;
 if(!t)return null;
 if(unit==='seconds')return {min:quantity,max:quantity};
 const band=unit==='meters'?t.secondsPer100m:unit==='calories'?t.secondsPerCalorie:t.secondsPerRep;
 if(!band)return null;
 const multiplier=unit==='meters'?quantity/100:quantity;
 return {min:Math.ceil(band.min*multiplier),max:Math.ceil(band.max*multiplier)};
}

const TEMPLATES=[
 {id:'cyclical',roles:['Conditioning'],formats:['Intervals','For Time','AMRAP'],intent:'aerobic',interference:'low'},
 {id:'engine-pull',roles:['Conditioning','Pull'],formats:['AMRAP','For Time','Intervals'],intent:'mixed',interference:'complementary'},
 {id:'push-engine',roles:['Press','Conditioning'],formats:['AMRAP','EMOM','For Time'],intent:'mixed',interference:'complementary'},
 {id:'lower-core',roles:['Squat','Core'],formats:['For Time','AMRAP'],intent:'stamina',interference:'moderate'},
 {id:'hinge-engine',roles:['Hinge','Conditioning'],formats:['Intervals','AMRAP'],intent:'stamina',interference:'moderate'},
 {id:'pull-core',roles:['Pull','Core'],formats:['AMRAP','For Time'],intent:'stamina',interference:'moderate'},
 {id:'mixed-triplet',roles:['Conditioning','Squat','Pull'],formats:['AMRAP','For Time'],intent:'mixed',interference:'complementary'},
 {id:'carry-engine',roles:['Carry','Conditioning'],formats:['Intervals','For Time'],intent:'mixed',interference:'complementary'},
 {id:'push-pull',roles:['Press','Pull'],formats:['For Time','EMOM'],intent:'stamina',interference:'moderate'},
 {id:'core-engine',roles:['Core','Conditioning'],formats:['AMRAP','Intervals'],intent:'aerobic',interference:'low'},
 {id:'mixed-chipper',roles:['Conditioning','Pull','Core','Squat'],formats:['Chipper'],intent:'stamina',interference:'complementary'}
];
const FORMAT_DOMAINS={Intervals:['short','moderate','long'],AMRAP:['short','moderate','long'],'For Time':['short','moderate','long'],EMOM:['short','moderate'],Chipper:['moderate','long']};
function meta(m){const x=F.metadata(m),r=record(m),name=m.name.toLowerCase();
 const stress=r?.fatigue?.stressTags||[x.stress];
 return {...x,skill:r?.capability?.skillTier??(x.complex?3:1),
 loadBand:r?.prescription?.load?.required?'loaded':m.category==='Conditioning'?'cyclical':'unloaded',
 repSeconds:r?.prescription?.timeModel?.secondsPerRep?.max||x.repSeconds,
 transitionCost:(m.equipment||[]).length?12:5,
 unilateral:stress.includes('unilateral'),impact:stress.includes('impact')?'high':'low',
 stress:stress[0]||x.stress,modality:r?.modality||x.modality,metadata:r};}
function history(p){const data={formats:{},functions:{},modalities:{},domains:{},stress:{},total:0};for(const w of p.wodHistory.slice(-14)){data.total++;const domain=w.timeTarget<=10?'short':w.timeTarget>=22?'long':'moderate';data.domains[domain]=(data.domains[domain]||0)+1;data.formats[w.format]=(data.formats[w.format]||0)+1;for(const m of w.movements||[]){const x=meta(m);for(const [field,key] of [['functions',x.function],['modalities',x.modality],['stress',x.stress]])data[field][key]=(data[field][key]||0)+1;}}return data;}
function contract(p,day=[],rng=Math.random){const primary=day.filter(s=>s.role==='P'),h=history(p),total=Number(p.settings.duration)||60;
 const strengthMinutes=day.length?Math.min(total-10,primary.length>1?35:27):0;
 const minutes=Math.max(5,Math.min(40,total-strengthMinutes-15));
 const domain=minutes<=12?'short':minutes>=24?'long':'moderate';
 const stress=primary.map(x=>x.lift==='deadlift'?'hinge':x.lift==='squat'?'squat':'push');
 const recent=(p.strengthHistory||[]).filter(x=>x.status==='completed'&&x.role==='P').slice(-2);
 for(const x of recent)if(x.week===3)stress.push(x.lift==='deadlift'?'hinge':x.lift==='squat'?'squat':'push');
 const stimulus=F.selectWodStimulus?F.selectWodStimulus(p,day,rng):null;
 return {minutes,domain,avoid:[],stress,history:h,effort:p.settings.effort||'Normal',strengthMinutes,priority:'time-or-task',maxComplex:2,stimulus};}
function eligible(m,p){return F.eligible(m,p);}
// WOD load prescriptions use only athlete-confirmed loads or known barbell plates/maxes.
// A provisional suggestion is never silently treated as an executable load.
const LIFT_BY_NAME={'Back squat':'squat','Front squat':'squat','Deadlift':'deadlift','Sumo deadlift':'deadlift','Bench press':'bench','Strict press':'press','Shoulder press':'press'};
function loadPrescription(m,p,stimulus){
 const meta=record(m)?.prescription?.load;
 if(!meta?.required)return {status:'not-required',value:null,unit:null};
 const kind=meta.implement||'equipment';
 const saved=p?.wodLoads?.[m.name];
 if(saved&&Number.isFinite(Number(saved.weight))&&Number(saved.weight)>0&&saved.confirmed===true){
   return {status:'confirmed',value:Number(saved.weight),unit:'lb',implement:kind,source:'athlete-confirmed'};
 }
 // Only exact mapped primary lifts have enough information to propose a barbell load.
 const lift=LIFT_BY_NAME[m.name],tm=lift&&Number(p?.lifts?.[lift]?.tm);
 if(meta.implement==='barbell'&&lift&&Number.isFinite(tm)&&tm>0&&p.equipment?.barbell&&p.equipment?.plates){
   const factor=stimulus?.id==='power'?.45:stimulus?.id==='sprint'?.40:stimulus?.id==='recovery'?.30:.45;
   const target=tm*factor,available=F.loadAtOrBelow(target,p);
   if(available&&available.weight>=Number(p.barWeight||45))return {status:'suggested',value:available.weight,unit:'lb',implement:'barbell',source:'training-max-heuristic',target,perSide:available.perSide};
 }
 return {status:'needs-selection',value:null,unit:'lb',implement:kind,source:'no-confirmed-working-load'};
}
function confirmWodLoad(p,movementName,weight){
 const m=F.MOVES.find(x=>x.name===movementName),load=m&&record(m)?.prescription?.load;
 if(!m||!load?.required)throw Error('Movement does not require an external working load.');
 const n=Number(weight);if(!Number.isFinite(n)||n<=0||n>2000)throw Error('Enter a valid positive working weight in pounds.');
 p.wodLoads ||= {};p.wodLoads[movementName]={weight:n,confirmed:true};return p.wodLoads[movementName];
}
function resolveWorkoutLoads(w,p){
 if(!w||w.unavailable)return w;
 const movements=w.movements.map(m=>{
  const original=F.MOVES.find(x=>x.name===m.name)||m;
  const load=loadPrescription(original,p,w.contract?.plannedStimulus||{id:w.contract?.intent});
  return {...m,load,loadUnresolved:load.status==='needs-selection'||load.status==='suggested'?'working load confirmation required':null};
 });
 return {...w,movements,requiresLoadSelection:movements.some(m=>m.loadUnresolved)};
}

// Each movement is prescribed in its natural unit, never by category alone.
function prescription(m,c){const r=record(m),n=m.name.toLowerCase(),long=c.domain==='long';
 if(!r)return {reps:8,unit:'reps',seconds:36,estimate:{min:24,max:48},unresolved:'metadata missing'};
 const unit=r.prescription.defaultUnit,skill=r.capability.skillTier;
 let reps;
 if(unit==='meters')reps=/sled|crawl|carry/.test(n)?(long?40:20):/sprint|shuttle/.test(n)?(long?100:60):(long?400:200);
 else if(unit==='calories')reps=long?18:12;
 else if(unit==='seconds')reps=long?40:25;
 else if(/rope climb/.test(n))reps=1;
 else if(/swing/.test(n))reps=long?20:12;
 else if(skill>=4)reps=3;
 else if(skill===3)reps=long?6:4;
 else if(/double.under|jump.rope|crossovers/.test(n))reps=long?50:25;
 else reps=long?12:8;
 const estimate=timing(m,reps,unit)||{min:reps*2,max:reps*8};
 const seconds=Math.ceil((estimate.min+estimate.max)/2);
 const unresolved=r.prescription.load.required?'working load required':null;
 return {reps,unit,seconds,estimate,unresolved};}
function timeEstimate(moves,rx,rounds,format){const per=rx.reduce((n,x)=>n+x.seconds+10,0);const active=per*rounds*1.15;
 if(format==='Intervals')return Math.max(1,Math.ceil((active+rounds*45)/60));
 return Math.max(1,Math.ceil(active/60));}
function score(template,moves,c){const h=c.history;let result=template.roles.reduce((n,r)=>n+(h.functions[r]||0)*2,0);
 for(const m of moves){const x=meta(m);result+=(h.modalities[x.modality]||0)*.4+(h.stress[x.stress]||0)*.3;
 if(x.impact==='high'&&c.effort==='Easy')result+=10;
 if(x.skill>=2)result+=1;
 if(c.stress.includes(x.stress))result+=/swing|air squat|push.up|wall.ball/i.test(m.name)?2:7;
 }
 return result;}
function valid(w,c){if(!w||!w.movements?.length)return {ok:false,reason:'empty'};
 if(new Set(w.movements.map(m=>m.name)).size!==w.movements.length)return {ok:false,reason:'duplicates'};
 if(w.movements.filter(m=>meta(m).skill>=2).length>c.maxComplex)return {ok:false,reason:'skill load'};
 if(w.estimatedMinutes>c.minutes*1.15)return {ok:false,reason:'exceeds time budget'};
 if(w.format==='EMOM'){
   const e=w.emom;
   if(!e||!['combined','alternating'].includes(e.mode)||!Array.isArray(e.stations)||!e.stations.length||e.schedule?.length!==w.timeTarget)return {ok:false,reason:'invalid EMOM schedule'};
   if(e.schedule.some(i=>!Number.isInteger(i)||i<0||i>=e.stations.length))return {ok:false,reason:'invalid EMOM station index'};
   if(e.stations.some(st=>st.estimatedWorkSeconds.max>53||st.items.some(x=>x.reps<1||!w.movements[x.index])))return {ok:false,reason:'EMOM work exceeds minute'};
   if(e.mode==='combined'&&e.stations.length!==1)return {ok:false,reason:'combined EMOM must have one station'};
   if(e.mode==='alternating'&&e.stations.length<2)return {ok:false,reason:'alternating EMOM needs multiple stations'};
 }
 if(w.format==='For Time'||w.format==='Chipper'){
   if(w.estimatedMinutes<Math.min(4,c.minutes*.25))return {ok:false,reason:'insufficient work'};
 }
 if((w.format==='For Time'||w.format==='Chipper')&&(w.rounds>12||w.rounds<1))return {ok:false,reason:'rounds'};
 if(['AMRAP','EMOM','Intervals'].includes(w.format)&&w.timeTarget!==w.estimatedMinutes)return {ok:false,reason:'fixed-duration mismatch'};
 return {ok:true};}
// Stage 2 Part B: generate complete candidates FOR the selected stimulus.
// Part C will refine quality scoring, athlete load selection and calibration.
const ROLE_PATTERNS={
 aerobic:[['Conditioning'],['Conditioning','Core'],['Conditioning','Carry'],['Conditioning','Pull']],
 mixed:[['Conditioning','Squat','Pull'],['Conditioning','Hinge','Press'],['Conditioning','Core','Press'],['Hinge','Pull','Core'],['Conditioning','Squat','Press','Core']],
 stamina:[['Hinge','Conditioning'],['Squat','Core'],['Pull','Press'],['Hinge','Core','Press'],['Squat','Pull','Core']],
 sprint:[['Conditioning'],['Conditioning','Press'],['Conditioning','Hinge'],['Squat','Conditioning']],
 power:[['Olympic'],['Olympic','Conditioning'],['Hinge','Conditioning'],['Olympic','Core']],
 recovery:[['Conditioning'],['Conditioning','Core'],['Carry','Conditioning']]
};
function pick(arr,rng){return arr[Math.min(arr.length-1,Math.floor(Math.max(0,Math.min(.999999999,Number(rng())||0))*arr.length))];}
function stimulusCandidateRoles(stimulus){return ROLE_PATTERNS[stimulus.id]||ROLE_PATTERNS.mixed;}
// Build each EMOM minute around its own work density. All durations are estimates.
function emomStation(moves,rx,indices){
 const items=indices.map(i=>({index:i,reps:rx[i].reps,unit:rx[i].unit,estimate:rx[i].estimate}));
 const upper=()=>items.reduce((n,x)=>n+x.estimate.max,0)+Math.max(0,items.length-1)*5;
 // Reduce the longest estimated work first; never alter natural units.
 for(let attempt=0;attempt<50&&upper()>53;attempt++){
  const adjustable=items.filter(x=>x.reps>1&&x.estimate.max>1).sort((a,b)=>b.estimate.max-a.estimate.max);
  if(!adjustable.length)break;
  const item=adjustable[0],old=item.reps,qty=Math.max(1,Math.floor(old*.8));
  if(qty===old)break;
  item.reps=qty;
  item.estimate={min:Math.ceil(item.estimate.min*qty/old),max:Math.ceil(item.estimate.max*qty/old)};
 }
 if(upper()>53)return null;
 return {items,estimatedWorkSeconds:{min:items.reduce((n,x)=>n+x.estimate.min,0),max:upper()},estimatedRestSeconds:{min:Math.max(0,60-upper()),max:Math.max(0,60-items.reduce((n,x)=>n+x.estimate.min,0))}};
}
function constructEmom(moves,rx,minutes){
 const variants=[];
 const combined=emomStation(moves,rx,moves.map((_,i)=>i));
 if(combined)variants.push({mode:'combined',stations:[combined]});
 if(moves.length>=2){
  const stations=moves.map((_,i)=>emomStation(moves,rx,[i]));
  if(stations.every(Boolean))variants.push({mode:'alternating',stations});
 }
 return variants.map(v=>{
  const schedule=Array.from({length:minutes},(_,i)=>i%v.stations.length);
  const assigned=new Set(v.stations.flatMap(x=>x.items.map(y=>y.index)));
  if(assigned.size!==moves.length)return null;
  return {...v,schedule,minutes,estimatedWorkSeconds:{min:Math.min(...v.stations.map(x=>x.estimatedWorkSeconds.min)),max:Math.max(...v.stations.map(x=>x.estimatedWorkSeconds.max))}};
 }).filter(Boolean);
}
function formatCandidate(moves,format,c,rng,emomChoice=0){
 const rx=moves.map(m=>prescription(m,c));
 if(format==='Chipper')for(let i=0;i<rx.length;i++){const x=rx[i],factor=x.unit==='seconds'?2:3;rx[i]={...x,reps:x.reps*factor,seconds:x.seconds*factor,estimate:{min:x.estimate.min*factor,max:x.estimate.max*factor}};}
 const work=rx.reduce((n,x)=>n+x.seconds,0)+Math.max(0,moves.length-1)*5;
 const high=rx.reduce((n,x)=>n+x.estimate.max,0)+Math.max(0,moves.length-1)*5;
 let rounds=1,minutes=c.minutes,interval=null,mode=null;
 if(format==='AMRAP'){rounds=1;}
 else if(format==='EMOM'){
   const variants=constructEmom(moves,rx,c.minutes);
   if(!variants.length)return null;
   const selected=variants[emomChoice%variants.length];
   rounds=c.minutes;mode=selected.mode;
   interval={workSeconds:60,restSeconds:0,cycles:rounds};
   return {format,rounds,minutes,interval,mode,rx,work,high,emom:selected};
 }
 else if(format==='Intervals'){
   const workSeconds=Math.max(60,Math.ceil(high/30)*30);
   const restSeconds=Math.max(30,Math.round(workSeconds*.35/15)*15);
   rounds=Math.floor(c.minutes*60/(workSeconds+restSeconds));
   if(rounds<2)return null;
   minutes=Math.ceil(rounds*(workSeconds+restSeconds)/60);
   interval={workSeconds,restSeconds,cycles:rounds};
 }
 else {
   rounds=format==='Chipper'?1:Math.max(2,Math.min(8,Math.floor(c.minutes*60/(Math.max(1,work)*1.15))));
   minutes=timeEstimate(moves,rx,rounds,format);
   while(minutes>c.minutes&&rounds>1){rounds--;minutes=timeEstimate(moves,rx,rounds,format);}
   if(minutes>c.minutes)return null;
 }
 return {format,rounds,minutes,interval,mode,rx,work,high};
}
// Evaluate the movement's actual contribution, not merely its broad category.
// Ratings are coaching preferences (0 strong, 1 useful supporting, 2 weak, 3 counterproductive).
function movementPurpose(m,intent){
 const n=m.name.toLowerCase(),category=m.category;
 const crawl=/bear crawl|crab walk/.test(n),walk=/walk/.test(n),sprint=/sprint/.test(n),
   steady=/run|row|bike|ski|swim|jump.rope/.test(n),jump=/broad jump|box jump/.test(n),
   explosive=/sprint|shuttle run|burpee|box jump|broad jump|power clean|power snatch|thruster|push press/.test(n),
   carry=/carry/.test(n),hold=/plank|hold|hang|bird dog|superman/.test(n);
 let rating=1;
 if(intent==='aerobic')rating=crawl||jump?3:sprint?2:steady||walk?0:carry?1:2;
 else if(intent==='recovery')rating=sprint||jump?3:crawl?2:walk||hold?0:steady?1:2;
 else if(intent==='sprint')rating=walk||crawl?3:sprint||/shuttle run|bike|row/.test(n)?0:jump?2:1;
 else if(intent==='power')rating=explosive?0:crawl||walk||hold?3:category==='Hinge'||category==='Squat'?2:1;
 else if(intent==='stamina')rating=crawl?1:walk?2:category==='Conditioning'?1:0;
 else if(intent==='mixed')rating=crawl?2:walk||hold?1:0;
 return rating;
}
function purposeScore(w,intent){
 const movements=w.movements||[];
 if(!movements.length)return {penalty:100,primary:null,supporting:[]};
 const entries=movements.map((m,i)=>({index:i,name:m.name,rating:movementPurpose(m,intent),
  // Time contribution is an estimate, not a claim about physiological intensity.
  seconds:Math.max(1,((m.estimatedWorkSeconds?.min||0)+(m.estimatedWorkSeconds?.max||0))/2)}));
 // For aerobic/recovery, the primary driver should occupy meaningful session time.
 // Other intents prioritize movement suitability before estimated time.
 const durationDriven=['aerobic','recovery'].includes(intent);
 const ranked=entries.slice().sort((a,b)=>a.rating-b.rating||(durationDriven?b.seconds-a.seconds:0));
 const primary=ranked[0],supporting=entries.filter(x=>x.index!==primary.index);
 const total=entries.reduce((n,x)=>n+x.seconds,0);
 const primaryShare=primary.seconds/total;
 let penalty=primary.rating*9;
 penalty+=supporting.reduce((n,x)=>n+x.rating*(durationDriven?3:2),0);
 if(durationDriven&&primaryShare<.45)penalty+=7;
 if(intent==='power'&&!entries.some(x=>x.rating===0))penalty+=12;
 if(intent==='aerobic'&&!entries.some(x=>x.rating===0))penalty+=12;
 if(intent==='mixed'&&entries.length>1&&new Set(entries.map(x=>x.rating)).size===1)penalty+=0;
 return {penalty,primary:primary.name,supporting:supporting.map(x=>x.name),primaryShare:+primaryShare.toFixed(2),ratings:entries};
}
// Stage 2 Part C: transparent coaching-quality evaluation. Scores are comparative,
// not clinical risk predictions or claims of physiological optimization.
function evaluateCandidate(w,c,p){
 const m=w.movements,stim=c.stimulus,seconds=c.minutes*60;
 const parts={stimulus:0,purpose:0,workload:0,compatibility:0,context:0,variety:0};
 const notes=[];
 const reps=m.map(x=>x.reps),high=m.reduce((n,x)=>n+(x.estimatedWorkSeconds?.max||0),0),
   low=m.reduce((n,x)=>n+(x.estimatedWorkSeconds?.min||0),0),
   perRound=Math.max(1,(low+high)/2+Math.max(0,m.length-1)*5);
 const categories=m.map(x=>x.category),stress=m.flatMap(x=>record(x)?.fatigue?.stressTags||[]);
 const isFixed=['AMRAP','EMOM','Intervals'].includes(w.format);
 // Stimulus: validate the declared contract, not just a category label.
 if(!stim||w.contract?.intent!==stim.id)parts.stimulus+=100;
 if(stim&&!stim.formats.includes(w.format))parts.stimulus+=100;
 if(stim?.id==='aerobic'&&categories.every(x=>x!=='Conditioning'))parts.stimulus+=15;
 if(stim?.id==='recovery'&&(stress.includes('technical')||stress.includes('impact')))parts.stimulus+=6;
 if(stim?.id==='power'&&!categories.some(x=>['Olympic','Hinge','Squat','Press'].includes(x)))parts.stimulus+=12;
 if(stim?.id==='mixed'&&new Set(categories).size<2)parts.stimulus+=10;
 const purpose=purposeScore(w,stim?.id);parts.purpose+=purpose.penalty;
 // Workload: avoid short trivial tasks pretending to be substantial sessions.
 if(w.format==='AMRAP'){
   const predictedRounds=seconds/perRound;
   if(predictedRounds<1.5)parts.workload+=8;
   if(predictedRounds>45)parts.workload+=6;
 }
 if(w.format==='EMOM'){
   // Reject missing schedule; assess actual station density instead of all movements combined.
   if(!w.emom?.stations?.length)parts.workload+=100;
   else for(const station of w.emom.stations){
     const max=station.estimatedWorkSeconds.max;
     if(max>53)parts.workload+=100;
     if(max>45)parts.workload+=7;
     if(max<12)parts.workload+=7;
   }
 }
 if(w.format==='Intervals'){
   const work=w.interval?.workSeconds||0;
   if(!work||high>work)parts.workload+=100;
   if(high<work*.35)parts.workload+=14;
   if(w.interval?.cycles<2)parts.workload+=100;
 }
 if(w.format==='For Time'||w.format==='Chipper'){
   if(w.estimatedMinutes<5&&stim?.id!=='sprint'&&stim?.id!=='power')parts.workload+=7;
   if(w.estimatedMinutes>c.minutes)parts.workload+=100;
   if(w.format==='Chipper'){if(m.length<=2)parts.workload+=18;if(w.estimatedMinutes<10)parts.workload+=20;}
 }
 // Intentional overlap can be useful; score it softly instead of banning it.
 const stressCounts={};for(const tag of stress)stressCounts[tag]=(stressCounts[tag]||0)+1;
 for(const tag of ['shoulder','hinge','squat','grip'])if((stressCounts[tag]||0)>1)parts.compatibility+=2;
 if(m.length>1&&new Set(categories).size===1)parts.compatibility+=2;
 if(m.length>=4&&w.format==='EMOM'&&w.emomMode==='combined')parts.compatibility+=3;
 if(m.length===1&&['mixed','stamina'].includes(stim?.id))parts.compatibility+=7;
 // Training context: local stress matters more than crude category frequency.
 for(const x of m){const tags=record(x)?.fatigue?.stressTags||[];
   if(tags.some(t=>c.stress.includes(t)))parts.context+=2;
   if(c.effort==='Easy'&&(tags.includes('impact')||tags.includes('technical')))parts.context+=3;
   if((record(x)?.capability?.skillTier||1)>=4)parts.context+=1;
 }
 // Recency is a preference, not a quota or categorical exclusion.
 const recent=(p.wodHistory||[]).slice(-4);
 for(const x of m){const age=recent.slice().reverse().findIndex(w=>w.movements?.some(y=>y.name===x.name));
   if(age>=0)parts.variety+=age===0?3:age===1?2:1;
 }
 const formatCount=recent.filter(x=>x.format===w.format).length;
 parts.variety+=formatCount*.5;
 const total=Object.values(parts).reduce((n,v)=>n+v,0);
 if(w.requiresLoadSelection)notes.push('Working loads unresolved; not ready as an executable workout.');
 if(!isFixed&&w.estimatedMinutes!==w.timeTarget)notes.push('Check task-priority timing.');
 if(parts.workload>=7)notes.push('Review work density or duration.');
 return {score:Math.round(total*100)/100,parts,notes,purpose,provisional:true};
}
function generateCandidates(p,day=[],rng=Math.random){
 const c=contract(p,day,rng),stimulus=c.stimulus;
 if(!stimulus)return {context:c,candidates:[]};
 c.recentNames=new Set((p.wodHistory||[]).slice(-3).flatMap(w=>(w.movements||[]).map(m=>m.name)));
 const eligibleMoves=F.MOVES.filter(m=>eligible(m,p)&&record(m));
 const pools=new Map();for(const m of eligibleMoves){if(!pools.has(m.category))pools.set(m.category,[]);pools.get(m.category).push(m);}
 const candidates=[];const seen=new Set();const rolePatterns=stimulusCandidateRoles(stimulus);
 // Visit every pattern and format, not just the globally lowest-scoring template.
 for(const roles of rolePatterns){if(roles.some(role=>!pools.get(role)?.length))continue;
  for(const format of stimulus.formats){if(!FORMAT_DOMAINS[format]?.includes(c.domain))continue;
   for(let attempt=0;attempt<12;attempt++){
    const moves=roles.map(role=>pick(pools.get(role),rng));
    if(new Set(moves.map(m=>m.name)).size!==moves.length)continue;
    if(moves.some(m=>!m.formats.includes(format)))continue;
    const shape=formatCandidate(moves,format,c,rng,attempt);if(!shape)continue;
    const signature=format+'|'+(shape.emom?.mode||'')+'|'+moves.map(m=>m.name).join('|');if(seen.has(signature))continue;seen.add(signature);
    const w={id:'wod-'+Date.now().toString(36)+'-'+Math.floor(rng()*1e8).toString(36),
      name:stimulus.label.toUpperCase(),scheme:'stimulus-'+stimulus.id,format,
      stimulus:stimulus.label,timeTarget:shape.minutes,estimatedMinutes:shape.minutes,
      rounds:shape.rounds,interval:shape.interval,emomMode:shape.mode,emom:shape.emom||null,
      movements:moves.map((m,i)=>({name:m.name,category:m.category,equipment:m.equipment,defaultLevel:m.defaultLevel,
        reps:shape.emom?.stations.flatMap(st=>st.items).find(x=>x.index===i)?.reps??shape.rx[i].reps,unit:shape.rx[i].unit,estimatedWorkSeconds:shape.emom?.stations.flatMap(st=>st.items).find(x=>x.index===i)?.estimate||shape.rx[i].estimate,
        loadUnresolved:shape.rx[i].unresolved,repSeconds:meta(m).repSeconds,loadBand:meta(m).loadBand})),
      created:new Date().toISOString(),source:'Forge Stage 2 stimulus-aware candidate',metadataCoverage:true,
      requiresLoadSelection:shape.rx.some(x=>x.unresolved),
      contract:{domain:c.domain,intent:stimulus.id,stimulusId:stimulus.id,
        plannedStimulus:stimulus,stimulusAligned:true,functions:roles.slice(),
        timeBudget:c.minutes,loading:'athlete-specific pending'}};
    if(valid(w,c).ok){const evaluation=evaluateCandidate(w,c,p);
      if(evaluation.score<100)candidates.push({w,quality:evaluation.score,evaluation});}
   }
  }
 }
 return {context:c,candidates};
}
// Compare quality within each format before comparing formats.
// Candidate count must not give a format more lottery tickets.
function selectFormatAware(candidates,history=[],rng=Math.random){
 if(!candidates.length)return null;
 // First protect coaching quality and the intended primary movement.
 const best=Math.min(...candidates.map(x=>x.quality));
 const bestPurpose=Math.min(...candidates.map(x=>x.evaluation?.purpose?.penalty??100));
 const qualityWindow=2.5,purposeWindow=4;
 let acceptable=candidates.filter(x=>x.quality<=best+qualityWindow&&
   (x.evaluation?.purpose?.penalty??100)<=bestPurpose+purposeWindow);
 // In unusual cases the globally best candidate has a weaker purpose score.
 // Keep the lowest-score option, never relax the total quality threshold.
 if(!acceptable.length)acceptable=candidates.filter(x=>x.quality<=best+qualityWindow)
   .sort((a,b)=>(a.evaluation?.purpose?.penalty??100)-(b.evaluation?.purpose?.penalty??100))
   .slice(0,Math.max(1,Math.min(5,candidates.length)));
 const groups=new Map();
 for(const item of acceptable){const f=item.w.format;if(!groups.has(f))groups.set(f,[]);groups.get(f).push(item);}
 // A format gets one lottery entry regardless of candidate count.
 const options=[];
 for(const [format,items] of groups){
   const formatBest=Math.min(...items.map(x=>x.quality));
   const recent=history.slice(-4).filter(x=>x.format===format).length;
   options.push({format,items,best:formatBest,adjusted:formatBest+recent*.25});
 }
 const lowest=Math.min(...options.map(x=>x.adjusted));
 const competitive=options.filter(x=>x.adjusted<=lowest+1.5);
 function weighted(items,weight){const weights=items.map(weight),total=weights.reduce((a,b)=>a+b,0);
   let u=Math.max(0,Math.min(.999999999,Number(rng())||0))*total;
   for(let i=0;i<items.length;i++){u-=weights[i];if(u<0)return items[i];}
   return items[items.length-1];}
 const selectedFormat=weighted(competitive,x=>Math.exp(-(x.adjusted-lowest)/1.25));
 const selected=weighted(selectedFormat.items,x=>Math.exp(-(x.quality-selectedFormat.best)/1.4));
 return {chosen:selected,selection:{method:'quality-gated-format-aware',selectedFormat:selectedFormat.format,
   bestCandidateScore:best,bestPurposePenalty:bestPurpose,qualityWindow,purposeWindow,
   eligibleCandidates:acceptable.length,comparedFormats:competitive.map(x=>x.format),
   availableFormats:[...new Set(candidates.map(x=>x.w.format))]}};
}
function build(p,day=[],rng=Math.random){
 const {candidates}=generateCandidates(p,day,rng);
 if(!candidates.length)return {unavailable:true,reason:'No stimulus-aligned workout meets current equipment, readiness and time constraints.'};
 const result=selectFormatAware(candidates,p.wodHistory||[],rng);
 return {...resolveWorkoutLoads(result.chosen.w,p),qualityEvaluation:result.chosen.evaluation,selectionInfo:result.selection};
}
function substitution(m,p){if(F.movementIntelligence)return F.movementIntelligence.substitute(m,p);const original=meta(m);const candidates=F.MOVES.filter(x=>x.name!==m.name&&x.category===m.category&&eligible(x,p)&&meta(x).skill<=original.skill).sort((a,b)=>Math.abs(meta(a).repSeconds-original.repSeconds)-Math.abs(meta(b).repSeconds-original.repSeconds));return candidates[0]||null;}
function scale(w,p){if(w.unavailable)return {unavailable:true,reason:w.reason};const moves=[];for(const m of w.movements){const original=F.MOVES.find(x=>x.name===m.name)||m;const selected=eligible(original,p)?original:substitution(original,p);if(!selected)return {unavailable:true,reason:`No compatible ${m.category} movement for ${p.name}`};const rx=prescription(selected,{domain:w.contract?.domain||'moderate'});const reps=selected.name===original.name?m.reps:rx.reps;moves.push({...m,name:selected.name,equipment:selected.equipment,reps,unit:selected.name===original.name?(m.unit||'reps'):rx.unit,substituted:selected.name!==m.name});}return resolveWorkoutLoads({movements:moves,format:w.format,rounds:w.rounds,stimulus:w.stimulus,timeTarget:w.timeTarget,contract:w.contract},p);}
F.loadPrescription=loadPrescription;F.confirmWodLoad=confirmWodLoad;F.resolveWorkoutLoads=resolveWorkoutLoads;F.constructEmom=constructEmom;F.selectFormatAware=selectFormatAware;F.evaluateWodCandidate=evaluateCandidate;F.generateWodCandidates=generateCandidates;F.movementMetadata=record;F.wodMovementTiming=timing;F.wodMeta=meta;F.wodHistorySummary=history;F.stimulusContract=contract;F.validateWod=valid;F.generateWod=build;F.substitute=substitution;F.scaleWorkout=scale;
})(window);
