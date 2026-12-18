'use strict';
(function(root){
  const api=root.FrogRace;
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const paint={blue:'#287be5',orange:'#f88831',green:'#50b94c',yellow:'#ffd332',red:'#eb435d'};
  const dark={blue:'#1551ac',orange:'#ab4d17',green:'#236b36',yellow:'#9b6b16',red:'#a8273e'};
  const marks={blue:'●',orange:'◆',green:'▲',yellow:'★',red:'●'};
  const frogs=['#8ddb57','#75cdd9','#f3ac4e','#d1a2ed'];
  const scarves=['#e95179','#f9b838','#366cdd','#ae4f91'];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function create({count,setCount,onHome}){
    const canvas=$('frog-pond'),ctx=canvas.getContext('2d'),controls=$('frog-controls'),status=$('frog-status');
    const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let race=null,frame=0,pausedAt=null,pausedTime=0,finishSeen=null,signature='',audio=null;
    const now=()=> (pausedAt??performance.now())-pausedTime;
    function ellipse(x,y,rx,ry,fill,stroke,width=1,angle=0){
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
      if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
    }
    function line(x1,y1,x2,y2,stroke,w=2){
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke();
    }
    function label(value,x,y,size,color,weight=800){
      ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,x,y);
    }
    function pad(x,y,r,color,target=false,passed=false,t=0){
      const ry=r*.55;
      if(target){
        ellipse(x,y+3,r+7,ry+7,'#ffffe9',null);
        ellipse(x,y+3,r+13,ry+13,null,'#fff6b8',3+(reduced()?0:2*Math.sin(t/160)));
      }
      ellipse(x,y+5,r,ry,'#176e7255');
      ctx.save();ctx.translate(x,y);ctx.scale(1,.55);
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,.12,Math.PI*2-.45);ctx.closePath();
      ctx.fillStyle=passed?'#69a879':paint[color];ctx.fill();
      ctx.strokeStyle=passed?'#387c65':dark[color];ctx.lineWidth=3.5;ctx.stroke();
      for(const a of [1.1,2.1,3.2,4.35]){
        line(0,0,Math.cos(a)*r*.83,Math.sin(a)*r*.83,'#ffffff45',2.4);
      }
      ctx.restore();
      if(!passed)label(marks[color],x-3,y,r*.86,color==='yellow'?'#503710':'#fff');
    }
    function flower(x,y,s){
      ellipse(x,y,s*1.35,s*.65,'#429f68','#237a55',1.5);
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7;
        ellipse(x+Math.cos(a)*s*.5,y+Math.sin(a)*s*.3,s*.43,s*.25,i%2?'#ff9fc4':'#ffc5dc',null,1,a);
      }
      ellipse(x,y,s*.28,s*.19,'#ffdb68');
    }
    function background(w,h,t){
      const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#83d8c6');g.addColorStop(.4,'#46bcbe');g.addColorStop(1,'#2996b1');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      for(let i=0;i<48;i++){
        const x=((i*173.7+31)%997)/997*w,y=((i*97.3+47)%577)/577*h;
        const shift=reduced()?0:Math.sin(t/1000+i)*4;
        ellipse(x+shift,y,8+i%6*5,2.5+i%3,null,'#e4ffeb40',1.4);
      }
      // Soft sunny banks, reeds and water lilies frame the playable lanes.
      for(const side of [0,1]){
        const edge=side?w:0,sign=side?-1:1;
        ctx.beginPath();ctx.moveTo(edge,0);
        for(let i=0;i<=12;i++)ctx.lineTo(edge+sign*(15+10*Math.sin(i*1.6)+7*Math.cos(i*.9)),h*i/12);
        ctx.lineTo(edge,h);ctx.closePath();ctx.fillStyle='#82c65b';ctx.fill();
        for(let i=0;i<8;i++){
          const x=edge+sign*(6+(i%3)*7),y=h*(.12+i*.11);
          line(x,y+8,x+sign*7,y-14,'#43874b',3);
          ellipse(x+sign*8,y-18,3.5,8,'#8a6a37',null,1,sign*.28);
        }
        for(let i=0;i<3;i++)flower(edge+sign*(28+i%2*4),h*(.21+i*.28),10);
      }
      ctx.fillStyle='#b9da7a';ctx.fillRect(0,0,w,h*.085);
      ctx.fillStyle='#9dc85e';ctx.fillRect(0,h*.078,w,h*.013);
      // A clearly marked grassy finish line across all lanes.
      const box=Math.max(12,h*.02);
      for(let i=0;i<Math.ceil(w/box);i++){
        ctx.fillStyle=i%2?'#fdf8d3':'#347251';ctx.fillRect(i*box,h*.084,box,Math.max(7,h*.01));
      }
      label('C É L',w/2,h*.043,Math.max(14,h*.035),'#2d5939',900);
    }
    function frog(x,y,s,index,bounce=0){
      const body=frogs[index],scarf=scarves[index],stroke='#315b49';
      ctx.save();ctx.translate(x,y-bounce);ctx.scale(s,s);
      ellipse(0,11,26,10,'#255e5945');
      ellipse(-18,8,13,9,body,stroke,2,-.4);ellipse(18,8,13,9,body,stroke,2,.4);
      ellipse(0,0,24,17,body,stroke,2.4);
      ellipse(0,6,14,9,'#f8f6c2');
      ellipse(-13,-14,10,12,body,stroke,2);ellipse(13,-14,10,12,body,stroke,2);
      ellipse(-13,-15,6.8,8.5,'#fff');ellipse(13,-15,6.8,8.5,'#fff');
      ellipse(-13,-16,3.2,4.6,'#213d42');ellipse(13,-16,3.2,4.6,'#213d42');
      ellipse(-12,-18,1.3,1.7,'#fff');ellipse(14,-18,1.3,1.7,'#fff');
      ellipse(-17,-2,3.5,2,'#ee8b7b88');ellipse(17,-2,3.5,2,'#ee8b7b88');
      ctx.beginPath();ctx.moveTo(-7,-3);ctx.quadraticCurveTo(0,3,7,-3);ctx.strokeStyle=stroke;ctx.lineWidth=1.8;ctx.stroke();
      line(-13,10,13,10,scarf,5);line(9,11,16,19,scarf,5);
      ellipse(0,13,8,8,'#fffce7',stroke,1);
      label(String(index+1),0,13,10,'#274f47',900);
      ctx.restore();
    }
    function fly(x,y,s,t){
      const wing=reduced()?.4:Math.abs(Math.sin(t/45))*.35+.3;
      ellipse(x-5*s,y-4*s,6*s,3*s,'#ffffffde','#377f8b',1,-wing);
      ellipse(x+5*s,y-4*s,6*s,3*s,'#ffffffde','#377f8b',1,wing);
      ellipse(x,y,3.4*s,6.4*s,'#403446');
      line(x,y-5*s,x,y-10*s,'#403446',1.2);
    }
    function draw(t){
      const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
      const dpr=Math.min(root.devicePixelRatio||1,2),w=rect.width,h=rect.height;
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);background(w,h,t);
      const n=race?.players.length??count(),left=Math.min(34,w*.045),lane=(w-2*left)/n;
      // Scale with the actual board, not a fixed desktop pixel cap. Zig-zag the large pads to preserve separation.
      const radius=Math.min(lane*.27,h*.084),s=Math.max(.4,radius/25);
      const yAt=step=>h*(.91-.765*step/api.STEPS);
      const sway=Math.min(lane*.16,radius*.92);
      const xAt=(i,step)=>left+lane*(i+.5)+(step===0?0:(step%2?1:-1)*sway);
      for(let i=0;i<n;i++){
        if(i>0){ctx.setLineDash([5,9]);line(left+lane*i,h*.12,left+lane*i,h*.98,'#e8fff168',1.5);ctx.setLineDash([]);}
        const p=race?.players[i]??{step:0,action:null,readyAt:0,flies:0,caught:[],finishAt:null};
        const action=p.action,age=action?t-action.at:Infinity;
        const jumping=action?.type==='jump'&&age<api.JUMP;
        const fraction=jumping?clamp(age/api.JUMP,0,1):1;
        const eased=reduced()?1:1-Math.pow(1-fraction,2);
        // Keep the entire route visible; a bright ring identifies the next target.
        ellipse(xAt(i,0),yAt(0),radius, radius*.55,'#8ebc68','#387851',3);
        for(let step=1;step<=api.STEPS;step++){
          const color=race?.route[step-1]??api.colors[(step-1)%4];
          pad(xAt(i,step),yAt(step),radius,color,Boolean(race)&&step===p.step+1&&!jumping,p.step>=step,t);
        }
        const from=jumping?p.step-1:p.step;
        const x=xAt(i,from)+(xAt(i,p.step)-xAt(i,from))*eased;
        const y=yAt(from)+(yAt(p.step)-yAt(from))*eased;
        const bounce=jumping&&!reduced()?Math.sin(fraction*Math.PI)*h*.055:0;
        if(jumping&&!reduced())ellipse(x,y+5,radius*.65,radius*.34,null,'#eafff39e',2);
        const fy=y-bounce-radius*.32;
        const center=left+lane*(i+.5),bugDirection=x>=center?-1:1;
        const bugX=clamp(x+bugDirection*radius*1.65,left+lane*i+radius*.55,left+lane*(i+1)-radius*.55),bugY=y-radius*.50;
        if(!jumping&&race&&api.hasFly(p)&&t>=p.readyAt){
          const bob=reduced()?0:Math.sin(t/140)*3;
          ellipse(bugX,bugY,12*s,12*s,'#fff3bbaa','#e9fcbe',1.5);
          fly(bugX,bugY+bob,s,t);ellipse(bugX,bugY+17*s,7*s,7*s,paint.red,'#fff',1.7);
        }
        frog(x,fy,s,i,bounce*.15);
        if(action?.type==='catch'&&age<api.TONGUE){
          const length=reduced()?1:Math.sin(Math.PI*clamp(age/api.TONGUE,0,1));
          line(x,fy-2*s,x+(bugX-x)*length,fy+(bugY-fy)*length,'#f45c86',5*s);
          label('+★',bugX,bugY-19*s,Math.max(14,19*s),'#fff9c1',900);
        }
        if(action?.type==='retry'&&age<api.RETRY)label('↻',x,y-radius*1.9,22*s,'#fff9c1',900);
        if(p.finishAt!==null&&p.finishAt<=t){
          const result=api.standings(race,t).find(r=>r.player===i);
          label(result.rank===1?'🏆':'✓',x+bugDirection*radius*1.65,y-radius*.65,Math.max(21,27*s),'#fff7b2');
        }
      }
    }
    function refreshControls(t){
      if(!race)return;
      const state=api.phase(race,t),arrived=api.standings(race,t);
      const winners=arrived.filter(r=>r.rank===1);
      const sec=Math.max(1,Math.ceil((race.startsAt-t)/1000));
      const key=[state,sec,...race.players.map(p=>[p.step,p.flies,p.readyAt<=t,p.finishAt!==null&&p.finishAt<=t,p.action?.type,api.hasFly(p)].join(','))].join('|');
      if(key===signature)return;signature=key;
      $('frog-countdown').hidden=state!=='countdown';$('frog-countdown').textContent=String(sec);
      if(state==='countdown')status.textContent='Készülj fel…';
      else if(state==='finished')status.textContent='Minden béka a célban!';
      else if(winners.length)status.textContent=winners.map(r=>(r.player+1)+'. játékos').join(' és ')+(winners.length>1?' döntetlenben nyert!':' nyert!')+' A többiek is ugorjanak be!';
      else status.textContent='Ugorj a következő színű levélre!';
      race.players.forEach((p,i)=>{
        const card=controls.children[i],target=card.querySelector('.frog-target'),bonus=card.querySelector('.frog-bonus');
        const ready=state==='racing'&&t>=p.readyAt&&p.finishAt===null;
        const landed=arrived.find(r=>r.player===i),color=api.nextColor(race,i);
        const jumping=p.action?.type==='jump'&&t<p.readyAt;
        target.className='frog-target'+(ready&&color?' target-'+color:'');
        target.textContent=landed?'✓ '+landed.rank+'. hely':state==='countdown'?'Készülj!':jumping?'Ugrás…':color?marks[color]+' '+api.names[color]:'Cél!';
        card.querySelector('.frog-steps').textContent=p.step+'/'+api.STEPS;
        bonus.textContent='★ '+p.flies+'/2';
        for(const button of card.querySelectorAll('button')){
          button.disabled=!ready||(button.dataset.color==='red'&&!api.hasFly(p));
          button.classList.toggle('fly-ready',ready&&button.dataset.color==='red'&&api.hasFly(p));
        }
      });
      if(state==='finished'){
        if(finishSeen===null)finishSeen=t;
        $('frog-results').replaceChildren(...arrived.map(r=>el('li',r.rank===1?'winner':'',r.rank+'. hely – '+(r.player+1)+'. játékos · ★ '+r.flies+'/2')));
        $('frog-result-title').textContent=race.players.length===1?'Sikerült!':winners.length>1?'Döntetlen!':(winners[0].player+1)+'. játékos nyert!';
        $('frog-finish').hidden=false;
      }
    }
    function tick(){
      frame=0;const t=now();draw(t);refreshControls(t);
      if(race&&pausedAt===null)frame=requestAnimationFrame(tick);
    }
    function stopLoop(){if(frame)cancelAnimationFrame(frame);frame=0;}
    function playSound(type){
      if(!audio||audio.state!=='running')return;
      try{
        const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
        o.type='sine';o.frequency.setValueAtTime(type==='catch'?740:260,t);o.frequency.exponentialRampToValueAtTime(type==='catch'?1040:570,t+.11);
        g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.17);
      }catch{}
    }
    function unlockAudio(){try{const Audio=root.AudioContext||root.webkitAudioContext;if(Audio){audio??=new Audio();void audio.resume().catch(()=>{});}}catch{}}
    function buildControls(){
      controls.replaceChildren();controls.style.setProperty('--frog-count',String(race.players.length));
      for(let i=0;i<race.players.length;i++){
        const card=el('article','frog-player');
        card.style.setProperty('--frog-player',frogs[i]);
        const header=el('div','frog-player-heading');header.append(el('strong','',(i+1)+'. játékos'),el('span','frog-steps','0/8'),el('span','frog-bonus','★ 0/2'));
        const target=el('div','frog-target','Készülj!');const buttons=el('div','frog-buttons');
        [...api.colors,'red'].forEach((color,k)=>{
          const b=el('button','frog-key key-'+color);b.type='button';b.dataset.color=color;
          b.setAttribute('aria-label',(i+1)+'. játékos, '+api.names[color]);b.title=api.names[color]+' · '+root.KidsBuzz.keyboard[i][k].toUpperCase();
          b.append(el('span','frog-key-mark',color==='red'?'🦟':marks[color]),el('small','',root.KidsBuzz.keyboard[i][k].toUpperCase()));
          b.onclick=()=>input({player:i,color});buttons.append(b);
        });
        card.append(header,target,buttons);controls.append(card);
      }
    }
    function start(){
      if(race)return;
      unlockAudio();pausedTime=0;pausedAt=null;finishSeen=null;signature='';
      race=api.newRace(count(),Math.random,now());buildControls();
      $('frog-intro').hidden=true;$('frog-play').hidden=false;$('frog-finish').hidden=true;tick();
    }
    function stop(){
      stopLoop();race=null;pausedAt=null;pausedTime=0;finishSeen=null;signature='';
      if(audio?.state==='running')void audio.suspend().catch(()=>{});
    }
    function reset(){
      stop();$('frog-count').value=String(count());$('frog-intro').hidden=false;$('frog-play').hidden=true;$('frog-finish').hidden=true;$('frog-countdown').hidden=true;
    }
    function input({player,color}){
      if(!race){if(player===0&&color==='red')start();return;}
      if(pausedAt!==null)return;
      const t=now();
      if(api.phase(race,t)==='finished'){
        if(player===0&&color==='red'&&finishSeen!==null&&t-finishSeen>=650)reset();
        return;
      }
      const updated=api.press(race,player,color,t);
      if(updated!==race){race=updated;const action=race.players[player].action.type;if(action!=='retry')playSound(action);refreshControls(t);}
    }
    function pause(){if(race&&pausedAt===null){pausedAt=performance.now();stopLoop();if(audio?.state==='running')void audio.suspend().catch(()=>{});}}
    function resume(){if(race&&pausedAt!==null){pausedTime+=performance.now()-pausedAt;pausedAt=null;unlockAudio();tick();}}
    $('frog-count').onchange=()=>setCount(Number($('frog-count').value));
    $('frog-start').onclick=start;$('frog-home').onclick=onHome;$('frog-replay').onclick=reset;
    reset();return {reset,stop,input,pause,resume};
  }
  root.FrogUI={create};
})(globalThis);
