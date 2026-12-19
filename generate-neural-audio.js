'use strict';
// ElevenLabs is only contacted by this explicit, local build command, never by the game.
const fs = require('node:fs');
const path = require('node:path');
require('./quiz-audio-index');
require('./quiz-voice-samples');
const index = globalThis.QuizAudioIndex;
const model = 'eleven_flash_v2_5';
const validVoice = id => /^[A-Za-z0-9]{20,40}$/.test(id || '');
const clip = (voice, file) => `quiz-audio-neural/${voice}/${path.basename(file, '.wav')}.mp3`;
const sampleTexts = [...new Set(globalThis.QuizVoiceSamples.flatMap(q=>q.parts))];
const isMp3 = b => b.length>1000 && (b.toString('ascii',0,3)==='ID3' || (b[0]===0xff && (b[1]&0xe0)===0xe0));
const validFile = file => {try{return isMp3(fs.readFileSync(file));}catch{return false;}};
async function synthesize(voice, text, {key,request=fetch}) {
  if(!validVoice(voice)||!key)throw Error('ElevenLabs voice ID and API key required.');
  const res=await request(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},
    body:JSON.stringify({text,model_id:model,language_code:'hu',apply_text_normalization:'on',voice_settings:{stability:0.55,similarity_boost:0.75,speed:0.9}}),
    signal:AbortSignal.timeout(60000)
  });
  if(!res.ok)throw Error(`ElevenLabs HTTP ${res.status}. Check the voice, API key and quota.`);
  const buffer=Buffer.from(await res.arrayBuffer());
  if(!isMp3(buffer))throw Error('Invalid MP3 response');
  return buffer;
}
function writeIndex(name,variable,data){
  const dest=path.join(__dirname,name);
  fs.writeFileSync(dest+'.tmp',`globalThis.${variable}=${JSON.stringify(data,null,2)};\n`);
  fs.renameSync(dest+'.tmp',dest);
}
async function main(args){
  const [mode,...targets]=args;
  if(mode==='--estimate' && !targets.length){
    const count=texts=>texts.reduce((sum,t)=>sum+[...t].length,0);
    console.log(`Sample: ${sampleTexts.length} clips, ${count(sampleTexts)} characters per voice. Full: ${Object.keys(index).length} clips, ${count(Object.keys(index))} characters (including samples).`);return;
  }
  if(!['--samples','--full'].includes(mode)||!targets.length||targets.length>(mode==='--full'?1:3)||!targets.every(validVoice))throw Error('Usage: --estimate | --samples VOICE_ID [VOICE_ID] | --full VOICE_ID');
  const key=process.env.ELEVENLABS_API_KEY;
  if(!key)throw Error('Set ELEVENLABS_API_KEY locally first.');
  if(mode==='--full'&&!sampleTexts.every(text=>validFile(path.join(__dirname,clip(targets[0],index[text])))))throw Error('Generate and listen to samples with --samples first.');
  const texts=mode==='--samples'?sampleTexts:Object.keys(index);
  require('./quiz-voice-preview-index');
  const previews=globalThis.QuizVoicePreviewIndex;
  for(const voice of [...new Set(targets)]){
    let done=0;
    for(const text of texts){
      if(!index[text])throw Error('Sample missing from original index.');
      const file=path.join(__dirname,clip(voice,index[text]));
      if(!validFile(file)){
        const mp3=await synthesize(voice,text,{key});
        fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,mp3);
      }
      if(++done%25===0||done===texts.length)console.log(`${voice}: ${done}/${texts.length}`);
    }
    previews[voice]=Object.fromEntries(sampleTexts.map(text=>[text,clip(voice,index[text])]));
    writeIndex('quiz-voice-preview-index.js','QuizVoicePreviewIndex',previews);
  }
  if(mode==='--full'){
    const newIndex=Object.fromEntries(Object.entries(index).map(([text,file])=>[text,clip(targets[0],file)]));
    if(!Object.values(newIndex).every(file=>validFile(path.join(__dirname,file))))throw Error('Incomplete neural pack; original pack stays active.');
    writeIndex('quiz-neural-index.js','QuizNeuralIndex',newIndex);
    console.log('ElevenLabs voice activated. Reload KidsBuzzQuiz.html.');
  }else console.log('Open quiz-voice-preview.html to compare ElevenLabs with the original.');
}
if(require.main===module)main(process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1;});
module.exports={clip,validVoice,isMp3,synthesize,sampleTexts};
