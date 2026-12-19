'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../number-guess');
test('all levels have eight unique counts, four distinct options and exactly one gem per occupied cell',()=>{
  for(const [mode,{min,max}] of Object.entries(api.modes)){
    for(let i=0;i<50;i++){
      const {rounds}=api.newGame(4,mode);
      assert.equal(rounds.length,8);
      assert.equal(new Set(rounds.map(r=>r.correct)).size,8);
      for(const r of rounds){
        assert.equal(new Set(r.choices).size,4);
        assert.ok(r.choices.includes(r.correct));
        assert.ok(r.choices.every(n=>n>=min&&n<=max));
        assert.equal(r.layout.length,r.correct);
        assert.equal(new Set(r.layout).size,r.correct);
        assert.ok(r.layout.every(n=>n>=0&&n<60));
      }
    }
  }
});
function fixed(count){
  return {...api.newGame(count,'normal'),rounds:[{correct:15,choices:[12,15,18,22]}]};
}
test('locks one guess per player, reveals only after everyone and awards exact matches',()=>{
  let g=fixed(4);
  assert.equal(api.answer(g,4,'blue'),g);
  assert.equal(api.answer(g,0,'red'),g);
  g=api.answer(g,0,'orange');
  assert.equal(g.phase,'guess');assert.deepEqual(g.scores,[0,0,0,0]);
  assert.equal(api.answer(g,0,'blue'),g);
  assert.equal(api.next(g),g);
  g=api.answer(g,1,'green');g=api.answer(g,2,'orange');g=api.answer(g,3,'yellow');
  assert.equal(g.phase,'reveal');assert.deepEqual(g.award,[2,0,2,0]);
  assert.equal(api.answer(g,1,'orange'),g);
  g=api.next(g);assert.equal(g.phase,'finished');assert.deepEqual(api.winners(g),[0,2]);
});
test('equal closest non-exact guesses share the award',()=>{
  let g=fixed(3);
  g=api.answer(g,0,'blue');g=api.answer(g,1,'green');g=api.answer(g,2,'yellow');
  assert.deepEqual(g.award,[1,1,0]);
});
test('solo near guess earns one but a far guess earns none',()=>{
  assert.deepEqual(api.answer(fixed(1),0,'blue').scores,[1]);
  assert.deepEqual(api.answer(fixed(1),0,'yellow').scores,[0]);
});
test('whole game advances and resets guesses without losing scores',()=>{
  let g=api.newGame(2,'hard');
  for(let i=0;i<8;i++){
    const color=api.colors[g.rounds[i].choices.indexOf(g.rounds[i].correct)];
    g=api.answer(g,0,color);g=api.answer(g,1,color);
    g=api.next(g);
    if(i<7)assert.deepEqual(g.guesses,[null,null]);
  }
  assert.equal(g.phase,'finished');assert.deepEqual(g.scores,[16,16]);
});
