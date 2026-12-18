'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const api=require('../frog-race'),KidsBuzz=require('../buzz');
test('UI draws the pond, coordinates two mouse/keyboard players, handles pause, finish and replay',()=>{
  let t=1000,frameId=0,count=2,home=false,width=1000,height=500;
  const frames=new Map(),elements=new Map(),draws=[],radii=[],frogScales=[];
  const ctx=new Proxy({},{
    get(target,key){
      if(key in target)return target[key];
      if(key==='createLinearGradient')return ()=>({addColorStop(){}});
      return (...args)=>{if(key==='fillText')draws.push(args[0]);if(key==='arc')radii.push(args[2]);if(key==='scale'&&args[0]===args[1])frogScales.push(args[0]);};
    }
  });
  class MockElement{
    constructor(tag){this.tagName=tag;this.children=[];this.className='';this.dataset={};this.style={setProperty(){}};this.hidden=false;this.disabled=false;this.textContent='';this.classList={toggle(){}};}
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    setAttribute(){}
    querySelector(selector){return this.querySelectorAll(selector)[0];}
    querySelectorAll(selector){const matches=selector.startsWith('.')?n=>n.className.split(' ').includes(selector.slice(1)):n=>n.tagName===selector;return this.children.flatMap(n=>[...(matches(n)?[n]:[]),...n.querySelectorAll(selector)]);}
    getContext(){return ctx;}
    getBoundingClientRect(){return {width,height};}
  }
  const document={createElement:tag=>new MockElement(tag),getElementById:id=>{if(!elements.has(id))elements.set(id,new MockElement('div'));return elements.get(id);}};
  const $=document.getElementById;
  const context={document,FrogRace:{...api,newRace:(n,r,at)=>api.newRace(n,()=>0,at)},KidsBuzz,performance:{now:()=>t},requestAnimationFrame:cb=>{frames.set(++frameId,cb);return frameId;},cancelAnimationFrame:id=>frames.delete(id)};
  vm.runInNewContext(fs.readFileSync(require.resolve('../frog-ui'),'utf8'),context);
  const ui=context.FrogUI.create({count:()=>count,setCount:n=>count=n,onHome:()=>{home=true;}});
  function advance(ms){t+=ms;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(cb=>cb());}
  assert.equal($('frog-intro').hidden,false);
  $('frog-start').onclick();assert.equal($('frog-controls').children.length,2);
  assert.equal($('frog-countdown').textContent,'3');assert.ok(draws.includes('C É L'));
  const smallPad=Math.max(...radii),smallFrog=Math.max(...frogScales);
  radii.length=0;frogScales.length=0;width=1920;height=850;advance(0);
  assert.ok(Math.max(...radii)>smallPad*1.6,'pads scale with larger viewport');
  assert.ok(Math.max(...frogScales)>smallFrog*1.6,'frogs scale with larger viewport');
  assert.equal($('frog-pond').width,1920);assert.equal($('frog-pond').height,850);
  const player=i=>$('frog-controls').children[i];
  const target=i=>player(i).querySelector('.frog-target');
  const buttons=i=>player(i).querySelectorAll('button');
  assert.ok(buttons(0).every(b=>b.disabled));
  advance(3000);assert.equal(target(0).textContent,'● Kék');
  buttons(0)[0].onclick();assert.equal(target(0).textContent,'Ugrás…');
  assert.equal(player(1).querySelector('.frog-steps').textContent,'0/8');
  ui.input({player:1,color:'blue'});
  advance(api.JUMP);buttons(0)[0].onclick();ui.input({player:1,color:'blue'});
  advance(api.JUMP);assert.equal(buttons(0)[4].disabled,false);
  buttons(0)[4].onclick();assert.equal(player(0).querySelector('.frog-bonus').textContent,'★ 1/2');
  assert.equal(buttons(0)[4].disabled,true);
  ui.pause();assert.equal(frames.size,0);advance(10000);ui.input({player:0,color:'blue'});
  assert.equal(player(0).querySelector('.frog-steps').textContent,'2/8');
  ui.resume();
  for(let i=2;i<api.STEPS;i++){ui.input({player:0,color:'blue'});ui.input({player:1,color:'blue'});advance(api.JUMP+20);}
  assert.equal($('frog-finish').hidden,false);assert.equal($('frog-result-title').textContent,'Döntetlen!');
  assert.equal($('frog-results').children.length,2);
  advance(700);ui.input({player:0,color:'red'});
  assert.equal($('frog-intro').hidden,false);assert.equal(frames.size,0);
  $('frog-count').value='4';$('frog-count').onchange();assert.equal(count,4);
  $('frog-start').onclick();assert.equal($('frog-controls').children.length,4);
  $('frog-home').onclick();assert.equal(home,true);ui.stop();assert.equal(frames.size,0);
});
