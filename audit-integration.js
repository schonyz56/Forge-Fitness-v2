const fs=require('fs'),vm=require('vm'),assert=require('assert');const ctx={window:{}};vm.createContext(ctx);for(const f of ['data/movements.js','data/workouts.js','core.js','movement-metadata.js','stimulus-engine.js','wod-engine.js','weekly-plan.js','movement-intelligence.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});const F=ctx.window.FORGE;
const md=ctx.window.FORGE_MOVEMENT_METADATA.movements;assert.equal(md.length,F.MOVES.length);assert(md.every(m=>F.MOVES.some(x=>x.name===m.name)));
let stats={generated:0,unavailable:0,formats:{},stimuli:{},unresolved:0,invalid:0,emptyCandidates:0,loaded:0,missingUnits:0};let examples=[];
for(const duration of [30,45,60,75])for(const days of [3,4,5])for(const equip of ['all','restricted'])for(let i=0;i<30;i++){
 const p=F.newProfile('Audit');p.settings.duration=duration;p.settings.days=days;if(equip==='restricted')for(const key of Object.keys(p.equipment))p.equipment[key]=['bodyweight','jumpRope','mat'].includes(key);
 const day=F.schedule(days)[i%days];const w=F.generateWod(p,day);if(w.unavailable){stats.unavailable++;if(examples.length<8)examples.push({duration,days,equip,reason:w.reason});continue;}
 stats.generated++;stats.formats[w.format]=(stats.formats[w.format]||0)+1;stats.stimuli[w.contract.intent]=(stats.stimuli[w.contract.intent]||0)+1;if(w.requiresLoadSelection)stats.unresolved++;if(w.movements.some(m=>m.load?.status&&m.load.status!=='not-required'))stats.loaded++;if(w.movements.some(m=>!m.unit||!Number.isFinite(m.reps)))stats.missingUnits++;
 const c=F.stimulusContract(p,day);if(!F.validateWod(w,c).ok)stats.invalid++;
}
console.log(JSON.stringify({metadata:md.length,stats,examples},null,2));

assert.equal(stats.unavailable,0,"unexpected unavailable workouts");assert.equal(stats.invalid,0,"invalid generated workouts");assert.equal(stats.missingUnits,0,"missing prescriptions");assert(stats.generated===720,"incomplete audit");console.log("PASS: 720 integrated WOD generations and 178 metadata records");
