'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
require('../sprint14-phrases');
require('../sprint14-neural-index');
const voice='WNxHBFUm0NC5fojx98kr';
const ids=['frog','meteor','safari','number','fishing','praise','praiseAll','retry'];
test('Sprint 14 has exactly eight new unique phrases, without changing the existing 473-clip bank',()=>{
  require('../quiz-neural-index');
  assert.equal(Object.keys(QuizNeuralIndex).length,473);
  assert.deepEqual(Object.keys(Sprint14Phrases),ids);
  assert.equal(Sprint14Phrases.praise.text,'Ügyes vagy!');
  assert.equal(Sprint14Phrases.praiseAll.text,'Ügyesek vagytok!');
  assert.equal(Sprint14Phrases.retry.text,'Próbáld meg újra!');
  const clips=Object.values(Sprint14Phrases).map(p=>p.file);
  assert.equal(new Set(clips).size,8);
  const active=Object.keys(Sprint14NeuralIndex);
  assert.ok(active.length===0||active.length===8,'pack activated atomically');
  for(const id of active){
    const src='quiz-audio-neural/'+voice+'/'+path.basename(Sprint14Phrases[id].file,'.wav')+'.mp3';
    assert.equal(Sprint14NeuralIndex[id],src);
    assert.ok(fs.statSync(path.join(__dirname,'..',src)).size>1000);
  }
});
function runtime(index){
  const clips=[];
  class Audio{
    constructor(src){this.src=src;this.paused=false;clips.push(this);}
    pause(){this.paused=true;}
    play(){return Promise.resolve();}
  }
  const ctx={Audio,Sprint14NeuralIndex:index,QuizNeuralIndex:{explanation:'explanation.mp3'}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../quiz-narration'),'utf8'),ctx);
  return {clips,api:ctx.QuizNarration};
}
test('rules can be replayed and stopped, with stale events ignored',()=>{
  const {clips,api}=runtime({frog:'frog.mp3',meteor:'meteor.mp3'});
  api.rules('frog');api.rules('frog');
  assert.equal(clips[0].paused,true);
  api.rules('meteor');assert.equal(clips[1].paused,true);
  api.stop();assert.equal(clips[2].paused,true);
  clips[1].onended();assert.equal(clips.length,3);
  let missing=0;api.rules('number',{onMissing:()=>missing++});assert.equal(missing,1);
});
test('retries do not queue, group praise preempts retry and Junior explanation follows praise',()=>{
  const {clips,api}=runtime({retry:'retry.mp3',praise:'single.mp3',praiseAll:'all.mp3'});
  for(let i=0;i<20;i++)api.feedback('retry',3);
  assert.deepEqual(clips.map(a=>a.src),['retry.mp3']);
  api.feedback('praise',3,['explanation']);
  assert.ok(clips[0].paused);
  assert.equal(clips[1].src,'all.mp3');
  clips[0].onended();assert.equal(clips.length,2);
  clips[1].onended();assert.equal(clips[2].src,'explanation.mp3');
  api.feedback('praise',1);assert.equal(clips[3].src,'single.mp3');
  clips[3].onended();
  api.feedback('retry',1);clips[4].onended();api.feedback('retry',1);
  assert.equal(clips.length,6);
});
test('missing new audio keeps existing Junior explanation playable',()=>{
  const {clips,api}=runtime({});
  api.feedback('retry',2);assert.equal(clips.length,0);
  api.feedback('praise',2,['explanation']);assert.equal(clips[0].src,'explanation.mp3');
});
