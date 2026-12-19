'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {animals,colors,makeRounds,newGame,answer,next}=require('../animal-friends');
const rng=()=>.37;
const colorFor=round=>colors[round.choices.findIndex(c=>c.id===round.correct)];
test('six distinct interactive activities and four sequential bathing actions',()=>{
  const rounds=makeRounds(rng);
  assert.deepEqual(rounds.map(r=>r.type),['sound','feed','train','egg','home','wash','wash','wash','wash','recognize','count','size','object']);
  const wash=rounds.slice(5,9);
  assert.deepEqual(wash.map(r=>r.correct),['water','sponge','towel','brush']);
  assert.ok(wash.every(r=>r.animal==='pig'));
  assert.ok(wash.every(r=>r.choices===wash[0].choices));
  for(const round of rounds){assert.equal(round.choices.length,4);assert.equal(new Set(round.choices.map(c=>c.id)).size,4);assert.ok(colors.includes(colorFor(round)));}
});
test('all random generated rounds are answerable, including one egg-laying animal',()=>{
  for(let i=0;i<100;i++){
    const rounds=makeRounds();
    assert.ok(rounds.every(r=>colors.includes(colorFor(r))));
    const egg=rounds.find(r=>r.type==='egg');
    assert.equal(egg.choices.filter(c=>['bird','rooster'].includes(c.id)).length,1);
    const train=rounds.find(r=>r.type==='train');
    assert.equal(colorFor(train),train.correct);
  }
});
test('wrong answer does not deduct stars, can retry',()=>{
  let game=newGame(1,rng),correct=colorFor(game.rounds[0]);
  game=answer(game,0,colors.find(c=>c!==correct));
  assert.equal(game.phase,'question');assert.equal(game.stars[0],0);assert.equal(game.feedback[0],'try');
  game=answer(game,0,correct);assert.equal(game.phase,'celebrate');assert.equal(game.stars[0],1);
  assert.equal(answer(game,0,correct),game);
});
test('multiplayer answers independently, duplicate and invalid player ignored',()=>{
  let game=newGame(4,rng),correct=colorFor(game.rounds[0]);
  assert.equal(answer(game,4,correct),game);assert.equal(answer(game,0,'red'),game);
  game=answer(game,1,correct);assert.equal(game.phase,'question');assert.equal(answer(game,1,correct),game);assert.equal(next(game),game);
  for(const player of [0,2,3])game=answer(game,player,correct);
  assert.equal(game.phase,'celebrate');assert.deepEqual(game.stars,[1,1,1,1]);
  game=next(game);assert.deepEqual(game.correct,[false,false,false,false]);assert.equal(game.index,1);
});
test('finish after every activity and bath step',()=>{
  let game=newGame(2,rng);
  for(let i=0;i<game.rounds.length;i++){
    const c=colorFor(game.rounds[game.index]);game=answer(game,0,c);game=answer(game,1,c);game=next(game);
  }
  assert.equal(game.phase,'finished');assert.deepEqual(game.stars,[13,13]);assert.equal(next(game),game);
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
test('farm background chunks form one valid PNG data URI',()=>{
  for(let i=1;i<=4;i++)require('../farm-bg-'+i);
  assert.match(globalThis.FarmBackdrop,/^data:image\/png;base64,/);
  const bytes=Buffer.from(globalThis.FarmBackdrop.split(',')[1],'base64');
  assert.equal(bytes.subarray(1,4).toString(),'PNG');assert.ok(bytes.length>100000);
  assert.ok(bytes.readUInt32BE(16)>=1000);
});
