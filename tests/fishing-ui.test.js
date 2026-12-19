'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const api=require('../fishing-game'),KidsBuzz=require('../buzz');

test('offline UI starts, plays a catch through onscreen and controller dispatch, pauses and replays',()=>{
  let t=1000,count=2,frameId=0,home=false,game;
  const frames=new Map(),elements=new Map();
  class Element {
    constructor(){this.children=[];this.style={};this.dataset={};this.className='';this.hidden=false;this.disabled=false;this.textContent='';this.classList={toggle(){}};}
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    setAttribute(){}
    focus(){}
    find(cls){return this.children.find(n=>n.className.split(' ').includes(cls))||this.children.map(n=>n.find(cls)).find(Boolean);}
  }
  const $=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  const context={document:{createElement:()=>new Element(),getElementById:$},KidsBuzz,
    FishingGame:{...api,create:(n,m,r,at)=>(game=api.create(n,m,()=>.5,at))},
    performance:{now:()=>t},requestAnimationFrame:cb=>{frames.set(++frameId,cb);return frameId;},cancelAnimationFrame:id=>frames.delete(id)};
  vm.runInNewContext(fs.readFileSync(require.resolve('../fishing-ui'),'utf8'),context);
  const ui=context.FishingUI.create({count:()=>count,setCount:n=>count=n,onHome:()=>{home=true;}});
  function advance(ms){t+=ms;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(cb=>cb());}
  $('fish-count').value='4';$('fish-count').onchange();assert.equal(count,4);
  $('fish-count').value='2';$('fish-count').onchange();
  ui.input({player:1,color:'red'});assert.equal($('fish-play').hidden,true);
  ui.input({player:0,color:'red'});assert.equal($('fish-intro').hidden,true);
  const p=$('fish-lanes').children[0], rival=$('fish-lanes').children[1], keys=p.find('fish-buttons').children;
  assert.equal(p.find('fish-badge').textContent,'3');
  assert.equal($('fish-lanes').children.length,2);
  assert.ok(keys.every(b=>b.disabled));
  const attempt=game.players[0].schedule[0];
  advance(attempt.at-t);assert.equal(p.find('fish-lake').dataset.phase,'bite');
  assert.equal(keys[4].disabled,false);keys[4].onclick();
  assert.equal(p.find('fish-lake').dataset.phase,'reel');
  ui.pause();assert.equal(frames.size,0);
  advance(12000);
  ui.input({player:0,color:attempt.steps[0]});assert.equal(attempt.step,0);
  ui.resume();
  for(const color of attempt.steps)ui.input({player:0,color});
  assert.equal(p.find('fish-score').textContent,'⭐ '+attempt.fish.points);
  assert.equal(rival.find('fish-score').textContent,'⭐ 0');
  assert.equal(p.find('fish-lake').dataset.phase,'caught');
  advance(game.end-attempt.at+700);
  assert.equal($('fish-finish').hidden,false);assert.equal($('fish-result-title').textContent,'1. játékos nyert!');
  ui.input({player:0,color:'red'});
  assert.equal($('fish-finish').hidden,true);assert.equal($('fish-lanes').hidden,false);
  $('fish-home').onclick();assert.equal(home,true);
  ui.stop();assert.equal(frames.size,0);
});
