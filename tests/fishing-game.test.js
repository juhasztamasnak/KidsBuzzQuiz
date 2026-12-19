'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const f=require('../fishing-game');
test('each player has exactly 12 fish and three of every color',()=>{
  let seed=5;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
  const g=f.create(4,'easy',random,100);
  for(const p of g.players)for(const color of f.colors)assert.equal(p.targets.filter(c=>c===color).length,3);
  assert.notDeepEqual(g.players[0].targets,g.players[1].targets);
  assert.throws(()=>f.create(5));
});
test('correct bait then red on bite, no penalty or duplicate catches',()=>{
  let g=f.create(2,'easy',()=>.5),t=g.start;
  const target=g.players[0].targets[0],wrong=f.colors.find(c=>c!==target);
  assert.equal(f.press(g,0,target,t-1),g);assert.equal(f.press(g,0,wrong,t),g);
  assert.equal(f.press(g,0,'red',t),g);
  g=f.press(g,0,target,t);assert.equal(f.state(g,0,t),'wait');
  assert.equal(f.state(g,1,t),'choose');assert.equal(f.press(g,0,'red',t+649),g);
  assert.equal(f.state(g,0,t+100000),'bite');
  g=f.press(g,0,'red',t+650);assert.equal(g.players[0].caught.length,1);
  assert.equal(g.players[1].caught.length,0);assert.equal(f.press(g,0,'red',t+651),g);
  assert.equal(f.state(g,0,t+650),'caught');assert.equal(f.state(g,0,t+650+f.REST),'choose');
});
test('timed bite closes and recurs indefinitely without losing a fish',()=>{
  let g=f.create(1,'fast',()=>.3),t=g.start;g=f.press(g,0,g.players[0].targets[0],t);
  const {wait,window}=g.mode;assert.equal(f.state(g,0,t+wait),'bite');
  assert.equal(f.state(g,0,t+wait+window),'wait');assert.equal(f.press(g,0,'red',t+wait+window),g);
  assert.equal(f.state(g,0,t+2*wait+window),'bite');
  g=f.press(g,0,'red',t+2*wait+window);assert.equal(g.players[0].caught.length,1);
});
test('the first of 12 catches wins; others may finish, equal finish times tie',()=>{
  let g=f.create(3,'easy',()=>.2);
  for(let player=0;player<3;player++){
    let t=g.start+(player===2?50:0);
    for(let i=0;i<f.ROUNDS;i++){
      g=f.press(g,player,g.players[player].targets[i],t);t+=g.mode.wait;
      g=f.press(g,player,'red',t);t+=f.REST;
    }
    assert.equal(f.state(g,player,t),'finished');if(player<2)assert.equal(f.finished(g),false);
  }
  assert.equal(f.finished(g),true);assert.deepEqual(f.standings(g).map(r=>r.rank),[1,1,3]);
});
