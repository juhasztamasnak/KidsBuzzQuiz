'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const farm=require('../animal-friends'),forest=require('../forest-adventure');
require('../animal-media');
class Element{
 constructor(){this.children=[];this.dataset={};this.style={setProperty(){}};this.className='';this.hidden=false;this.isConnected=true;
  this.classList={add:(...c)=>{this.className=[...new Set([...this.className.split(' '),...c])].join(' ');},remove:(...c)=>{this.className=this.className.split(' ').filter(x=>!c.includes(x)).join(' ');}};
 }
 append(...c){this.children.push(...c);}
 replaceChildren(...c){this.children=c;}
 setAttribute(){}
 addEventListener(event,fn){this[event]=fn;}
 focus(){}
 querySelector(){return null;}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
 remove(){this.isConnected=false;}
}
for(const [name,api,globalName,uiName] of [['farm',farm,'AnimalFriends','FarmUI'],['forest',forest,'ForestAdventure','ForestUI']]){
 test(name+' UI renders every full and thematic round without exceptions, including extra tasks',()=>{
  let now=1000;const spoken=[];
  const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  const context={document:{createElement:()=>new Element(),getElementById:$},[globalName]:api,AnimalMedia:globalThis.AnimalMedia,performance:{now:()=>now},setTimeout:()=>0,clearTimeout:()=>{},QuizNarration:{stop(){},parts:r=>[r.prompt],play(){},feedback:(kind,n)=>spoken.push([kind,n])}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../'+name+'-ui'),'utf8'),context);
  // Supply an identical deterministic game to UI and test.
  for(const [mode,button,n] of [['full','red',2],['theme','green',3],['short','blue',4]]){
   const game=api.newGame(n,()=>.42,mode);
   context[globalName]={...api,newGame:()=>game};
   const ui=context[uiName].create({count:()=>n,onHome(){}});
   ui.input({player:0,color:button});
   assert.equal($(name+'-play').hidden,false);
   assert.equal($(name+'-players').children.length,n);
   for(const r of game.rounds){
    assert.equal($(name+'-prompt').textContent,r.prompt);
    assert.equal($(name+'-choices').children.length,4);
    if(name==='forest'&&r.type==='color')assert.deepEqual($(name+'-choices').children.map(x=>x.dataset.color),api.colors);
    const correct=r.choices.findIndex(o=>o.id===r.correct),before=spoken.length;
    ui.input({player:0,color:api.colors[(correct+1)%4]});
    for(let player=0;player<n-1;player++){
     ui.input({player,color:api.colors[correct]});
     assert.deepEqual(spoken.slice(before),[['retry',n]],'no praise before everyone solves');
    }
    ui.input({player:n-1,color:api.colors[correct]});
    ui.input({player:n-1,color:api.colors[correct]});
    assert.deepEqual(spoken.slice(before),[['retry',n],['praise',n]]);
    now+=1000;ui.input({player:0,color:'red'});
   }
   assert.equal($(name+'-finish').hidden,false);
   ui.reset();
  }
 });
}
