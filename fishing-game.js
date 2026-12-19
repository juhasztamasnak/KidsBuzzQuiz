'use strict';
(function(root){
  const colors=['blue','orange','green','yellow'];
  const names={blue:'Kék',orange:'Narancs',green:'Zöld',yellow:'Sárga',red:'Piros Buzz'};
  const marks={blue:'●',orange:'▲',green:'■',yellow:'★',red:'🎣'};
  const modes={easy:{wait:650,window:Infinity},normal:{wait:800,window:1800},fast:{wait:950,window:850}};
  const ROUNDS=12,COUNTDOWN=3000,REST=700;
  function sequence(random){
    const list=Array.from({length:ROUNDS},(_,i)=>colors[i%4]);
    for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
    return list;
  }
  function create(count,mode='easy',random=Math.random,now=0){
    if(!Number.isInteger(count)||count<1||count>4)throw new RangeError('1-4 játékos');
    const start=now+COUNTDOWN;
    return {start,mode:modes[mode]??modes.easy,players:Array.from({length:count},()=>({targets:sequence(random),caught:[],castAt:null,nextAt:start,finishedAt:null}))};
  }
  function state(game,player,now){
    const p=game.players[player];if(!p)return null;
    if(now<game.start)return 'countdown';
    if(p.finishedAt!==null)return 'finished';
    if(now<p.nextAt)return 'caught';
    if(p.castAt===null)return 'choose';
    const elapsed=now-p.castAt,{wait,window}=game.mode;
    if(window===Infinity)return elapsed>=wait?'bite':'wait';
    return elapsed%(wait+window)>=wait?'bite':'wait';
  }
  function press(game,player,color,now){
    const p=game.players[player],s=state(game,player,now);if(!p)return game;
    const target=p.targets[p.caught.length];let updated;
    if(s==='choose'&&color===target)updated={...p,castAt:now};
    if(s==='bite'&&color==='red'){
      const caught=[...p.caught,target];updated={...p,caught,castAt:null,nextAt:now+REST,finishedAt:caught.length===ROUNDS?now:null};
    }
    return updated?{...game,players:game.players.map((v,i)=>i===player?updated:v)}:game;
  }
  const finished=game=>game.players.every(p=>p.finishedAt!==null);
  function standings(game){
    let rank=0,last=null;
    return game.players.map((p,player)=>({player,score:p.caught.length,time:p.finishedAt===null?Infinity:p.finishedAt-game.start})).sort((a,b)=>b.score-a.score||a.time-b.time||a.player-b.player).map((p,i)=>{if(!last||p.score!==last.score||p.time!==last.time)rank=i+1;last=p;return {...p,rank};});
  }
  const api={colors,names,marks,modes,ROUNDS,COUNTDOWN,REST,create,state,press,finished,standings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FishingGame=api;
})(globalThis);
