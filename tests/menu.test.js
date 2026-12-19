'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {worlds,initial,transition}=require('../menu');
const input=(state,color,player=0)=>transition(state,{type:'input',player,color});
test('four age worlds have distinct Buzz colors and ids',()=>{
  assert.equal(worlds.length,4);
  assert.equal(new Set(worlds.map(w=>w.color)).size,4);
  assert.equal(new Set(worlds.map(w=>w.id)).size,4);
  assert.deepEqual(worlds.map(w=>w.age),['2–4 év','3–5 év','5–7 év','7–9 év']);
});
test('each color selects a world; red confirms and returns',()=>{
  for(const world of worlds){
    let state=input(initial(),world.color);
    assert.deepEqual(state,{screen:'home',selected:world.id});
    state=input(state,'red');assert.deepEqual(state,{screen:world.id==='animal-friends'?'animals':world.id==='forest-adventure'?'forest':world.id==='animal-detectives'?'detectives':'junior',selected:world.id});
    assert.deepEqual(input(state,'blue'),state);
    assert.deepEqual(input(state,'red'),state);
    assert.deepEqual(transition(state,{type:'home'}),initial());
  }
});
test('unselected red opens arcade selection, but other players do not navigate',()=>{
  const arcade=input(initial(),'red');
  assert.deepEqual(arcade,{screen:'arcade',selected:null});
  assert.deepEqual(input(initial(),'red',1),initial());
  assert.deepEqual(transition(initial(),{type:'frog'}),{screen:'frog',selected:null});
  const frog=input(arcade,'blue');
  assert.deepEqual(frog,{screen:'frog',selected:null});
  const meteor=input(arcade,'orange');
  assert.deepEqual(meteor,{screen:'meteor',selected:null});
  const safari=input(arcade,'green');
  assert.deepEqual(safari,{screen:'safari',selected:null});
  const number=input(arcade,'yellow');
  assert.deepEqual(number,{screen:'number',selected:null});
  assert.deepEqual(transition(initial(),{type:'number'}),number);
  assert.equal(input(arcade,'yellow',1),arcade);
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(number,color),number);
  assert.deepEqual(transition(initial(),{type:'safari'}),safari);
  assert.equal(input(arcade,'green',1),arcade);
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(safari,color),safari);
  const more=input(arcade,'red');
  assert.deepEqual(more,{screen:'arcade-more',selected:null});
  assert.deepEqual(input(more,'red'),initial());
  const fishing=input(more,'blue');
  assert.deepEqual(fishing,{screen:'fishing',selected:null});
  assert.deepEqual(transition(initial(),{type:'fishing'}),fishing);
  assert.equal(input(more,'blue',1),more);
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(fishing,color),fishing);
  assert.equal(input(arcade,'orange',1),arcade);
  assert.deepEqual(transition(initial(),{type:'meteor'}),meteor);
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(meteor,color),meteor);
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(frog,color),frog);
  assert.deepEqual(transition(frog,{type:'home'}),initial());
  assert.deepEqual(input(input(initial(),'green'),'green'),initial());
  assert.deepEqual(input(initial(),'blue',1),initial());
  assert.deepEqual(input(input(initial(),'green'),'red',2),{screen:'home',selected:'animal-detectives'});
});
test('one mouse click opens each world directly; controller selection remains two steps',()=>{
  for(const world of worlds){
    const selected=transition(initial(),{type:'select',id:world.id});
    const opened=transition(initial(),{type:'open-world',id:world.id});
    assert.deepEqual(opened,transition(selected,{type:'confirm'}));
    assert.notEqual(opened.screen,'home');
    assert.deepEqual(transition(opened,{type:'home'}),initial());
  }
  assert.deepEqual(transition(initial(),{type:'open-world',id:'unknown'}),initial());
});
test('setup isolates inputs from menu navigation',()=>{
  const setup=transition(initial(),{type:'setup'});
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(setup,color),setup);
  assert.deepEqual(transition(setup,{type:'home'}),initial());
});

