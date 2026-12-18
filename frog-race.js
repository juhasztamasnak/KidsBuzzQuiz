'use strict';
(function(root){
  const colors=Object.freeze(['blue','orange','green','yellow']);
  const names=Object.freeze({blue:'Kék',orange:'Narancs',green:'Zöld',yellow:'Sárga',red:'Piros Buzz'});
  const STEPS=18, COUNTDOWN=3000, JUMP=320, RETRY=240, TONGUE=320, TIE=16;
  const mosquitoes=Object.freeze([4,8,12,16]);
  const FLY_COUNT=mosquitoes.length;
  // Three authored, non-grid routes. Relative points keep the same organic
  // course for everyone while scaling to any screen and player count.
  const courses=Object.freeze([
    {id:'stream',name:'Hullámzó patak',points:[
      [.17,.94],[.31,.86],[.55,.835],[.77,.795],[.87,.705],
      [.72,.64],[.49,.62],[.25,.65],[.13,.56],[.22,.46],
      [.43,.43],[.66,.47],[.85,.39],[.83,.28],[.64,.245],
      [.42,.27],[.20,.25],[.13,.16],[.37,.12]
    ]},
    {id:'bay',name:'Nádas öböl',points:[
      [.79,.94],[.62,.87],[.38,.90],[.17,.82],[.12,.71],
      [.29,.65],[.51,.72],[.75,.74],[.85,.63],[.76,.52],
      [.53,.49],[.31,.55],[.13,.48],[.19,.36],[.43,.34],
      [.68,.39],[.84,.27],[.64,.19],[.42,.12]
    ]},
    {id:'swirl',name:'Tavi örvény',points:[
      [.48,.94],[.25,.87],[.12,.75],[.14,.60],[.28,.49],
      [.49,.55],[.73,.67],[.84,.78],[.87,.62],[.86,.46],
      [.68,.37],[.45,.33],[.22,.39],[.12,.29],[.21,.18],
      [.43,.21],[.65,.25],[.82,.17],[.57,.11]
    ]}
  ].map(c=>Object.freeze({...c,points:Object.freeze(c.points.map(Object.freeze))})));
  const findCourse=id=>courses.find(c=>c.id===id);
  function courseLayout(w,h,count,courseId=courses[0].id){
    const definition=findCourse(courseId)??courses[0];
    const left=Math.min(34,w*.045),lane=(w-2*left)/count;
    const points=definition.points.map(([x,y])=>({x:x*lane,y:y*h}));
    // Size the leaves a little smaller and leave clear water between every pair.
    let minGap=Infinity;
    for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
      minGap=Math.min(minGap,Math.hypot(points[i].x-points[j].x,(points[i].y-points[j].y)/.55));
    }
    const radius=Math.min(lane*.092,h*.055,minGap*.44),frogScale=Math.max(.35,radius/21);
    const position=(player,step)=>{
      const p=points[step];return {x:left+lane*player+p.x,y:p.y};
    };
    const flyCache=new Map();
    function mosquito(player,step){
      if(!flyCache.has(step)){
        const p=points[step];
        const halo=Math.max(8,Math.min(lane*.10,h*.043));
        // Select an open-water location, away from the frog and from the leaves.
        // Prefer the other side of the lane and roughly the same height.
        let best=null,score=-Infinity;
        for(let ix=0;ix<=24;ix++)for(let iy=0;iy<=32;iy++){
          const margin=halo*1.28+3;
          const x=margin+(lane-2*margin)*ix/24;
          const y=Math.max(h*.12,margin)+(h*.96-Math.max(h*.12,margin)-margin)*iy/32;
          const dx=Math.abs(x-p.x),dy=Math.abs(y-p.y);
          let clear=Infinity;
          for(const q of points){
            clear=Math.min(clear,Math.hypot((q.x-x)/(radius+halo*1.16),(q.y-y)/(radius*.55+halo*1.16)));
          }
          // Clear spaces win over crowded ones; avoid placing the marker over the next leaf.
          const value=Math.min(clear,2.4)*3+
            Math.min(dx/(lane*.42),1)*2.1-
            dy/(h*.24)-
            (dx<lane*.24?2:0)-(clear<1?8:0);
          if(value>score){score=value;best={x,y,halo};}
        }
        flyCache.set(step,best);
      }
      const m=flyCache.get(step);return {...m,x:left+lane*player+m.x};
    }
    return {id:definition.id,name:definition.name,left,lane,radius,frogScale,position,mosquito};
  }
  function newRace(count,random=Math.random,now=0,courseId=null){
    if(!Number.isInteger(count)||count<1||count>4)throw new RangeError('1–4 játékos szükséges.');
    const route=Array.from({length:STEPS},()=>colors[Math.floor(random()*colors.length)]);
    const course=findCourse(courseId)??courses[Math.min(courses.length-1,Math.floor(random()*courses.length))];
    return {route,courseId:course.id,startsAt:now+COUNTDOWN,players:Array.from({length:count},()=>({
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
  const api={colors,names,STEPS,FLY_COUNT,mosquitoes,courses,COUNTDOWN,JUMP,RETRY,TONGUE,TIE,courseLayout,newRace,phase,nextColor,hasFly,press,standings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FrogRace=api;
})(globalThis);
