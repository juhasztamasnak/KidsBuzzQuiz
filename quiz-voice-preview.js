'use strict';
const status = document.getElementById('status');
const samples = document.getElementById('samples');
const voices = Object.entries(globalThis.QuizVoicePreviewIndex||{});
function play(parts,files,label){
  if(!parts.every(p=>files[p])){status.textContent='Ehhez a próbához még nincs minden hangfájl elkészítve.';return;}
  let missing=false;
  status.textContent=`Lejátszás: ${label}`;
  QuizNarration.play(parts.map(p=>({src:files[p]})),{onMissing:()=>{missing=true;status.textContent='Egy hangfájl nem elérhető.';},onEnd:()=>{if(!missing)status.textContent='Lejátszás vége.';}});
}
for(const sample of QuizVoiceSamples){
  const section=document.createElement('section');section.className='sample';
  const title=document.createElement('h2');title.textContent=`${sample.age} év – ${sample.parts[0]}`;
  const answers=document.createElement('p');answers.textContent=sample.parts.slice(1).join(' · ');
  const controls=document.createElement('div');controls.className='controls';
  for(const [id,files] of voices){
    const name=id==='WNxHBFUm0NC5fojx98kr'?'Mária':`ElevenLabs (${id.slice(-6)})`;
    const b=document.createElement('button');b.textContent=`▶ ${name}`;b.title=id;b.addEventListener('click',()=>play(sample.parts,files,name));controls.append(b);
  }
  section.append(title,answers,controls);samples.append(section);
}
if(!voices.length){const p=document.createElement('p');p.className='note';p.textContent='Még nincs ElevenLabs-minta. Futtasd a Hangproba.cmd fájlt a minták elkészítéséhez, majd frissítsd ezt az oldalt.';samples.prepend(p);}
document.getElementById('stop').addEventListener('click',()=>{QuizNarration.stop();status.textContent='Leállítva.';});
window.addEventListener('pagehide',()=>QuizNarration.stop());
