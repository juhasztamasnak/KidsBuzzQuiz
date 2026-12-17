'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../narration');
const {prompts}=require('../generate-narration');
const farm=require('../animal-friends'),forest=require('../forest-adventure');
class FakeAudio{
  static all=[];
  constructor(src){this.src=src;this.events={};FakeAudio.all.push(this);}
  addEventListener(event,fn){this.events[event]=fn;}
  play(){return Promise.resolve();}
  pause(){this.paused=true;}
  emit(event){this.events[event]?.();}
}
function fixture(clips={}){
  const utterances=[];
  const synth={getVoices:()=>[{lang:'hu-HU'}],cancel(){},speak(u){utterances.push(u);}};
  class Utterance{constructor(text){this.text=text;}}
  return {narrator:create({clips,AudioClass:FakeAudio,synth,Utterance}),utterances};
}
test('all generated farm and forest prompts are in the offline speech catalog',()=>{
  const catalog=new Set(prompts);
  assert.equal(catalog.size,36);
  for(let i=0;i<1000;i++)for(const r of [...farm.makeRounds(),...forest.makeRounds()])assert.ok(catalog.has(r.prompt),r.prompt);
});
test('offline MP3 wins over speech synthesis and completes once',()=>{
  const {narrator,utterances}=fixture({'Szia!':'data:audio/mpeg;base64,abc'});
  let ended=0;narrator.play('Szia!',{onEnd:()=>ended++});
  const audio=FakeAudio.all.at(-1);assert.equal(audio.src,'data:audio/mpeg;base64,abc');
  assert.equal(utterances.length,0);audio.emit('ended');audio.emit('ended');assert.equal(ended,1);
});
test('missing or failed clip falls back to Hungarian speech',()=>{
  const {narrator,utterances}=fixture({'Szia!':'data:audio/mpeg;base64,abc'});
  let ended=0;narrator.play('Szia!',{onEnd:()=>ended++});
  FakeAudio.all.at(-1).emit('error');assert.equal(utterances.length,1);assert.equal(utterances[0].lang,'hu-HU');
  utterances[0].onend();assert.equal(ended,1);
  narrator.play('Másik');assert.equal(utterances[1].text,'Másik');
});
test('stale completion cannot play animal sound after another prompt or home',()=>{
  const {narrator,utterances}=fixture({'Szia!':'data:audio/mpeg;base64,abc'});
  let ended=0;narrator.play('Szia!',{onEnd:()=>ended++});const old=FakeAudio.all.at(-1);
  narrator.play('Másik',{onEnd:()=>ended++});assert.equal(old.paused,true);old.emit('ended');old.emit('error');assert.equal(ended,0);
  assert.equal(utterances.length,1);narrator.stop();utterances[0].onend();assert.equal(ended,0);
});
test('no Hungarian voice reports unavailable and runs continuation',()=>{
  let end=0,unavailable=0;const n=create({clips:{},synth:{getVoices:()=>[],cancel(){}},Utterance:class{}});
  n.play('Szia!',{onEnd:()=>end++,onUnavailable:()=>unavailable++});assert.equal(end,1);assert.equal(unavailable,1);
});

