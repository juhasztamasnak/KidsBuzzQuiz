'use strict';
(function(root){
  const N=root.ChildNav,$=id=>document.getElementById(id);
  function create({getScreen,getGame,navigate,count,setCount,lights}){
    const panel=document.createElement('div');panel.className='child-panel';
    const pauseBox=$('child-pause-overlay'),pauseButton=$('child-pause'),bar=$('child-hold-progress');
    let screen='',stage='',homePage='home',mode='full',paused=false,last='',lastAction=-Infinity;
    function speak(ids){const pack=root.ChildNavNeuralIndex||{};const clips=ids.map(id=>({src:pack[id]}));const note=panel.querySelector('.child-audio-note');if(note)note.hidden=true;root.QuizNarration?.play(clips,{onMissing:()=>{if(note)note.hidden=false;}});}
    const prefix=()=>N.games[screen]?.prefix;
    const intro=()=>$(prefix()+'-intro');
    const finish=()=>$(prefix()+'-finish');
    const config=()=>['count','mode','ready'].includes(stage);
    function rulesId(){return 'rules-'+(N.games[screen]?.world?'quiz':screen);}
    function page(){return stage==='mode'?N.modePage(screen):N.pages[stage==='home'?homePage:stage];}
    function announcement(){return stage==='mode'?'mode-'+screen:stage==='home'?homePage:stage;}
    function draw(target,ids){
      const p=page();panel.dataset.layout=['home','count','mode','ready'].includes(stage)?'menu':stage;panel.replaceChildren();if(panel.parentElement!==target)target.append(panel);
      const title=document.createElement('h2');title.textContent=p.title;panel.append(title);
      const grid=document.createElement('div');grid.className='child-cards';
      p.choices.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.className='child-card '+N.colors[i];b.dataset.childColor=N.colors[i];const icon=document.createElement('span');icon.className='child-icon';icon.textContent=c.icon;const label=document.createElement('strong');label.textContent=c.label;if(c.detail){const detail=document.createElement('span');detail.className='child-detail';detail.textContent=c.detail;b.append(icon,label,detail);}else b.append(icon,label);const color=document.createElement('small');color.textContent=N.marks[i]+' '+N.names[i];b.append(color);b.onclick=()=>press({player:0,color:N.colors[i]},true);grid.append(b);});panel.append(grid);
      const footer=document.createElement('div');footer.className='child-footer';if(p.back){const back=document.createElement('button');back.type='button';back.className='child-back';back.textContent=stage==='finish'?'🔴 🏠 Főmenü':stage==='pause'?'🔴 ▶️ Folytatás':'🔴 ↩ Vissza';back.onclick=()=>press({player:0,color:'red'},true);footer.append(back);}const audio=document.createElement('button');audio.type='button';audio.className=p.back?'secondary':'child-back';audio.textContent=p.back?'🔊 Hallgasd meg!':'🔴 🔊 Hallgasd meg!';audio.onclick=()=>speak(stage==='ready'?[rulesId(),'ready','hold']:[announcement()]);footer.append(audio);panel.append(footer);
      const note=document.createElement('p');note.className='child-audio-note rules-note';note.textContent='A menühang még nem érhető el. A színes gombok továbbra is működnek.';note.hidden=true;panel.append(note);
      if(ids)speak(ids);lights(true);
    }
    function refresh(force=false,announce=true){
      const current=getScreen();if(current!==screen){if(paused){pauseBox.hidden=true;$(screen+'-screen').inert=false;paused=false;}screen=current;stage=screen==='home'?'home':N.games[screen]?'count':'';homePage='home';mode='full';last='';}
      if(N.games[screen]&&!paused){if(!finish().hidden)stage='finish';else if(!intro().hidden){if(!config())stage='count';}else stage='play';}
      const k=screen+'|'+stage+'|'+homePage;if(!force&&k===last)return;last=k;
      root.KidsSoundscape?.scene(screen,stage||screen);root.KidsMotion?.scene(screen,stage||screen);
      pauseButton.hidden=stage!=='play';if(!['home','count','mode','ready','finish','pause'].includes(stage)){panel.remove();lights(false);return;}
      const target=stage==='home'?$('home-screen'):stage==='pause'?pauseBox:stage==='finish'?finish():intro();
      const ids=stage==='count'?[rulesId(),'count']:stage==='ready'?['ready','hold']:[announcement()];draw(target,announce?ids:null);
    }
    function goHome(){navigate({type:'home'});refresh();}
    function open(id){const g=N.games[id];navigate(g.world?{type:'open-world',id:g.world}:{type:id});refresh();}
    function start(){const g=N.games[screen];if(g.select)$(g.select).value=mode;else if(!mode)mode='full';getGame(screen).start(mode);refresh();}
    function replay(){const g=getGame(screen);unpause(false);g.reset();start();}
    function unpause(resume=true){if(!paused)return;paused=false;pauseBox.hidden=true;$(screen+'-screen').inert=false;if(resume){getGame(screen).resume?.();stage='play';refresh(true);}}
    function pause(){refresh();if(stage!=='play')return;getGame(screen).pause?.();getGame(screen).stopAudio?.();root.QuizNarration?.stop();paused=true;stage='pause';pauseBox.hidden=false;$(screen+'-screen').inert=true;refresh(true);}
    function back(){if(stage==='home'){if(homePage!=='home'){homePage='home';refresh();}else speak(['home']);}else if(stage==='count'){const destination=N.games[screen].world?'quiz':['frog','meteor'].includes(screen)?'home':'more';goHome();homePage=destination;refresh();}else if(stage==='mode'){stage='count';refresh();}else if(stage==='ready'){stage='mode';refresh();}else if(stage==='pause')unpause();else if(stage==='finish')goHome();}
    function press(event,mouse=false){refresh();if(stage==='play')return !mouse&&performance.now()-lastAction<180;if(!stage)return false;if(event.player!==0)return true;if(!mouse&&performance.now()-lastAction<180)return true;lastAction=performance.now();if(event.color==='red'){back();return true;}const value=N.choice(page(),event.color);if(value===undefined)return true;
      if(stage==='home'){if(value==='quiz'||value==='more'){homePage=value;refresh();}else open(value);}
      else if(stage==='count'){setCount(value);stage='mode';refresh();}
      else if(stage==='mode'){mode=value;stage='ready';refresh();}
      else if(stage==='ready'){if(value==='start')start();else speak([rulesId(),'ready','hold']);}
      else if(stage==='pause'){if(value==='continue')unpause();else if(value==='replay')replay();else goHome();}
      else if(stage==='finish'){if(value==='replay')replay();else if(value==='settings'){getGame(screen).reset();stage='count';refresh(true);}else {const destination=N.games[screen].world?'quiz':'more';goHome();homePage=destination;refresh();}}return true;
    }
    pauseButton.onclick=pause;
    return {refresh,press,pause,active:()=>stage==='play',paused:()=>paused,context:()=>screen+'|'+stage,progress:r=>{bar.style.width=(r*100)+'%';}};
  }
  root.ChildNavUI={create};
})(globalThis);
