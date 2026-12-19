'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const api=require('../number-guess');
test('treasure UI hides guesses until every player answers, counts gems and supports replay',()=>{
  class Element{
    constructor(){this.children=[];this.style={};this.hidden=false;this.value='';this.textContent='';}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    setAttribute(){}
    focus(){}
  }
  const nodes=new Map();
  const $=id=>{if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);};
  const document={getElementById:$,createElement:()=>new Element()};
  let now=1000,home=false,n=2;
  const state={...api.newGame(2,'easy'),rounds:[{correct:4,choices:[2,4,5,7],layout:[0,14,22,39]}]};
  const context={document,NumberGuess:{...api,newGame:()=>state},performance:{now:()=>now}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../number-ui'),'utf8'),context);
  const ui=context.NumberUI.create({count:()=>n,setCount:value=>{n=value;},onHome:()=>{home=true;}});
  $('number-mode').value='easy';
  ui.input({player:0,color:'red'});
  assert.equal($('number-gems').children.length,4);
  assert.equal($('number-next').hidden,true);
  ui.input({player:0,color:'orange'});
  assert.equal($('number-players').children[0].children[2].textContent,'✓ Kész');
  assert.equal($('number-next').hidden,true);
  $('number-choices').children[0].onclick();
  assert.equal($('number-prompt').textContent,'Pontosan 4 drágakő!');
  assert.deepEqual(Array.from($('number-gems').children,x=>x.textContent),['1','2','3','4']);
  assert.equal($('number-next').hidden,false);
  ui.input({player:0,color:'red'});assert.equal($('number-finish').hidden,true);
  now+=700;ui.input({player:0,color:'red'});assert.equal($('number-finish').hidden,false);
  ui.input({player:0,color:'red'});assert.equal($('number-play').hidden,false);
  $('number-home').onclick();assert.equal(home,true);
  ui.reset();assert.equal($('number-intro').hidden,false);
});
