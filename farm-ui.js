'use strict';
(function(root){
  const $=id=>document.getElementById(id);
  const animal=id=>AnimalFriends.animals.find(a=>a.id===id);
  const image=(id,cls='')=>{
    const img=document.createElement('img');img.src=AnimalMedia[id].image;img.alt=animal(id).name;img.className=cls;img.draggable=false;return img;
  };
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  function create({count,onHome}){
    let game=null,audio=null,detachAudio=null,audioToken=0,advanceAt=0,feedbackTimer=0;
    const stage=$('farm-stage'),scene=$('farm-scene'),choices=$('farm-choices');
    if(root.FarmBackdrop)stage.style.backgroundImage='url("'+root.FarmBackdrop+'")';
    function stopAudio(){
      audioToken++;root.QuizNarration?.stop();
      if(audio){audio.pause();audio=null;}detachAudio?.();detachAudio=null;
      try{root.speechSynthesis?.cancel();}catch{}
    }
    function clearAudioNotice(){
      $('farm-audio-status').hidden=true;$('farm-audio-status').textContent='';
    }
    function notice(message){
      $('farm-audio-status').hidden=false;$('farm-audio-status').textContent=message;
    }
    function playSound(id){
      stopAudio();clearAudioNotice();const token=audioToken;
      const fail=()=>{if(token===audioToken)notice('A hang nem indult el – kattints a hangszóróra!');};
      try{
        audio=new Audio(AnimalMedia[id].sound);detachAudio=root.KidsAudio?.attach(audio,'game');if(!detachAudio)audio.volume=.65;
        audio.addEventListener('error',fail,{once:true});const result=audio.play();result?.catch?.(fail);
      }catch{fail();}
    }
    function speak(text,report=false){
      stopAudio();clearAudioNotice();
      try{
        const synth=root.speechSynthesis;
        const voice=synth?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));
        if(!voice){if(report)notice('Magyar felolvasóhang nincs telepítve. Az állathangok ettől még működnek.');return;}
        const u=new SpeechSynthesisUtterance(text);u.lang='hu-HU';u.voice=voice;u.rate=.88;u.pitch=1.1;u.volume=root.KidsAudio?.get('narration')??.85;synth.speak(u);
      }catch{if(report)notice('A felolvasás nem érhető el.');}
    }
    function playPrompt(report=false){
      if(!game||game.phase!=='question')return;
      const r=game.rounds[game.index];
      if(root.QuizNarration){
        stopAudio();clearAudioNotice();
        const parts=root.QuizNarration.parts(r);
        if(r.type==='sound'||r.type==='egg')parts.splice(1,0,{src:AnimalMedia[r.animal].sound,channel:'game'});
        root.QuizNarration.play(parts,{onMissing:()=>notice('A hang nem indult el – kattints a hangszóróra!')});
      }else if(r.type==='sound'||r.type==='egg')playSound(r.animal);
      else speak(r.prompt,report);
    }
    function reset(){
      stopAudio();clearTimeout(feedbackTimer);game=null;advanceAt=0;clearAudioNotice();
      $('farm-intro').hidden=false;$('farm-play').hidden=true;$('farm-finish').hidden=true;
      $('farm-welcome-animals').replaceChildren(...['dog','pig','sheep','cat'].map(id=>image(id)));
    }
    function start(mode='full'){
      stopAudio();game=AnimalFriends.newGame(count(),Math.random,mode);advanceAt=0;renderRound();playPrompt();
    }
    function renderProgress(){
      const el=$('farm-progress');el.replaceChildren();
      const icons={sound:'🚪',feed:'🍎',train:'🚂',egg:'🥚',home:'🏠',wash:'🫧',recognize:'🐾',count:'🔢',size:'🐘',object:'🎒'};
      game.rounds.forEach((r,i)=>{
        const dot=make('span','farm-progress-dot'+(i<game.index?' done':i===game.index?' current':''),i<game.index?'⭐':icons[r.type]);
        dot.title=r.title;dot.setAttribute('aria-label',r.title);el.append(dot);
      });
    }
    function renderPlayers(){
      const el=$('farm-players');el.replaceChildren();
      game.stars.forEach((stars,i)=>{
        const chip=make('span','farm-player'+(game.correct[i]?' solved':''),(game.correct[i]?'😊':'🐾')+' '+(i+1)+'.  ⭐ '+stars);
        chip.setAttribute('aria-label',(i+1)+'. játékos, '+stars+' csillag'+(game.correct[i]?', kész':''));el.append(chip);
      });
    }
    function hero(id){
      const h=make('div','farm-hero');h.append(make('div','farm-halo'),image(id,'farm-animal'));return h;
    }
    function renderScene(r){
      scene.className='farm-scene scene-'+r.type;scene.replaceChildren();
      if(r.type==='sound'){
        const sign=make('div','farm-listen-sign');
        sign.append(make('span','farm-note note-one','♪'),make('span','farm-note note-two','♫'),make('div','farm-listen-icon','👂'));
        scene.append(sign);return;
      }
      if(r.type==='egg'){
        const nest=make('div','farm-nest');
        nest.append(make('div','farm-nest-twigs'),make('div','farm-egg'),image(r.animal,'farm-hatchling'));
        scene.append(nest);return;
      }
      if(r.type==='count'){
        const row=make('div','farm-count-row');for(let i=0;i<r.quantity;i++)row.append(image(r.animal));scene.append(row);return;
      }
      if(!r.animal){scene.append(make('div','farm-extra-clue',r.clue));return;}
      const h=hero(r.animal);scene.append(h);
      if(r.type==='feed'){
        h.append(make('span','farm-hunger','♥'));
        scene.append(make('div','farm-bowl','🥣'));
      }else if(r.type==='train'){
        h.append(make('span','farm-scarf wagon-'+r.correct));
        scene.append(make('div','farm-train-engine','🚂'));
      }else if(r.type==='home'){
        scene.append(make('div','farm-home-thought','🏡'));
      }else if(r.type==='wash'){
        scene.classList.add('wash-step-'+r.step);
        const tub=make('div','farm-tub');h.append(tub);
        const effects=make('div','farm-wash-effects');
        effects.append(make('span','farm-dirt dirt-one'),make('span','farm-dirt dirt-two'),make('span','farm-dirt dirt-three'),make('span','farm-drop drop-one','💧'),make('span','farm-drop drop-two','💧'),make('span','farm-bubble bubble-one'),make('span','farm-bubble bubble-two'),make('span','farm-bubble bubble-three'),make('span','farm-shine','✨'));
        h.append(effects);
        const cue=make('div','farm-wash-cue',['💦','🫧','☀️','✨'][r.step]);scene.append(cue);
      }
    }
    function makeChoice(r,option,index){
      const color=AnimalFriends.colors[index],b=make('button','farm-choice choice-'+color+' choice-type-'+r.type);
      b.type='button';b.dataset.color=color;b.dataset.id=option.id;
      b.setAttribute('aria-label',option.label+' – '+AnimalFriends.colorNames[color]);
      if(r.type==='sound'){
        const door=make('div','farm-door-frame'),panel=make('div','farm-door-panel');
        door.append(image(option.animal,'farm-door-reveal'));
        panel.append(make('span','farm-door-cross'),image(option.animal,'farm-door-badge'),make('span','farm-door-knob'));
        door.append(panel);b.append(door);
      }else if(r.type==='train'){
        const wagon=make('div','farm-wagon');wagon.append(make('span','farm-wagon-bed'),make('span','farm-wheel wheel-one'),make('span','farm-wheel wheel-two'));
        b.append(wagon);
      }else if(option.dots){
        const dots=make('span','farm-count-dots');for(let i=0;i<option.dots;i++)dots.append(make('i'));b.append(dots);
      }else if(r.type==='home'&&['kennel','barn','sty'].includes(option.id)){
        const prop=make('span','farm-home-picture home-'+option.id);prop.append(make('span','farm-home-building'),make('span','farm-home-detail',({kennel:'🦴',barn:'🌾',sty:'💧'})[option.id]));b.append(prop,make('span','farm-prop-label',option.label));
      }else if(option.animal){
        b.append(image(option.animal,'farm-option-animal'));
      }else{
        b.append(make('span','farm-prop',option.icon));
        if(r.type==='wash'||r.type==='home')b.append(make('span','farm-prop-label',option.label));
      }
      b.append(make('span','farm-color-dot'));
      b.addEventListener('click',()=>{if(!game||game.phase!=='question')return;const p=game.correct.findIndex(c=>!c);if(p>=0)choose(p,color);});
      return b;
    }
    function renderRound(){
      $('farm-intro').hidden=true;$('farm-play').hidden=game.phase==='finished';$('farm-finish').hidden=game.phase!=='finished';
      if(game.phase==='finished'){
        stopAudio();$('farm-final-stars').replaceChildren(...game.stars.map((n,i)=>make('p','',(i+1)+'. játékos · '+'⭐'.repeat(n))));$('farm-replay').focus();return;
      }
      const r=game.rounds[game.index];clearAudioNotice();renderProgress();renderScene(r);
      $('farm-task-title').textContent=r.title;$('farm-prompt').textContent=r.prompt;
      choices.replaceChildren(...r.choices.map((o,i)=>makeChoice(r,o,i)));
      choices.className='farm-choices choices-'+r.type;
      $('farm-feedback').textContent='';$('farm-next').hidden=true;$('farm-speak').disabled=false;
      renderPlayers();
    }
    function launchEffect(r,b){
      const so=scene.getBoundingClientRect(),bo=b.getBoundingClientRect();
      let el;
      if(r.type==='feed'){
        const correct=r.choices.find(o=>o.id===r.correct);el=make('span','farm-flying-prop',correct.icon);
      }else if(r.type==='train'||r.type==='home'){
        el=image(r.animal,'farm-flying-animal');
      }else if(r.type==='wash'){
        el=make('span','farm-flying-prop',r.choices.find(o=>o.id===r.correct).icon);
      }else return;
      scene.append(el);
      const target=scene.querySelector('.farm-hero')?.getBoundingClientRect()??so;
      const dx=bo.left+bo.width/2-(target.left+target.width/2),dy=bo.top+bo.height/2-(target.top+target.height/2);
      el.style.left=(target.left+target.width/2-so.left)+'px';el.style.top=(target.top+target.height/2-so.top)+'px';
      const arrive=()=>{el.remove();if(!b.isConnected)return;if(r.type==='train')b.append(image(r.animal,'farm-wagon-passenger'));if(r.type==='home')b.append(image(r.animal,'farm-home-arrival'));};
      if(!el.animate||root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){arrive();return;}
      const toward=r.type==='train'||r.type==='home';
      const first=toward?'translate(-50%,-50%) scale(1)':'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.8)';
      const last=toward?'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.7)':'translate(-50%,-50%) scale(.6)';
      const animation=el.animate([{transform:first,opacity:1},{transform:last,opacity:1}],{duration:650,easing:'ease-in-out',fill:'forwards'});
      animation.onfinish=arrive;
    }
    function feedbackSound(good){
      if(good&&root.KidsSoundscape?.effect('success'))return;
      // A soft original two-note reward; optional when the browser permits playback.
      if(!good)return;
      try{
        const C=root.AudioContext||root.webkitAudioContext;if(!C)return;
        const ctx=new C();if(ctx.state!=='running'){void ctx.close().catch(()=>{});return;}
        const gain=ctx.createGain();if(root.KidsAudio)root.KidsAudio.envelope(gain.gain,.14,ctx.currentTime,.38);else{gain.gain.setValueAtTime(.055,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.38);}gain.connect(ctx.destination);
        [523.25,783.99].forEach((f,i)=>{const o=ctx.createOscillator();o.type='sine';o.frequency.value=f;o.connect(gain);o.start(ctx.currentTime+i*.12);o.stop(ctx.currentTime+.28+i*.1);});
        setTimeout(()=>void ctx.close().catch(()=>{}),450);
      }catch{}
    }
    function celebrate(r,b){
      stopAudio();clearAudioNotice();scene.classList.add('farm-solved');b.classList.add('farm-win','farm-pressed');launchEffect(r,b);
      const stars=make('div','farm-starburst','⭐ ✨ ⭐');scene.append(stars);
      for(const button of choices.children)button.disabled=true;
      $('farm-feedback').textContent='Hurrá! ⭐';$('farm-next').hidden=false;$('farm-speak').disabled=true;
      advanceAt=performance.now()+750;
      root.QuizNarration?.feedback?.('praise',game.stars.length);
    }
    function choose(player,color){
      if(!game||game.phase!=='question')return;
      const prev=game;game=AnimalFriends.answer(game,player,color);
      if(prev===game)return;
      const r=game.rounds[game.index],b=Array.from(choices.children).find(el=>el.dataset.color===color);
      if(!b)return;
      const good=game.feedback[player]==='good';renderPlayers();
      b.classList.remove('farm-wrong','farm-pressed');void b.offsetWidth;b.classList.add(good?'farm-pressed':'farm-wrong');
      if(game.phase==='celebrate'){celebrate(r,b);return;}
      clearTimeout(feedbackTimer);
      $('farm-feedback').textContent=good?'Ügyes vagy! ⭐':'Próbáld meg újra! 🙂';
      if(!good)root.QuizNarration?.feedback?.('retry',game.stars.length);
      else feedbackSound(true);
      feedbackTimer=setTimeout(()=>{if(b.isConnected)b.classList.remove('farm-wrong','farm-pressed');},600);
    }
    function advance(){
      if(!game||game.phase!=='celebrate'||performance.now()<advanceAt)return;
      stopAudio();clearTimeout(feedbackTimer);game=AnimalFriends.next(game);renderRound();playPrompt();
    }
    function input({player,color}){
      if(!game){if(player===0&&color==='red')start();else if(player===0&&color==='blue')start('short');else if(player===0&&color==='green')start('theme');return;}
      if(color==='red'){
        if(game.phase==='celebrate')advance();
        else if(game.phase==='finished'&&player===0)reset();
        else if(game.phase==='question')playPrompt(true);
      }else choose(player,color);
    }
    $('farm-start').addEventListener('click',()=>start());
    $('farm-short').addEventListener('click',()=>start('short'));
    $('farm-theme').addEventListener('click',()=>start('theme'));
    $('farm-next').addEventListener('click',advance);
    $('farm-speak').addEventListener('click',()=>playPrompt(true));
    $('farm-replay').addEventListener('click',reset);
    $('animal-home').addEventListener('click',onHome);
    reset();
    return {reset,start,input,stopAudio,resume:()=>playPrompt(true)};
  }
  root.FarmUI={create};
})(globalThis);
