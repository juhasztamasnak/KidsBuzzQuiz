'use strict';
(function(root){
  const colors=['blue','orange','green','yellow'];
  const names={blue:'kék',orange:'narancssárga',green:'zöld',yellow:'sárga'};
  const animals=[
    ['dog','🐶','Kutya'],['cat','🐱','Cica'],['cow','🐮','Tehén'],['sheep','🐑','Bárány'],['pig','🐷','Malac'],['rooster','🐓','Kakas'],['bird','🐦','Madár'],
    ['fox','🦊','Róka'],['owl','🦉','Bagoly'],['rabbit','🐰','Nyúl'],['frog','🐸','Béka'],['bee','🐝','Méh']
  ].map(([id,icon,label])=>({id,icon,label,animal:id}));
  const shuffle=(a,rng)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const pick=(a,rng)=>a[Math.floor(rng()*a.length)];
  const number=n=>({id:String(n),label:String(n),icon:String(n),number:n});
  const question=(data,solution,pool,rng)=>({...data,correct:solution.id,choices:shuffle([solution,...shuffle(pool.filter(x=>x.id!==solution.id),rng).slice(0,3)],rng)});
  const find=id=>animals.find(a=>a.id===id);
  function makeRounds(rng=Math.random,mode='full'){
    const row=shuffle(animals,rng).slice(0,4),position=Math.floor(rng()*4);
    const missing=shuffle(animals,rng).slice(0,4),gone=Math.floor(rng()*4);
    const [a,b]=shuffle(animals,rng).slice(0,2);
    const first=2+Math.floor(rng()*4),second=1+Math.floor(rng()*3);
    const total=5+Math.floor(rng()*4),leave=1+Math.floor(rng()*3);
    const nums=Array.from({length:10},(_,i)=>number(i+1));
    const remaining=total-leave;
    // Plausible alternatives: the original count, one too few and one too many.
    // A Set avoids duplicates (e.g. total === remaining+1).
    const subtractChoices=[...new Set([remaining,total,remaining-1,remaining+1,leave,remaining+2])].filter(n=>n>0&&n<=10).slice(0,4).map(number);
    const clueSets=[
      {answer:'bee',clue:['🌼','🍯'],prompt:'Virágokra száll, és mézet készít. Ki az?',options:['bee','rabbit','cat','frog']},
      {answer:'owl',clue:['🌙','🌳'],prompt:'Éjjel repül, és huhog. Ki az?',options:['owl','cow','sheep','pig']},
      {answer:'frog',clue:['💧','🪷'],prompt:'A tóban él, ugrál és brekeg. Ki az?',options:['frog','dog','rooster','bee']},
      {answer:'rabbit',clue:['🥕','👂'],prompt:'Hosszú a füle, szeret ugrálni. Ki az?',options:['rabbit','bee','cow','owl']}
    ];
    const clue=pick(clueSets,rng);
    const oddSets=[['bee','owl','bird','cow'],['cow','sheep','rabbit','bee'],['pig','dog','cat','owl']];
    const odd=pick(oddSets,rng).map(find);
    const countAnimal=pick(animals,rng),minusAnimal=pick(animals,rng);
    const base=[
      question({type:'memory',title:'Titkos állatsor',study:row,studyPrompt:'Jegyezd meg az állatok sorrendjét!',prompt:'Melyik állat volt a(z) '+(position+1)+'. helyen?',display:row.map((_,i)=>({label:String(i+1),icon:i===position?'?':'•'})),focus:position},row[position],row,rng),
      question({type:'clue',title:'Két nyom',prompt:clue.prompt,display:clue.clue.map(icon=>({icon,label:''}))},find(clue.answer),clue.options.map(find),rng),
      question({type:'add',title:'Megérkeztek a barátok',prompt:'Hány állat van most összesen?',animal:countAnimal,groups:[first,second]},number(first+second),nums,rng),
      question({type:'pattern',title:'A titkos minta',prompt:'Melyik állat következik a sorban?',display:[a,b,a,b,{icon:'?',label:''}]},a,animals,rng),
      question({type:'missing',title:'Eltűnt egy állat',study:missing,studyPrompt:'Jegyezd meg, kik vannak a képeken!',prompt:'Melyik állat tűnt el?',display:missing.filter((_,i)=>i!==gone)},missing[gone],animals.filter(x=>!missing.includes(x)||x===missing[gone]),rng),
      question({type:'subtract',title:'Hazafelé',prompt:total+' állat játszik együtt. '+leave+' hazamegy. Hány állat marad?',animal:minusAnimal,total,leaving:leave,remaining},number(remaining),subtractChoices,rng),
      question({type:'odd',title:'Ki a kakukktojás?',prompt:odd[3].id==='cow'?'Melyik állat nem tud repülni?':odd[3].id==='bee'?'Melyik állatnak van hat lába?':'Melyik állat tud repülni?',display:[]},odd[3],odd,rng),
      question({type:'pattern',title:'Az utolsó kód',prompt:'Mi jön a kérdőjel helyére?',display:[a,a,b,a,a,{icon:'?',label:''}]},b,animals,rng)
    ];
    if(mode==='short')return base;
    const count=3+Math.floor(rng()*6), distractor=pick(animals.filter(x=>x.id!==countAnimal.id),rng);
    const mixed=shuffle([...Array(count).fill(countAnimal),...Array(2).fill(distractor)],rng);
    const third=pick(animals.filter(x=>x.id!==a.id&&x.id!==b.id),rng);
    const compare=shuffle([number(2),number(4),number(6),number(8)],rng);
    const habitats=[{id:'pond',icon:'🌊',label:'tó'},{id:'tree',icon:'🌳',label:'fa'},{id:'house',icon:'🏠',label:'ház'},{id:'flower',icon:'🌻',label:'virág'}];
    const habitat=pick([['frog','Melyik helyen úszkál a béka?','pond'],['owl','Hol rakhat fészket a bagoly?','tree'],['bee','Honnan gyűjt nektárt a méh?','flower']],rng);
    const expanded=[...base,
      question({type:'filter-count',title:'Csak a kiválasztott állat!',prompt:'Hány ilyen állat van: '+countAnimal.label+'?',display:mixed},number(count),nums,rng),
      question({type:'compare',title:'Számnyomozó',prompt:'Melyik a legnagyobb szám?',display:compare},number(8),compare,rng),
      question({type:'habitat',title:'Élőhely',prompt:habitat[1],display:[find(habitat[0])]},habitats.find(x=>x.id===habitat[2]),habitats,rng),
      question({type:'pattern',title:'Három elemű kód',prompt:'Melyik állat következik?',display:[a,b,third,a,b,{icon:'?',label:''}]},third,animals,rng)
    ];
    return mode==='theme'?expanded.filter(r=>["memory","missing","pattern"].includes(r.type)):expanded;
  }
  function newGame(players,rng=Math.random,mode='full'){
    if(!Number.isInteger(players)||players<1||players>4)throw Error('Invalid players');
    const rounds=makeRounds(rng,mode);
    return {players,rounds,index:0,solved:Array(players).fill(false),stars:Array(players).fill(0),phase:'study',last:null};
  }
  function reveal(state){return state.phase==='study'?{...state,phase:'question'}:state;}
  function answer(state,player,color){
    if(state.phase!=='question'||!Number.isInteger(player)||player<0||player>=state.players||state.solved[player]||!colors.includes(color))return state;
    const hit=state.rounds[state.index].choices[colors.indexOf(color)].id===state.rounds[state.index].correct;
    if(!hit)return {...state,last:{player,hit}};
    const solved=state.solved.slice(),stars=state.stars.slice();solved[player]=true;stars[player]++;
    return {...state,solved,stars,last:{player,hit},phase:solved.every(Boolean)?'celebrate':'question'};
  }
  function next(state){
    if(state.phase!=='celebrate')return state;
    if(state.index===state.rounds.length-1)return {...state,phase:'finished'};
    const index=state.index+1;
    return {...state,index,phase:state.rounds[index].study?'study':'question',solved:Array(state.players).fill(false),last:null};
  }
  const api={colors,names,makeRounds,newGame,reveal,answer,next};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AnimalDetectives=api;
})(globalThis);

