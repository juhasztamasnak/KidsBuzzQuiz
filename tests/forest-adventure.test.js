'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {makeRounds,newGame,answer,next,colors}=require('../forest-adventure');
const correctColor=r=>colors[r.choices.findIndex(o=>o.id===r.correct)];
test('seven varied rounds, four distinct options and exactly one correct answer',()=>{
  for(let i=0;i<200;i++){
    const rounds=makeRounds();
    assert.deepEqual(rounds.map(r=>r.type),['recognize','food','home','color','shape','count','group','pattern','weather','size','group']);
    for(const r of rounds){
      assert.equal(r.choices.length,4);assert.equal(new Set(r.choices.map(o=>o.id)).size,4);
      assert.equal(r.choices.filter(o=>o.id===r.correct).length,1);assert.ok(r.prompt);
    }
    const color=rounds[3],shape=rounds[4],count=rounds[5];
    assert.equal(color.choices.find(o=>o.id===color.correct).hue,color.hue);
    assert.equal(shape.choices.find(o=>o.id===shape.correct).shape,shape.shape);
    assert.equal(count.choices.find(o=>o.id===count.correct).dots,count.quantity);
  }
});
test('incorrect answer rewards nothing; retry and independent players',()=>{
  let state=newGame(2,()=>.5),right=correctColor(state.rounds[0]),wrong=colors.find(c=>c!==right);
  assert.equal(next(state),state);assert.equal(answer(state,2,right),state);assert.equal(answer(state,0,'red'),state);
  state=answer(state,0,wrong);assert.deepEqual(state.stars,[0,0]);assert.equal(state.last.hit,false);
  state=answer(state,0,right);assert.equal(state.phase,'question');assert.deepEqual(state.stars,[1,0]);
  assert.equal(answer(state,0,right),state);
  state=answer(state,1,right);assert.equal(state.phase,'celebrate');
  assert.equal(answer(state,1,right),state);state=next(state);assert.equal(state.index,1);assert.deepEqual(state.correct,[false,false]);
});
test('one to four players complete and replay all rounds',()=>{
  for(let players=1;players<=4;players++){
    let state=newGame(players);
    for(let i=0;i<state.rounds.length;i++){
      for(let p=0;p<players;p++)state=answer(state,p,correctColor(state.rounds[i]));
      assert.equal(state.phase,'celebrate');state=next(state);
    }
    assert.equal(state.phase,'finished');assert.deepEqual(state.stars,Array(players).fill(11));
    assert.equal(next(state),state);assert.deepEqual(newGame(players).stars,Array(players).fill(0));
  }
  assert.throws(()=>newGame(0));assert.throws(()=>newGame(5));
});

