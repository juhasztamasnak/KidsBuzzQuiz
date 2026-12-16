'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {animals,colors,makeRounds,newGame,answer,next}=require('../animal-friends');
const rng=()=>.37;
const colorFor=round=>colors[round.choices.indexOf(round.id)];
test('all seven animals appear exactly once, with 4 distinct choices',()=>{
  for(const mode of ['picture','sound','mixed']){
    const rounds=makeRounds(mode,rng);assert.equal(rounds.length,7);
    assert.deepEqual(new Set(rounds.map(r=>r.id)),new Set(animals.map(a=>a.id)));
    for(const round of rounds){assert.equal(round.choices.length,4);assert.equal(new Set(round.choices).size,4);assert.ok(round.choices.includes(round.id));}
    if(mode==='mixed')assert.deepEqual(rounds.map(r=>r.mode),['picture','sound','picture','sound','picture','sound','picture']);
    else assert.ok(rounds.every(r=>r.mode===mode));
  }
});
test('wrong answer does not deduct stars, can retry',()=>{
  let game=newGame(1,'mixed',rng),correct=colorFor(game.rounds[0]);
  game=answer(game,0,colors.find(c=>c!==correct));
  assert.equal(game.phase,'question');assert.equal(game.stars[0],0);assert.equal(game.feedback[0],'try');
  game=answer(game,0,correct);assert.equal(game.phase,'celebrate');assert.equal(game.stars[0],1);
  assert.equal(answer(game,0,correct),game);
});
test('multiplayer answers independently, duplicate and invalid player ignored',()=>{
  let game=newGame(4,'picture',rng),correct=colorFor(game.rounds[0]);
  assert.equal(answer(game,4,correct),game);
  assert.equal(answer(game,0,'red'),game);
  game=answer(game,1,correct);assert.equal(game.phase,'question');
  assert.equal(answer(game,1,correct),game);
  assert.equal(next(game),game);
  for(const player of [0,2,3])game=answer(game,player,correct);
  assert.equal(game.phase,'celebrate');assert.deepEqual(game.stars,[1,1,1,1]);
  game=next(game);assert.deepEqual(game.correct,[false,false,false,false]);assert.equal(game.index,1);
});
test('finish after seven rounds with seven stars each',()=>{
  let game=newGame(2,'sound',rng);
  for(let i=0;i<7;i++){
    const c=colorFor(game.rounds[game.index]);game=answer(game,0,c);game=answer(game,1,c);
    game=next(game);
  }
  assert.equal(game.phase,'finished');assert.deepEqual(game.stars,[7,7]);assert.equal(next(game),game);
});
test('media is available offline for every animal',()=>{
  require('../animal-media');
  for(const a of animals){
    const m=globalThis.AnimalMedia[a.id];assert.ok(m);
    const png=Buffer.from(m.image.split(',')[1],'base64');assert.equal(png.subarray(1,4).toString(),'PNG');
    const wav=Buffer.from(m.sound.split(',')[1],'base64');assert.equal(wav.subarray(0,4).toString(),'RIFF');assert.equal(wav.subarray(8,12).toString(),'WAVE');
    assert.equal(wav.readUInt32LE(24),11025);assert.equal(wav.readUInt32LE(40),55125);
  }
});
