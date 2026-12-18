'use strict';
(function(root){
  const colors=['blue','orange','green','yellow'];
  const names={blue:'Kék',orange:'Narancs',green:'Zöld',yellow:'Sárga',red:'Piros Buzz'};
  const marks={blue:'●',orange:'◆',green:'▲',yellow:'■',red:'★'};
  const modes={easy:{name:'Nyugodt repülés',interval:3400},normal:{name:'Űrkaland',interval:2500},fast:{name:'Meteorvihar',interval:1800}};
  const COUNTDOWN=3000,ROUNDS=18,GAP=350,RETRY=250;
  function schedule(player,count,interval,random){
    // Same 15 meteors and 3 bonus stars, shuffled independently for each ship.
    const palette=Array.from({length:ROUNDS-3},(_,i)=>colors[(i+player)%colors.length]).concat(['red','red','red']);
    for(let i=palette.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[palette[i],palette[j]]=[palette[j],palette[i]];}
    const offset=count===1?0:Math.round(player*interval*.65/(count-1));
    return palette.map((color,i)=>({color,at:offset+i*interval+(i?Math.floor(random()*150):0)}));
  }
  function create(count,mode='normal',random=Math.random,now=0){
    if(!Number.isInteger(count)||count<1||count>4)throw new RangeError('1–4 játékos');
    const interval=(modes[mode]??modes.normal).interval;
    const players=Array.from({length:count},(_,i)=>({targets:schedule(i,count,interval,random),hits:{},score:0,meteors:0,stars:0,readyAt:now,action:null}));
    const start=now+COUNTDOWN,end=start+Math.max(...players.map(p=>p.targets.at(-1).at+interval));
    return {start,interval,end,players};
  }
  function wave(game,now,player=0){
    const targets=game.players[player]?.targets,elapsed=now-game.start;
    if(!targets||elapsed<targets[0].at||elapsed>=targets.at(-1).at+game.interval)return null;
    const index=targets.findLastIndex(t=>t.at<=elapsed),target=targets[index],age=elapsed-target.at;
    return {index,color:target.color,age,active:age<game.interval-GAP,progress:Math.min(1,age/(game.interval-GAP))};
  }
  const phase=(game,now)=>now<game.start?'countdown':now>=game.end?'finished':'playing';
  function press(game,player,color,now){
    const p=game.players[player],w=wave(game,now,player);
    if(!Number.isInteger(player)||!p||!w?.active||p.hits[w.index]||now<p.readyAt||![...colors,'red'].includes(color))return game;
    const correct=color===w.color,bonus=w.color==='red';
    const updated=correct?{...p,hits:{...p.hits,[w.index]:true},score:p.score+(bonus?2:1),meteors:p.meteors+(!bonus?1:0),stars:p.stars+(bonus?1:0),action:{kind:'hit',at:now,progress:w.progress,color,index:w.index}}:{...p,readyAt:now+RETRY,action:{kind:'retry',at:now,index:w.index}};
    return {...game,players:game.players.map((v,i)=>i===player?updated:v)};
  }
  function standings(game){
    let rank=0,last=Infinity;
    return game.players.map((p,player)=>({...p,player})).sort((a,b)=>b.score-a.score||a.player-b.player).map((p,i)=>{if(p.score!==last){last=p.score;rank=i+1;}return {player:p.player,rank,score:p.score,meteors:p.meteors,stars:p.stars};});
  }
  const api={colors,names,marks,modes,COUNTDOWN,ROUNDS,GAP,RETRY,create,wave,phase,press,standings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MeteorGame=api;
})(globalThis);
