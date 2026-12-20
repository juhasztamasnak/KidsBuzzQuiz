'use strict';
(function(root){
  let last=0,layer=null,timer=null,screen='home',stage='home';
  const particles={animals:['✿','♪','✧'],forest:['🍃','✿','✧'],detectives:['✧','🔎','●'],junior:['✦','✧','🌟'],frog:['💧','✧','●'],meteor:['✦','✧','✨'],safari:['✧','🍃','●'],fishing:['💧','✧','○'],number:['◆','✧','◇']};
  function clear(){clearTimeout(timer);layer?.remove();layer=null;}
  function burst(big=false){
    if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.hidden)return;
    const now=performance.now();if(!big&&now-last<350)return;last=now;
    clear();layer=document.createElement('div');layer.className='sprint15-particles'+(big?' full':'');layer.setAttribute('aria-hidden','true');
    const icons=particles[screen]||['✧','✿','●'],n=big?18:7;
    for(let i=0;i<n;i++){const p=document.createElement('span'),angle=i*2*Math.PI/n;
      p.textContent=icons[i%icons.length];p.style.setProperty('--dx',Math.cos(angle)*(big?37:16)+'vw');p.style.setProperty('--dy',Math.sin(angle)*(big?33:15)+'vh');p.style.setProperty('--delay',(i%4)*35+'ms');p.style.setProperty('--hue',(i*57)%360);layer.append(p);}
    document.body.append(layer);timer=setTimeout(clear,big?1500:820);
  }
  function scene(id,next){if(screen===id&&stage===next)return;clear();screen=id;stage=next;if(next==='finish')burst(true);}
  function hit(){if(stage==='play')burst();}
  root.KidsMotion={scene,hit};
})(globalThis);
