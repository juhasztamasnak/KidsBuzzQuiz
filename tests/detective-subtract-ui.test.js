'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const api=require('../animal-detectives');

test('subtraction scene marks exactly the departing animals and reveals the remaining group',()=>{
  class MockElement{
    constructor(){this.children=[];this.dataset={};this.attributes={};this.className='';this.textContent='';this.classList={
      add:(...classes)=>{this.className=[...new Set([...this.className.split(' '),...classes])].join(' ').trim();},
      remove:(...classes)=>{this.className=this.className.split(' ').filter(x=>!classes.includes(x)).join(' ');}
    };}
    append(...children){this.children.push(...children);}
    prepend(...children){this.children.unshift(...children);}
    replaceChildren(...children){this.children=children;}
    setAttribute(key,value){this.attributes[key]=value;}
    focus(){}
  }
  const elements=new Map(),document={createElement:()=>new MockElement(),getElementById:id=>{
    if(!elements.has(id))elements.set(id,new MockElement());return elements.get(id);
  }};
  const spoken=[];
  const state=api.newGame(1,()=>.5),round=state.rounds[5],context={
    document,AnimalDetectives:{...api,newGame:()=>({...state,index:5,phase:'question'})},
    QuizNarration:{stop(){},parts:r=>[r.prompt],play(){},feedback:(kind,n)=>spoken.push([kind,n])},
    performance:{now:()=>1000},clearTimeout:()=>{},setTimeout:()=>0
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../detective-ui'),'utf8'),context);
  const ui=context.DetectiveUI.create({count:()=>1,onHome:()=>{}});
  ui.input({player:0,color:'red'});
  const scene=elements.get('detective-scene');
  const row=scene.children[0].children[1];
  assert.equal(row.children.length,round.total);
  const departing=row.children.filter(x=>x.className.split(' ').includes('departing'));
  assert.equal(departing.length,round.leaving);
  assert.ok(departing.every(tile=>tile.children.some(c=>c.textContent==='✕')));
  assert.equal(elements.get('detective-prompt').textContent,round.prompt);
  const correctIndex=round.choices.findIndex(x=>x.id===round.correct);
  const wrongIndex=round.choices.findIndex(x=>x.id!==round.correct);
  ui.input({player:0,color:api.colors[wrongIndex]});
  assert.equal(scene.children[0].children[1].children.length,round.total);
  ui.input({player:0,color:api.colors[correctIndex]});
  assert.deepEqual(spoken,[['retry',1],['praise',1]]);
  assert.equal(scene.children[0].children[0].children.length,round.remaining);
  assert.equal(scene.children[0].children[1].textContent,round.total+' − '+round.leaving+' = '+round.remaining+' ⭐');
});
