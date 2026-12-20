'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const N=require('../child-nav');
test('all nine games reachable with one-to-four options per page and all existing settings represented',()=>{
  const reachable=[...N.pages.home.choices.slice(1,3),...N.pages.quiz.choices,...N.pages.more.choices].map(c=>c.value);
  assert.deepEqual(new Set(reachable),new Set(Object.keys(N.games)));
  for(const id of reachable){const p=N.modePage(id);assert.ok(p.choices.length<=4&&p.choices.length>=3);assert.equal(new Set(p.choices.map(c=>c.value)).size,p.choices.length);}
  assert.deepEqual(N.pages.count.choices.map(c=>c.value),[1,2,3,4]);
  assert.equal(N.pages.home.back,false);assert.equal(N.pages.quiz.back,true);
});
test('red hold has one short action or one pause, never both, cancellation is silent',()=>{
  const actions=[];const h=N.createHold({short:c=>actions.push(['short',c]),long:c=>actions.push(['long',c])});
  h.down(100,'a');h.tick(150);h.up(200);h.down(300,'b');h.tick(2299);assert.equal(actions.length,1);h.tick(2300);h.up(2500);h.down(3000,'c');h.cancel();h.up(7000);
  assert.deepEqual(actions,[['short','a'],['long','b']]);
});
test('offline narration manifest precisely covers the menu prompts and rules',()=>{
  const phrases=require('../child-nav-phrases.json');assert.deepEqual(Object.fromEntries(Object.entries(phrases).map(([k,v])=>[k,v.text])),N.phraseMap());
  assert.equal(new Set(Object.values(phrases).map(p=>p.file)).size,Object.keys(phrases).length);
  require('../child-nav-index');const keys=Object.keys(globalThis.ChildNavNeuralIndex);assert.ok(keys.length===0||keys.length===Object.keys(phrases).length);
  for(const id of keys)assert.ok(fs.statSync(require('node:path').join(__dirname,'..',globalThis.ChildNavNeuralIndex[id])).size>1000);
});
function fixture(){
  let t=0,screen='home',nav,count=1,lights=false;const elements=new Map(),uis={};
  class Element{constructor(){this.children=[];this.hidden=false;this.style={};this.dataset={};} append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n);}} replaceChildren(...nodes){this.children.forEach(n=>n.parentElement=null);this.children=[];this.append(...nodes);} remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);this.parentElement=null;} querySelector(sel){return this.children.find(x=>'.'+x.className===sel)||null;}}
  const $=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  for(const [id,g] of Object.entries(N.games)){const intro=$(g.prefix+'-intro'),finish=$(g.prefix+'-finish');finish.hidden=true;uis[id]={start(mode){this.mode=mode;intro.hidden=true;finish.hidden=true;},reset(){intro.hidden=false;finish.hidden=true;},pause(){this.paused=true;},resume(){this.paused=false;}};}
  const ctx={document:{createElement:()=>new Element(),getElementById:$},ChildNav:N,performance:{now:()=>t},QuizNarration:{play(){},stop(){}}};vm.runInNewContext(fs.readFileSync(require.resolve('../child-nav-ui'),'utf8'),ctx);
  nav=ctx.ChildNavUI.create({getScreen:()=>screen,getGame:id=>uis[id],navigate:a=>{screen=a.type==='open-world'?Object.keys(N.games).find(id=>N.games[id].world===a.id):a.type;if(uis[screen])uis[screen].reset();nav.refresh();},count:()=>count,setCount:n=>count=n,lights:on=>lights=on});nav.refresh();
  return {nav,$,uis,press(color,player=0){t+=200;return nav.press({player,color});},screen:()=>screen,count:()=>count,lights:()=>lights};
}
test('controller-only menu traverses all games, all four player counts, settings, pause and results',()=>{
  for(const [id,g] of Object.entries(N.games)){
    const f=fixture();let p=f.press;assert.equal(f.screen(),'home');p('blue',1);assert.equal(f.nav.context(),'home|home');
    if(g.world){p('blue');p(N.colors[N.pages.quiz.choices.findIndex(c=>c.value===id)]);}else if(['frog','meteor'].includes(id))p(id==='frog'?'orange':'green');else {p('yellow');p(N.colors[N.pages.more.choices.findIndex(c=>c.value===id)]);}
    assert.equal(f.screen(),id);assert.equal(f.nav.context(),id+'|count');assert.equal(f.lights(),true);
    p('yellow');assert.equal(f.count(),4);p('red');p('orange');assert.equal(f.count(),2);p('green');p('red');p('blue');p('blue');
    assert.equal(f.nav.context(),id+'|play');assert.equal(f.lights(),false);if(g.select)assert.equal(f.$(g.select).value,g.options[0].value);else assert.equal(f.uis[id].mode,'full');
    f.nav.pause();assert.equal(f.nav.context(),id+'|pause');assert.ok(f.uis[id].paused);p('blue');assert.equal(f.nav.context(),id+'|play');assert.equal(f.uis[id].paused,false);
    f.nav.pause();p('orange');assert.equal(f.nav.context(),id+'|play');
    f.$(g.prefix+'-finish').hidden=false;f.nav.refresh();assert.equal(f.nav.context(),id+'|finish');p('green');assert.equal(f.nav.context(),id+'|count');p('red');assert.equal(f.screen(),'home');
  }
});
