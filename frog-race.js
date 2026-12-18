'use strict';
(function(root){
  const colors=Object.freeze(['blue','orange','green','yellow']);
  const names=Object.freeze({blue:'Kék',orange:'Narancs',green:'Zöld',yellow:'Sárga',red:'Piros Buzz'});
  const STEPS=24, COUNTDOWN=3000, JUMP=320, RETRY=240, TONGUE=320, TIE=16;
  const mosquitoes=Object.freeze([4,9,16,21]);
  const FLY_COUNT=mosquitoes.length;
  // A full serpentine route remains on screen for every player count.
  function courseLayout(w,h,count){
    const left=Math.min(34,w*.045),lane=(w-2*left)/count;
    const cols=count<=2?4:3,rows=STEPS/cols;
    const colGap=lane/cols,rowGap=h*.69/(rows-1),bottom=h*.84;
    const radius=Math.min(colGap*.33,rowGap*.62,h*.078);
    const frogScale=Math.max(.35,radius/23);
    const position=(player,step)=>{
      const row=step===0?0:Math.floor((step-1)/cols);
      const slot=step===0?0:(step-1)%cols;
      const col=row%2?cols-1-slot:slot;
      const offset=row%2?-1:1;
      const x=left+lane*player+(col+.5)*colGap+offset*colGap*.055;
      return {x,y:step===0?h*.94:bottom-row*rowGap,row,col};
    };
    const mosquito=(player,step)=>{
      const p=position(player,step);
      // A water gap on the opposite side of the player's lane, between
      // the current row and the row below, away from the next target.
      const gap=p.col<cols/2?cols-1:1;
      const x=left+lane*player+gap*colGap;
      const lowerY=p.row===0?h*.94:p.y+rowGap;
      const y=(p.y+lowerY)/2;
      const halo=Math.max(9,Math.min(colGap*.30,(lowerY-p.y)*.43));
      return {x,y,halo};
    };
    return {left,lane,cols,rows,radius,frogScale,position,mosquito};
  }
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
  const api={colors,names,STEPS,FLY_COUNT,mosquitoes,COUNTDOWN,JUMP,RETRY,TONGUE,TIE,courseLayout,newRace,phase,nextColor,hasFly,press,standings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FrogRace=api;
})(globalThis);
