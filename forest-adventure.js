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
  const objects=[item('boot','👢','csizma'),item('ball','⚽','labda'),item('umbrella','☂️','esernyő')];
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
  function makeRounds(rng=Math.random){
    const who=pick(recognition,rng),food=pick(foods,rng),home=pick(homes,rng),hue=pick(hues,rng),shape=pick(shapes,rng);
    const quantity=2+Math.floor(rng()*3),countAnimal=pick([byId('rabbit'),byId('squirrel'),byId('bird')],rng);
    const counts=[1,2,3,4].map(n=>item(String(n),'',String(n),{dots:n}));
    const forest=pick(animals.filter(a=>['fox','deer','squirrel','hedgehog','owl'].includes(a.id)),rng);
    return [
      round({type:'recognize',prompt:who.prompt,clue:who.clue},byId(who.animal),animals,rng),
      round({type:'food',prompt:food.prompt,hero:byId(food.animal).icon,clue:'🥣'},food.food,objects,rng),
      round({type:'home',prompt:home.prompt,hero:byId(home.animal).icon,clue:'🏡'},home.home,[...homes.map(x=>x.home),item('tent','⛺','sátor')],rng),
      round({type:'color',prompt:'Melyik gomba ugyanolyan színű, mint a zászló?',hue:hue.hue},hue,hues,rng),
      round({type:'shape',prompt:'Melyik darab illik a híd nyílásába?',shape:shape.shape},shape,shapes,rng),
      round({type:'count',prompt:'Hány állat van a tisztáson?',hero:countAnimal.icon,quantity},counts[quantity-1],counts,rng),
      round({type:'group',prompt:'Melyik állattal találkozhatunk az erdőben?',clue:'🌳'},forest,sea,rng)
    ];
  }
  function newGame(players,rng=Math.random){
    if(!Number.isInteger(players)||players<1||players>4)throw Error('Invalid players');
    return {players,rounds:makeRounds(rng),index:0,correct:Array(players).fill(false),stars:Array(players).fill(0),phase:'question'};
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
  const narrationPrompts=()=>[
    ...recognition.map(r=>r.prompt),...foods.map(r=>r.prompt),...homes.map(r=>r.prompt),
    'Melyik gomba ugyanolyan színű, mint a zászló?',
    'Melyik darab illik a híd nyílásába?',
    'Hány állat van a tisztáson?',
    'Melyik állattal találkozhatunk az erdőben?'
  ];
  const api={colors,colorNames,stages,makeRounds,newGame,answer,next,narrationPrompts};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ForestAdventure=api;
})(globalThis);



