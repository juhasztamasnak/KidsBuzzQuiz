'use strict';
(function(root){
  const api=root.MeteorGame,$=id=>document.getElementById(id);
  const paint={blue:'#46a9ff',orange:'#ff9d42',green:'#73ed69',yellow:'#ffe45e',red:'#ff547b'};
  const ships=['#70d9ff','#ffac67','#a3f77e','#d1a1ff'];
  const el=(tag,cls,value)=>{const n=document.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  function create({count,setCount,onHome}){
    const canvas=$('meteor-canvas'),ctx=canvas.getContext('2d'),controls=$('meteor-controls');
    let game=null,frame=0,pauseAt=null,pausedTime=0,finishedAt=null,signature='',audio=null;
    const now=()=> (pauseAt??performance.now())-pausedTime;
    const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function circle(x,y,r,fill,stroke,width=2){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
    function path(points,fill,stroke,width=2){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
    function label(value,x,y,size,color='#fff'){ctx.font='800 '+size+'px Segoe UI,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(value,x,y);}
    function spaceship(x,y,s,i,t){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      const flame=reduced()?10:14+5*Math.sin(t/55+i);
      path([[-9,19],[0,29+flame],[9,19]],'#ffac47');path([[-5,20],[0,27+flame*.55],[5,20]],'#fff9ad');
      path([[-12,-5],[-29,17],[-12,14],[0,23],[12,14],[29,17],[12,-5]],ships[i],'#c4f4ff');
      ctx.beginPath();ctx.moveTo(0,-37);ctx.quadraticCurveTo(23,-15,12,17);ctx.lineTo(-12,17);ctx.quadraticCurveTo(-23,-15,0,-37);ctx.closePath();ctx.fillStyle='#f0f7ff';ctx.fill();ctx.strokeStyle=ships[i];ctx.lineWidth=3;ctx.stroke();
      circle(0,-7,8,'#275686','#65d8ff',2);circle(-2,-10,2.4,'#e1fbff');label(String(i+1),0,11,12,'#273b60');ctx.restore();
    }
    function target(x,y,r,color,t){
      const c=paint[color];circle(x,y,r+5,'#121c3b',c,4);circle(x,y,r+11,null,c+'66',2);
      if(color==='red'){
        const points=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.42:r*.86;return [x+Math.cos(a)*d,y+Math.sin(a)*d];});path(points,'#ffec8a','#fff',2);
      }else{
        const points=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,d=r*(.72+(i*7%5)*.045);return [x+Math.cos(a)*d,y+Math.sin(a)*d];});
        path(points,c,'#fff9e0');circle(x-r*.35,y-r*.27,r*.17,'#16244c55');circle(x+r*.36,y+r*.24,r*.23,'#16244c55');
        label(api.marks[color],x,y,r*.9,'#12203f');
      }
    }
    function draw(t){
      const {width:w,height:h}=canvas.getBoundingClientRect();if(!w||!h)return;
      const dpr=Math.min(root.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
      if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#100d36');g.addColorStop(.48,'#29205f');g.addColorStop(1,'#101c3d');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      const motion=reduced()?0:t/65;
      for(let j=0;j<110;j++){const x=((j*173.7+17)%997)/997*w,y=((j*97.3+motion*(1+j%3))%577)/577*h;circle(x,y,1+j%3*.65,j%7===0?'#b9b5ff':'#e0f3ff88');}
      // Distant ringed planet, behind the play area.
      const pr=Math.min(w*.09,h*.16);circle(w*.84,h*.18,pr,'#6d4eaa55','#ab81df55');
      ctx.save();ctx.translate(w*.84,h*.18);ctx.rotate(-.27);ctx.beginPath();ctx.ellipse(0,0,pr*1.65,pr*.35,0,0,Math.PI*2);ctx.strokeStyle='#e3b1ff66';ctx.lineWidth=4;ctx.stroke();ctx.restore();
      const n=game.players.length,lane=w/n,sy=h*.83,s=Math.min(lane/95,h/180,1.9),r=Math.min(lane*.19,h*.095,49);
      for(let i=0;i<n;i++){
        const x=lane*(i+.5),p=game.players[i],wave=api.wave(game,t,i);
        if(i){ctx.fillStyle='#b8c5ff30';ctx.fillRect(i*lane,0,2,h);}
        label((i+1)+'.',x,h*.065,Math.min(24,lane*.12),ships[i]);
        const yFor=progress=>h*.19+progress*(sy-42*s-h*.19);
        const action=p.action,age=action?t-action.at:Infinity;
        if(wave?.active&&!p.hits[wave.index])target(x,yFor(wave.progress),r,wave.color,t);
        if(action?.kind==='hit'&&age<500){
          const y=yFor(action.progress),c=paint[action.color];ctx.save();ctx.globalAlpha=1-age/500;
          ctx.beginPath();ctx.moveTo(x,sy-35*s);ctx.lineTo(x,y);ctx.strokeStyle=c;ctx.lineWidth=8*s;ctx.stroke();
          for(let j=0;j<10;j++){const a=j*Math.PI/5,d=r*(.4+age/260);circle(x+Math.cos(a)*d,y+Math.sin(a)*d,3*s,c);}
          label(action.color==='red'?'+2 ★':'+1',x,y-r*.8-age*.04,Math.min(36,lane*.18),'#fff4a8');ctx.restore();
        }else if(action?.kind==='retry'&&age<api.RETRY)label('↻',x,sy-57*s,26,'#fff4a8');
        else if(wave&&!wave.active&&!p.hits[wave.index])label('Következő!',x,sy-58*s,Math.min(20,lane*.12),'#d0d5ff');
        spaceship(x,sy,s,i,t);
      }
    }
    function refresh(t){
      const state=api.phase(game,t),waves=game.players.map((_,i)=>api.wave(game,t,i)),sec=Math.max(1,Math.ceil((game.start-t)/1000));
      const key=[state,sec,...game.players.map((p,i)=>{const w=waves[i];return [w?.index,w?.color,w?.active,p.score,p.readyAt<=t,p.hits[w?.index]].join(':');})].join('|');if(key===signature)return;signature=key;
      $('meteor-countdown').hidden=state!=='countdown';$('meteor-countdown').textContent=String(sec);
      $('meteor-status').textContent=state==='countdown'?'Felkészülés az indításra!':state==='finished'?'Küldetés teljesítve!':'Figyeld a saját űrhajód előtt érkező meteorokat!';
      game.players.forEach((p,i)=>{const card=controls.children[i],indicator=card.querySelector('.meteor-target'),w=waves[i];
        const active=state==='playing'&&w?.active&&!p.hits[w.index];
        card.querySelector('.meteor-score').textContent='★ '+p.score;
        const done=t>=game.start+p.targets.at(-1).at+game.interval;
        card.querySelector('.frog-steps').textContent=(done?api.ROUNDS:w?w.index+1:0)+'/'+api.ROUNDS;
        indicator.className='meteor-target'+(active?' target-'+w.color:'');indicator.textContent=active?api.marks[w.color]+' '+api.names[w.color]:done?'Célba ért!':p.hits[w?.index]?'Ügyes!':state==='countdown'||!w?'Készülj!':'Következő…';
        for(const b of card.querySelectorAll('button'))b.disabled=!active||t<p.readyAt;
      });
      if(state==='finished'){
        finishedAt??=t;const results=api.standings(game),winners=results.filter(p=>p.rank===1);
        $('meteor-result-title').textContent=game.players.length===1?'Szép repülés!':winners.length>1?'Döntetlen!':(winners[0].player+1)+'. játékos nyert!';
        $('meteor-results').replaceChildren(...results.map(p=>el('li',p.rank===1?'winner':'',`${p.rank}. hely · ${p.player+1}. játékos · ${p.score} pont (${p.meteors} meteor, ${p.stars} csillag)`)));
        $('meteor-finish').hidden=false;
      }
    }
    function tick(){frame=0;if(!game)return;const t=now();draw(t);refresh(t);if(pauseAt===null&&api.phase(game,t)!=='finished')frame=requestAnimationFrame(tick);}
    function sound(color){root.KidsMotion?.hit();if(root.KidsSoundscape?.effect(color==='red'?'meteor-star':'meteor'))return;try{if(!audio||audio.state!=='running')return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.setValueAtTime(color==='red'?660:420,t);o.frequency.exponentialRampToValueAtTime(color==='red'?1100:810,t+.13);if(root.KidsAudio)root.KidsAudio.envelope(g.gain,.10,t,.18);else{g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);}o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.2);}catch{}}
    function unlock(){try{const Audio=root.AudioContext||root.webkitAudioContext;if(Audio){audio??=new Audio();void audio.resume().catch(()=>{});}}catch{}}
    function build(){controls.replaceChildren();controls.style.setProperty('--frog-count',game.players.length);
      game.players.forEach((p,i)=>{const card=el('article','frog-player meteor-player');card.style.setProperty('--frog-player',ships[i]);
        const head=el('div','frog-player-heading');head.append(el('strong','',(i+1)+'. játékos'),el('span','frog-steps','0/'+api.ROUNDS),el('span','meteor-score','★ 0'));
        const buttons=el('div','frog-buttons');[...api.colors,'red'].forEach((color,k)=>{const b=el('button','frog-key key-'+color);b.type='button';b.setAttribute('aria-label',(i+1)+'. játékos, '+api.names[color]);b.append(el('span','frog-key-mark',api.marks[color]),el('small','',root.KidsBuzz.keyboard[i][k].toUpperCase()));b.onclick=()=>input({player:i,color});buttons.append(b);});
        card.append(head,el('div','meteor-target','Készülj!'),buttons);controls.append(card);
      });}
    function start(){if(game)return;root.QuizNarration?.stop();unlock();pausedTime=0;pauseAt=null;signature='';finishedAt=null;game=api.create(count(),$('meteor-mode').value,Math.random,now());build();$('meteor-intro').hidden=true;$('meteor-play').hidden=false;$('meteor-finish').hidden=true;tick();}
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;game=null;pauseAt=null;if(audio?.state==='running')void audio.suspend().catch(()=>{});}
    function reset(){stop();$('meteor-count').value=String(count());$('meteor-intro').hidden=false;$('meteor-play').hidden=true;$('meteor-finish').hidden=true;}
    function input({player,color}){if(!game){if(player===0&&color==='red')start();return;}if(pauseAt!==null)return;const t=now();if(api.phase(game,t)==='finished'){if(player===0&&color==='red'&&finishedAt!==null&&t-finishedAt>=650)reset();return;}const updated=api.press(game,player,color,t);if(updated!==game){game=updated;if(game.players[player].action.kind==='hit')sound(color);refresh(t);}}
    function pause(){if(game&&pauseAt===null){pauseAt=performance.now();if(frame)cancelAnimationFrame(frame);frame=0;if(audio?.state==='running')void audio.suspend().catch(()=>{});}}
    function resume(){if(game&&pauseAt!==null){pausedTime+=performance.now()-pauseAt;pauseAt=null;unlock();tick();}}
    $('meteor-count').onchange=()=>setCount(Number($('meteor-count').value));$('meteor-start').onclick=start;$('meteor-home').onclick=onHome;$('meteor-replay').onclick=reset;
    reset();return {reset,start,stop,input,pause,resume};
  }
  root.MeteorUI={create};
})(globalThis);
