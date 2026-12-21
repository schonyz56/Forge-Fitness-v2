const assert=require('assert');require('./workout-timer.js');const T=globalThis.FORGE_TIMER;
const am=T.plan({format:'AMRAP',timeTarget:18});assert.equal(T.snapshot(am,1080).done,true);assert.equal(T.snapshot(am,1079).seconds,1);
const em=T.plan({format:'EMOM',timeTarget:4,emom:{stations:[{},{}],schedule:[0,1,0,1]}});assert.equal(T.snapshot(em,61).phase,'Minute 2 · Station 2');assert.equal(T.snapshot(em,240).done,true);
const iv=T.plan({format:'Intervals',timeTarget:6,interval:{workSeconds:60,restSeconds:30,cycles:4}});assert.equal(T.snapshot(iv,59).phase,'Work · Round 1 of 4');assert.equal(T.snapshot(iv,60).phase,'Rest · Round 1 of 4');assert.equal(T.snapshot(iv,90).phase,'Work · Round 2 of 4');assert.equal(T.snapshot(iv,360).done,true);
let time=1000;const clock=T.clock(am,()=>time);clock.start();time+=125000;assert.equal(clock.get().seconds,955);clock.pause();time+=20000;assert.equal(clock.get().seconds,955);clock.start();time+=955000;assert(clock.get().done);clock.reset();assert.equal(clock.get().seconds,1080);
const ft=T.plan({format:'For Time',timeTarget:12});assert.equal(T.snapshot(ft,740).seconds,740);assert.equal(T.snapshot(ft,740).done,false);
assert.equal(T.plan({format:'EMOM',timeTarget:3,emom:{stations:[{}],schedule:[0]}}),null);
console.log('PASS: AMRAP countdown, alternating EMOM, interval phases, stopwatch, pause/resume/reset and completion');
