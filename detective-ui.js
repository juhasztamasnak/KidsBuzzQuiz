'use strict';
(function(root){
  const $=id=>document.getElementById(id);
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  function visual(item,showLabel=false){
    const n=el('span','detective-tile'+(item.number?' detective-number':''));
    if(item.animal&&root.AnimalMedia?.[item.animal]?.image){
      const img=el('img');img.src=root.AnimalMedia[item.animal].image;img.alt=item.label;img.draggable=false;n.append(img);
    }else n.append(el('span','detective-icon',item.icon));
    if(showLabel&&!item.number&&item.label)n.append(el('span','detective-label',item.label));
    return n;
  }
  function create({count,onHome}){
    const api=root.AnimalDetectives,scene=$('detective-scene'),choices=$('detective-choices'),feedback=$('detective-feedback');
    let game=null,allowedAt=0,feedbackTimer=0;
    function stopAudio(){root.QuizNarration?.stop();clearTimeout(feedbackTimer);try{root.speechSynthesis?.cancel();}catch{}}
    function speak(report=false){
      if(!game||!['study','question'].includes(game.phase))return;
      $('detective-audio-note').hidden=true;
      if(root.QuizNarration){root.QuizNarration.play(root.QuizNarration.parts(game.rounds[game.index],game.phase),{onMissing:()=>{$('detective-audio-note').hidden=false;}});return;}
      try{
        const synth=root.speechSynthesis,voice=synth?.getVoices().find(v=>/^hu(?:[-_]|$)/i.test(v.lang));
        if(!voice){if(report)$('detective-audio-note').hidden=false;return;}
        synth.cancel();const r=game.rounds[game.index],u=new SpeechSynthesisUtterance(game.phase==='study'?r.studyPrompt:r.prompt);
        u.voice=voice;u.lang='hu-HU';u.rate=.88;u.volume=root.KidsAudio?.get('narration')??1;synth.speak(u);
      }catch{if(report)$('detective-audio-note').hidden=false;}
    }
    function reset(){
      stopAudio();game=null;allowedAt=0;$('detective-intro').hidden=false;$('detective-play').hidden=true;$('detective-finish').hidden=true;
    }
    function start(mode='full'){if(game)return;game=api.newGame(count(),Math.random,mode);render();speak();}
    function players(){
      $('detective-players').replaceChildren(...game.stars.map((n,i)=>el('span','detective-player'+(game.solved[i]?' solved':''),(i+1)+'. játékos · ★ '+n+(game.solved[i]?' ✓':''))));
    }
    function sceneRender(r){
      scene.replaceChildren();scene.className='detective-scene type-'+r.type;
      if(game.phase==='study'||r.display?.length){
        const row=el('div','detective-evidence');
        (game.phase==='study'?r.study:r.display).forEach((item,i)=>{
          const tile=visual(item,game.phase==='study');
          if(r.type==='memory'){tile.prepend(el('span','detective-index',String(i+1)));if(game.phase!=='study'&&i===r.focus)tile.classList.add('target');}
          row.append(tile);
        });
        scene.append(row);
      }else if(r.type==='subtract'){
        const board=el('div','detective-subtract-board');
        const legend=el('div','detective-subtract-legend');
        legend.append(el('span','detective-total',r.total+' állat együtt'),el('span','detective-departure','✕ '+r.leaving+' hazamegy'));
        const row=el('div','detective-subtract-row');
        row.setAttribute('aria-label',r.total+' állat, közülük '+r.leaving+' hazamegy');
        for(let i=0;i<r.total;i++){
          const tile=visual(r.animal);
          if(i>=r.remaining){
            tile.classList.add('departing');
            const cross=el('span','detective-cross','✕');cross.setAttribute('aria-hidden','true');tile.append(cross);
            tile.setAttribute('aria-label',r.animal.label+' – hazamegy');
          }
          row.append(tile);
        }
        board.append(legend,row,el('div','detective-subtract-question','Hányan maradnak?'));
        scene.append(board);
      }else if(r.groups){
        const row=el('div','detective-groups');
        r.groups.forEach((amount,i)=>{
          if(i)row.append(el('span','detective-operator','+'));
          const group=el('div','detective-group');
          for(let j=0;j<amount;j++)group.append(visual(r.animal));
          row.append(group);
        });
        scene.append(row);
      }else scene.append(el('span','detective-question','🔍'));
    }
    function render(){
      const finished=game.phase==='finished';
      $('detective-intro').hidden=true;$('detective-play').hidden=finished;$('detective-finish').hidden=!finished;
      if(finished){stopAudio();$('detective-results').replaceChildren(...game.stars.map((n,i)=>el('p','',(i+1)+'. játékos: '+n+'/'+game.rounds.length+' csillag ★')));$('detective-replay').focus();return;}
      const r=game.rounds[game.index],study=game.phase==='study';
      $('detective-progress').replaceChildren(...game.rounds.map((_,i)=>el('span','detective-step'+(i===game.index?' active':i<game.index?' done':''),i<game.index?'✓':String(i+1))));
      $('detective-title-task').textContent=r.title;
      $('detective-prompt').textContent=study?r.studyPrompt:r.prompt;
      $('detective-audio-note').hidden=true;
      feedback.textContent=study?'Ha készen álltok, jöhet a piros Buzz!':'';
      $('detective-next').hidden=!study;$('detective-next').textContent=study?'🔴 Készen állunk!':'🔴 Következő ügy';
      $('detective-speak').disabled=false;
      sceneRender(r);players();choices.hidden=study;choices.replaceChildren();
      if(!study)r.choices.forEach((item,i)=>{
        const color=api.colors[i],b=el('button','detective-choice '+color);b.type='button';b.dataset.color=color;
        b.setAttribute('aria-label',item.label+' – '+api.names[color]+' gomb');b.append(visual(item,true),el('span','detective-color',api.names[color]));
        b.onclick=()=>{const p=game.solved.findIndex(x=>!x);if(p>=0)choose(p,color);};choices.append(b);
      });
    }
    function go(){
      if(!game||performance.now()<allowedAt)return;
      if(game.phase==='study')game=api.reveal(game);else if(game.phase==='celebrate')game=api.next(game);else return;
      stopAudio();render();speak();
    }
    function choose(player,color){
      if(!game)return;
      const before=game;game=api.answer(game,player,color);if(before===game)return;
      players();clearTimeout(feedbackTimer);
      const b=[...choices.children].find(x=>x.dataset.color===color);
      for(const c of choices.children)c.classList.remove('try-again','found');
      if(game.phase==='celebrate'){
        root.KidsSoundscape?.effect('success');stopAudio();b.classList.add('found');for(const c of choices.children)c.disabled=true;
        const solved=game.rounds[game.index].choices.find(x=>x.id===game.rounds[game.index].correct);
        const reward=el('div','detective-reward');reward.append(el('span','','⭐'),visual(solved,true),el('span','','⭐'));
        if(game.rounds[game.index].type==='subtract'){
          const r=game.rounds[game.index],board=el('div','detective-subtract-board solved');
          const row=el('div','detective-subtract-row');
          for(let i=0;i<r.remaining;i++)row.append(visual(r.animal));
          board.append(row,el('div','detective-subtract-equation',r.total+' − '+r.leaving+' = '+r.remaining+' ⭐'));
          scene.replaceChildren(board);
        }else scene.replaceChildren(reward);
        feedback.textContent='Ügy megoldva! Mindenki kapott egy csillagot.';
        $('detective-next').hidden=false;$('detective-speak').disabled=true;allowedAt=performance.now()+500;root.QuizNarration?.feedback?.('praise',game.stars.length);
      }else{
        b.classList.add(game.last.hit?'found':'try-again');
        if(!game.last.hit)root.QuizNarration?.feedback?.('retry',game.stars.length);
        feedback.textContent=(player+1)+'. játékos: '+(game.last.hit?'Megvan a nyom! ★':'Nézd meg még egyszer! Próbáld újra.');
        feedbackTimer=setTimeout(()=>b.classList.remove('found','try-again'),550);
      }
    }
    function input({player,color}){
      if(!game){if(player===0&&color==='red')start();else if(player===0&&color==='blue')start('short');else if(player===0&&color==='green')start('theme');return;}
      if(color!=='red'){choose(player,color);return;}
      if(game.phase==='study'||game.phase==='celebrate')go();
      else if(game.phase==='question')speak(true);
      else if(game.phase==='finished'&&player===0)reset();
    }
    $('detective-start').onclick=()=>start();$('detective-short').onclick=()=>start('short');$('detective-theme').onclick=()=>start('theme');$('detective-home').onclick=onHome;$('detective-replay').onclick=reset;
    $('detective-speak').onclick=()=>speak(true);$('detective-next').onclick=go;
    reset();return {reset,start,input,stopAudio,resume:()=>speak(true)};
  }
  root.DetectiveUI={create};
})(globalThis);

