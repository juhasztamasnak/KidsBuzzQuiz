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
test('unselected red launches frog race, but other players do not navigate',()=>{
  assert.deepEqual(input(initial(),'red'),{screen:'frog',selected:null});
  assert.deepEqual(input(initial(),'red',1),initial());
  assert.deepEqual(transition(initial(),{type:'frog'}),{screen:'frog',selected:null});
  const frog=input(initial(),'red');
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(frog,color),frog);
  assert.deepEqual(transition(frog,{type:'home'}),initial());
  assert.deepEqual(input(input(initial(),'green'),'green'),initial());
  assert.deepEqual(input(initial(),'blue',1),initial());
  assert.deepEqual(input(input(initial(),'green'),'red',2),{screen:'home',selected:'animal-detectives'});
});
test('mouse uses the same state transitions',()=>{
  const selected=transition(initial(),{type:'select',id:worlds[2].id});
  assert.equal(transition(selected,{type:'confirm'}).screen,'detectives');
  assert.deepEqual(transition(selected,{type:'home'}),initial());
  assert.deepEqual(transition(initial(),{type:'select',id:'unknown'}),initial());
});
test('setup isolates inputs from menu navigation',()=>{
  const setup=transition(initial(),{type:'setup'});
  for(const color of ['blue','orange','green','yellow','red'])assert.equal(input(setup,color),setup);
  assert.deepEqual(transition(setup,{type:'home'}),initial());
});

