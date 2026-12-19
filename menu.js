'use strict';
(function(root){
  const worlds=Object.freeze([
    Object.freeze({id:'animal-friends',color:'blue',age:'2–4 év',name:'Állatbarátok',icon:'🐶',detail:'Állathangok és képek',description:'Ismerd fel a kedvenc állataidat a hangjuk és a képük alapján.',sprint:3}),
    Object.freeze({id:'forest-adventure',color:'orange',age:'3–5 év',name:'Erdei kaland',icon:'🦊',detail:'Felismerés és párosítás',description:'Fedezd fel az erdőt, keresd meg az összetartozó állatokat és tárgyakat!',sprint:4}),
    Object.freeze({id:'animal-detectives',color:'green',age:'5–7 év',name:'Állati detektívek',icon:'🦉',detail:'Memória és számolás',description:'Oldj meg állatos rejtélyeket, figyelj a részletekre és számolj!',sprint:5}),
    Object.freeze({id:'junior-explorers',color:'yellow',age:'7–9 év',name:'Junior felfedezők',icon:'🚀',detail:'Logika és tudomány',description:'Fedezd fel a világot izgalmas logikai és tudományos feladatokkal!',sprint:6})
  ]);
  const initial=()=>({screen:'home',selected:null});
  function transition(state,action){
    if(action.type==='home')return initial();
    if(action.type==='setup')return {...state,screen:'setup'};
    if(action.type==='arcade-more'&&state.screen==='arcade')return {screen:'arcade-more',selected:null};
    if(action.type==='fishing'&&['home','arcade-more'].includes(state.screen))return {screen:'fishing',selected:null};
    if(state.screen==='arcade-more'){
      if(action.type==='input'&&action.player===0){
        if(action.color==='blue')return transition(state,{type:'fishing'});
        if(action.color==='red')return initial();
      }
      return state;
    }
    if(action.type==='frog'&&state.screen==='home')return {screen:'frog',selected:null};
    if(action.type==='number'&&['home','arcade'].includes(state.screen))return {screen:'number',selected:null};
    if(action.type==='safari'&&['home','arcade'].includes(state.screen))return {screen:'safari',selected:null};
    if(action.type==='meteor'&&['home','arcade'].includes(state.screen))return {screen:'meteor',selected:null};
    if(action.type==='frog'&&state.screen==='arcade')return {screen:'frog',selected:null};
    if(state.screen==='arcade'){
      if(action.type==='input'&&action.player===0){
        if(action.color==='blue')return transition(state,{type:'frog'});
        if(action.color==='orange')return transition(state,{type:'meteor'});
        if(action.color==='green')return transition(state,{type:'safari'});
        if(action.color==='yellow')return transition(state,{type:'number'});
        if(action.color==='red')return transition(state,{type:'arcade-more'});
      }
      return state;
    }
    if(state.screen==='setup'||state.screen==='animals'||state.screen==='forest'||state.screen==='detectives'||state.screen==='junior'||state.screen==='frog'||state.screen==='meteor'||state.screen==='safari'||state.screen==='number'||state.screen==='fishing')return state;
    if(action.type==='select'&&state.screen==='home'&&worlds.some(w=>w.id===action.id))return {...state,selected:action.id};
    if(action.type==='open-world'&&state.screen==='home'&&worlds.some(w=>w.id===action.id)){
      return transition(transition(state,{type:'select',id:action.id}),{type:'confirm'});
    }
    if(action.type==='confirm'){
      if(state.screen==='preview')return initial();
      if(state.screen==='home'&&state.selected)return {...state,screen:state.selected==='animal-friends'?'animals':state.selected==='forest-adventure'?'forest':state.selected==='animal-detectives'?'detectives':'junior'};
    }
    if(action.type==='input'&&action.player===0){
      if(action.color==='red')return state.screen==='home'&&!state.selected?{screen:'arcade',selected:null}:transition(state,{type:'confirm'});
      const world=worlds.find(w=>w.color===action.color);
      if(world)return state.screen==='home'&&state.selected===world.id?initial():transition(state,{type:'select',id:world.id});
    }
    return state;
  }
  const api={worlds,initial,transition};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.KidsMenu=api;
})(globalThis);

