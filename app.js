'use strict';
const {colors,labels,keyboard,validMapping,lookup,keyboardInput,BuzzInput,BuzzLights}=KidsBuzz;
const $=id=>document.getElementById(id);
const input=new BuzzInput();
const storage='kidsbuzzquiz.controls.v1';
let menu=KidsMenu.initial();
let childNav=null, menuLight=false, pendingRedKey=null, pendingRedPad=null;
let mapping=[], calibration=null, hits=[], flashes=new Map(), lastDevice='', lastStatus='', storageWarning='';
try{
  const saved=JSON.parse(localStorage.getItem(storage)||'[]');
  if(validMapping(saved)) mapping=saved;
}catch{}
input.setMapping(mapping);
if(mapping.length) $('count').value=String(mapping.length/5);
const count=()=>Number($('count').value);
const quizCountIds=['farm-count','forest-count','detective-count','junior-count','frog-count','meteor-count','safari-count','number-count','fishing-count'];
function syncQuizCounts(){for(const id of quizCountIds)$(id).value=String(count());}
function setCount(n){
  if(!Number.isInteger(n)||n<1||n>4)return;
  $('count').value=String(n);syncQuizCounts();resetTest();renderStatus();
}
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
  void lights.set(mapping,[...new Set([...flashes].filter(([p,until])=>p<count()&&until>now).map(([p])=>p).concat(menuLight?[0]:[]))]);
}
function onPress(event,source){
  globalThis.KidsSoundscape?.unlock();
  if(calibration||event.player>=count())return;
  if(event.color==='red' && source==='Buzz'){
    flashes.set(event.player,performance.now()+900);updateLights();
  }
  if(childNav?.press(event))return;
  if(menu.screen==='animals'){farm.input(event);return;}
  if(menu.screen==='forest'){forest.input(event);return;}
  if(menu.screen==='detectives'){detectives.input(event);return;}
  if(menu.screen==='junior'){junior.input(event);return;}
  if(menu.screen==='frog'){frog.input(event);return;}
  if(menu.screen==='meteor'){meteor.input(event);return;}
  if(menu.screen==='safari'){safari.input(event);return;}
  if(menu.screen==='number'){numberGame.input(event);return;}
  if(menu.screen==='fishing'){fishing.input(event);return;}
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
$('count').addEventListener('change',()=>setCount(count()));
for(const id of quizCountIds.slice(0,4))$(id).addEventListener('change',()=>setCount(Number($(id).value)));
syncQuizCounts();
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
for(const [kind,id] of [['narration','narration-volume'],['game','game-volume'],['music','music-volume']]){const slider=$(id),label=$(id+'-value');const update=()=>{label.textContent=Math.round(KidsAudio.get(kind)*100)+'%';};slider.value=String(Math.round(KidsAudio.get(kind)*100));update();slider.addEventListener('input',()=>{KidsAudio.set(kind,Number(slider.value)/100);update();});}
document.addEventListener('pointerdown',e=>{const box=$('audio-settings');if(box.open&&!box.contains(e.target))box.open=false;});
$('fullscreen').addEventListener('click',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}
});
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Kilépés a teljes képernyőből':'Teljes képernyő';});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target.matches('input,select,textarea'))return;
  const event=keyboardInput(e.key);
  if(event&&!calibration){e.preventDefault();if(event.player===0&&event.color==='red'&&childNav?.active()){pendingRedKey=e.key.toLowerCase();redHold.down(performance.now(),childNav.context());}else onPress(event,'Billentyűzet');}
});
document.addEventListener('keyup',e=>{if(pendingRedKey===e.key.toLowerCase()){pendingRedKey=null;redHold.up(performance.now());}});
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
    for(const x of edges){const event=lookup(mapping,x);if(!event)continue;if(event.player===0&&event.color==='red'&&childNav?.active()){pendingRedPad=x;redHold.down(performance.now(),childNav.context());flashes.set(0,performance.now()+900);updateLights();}else onPress(event,'Buzz');}
    if(pendingRedPad){const p=pendingRedPad;const key=p.pad+':'+p.id+':'+p.button;if(!input.connected(p)){pendingRedPad=null;redHold.cancel();}else if(!held.has(key)){pendingRedPad=null;redHold.up(performance.now());}}
    redHold.tick(performance.now());
  }
  let changed=false;
  for(const [p,until] of flashes){if(until<=performance.now()){flashes.delete(p);changed=true;}}
  if(changed)updateLights();
  childNav?.refresh();renderStatus();requestAnimationFrame(poll);
}
window.addEventListener('pagehide',()=>{if(lights.device)void lights.device.sendReport(0,new Uint8Array(7)).catch(()=>{});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){redHold.cancel();pendingRedKey=null;pendingRedPad=null;flashes.clear();void lights.clear();farm.stopAudio();forest.stopAudio();detectives.stopAudio();junior.stopAudio();frog.pause();meteor.pause();safari.pause();fishing.pause();}else if(childNav?.paused()){}else if(menu.screen==='frog'){frog.resume();}else if(menu.screen==='meteor'){meteor.resume();}else if(menu.screen==='safari'){safari.resume();}else if(menu.screen==='fishing'){fishing.resume();}});
const narratedMinigames=['frog','meteor','safari','number','fishing'];
function speakRules(id){
  const note=$(id+'-rules-note');note.hidden=true;
  globalThis.QuizNarration?.rules(id,{onMissing:()=>{note.hidden=false;}});
}
function navigate(action){
  const previous=menu;
  menu=KidsMenu.transition(menu,action);
  if(previous===menu)return;
  if(previous.screen!==menu.screen)globalThis.QuizNarration?.stop();
  if(previous.screen==='setup'&&menu.screen!=='setup'&&calibration)endCalibration();
  if(previous.screen==='animals'&&menu.screen!=='animals')farm.stopAudio();
  if(previous.screen!=='animals'&&menu.screen==='animals')farm.reset();
  if(previous.screen==='forest'&&menu.screen!=='forest')forest.stopAudio();
  if(previous.screen!=='forest'&&menu.screen==='forest')forest.reset();
  if(previous.screen==='detectives'&&menu.screen!=='detectives')detectives.stopAudio();
  if(previous.screen!=='detectives'&&menu.screen==='detectives')detectives.reset();
  if(previous.screen==='junior'&&menu.screen!=='junior')junior.stopAudio();
  if(previous.screen!=='junior'&&menu.screen==='junior')junior.reset();
  if(previous.screen==='frog'&&menu.screen!=='frog')frog.stop();
  if(previous.screen!=='frog'&&menu.screen==='frog')frog.reset();
  if(previous.screen==='meteor'&&menu.screen!=='meteor')meteor.stop();
  if(previous.screen!=='meteor'&&menu.screen==='meteor')meteor.reset();
  if(previous.screen==='safari'&&menu.screen!=='safari')safari.stop();
  if(previous.screen!=='safari'&&menu.screen==='safari')safari.reset();
  if(previous.screen!=='number'&&menu.screen==='number')numberGame.reset();
  if(previous.screen==='fishing'&&menu.screen!=='fishing')fishing.stop();
  if(previous.screen!=='fishing'&&menu.screen==='fishing')fishing.reset();
  renderMenu(previous.screen!==menu.screen);
  childNav?.refresh();
}
function renderMenu(focus=false){
  for(const screen of ['home','preview','setup','animals','forest','detectives','junior','frog','arcade','arcade-more','meteor','safari','number','fishing'])$(screen+'-screen').hidden=menu.screen!==screen;
  $('open-setup').hidden=menu.screen==='setup';
  const world=KidsMenu.worlds.find(w=>w.id===menu.selected);
  for(const card of $('worlds').children){
    const selected=card.dataset.world===menu.selected;
    card.setAttribute('aria-pressed',String(selected));card.classList.toggle('selected',selected);
  }
  $('confirm-world').disabled=false;
  $('confirm-world').textContent=world?'🔴 Buzz – Tovább':'🔴 Buzz – Minijátékok';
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
    else if(menu.screen==='forest')$('forest-title').focus();
    else if(menu.screen==='junior')document.getElementById('junior-title').focus();
    else if(menu.screen==='frog')$('frog-title').focus();
    else if(menu.screen==='meteor')$('meteor-title').focus();
    else if(menu.screen==='safari')$('safari-title').focus();
    else if(menu.screen==='number')$('number-title').focus();
    else if(menu.screen==='fishing')$('fishing-title').focus();
    else if(menu.screen==='arcade-more')$('arcade-more-title').focus();
    else if(menu.screen==='arcade')$('arcade-title').focus();
    else if(menu.screen==='detectives')$('detective-title').focus();
    else $('worlds').firstElementChild?.focus();
  }
}
function buildMenu(){
  for(const id of narratedMinigames)$(id+'-rules-speak').onclick=()=>speakRules(id);
  for(const world of KidsMenu.worlds){
    const card=document.createElement('button');
    card.type='button';card.className='world-card '+world.color;card.dataset.world=world.id;
    card.setAttribute('aria-pressed','false');
    for(const [cls,value] of [['world-age',world.age],['world-icon',world.icon],['world-name',world.name],['world-detail',world.detail]]){
      const span=document.createElement('span');span.className=cls;span.textContent=value;
      if(cls==='world-icon')span.setAttribute('aria-hidden','true');
      card.append(span);
    }
    card.addEventListener('click',()=>navigate({type:'open-world',id:world.id}));
    $('worlds').append(card);
  }
  $('frog-launch').addEventListener('click',()=>navigate({type:'frog'}));
  $('meteor-launch').addEventListener('click',()=>navigate({type:'meteor'}));
  $('arcade-frog').addEventListener('click',()=>navigate({type:'frog'}));
  $('arcade-meteor').addEventListener('click',()=>navigate({type:'meteor'}));
  $('safari-launch').addEventListener('click',()=>navigate({type:'safari'}));
  $('arcade-safari').addEventListener('click',()=>navigate({type:'safari'}));
  $('number-launch').addEventListener('click',()=>navigate({type:'number'}));
  $('arcade-number').addEventListener('click',()=>navigate({type:'number'}));
  $('fishing-launch').addEventListener('click',()=>navigate({type:'fishing'}));
  $('arcade-fishing').addEventListener('click',()=>navigate({type:'fishing'}));
  $('arcade-more').addEventListener('click',()=>navigate({type:'arcade-more'}));
  $('arcade-more-back').addEventListener('click',()=>navigate({type:'home'}));
  $('arcade-back').addEventListener('click',()=>navigate({type:'home'}));
  $('confirm-world').addEventListener('click',()=>navigate({type:'input',player:0,color:'red'}));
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
const farm=FarmUI.create({count,onHome:()=>navigate({type:'home'})});
const forest=ForestUI.create({count,onHome:()=>navigate({type:'home'})});
const detectives=DetectiveUI.create({count,onHome:()=>navigate({type:'home'})});
const junior=JuniorUI.create({count,onHome:()=>navigate({type:'home'})});
const frog=FrogUI.create({count,setCount,onHome:()=>navigate({type:'home'})});
const meteor=MeteorUI.create({count,setCount,onHome:()=>navigate({type:'home'})});
const safari=SafariUI.create({count,setCount,onHome:()=>navigate({type:'home'})});
const numberGame=NumberUI.create({count,setCount,onHome:()=>navigate({type:'home'})});
const fishing=FishingUI.create({count,setCount,onHome:()=>navigate({type:'home'})});
buildMenu();renderPlayers();
const gameUIs={animals:farm,forest,detectives,junior,frog,meteor,safari,number:numberGame,fishing};
childNav=ChildNavUI.create({getScreen:()=>menu.screen,getGame:id=>gameUIs[id],navigate,count,setCount,lights:on=>{if(menuLight!==on){menuLight=on;updateLights();}}});
const redHold=ChildNav.createHold({short:context=>{if(childNav.context()===context)onPress({player:0,color:'red'},'Billentyűzet');},long:context=>{if(childNav.context()===context)childNav.pause();},progress:r=>childNav.progress(r)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)redHold.cancel();});
window.addEventListener('blur',()=>{redHold.cancel();pendingRedKey=null;pendingRedPad=null;});
document.addEventListener('pointerdown',()=>globalThis.KidsSoundscape?.unlock());
document.addEventListener('keydown',()=>globalThis.KidsSoundscape?.unlock());
document.addEventListener('visibilitychange',()=>globalThis.KidsSoundscape?.visibility(document.hidden));
window.addEventListener('pagehide',()=>globalThis.KidsSoundscape?.visibility(true));
window.addEventListener('pageshow',()=>{if(!document.hidden)globalThis.KidsSoundscape?.visibility(false);});
childNav.refresh();poll();
if(Object.keys(globalThis.QuizNeuralIndex||{}).length) $('neural-attribution').hidden=false;

