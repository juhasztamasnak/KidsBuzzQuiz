'use strict';
(function(root){
  const api=root.SafariGame,$=id=>document.getElementById(id);
  const paint={blue:'#46a9ff',orange:'#ff9d42',green:'#73ed69',yellow:'#ffe45e',red:'#ff547b'};
  const jeeps=['#40b9e8','#ef9147','#8acb53','#c8a4e9'];
  const el=(tag,cls,value)=>{const n=document.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  function create({count,setCount,onHome}){
    const canvas=$('safari-canvas'),ctx=canvas.getContext('2d'),controls=$('safari-controls');
    let game=null,frame=0,pauseAt=null,pausedTime=0,finishedAt=null,signature='',audio=null,lastCalls=[];
    const now=()=> (pauseAt??performance.now())-pausedTime;
    const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function circle(x,y,r,fill,stroke,width=2){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
    function path(points,fill,stroke,width=2){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
    function label(value,x,y,size,color='#fff'){ctx.font='800 '+size+'px Segoe UI,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(value,x,y);}
    function tree(x,y,s){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      path([[-4,0],[4,0],[2,-31],[17,-46],[13,-49],[0,-39],[-14,-47],[-17,-44],[-2,-28]],'#78522f');
      for(const [a,b,r] of [[-18,-49,17],[0,-58,22],[22,-49,17]])circle(a,b,r,'#548e40');
      circle(-8,-57,12,'#72ad46');ctx.restore();
    }
    function jeep(x,y,s,i,t){
      ctx.save();ctx.translate(x,y+(reduced()?0:Math.sin(t/85)*1.8));ctx.scale(s,s);
      ctx.fillStyle='#59452d55';ctx.beginPath();ctx.ellipse(0,21,32,8,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#25302d';ctx.fillRect(-29,-4,12,29);ctx.fillRect(17,-4,12,29);
      path([[-22,-20],[-17,-36],[17,-36],[22,-20],[28,-11],[28,18],[-28,18],[-28,-11]],jeeps[i],'#4c5036',3);
      path([[-15,-31],[15,-31],[18,-17],[-18,-17]],'#a6eafd','#506d69');
      ctx.fillStyle='#405b55';ctx.fillRect(-24,-8,48,5);
      circle(0,8,13,'#313b37','#fff0bc',3);circle(0,8,5,'#8e9b86');
      circle(-20,5,4,'#ff5656');circle(20,5,4,'#ff5656');label(String(i+1),0,-24,13,'#234039');ctx.restore();
    }
    function animal(x,y,r,w,t){
      const c=paint[w.color],bob=reduced()?0:Math.sin(t/180)*2;
      ctx.save();ctx.translate(x,y+bob);
      ctx.fillStyle='#60412635';ctx.beginPath();ctx.ellipse(0,r*.78,r*.78,r*.16,0,0,Math.PI*2);ctx.fill();
      circle(0,-r*.12,r, '#fff8d8',c,Math.max(5,r*.09));
      ctx.font=r*1.35+'px "Segoe UI Emoji", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(w.animal[1],0,-r*.12);
      circle(r*.75,-r*.90,r*.33,c,'#fff',3);label(api.marks[w.color],r*.75,-r*.90,r*.35,w.color==='blue'||w.color==='red'?'#fff':'#322b20');
      if(w.color==='red')label('+2',-r*.72,-r*.83,r*.32,'#923422');ctx.restore();
    }
    function draw(t){
      const {width:w,height:h}=canvas.getBoundingClientRect();if(!w||!h)return;
      const dpr=Math.min(root.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
      if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const sky=ctx.createLinearGradient(0,0,0,h*.45);sky.addColorStop(0,'#52c9f1');sky.addColorStop(1,'#e3f7cf');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      const n=game.players.length,lane=w/n,sy=h*.83,s=Math.min(lane/135,h/220,2.1),r=Math.min(lane*.26,h*.16,92);
      for(let i=0;i<n;i++){
        const left=i*lane,x=left+lane/2,p=game.players[i],wave=api.wave(game,t,i);
        ctx.save();ctx.beginPath();ctx.rect(left,0,lane,h);ctx.clip();
        circle(x+lane*.30,h*.13,Math.min(lane*.09,h*.08),'#ffe574');
        path([[left,h*.35],[x-lane*.15,h*.22],[x+lane*.10,h*.34],[left+lane,h*.25],[left+lane,h*.48],[left,h*.48]],'#acb77a');
        const ground=ctx.createLinearGradient(0,h*.34,0,h);ground.addColorStop(0,'#c7ce78');ground.addColorStop(1,'#cda94f');ctx.fillStyle=ground;ctx.fillRect(left,h*.37,lane,h*.63);
        path([[x-lane*.04,h*.37],[x+lane*.04,h*.37],[x+lane*.38,h],[x-lane*.38,h]],'#e9bc78');
        path([[x-lane*.04,h*.37],[x-lane*.38,h],[x-lane*.40,h],[x-lane*.05,h*.37]],'#b38a4f');
        path([[x+lane*.04,h*.37],[x+lane*.38,h],[x+lane*.40,h],[x+lane*.05,h*.37]],'#b38a4f');
        const motion=reduced()?0:t/3200;
        for(let j=0;j<8;j++){
          const depth=((j/8+motion)%1),d=depth*depth,yy=h*(.38+.62*d),sign=j%2?1:-1;
          const xx=x+sign*lane*(.10+.43*d);
          tree(xx,yy,Math.min(lane/85,h/180)*(.18+.82*d));
          for(let k=0;k<4;k++){const gx=xx+(k-1.5)*lane*.035;path([[gx-3,yy],[gx+1,yy-7-12*d],[gx+5,yy]],'#839b42');}
          if(j%2===0){const rw=2+d*9;ctx.fillStyle='#f9d99b';ctx.fillRect(x-rw/2,yy,rw,2+d*7);}
        }
        label((i+1)+'.',x,h*.07,Math.min(25,lane*.11),'#365437');
        const position=q=>[x+q.side*lane*.20,h*(.45+.19*q.progress)];
        if(wave?.active&&!p.hits[wave.index]){const [ax,ay]=position(wave);animal(ax,ay,r,wave,t);}
        const action=p.action,age=action?t-action.at:Infinity;
        if(action?.kind==='hit'&&age<850){
          const [ax,ay]=position(action),rr=r*.87,c=paint[action.color];
          ctx.save();ctx.translate(ax,ay);ctx.globalAlpha=Math.min(1,(850-age)/260);
          ctx.rotate(reduced()?0:-.08);ctx.fillStyle='#fffef4';ctx.fillRect(-rr,-rr,rr*2,rr*2.15);ctx.strokeStyle=c;ctx.lineWidth=4;ctx.strokeRect(-rr,-rr,rr*2,rr*2.15);
          ctx.fillStyle='#c6e7ab';ctx.fillRect(-rr*.83,-rr*.85,rr*1.66,rr*1.55);
          label(action.animal[1],0,-rr*.07,rr*1.22);label(action.color==='red'?'+2 ★':'+1 📷',0,rr*.91,rr*.34,'#366342');ctx.restore();
        }else if(action?.kind==='retry'&&age<api.RETRY)label('↻',x,sy-55*s,28,'#774725');
        jeep(x,sy,s,i,t);
        ctx.restore();
        if(i){ctx.fillStyle='#fff7d9';ctx.fillRect(left-2,0,4,h);}
      }
    }
    function refresh(t){
      const state=api.phase(game,t),waves=game.players.map((_,i)=>api.wave(game,t,i)),sec=Math.max(1,Math.ceil((game.start-t)/1000));
      const key=[state,sec,...game.players.map((p,i)=>{const w=waves[i];return [w?.index,w?.color,w?.active,p.score,p.readyAt<=t,p.hits[w?.index]].join(':');})].join('|');if(key===signature)return;signature=key;
      $('safari-countdown').hidden=state!=='countdown';$('safari-countdown').textContent=String(sec);
      $('safari-status').textContent=state==='countdown'?'Készülj a szafarira!':state==='finished'?'Vége a szafarinak!':'Figyeld a saját terepjáród mellett az állatokat!';
      game.players.forEach((p,i)=>{const card=controls.children[i],indicator=card.querySelector('.safari-target'),w=waves[i];
        const active=state==='playing'&&w?.active&&!p.hits[w.index];
        if(active&&lastCalls[i]!==w.index){lastCalls[i]=w.index;animalCall(w.animal[0]);}
        card.querySelector('.safari-score').textContent='★ '+p.score;
        card.querySelector('.safari-album').textContent=p.album.slice(-8).map(f=>f.animal[1]).join(' ')||'📒';
        const done=t>=game.start+p.targets.at(-1).at+game.interval;
        card.querySelector('.frog-steps').textContent=(done?api.ROUNDS:w?w.index+1:0)+'/'+api.ROUNDS;
        indicator.className='safari-target'+(active?' target-'+w.color:'');indicator.textContent=active?api.marks[w.color]+' '+api.names[w.color]:done?'Célba ért!':p.hits[w?.index]?'Ügyes!':state==='countdown'||!w?'Készülj!':'Következő…';
        for(const b of card.querySelectorAll('button'))b.disabled=!active||t<p.readyAt;
      });
      if(state==='finished'){
        finishedAt??=t;const results=api.standings(game),winners=results.filter(p=>p.rank===1);
        $('safari-result-title').textContent=game.players.length===1?'Szép fotók!':winners.length>1?'Döntetlen!':(winners[0].player+1)+'. játékos nyert!';
        $('safari-results').replaceChildren(...results.map(p=>el('li',p.rank===1?'winner':'',`${p.rank}. hely · ${p.player+1}. játékos · ${p.score} pont (${p.photos} fotó, ${p.rarePhotos} ritka)`)));
        $('safari-finish').hidden=false;
      }
    }
    function tick(){frame=0;if(!game)return;const t=now();draw(t);refresh(t);if(pauseAt===null&&api.phase(game,t)!=='finished')frame=requestAnimationFrame(tick);}
    function animalCall(name){
      try{if(!audio||audio.state!=='running')return;
        const calls={'Oroszlán':[125,65],'Elefánt':[330,540],'Zsiráf':[195,125],'Zebra':[420,620],'Víziló':[115,72],'Majom':[680,360],'Varacskos disznó':[180,85],'Krokodil':[105,60],'Rinocérosz':[155,88],'Leopárd':[240,100],'Gorilla':[190,95]};
        const [a,b]=calls[name]??[200,140],o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
        o.type='triangle';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+.18);if(root.KidsAudio)root.KidsAudio.envelope(g.gain,.045,t,.25);else{g.gain.setValueAtTime(.016,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);}o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.26);
      }catch{}
    }
    function sound(color){root.KidsMotion?.hit();if(root.KidsSoundscape?.effect('safari'))return;try{if(!audio||audio.state!=='running')return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.setValueAtTime(color==='red'?660:420,t);o.frequency.exponentialRampToValueAtTime(color==='red'?1100:810,t+.13);if(root.KidsAudio)root.KidsAudio.envelope(g.gain,.10,t,.18);else{g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);}o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.2);}catch{}}
    function unlock(){try{const Audio=root.AudioContext||root.webkitAudioContext;if(Audio){audio??=new Audio();void audio.resume().catch(()=>{});}}catch{}}
    function build(){controls.replaceChildren();controls.style.setProperty('--frog-count',game.players.length);
      game.players.forEach((p,i)=>{const card=el('article','frog-player safari-player');card.style.setProperty('--frog-player',jeeps[i]);
        const head=el('div','frog-player-heading');head.append(el('strong','',(i+1)+'. játékos'),el('span','frog-steps','0/'+api.ROUNDS),el('span','safari-score','★ 0'));
        const buttons=el('div','frog-buttons');[...api.colors,'red'].forEach((color,k)=>{const b=el('button','frog-key key-'+color);b.type='button';b.setAttribute('aria-label',(i+1)+'. játékos, '+api.names[color]);b.append(el('span','frog-key-mark',api.marks[color]),el('small','',root.KidsBuzz.keyboard[i][k].toUpperCase()));b.onclick=()=>input({player:i,color});buttons.append(b);});
        card.append(head,el('div','safari-target','Készülj!'),buttons,el('div','safari-album','📒'));controls.append(card);
      });}
    function start(){if(game)return;root.QuizNarration?.stop();unlock();pausedTime=0;pauseAt=null;signature='';finishedAt=null;lastCalls=[];game=api.create(count(),$('safari-mode').value,Math.random,now());build();$('safari-intro').hidden=true;$('safari-play').hidden=false;$('safari-finish').hidden=true;tick();}
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;game=null;pauseAt=null;if(audio?.state==='running')void audio.suspend().catch(()=>{});}
    function reset(){stop();$('safari-count').value=String(count());$('safari-intro').hidden=false;$('safari-play').hidden=true;$('safari-finish').hidden=true;}
    function input({player,color}){if(!game){if(player===0&&color==='red')start();return;}if(pauseAt!==null)return;const t=now();if(api.phase(game,t)==='finished'){if(player===0&&color==='red'&&finishedAt!==null&&t-finishedAt>=650)reset();return;}const updated=api.press(game,player,color,t);if(updated!==game){game=updated;if(game.players[player].action.kind==='hit')sound(color);refresh(t);}}
    function pause(){if(game&&pauseAt===null){pauseAt=performance.now();if(frame)cancelAnimationFrame(frame);frame=0;if(audio?.state==='running')void audio.suspend().catch(()=>{});}}
    function resume(){if(game&&pauseAt!==null){pausedTime+=performance.now()-pauseAt;pauseAt=null;unlock();tick();}}
    $('safari-count').onchange=()=>setCount(Number($('safari-count').value));$('safari-start').onclick=start;$('safari-home').onclick=onHome;$('safari-replay').onclick=reset;
    reset();return {reset,start,stop,input,pause,resume};
  }
  root.SafariUI={create};
})(globalThis);
