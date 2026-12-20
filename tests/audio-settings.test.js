'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {create,defaults}=require('../audio-settings');
test('narration and game volumes are independent, persistent, clamped and work with unavailable storage',()=>{
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const a=create(storage);assert.equal(a.get('narration'),defaults.narration);assert.equal(a.get('game'),1);
  const narrator={},game={};const detach=a.attach(narrator,'narration');a.attach(game,'game');
  a.set('narration',.23);assert.equal(narrator.volume,.23);assert.equal(game.volume,1);
  a.set('game',.7);assert.equal(narrator.volume,.23);assert.equal(game.volume,.7);
  detach();a.set('narration',0);assert.equal(narrator.volume,.23);assert.equal(create(storage).get('narration'),0);assert.equal(create(storage).get('game'),.7);
  a.set('game',3);assert.equal(a.get('game'),1);a.set('game',NaN);assert.equal(a.get('game'),1);
  const blocked=create({getItem(){throw Error()},setItem(){throw Error()}});blocked.set('game',0);assert.equal(blocked.get('game'),0);
});
test('game effect envelope scales peak and decay, including actual mute with no exponential ramp from zero',()=>{
  const a=create(),calls=[],param={setValueAtTime:(...x)=>calls.push(['set',...x]),exponentialRampToValueAtTime:(...x)=>calls.push(['ramp',...x])};
  a.set('game',.5);a.envelope(param,.14,10,.2);assert.deepEqual(calls,[['set',.07,10],['ramp',.0005,10.2]]);
  calls.length=0;a.set('game',0);a.envelope(param,.14,10,.2);assert.deepEqual(calls,[['set',0,10]]);
});
test('a mixed quiz sequence applies narration volume to Maria and game volume to embedded animal sounds, live',()=>{
  const clips=[],settings=create();
  class Audio{constructor(src){this.src=src;clips.push(this);}play(){return Promise.resolve();}pause(){}}
  const ctx={Audio,KidsAudio:settings,QuizNeuralIndex:{question:'q.mp3',answer:'a.mp3'}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../quiz-narration'),'utf8'),ctx);
  ctx.QuizNarration.play(['question',{src:'animal.wav',channel:'game'},'answer']);
  assert.equal(clips[0].volume,.4);settings.set('narration',.2);assert.equal(clips[0].volume,.2);
  clips[0].onended();assert.equal(clips[1].volume,1);settings.set('game',.6);assert.equal(clips[1].volume,.6);assert.equal(clips[0].volume,.2);
  clips[1].onended();assert.equal(clips[2].volume,.2);ctx.QuizNarration.stop();settings.set('narration',.8);assert.equal(clips[2].volume,.2);
});
