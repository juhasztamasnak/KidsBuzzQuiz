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
  const modes=['picture','sound','mixed'];
  const shuffle=(items,rng=Math.random)=>{
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  };
  function makeRounds(mode='mixed',rng=Math.random){
    if(!modes.includes(mode))throw Error('Unknown mode');
    const order=shuffle(animals,rng);
    return order.map((answer,i)=>{
      const distractors=shuffle(animals.filter(a=>a.id!==answer.id),rng).slice(0,3);
      return {id:answer.id,mode:mode==='mixed'?(i%2?'sound':'picture'):mode,choices:shuffle([answer,...distractors],rng).map(a=>a.id)};
    });
  }
  function newGame(players,mode='mixed',rng=Math.random){
    if(!Number.isInteger(players)||players<1||players>4)throw Error('Invalid players');
    return {players,mode,rounds:makeRounds(mode,rng),index:0,correct:Array(players).fill(false),feedback:Array(players).fill(''),stars:Array(players).fill(0),phase:'question'};
  }
  function answer(state,player,color){
    if(state.phase!=='question'||!Number.isInteger(player)||player<0||player>=state.players||state.correct[player]||!colors.includes(color))return state;
    const correct=state.correct.slice(),feedback=state.feedback.slice(),stars=state.stars.slice();
    const round=state.rounds[state.index];
    const hit=round.choices[colors.indexOf(color)]===round.id;
    feedback[player]=hit?'good':'try';
    if(hit){correct[player]=true;stars[player]++;}
    return {...state,correct,feedback,stars,phase:correct.every(Boolean)?'celebrate':'question'};
  }
  function next(state){
    if(state.phase!=='celebrate')return state;
    if(state.index===state.rounds.length-1)return {...state,phase:'finished'};
    return {...state,index:state.index+1,correct:Array(state.players).fill(false),feedback:Array(state.players).fill(''),phase:'question'};
  }
  const api={animals,colors,modes,shuffle,makeRounds,newGame,answer,next};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.AnimalFriends=api;
})(globalThis);
