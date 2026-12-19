'use strict';
(function(root) {
  const api=root.FishingGame, $=id=>document.getElementById(id);
  const el=(tag,cls,value)=>{const n=document.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  function create({count,setCount,onHome}) {
    let game=null, frame=0, paused=null, offset=0, cards=[], showedResult=false, audio, previous=[];
    const time=()=> (paused??performance.now())-offset;
    function unlock() {
      try {const Audio=root.AudioContext||root.webkitAudioContext;if(Audio){audio??=new Audio();void audio.resume().catch(()=>{});}} catch {}
    }
    function sound(kind) {
      try {
        if(audio?.state!=='running')return;
        const [from,to]=({bite:[510,330], hook:[430,660], catch:[690,1100]})[kind]||[450,540];
        const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
        o.type='sine';o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+.15);
        g.gain.setValueAtTime(.034,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);
        o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.23);
      } catch {}
    }
    function build() {
      cards=game.players.map((_,player)=>{
        const card=el('article','fish-player');
        const head=el('div','fish-player-head'),score=el('span','fish-score','⭐ 0'), round=el('span','fish-round','');
        head.append(el('strong','',(player+1)+'. játékos'),round,score);
        const lake=el('div','fish-lake'),line=el('div','fish-line'),bobber=el('span','fish-bobber'),ripples=el('span','fish-ripples');
        for(const node of [line,bobber,ripples])node.setAttribute('aria-hidden','true');
        const fish=el('span','fish-swimmer');fish.setAttribute('aria-hidden','true');
        const cue=el('div','fish-cue'),badge=el('span','fish-badge','…'),status=el('span','fish-hint','');
        status.setAttribute('aria-live','polite');cue.append(badge,status);
        const meter=el('div','fish-meter'),fill=el('span','fish-fill');meter.setAttribute('aria-hidden','true');meter.append(fill);
        lake.append(line,ripples,bobber,fish,cue,meter);
        const buttons=el('div','fish-buttons'),keys={};
        for(const [i,color] of [...api.colors,'red'].entries()) {
          const key=el('button','frog-key key-'+color);key.type='button';
          key.setAttribute('aria-label',(player+1)+'. játékos: '+api.labels[color]);
          key.append(el('span','frog-key-mark',api.marks[color]),el('small','',root.KidsBuzz.keyboard[player][i].toUpperCase()));
          key.onclick=()=>input({player,color});keys[color]=key;buttons.append(key);
        }
        const basket=el('div','fish-basket','🧺');basket.setAttribute('aria-label','A kifogott halak');
        card.append(head,lake,buttons,basket);
        return {card,score,round,lake,fish,badge,status,fill,keys,basket,signature:''};
      });
      $('fish-lanes').replaceChildren(...cards.map(c=>c.card));
      $('fish-lanes').dataset.players=String(cards.length);
    }
    function refresh(t) {
      if(t>=game.end) {
        if(showedResult)return;
        showedResult=true;
        const results=api.standings(game), first=results.filter(p=>p.rank===1);
        $('fish-result-title').textContent=cards.length===1?'Vége a horgászatnak!':first.length>1?'Döntetlen!':(first[0].player+1)+'. játékos nyert!';
        $('fish-results').replaceChildren(...results.map(p=>el('li','',p.rank+'. hely · '+(p.player+1)+'. játékos · '+p.score+' pont · '+p.fish+' hal')));
        $('fish-lanes').hidden=true;$('fish-finish').hidden=false;$('fish-replay').focus();
        return;
      }
      const sec=Math.max(1,Math.ceil((game.start-t)/1000));
      cards.forEach((c,i)=>{
        const p=game.players[i],{phase,round,attempt,target,left,limit}=api.view(game,i,t);
        const hint=attempt?.hint!=null&&t-attempt.hint<520;
        const signature=[phase,round,target,p.score,attempt?.step,hint,phase==='countdown'?sec:0].join(':');
        c.fill.style.transform='scaleX('+(left===undefined?0:left/limit)+')';
        if(c.signature===signature)return;
        c.signature=signature;c.lake.dataset.phase=phase;c.lake.dataset.target=target||'';
        if(phase==='bite'&&previous[i]!==attempt)sound('bite');
        if(phase==='bite')previous[i]=attempt;
        c.round.textContent=round===undefined?'':(round+1)+' / '+api.rounds;
        c.score.textContent='⭐ '+p.score;
        c.basket.textContent='🧺 '+p.catch.map(f=>f.icon).join(' ');
        c.fish.textContent=['reel','caught','lost'].includes(phase)?attempt.fish.icon:'';
        const copy={
          countdown:[String(sec),'Készülj!'],wait:['…',hint?'Még várj!':'Figyeld az úszót!'],
          bite:['🎣','Kapás! Piros Buzz!'],reel:[api.marks[target],hint?'Próbáld a jelzett gombot!':target?api.labels[target]+' · '+(attempt.step+1)+'/'+attempt.steps.length:''],
          caught:['+'+(attempt?.fish.points||0)+' ★','Kifogtad!'],lost:['🌊','Elúszott!'],
        };
        c.badge.textContent=copy[phase][0];c.status.textContent=copy[phase][1];
        for(const [color,key] of Object.entries(c.keys)){
          key.classList.toggle('fish-ready',color===target);
          key.disabled=!(phase==='bite'&&color==='red'||phase==='reel'&&color!=='red'||phase==='wait'&&color==='red');
        }
      });
    }
    function tick() {
      frame=0;
      if(!game||paused!==null)return;
      const t=time();refresh(t);
      if(t<game.end)frame=requestAnimationFrame(tick);
    }
    function stop() {
      if(frame)cancelAnimationFrame(frame);
      frame=0;game=null;paused=null;offset=0;
      if(audio?.state==='running')void audio.suspend().catch(()=>{});
    }
    function reset() {
      stop();$('fish-count').value=String(count());$('fish-intro').hidden=false;
      $('fish-play').hidden=true;$('fish-finish').hidden=true;$('fish-lanes').hidden=false;
    }
    function start() {
      if(game)return;
      unlock();showedResult=false;previous=[];
      game=api.create(count(),$('fish-mode').value,Math.random,time());
      build();$('fish-intro').hidden=true;$('fish-play').hidden=false;$('fish-finish').hidden=true;$('fish-lanes').hidden=false;
      $('fish-title').focus();tick();
    }
    function replay() {reset();start();}
    function input({player,color}) {
      if(!game){if(player===0&&color==='red')start();return;}
      if(paused!==null)return;
      const t=time();
      if(t>=game.end){if(t>=game.end+550&&player===0&&color==='red')replay();return;}
      const action=api.press(game,player,color,t);
      if(['hook','catch','step'].includes(action))sound(action);
      if(action)refresh(t);
    }
    function pause() {
      if(!game||paused!==null||showedResult)return;
      paused=performance.now();
      if(frame)cancelAnimationFrame(frame);frame=0;
      if(audio?.state==='running')void audio.suspend().catch(()=>{});
    }
    function resume() {
      if(!game||paused===null)return;
      offset+=performance.now()-paused;paused=null;unlock();tick();
    }
    $('fish-count').onchange=()=>setCount(Number($('fish-count').value));
    $('fish-home').onclick=onHome;$('fish-start').onclick=start;$('fish-replay').onclick=replay;
    reset();
    return {reset,stop,input,pause,resume};
  }
  root.FishingUI={create};
})(globalThis);
