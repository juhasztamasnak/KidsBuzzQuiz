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
  let token=0,audio=null,retryActive=false,detach=null;
  function clearAudio(){if(audio)audio.pause();audio=null;detach?.();detach=null;}
  function stop(){
    token++;retryActive=false;clearAudio();
    try{root.speechSynthesis?.cancel();}catch{}
  }
  function play(list,{onMissing=()=>{},onEnd=()=>{}}={}){
    stop();const current=token;let index=0;
    function next(){
      if(current!==token)return;
      if(index===list.length){clearAudio();onEnd();return;}
      const text=list[index++],src=typeof text==='object'?text.src:root.QuizNeuralIndex?.[text];
      if(src){
        try{
          const a=new Audio(src);audio=a;detach=root.KidsAudio?.attach(a,text?.channel==='game'?'game':'narration');
          a.onended=()=>{if(current===token&&audio===a){clearAudio();next();}};a.onerror=()=>{if(current===token&&audio===a)fallback(text);};
          const p=a.play();p?.catch(()=>{if(current===token&&audio===a)fallback(text);});return;
        }catch{}
      }
      fallback(text);
    }
    function fallback(text){
      if(current!==token)return;
      clearAudio();
      onMissing();next();
    }
    next();
  }
  // Sprint 14 clips have a separate, atomically activated offline index.
  function rules(id,options){
    const src=root.Sprint14NeuralIndex?.[id];
    play(src?[{src}]:[],options);
    if(!src)options?.onMissing?.();
  }
  function feedback(kind,playerCount,tail=[]){
    if(kind!=='retry')root.KidsMotion?.hit();
    const id=kind==='retry'?'retry':playerCount===1?'praise':'praiseAll';
    const src=root.Sprint14NeuralIndex?.[id];
    if(kind==='retry'){
      if(!src||retryActive)return;
      play([{src}],{onEnd:()=>{retryActive=false;}});
      // Missing/blocked audio can finish synchronously.
      retryActive=audio!==null;
      return;
    }
    play([...(src?[{src}]:[]),...tail]);
  }
  const api={parts,clean,play,stop,rules,feedback};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QuizNarration=api;
})(globalThis);
