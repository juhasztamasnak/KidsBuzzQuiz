'use strict';
(function (root) {
  const colors = Object.freeze(['blue', 'orange', 'green', 'yellow']);
  const labels = Object.freeze({blue:'Kék', orange:'Narancs', green:'Zöld', yellow:'Sárga', red:'Piros Buzz'});
  const marks = Object.freeze({blue:'●', orange:'◆', green:'▲', yellow:'■', red:'🎣'});
  const fish = [
    {icon:'🐟', name:'Kék hal', points:1}, {icon:'🐠', name:'Csíkos hal', points:2},
    {icon:'🐡', name:'Gömbhal', points:3},
  ];
  const modes = {easy:{bite:2500, reel:4300, steps:2}, fast:{bite:1550, reel:3300, steps:3}};
  const rounds = 6, slot = 8400, countdown = 3000;

  function shuffle(items, random) {
    for (let i=items.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [items[i],items[j]]=[items[j],items[i]];
    }
    return items;
  }
  function create(count, mode='easy', random=Math.random, now=0) {
    const rules=mode==='fast'?modes.fast:modes.easy, start=now+countdown;
    const players=Array.from({length:Math.max(1,Math.min(4,Math.trunc(count)||1))},()=>{
      // Everyone gets the same six fish and time limits, but in their own order.
      const schedule=shuffle([0,0,0,1,1,2],random).map((kind,i)=>({
        fish:fish[kind],
        at:start+i*slot+450+Math.floor(random()*850),
        steps:shuffle([...colors],random).slice(0,rules.steps),
        hooked:null, caught:false, step:0, hint:null,
      }));
      return {schedule, score:0, catch:[]};
    });
    return {start, end:start+rounds*slot, rules, players};
  }
  function view(game, player, time) {
    if (time<game.start) return {phase:'countdown'};
    if (time>=game.end) return {phase:'finished'};
    const round=Math.floor((time-game.start)/slot), attempt=game.players[player].schedule[round];
    if (attempt.caught) return {phase:'caught',round,attempt};
    if (attempt.hooked!==null) {
      const left=attempt.hooked+game.rules.reel-time;
      return left>0
        ? {phase:'reel',round,attempt,target:attempt.steps[attempt.step],left,limit:game.rules.reel}
        : {phase:'lost',round,attempt};
    }
    if (time<attempt.at) return {phase:'wait',round,attempt};
    const left=attempt.at+game.rules.bite-time;
    return left>0 ? {phase:'bite',round,attempt,target:'red',left,limit:game.rules.bite} : {phase:'lost',round,attempt};
  }
  function press(game, player, color, time) {
    const p=game.players[player];
    if (!p || (color!=='red'&&!colors.includes(color))) return null;
    const {phase,target,attempt}=view(game,player,time);
    if (phase==='wait' && color==='red') {attempt.hint=time;return 'early';}
    if (phase==='bite' && color==='red') {attempt.hooked=time;attempt.hint=null;return 'hook';}
    if (phase!=='reel' || color==='red') return null;
    if (color!==target) {attempt.hint=time;return 'wrong';}
    attempt.hint=null;
    if (++attempt.step<attempt.steps.length) return 'step';
    attempt.caught=true;
    p.score+=attempt.fish.points;
    p.catch.push(attempt.fish);
    return 'catch';
  }
  function standings(game) {
    const results=game.players.map((p,player)=>({player,score:p.score,fish:p.catch.length})).sort((a,b)=>b.score-a.score||a.player-b.player);
    return results.map(p=>({...p,rank:results.findIndex(r=>r.score===p.score)+1}));
  }
  const api={create,view,press,standings,colors,labels,marks,rounds};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.FishingGame=api;
})(globalThis);
