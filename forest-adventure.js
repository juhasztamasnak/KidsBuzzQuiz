'use strict';
(function(root){
  const colors=['blue','orange','green','yellow'];
  const colorNames={blue:'kék',orange:'narancssárga',green:'zöld',yellow:'sárga'};
  const item=(id,icon,label,extra={})=>({id,icon,label,...extra});
  const animals=[
    item('fox','🦊','róka'),item('owl','🦉','bagoly'),item('squirrel','🐿️','mókus'),
    item('hedgehog','🦔','süni'),item('rabbit','🐇','nyuszi'),item('deer','🦌','őz'),
    item('bird','🐦','madár'),item('frog','🐸','béka'),item('spider','🕷️','pók')
  ];
  const byId=id=>animals.find(x=>x.id===id);
  const shuffle=(list,rng)=>{const copy=list.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;};
  const pick=(list,rng)=>list[Math.floor(rng()*list.length)];
  const round=(details,correct,others,rng)=>({...details,correct:correct.id,choices:shuffle([correct,...shuffle(others.filter(x=>x.id!==correct.id),rng).slice(0,3)],rng)});
  const foods=[
    {animal:'squirrel',food:item('nut','🌰','mogyoró'),prompt:'Mit gyűjt a mókus?'},
    {animal:'rabbit',food:item('carrot','🥕','répa'),prompt:'Melyik ennivalót adhatjuk a nyuszinak a mesében?'},
    {animal:'bird',food:item('seed','🌻','napraforgómag'),prompt:'Melyik ennivalót találja a madár a napraforgóban?'}
  ];
  const objects=[item('boot','👢','csizma'),item('ball','⚽','labda'),item('umbrella','☂️','esernyő'),item('book','📕','könyv'),item('hat','🧢','sapka'),item('car','🚗','kisautó')];
  const homes=[
    {animal:'bird',home:item('nest','🪺','fészek'),prompt:'Hol vannak biztonságban a madár tojásai?'},
    {animal:'spider',home:item('web','🕸️','pókháló'),prompt:'Melyiket szövi a pók?'},
    {animal:'frog',home:item('pond','🪷','tavirózsás tó'),prompt:'Melyik vizes helyre ugrik a béka?'}
  ];
  const shapes=[item('circle','','kör',{shape:'circle'}),item('square','','négyzet',{shape:'square'}),item('triangle','','háromszög',{shape:'triangle'}),item('diamond','','rombusz',{shape:'diamond'})];
  const hues=[item('blue','','kék',{hue:'#2375e9'}),item('orange','','narancssárga',{hue:'#f68023'}),item('green','','zöld',{hue:'#20a95c'}),item('yellow','','sárga',{hue:'#ffcc23'})];
  const recognition=[
    {animal:'hedgehog',clue:'🍂',prompt:'Melyik állatnak van tüskés háta?'},
    {animal:'owl',clue:'🌙',prompt:'Melyik madár huhog éjszaka?'},
    {animal:'rabbit',clue:'🥕',prompt:'Melyik állatnak hosszú a füle?'},
    {animal:'fox',clue:'🍁',prompt:'Melyik állatnak van bozontos, vörös farka?'}
  ];
  const sea=[item('octopus','🐙','polip'),item('dolphin','🐬','delfin'),item('shark','🦈','cápa')];
  const stages=[['🔎','Ismerd fel!'],['🌰','Uzsonna'],['🏡','Hazatalálás'],['🎨','Színek'],['🧩','Formák'],['🐾','Számolás'],['🌳','Erdőlakók']];
  function makeRounds(rng=Math.random,mode='full'){
    const who=pick(recognition,rng),food=pick(foods,rng),home=pick(homes,rng),hue=pick(hues,rng),shape=pick(shapes,rng);
    const quantity=2+Math.floor(rng()*3),countAnimal=pick([byId('rabbit'),byId('squirrel'),byId('bird')],rng);
    const counts=[1,2,3,4].map(n=>item(String(n),'',String(n),{dots:n}));
    const forest=pick(animals.filter(a=>['fox','deer','squirrel','hedgehog','owl'].includes(a.id)),rng);
    const base=[
      round({type:'recognize',prompt:who.prompt,clue:who.clue},byId(who.animal),animals,rng),
      round({type:'food',prompt:food.prompt,hero:byId(food.animal).icon,clue:'🥣'},food.food,objects,rng),
      round({type:'home',prompt:home.prompt,hero:byId(home.animal).icon,clue:'🏡'},home.home,[...homes.map(x=>x.home),item('tent','⛺','sátor')],rng),
      {type:'color',prompt:'Melyik gomba ugyanolyan színű, mint a zászló?',hue:hue.hue,correct:hue.id,choices:hues.slice()},
      round({type:'shape',prompt:'Melyik darab illik a híd nyílásába?',shape:shape.shape},shape,shapes,rng),
      round({type:'count',prompt:'Hány állat van a tisztáson?',hero:countAnimal.icon,quantity},counts[quantity-1],counts,rng),
      round({type:'group',prompt:'Melyik állattal találkozhatunk az erdőben?',clue:'🌳'},forest,sea,rng)
    ];
    if(mode==='short')return base;
    const pair=shuffle(animals,rng).slice(0,2);
    const weather=[item('sun','☀️','nap'),item('rain','🌧️','eső'),item('snow','❄️','hó'),item('wind','💨','szél')];
    const action=pick([['Mikor használunk esernyőt?','rain','☂️'],['Mikor építhetünk hóembert?','snow','⛄'],['Mi fújja a leveleket?','wind','🍂']],rng);
    const sizes=[item('mouse','🐁','egér'),item('elephant','🐘','elefánt'),item('rabbit','🐇','nyúl'),item('cat','🐈','macska')];
    const sizeGoal=pick([['Melyik állat a legnagyobb?',sizes[1]],['Melyik állat a legkisebb?',sizes[0]]],rng);
    const expanded=[...base,
      round({type:'pattern',title:'Állatos minta',prompt:'Melyik állat jön a sorban?',clue:pair[0].icon+' '+pair[1].icon+' '+pair[0].icon+' ❓'},pair[1],animals,rng),
      round({type:'weather',title:'Milyen idő van?',prompt:action[0],clue:action[2]},weather.find(x=>x.id===action[1]),weather,rng),
      round({type:'size',title:'Kicsi és nagy',prompt:sizeGoal[0],clue:'🔍'},sizeGoal[1],sizes,rng),
      round({type:'group',title:'Vízi világ',prompt:'Melyik állat él a tengerben?',clue:'🌊'},pick(sea,rng),animals.filter(x=>['fox','deer','squirrel','hedgehog','owl'].includes(x.id)),rng)
    ];
    return mode==='theme'?expanded.filter(r=>["recognize","food","home","weather","group"].includes(r.type)):expanded;
  }
  function newGame(players,rng=Math.random,mode='full'){
    if(!Number.isInteger(players)||players<1||players>4)throw Error('Invalid players');
    return {players,rounds:makeRounds(rng,mode),index:0,correct:Array(players).fill(false),stars:Array(players).fill(0),phase:'question'};
  }
  function answer(state,player,color){
    if(state.phase!=='question'||!Number.isInteger(player)||player<0||player>=state.players||state.correct[player]||!colors.includes(color))return state;
    const r=state.rounds[state.index],hit=r.choices[colors.indexOf(color)].id===r.correct;
    if(!hit)return {...state,last:{player,hit}};
    const correct=state.correct.slice(),stars=state.stars.slice();correct[player]=true;stars[player]++;
    return {...state,correct,stars,last:{player,hit},phase:correct.every(Boolean)?'celebrate':'question'};
  }
  function next(state){
    if(state.phase!=='celebrate')return state;
    if(state.index===state.rounds.length-1)return {...state,phase:'finished'};
    return {...state,index:state.index+1,correct:Array(state.players).fill(false),last:null,phase:'question'};
  }
  const api={colors,colorNames,stages,makeRounds,newGame,answer,next};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ForestAdventure=api;
})(globalThis);


