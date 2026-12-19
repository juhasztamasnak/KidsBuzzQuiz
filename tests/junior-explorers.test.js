'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../junior-explorers');
test('question bank contains 60 unique and valid questions across five topics',()=>{
  assert.equal(api.bank.length,60);
  assert.equal(new Set(api.bank.map(q=>q.id)).size,60);
  for(const q of api.bank){assert.equal(new Set([q.correct,...q.wrong]).size,4);assert.ok(q.explanation&&q.prompt&&api.topics[q.topic]);}
});
test('each expedition draws exactly three distinct questions per topic and all four answers are unique',()=>{
  const answers=new Set(),draws=new Set();
  for(let i=0;i<100;i++){
    const rounds=api.makeRounds();
    assert.equal(rounds.length,15);
    assert.equal(new Set(rounds.map(q=>q.id)).size,15);
    for(const t of Object.keys(api.topics))assert.equal(rounds.filter(q=>q.topic===t).length,3);
    for(const r of rounds){assert.equal(new Set(r.choices).size,4);assert.equal(r.choices.filter(x=>x===r.correct).length,1);answers.add(r.choices.indexOf(r.correct));}
    draws.add(rounds.map(q=>q.id).join(','));
  }
  assert.equal(answers.size,4);assert.ok(draws.size>1);
});
test('one to four players can finish without double scoring; wrong attempts and premature advances do not count',()=>{
  for(let p=1;p<=4;p++){
    let g=api.newGame(p,()=>.5);
    for(let i=0;i<g.rounds.length;i++){
      const r=g.rounds[i],color=api.colors[r.choices.indexOf(r.correct)],wrong=api.colors.find(c=>c!==color);
      assert.equal(api.next(g),g);assert.equal(api.answer(g,-1,color),g);assert.equal(api.answer(g,0,'red'),g);
      for(let player=0;player<p;player++){
        g=api.answer(g,player,wrong);assert.equal(g.stars[player],i);assert.equal(g.last.hit,false);
        g=api.answer(g,player,color);assert.equal(g.stars[player],i+1);assert.equal(api.answer(g,player,color),g);
      }
      assert.equal(g.phase,'reveal');g=api.next(g);
    }
    assert.equal(g.phase,'finished');assert.deepEqual(g.stars,Array(p).fill(15));assert.equal(api.next(g),g);
  }
  assert.throws(()=>api.newGame(0));assert.throws(()=>api.newGame(5));
});

