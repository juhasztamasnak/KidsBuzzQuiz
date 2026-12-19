'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../fishing-game');
const menu=require('../menu');
const make=(level='easy',n=2)=>api.create(n,level,()=>.5,10000);

test('starts with countdown, gives each angler the same total opportunities and keeps windows within their slots',()=>{
  let seed=5;
  const random=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
  const game=api.create(4,'easy',random,1);
  assert.equal(api.view(game,0,1).phase,'countdown');
  assert.equal(game.players.length,4);
  for(const [i,p] of game.players.entries()){
    assert.equal(p.schedule.length,6);
    assert.deepEqual(p.schedule.map(a=>a.fish.points).sort(),[1,1,1,2,2,3]);
    for(const [r,a] of p.schedule.entries()){
      assert.equal(api.view(game,i,a.at-1).phase,'wait');
      assert.equal(api.view(game,i,a.at).round,r);
      assert.equal(api.view(game,i,a.at).target,'red');
      assert.equal(api.view(game,i,a.at+game.rules.bite).phase,'lost');
    }
  }
  assert.notDeepEqual(game.players[0].schedule.map(x=>x.at),game.players[1].schedule.map(x=>x.at));
  assert.equal(api.view(game,3,game.end).phase,'finished');
});

test('must hook on red; wrong colors do not advance or deduct, correct sequence scores once',()=>{
  const game=make(),p=game.players[0],a=p.schedule[0];
  assert.equal(api.press(game,0,'red',a.at-1),'early');
  assert.equal(api.press(game,0,a.steps[0],a.at),null);
  assert.equal(api.press(game,0,'red',a.at),'hook');
  assert.equal(api.press(game,0,'red',a.at+1),null);
  assert.equal(api.view(game,0,a.at+1).target,a.steps[0]);
  assert.equal(api.press(game,0,a.steps[1],a.at+2),'wrong');
  assert.equal(p.score,0);
  assert.equal(api.press(game,0,a.steps[0],a.at+3),'step');
  assert.equal(api.press(game,0,a.steps[1],a.at+4),'catch');
  assert.equal(api.press(game,0,a.steps[1],a.at+5),null);
  assert.equal(p.score,a.fish.points);
  assert.equal(p.catch.length,1);
  assert.equal(game.players[1].score,0);
  assert.equal(game.players[1].schedule[0].hooked,null);
});

test('missed reel deadlines cannot score; fast game takes three steps and ranks ties',()=>{
  const game=make('fast',3),[a,b,c]=game.players;
  assert.equal(a.schedule[0].steps.length,3);
  assert.ok(game.rules.bite<make().rules.bite);
  const first=a.schedule[0];
  api.press(game,0,'red',first.at);
  assert.equal(api.press(game,0,first.steps[0],first.at+game.rules.reel),null);
  assert.equal(api.view(game,0,first.at+game.rules.reel).phase,'lost');
  for(const [player,p] of [[1,b],[2,c]]) {
    const attempt=p.schedule[0];
    api.press(game,player,'red',attempt.at);
    for(const [k,color] of attempt.steps.entries())api.press(game,player,color,attempt.at+k+1);
  }
  assert.deepEqual(api.standings(game).map(x=>[x.player,x.rank]),[[1,1],[2,1],[0,3]]);
});

test('the first controller selects Horgászverseny with yellow, the play screen owns its inputs',()=>{
  const base=menu.initial(), input=(s,color,player=0)=>menu.transition(s,{type:'input',color,player});
  const arcade=input(base,'red');
  assert.equal(input(arcade,'yellow',1),arcade);
  const fishing=input(arcade,'yellow');
  assert.deepEqual(fishing,{screen:'fish',selected:null});
  assert.deepEqual(menu.transition(base,{type:'fish'}),fishing);
  for(const color of [...api.colors,'red'])assert.equal(input(fishing,color),fishing);
  assert.deepEqual(menu.transition(fishing,{type:'home'}),base);
});
