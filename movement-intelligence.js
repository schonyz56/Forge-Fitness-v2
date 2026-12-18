/* Forge Movement Intelligence v1: independent skill/strength tiers and family-safe substitutions.
   Tiers are comparative starting estimates (1-5), not athlete-specific intensity ratings. */
(function(root){'use strict';
const F=root.FORGE;
const FAMILY={
 squat:['squat','goblet','pistol'],lunge:['lunge','split squat','step-up','step-over'],
 hinge:['deadlift','romanian','good morning','hip thrust','glute bridge','hamstring','back extension','hip extension'],
 swing:['swing'],horizontalPush:['bench press','floor press','push-up','devil press'],verticalPush:['press','jerk','handstand','wall walk','pike push-up'],
 verticalPull:['pull-up','chin-up','dead hang','rope climb'],horizontalPull:['row','ring row','renegade'],
 olympicClean:['clean'],olympicSnatch:['snatch'],trunkFlexion:['sit-up','tuck-up','v-up','knee raise','leg raise','knees-to-elbows','toes-to-bar','ghd sit-up'],
 trunkStability:['plank','hollow','superman','dead bug','bird dog','shoulder tap','l-sit'],rotation:['russian twist','turkish get-up'],
 carry:['carry'],run:['run','sprint','shuttle','treadmill walk','treadmill run'],jumpRope:['jump-rope','double-under','crossovers'],
 rowErg:['row for'],bike:['bike'],ski:['skierg'],sled:['sled'],crawl:['crawl','crab walk'],jump:['jump','broad jump'],ball:['ball','slam'],burpee:['burpee']
};
const EXACT={
 'Air squat':['squat',1,1],'Tempo air squat':['squat',2,1],'Squat to target':['squat',1,1],
 'Back squat':['squat',2,3],'Front squat':['squat',3,3],'Overhead squat':['squat',5,4],
 'Box squat':['squat',2,2],'Goblet squat':['squat',2,2],'Pistol squat':['squat',5,5],
 'Split squat':['lunge',2,2],'Bulgarian split squat':['lunge',3,3],'Step-up':['lunge',1,2],
 'Glute bridge':['hinge',1,1],'Kettlebell deadlift':['hinge',2,2],'Dumbbell deadlift':['hinge',2,2],
 'Deadlift':['hinge',2,4],'Deficit deadlift':['hinge',3,4],'Romanian deadlift':['hinge',3,3],
 'Knee push-up':['horizontalPush',1,1],'Incline push-up':['horizontalPush',1,1],
 'Push-up':['horizontalPush',2,2],'Hand-release push-up':['horizontalPush',2,3],
 'Deficit push-up':['horizontalPush',3,3],'Bench press':['horizontalPush',2,3],
 'Strict press':['verticalPush',2,3],'Push press':['verticalPush',3,3],
 'Push jerk':['verticalPush',4,3],'Split jerk':['verticalPush',5,4],
 'Pike push-up':['verticalPush',3,3],'Handstand push-up':['verticalPush',5,5],
 'Ring row':['horizontalPull',2,2],'Band row':['horizontalPull',1,1],
 'Scapular pull-up':['verticalPull',2,1],'Jumping pull-up':['verticalPull',2,2],
 'Band-assisted pull-up':['verticalPull',2,2],'Strict pull-up':['verticalPull',3,4],
 'Kipping pull-up':['verticalPull',4,3],'Butterfly pull-up':['verticalPull',5,3],
 'Chest-to-bar pull-up':['verticalPull',4,4],'Weighted pull-up':['verticalPull',4,5],
 'Dead hang':['verticalPull',1,2],
 'Plank':['trunkStability',1,2],'Dead bug':['trunkStability',1,1],
 'Hanging knee raise':['trunkFlexion',2,2],'Toes-to-bar':['trunkFlexion',4,4],
 'Treadmill walk':['run',1,1],'Outdoor run':['run',2,2],'Sprint':['run',3,4],
 'Jump-rope singles':['jumpRope',1,1],'Double-unders':['jumpRope',4,3],
 'Hang power clean':['olympicClean',3,3],'Squat clean':['olympicClean',5,4],
 'Hang power snatch':['olympicSnatch',4,3],'Squat snatch':['olympicSnatch',5,4]
};
const CATEGORY_FALLBACK={Squat:'squat',Hinge:'hinge',Press:'horizontalPush',Pull:'horizontalPull',Olympic:'olympicClean',Core:'trunkStability',Carry:'carry',Conditioning:'run'};
function familyFor(m){const n=m.name.toLowerCase();if(EXACT[m.name])return EXACT[m.name][0];
 if(n.includes('thruster'))return 'squat';if(n.includes('goblet carry'))return 'carry';if(n.includes('incline dumbbell press'))return 'horizontalPush';if(n.includes('row for'))return 'rowErg';if(n.includes('battle ropes'))return 'ball';if(n.includes('sandbag ground-to-shoulder'))return 'hinge';if(n.includes('clean and'))return 'olympicClean';if(n.includes('burpee'))return 'burpee';
 if(n.includes('ring dip'))return 'verticalPush';
 if(n.includes('wall-ball'))return 'squat';
 if(n.includes('clean deadlift')||n.includes('snatch deadlift'))return 'hinge';
 if(n.includes('clean pull')||n.includes('snatch pull'))return 'hinge';
 if(n.includes('squat clean')||n.includes('power clean')||n.includes('muscle clean')||n.includes('kettlebell clean')||n.includes('medicine-ball clean'))return 'olympicClean';
 if(n.includes('snatch'))return 'olympicSnatch';
 if(n.includes('overhead')&&m.category==='Press')return 'verticalPush';
 if(n.includes('squat')||n.includes('lunge')||n.includes('step-up')||n.includes('step-over'))return /lunge|split squat|step-up|step-over/.test(n)?'lunge':'squat';
 if(m.category==='Press')return /bench|floor|push-up|devil/.test(n)?'horizontalPush':'verticalPush';
 if(m.category==='Pull')return /pull-up|chin-up|hang|climb/.test(n)?'verticalPull':'horizontalPull';
 for(const [family,terms] of Object.entries(FAMILY))if(terms.some(term=>n.includes(term)))return family;
 return CATEGORY_FALLBACK[m.category]||'general';
}
function info(m){const exact=EXACT[m.name],family=familyFor(m),n=m.name.toLowerCase();
 const skill=exact?.[1]??(/legless|butterfly|squat snatch|split jerk|muscle-up/.test(n)?5:/snatch|jerk|handstand|rope climb|pistol|double-under/.test(n)?4:/clean|single-leg|overhead|kipping|turkish/.test(n)?3:/barbell|dumbbell|kettlebell|weighted/.test(n)?2:1);
 const strength=exact?.[2]??(/weighted|strict pull-up|deadlift|bench press|squat clean/.test(n)?4:/barbell|dumbbell|kettlebell|carry|press|lunge/.test(n)?3:/push-up|pull-up|jump|row/.test(n)?2:1);
 const conditioning=/run|bike|row for|jump-rope|ski|sprint|burpee/.test(n)?4:/squat|swing|thruster|jump|carry/.test(n)?3:2;
 return {id:m.name,family,skillTier:skill,strengthTier:strength,conditioningTier:conditioning,category:m.category,equipment:m.equipment||[],modality:F.metadata(m).modality,repSeconds:F.wodMeta?F.wodMeta(m).repSeconds:F.metadata(m).repSeconds};
}
function eligible(m,p){return F.eligible(m,p);}
function candidates(m,p){const source=info(m);return F.MOVES.filter(x=>x.name!==m.name&&eligible(x,p)&&info(x).family===source.family)
 .map(x=>({movement:x,details:info(x)}))
 .filter(x=>x.details.skillTier<=source.skillTier&&x.details.strengthTier<=source.strengthTier+1)
 .sort((a,b)=>Math.abs(a.details.strengthTier-source.strengthTier)*4+Math.abs(a.details.skillTier-source.skillTier)*3+Math.abs(a.details.repSeconds-source.repSeconds)/3-(Math.abs(b.details.strengthTier-source.strengthTier)*4+Math.abs(b.details.skillTier-source.skillTier)*3+Math.abs(b.details.repSeconds-source.repSeconds)/3));}
function substitute(m,p){return candidates(m,p)[0]?.movement||null;}
F.movementIntelligence={info,familyFor,candidates,substitute};
})(window);
