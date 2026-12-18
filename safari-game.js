'use strict';
(function(root){
  const animals=[['Oroszlán','🦁'],['Elefánt','🐘'],['Zsiráf','🦒'],['Zebra','🦓'],['Víziló','🦛'],['Majom','🐒'],['Varacskos disznó','🐗'],['Krokodil','🐊']];
  const rare=[['Rinocérosz','🦏'],['Leopárd','🐆'],['Gorilla','🦍']];
  const colors=['blue','orange','green','yellow'];
  const names={blue:'Kék',orange:'Narancs',green:'Zöld',yellow:'Sárga',red:'Piros Buzz'};
  const marks={blue:'●',orange:'◆',green:'▲',yellow:'■',red:'★'};
  const modes={easy:{name:'Nyugodt szafari',interval:5100},normal:{name:'Felfedező',interval:3500},fast:{name:'Gyors fotós',interval:2300}};
  const COUNTDOWN=3000,ROUNDS=18,GAP=400,RETRY=250;
  function schedule(player,count,interval,random){
    // Equal opportunities; independent animals, colors and timings.
    const palette=Array.from({length:ROUNDS-3},(_,i)=>colors[(i+player)%colors.length]).concat(['red','red','red']);
    for(let i=palette.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[palette[i],palette[j]]=[palette[j],palette[i]];}
    const offset=count===1?0:Math.round(player*interval*.65/(count-1));
    const common=animals.slice(),special=rare.slice();
    for(const a of [common,special])for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    let c=player,r=0;
    return palette.map((color,i)=>({color,animal:color==='red'?special[r++]:common[(c++)%common.length],side:random()<.5?-1:1,at:offset+i*interval+(i?Math.floor(random()*150):0)}));
  }
  function create(count,mode='easy',random=Math.random,now=0){
    if(!Number.isInteger(count)||count<1||count>4)throw new RangeError('1–4 játékos');
    const interval=(modes[mode]??modes.easy).interval;
    const players=Array.from({length:count},(_,i)=>({targets:schedule(i,count,interval,random),hits:{},album:[],score:0,photos:0,rarePhotos:0,readyAt:now,action:null}));
    const start=now+COUNTDOWN,end=start+Math.max(...players.map(p=>p.targets.at(-1).at+interval));
    return {start,interval,end,players};
  }
  function wave(game,now,player=0){
    const targets=game.players[player]?.targets,elapsed=now-game.start;
    if(!targets||elapsed<targets[0].at||elapsed>=targets.at(-1).at+game.interval)return null;
    const index=targets.findLastIndex(t=>t.at<=elapsed),target=targets[index],age=elapsed-target.at;
    return {index,color:target.color,animal:target.animal,side:target.side,age,active:age<game.interval-GAP,progress:Math.min(1,age/(game.interval-GAP))};
  }
  const phase=(game,now)=>now<game.start?'countdown':now>=game.end?'finished':'playing';
  function press(game,player,color,now){
    const p=game.players[player],w=wave(game,now,player);
    if(!Number.isInteger(player)||!p||!w?.active||p.hits[w.index]||now<p.readyAt||![...colors,'red'].includes(color))return game;
    const correct=color===w.color,bonus=w.color==='red';
    const updated=correct?{...p,hits:{...p.hits,[w.index]:true},album:[...p.album,{animal:w.animal,color,index:w.index}],score:p.score+(bonus?2:1),photos:p.photos+1,rarePhotos:p.rarePhotos+(bonus?1:0),action:{kind:'hit',at:now,progress:w.progress,color,index:w.index,animal:w.animal,side:w.side}}:{...p,readyAt:now+RETRY,action:{kind:'retry',at:now,index:w.index}};
    return {...game,players:game.players.map((v,i)=>i===player?updated:v)};
  }
  function standings(game){
    let rank=0,last=Infinity;
    return game.players.map((p,player)=>({...p,player})).sort((a,b)=>b.score-a.score||a.player-b.player).map((p,i)=>{if(p.score!==last){last=p.score;rank=i+1;}return {player:p.player,rank,score:p.score,photos:p.photos,rarePhotos:p.rarePhotos,album:p.album};});
  }
  const api={colors,names,marks,modes,COUNTDOWN,ROUNDS,GAP,RETRY,create,wave,phase,press,standings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SafariGame=api;
})(globalThis);
