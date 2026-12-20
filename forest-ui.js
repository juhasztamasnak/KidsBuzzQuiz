'use strict';
(function(root){
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const icon=(value,cls='forest-icon')=>{const n=el('span',cls,value);n.setAttribute('aria-hidden','true');return n;};
  function shape(type,outline=false){return el('span','forest-shape shape-'+type+(outline?' shape-hole':''));}
  function mushroom(hue){const n=el('span','forest-mushroom');n.style.setProperty('--hue',hue);n.append(el('span','forest-cap'),el('span','forest-stem'));return n;}
  function dots(n){const d=el('span','forest-dots');for(let i=0;i<n;i++)d.append(el('i'));return d;}
  function stageInfo(r){return r.title?['🐾',r.title]:ForestAdventure.stages[['recognize','food','home','color','shape','count','group'].indexOf(r.type)];}
  function create({count,onHome}){
    let game=null,advanceAt=0,timer=0;
    const scene=$('forest-scene'),choices=$('forest-choices'),status=$('forest-feedback');
    function stopAudio(){root.QuizNarration?.stop();clearTimeout(timer);try{root.speechSynthesis?.cancel();}catch{}}
    function speak(report=false){
      if(!game||game.phase!=='question')return;
      $('forest-audio-note').hidden=true;
      if(root.QuizNarration){root.QuizNarration.play(root.QuizNarration.parts(game.rounds[game.index],'question'),{onMissing:()=>{$('forest-audio-note').hidden=false;}});return;}
      try{
        const synth=root.speechSynthesis;
        const voice=synth?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));
        if(!voice){if(report)$('forest-audio-note').hidden=false;return;}
        synth.cancel();
        const u=new SpeechSynthesisUtterance(game.rounds[game.index].prompt);
        u.voice=voice;u.lang='hu-HU';u.rate=.85;u.pitch=1.08;u.volume=root.KidsAudio?.get('narration')??.9;synth.speak(u);
      }catch{if(report)$('forest-audio-note').hidden=false;}
    }
    function reset(){
      stopAudio();game=null;advanceAt=0;
      $('forest-intro').hidden=false;$('forest-play').hidden=true;$('forest-finish').hidden=true;
      $('forest-audio-note').hidden=true;
    }
    function start(mode='full'){if(game)return;game=ForestAdventure.newGame(count(),Math.random,mode);render();speak();}
    function renderPlayers(){
      $('forest-players').replaceChildren(...game.stars.map((n,i)=>el('span','forest-player'+(game.correct[i]?' solved':''),(i+1)+'. ⭐ '+n+(game.correct[i]?' ✓':''))));
    }
    function renderProgress(){
      $('forest-progress').replaceChildren(...game.rounds.map((r,i)=>{
        const [emoji,title]=stageInfo(r);
        const n=el('span','forest-stop'+(i<game.index?' done':i===game.index?' current':''),i<game.index?'⭐':emoji);
        n.title=title;n.setAttribute('aria-label',title+(i<game.index?', kész':i===game.index?', most':''));return n;
      }));
    }
    function renderScene(r){
      scene.className='forest-scene scene-'+r.type;scene.replaceChildren();
      const visual=el('div','forest-visual');
      if(r.type==='count'){
        for(let i=0;i<r.quantity;i++)visual.append(icon(r.hero,'forest-creature'));
      }else if(r.type==='color'){
        const f=el('div','forest-flag');f.style.setProperty('--hue',r.hue);visual.append(f);
      }else if(r.type==='shape'){
        const bridge=el('div','forest-bridge');bridge.append(shape(r.shape,true));visual.append(bridge);
      }else{
        if(r.hero)visual.append(icon(r.hero,'forest-creature'));
        if(r.clue)visual.append(icon(r.clue,'forest-clue'));
        if(r.type==='recognize')visual.append(el('span','forest-mystery','?'));
      }
      scene.append(visual);
    }
    function optionVisual(o,r){
      if(r.type==='color')return mushroom(o.hue);
      if(r.type==='shape')return shape(o.shape);
      if(r.type==='count')return dots(o.dots);
      return icon(o.icon);
    }
    function render(){
      $('forest-intro').hidden=true;$('forest-play').hidden=game.phase==='finished';$('forest-finish').hidden=game.phase!=='finished';
      if(game.phase==='finished'){
        stopAudio();$('forest-final-stars').replaceChildren(...game.stars.map((n,i)=>el('p','',(i+1)+'. játékos · '+'⭐'.repeat(n))));$('forest-replay').focus();return;
      }
      const r=game.rounds[game.index];
      $('forest-task-title').textContent=stageInfo(r)[1];
      $('forest-prompt').textContent=r.prompt;
      $('forest-audio-note').hidden=true;status.textContent='';$('forest-next').hidden=true;$('forest-speak').disabled=false;
      renderScene(r);renderProgress();renderPlayers();
      choices.replaceChildren(...r.choices.map((o,i)=>{
        const color=ForestAdventure.colors[i],b=el('button','forest-choice choice-'+color);
        b.type='button';b.dataset.color=color;if(r.type==='color')b.style.setProperty('--btn',o.hue);b.setAttribute('aria-label',o.label+' – '+ForestAdventure.colorNames[color]+' gomb');
        b.append(optionVisual(o,r),el('span','forest-button-dot'));
        b.addEventListener('click',()=>{if(game?.phase!=='question')return;const p=game.correct.findIndex(c=>!c);if(p>=0)choose(p,color);});
        return b;
      }));
    }
    function rewardSound(){
      if(root.KidsSoundscape?.effect('success'))return;
      try{
        const C=root.AudioContext||root.webkitAudioContext;if(!C)return;const ctx=new C();
        if(ctx.state!=='running'){void ctx.close().catch(()=>{});return;}
        [523.25,659.25,783.99].forEach((freq,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.095;
          o.frequency.value=freq;if(root.KidsAudio)root.KidsAudio.envelope(g.gain,.14,t,.2);else{g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);}
          o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.21);});
        setTimeout(()=>void ctx.close().catch(()=>{}),480);
      }catch{}
    }
    function celebrate(button){
      stopAudio();$('forest-audio-note').hidden=true;
      const r=game.rounds[game.index],o=r.choices.find(x=>x.id===r.correct);
      button.classList.add('forest-win');for(const b of choices.children)b.disabled=true;
      const outcome=el('div','forest-outcome');outcome.append(optionVisual(o,r),icon('✨','forest-sparkle'));
      scene.append(outcome);scene.classList.add('forest-complete');
      status.textContent='Sikerült! ⭐';$('forest-next').hidden=false;$('forest-speak').disabled=true;
      advanceAt=performance.now()+650;root.QuizNarration?.feedback?.('praise',game.stars.length);
    }
    function choose(player,color){
      if(!game||game.phase!=='question')return;
      const old=game;game=ForestAdventure.answer(game,player,color);if(old===game)return;
      const b=[...choices.children].find(n=>n.dataset.color===color);
      renderPlayers();clearTimeout(timer);
      for(const choice of choices.children)choice.classList.remove('forest-try','forest-hit');
      if(game.phase==='celebrate'){celebrate(b);return;}
      b.classList.add(game.last.hit?'forest-hit':'forest-try');
      status.textContent=(player+1)+'. játékos: '+(game.last.hit?'ügyes vagy! ⭐':'próbáld újra! 🙂');
      if(game.last.hit)rewardSound();else root.QuizNarration?.feedback?.('retry',game.stars.length);
      timer=setTimeout(()=>b.classList.remove('forest-try','forest-hit'),500);
    }
    function advance(){
      if(game?.phase!=='celebrate'||performance.now()<advanceAt)return;
      stopAudio();game=ForestAdventure.next(game);render();speak();
    }
    function input({player,color}){
      if(!game){if(player===0&&color==='red')start();else if(player===0&&color==='blue')start('short');else if(player===0&&color==='green')start('theme');return;}
      if(color==='red'){
        if(game.phase==='question')speak(true);
        else if(game.phase==='celebrate')advance();
        else if(game.phase==='finished'&&player===0)reset();
      }else choose(player,color);
    }
    $('forest-start').addEventListener('click',()=>start());
    $('forest-short').addEventListener('click',()=>start('short'));
    $('forest-theme').addEventListener('click',()=>start('theme'));
    $('forest-home').addEventListener('click',onHome);
    $('forest-speak').addEventListener('click',()=>speak(true));
    $('forest-next').addEventListener('click',advance);
    $('forest-replay').addEventListener('click',reset);
    reset();
    return {reset,start,input,stopAudio,resume:()=>speak(true)};
  }
  root.ForestUI={create};
})(globalThis);

