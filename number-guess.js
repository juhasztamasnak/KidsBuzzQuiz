'use strict';
(function(root){
  const colors=['blue','orange','green','yellow'];
  const modes={
    easy:{min:1,max:10,tolerance:1},
    normal:{min:11,max:25,tolerance:3},
    hard:{min:26,max:50,tolerance:5}
  };
  const randomInt=(n,rng)=>Math.floor(rng()*n);
  function shuffle(items,rng){
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){const j=randomInt(i+1,rng);[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  function newGame(count,mode='easy',rng=Math.random){
    if(!Number.isInteger(count)||count<1||count>4)throw new RangeError('1–4 players required');
    const settings=modes[mode]||modes.easy;
    const numbers=shuffle(Array.from({length:settings.max-settings.min+1},(_,i)=>settings.min+i),rng).slice(0,8);
    const rounds=numbers.map(correct=>{
      const pool=Array.from({length:settings.max-settings.min+1},(_,i)=>settings.min+i).filter(n=>n!==correct);
      const near=pool.filter(n=>Math.abs(n-correct)<=settings.tolerance*2);
      const distractors=shuffle(near,rng).slice(0,3);
      for(const n of shuffle(pool,rng)){if(distractors.length===3)break;if(!distractors.includes(n))distractors.push(n);}
      return {correct,choices:shuffle([correct,...distractors],rng),layout:shuffle(Array.from({length:60},(_,i)=>i),rng).slice(0,correct)};
    });
    return {rounds,index:0,phase:'guess',guesses:Array(count).fill(null),scores:Array(count).fill(0),award:null,tolerance:settings.tolerance};
  }
  function answer(game,player,color){
    const choice=colors.indexOf(color);
    if(game.phase!=='guess'||!Number.isInteger(player)||player<0||player>=game.guesses.length||game.guesses[player]!==null||choice<0)return game;
    const round=game.rounds[game.index],guesses=game.guesses.slice();
    guesses[player]=round.choices[choice];
    if(guesses.includes(null))return {...game,guesses};
    const distances=guesses.map(n=>Math.abs(n-round.correct)),closest=Math.min(...distances);
    const award=distances.map(d=>d===0?2:d===closest&&(guesses.length>1||d<=game.tolerance)?1:0);
    return {...game,guesses,phase:'reveal',award,scores:game.scores.map((n,i)=>n+award[i])};
  }
  function next(game){
    if(game.phase!=='reveal')return game;
    if(game.index===game.rounds.length-1)return {...game,phase:'finished'};
    return {...game,index:game.index+1,phase:'guess',guesses:game.guesses.map(()=>null),award:null};
  }
  function winners(game){
    const max=Math.max(...game.scores);
    return game.scores.map((score,i)=>score===max?i:null).filter(i=>i!==null);
  }
  const api={colors,modes,newGame,answer,next,winners};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.NumberGuess=api;
})(globalThis);
