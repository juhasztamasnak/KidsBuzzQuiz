'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {clip,validVoice,synthesize,sampleTexts,isMp3}=require('../generate-neural-audio');
const id='abcdefghijklmnopqrst';
test('samples cover all age groups with existing audio and use distinct voice packs',()=>{
  assert.equal(QuizVoiceSamples.length,4);
  assert.equal(sampleTexts.length,24);
  assert.ok(sampleTexts.every(text=>QuizAudioIndex[text]));
  assert.equal(validVoice('../secret'),false);
  assert.equal(clip(id,'quiz-audio/0123456789abcdefabcd.wav'),`quiz-audio-neural/${id}/0123456789abcdefabcd.mp3`);
});
test('ElevenLabs build requests Hungarian Flash with explicit settings, validates output and never retries charges',async()=>{
  let calls=0;
  const mp3=Buffer.alloc(2000);mp3.write('ID3');
  const request=async(url,opt)=>{
    calls++;
    assert.equal(url,`https://api.elevenlabs.io/v1/text-to-speech/${id}?output_format=mp3_44100_128`);
    assert.equal(opt.headers['xi-api-key'],'test-key');
    const body=JSON.parse(opt.body);assert.equal(body.text,'Hány állat?');assert.equal(body.model_id,'eleven_flash_v2_5');assert.equal(body.language_code,'hu');
    return {ok:true,arrayBuffer:async()=>mp3};
  };
  assert.ok(isMp3(await synthesize(id,'Hány állat?',{key:'test-key',request})));assert.equal(calls,1);
  await assert.rejects(synthesize(id,'Hány állat?',{key:'test-key',request:async()=>({ok:false,status:429})}),/429/);
  await assert.rejects(synthesize(id,'Hány állat?',{key:'test-key',request:async()=>({ok:true,arrayBuffer:async()=>Buffer.from('bad')})}),/Invalid MP3/);
});
test('runtime uses only approved local neural narration, reports missing clips and preserves animal sounds',()=>{
  const played=[];
  class Audio{constructor(src){played.push(src);}play(){return Promise.resolve();}pause(){}}
  const ctx={Audio,QuizAudioIndex:{first:'old.wav',second:'second.wav'},QuizNeuralIndex:{first:'new.mp3'}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../quiz-narration'),'utf8'),ctx);
  ctx.QuizNarration.play(['first']);assert.deepEqual(played,['new.mp3']);
  let missing=0;ctx.QuizNarration.play(['second'],{onMissing:()=>missing++});assert.deepEqual(played,['new.mp3']);assert.equal(missing,1);
  ctx.QuizNarration.play([{src:'animal.wav'}]);assert.equal(played.at(-1),'animal.wav');
});
