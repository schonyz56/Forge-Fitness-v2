const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx={window:{}};vm.createContext(ctx);for(const f of ['data/movements.js','data/workouts.js','core.js','movement-metadata.js','stimulus-engine.js','wod-engine.js','weekly-plan.js','movement-intelligence.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const F=ctx.window.FORGE;
assert(F.MOVES.length>=150);
const p=F.newProfile('Zack');assert.strictEqual(F.plateLoads(p).at(-1).weight,330);assert.strictEqual(F.loadAtOrBelow(137,p).weight,135);
for(const days of [3,4,5]){const s=F.schedule(days);assert.strictEqual(s.length,days);for(const lift of F.LIFTS)assert(s.flat().some(x=>x.lift===lift&&x.role==='P'),`missing ${lift} primary for ${days}`);}
for(const lift of F.LIFTS)F.setMax(p,lift,{squat:145,bench:100,deadlift:200,press:65}[lift]);
let r=F.prescription(p,'squat','P');assert.strictEqual(r.week,1);assert(r.top&&!r.back);
assert.strictEqual(F.logStrength(p,{lift:'squat',role:'P',status:'missed',sets:[]}).outcome,'missed');assert.strictEqual(p.lifts.squat.week,1);
for(let i=0;i<3;i++){const rx=F.prescription(p,'squat','P');const sets=[rx.top,rx.back].filter(Boolean).flatMap(part=>Array.from({length:part.sets},()=>({weight:Math.max(45,part.loading?.weight||45),reps:part.reps})));F.logStrength(p,{lift:'squat',role:'P',status:'completed',sets,rir:3});}assert.strictEqual(p.lifts.squat.week,4);
{const rx=F.prescription(p,'squat','P');const sets=[rx.top,rx.back].filter(Boolean).flatMap(part=>Array.from({length:part.sets},()=>({weight:Math.max(45,part.loading?.weight||45),reps:part.reps})));F.logStrength(p,{lift:'squat',role:'P',status:'completed',sets,rir:4});}assert.strictEqual(p.lifts.squat.tm,155);
assert.strictEqual(F.logStrength(p,{lift:'bench',role:'P',status:'partial',sets:[]}).outcome,'repeat');assert.strictEqual(F.logStrength(p,{lift:'bench',role:'P',status:'partial',sets:[]}).outcome,'reset');
const storage=new Map([['zzgg',JSON.stringify({equipment:{rack:false},strengthRecords:{squat:{weight:165,reps:1}}})]]);const local={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};const store=F.createStore(local);assert.strictEqual(store.get().profiles[0].equipment.rack,false);const other=F.newProfile('Zayne');store.get().profiles.push(other);store.get().active=other.id;store.save();assert.strictEqual(F.createStore(local).get().profiles.length,2);
const candidate=F.generateWod(p,F.schedule(3)[0],()=>.4);assert(!candidate.unavailable,candidate.reason);assert(F.validateWod(candidate,F.stimulusContract(p,F.schedule(3)[0])).ok);
const constrained=F.newProfile('Restricted');Object.keys(constrained.equipment).forEach(k=>constrained.equipment[k]=false);for(const m of F.MOVES)constrained.levels[m.name]='Red';const none=F.generateWod(constrained,[]);assert(none.unavailable,'restricted pool should not fabricate movements');
const substituteProfile=F.newProfile('Scaling');substituteProfile.equipment.pullup=false;substituteProfile.equipment.bands=true;const original={name:'Pull-up',category:'Pull',equipment:['pullup'],defaultLevel:'Green',reps:5};const scaled=F.scaleWorkout({format:'AMRAP',rounds:3,stimulus:'Pull',movements:[original]},substituteProfile);assert(scaled.unavailable,'a horizontal band row must not silently replace a vertical pull-up');
const db=F.newDatabase();db.profiles.push(F.newProfile('Zayne'));const ids=db.profiles.map(x=>x.id);const session=F.makeSession(db,'partner',ids,0);assert.strictEqual(session.participants.length,2);assert.strictEqual(session.workout.id,db.sessions[0].workout.id);assert.throws(()=>F.makeSession(db,'group',ids));
F.completeWod(db.profiles[0],session.workout,{notes:'Done'});assert.strictEqual(db.profiles[0].wodHistory.length,1);assert.strictEqual(db.profiles[1].wodHistory.length,0);
console.log('PASS: movement library, plates, schedules, strength progression, migration, restricted WODs, scaling, partner sessions and independent history');
const sharedDb=F.newDatabase();sharedDb.profiles.push(F.newProfile('Zayne'));
const sharedIds=sharedDb.profiles.map(p=>p.id);
const shared=F.makeSession(sharedDb,'partner',sharedIds,0);
const primary=shared.day.find(s=>s.role==='P');
assert(primary);
const athlete=sharedDb.profiles[0];F.setMax(athlete,primary.lift,150);
const rxShared=F.prescription(athlete,primary.lift,'P');const sharedSets=[rxShared.top,rxShared.back].filter(Boolean).flatMap(part=>Array.from({length:part.sets},()=>({weight:Math.max(45,part.loading?.weight||45),reps:part.reps})));const recorded=F.recordSharedStrength(sharedDb,shared.id,athlete.id,{lift:primary.lift,role:'P',sets:sharedSets,status:'completed',rir:3});
assert(recorded.entry&&athlete.strengthHistory.length===1);
assert.throws(()=>F.recordSharedStrength(sharedDb,shared.id,athlete.id,{lift:primary.lift,role:'P',sets:[],status:'completed'}));
F.completeSharedWod(sharedDb,shared.id,athlete.id,{notes:'Done'});
assert.strictEqual(athlete.wodHistory.length,1);
assert.strictEqual(sharedDb.profiles[1].wodHistory.length,0);
assert.throws(()=>F.completeSharedWod(sharedDb,shared.id,athlete.id));
const wodOnly=F.makeSession(sharedDb,'partner',sharedIds,0,{wodOnly:true});assert.strictEqual(wodOnly.day.length,0);
console.log('PASS: shared strength per athlete, duplicate prevention, WOD-only partner session');
const W=F;
const populated=F.newProfile('Full equipment');for(const [id] of F.EQUIPMENT)populated.equipment[id]=true;
const wstats={};for(let i=0;i<100;i++){const w=F.generateWod(populated,F.schedule(4)[i%4],Math.random);assert(!w.unavailable,w.reason);const c=F.stimulusContract(populated,F.schedule(4)[i%4]);assert(F.validateWod(w,c).ok);assert(w.estimatedMinutes<=c.minutes*1.15);assert(w.movements.every(m=>F.eligible(F.MOVES.find(x=>x.name===m.name),populated)));wstats[w.scheme]=(wstats[w.scheme]||0)+1;}
assert(Object.keys(wstats).length>=3,'insufficient template variance');
const small=F.newProfile('Small pool');for(const key of Object.keys(small.equipment))small.equipment[key]=false;for(const m of F.MOVES)small.levels[m.name]='Red';const eligibleCore=F.MOVES.find(m=>m.category==='Core'&&m.equipment.length===0&&m.formats?.length);assert(eligibleCore);small.levels[eligibleCore.name]='Green';const unavailable=F.generateWod(small,[]);assert(unavailable.unavailable,'do not invent missing roles');
const multi=F.newDatabase();multi.profiles.push(F.newProfile('Second'));multi.profiles[1].equipment.pullup=false;const created=F.makeSession(multi,'partner',multi.profiles.map(p=>p.id),0);assert(created.participants.every(p=>!p.scaled.unavailable));
console.log('PASS: 100 stimulus-first WOD generations, format/template variance, hard equipment restrictions, partner compatibility');

const incomplete=F.newProfile('Incomplete');F.setMax(incomplete,'squat',145);const incompleteResult=F.logStrength(incomplete,{lift:'squat',role:'P',status:'completed',sets:[{weight:120,reps:5}],rir:3});assert.strictEqual(incompleteResult.outcome,'repeat');assert.strictEqual(incomplete.lifts.squat.week,1);
const heavy=F.newProfile('Fatigued');F.setMax(heavy,'deadlift',200);heavy.strengthHistory.push({lift:'deadlift',role:'P',status:'completed',week:3});const fatigueContract=F.stimulusContract(heavy,[]);assert(fatigueContract.stress.includes('hinge'));const nextWod=F.generateWod(heavy,[]);assert(!nextWod.unavailable);assert(nextWod.contract.stimulusAligned);
console.log('PASS: incomplete sets cannot advance strength; recent heavy deadlift informs soft WOD stress scoring');

const balanced=F.newProfile('Balanced');const report=F.weeklyAnalysis(balanced);assert.strictEqual(report.completedCount,0);F.completeWod(balanced,{name:'Test',format:'AMRAP',timeTarget:20,contract:{domain:'moderate'},movements:[{name:'Air squat',category:'Squat'}]});const report2=F.weeklyAnalysis(balanced);assert.strictEqual(report2.counts.domains.moderate,1);assert.strictEqual(report2.counts.functions.Squat,1);console.log('PASS: rolling weekly training analysis');

const MI=F.movementIntelligence;assert(MI);for(const m of F.MOVES){const x=MI.info(m);assert(x.family&&x.skillTier>=1&&x.skillTier<=5&&x.strengthTier>=1&&x.strengthTier<=5,`invalid tier ${m.name}`);}assert.strictEqual(MI.info(F.MOVES.find(m=>m.name==='Strict pull-up')).family,'verticalPull');assert.strictEqual(MI.info(F.MOVES.find(m=>m.name==='Ring row')).family,'horizontalPull');const capable=F.newProfile('Assisted pull');capable.equipment.pullup=true;capable.equipment.bands=true;capable.levels['Strict pull-up']='Red';const strict=F.MOVES.find(m=>m.name==='Strict pull-up');const replacement=MI.substitute(strict,capable);assert(replacement&&MI.info(replacement).family==='verticalPull'&&MI.info(replacement).skillTier<=MI.info(strict).skillTier);console.log('PASS: full movement tiers and same-family substitution');
