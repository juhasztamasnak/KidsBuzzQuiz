'use strict';
(function(root){
  const animals=[
  {
    "id": "dog",
    "name": "Kutya",
    "emoji": "🐶",
    "call": "vau-vau"
  },
  {
    "id": "cat",
    "name": "Cica",
    "emoji": "🐱",
    "call": "miau"
  },
  {
    "id": "cow",
    "name": "Tehén",
    "emoji": "🐮",
    "call": "múú"
  },
  {
    "id": "sheep",
    "name": "Bárány",
    "emoji": "🐑",
    "call": "béé"
  },
  {
    "id": "rooster",
    "name": "Kakas",
    "emoji": "🐓",
    "call": "kukurikú"
  },
  {
    "id": "bird",
    "name": "Madár",
    "emoji": "🐦",
    "call": "csip-csip"
  },
  {
    "id": "pig",
    "name": "Malac",
    "emoji": "🐷",
    "call": "röf-röf"
  }
];
  const colors=['blue','orange','green','yellow'];
  const colorNames={blue:'kék',orange:'narancssárga',green:'zöld',yellow:'sárga'};
  const food={dog:['bone','🦴','csont'],cat:['fish','🐟','hal'],cow:['grass','🌿','fű'],sheep:['grass','🌿','fű'],pig:['apple','🍎','alma'],rooster:['corn','🌽','kukorica'],bird:['seed','🌻','mag']};
  const homes={dog:['kennel','🏠','kutyaház'],bird:['nest','🪺','fészek'],cow:['barn','🏡','istálló'],pig:['sty','🟫','malacól'],sheep:['meadow','🌳','legelő']};
  const tools=[['water','🚿','Zuhany'],['sponge','🧽','Szivacs'],['towel','🟨','Törölköző'],['brush','🪮','Kefe']];
  const washPrompts=['Vizezd be a malacot!','Szappanozd meg a malacot!','Töröld szárazra!','Fésüld meg!'];
  const shuffle=(items,rng=Math.random)=>{
    const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
  };
  const pick=(items,rng)=>items[Math.floor(rng()*items.length)];
  const animalChoice=a=>({id:a.id,animal:a.id,label:a.name});
  const item=([id,icon,label])=>({id,icon,label});
  const withChoices=(round,correct,other,rng)=>({...round,correct:correct.id,choices:shuffle([correct,...shuffle(other.filter(x=>x.id!==correct.id),rng).slice(0,3)],rng)});
  function makeRounds(rng=Math.random,mode='full'){
    const sound=pick(animals,rng),feed=pick(animals,rng),train=pick(animals,rng),egg=pick(animals.filter(a=>['rooster','bird'].includes(a.id)),rng),home=pick(animals.filter(a=>homes[a.id]),rng);
    const soundRound=withChoices({type:'sound',animal:sound.id,title:'Ki bújt el?',prompt:'Hallgasd meg! Ki bújt el a pajtában?'},animalChoice(sound),animals.map(animalChoice),rng);
    const feedChoices=[...Object.values(food).map(item),item(['ball','⚽','labda']),item(['shoe','👟','cipő']),item(['toy','🧸','mackó']),item(['hat','🧢','sapka']),item(['book','📕','könyv']),item(['car','🚗','kisautó']),item(['sock','🧦','zokni'])].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
    // Keep the intended food unambiguous: three non-food objects.
    const feedRound=withChoices({type:'feed',animal:feed.id,title:'Etessük meg!',prompt:'Éhes '+feed.name.toLowerCase()+'. Melyik az ennivaló?'},item(food[feed.id]),feedChoices.filter(x=>['ball','shoe','toy','hat','book','car','sock'].includes(x.id)),rng);
    const wagon=pick(colors,rng);
    const trainRound={type:'train',animal:train.id,title:'Állati kisvonat',prompt:'Melyik '+colorNames[wagon]+' kocsiba üljön az állat?',correct:wagon,choices:colors.map(c=>({id:c,label:colorNames[c],color:c}))};
    const eggRound=withChoices({type:'egg',animal:egg.id,title:'Mi van a tojásban?',prompt:'Melyik állat kelhet ki a tojásból?'},animalChoice(egg),animals.filter(a=>!['bird','rooster'].includes(a.id)).map(animalChoice),rng);
    const homeRound=withChoices({type:'home',animal:home.id,title:'Találj haza!',prompt:'Hol van a '+home.name.toLowerCase()+' otthona?'},item(homes[home.id]),[...Object.values(homes).filter(h=>!['kennel','barn','sty'].includes(h[0])).map(item),item(['pond','🌊','tó']),item(['tree','🌲','fa'])],rng);
    // Fixed tool positions across all four bath steps.
    const washChoices=shuffle(tools.map(item),rng);
    const wash=tools.map(([id],step)=>({type:'wash',step,animal:'pig',title:'Fürdessük meg!',prompt:washPrompts[step],correct:id,choices:washChoices}));
    const base=[soundRound,feedRound,trainRound,eggRound,homeRound,...wash];
    if(mode==='short')return base;
    const clues=[['dog','Melyik állat ugat?','🦴'],['cat','Melyik állat nyávog?','🧶'],['cow','Melyik állat ad tejet a farmon?','🥛'],['sheep','Melyik állatnak van gyapja?','🧶'],['pig','Melyik állat röfög?','🟫']];
    const clue=pick(clues,rng), target=animals.find(a=>a.id===clue[0]);
    const n=1+Math.floor(rng()*4), counted=pick(animals,rng);
    const sizes=[item(['small','🐁','egér']),item(['large','🐘','elefánt']),item(['medium','🐈','macska']),item(['tiny','🐜','hangya'])];
    const objects=[item(['boot','👢','csizma']),item(['umbrella','☂️','esernyő']),item(['hat','🧢','sapka']),item(['ball','⚽','labda']),item(['cup','🥤','pohár'])];
    const sizeGoal=pick([['Melyik a legnagyobb állat?',sizes[1]],['Melyik a legkisebb állat?',sizes[3]]],rng);
    const weather=pick([['Esik az eső. Melyiket nyitod ki, hogy száraz maradj?', 'umbrella','🌧️'],['Melyikkel tudsz focizni?','ball','🥅'],['Melyikből ihatsz?','cup','💧']],rng);
    const expanded=[...base,
      withChoices({type:'recognize',title:'Ki lehet az?',prompt:clue[1],clue:clue[2]},animalChoice(target),animals.map(animalChoice),rng),
      withChoices({type:'count',title:'Számoljuk meg!',prompt:'Hány állatot látsz?',animal:counted.id,quantity:n},{id:String(n),label:String(n),dots:n},[1,2,3,4].map(d=>({id:String(d),label:String(d),dots:d})),rng),
      withChoices({type:'size',title:'Óriás és apróság',prompt:sizeGoal[0],clue:'🔍'},sizeGoal[1],sizes,rng),
      withChoices({type:'object',title:'Segíts a farmon!',prompt:weather[0],clue:weather[2]},objects.find(o=>o.id===weather[1]),objects,rng)
    ];
    return mode==='theme'?expanded.filter(r=>['sound','feed','egg','home','recognize'].includes(r.type)):expanded;
  }
  function newGame(players,rng=Math.random,mode='full'){
    if(!Number.isInteger(players)||players<1||players>4)throw Error('Invalid players');
    return {players,rounds:makeRounds(rng,mode),index:0,correct:Array(players).fill(false),feedback:Array(players).fill(''),stars:Array(players).fill(0),phase:'question'};
  }
  function answer(state,player,color){
    if(state.phase!=='question'||!Number.isInteger(player)||player<0||player>=state.players||state.correct[player]||!colors.includes(color))return state;
    const correct=state.correct.slice(),feedback=state.feedback.slice(),stars=state.stars.slice(),round=state.rounds[state.index];
    const hit=round.choices[colors.indexOf(color)]?.id===round.correct;
    feedback[player]=hit?'good':'try';
    if(hit){correct[player]=true;stars[player]++;}
    return {...state,correct,feedback,stars,phase:correct.every(Boolean)?'celebrate':'question'};
  }
  function next(state){
    if(state.phase!=='celebrate')return state;
    if(state.index===state.rounds.length-1)return {...state,phase:'finished'};
    return {...state,index:state.index+1,correct:Array(state.players).fill(false),feedback:Array(state.players).fill(''),phase:'question'};
  }
  const api={animals,colors,colorNames,tools,shuffle,makeRounds,newGame,answer,next};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AnimalFriends=api;
})(globalThis);
