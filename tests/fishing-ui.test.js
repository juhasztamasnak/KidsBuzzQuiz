'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const api=require('../fishing-game'),KidsBuzz=require('../buzz');
test('fishing UI runs two players through catch, pause, finish and restart',()=>{
  let t=1000,count=2,frameId=0,home=false,width=1200,height=600;
  const frames=new Map(),elements=new Map();
  const ctx=new Proxy({}, {get(target,key){if(key in target)return target[key];if(key==='createLinearGradient')return ()=>({addColorStop(){}});return ()=>{};}});
  class Element{
    constructor(tag){this.tagName=tag;this.children=[];this.style={setProperty(){}};this.dataset={};this.classList={toggle(){}};this.className='';this.hidden=false;this.disabled=false;this.textContent='';}
    append(...children){this.children.push(...children);}replaceChildren(...children){this.children=children;}setAttribute(){}
    querySelector(selector){return this.querySelectorAll(selector)[0];}
    querySelectorAll(selector){const match=n=>selector.startsWith('.')?n.className.split(' ').includes(selector.slice(1)):n.tagName===selector;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(selector)]);}
    getContext(){return ctx;}getBoundingClientRect(){return {width,height};}
  }
  const document={createElement:tag=>new Element(tag),getElementById:id=>{if(!elements.has(id))elements.set(id,new Element('div'));return elements.get(id);}};
  const $=document.getElementById;let initial;
  const context={document,FishingGame:{...api,create:(n,m,r,at)=>(initial=api.create(n,m,()=>.5,at))},KidsBuzz,performance:{now:()=>t},requestAnimationFrame:cb=>{frames.set(++frameId,cb);return frameId;},cancelAnimationFrame:id=>frames.delete(id)};
  vm.runInNewContext(fs.readFileSync(require.resolve('../fishing-ui'),'utf8'),context);
  const ui=context.FishingUI.create({count:()=>count,setCount:n=>count=n,onHome:()=>{home=true;}});
  function advance(ms){t+=ms;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(cb=>cb());}
  $('fishing-mode').value='easy';$('fishing-start').onclick();
  const player=i=>$('fishing-controls').children[i],score=i=>player(i).querySelector('.fishing-catch').textContent;
  assert.equal($('fishing-intro').hidden,true);assert.equal($('fishing-controls').children.length,2);
  assert.equal($('fishing-countdown').textContent,'3');advance(3000);
  const targets=initial.players.map(p=>p.targets);
  player(0).querySelectorAll('button')[api.colors.indexOf(targets[0][0])].onclick();
  assert.match(player(0).querySelector('.fishing-target').textContent,/Várj/);
  assert.equal(player(1).querySelector('.fishing-target').textContent,api.marks[targets[1][0]]+' '+api.names[targets[1][0]]);
  ui.pause();assert.equal(frames.size,0);advance(20000);ui.resume();
  assert.match(player(0).querySelector('.fishing-target').textContent,/Várj/);
  advance(650);assert.match(player(0).querySelector('.fishing-target').textContent,/Kapás/);
  player(0).querySelectorAll('button')[4].onclick();assert.match(score(0),/1$/);assert.match(score(1),/0$/);
  width=1920;height=800;advance(700);assert.equal($('fishing-canvas').width,1920);
  for(let i=1;i<api.ROUNDS;i++){ui.input({player:0,color:targets[0][i]});advance(650);ui.input({player:0,color:'red'});advance(700);}
  assert.match(score(0),/12$/);assert.equal($('fishing-finish').hidden,true);
  for(let i=0;i<api.ROUNDS;i++){ui.input({player:1,color:targets[1][i]});advance(650);ui.input({player:1,color:'red'});advance(700);}
  assert.equal($('fishing-finish').hidden,false);assert.equal($('fishing-result-title').textContent,'1. játékos nyert!');
  advance(700);ui.input({player:0,color:'red'});assert.equal($('fishing-intro').hidden,false);
  $('fishing-count').value='4';$('fishing-count').onchange();assert.equal(count,4);
  $('fishing-home').onclick();assert.equal(home,true);ui.stop();assert.equal(frames.size,0);
});
