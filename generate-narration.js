'use strict';
const fs=require('node:fs');
const path=require('node:path');
const prompts=[...new Set([...require('./animal-friends').narrationPrompts(),...require('./forest-adventure').narrationPrompts()])];
const file=path.join(__dirname,'narration-clips.js');
const model='eleven_v3';
function readPack(){
  if(!fs.existsSync(file))return {clips:{},meta:null};
  const source=fs.readFileSync(file,'utf8');
  const clips=source.match(/globalThis\.KidsNarrationClips = (\{[^\r\n]*\});/);
  const meta=source.match(/globalThis\.KidsNarrationMeta = (\{[^\r\n]*\});/);
  if(!clips)throw Error('Ismeretlen hangcsomag-formátum; a fájl nem lett módosítva.');
  return {clips:JSON.parse(clips[1]),meta:meta?JSON.parse(meta[1]):null};
}
function writePack(clips,meta){
  const output='globalThis.KidsNarrationClips = '+JSON.stringify(clips)+';\n'+
    'globalThis.KidsNarrationMeta = '+JSON.stringify(meta)+';\n';
  fs.writeFileSync(file+'.tmp',output,'utf8');fs.renameSync(file+'.tmp',file);
}
async function generate(text,key,voice){
  const url='https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(voice)+'?output_format=mp3_44100_128';
  const response=await fetch(url,{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},
    body:JSON.stringify({text,model_id:model,language_code:'hu',voice_settings:{stability:.5}}),signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error('ElevenLabs HTTP '+response.status+'. Ellenőrizd a kulcsot, a hangazonosítót és a krediteket.');
  const bytes=Buffer.from(await response.arrayBuffer());
  if(!response.headers.get('content-type')?.includes('audio/')||bytes.length<512)throw Error('A szolgáltató nem érvényes hangfájlt adott.');
  return 'data:audio/mpeg;base64,'+bytes.toString('base64');
}
async function main(){
  const args=process.argv.slice(2);
  if(!args.length||args.includes('--list')){
    console.log(prompts.map((t,i)=>(i+1)+'. '+t).join('\n'));
    console.log(prompts.length+' mondat, '+prompts.reduce((n,t)=>n+t.length,0)+' karakter. Nincs API-hívás.');
    return;
  }
  if(args.some(a=>!['--preview','--all','--replace'].includes(a))||args.includes('--preview')===args.includes('--all')||(args.includes('--replace')&&!args.includes('--all')))throw Error('Használat: --list | --preview | --all [--replace]');
  const key=process.env.ELEVENLABS_API_KEY,voice=process.env.ELEVENLABS_VOICE_ID;
  if(!key||!voice)throw Error('Állítsd be helyben az ELEVENLABS_API_KEY és ELEVENLABS_VOICE_ID környezeti változókat.');
  const pack=readPack(),meta={model,voice};
  const replacing=args.includes('--replace');
  if(Object.keys(pack.clips).length&&!replacing&&(!pack.meta||pack.meta.voice!==voice||pack.meta.model!==model))throw Error('Eltérő hang vagy modell. Új hanghoz: --all --replace');
  const clips=replacing?{}:pack.clips;
  const sample=[prompts[0],prompts[1],prompts.at(-1)];
  const target=args.includes('--preview')?sample:prompts;
  const missing=target.filter(t=>!clips[t]);
  console.log(missing.length+' új felolvasás készül. A szolgáltató kreditet számíthat fel.');
  for(const [i,t] of missing.entries()){
    clips[t]=await generate(t,key,voice);
    console.log((i+1)+'/'+missing.length+' '+t);
    // Keep progress when extending a pack; preserve the old voice until a replacement is complete.
    if(!replacing)writePack(clips,meta);
  }
  if(replacing)writePack(clips,meta);
  console.log(prompts.filter(t=>clips[t]).length+'/'+prompts.length+' hang elérhető. Nyisd meg a KidsBuzzQuiz.html fájlt.');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={prompts};

