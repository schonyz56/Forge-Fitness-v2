/* Rolling training analysis: deliberate variance across completed workouts. */
(function(root){'use strict';const F=root.FORGE;
function analyze(profile){const completed=(profile.wodHistory||[]).slice(-14),strength=(profile.strengthHistory||[]).slice(-14),counts={modalities:{M:0,G:0,W:0},functions:{},formats:{},domains:{short:0,moderate:0,long:0},stress:{}};
 for(const w of completed){const domain=w.contract?.domain||(w.timeTarget<=12?'short':w.timeTarget>=24?'long':'moderate');counts.domains[domain]=(counts.domains[domain]||0)+1;counts.formats[w.format]=(counts.formats[w.format]||0)+1;for(const m of w.movements||[]){const x=F.wodMeta(m);counts.modalities[x.modality]=(counts.modalities[x.modality]||0)+1;counts.functions[x.function]=(counts.functions[x.function]||0)+1;counts.stress[x.stress]=(counts.stress[x.stress]||0)+1;}}
 const recentHeavy=strength.filter(s=>s.role==='P'&&s.status==='completed'&&s.week===3).slice(-3).map(s=>s.lift);const priorities=Object.entries(counts.domains).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);return {counts,priorities,recentHeavy,completedCount:completed.length};}
function suggest(profile,day){const analysis=analyze(profile);const c=F.stimulusContract(profile,day);return {...analysis,availableMinutes:c.minutes,recommendedDomain:analysis.completedCount<3?c.domain:analysis.priorities.find(domain=>domain===c.domain)||c.domain};}
F.weeklyAnalysis=analyze;F.weeklySuggestion=suggest;
})(window);
