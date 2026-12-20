'use strict';
(function(root){
  const $=id=>document.getElementById(id);
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  function create({count,onHome}){
    const api=root.JuniorExplorers,choices=$('junior-choices'),feedback=$('junior-feedback');
    let game=null,allowedAt=0,timer=0;
    function stopAudio(){root.QuizNarration?.stop();clearTimeout(timer);try{root.speechSynthesis?.cancel();}catch{}}
    function speak(report=false){
      if(!game||game.phase==='finished')return;
      $('junior-audio-note').hidden=true;
      if(root.QuizNarration){root.QuizNarration.play(root.QuizNarration.parts(game.rounds[game.index],game.phase),{onMissing:()=>{$('junior-audio-note').hidden=false;}});return;}
      try{
        const synth=root.speechSynthesis,voice=synth?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));
        if(!voice){if(report)$('junior-audio-note').hidden=false;return;}
        const r=game.rounds[game.index];synth.cancel();
        const text=game.phase==='reveal'?r.explanation:r.prompt+' '+r.choices.map((c,i)=>api.names[api.colors[i]]+': '+c).join('. ');
        const u=new SpeechSynthesisUtterance(text);u.lang='hu-HU';u.voice=voice;u.rate=.95;u.volume=root.KidsAudio?.get('narration')??1;synth.speak(u);
      }catch{if(report)$('junior-audio-note').hidden=false;}
    }
    function reset(){
      stopAudio();game=null;allowedAt=0;$('junior-intro').hidden=false;$('junior-play').hidden=true;$('junior-finish').hidden=true;
    }
    function start(mode='full'){if(game)return;game=api.newGame(count(),Math.random,mode);render();speak();}
    function players(){
      $('junior-players').replaceChildren(...game.stars.map((n,i)=>el('span','junior-player'+(game.solved[i]?' solved':''),(i+1)+'. játékos · ★ '+n+(game.solved[i]?' ✓':''))));
    }
    function render(){
      const finished=game.phase==='finished';
      $('junior-intro').hidden=true;$('junior-play').hidden=finished;$('junior-finish').hidden=!finished;
      if(finished){stopAudio();$('junior-results').replaceChildren(...game.stars.map((n,i)=>el('p','junior-player',(i+1)+'. játékos · '+n+'/'+game.rounds.length+' csillag ★')));$('junior-replay').focus();return;}
      const r=game.rounds[game.index],topic=api.topics[r.topic];
      $('junior-progress').replaceChildren(...game.rounds.map((_,i)=>el('span','junior-step'+(i===game.index?' active':i<game.index?' done':''),i<game.index?'★':String(i+1))));
      $('junior-category').textContent=topic.join(' ');
      $('junior-visual').textContent=r.visual;$('junior-prompt').textContent=r.prompt;
      $('junior-explanation').hidden=true;$('junior-explanation').textContent='';
      $('junior-audio-note').hidden=true;$('junior-next').hidden=true;feedback.textContent='';
      players();choices.replaceChildren();
      r.choices.forEach((value,i)=>{
        const color=api.colors[i],b=el('button','junior-choice '+color);b.type='button';b.dataset.color=color;
        b.append(el('span','junior-choice-label',value),el('span','junior-color',api.names[color]));
        b.setAttribute('aria-label',api.names[color]+': '+value);
        b.onclick=()=>{const p=game.solved.findIndex(x=>!x);if(p>=0)choose(p,color);};choices.append(b);
      });
    }
    function choose(player,color){
      if(!game)return;
      const before=game;game=api.answer(game,player,color);if(before===game)return;
      players();clearTimeout(timer);
      for(const b of choices.children)b.classList.remove('try-again');
      const b=[...choices.children].find(x=>x.dataset.color===color);
      if(game.phase==='reveal'){
        const r=game.rounds[game.index];root.KidsSoundscape?.effect('success');stopAudio();
        for(const c of choices.children){c.disabled=true;c.classList.toggle('found',c===b);}
        $('junior-explanation').textContent='⭐ '+r.explanation;$('junior-explanation').hidden=false;
        feedback.textContent='Minden felfedező megoldotta!';$('junior-next').hidden=false;allowedAt=performance.now()+500;
        if(root.QuizNarration?.feedback)root.QuizNarration.feedback('praise',game.stars.length,root.QuizNarration.parts(r,'reveal'));else speak();
      }else{
        feedback.textContent=(player+1)+'. játékos: '+(game.last.hit?'Megvan! ★':'Próbáld újra!');
        // Do not highlight the correct answer until everyone has solved it.
        if(!game.last.hit){root.QuizNarration?.feedback?.('retry',game.stars.length);b.classList.add('try-again');timer=setTimeout(()=>b.classList.remove('try-again'),500);}
      }
    }
    function go(){
      if(!game||game.phase!=='reveal'||performance.now()<allowedAt)return;
      game=api.next(game);stopAudio();render();speak();
    }
    function input({player,color}){
      if(!game){if(player===0&&color==='red')start();else if(player===0&&color==='blue')start('short');else if(player===0&&color==='green')start('theme');return;}
      if(color!=='red'){choose(player,color);return;}
      if(game.phase==='reveal')go();else if(game.phase==='question')speak(true);
      else if(game.phase==='finished'&&player===0)reset();
    }
    $('junior-start').onclick=()=>start();$('junior-short').onclick=()=>start('short');$('junior-theme').onclick=()=>start('theme');$('junior-home').onclick=onHome;$('junior-replay').onclick=reset;
    $('junior-speak').onclick=()=>speak(true);$('junior-next').onclick=go;
    reset();return {reset,start,input,stopAudio,resume:()=>speak(true)};
  }
  root.JuniorUI={create};
})(globalThis);

