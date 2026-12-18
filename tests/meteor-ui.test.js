'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const api=require('../meteor-game'),KidsBuzz=require('../buzz');
test('meteor UI draws, handles independent players, pause, results and replay',()=>{
  let t=1000,count=2,frameId=0,home=false,width=1200,height=600;
  const frames=new Map(),elements=new Map();
  const ctx=new Proxy({}, {get(target,key){if(key in target)return target[key];if(key==='createLinearGradient')return ()=>({addColorStop(){}});return ()=>{};}});
  class Element{
    constructor(tag){this.tagName=tag;this.children=[];this.style={setProperty(){}};this.className='';this.hidden=false;this.disabled=false;this.textContent='';}
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    setAttribute(){}
    querySelector(selector){return this.querySelectorAll(selector)[0];}
    querySelectorAll(selector){const match=n=>selector.startsWith('.')?n.className.split(' ').includes(selector.slice(1)):n.tagName===selector;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(selector)]);}
    getContext(){return ctx;}getBoundingClientRect(){return {width,height};}
  }
  const document={createElement:tag=>new Element(tag),getElementById:id=>{if(!elements.has(id))elements.set(id,new Element('div'));return elements.get(id);}};
  const $=document.getElementById;
  let game;
  const context={document,MeteorGame:{...api,create:(n,m,r,at)=>(game=api.create(n,m,()=>0,at))},KidsBuzz,performance:{now:()=>t},requestAnimationFrame:cb=>{frames.set(++frameId,cb);return frameId;},cancelAnimationFrame:id=>frames.delete(id)};
  vm.runInNewContext(fs.readFileSync(require.resolve('../meteor-ui'),'utf8'),context);
  const ui=context.MeteorUI.create({count:()=>count,setCount:n=>count=n,onHome:()=>{home=true;}});
  function advance(ms){t+=ms;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(cb=>cb());}
  $('meteor-mode').value='fast';$('meteor-start').onclick();
  assert.equal($('meteor-intro').hidden,true);assert.equal($('meteor-controls').children.length,2);
  assert.equal($('meteor-countdown').textContent,'3');
  const player=i=>$('meteor-controls').children[i],score=i=>player(i).querySelector('.meteor-score').textContent;
  assert.ok(player(0).querySelectorAll('button').every(b=>b.disabled));
  const p0=game.players[0].targets[0],p1=game.players[1].targets[0];
  advance(3000);assert.equal(player(0).querySelector('.meteor-target').textContent,api.marks[p0.color]+' '+api.names[p0.color]);
  assert.ok(player(1).querySelectorAll('button').every(b=>b.disabled));
  player(0).querySelectorAll('button')[api.colors.indexOf(p0.color)].onclick();assert.equal(score(0),'★ 1');assert.equal(score(1),'★ 0');
  advance(p1.at);assert.equal(player(1).querySelector('.meteor-target').textContent,api.marks[p1.color]+' '+api.names[p1.color]);
  ui.input({player:1,color:p1.color});assert.equal(score(1),'★ 1');
  width=1920;height=800;advance(0);assert.equal($('meteor-canvas').width,1920);
  ui.pause();assert.equal(frames.size,0);advance(20000);ui.resume();assert.equal(score(0),'★ 1');
  const bonus=game.players[1].targets.find(t=>t.color==='red');
  advance(bonus.at-p1.at);ui.input({player:1,color:'red'});assert.equal(score(1),'★ 3');
  advance(game.end-game.start-bonus.at);assert.equal($('meteor-finish').hidden,false);assert.equal($('meteor-result-title').textContent,'2. játékos nyert!');
  advance(700);ui.input({player:0,color:'red'});assert.equal($('meteor-intro').hidden,false);
  $('meteor-count').value='4';$('meteor-count').onchange();assert.equal(count,4);
  $('meteor-home').onclick();assert.equal(home,true);ui.stop();assert.equal(frames.size,0);
});
