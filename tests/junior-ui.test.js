'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const api=require('../junior-explorers');
test('UI shows correct explanation only after every player solves, then advances and resets',()=>{
  class MockElement{
    constructor(){this.children=[];this.dataset={};this.attributes={};this.className='';this.textContent='';this.hidden=false;this.disabled=false;
      const list=()=>this.className.split(' ').filter(Boolean);
      this.classList={add:(...c)=>{this.className=[...new Set([...list(),...c])].join(' ');},remove:(...c)=>{this.className=list().filter(x=>!c.includes(x)).join(' ');},toggle:(c,on)=>{if(on)this.classList.add(c);else this.classList.remove(c);}};
    }
    append(...children){this.children.push(...children);}
    replaceChildren(...children){this.children=children;}
    setAttribute(k,v){this.attributes[k]=v;}
    focus(){}
  }
  const elements=new Map(),document={createElement:()=>new MockElement(),getElementById:id=>{if(!elements.has(id))elements.set(id,new MockElement());return elements.get(id);}};
  const $=document.getElementById, state=api.newGame(2,()=>.5),round=state.rounds[0];
  let now=1000,home=false;const spoken=[];
  const context={document,QuizNarration:{stop(){},parts:(r,phase)=>[phase==='reveal'?r.explanation:r.prompt],play(){},feedback:(kind,n,tail)=>spoken.push({kind,n,tail})},JuniorExplorers:{...api,newGame:()=>state},performance:{now:()=>now},clearTimeout:()=>{},setTimeout:()=>0};
  vm.runInNewContext(fs.readFileSync(require.resolve('../junior-ui'),'utf8'),context);
  const ui=context.JuniorUI.create({count:()=>2,onHome:()=>{home=true;}});
  ui.input({player:0,color:'red'});
  assert.equal($('junior-prompt').textContent,round.prompt);
  assert.equal($('junior-choices').children.length,4);
  const correct=round.choices.indexOf(round.correct);
  const wrong=(correct+1)%4;
  $('junior-choices').children[wrong].onclick();
  assert.equal($('junior-explanation').hidden,true);
  ui.input({player:0,color:api.colors[correct]});
  assert.equal($('junior-next').hidden,true);
  assert.equal(spoken.length,1);assert.equal(spoken[0].kind,'retry');
  assert.equal($('junior-explanation').hidden,true);
  assert.ok($('junior-choices').children.every(b=>!b.disabled&& !b.className.includes('found')));
  $('junior-choices').children[correct].onclick();
  assert.equal($('junior-next').hidden,false);
  assert.equal(spoken.length,2);assert.equal(spoken[1].kind,'praise');assert.equal(spoken[1].n,2);assert.equal(spoken[1].tail[0],round.explanation);
  assert.equal($('junior-explanation').textContent,'⭐ '+round.explanation);
  assert.ok($('junior-choices').children.every(b=>b.disabled));
  now+=600;ui.input({player:0,color:'red'});
  assert.equal($('junior-prompt').textContent,state.rounds[1].prompt);
  assert.equal($('junior-explanation').hidden,true);
  $('junior-home').onclick();assert.equal(home,true);
  ui.reset();assert.equal($('junior-intro').hidden,false);assert.equal($('junior-play').hidden,true);
});

