'use strict';
(function(root){
  const defaults=Object.freeze({narration:0.4,game:1,music:0.3}),key='kidsbuzzquiz.audio.v1';
  const clamp=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(1,n)):fallback;
  function create(storage){
    let saved={};try{saved=JSON.parse(storage?.getItem(key)||'{}')||{};}catch{}
    const levels={narration:clamp(saved.narration,defaults.narration),game:clamp(saved.game,defaults.game),music:clamp(saved.music,defaults.music)},active=new Map(),listeners=new Set();
    const notify=()=>{for(const fn of listeners)fn();};
    function foreground(){return [...active.values()].some(x=>x.kind!=='music'&&get(x.kind)>0); }
    function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn); }
    function get(kind){return levels[kind]??1;}
    function apply(media,kind,base){try{media.volume=clamp(base*get(kind),1);}catch{}}
    function set(kind,value){if(!Object.hasOwn(levels,kind))return;levels[kind]=clamp(value,levels[kind]);try{storage?.setItem(key,JSON.stringify(levels));}catch{}for(const [media,x] of active)if(x.kind===kind)apply(media,x.kind,x.base);notify();}
    function attach(media,kind='narration',base=1){active.set(media,{kind,base});apply(media,kind,base);notify();return ()=>{active.delete(media);notify();};}
    function envelope(param,peak,at,duration){const volume=get('game');const start=peak*volume;param.setValueAtTime(start,at);if(start>0)param.exponentialRampToValueAtTime(Math.min(start,.001*volume),at+duration);}
    return {get,set,attach,envelope,foreground,subscribe};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={create,defaults};else{let storage;try{storage=root.localStorage;}catch{}root.KidsAudio=create(storage);}
})(globalThis);
