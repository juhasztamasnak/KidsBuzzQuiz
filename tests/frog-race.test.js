'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../frog-race');
const {newRace,press,phase,standings,nextColor,hasFly,STEPS,COUNTDOWN,JUMP,RETRY}=api;
test('one to four players share one randomized route, with a fair countdown',()=>{
  let i=0;
  const r=newRace(4,()=>[.03,.3,.6,.9][i++%4],100);
  assert.equal(STEPS,18);
  assert.deepEqual(r.route,Array.from({length:STEPS},(_,i)=>api.colors[i%4]));
  assert.equal(phase(r,3099),'countdown');
  assert.equal(press(r,0,'blue',3099),r);
  assert.equal(phase(r,3100),'racing');
  for(let p=0;p<4;p++)assert.equal(nextColor(r,p),'blue');
  for(const n of [0,5,1.5])assert.throws(()=>newRace(n));
});
test('correct color advances exactly one frog; wrong input costs no progress and retries',()=>{
  let r=newRace(2,()=>0,0);
  r=press(r,0,'orange',COUNTDOWN);assert.equal(r.players[0].step,0);
  assert.equal(r.players[0].action.type,'retry');
  assert.equal(press(r,0,'blue',COUNTDOWN+RETRY-1),r);
  r=press(r,0,'blue',COUNTDOWN+RETRY);
  assert.equal(r.players[0].step,1);assert.equal(r.players[1].step,0);
  assert.equal(press(r,0,'blue',COUNTDOWN+RETRY+JUMP-1),r);
  r=press(r,1,'blue',COUNTDOWN+RETRY+100);
  assert.equal(r.players[1].step,1);
  assert.equal(press(r,4,'blue',5000),r);
  assert.equal(press(r,0,'bogus',5000),r);
});
test('red catches each fly once, does not advance, and missed flies do not return',()=>{
  let r=newRace(1,()=>0,0),t=COUNTDOWN;
  assert.equal(press(r,0,'red',t),r);
  let caught=0;
  for(let step=1;step<=STEPS;step++){
    r=press(r,0,'blue',t);t+=JUMP;
    const available=api.mosquitoes.includes(step);
    assert.equal(hasFly(r.players[0]),available);
    if(available&&step!==api.mosquitoes[1]){
      assert.equal(press(r,0,'red',t-1),r);
      r=press(r,0,'red',t);caught++;
      assert.equal(r.players[0].flies,caught);assert.equal(r.players[0].step,step);
      assert.equal(press(r,0,'red',t+1),r);
    }else if(!available)assert.equal(press(r,0,'red',t),r);
  }
  assert.equal(r.players[0].flies,api.FLY_COUNT-1);
});
test('winner determined by arrival, not bonus; remaining players can finish',()=>{
  let r=newRace(2,()=>0,0),t=COUNTDOWN;
  for(let step=1;step<=STEPS;step++){r=press(r,1,'blue',t);if(step<STEPS)r=press(r,0,'blue',t+60);t+=JUMP;}
  assert.deepEqual(standings(r,t-1),[]);
  assert.equal(standings(r,t)[0].player,1);
  assert.equal(phase(r,t),'racing');
  r=press(r,0,'blue',t+100);assert.equal(phase(r,t+100+JUMP),'finished');
  assert.deepEqual(standings(r).map(x=>[x.player,x.rank]),[[1,1],[0,2]]);
  assert.equal(press(r,1,'blue',t+1000),r);
});
test('simultaneous arrivals can tie instead of favoring controller polling order',()=>{
  let r=newRace(4,()=>0,0),t=COUNTDOWN;
  for(let step=0;step<STEPS;step++){
    r=press(r,2,'blue',t);r=press(r,0,'blue',t+5);r=press(r,1,'blue',t+100);r=press(r,3,'blue',t+120);t+=JUMP+120;
  }
  assert.deepEqual(standings(r).map(x=>[x.player,x.rank]),[[2,1],[0,1],[1,3],[3,4]]);
  assert.equal(phase(r,t),'finished');
});

test('three distinct 18-leaf courses can be chosen or randomly selected',()=>{
  assert.equal(api.courses.length,3);
  assert.equal(new Set(api.courses.map(c=>JSON.stringify(c.points))).size,3);
  for(const [i,c] of api.courses.entries()){
    assert.equal(c.points.length,STEPS+1);
    assert.equal(newRace(2,()=>0,0,c.id).courseId,c.id);
    assert.equal(newRace(2,()=>(i+.1)/3,0).courseId,c.id);
  }
});
test('all organic courses fit every lane, with separated leaves and conspicuous distant mosquitoes',()=>{
  for(const [w,h] of [[640,400],[1000,500],[1280,650],[1920,850]])for(let count=1;count<=4;count++)for(const course of api.courses){
    const c=api.courseLayout(w,h,count,course.id);
    assert.equal(c.id,course.id);
    for(let i=0;i<count;i++){
      const points=Array.from({length:STEPS+1},(_,step)=>c.position(i,step));
      assert.equal(new Set(points.map(p=>p.x+':'+p.y)).size,STEPS+1);
      const left=c.left+i*c.lane,right=left+c.lane;
      for(const p of points){
        assert.ok(p.x-c.radius>=left&&p.x+c.radius<=right,'pad stays within lane');
        assert.ok(p.y-c.radius*.55>=0&&p.y+c.radius*.55<=h,'pad stays on screen');
      }
      for(let j=0;j<points.length;j++)for(let k=j+1;k<points.length;k++){
        const d=Math.hypot((points[j].x-points[k].x)/(2*c.radius),(points[j].y-points[k].y)/(1.1*c.radius));
        assert.ok(d>1,'pads do not overlap');
      }
      assert.ok(points[0].y>h*.9&&points.at(-1).y<h*.2);
      assert.ok(points.some((p,j)=>j>0&&p.y>points[j-1].y),'path bends and undulates');
      for(const step of api.mosquitoes){
        const m=c.mosquito(i,step),p=points[step];
        assert.ok(Math.hypot(m.x-p.x,m.y-p.y)>c.radius*2.5,'bug appears well away from frog');
        assert.ok(m.x-m.halo>left&&m.x+m.halo<right&&m.y-m.halo>0&&m.y+m.halo<h);
        for(const q of points){
          const d=Math.hypot((q.x-m.x)/(c.radius+m.halo),(q.y-m.y)/(c.radius*.55+m.halo));
          assert.ok(d>1,'mosquito marker does not obscure a leaf');
        }
      }
    }
  }
});
