'use strict';
(function(root){
  const api=root.FishingGame,$=id=>document.getElementById(id);
  const paint={blue:'#249bf5',orange:'#ff982d',green:'#50cf64',yellow:'#ffda38'};
  const playerPaint=['#2695c1','#e98847','#56a961','#a78bd3'];
  const el=(tag,cls,value)=>{const n=document.createElement(tag);n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  function create({count,setCount,onHome}){
    const canvas=$('fishing-canvas'),ctx=canvas.getContext('2d'),controls=$('fishing-controls');
    let game=null,frame=0,pauseAt=null,pausedTime=0,signature='',finishedAt=null,audio=null,lastStates=[];
    const now=()=>(pauseAt??performance.now())-pausedTime;
    const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function ellipse(x,y,rx,ry,fill,stroke,width=2){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
    function line(points,color,width=2){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();}
    function label(value,x,y,size,color='#fff'){ctx.font='800 '+size+'px Segoe UI,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(value,x,y);}
    function fish(x,y,r,color,direction,target,t){
      ctx.save();ctx.translate(x,y);
      if(target){ellipse(0,0,r*1.72,r*1.22,'#ffffff25','#fff',3);ellipse(0,0,r*1.81,r*1.31,null,'#174a70',2);}
      ctx.scale(direction,1);const c=paint[color];
      ctx.beginPath();ctx.moveTo(-r*.64,0);ctx.lineTo(-r*1.38,-r*.66);ctx.lineTo(-r*1.25,r*.65);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#155474';ctx.lineWidth=2;ctx.stroke();
      ellipse(0,0,r*.98,r*.63,c,'#155474',2);ellipse(-r*.02,-r*.42,r*.37,r*.20,'#ffffff6b');
      ctx.beginPath();ctx.moveTo(-r*.15,r*.12);ctx.lineTo(-r*.45,r*.46);ctx.lineTo(r*.25,r*.30);ctx.closePath();ctx.fillStyle='#175b753d';ctx.fill();
      ellipse(r*.58,-r*.16,r*.19,r*.21,'white');ellipse(r*.64,-r*.15,r*.09,r*.12,'#16354c');
      ctx.scale(direction,1);label(api.marks[color],0,-r*.03,r*.52,'#103b59');ctx.restore();
    }
    function draw(t){
      const {width:w,height:h}=canvas.getBoundingClientRect();if(!w||!h)return;
      const dpr=Math.min(root.devicePixelRatio||1,2),cw=Math.round(w*dpr),ch=Math.round(h*dpr);
      if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const sky=ctx.createLinearGradient(0,0,0,h*.23);sky.addColorStop(0,'#83deff');sky.addColorStop(1,'#e5f9ce');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      const water=ctx.createLinearGradient(0,h*.22,0,h);water.addColorStop(0,'#45c7dc');water.addColorStop(.58,'#229bc4');water.addColorStop(1,'#156c9e');ctx.fillStyle=water;ctx.fillRect(0,h*.23,w,h*.77);
      const n=game.players.length,lane=w/n;
      for(let i=0;i<n;i++){
        const left=i*lane,x=left+lane/2,p=game.players[i],s=api.state(game,i,t),r=Math.min(lane*.16,h*.078,42),size=Math.min(lane*.1,24);
        ctx.save();ctx.beginPath();ctx.rect(left,0,lane,h);ctx.clip();
        ellipse(left+lane*.78,h*.07,size*.8,size*.8,'#ffec82');
        ellipse(left+lane*.2,h*.2,lane*.45,h*.1,'#8bcf80');ellipse(left+lane*.83,h*.21,lane*.5,h*.085,'#62b98a');
        ctx.fillStyle='#f6d29a';ctx.fillRect(x-lane*.3,h*.17,lane*.6,h*.09);ctx.fillStyle='#ae7646';ctx.fillRect(x-lane*.26,h*.245,lane*.52,h*.035);
        label(`${i+1}. játékos`,x,h*.065,size,'#154b5f');
        const target=p.targets[p.caught.length],motion=reduced()?0:t/750;
        // Four fish remain distinguishable by color and symbol; the outlined fish is the target.
        const positions=api.colors.map((_,j)=>({c:api.colors[(j+i+p.caught.length)%4],x:x+(j%2?1:-1)*lane*.235+Math.sin(motion+j*1.9+i)*lane*.035,y:h*(j<2?.53:.79)+Math.sin(motion*.7+j)*h*.016}));
        const aim=positions.find(q=>q.c===target),catching=s==='caught'||(s==='finished'&&t<p.nextAt);
        for(const q of positions){if(q.c===target&&(s==='wait'||s==='bite'))continue;fish(q.x,q.y,r,q.c,q.x<x?1:-1,q.c===target&&s==='choose',t);}
        const hookX=x+lane*.02,hookY=h*.37+(s==='bite'&&!reduced()?Math.sin(t/90)*5:0);
        line([[x-lane*.14,h*.19],[x+lane*.12,h*.105],[hookX,h*.31]],'#79513a',Math.max(3,r*.09));
        line([[hookX,h*.31],[hookX,hookY]],'#ecfbff',2);ellipse(hookX,hookY,r*.24,r*.34,'#fff','#164c68');ellipse(hookX,hookY-r*.12,r*.24,r*.19,'#f34553');
        if((s==='wait'||s==='bite')&&target){fish(hookX,hookY+r*.95,r,target,1,s==='bite',t);if(s==='bite'){ellipse(hookX,hookY,r*.68,r*.22,null,'#fff',3);label('!',hookX+r*.85,hookY-r*.25,r*.7,'#fff');}}
        if(catching){const progress=Math.min(1,Math.max(0,1-(p.nextAt-t)/api.REST));fish(hookX,h*.36-progress*h*.23,r,p.caught.at(-1),1,false,t);label('+1',hookX+r*.9,h*.31,r*.65,'#fff');}
        if(s==='choose'&&aim)label('▼',aim.x,aim.y-r*1.55,r*.65,'#fff');
        for(let j=0;j<5;j++){const by=h*(.34+((j*.17+(reduced()?0:t/9000))% .64)),bx=left+lane*(.05+(j*.23)% .9);ellipse(bx,by,3+j%3,3+j%3,null,'#d4f8ff70',1.5);}
        for(let j=0;j<4;j++){const gx=left+lane*(.08+j*.28);line([[gx,h],[gx-6,h*.94],[gx+3,h*.90]],'#2db597',5);}
        ctx.restore();if(i){ctx.fillStyle='#e7fcff';ctx.fillRect(left-2,0,4,h);}
      }
    }
    function refresh(t){
      const states=game.players.map((_,i)=>api.state(game,i,t)),sec=Math.max(1,Math.ceil((game.start-t)/1000));
      const showResults=api.finished(game)&&game.players.every(p=>t>=p.nextAt);
      const key=[sec,showResults,...states,...game.players.map(p=>p.caught.length)].join('|');if(key===signature)return;signature=key;
      if(states.some((s,i)=>s==='bite'&&lastStates[i]!=='bite'))root.KidsSoundscape?.effect('fishing-bite');lastStates=states;
      $('fishing-countdown').hidden=t>=game.start;$('fishing-countdown').textContent=String(sec);
      $('fishing-status').textContent=t<game.start?'Készüljetek!':api.finished(game)?'Mindenki befejezte!':'Válaszd a bekeretezett hal színét, kapáskor nyomd meg a piros gombot!';
      game.players.forEach((p,i)=>{const card=controls.children[i],s=states[i],target=p.targets[p.caught.length],indicator=card.querySelector('.fishing-target');
        card.querySelector('.frog-steps').textContent=p.caught.length+'/'+api.ROUNDS;
        card.querySelector('.fishing-catch').textContent='🐟 '+p.caught.length;
        indicator.className='fishing-target'+(s==='choose'?' target-'+target:s==='bite'?' target-red':'');
        indicator.textContent=s==='choose'?api.marks[target]+' '+api.names[target]:s==='bite'?'🎣 Kapás! BUZZ':s==='wait'?'⏳ Várj a kapásra!':s==='caught'?'🐟 Megvan!':s==='finished'?'🏅 Kész!':'Készülj!';
        for(const b of card.querySelectorAll('button')){b.disabled=s==='choose'?b.dataset.color==='red':s==='bite'?b.dataset.color!=='red':true;b.classList.toggle('fly-ready',s==='bite'&&b.dataset.color==='red');}
      });
      if(showResults){
        finishedAt??=t;const results=api.standings(game),winners=results.filter(p=>p.rank===1);
        $('fishing-result-title').textContent=game.players.length===1?'Ügyes horgász!':winners.length>1?'Döntetlen!':(winners[0].player+1)+'. játékos nyert!';
        $('fishing-results').replaceChildren(...results.map(p=>el('li',p.rank===1?'winner':'',`${p.rank}. hely · ${p.player+1}. játékos · ${p.score} hal · ${(p.time/1000).toFixed(1)} mp`)));
        $('fishing-finish').hidden=false;
      }
    }
    function tick(){frame=0;if(!game)return;const t=now();draw(t);refresh(t);if(pauseAt===null&&finishedAt===null)frame=requestAnimationFrame(tick);}
    function unlock(){try{const Audio=root.AudioContext||root.webkitAudioContext;if(Audio){audio??=new Audio();void audio.resume().catch(()=>{});}}catch{}}
    function sound(){root.KidsMotion?.hit();if(root.KidsSoundscape?.effect('fishing'))return;try{if(!audio||audio.state!=='running')return;const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(1000,t+.15);if(root.KidsAudio)root.KidsAudio.envelope(g.gain,.10,t,.2);else{g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);}o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.21);}catch{}}
    function build(){controls.replaceChildren();controls.style.setProperty('--frog-count',game.players.length);
      game.players.forEach((p,i)=>{const card=el('article','frog-player fishing-player');card.style.setProperty('--frog-player',playerPaint[i]);
        const head=el('div','frog-player-heading');head.append(el('strong','',(i+1)+'. játékos'),el('span','frog-steps','0/'+api.ROUNDS),el('span','fishing-catch','🐟 0'));
        const buttons=el('div','frog-buttons');[...api.colors,'red'].forEach((color,k)=>{const b=el('button','frog-key key-'+color);b.type='button';b.dataset.color=color;b.setAttribute('aria-label',(i+1)+'. játékos, '+api.names[color]);b.append(el('span','frog-key-mark',api.marks[color]),el('small','',root.KidsBuzz.keyboard[i][k].toUpperCase()));b.onclick=()=>input({player:i,color});buttons.append(b);});
        card.append(head,el('div','fishing-target','Készülj!'),buttons);controls.append(card);
      });}
    function start(){if(game)return;root.QuizNarration?.stop();unlock();pausedTime=0;pauseAt=null;signature='';finishedAt=null;lastStates=[];game=api.create(count(),$('fishing-mode').value,Math.random,now());build();$('fishing-intro').hidden=true;$('fishing-play').hidden=false;$('fishing-finish').hidden=true;tick();}
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;game=null;pauseAt=null;if(audio?.state==='running')void audio.suspend().catch(()=>{});}
    function reset(){stop();$('fishing-count').value=String(count());$('fishing-intro').hidden=false;$('fishing-play').hidden=true;$('fishing-finish').hidden=true;}
    function input({player,color}){if(!game){if(player===0&&color==='red')start();return;}if(pauseAt!==null)return;const t=now();if(api.finished(game)){if(player===0&&color==='red'&&finishedAt!==null&&t-finishedAt>=650)reset();return;}const updated=api.press(game,player,color,t);if(updated!==game){if(updated.players[player].caught.length>game.players[player].caught.length)sound();game=updated;refresh(t);}}
    function pause(){if(game&&pauseAt===null){pauseAt=performance.now();if(frame)cancelAnimationFrame(frame);frame=0;if(audio?.state==='running')void audio.suspend().catch(()=>{});}}
    function resume(){if(game&&pauseAt!==null){pausedTime+=performance.now()-pauseAt;pauseAt=null;unlock();tick();}}
    $('fishing-count').onchange=()=>setCount(Number($('fishing-count').value));$('fishing-start').onclick=start;$('fishing-home').onclick=onHome;$('fishing-replay').onclick=reset;
    reset();return {reset,start,stop,input,pause,resume};
  }
  root.FishingUI={create};
})(globalThis);
