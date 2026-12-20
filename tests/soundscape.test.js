'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,renderTheme,renderEffect,themes,rate}=require('../soundscape');
const {create:audioSettings}=require('../audio-settings');
test('all ten original offline themes contain bounded samples and distinct tempos or melodies',()=>{
  const keys=Object.keys(themes);assert.equal(keys.length,10);
  const signatures=new Set();
  for(const id of keys){
    const data=renderTheme(id);assert.equal(data.length,Math.round(32*60/themes[id][0]*rate));
    let max=0,energy=0;for(const x of data){assert.ok(Number.isFinite(x));max=Math.max(max,Math.abs(x));energy+=x*x;}
    assert.ok(max>.05&&max<1);assert.ok(energy/data.length>.0001);
    signatures.add(require('node:crypto').createHash('sha256').update(Buffer.from(data.buffer)).digest('hex'));
  }
  assert.equal(signatures.size,10);
});
test('all effects are finite, audible, short and distinct',()=>{
  const signatures=new Set();
  for(const id of ['frog-jump','frog-catch','meteor','meteor-star','safari','safari-engine','fishing','fishing-bite','number','success','finish']){
    const b=renderEffect(id);assert.ok(b.length<rate*2);assert.ok(b.some(x=>Math.abs(x)>.05));assert.ok(b.every(x=>Number.isFinite(x)&&Math.abs(x)<1));signatures.add(Array.from(b.slice(500,510)).join(','));
  }assert.equal(signatures.size,11);
});
test('music preference persists and audio foreground responds to live mute/detach',()=>{
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},a=audioSettings(storage);
  assert.equal(a.get('music'),.3);let events=0;const unsubscribe=a.subscribe(()=>events++);
  const detach=a.attach({},'narration');assert.equal(a.foreground(),true);
  a.set('narration',0);assert.equal(a.foreground(),false);
  a.set('narration',.4);assert.equal(a.foreground(),true);
  detach();assert.equal(a.foreground(),false);a.set('music',.63);assert.equal(audioSettings(storage).get('music'),.63);
  assert.equal(events,5);unsubscribe();a.set('music',1);assert.equal(events,5);
});
test('soundscape switches tracks, ducks music, pauses, hides and plays fanfare without external assets',async()=>{
  let instance;const gains=[],sources=[];
  class Ctx{
    constructor(){instance=this;this.state='running';this.currentTime=1;this.destination={};}
    createGain(){const gain={value:0,cancelScheduledValues(){},setTargetAtTime(v){this.value=v;}};gains.push(gain);return {gain,connect(){},disconnect(){}};}
    createBuffer(channels,length){const b=new Float32Array(length);return {getChannelData:()=>b};}
    createBufferSource(){const s={connect(){},disconnect(){},start(){this.started=true;},stop(){this.stopped=true;this.onended?.();}};sources.push(s);return s;}
    resume(){this.state='running';return Promise.resolve();}
    suspend(){this.state='suspended';return Promise.resolve();}
  }
  const a=audioSettings(),s=create(a,Ctx);s.unlock();assert.equal(sources.length,1);assert.equal(sources[0].loop,true);assert.ok(Math.abs(gains[0].value-.21)<1e-8);
  const detach=a.attach({},'narration');assert.ok(Math.abs(gains[0].value-.21*.22)<1e-8);detach();
  s.scene('frog','play');assert.equal(sources.length,2);assert.equal(sources[0].stopped,true);
  s.effect('frog-jump');assert.equal(sources.length,3);s.scene('frog','pause');assert.equal(gains[0].value,0);assert.equal(gains[1].value,0);
  s.scene('frog','play');assert.ok(gains[0].value>0);a.set('music',0);assert.equal(gains[0].value,0);
  s.scene('frog','finish');assert.equal(sources.length,4);assert.ok(sources[3].started);
  s.visibility(true);assert.equal(instance.state,'suspended');assert.equal(gains[1].value,0);assert.equal(s.effect('success'),false);
  s.visibility(false);await Promise.resolve();assert.equal(instance.state,'running');
});

