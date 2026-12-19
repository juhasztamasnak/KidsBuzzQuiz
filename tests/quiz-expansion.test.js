'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const speech=require('../quiz-narration');
require('../quiz-audio-index');
const modules=['animal-friends','forest-adventure','animal-detectives','junior-explorers'].map(f=>require('../'+f));
test('all age groups support three complete modes with unique, answerable choices',()=>{
 const sizes=[[9,13,5],[7,11,6],[8,12,5],[10,15,12]];
 modules.forEach((api,i)=>['short','full','theme'].forEach((mode,m)=>{
   for(let p=1;p<=4;p++){
     let g=api.newGame(p,Math.random,mode);
     assert.equal(g.rounds.length,sizes[i][m]);
     while(g.phase!=='finished'){
       if(g.phase==='study')g=api.reveal(g);
       const r=g.rounds[g.index],ids=r.choices.map(o=>typeof o==='string'?o:o.id);
       assert.equal(new Set(ids).size,4);
       const right=api.colors[ids.indexOf(r.correct)];
       assert.ok(right);
       for(let player=0;player<p;player++)g=api.answer(g,player,right);
       assert.ok(['celebrate','reveal'].includes(g.phase));
       g=api.next(g);
     }
     assert.deepEqual(g.stars,Array(p).fill(sizes[i][m]));
   }
 }));
});
test('home rounds never show similar buildings together; mushroom button identity matches its color',()=>{
 const building=['kennel','barn','sty'];
 for(let i=0;i<1000;i++){
   const h=modules[0].makeRounds()[4];
   assert.ok(h.choices.filter(o=>building.includes(o.id)).length<=1);
   const r=modules[1].makeRounds()[3];
   assert.deepEqual(r.choices.map(x=>x.id),modules[1].colors);
   assert.equal(r.choices.find(x=>x.id===r.correct).hue,r.hue);
 }
});
test('all generated phrases in sampled games and every junior bank entry have valid offline audio',()=>{
 const used=new Set();
 const check=(r,phase='question')=>{
   const parts=speech.parts(r,phase);
   if(phase==='question')assert.equal(parts.length,9,'Missing spoken answer: '+r.prompt);
   for(const p of parts){assert.ok(QuizAudioIndex[p],p);used.add(p);}
 };
 let seed=987654321;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const api of modules){
   for(let i=0;i<3000;i++)for(const r of api.makeRounds(rng)){check(r);if(r.study)check(r,'study');if(r.explanation)check(r,'reveal');}
   if(api.bank)for(const r of api.bank){check({...r,choices:[r.correct,...r.wrong]});check(r,'reveal');}
 }
 for(const file of Object.values(QuizAudioIndex)){
   const wav=fs.readFileSync(path.join(__dirname,'..',file));
   assert.equal(wav.subarray(0,4).toString(),'RIFF');assert.equal(wav.subarray(8,12).toString(),'WAVE');assert.ok(wav.length>1000);
 }
 assert.ok(used.size>450);
});
test('narration plays clips in sequence, inserts sound and cancels stale playback',()=>{
 const vm=require('node:vm');
 const created=[];
 class Audio{constructor(src){this.src=src;created.push(this);}play(){return Promise.resolve();}pause(){this.paused=true;}}
 const ctx={Audio,QuizAudioIndex:{first:'1.wav',second:'2.wav'}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../quiz-narration'),'utf8'),ctx);
 let done=0;
 ctx.QuizNarration.play(['first',{src:'animal.wav'},'second'],{onEnd:()=>done++});
 assert.equal(created[0].src,'1.wav');created[0].onended();
 assert.equal(created[1].src,'animal.wav');created[1].onended();
 assert.equal(created[2].src,'2.wav');created[2].onended();assert.equal(done,1);
 ctx.QuizNarration.play(['first','second']);const old=created.at(-1);
 ctx.QuizNarration.stop();old.onended();assert.ok(old.paused);assert.equal(created.length,4);
});
