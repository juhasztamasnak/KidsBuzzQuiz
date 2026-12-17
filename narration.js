'use strict';
(function(root){
  function create({clips=root.KidsNarrationClips||{},AudioClass=root.Audio,synth=root.speechSynthesis,Utterance=root.SpeechSynthesisUtterance}={}){
    let audio=null,token=0;
    function stop(){
      token++;
      if(audio){audio.pause();audio=null;}
      try{synth?.cancel();}catch{}
    }
    function play(text,{onEnd=()=>{},onUnavailable=()=>{}}={}){
      stop();const current=token;let finished=false,fallbackStarted=false;
      const active=()=>current===token&&!finished;
      const finish=()=>{if(active()){finished=true;onEnd();}};
      const unavailable=()=>{if(active()){onUnavailable();finish();}};
      function fallback(){
        if(!active()||fallbackStarted)return;fallbackStarted=true;
        if(audio){audio.pause();audio=null;}
        try{
          const voice=synth?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));
          if(!voice||!Utterance)return unavailable();
          const u=new Utterance(text);u.lang='hu-HU';u.voice=voice;u.rate=.85;u.pitch=1.06;u.volume=.9;
          u.onend=finish;u.onerror=unavailable;synth.speak(u);
        }catch{unavailable();}
      }
      const clip=Object.hasOwn(clips,text)?clips[text]:null;
      if(!clip||!AudioClass){fallback();return;}
      try{
        audio=new AudioClass(clip);audio.volume=.9;
        audio.addEventListener('ended',()=>{if(!fallbackStarted)finish();},{once:true});
        audio.addEventListener('error',fallback,{once:true});
        audio.play()?.catch(fallback);
      }catch{fallback();}
    }
    return {play,stop};
  }
  const api={create};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KidsNarration=api;
})(globalThis);


