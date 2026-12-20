'use strict';
(function(root){
  const $=id=>document.getElementById(id);
  const el=(tag,cls,value)=>{const n=document.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  function create({count,setCount,onHome}){
    const api=root.NumberGuess;
    let game=null,allowedAt=0;
    const names=['Kék','Narancs','Zöld','Sárga'],symbols=['●','◆','▲','■'];
    function reset(){
      game=null;allowedAt=0;$('number-count').value=String(count());
      $('number-intro').hidden=false;$('number-play').hidden=true;$('number-finish').hidden=true;
    }
    function start(){
      if(game)return;
      root.QuizNarration?.stop();
      const n=Number($('number-count').value);setCount(n);
      game=api.newGame(n,$('number-mode').value);render();
    }
    function players(){
      $('number-players').replaceChildren(...game.guesses.map((g,i)=>{
        const card=el('div','number-player'+(g!==null?' locked':''));
        card.append(el('strong','',(i+1)+'. játékos'),el('span','number-score','★ '+game.scores[i]));
        card.append(el('span','number-player-state',game.phase==='reveal'?'Tipp: '+g+' · +'+game.award[i]+' ★':g===null?'Válassz!':'✓ Kész'));
        return card;
      }));
    }
    function gems(round,reveal){
      const board=$('number-gems');board.className='number-gems'+(reveal?' counted':'');
      const items=round.layout.map((pos,i)=>{
        const gem=el('span','number-gem gem-'+(i%4),reveal?String(i+1):'');
        gem.style.gridColumn=String((reveal?i:pos)%10+1);
        gem.style.gridRow=String(Math.floor((reveal?i:pos)/10)+1);
        gem.style.animationDelay=(i%10)*25+'ms';
        return gem;
      });
      board.replaceChildren(...items);
      board.setAttribute('aria-label',reveal?round.correct+' drágakő':'Becsüld meg a látható drágakövek számát');
    }
    function render(){
      const finished=game.phase==='finished';
      $('number-intro').hidden=true;$('number-play').hidden=finished;$('number-finish').hidden=!finished;
      if(finished){
        const winners=api.winners(game);
        $('number-winner').textContent=game.scores.length===1?'Ügyes kincsvadász!':winners.length===1?(winners[0]+1)+'. játékos nyert!':'Döntetlen!';
        $('number-results').replaceChildren(...game.scores.map((score,i)=>el('p','number-player'+(winners.includes(i)?' locked':''),(i+1)+'. játékos · '+score+' / '+(game.rounds.length*2)+' ★')));
        $('number-replay').focus();return;
      }
      const round=game.rounds[game.index],reveal=game.phase==='reveal';
      $('number-progress').textContent=(game.index+1)+' / '+game.rounds.length;
      $('number-prompt').textContent=reveal?'Pontosan '+round.correct+' drágakő!':'Hány drágakövet találtál?';
      $('number-next').hidden=!reveal;
      $('number-status').textContent=reveal?'Számold meg a rendezett kincseket!':'Válassz egy színes számot! A tipp titkos.';
      gems(round,reveal);players();
      $('number-choices').replaceChildren(...round.choices.map((value,i)=>{
        const b=el('button','number-choice '+api.colors[i]+(reveal&&value===round.correct?' correct':''));
        b.type='button';b.disabled=reveal;b.setAttribute('aria-label',names[i]+': '+value);
        b.append(el('span','number-choice-symbol',symbols[i]),el('strong','',String(value)),el('small','',names[i]));
        b.onclick=()=>{const p=game.guesses.indexOf(null);if(p>=0)choose(p,api.colors[i]);};
        return b;
      }));
    }
    function choose(player,color){
      const before=game;game=api.answer(game,player,color);
      if(game===before)return;
      if(game.phase==='reveal'){root.KidsSoundscape?.effect('number');root.KidsMotion?.hit();allowedAt=performance.now()+600;render();}
      else players();
    }
    function next(){
      if(!game||game.phase!=='reveal'||performance.now()<allowedAt)return;
      game=api.next(game);render();
    }
    function input({player,color}){
      if(!game){if(player===0&&color==='red')start();return;}
      if(color==='red'){
        if(game.phase==='finished'&&player===0){reset();start();}
        else if(game.phase==='reveal'&&player===0)next();
      }else if(game.phase==='guess')choose(player,color);
    }
    $('number-start').onclick=start;$('number-home').onclick=onHome;$('number-next').onclick=next;
    $('number-replay').onclick=()=>{reset();start();};
    reset();return {reset,start,input};
  }
  root.NumberUI={create};
})(globalThis);
