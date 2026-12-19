'use strict';
(function(root){
  const names={blue:'Kék',orange:'Narancssárga',green:'Zöld',yellow:'Sárga'};
  const symbols={'⭐':'Csillag','🔵':'Kék kör','🔺':'Háromszög','🟩':'Zöld négyzet','🟥':'Piros négyzet','🟨':'Sárga négyzet','🟢':'Zöld kör','🔴':'Piros kör','🔶':'Narancssárga rombusz','🔷':'Kék rombusz'};
  function clean(value){
    const t=String(value).trim();return symbols[t]||t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u{1F1E6}-\u{1F1FF}]/gu,'').trim();
  }
  function parts(round,phase='question'){
    if(phase==='study')return [round.studyPrompt];
    if(phase==='reveal')return [round.explanation];
    return [round.prompt,...round.choices.flatMap((o,i)=>[names[Object.keys(names)[i]],clean(typeof o==='string'?o:o.label)])].filter(Boolean);
  }
  let token=0,audio=null;
  function stop(){
    token++;if(audio){audio.pause();audio=null;}
    try{root.speechSynthesis?.cancel();}catch{}
  }
  function play(list,{onMissing=()=>{},onEnd=()=>{}}={}){
    stop();const current=token;let index=0;
    function next(){
      if(current!==token)return;
      if(index===list.length){audio=null;onEnd();return;}
      const text=list[index++],src=typeof text==='object'?text.src:root.QuizAudioIndex?.[text];
      if(src){
        try{
          const a=new Audio(src);audio=a;
          a.onended=()=>{if(current===token&&audio===a)next();};a.onerror=()=>{if(current===token&&audio===a)fallback(text);};
          const p=a.play();p?.catch(()=>{if(current===token&&audio===a)fallback(text);});return;
        }catch{}
      }
      fallback(text);
    }
    function fallback(text){
      if(current!==token)return;
      if(audio){audio.pause();audio=null;}
      if(typeof text==='object'){onMissing();next();return;}
      try{
        const synth=root.speechSynthesis,voice=synth?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));
        if(voice){const u=new SpeechSynthesisUtterance(text);u.lang='hu-HU';u.voice=voice;u.rate=.9;u.onend=next;u.onerror=()=>{onMissing();next();};synth.speak(u);return;}
      }catch{}
      onMissing();next();
    }
    next();
  }
  const api={parts,clean,play,stop};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QuizNarration=api;
})(globalThis);
