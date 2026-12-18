'use strict';
(function(root){
  const colors=Object.freeze(['blue','orange','green','yellow']);
  const names=Object.freeze({blue:'Kék',orange:'Narancs',green:'Zöld',yellow:'Sárga',red:'Piros Buzz'});
  const STEPS=8, COUNTDOWN=3000, JUMP=320, RETRY=240, TONGUE=320, TIE=16;
  const mosquitoes=Object.freeze([2,5]);
  function newRace(count,random=Math.random,now=0){
    if(!Number.isInteger(count)||count<1||count>4)throw new RangeError('1–4 játékos szükséges.');
    const route=Array.from({length:STEPS},()=>colors[Math.floor(random()*colors.length)]);
    return {route,startsAt:now+COUNTDOWN,players:Array.from({length:count},()=>({
      step:0,flies:0,caught:[],readyAt:now,action:null,finishAt:null
    }))};
  }
  const phase=(race,now)=>now<race.startsAt?'countdown':race.players.every(p=>p.finishAt!==null&&p.finishAt<=now)?'finished':'racing';
  const nextColor=(race,player)=>race.route[race.players[player]?.step]??null;
  const hasFly=p=>mosquitoes.includes(p.step)&&!p.caught.includes(p.step)&&p.finishAt===null;
  function press(race,player,color,now){
    if(!Number.isInteger(player)||!race.players[player]||phase(race,now)!=='racing')return race;
    const p=race.players[player];
    if(p.finishAt!==null||now<p.readyAt)return race;
    let next;
    if(color==='red'){
      if(!hasFly(p))return race;
      next={...p,flies:p.flies+1,caught:[...p.caught,p.step],action:{type:'catch',at:now}};
    }else if(!colors.includes(color))return race;
    else if(color===nextColor(race,player)){
      const step=p.step+1,readyAt=now+JUMP;
      next={...p,step,readyAt,action:{type:'jump',at:now},finishAt:step===race.route.length?readyAt:null};
    }else next={...p,readyAt:now+RETRY,action:{type:'retry',at:now}};
    return {...race,players:race.players.map((v,i)=>i===player?next:v)};
  }
  function standings(race,now=Infinity){
    const arrived=race.players.map((p,player)=>({...p,player})).filter(p=>p.finishAt!==null&&p.finishAt<=now).sort((a,b)=>a.finishAt-b.finishAt||a.player-b.player);
    let rank=0,groupTime=-Infinity;
    return arrived.map((p,i)=>{
      if(p.finishAt-groupTime>TIE){rank=i+1;groupTime=p.finishAt;}
      return {player:p.player,rank,flies:p.flies,time:p.finishAt-race.startsAt};
    });
  }
  const api={colors,names,STEPS,COUNTDOWN,JUMP,RETRY,TONGUE,TIE,newRace,phase,nextColor,hasFly,press,standings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FrogRace=api;
})(globalThis);
