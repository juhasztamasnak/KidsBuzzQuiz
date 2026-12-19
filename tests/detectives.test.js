'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../animal-detectives');
test('eight varied cases have four unique choices and a single right answer',()=>{
  for(let i=0;i<100;i++){
    const rounds=api.makeRounds();
    assert.equal(rounds.length,12);
    assert.deepEqual(rounds.map(r=>r.type),['memory','clue','add','pattern','missing','subtract','odd','pattern','filter-count','compare','habitat','pattern']);
    for(const r of rounds){assert.equal(r.choices.length,4);assert.equal(new Set(r.choices.map(c=>c.id)).size,4);assert.equal(r.choices.filter(c=>c.id===r.correct).length,1);}
    assert.equal(rounds[0].study[rounds[0].focus].id,rounds[0].correct);
    assert.equal(rounds[4].study.filter(a=>!rounds[4].display.includes(a))[0].id,rounds[4].correct);
    assert.equal(Number(rounds[2].correct),rounds[2].groups.reduce((a,b)=>a+b));
    assert.equal(Number(rounds[5].correct),rounds[5].total-rounds[5].leaving);
  }
});
test('memory blocks answers until ready, and no player loses stars for mistakes',()=>{
  let s=api.newGame(2,()=>.5);
  assert.equal(api.answer(s,0,'blue'),s);assert.equal(api.next(s),s);
  s=api.reveal(s);assert.equal(s.phase,'question');
  const r=s.rounds[0],right=api.colors[r.choices.findIndex(c=>c.id===r.correct)],wrong=api.colors.find(c=>c!==right);
  s=api.answer(s,0,wrong);assert.deepEqual(s.stars,[0,0]);assert.equal(s.last.hit,false);
  s=api.answer(s,0,right);assert.equal(s.phase,'question');assert.equal(api.answer(s,0,right),s);
  s=api.answer(s,1,right);assert.equal(s.phase,'celebrate');assert.deepEqual(s.stars,[1,1]);
});
test('all four players finish every case, including second memory stage',()=>{
  let s=api.newGame(4);
  for(let i=0;i<s.rounds.length;i++){
    assert.equal(s.index,i);
    if([0,4].includes(i)){assert.equal(s.phase,'study');s=api.reveal(s);}
    else assert.equal(s.phase,'question');
    const r=s.rounds[i],color=api.colors[r.choices.findIndex(c=>c.id===r.correct)];
    for(let p=0;p<4;p++)s=api.answer(s,p,color);
    assert.equal(s.phase,'celebrate');s=api.next(s);
  }
  assert.equal(s.phase,'finished');assert.deepEqual(s.stars,[12,12,12,12]);
  assert.equal(api.answer(s,0,'blue'),s);assert.throws(()=>api.newGame(0));
});


test('subtraction uses the same explicit total, departures and remainder everywhere',()=>{
  const seen=new Set();
  let seed=123456;
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<500;i++){
    const r=api.makeRounds(rng)[5],answer=Number(r.correct);
    seen.add(r.total+':'+r.leaving);
    assert.equal(r.prompt,r.total+' állat játszik együtt. '+r.leaving+' hazamegy. Hány állat marad?');
    assert.equal(r.remaining,r.total-r.leaving);
    assert.equal(answer,r.remaining);
    assert.equal(r.choices.length,4);
    assert.equal(new Set(r.choices.map(c=>c.number)).size,4);
    assert.ok(r.choices.every(c=>Number.isInteger(c.number)&&c.number>=1&&c.number<=10));
    assert.ok(r.choices.some(c=>c.number===r.total));
    assert.equal(r.choices.filter(c=>c.number===answer).length,1);
  }
  assert.equal(seen.size,12);
});
