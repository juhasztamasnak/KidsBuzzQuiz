'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../safari-game');
test('every player gets a different schedule with the same 18 opportunities and response time',()=>{
  for(const mode of Object.keys(api.modes))for(let n=1;n<=4;n++){
    const game=api.create(n,mode,()=>.5,1000);
    assert.equal(game.players.length,n);
    for(let i=0;i<n;i++){
      const {targets}=game.players[i];assert.equal(targets.length,18);
      assert.equal(targets.filter(t=>t.color==='red').length,3);
      for(let j=0;j<targets.length;j++){
        const start=game.start+targets[j].at;
        assert.equal(api.wave(game,start,i).color,targets[j].color);
        assert.equal(api.wave(game,start+game.interval-api.GAP-1,i).active,true);
        assert.equal(api.wave(game,start+game.interval-api.GAP,i).active,false);
      }
    }
    assert.equal(new Set(game.players.map(p=>p.targets.map(t=>t.color).join(','))).size,n);
    assert.equal(new Set(game.players.map(p=>p.targets[0].at)).size,n);
    assert.equal(api.phase(game,3999),'countdown');assert.equal(api.wave(game,3999),null);
    assert.equal(api.phase(game,4000),'playing');assert.equal(api.wave(game,4000).color,game.players[0].targets[0].color);
    assert.equal(api.phase(game,game.end-1),'playing');assert.equal(api.phase(game,game.end),'finished');
  }
});
test('correct color scores once; wrong color has retry delay without losing points',()=>{
  let g=api.create(2,'normal',()=>0,0);
  const c0=g.players[0].targets[0].color,c1=g.players[1].targets[0].color;
  assert.notEqual(c0,c1);
  assert.equal(api.press(g,0,c0,2999),g);
  assert.equal(api.press(g,1,c1,3000),g);
  g=api.press(g,0,c1,3000);assert.equal(g.players[0].score,0);
  assert.equal(api.press(g,0,c0,3001),g);
  g=api.press(g,0,c0,3250);assert.equal(g.players[0].score,1);assert.equal(g.players[1].score,0);
  assert.equal(api.press(g,0,c0,3300),g);
  const second=g.start+g.players[1].targets[0].at;
  g=api.press(g,1,c1,second);assert.equal(g.players[1].score,1);
  assert.equal(api.press(g,0,c0,g.start+g.interval-1),g);
});
test('red bonus is worth two, missed targets never eliminate players, ties are fair',()=>{
  let g=api.create(4,'fast',()=>0,0);
  const t=g.start+g.players[0].targets.find(t=>t.color==='red').at;
  const t1=g.start+g.players[1].targets.find(t=>t.color==='red').at;
  g=api.press(g,0,'red',t);g=api.press(g,1,'red',t1);
  assert.equal(g.players[0].rarePhotos,1);assert.equal(g.players[0].score,2);
  assert.equal(api.press(g,0,'red',t+1),g);
  const animal=g.players[2].targets.findLast(t=>t.color!=='red');g=api.press(g,2,animal.color,g.start+animal.at);
  assert.deepEqual(api.standings(g).map(r=>[r.rank,r.score]),[[1,2],[1,2],[3,1],[4,0]]);
  assert.equal(api.press(g,3,'red',g.end),g);
});

test('all encounters contain an animal; album records each photo once',()=>{let g=api.create(4,'easy',()=>.5,0);for(let i=0;i<4;i++){const targets=g.players[i].targets;for(const t of targets){assert.ok(t.animal[0]&&t.animal[1]);g=api.press(g,i,t.color,g.start+t.at);}assert.equal(g.players[i].album.length,18);assert.equal(g.players[i].score,21);assert.equal(g.players[i].rarePhotos,3);}assert.deepEqual(api.standings(g).map(x=>x.rank),[1,1,1,1]);});
