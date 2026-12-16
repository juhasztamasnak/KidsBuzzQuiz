'use strict';
const {colors,labels,keyboard,validMapping,lookup,keyboardInput,BuzzInput,BuzzLights}=KidsBuzz;
const $=id=>document.getElementById(id);
const input=new BuzzInput();
const storage='kidsbuzzquiz.controls.v1';
let menu=KidsMenu.initial();
let mapping=[], calibration=null, hits=[], flashes=new Map(), lastDevice='', lastStatus='', storageWarning='';
try{
  const saved=JSON.parse(localStorage.getItem(storage)||'[]');
  if(validMapping(saved)) mapping=saved;
}catch{}
input.setMapping(mapping);
if(mapping.length) $('count').value=String(mapping.length/5);
const count=()=>Number($('count').value);
const lights=new BuzzLights(navigator.hid,status=>{
  $('light-status').textContent=({ready:'A piros fények engedélyezve.',disconnected:'A fényvezérlő lecsatlakozott.',error:'A fényvezérlés nem sikerült. Próbáld újra.'})[status];
  $('lights').disabled=status==='ready';
});
if(!navigator.hid){$('lights').disabled=true;$('light-status').textContent='A fényvezérléshez asztali Chrome vagy Edge szükséges.';}
function save(){
  try{localStorage.setItem(storage,JSON.stringify(mapping));return true;}catch{return false;}
}
function renderPlayers(){
  hits=Array.from({length:count()},()=>null);
  $('players').replaceChildren();
  hits.forEach((_,player)=>{
    const card=document.createElement('article');
    card.className='player';
    const title=document.createElement('h3');title.textContent=(player+1)+'. játékos';
    const state=document.createElement('p');state.className='state';state.textContent='Nyomj meg egy gombot!';
    const buttons=document.createElement('div');buttons.className='buttons';
    colors.forEach((color,i)=>{
      const b=document.createElement('button');b.type='button';b.dataset.color=color;
      b.className=color==='red'?'buzz':color;
      b.textContent=color==='red'?'BUZZ':labels[i];
      b.title='Billentyű: '+keyboard[player][i].toUpperCase();
      b.setAttribute('aria-label',(player+1)+'. játékos: '+labels[i]);
      b.addEventListener('click',()=>onPress({player,color},'Egér'));
      if(color==='red')card.append(b);
      else buttons.append(b);
    });
    card.prepend(title,state);card.append(buttons);$('players').append(card);
  });
}
function displayHit(player,color,source){
  const card=$('players').children[player];if(!card)return;
  card.classList.add('active');
  for(const b of card.querySelectorAll('button'))b.classList.toggle('hit',b.dataset.color===color);
  card.querySelector('.state').textContent=labels[colors.indexOf(color)]+' • '+source;
}
function updateLights(){
  const now=performance.now();
  void lights.set(mapping,[...flashes].filter(([p,until])=>p<count()&&until>now).map(([p])=>p));
}
function onPress(event,source){
  if(calibration||event.player>=count())return;
  if(event.color==='red' && source==='Buzz'){
    flashes.set(event.player,performance.now()+900);updateLights();
  }
  if(menu.screen==='animals'){animalInput(event);return;}
  if(menu.screen!=='setup'){
    navigate({type:'input',...event});return;
  }
  hits[event.player]=event.color;
  displayHit(event.player,event.color,source);
}
function renderStatus(){
  const d=input.pads.length?input.pads.length+' elérhető USB-játékvezérlő':'Nyomj meg egy gombot a felismeréshez.';
  if(d!==lastDevice){$('device').textContent=d;lastDevice=d;}
  const complete=mapping.length>=count()*5;
  const connected=complete&&mapping.slice(0,count()*5).every(x=>input.connected(x));
  const status=connected?'A gombkiosztás kész, minden kiválasztott játékos csatlakozik.':complete?'Mentett kiosztás; csatlakoztasd a megfelelő kontrollert.':'A Buzz használatához állítsd be a kiosztást.';
  const display=status+storageWarning;
  if(display!==lastStatus){$('mapping-status').textContent=display;lastStatus=display;}
}
function prompt(){
  const i=calibration.length;
  $('prompt').textContent=(Math.floor(i/5)+1)+'. játékos – '+labels[i%5];
  $('prompt').style.color=({blue:'#2865d8',orange:'#b34b00',green:'#147a48',yellow:'#876500',red:'#c32843'})[colors[i%5]];
  $('progress').value=i;
  $('hint').textContent='Nyomd le, majd engedd fel a kért gombot.';
}
function endCalibration(){
  calibration=null;$('calibration').hidden=true;$('count').disabled=false;
  $('calibrate').disabled=false;renderStatus();
}
function resetTest(){
  flashes.clear();updateLights();renderPlayers();
}
$('count').addEventListener('change',()=>{resetTest();renderStatus();});
$('calibrate').addEventListener('click',()=>{
  resetTest();calibration=[];$('count').disabled=true;$('calibrate').disabled=true;
  $('calibration').hidden=false;$('progress').max=count()*5;prompt();
});
$('cancel').addEventListener('click',endCalibration);
$('reset').addEventListener('click',()=>{if(calibration)endCalibration();resetTest();});
$('lights').addEventListener('click',async()=>{
  $('lights').disabled=true;
  if(await lights.connect()){await lights.clear();}
  $('lights').disabled=Boolean(lights.device);
});
$('fullscreen').addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}
});
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Kilépés a teljes képernyőből':'Teljes képernyő';});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.matches('input,select,textarea'))return;
  const event=keyboardInput(e.key);
  if(event&&!calibration){e.preventDefault();onPress(event,'Billentyűzet');}
});
function poll(){
  const {edges,wasHeld,held}=input.sample();
  if(calibration){
    if(edges.length===1&&!wasHeld&&held.size===1){
      const x=edges[0];
      if(calibration.some(y=>y.pad===x.pad&&y.id===x.id&&y.button===x.button)){
        $('hint').textContent='Ezt a gombot már beállítottad. Próbálj másikat!';
      }else if(calibration.length && (x.pad!==calibration[0].pad||x.id!==calibration[0].id)){
        $('hint').textContent='Ehhez a próbához egyetlen Buzz USB-készletet használj.';
      }else{
        calibration.push(x);
        if(calibration.length===count()*5){
          mapping=calibration;input.setMapping(mapping);
          endCalibration();
          storageWarning=save()?'':' A böngésző nem engedi a beállítás mentését.';
          renderStatus();
        }else prompt();
      }
    }
  }else{
    for(const x of edges){const event=lookup(mapping,x);if(event)onPress(event,'Buzz');}
  }
  let changed=false;
  for(const [p,until] of flashes){if(until<=performance.now()){flashes.delete(p);changed=true;}}
  if(changed)updateLights();
  renderStatus();requestAnimationFrame(poll);
}
window.addEventListener('pagehide',()=>{if(lights.device)void lights.device.sendReport(0,new Uint8Array(7)).catch(()=>{});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){flashes.clear();void lights.clear();stopAnimalAudio();}});
function navigate(action){
  const previous=menu;
  menu=KidsMenu.transition(menu,action);
  if(previous===menu)return;
  if(previous.screen==='setup'&&menu.screen!=='setup'&&calibration)endCalibration();
  if(previous.screen==='animals'&&menu.screen!=='animals')stopAnimalAudio();
  if(previous.screen!=='animals'&&menu.screen==='animals')resetAnimalIntro();
  renderMenu(previous.screen!==menu.screen);
}
function renderMenu(focus=false){
  for(const screen of ['home','preview','setup','animals'])$(screen+'-screen').hidden=menu.screen!==screen;
  $('open-setup').hidden=menu.screen==='setup';
  const world=KidsMenu.worlds.find(w=>w.id===menu.selected);
  for(const card of $('worlds').children){
    const selected=card.dataset.world===menu.selected;
    card.setAttribute('aria-pressed',String(selected));card.classList.toggle('selected',selected);
  }
  $('confirm-world').disabled=!world;
  $('menu-status').textContent=world?world.name+' kiválasztva!':'Válassz egy kalandot!';
  if(menu.screen==='preview'&&world){
    $('preview-age').textContent=world.age;
    $('preview-icon').textContent=world.icon;
    $('preview-title').textContent=world.name;
    $('preview-detail').textContent=world.description;
  }
  if(focus){
    if(menu.screen==='preview')$('preview-title').focus();
    else if(menu.screen==='setup')$('setup-title').focus();
    else if(menu.screen==='animals')$('animal-title').focus();
    else $('worlds').firstElementChild?.focus();
  }
}
function buildMenu(){
  for(const world of KidsMenu.worlds){
    const card=document.createElement('button');
    card.type='button';card.className='world-card '+world.color;card.dataset.world=world.id;
    card.setAttribute('aria-pressed','false');
    for(const [cls,value] of [['world-age',world.age],['world-icon',world.icon],['world-name',world.name],['world-detail',world.detail]]){
      const span=document.createElement('span');span.className=cls;span.textContent=value;
      if(cls==='world-icon')span.setAttribute('aria-hidden','true');
      card.append(span);
    }
    card.addEventListener('click',()=>navigate({type:'select',id:world.id}));
    $('worlds').append(card);
  }
  $('confirm-world').addEventListener('click',()=>navigate({type:'confirm'}));
  $('preview-back').addEventListener('click',()=>navigate({type:'home'}));
  $('setup-back').addEventListener('click',()=>navigate({type:'home'}));
  $('open-setup').addEventListener('click',()=>navigate({type:'setup'}));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.screen!=='home'&&!document.fullscreenElement){
      e.preventDefault();navigate({type:'home'});
    }
  });
  renderMenu();
}
let animalMode='mixed',animalGame=null,animalAudio=null,animalAudioToken=0,animalShowHint=false;
const animalById=id=>AnimalFriends.animals.find(a=>a.id===id);
const mediaFor=id=>AnimalMedia[id];
function stopAnimalAudio(){
  animalAudioToken++;
  if(animalAudio){animalAudio.pause();animalAudio=null;}
}
function playAnimalSound(){
  if(!animalGame||animalGame.phase!=='question')return;
  stopAnimalAudio();
  const token=animalAudioToken;
  const round=animalGame.rounds[animalGame.index];
  $('animal-audio-status').textContent='';
  $('animal-hint').hidden=true;
  const unavailable=()=>{
    if(token!==animalAudioToken)return;
    $('animal-audio-status').textContent='A hang nem indult el. Kattints a hangszóróra!';
    $('animal-hint').hidden=round.mode!=='sound';
  };
  try{
    animalAudio=new Audio(mediaFor(round.id).sound);
    animalAudio.volume=.6;
    animalAudio.addEventListener('error',unavailable,{once:true});
    const result=animalAudio.play();
    if(result&&typeof result.catch==='function')result.catch(unavailable);
  }catch{unavailable();}
}
function setAnimalMode(mode){
  if(!AnimalFriends.modes.includes(mode))return;
  animalMode=mode;
  for(const button of $('animal-modes').querySelectorAll('button')){
    button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  }
}
function resetAnimalIntro(){
  stopAnimalAudio();animalGame=null;animalShowHint=false;
  $('animal-intro').hidden=false;$('animal-play').hidden=true;$('animal-finish').hidden=true;
  setAnimalMode('mixed');
}
function startAnimalGame(){
  animalGame=AnimalFriends.newGame(count(),animalMode);animalShowHint=false;
  renderAnimal(true);
}
function showAnimalTarget(id){
  const target=$('animal-target');target.src=mediaFor(id).image;target.alt=animalById(id).name;target.hidden=false;
}
function renderAnimal(newRound=false){
  if(!animalGame)return;
  $('animal-intro').hidden=true;
  $('animal-play').hidden=animalGame.phase==='finished';
  $('animal-finish').hidden=animalGame.phase!=='finished';
  if(animalGame.phase==='finished'){
    stopAnimalAudio();$('animal-stars').replaceChildren();
    animalGame.stars.forEach((stars,i)=>{
      const p=document.createElement('p');p.textContent=(i+1)+'. játékos   '+'⭐'.repeat(stars);$('animal-stars').append(p);
    });
    $('animal-replay').focus();return;
  }
  const round=animalGame.rounds[animalGame.index];
  const celebrate=animalGame.phase==='celebrate';
  if(newRound){
    $('animal-audio-status').textContent='';$('animal-hint').hidden=true;
    $('animal-progress').replaceChildren();
    for(let i=0;i<animalGame.rounds.length;i++){
      const dot=document.createElement('span');dot.className=i<animalGame.index?'done':i===animalGame.index?'current':'';
      dot.textContent=i<animalGame.index?'★':'●';dot.setAttribute('aria-hidden','true');$('animal-progress').append(dot);
    }
    $('animal-progress').setAttribute('aria-label',(animalGame.index+1)+'. feladat, összesen '+animalGame.rounds.length);
    $('animal-choices').replaceChildren();
    round.choices.forEach((id,i)=>{
      const b=document.createElement('button');b.type='button';b.className='animal-choice '+AnimalFriends.colors[i];
      b.dataset.id=id;b.dataset.color=AnimalFriends.colors[i];b.setAttribute('aria-label',animalById(id).name+' – '+labels[i]);
      const img=document.createElement('img');img.src=mediaFor(id).image;img.alt=animalById(id).name;
      b.append(img);
      b.addEventListener('click',()=>{
        const player=animalGame.correct.findIndex(c=>!c);if(player>=0)answerAnimal(player,b.dataset.color);
      });
      $('animal-choices').append(b);
    });
  }
  $('animal-prompt').textContent=celebrate?'Ügyes vagy!':round.mode==='picture'?'Keresd meg ugyanezt!':'Melyik állatot hallod?';
  $('animal-clue').classList.toggle('celebrate',celebrate);
  const reveal=celebrate||round.mode==='picture'||animalShowHint;
  $('animal-target').hidden=!reveal;
  if(reveal)showAnimalTarget(round.id);
  $('animal-speaker').hidden=celebrate;
  $('animal-next').hidden=!celebrate;
  $('animal-players').replaceChildren();
  animalGame.stars.forEach((stars,i)=>{
    const p=document.createElement('div');p.className='animal-player'+(animalGame.correct[i]?' solved':'');
    const who=document.createElement('span');who.textContent=(i+1)+'. játékos';
    const star=document.createElement('strong');star.textContent='⭐ '+stars;
    const mood=document.createElement('span');mood.textContent=animalGame.correct[i]?'😊':animalGame.feedback[i]==='try'?'🙂':'🐾';
    p.append(who,star,mood);$('animal-players').append(p);
  });
  for(const b of $('animal-choices').children){
    b.disabled=celebrate;b.classList.toggle('right-choice',celebrate&&b.dataset.id===round.id);
  }
  if(celebrate){
    stopAnimalAudio();$('animal-audio-status').textContent='';$('animal-hint').hidden=true;
    $('animal-feedback').textContent='Szuper! Csillagot gyűjtöttetek!';$('animal-next').focus();
  }else if(newRound){
    $('animal-feedback').textContent='';
    if(round.mode==='sound')playAnimalSound();
  }
}
function answerAnimal(player,color){
  const previous=animalGame;animalGame=AnimalFriends.answer(animalGame,player,color);
  if(animalGame===previous)return;
  renderAnimal();
  if(animalGame.phase==='question'){
    $('animal-feedback').textContent=animalGame.feedback[player]==='good'?'Nagyszerű! ⭐':'Semmi baj, próbáld újra! 🙂';
  }
}
function advanceAnimal(){
  if(!animalGame||animalGame.phase!=='celebrate')return;
  stopAnimalAudio();animalGame=AnimalFriends.next(animalGame);animalShowHint=false;renderAnimal(true);
}
function animalInput({player,color}){
  if(!animalGame){
    if(player!==0)return;
    if(color==='red')startAnimalGame();
    else {const mode={blue:'picture',orange:'sound',green:'mixed'}[color];if(mode)setAnimalMode(mode);}
    return;
  }
  if(color==='red'){
    if(animalGame.phase==='celebrate')advanceAnimal();
    else if(animalGame.phase==='finished'&&player===0)resetAnimalIntro();
    else if(animalGame.phase==='question')playAnimalSound();
    return;
  }
  answerAnimal(player,color);
}
for(const button of $('animal-modes').querySelectorAll('button'))button.addEventListener('click',()=>setAnimalMode(button.dataset.mode));
$('animal-start').addEventListener('click',startAnimalGame);
$('animal-speaker').addEventListener('click',playAnimalSound);
$('animal-hint').addEventListener('click',()=>{animalShowHint=true;renderAnimal();});
$('animal-next').addEventListener('click',advanceAnimal);
$('animal-replay').addEventListener('click',resetAnimalIntro);
$('animal-home').addEventListener('click',()=>navigate({type:'home'}));
buildMenu();renderPlayers();poll();
