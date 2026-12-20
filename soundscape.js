'use strict';
(function(root){
  // Original eight-bar themes: tempo, tonic, chord roots, melody, timbre.
  const themes={
    home:[108,60,[0,5,7,0,9,5,7,0],[0,4,7,9,7,4,2,4,5,9,7,5,4,2,0,0],'bell'],
    animals:[100,62,[0,5,0,7,0,5,7,0],[0,2,4,7,4,2,0,4,5,7,9,7,4,2,0,0],'pluck'],
    forest:[76,60,[0,5,9,7,0,5,7,0],[7,4,2,0,5,4,2,0,9,7,4,2,5,2,0,0],'soft'],
    detectives:[92,57,[0,3,5,7,0,5,7,0],[0,3,7,3,2,5,7,10,7,5,3,0,2,5,3,0],'pluck',true],
    junior:[106,60,[0,7,9,5,0,7,5,0],[0,7,12,11,9,7,4,5,7,12,14,12,9,7,4,0],'bell'],
    frog:[120,60,[0,5,7,0,0,5,7,0],[0,7,4,7,5,9,7,5,4,7,9,7,2,5,4,0],'pluck'],
    meteor:[112,57,[0,5,3,7,0,5,7,0],[0,7,12,10,7,3,5,7,12,15,12,10,7,5,3,0],'space',true],
    safari:[104,62,[0,0,5,7,0,5,7,0],[0,2,4,7,9,7,4,2,0,4,5,7,9,7,2,0],'pluck'],
    fishing:[68,60,[0,9,5,7,0,5,7,0],[4,7,9,7,4,2,0,2,5,9,7,4,2,4,0,0],'soft'],
    number:[96,64,[0,5,9,7,0,5,7,0],[0,4,7,12,11,7,4,2,5,9,12,9,7,4,2,0],'bell']
  };
  const rate=22050, tau=Math.PI*2, hz=n=>440*2**((n-69)/12);
  function tone(out,at,duration,n,volume,kind){
    const first=Math.round(at*rate),length=Math.round(duration*rate),f=hz(n);
    for(let i=0;i<length&&first+i<out.length;i++){
      const t=i/rate,p=t*f*tau,attack=Math.min(1,t/.025),release=Math.max(0,Math.min(1,(duration-t)/.10));
      let wave=Math.sin(p);
      if(kind==='bell')wave=.72*wave+.19*Math.sin(p*2)+.09*Math.sin(p*3.01);
      if(kind==='pluck')wave=.68*wave+.23*Math.sin(p*2)+.09*Math.sin(p*3);
      if(kind==='space')wave=.68*wave+.20*Math.sin(p*1.005)+.12*Math.sin(p*2);
      const decay=kind==='soft'||kind==='space'?1:Math.exp(-t*3);
      out[first+i]+=wave*volume*attack*release*decay;
    }
  }
  function rhythm(out,at,volume,kind){
    const first=Math.round(at*rate),length=Math.round(.16*rate);let seed=1234567;
    for(let i=0;i<length&&first+i<out.length;i++){
      const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)|0;
      const noise=seed/2147483648,env=Math.min(1,t/.008)*Math.exp(-t*26);
      out[first+i]+=(kind==='kick'?Math.sin(tau*(90*t-120*t*t)):.65*noise+.35*Math.sin(tau*280*t))*volume*env;
    }
  }
  function renderTheme(id){
    const [bpm,key,roots,melody,kind,minor]=themes[id]||themes.home,beat=60/bpm;
    const out=new Float32Array(Math.round(32*beat*rate));
    for(let bar=0;bar<8;bar++){
      const root=key+roots[bar],at=bar*4*beat,third=(minor?[0,5].includes(roots[bar]):[2,4,9].includes(roots[bar]))?3:4;
      tone(out,at,beat*1.7,root-12,.16,'soft');
      tone(out,at+beat*2,beat*1.7,root-5,.12,'soft');
      for(let j=0;j<4;j++)tone(out,at+j*beat,beat*.72,root+[0,third,7,third][j],.085,kind);
      for(let j=0;j<2;j++)tone(out,at+j*2*beat+beat*.12,beat*1.22,key+melody[bar*2+j]+12,.22,kind);
      if(!['forest','fishing'].includes(id)){
        rhythm(out,at,.09,'kick');rhythm(out,at+2*beat,.07,'kick');
        if(['safari','frog','meteor'].includes(id))for(let j=0;j<4;j++)rhythm(out,at+(j+.5)*beat,.034,'tap');
      }
    }
    return out;
  }
  const effects={
    'frog-jump':[[0,.20,45,57,.23,'sweep'],[.06,.24,72,48,.15,'water']],
    'frog-catch':[[0,.13,59,80,.23,'buzz'],[.10,.17,76,88,.19,'sweep']],
    meteor:[[0,.27,74,40,.25,'sweep'],[.04,.22,90,54,.14,'water']],
    'meteor-star':[[0,.17,72,84,.22,'sweep'],[.11,.25,84,91,.18,'bell']],
    safari:[[0,.085,60,55,.23,'click'],[.10,.085,60,55,.16,'click']],
    'fishing-bite':[[0,.20,77,65,.14,'water'],[.11,.16,81,81,.11,'bell']],
    'safari-engine':[[0,.58,31,42,.14,'buzz'],[.10,.4,33,38,.06,'click']],
    fishing:[[0,.35,72,44,.24,'water'],[.18,.24,72,79,.14,'bell']],
    number:[[0,.35,72,72,.25,'bell'],[.09,.36,76,76,.22,'bell'],[.18,.40,79,79,.18,'bell']],
    success:[[0,.22,72,72,.22,'bell'],[.12,.28,76,76,.18,'bell']],
    finish:[[0,.32,67,67,.23,'bell'],[.20,.32,72,72,.22,'bell'],[.40,.32,76,76,.22,'bell'],[.60,.55,79,79,.24,'bell']]
  };
  function renderEffect(id){
    const parts=effects[id]||effects.success,len=Math.max(...parts.map(p=>p[0]+p[1]))+.025,out=new Float32Array(Math.ceil(len*rate));
    for(const [at,dur,a,b,vol,kind] of parts){
      if(kind==='bell'){tone(out,at,dur,a,vol,kind);continue;}
      let phase=0,seed=9857;
      for(let i=0;i<dur*rate;i++){
        const t=i/rate,r=t/dur,idx=Math.round(at*rate)+i;
        phase+=tau*hz(a+(b-a)*r)/rate;
        seed=(Math.imul(seed,1664525)+1013904223)|0;
        const noise=seed/2147483648,env=Math.min(1,t/.012)*Math.pow(1-r,1.4);
        const wave=kind==='water'? .55*Math.sin(phase+Math.sin(phase*.21)*2)+.35*noise:kind==='click'?.8*noise+.2*Math.sin(phase):kind==='buzz'?.65*Math.sin(phase)+.35*Math.sin(phase*3):Math.sin(phase);
        out[idx]+=vol*env*wave;
      }
    }
    return out;
  }
  function create(settings,AudioContext){
    let ctx=null,music=null,fx=null,current=null,sceneId='home',stage='home',hidden=false;
    const tracks=new Map(),oneShots=new Set(),buffers=new Map();
    function buffer(id,isEffect=false){
      const key=(isEffect?'fx:':'music:')+id;
      if(buffers.has(key))return buffers.get(key);
      const samples=isEffect?renderEffect(id):renderTheme(id),b=ctx.createBuffer(1,samples.length,rate);
      b.getChannelData(0).set(samples);buffers.set(key,b);return b;
    }
    function target(param,value,duration=.08){const t=ctx.currentTime;param.cancelScheduledValues(t);param.setTargetAtTime(value,t,duration);}
    function levels(){
      if(!ctx)return;
      const volume=settings.get('music'),duck=settings.foreground?.() ? .22:1;
      target(music.gain,hidden||stage==='pause'||stage==='setup'||stage==='finish'?0:volume*duck*.7);
      target(fx.gain,hidden||stage==='pause'?0:settings.get('game')*.65,.025);
    }
    function stopTrack(track){if(!track)return;target(track.gain.gain,0,.12);try{track.source.stop(ctx.currentTime+.65);}catch{}}
    function update(){
      if(!ctx||ctx.state!=='running'||hidden)return;
      const id=themes[sceneId]?sceneId:'home';
      if(current?.id===id){levels();return;}
      if(current)stopTrack(current);
      const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer(id);source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(music);source.start();current={id,source,gain};tracks.set(source,current);
      source.onended=()=>{tracks.delete(source);source.disconnect();gain.disconnect();};
      target(gain.gain,1,.14);levels();
    }
    function unlock(){
      if(!AudioContext||hidden)return;
      try{
        if(!ctx){ctx=new AudioContext();music=ctx.createGain();fx=ctx.createGain();music.gain.value=0;fx.gain.value=0;music.connect(ctx.destination);fx.connect(ctx.destination);}
        if(ctx.state==='running')update();else Promise.resolve(ctx.resume()).then(update).catch(()=>{});
      }catch{}
    }
    function effect(id){
      if(!ctx||ctx.state!=='running'||hidden||stage==='pause')return false;
      if(settings.get('game')===0)return true;
      // Cap overlapping sounds when several controllers hit at once.
      if(oneShots.size>=6)return true;
      const source=ctx.createBufferSource();source.buffer=buffer(id,true);source.connect(fx);oneShots.add(source);
      source.onended=()=>{oneShots.delete(source);source.disconnect();};source.start();return true;
    }
    function scene(id,nextStage){
      if(sceneId===id&&stage===nextStage)return;
      sceneId=id;stage=nextStage;
      for(const s of oneShots){try{s.stop();}catch{}}oneShots.clear();
      if(ctx){update();levels();}
      if(stage==='finish')effect('finish');else if(stage==='play'&&id==='safari')effect('safari-engine');
    }
    function visibility(value){hidden=value;levels();if(hidden){for(const s of oneShots){try{s.stop();}catch{}}oneShots.clear();if(ctx?.state==='running')void ctx.suspend().catch(()=>{});}else if(ctx)unlock();}
    settings.subscribe?.(levels);
    return {unlock,scene,effect,visibility};
  }
  const api={create,renderTheme,renderEffect,themes,rate};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.KidsSoundscape=create(root.KidsAudio,root.AudioContext||root.webkitAudioContext);
})(globalThis);
