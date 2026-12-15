'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pressedEdges,lookup,keyboardInput,validMapping,lightReport,BuzzInput,BuzzLights}=require('../buzz.js');
const mapping=Array.from({length:20},(_,i)=>({pad:0,id:'Buzz',button:i}));
const pad=(...pressed)=>({index:0,id:'Buzz',buttons:Array.from({length:20},(_,i)=>({pressed:pressed.includes(i)}))});
test('all twenty inputs map to four players, five colors',()=>{
  assert.equal(validMapping(mapping),true);
  for(let i=0;i<20;i++)assert.deepEqual(lookup(mapping,mapping[i]),{player:Math.floor(i/5),color:['blue','orange','green','yellow','red'][i%5]});
  assert.equal(lookup(mapping,{pad:1,id:'Buzz',button:0}),null);
});
test('held buttons fire once, release permits another press',()=>{
  const a=pressedEdges([pad(2,7)],new Set());
  assert.equal(a.edges.length,2);
  assert.equal(pressedEdges([pad(2,7)],a.held).edges.length,0);
  const c=pressedEdges([pad()],a.held);
  assert.equal(pressedEdges([pad(2)],c.held).edges.length,1);
});
test('reject duplicate and malformed stored mapping',()=>{
  assert.equal(validMapping([...mapping.slice(0,4),mapping[0]]),false);
  assert.equal(validMapping(mapping.slice(0,6)),false);
  assert.equal(validMapping(null),false);
  assert.equal(validMapping([]),true);
});
test('keyboard fallback matches all players',()=>{
  ['12345','qwert','asdfg','zxcvb'].forEach((row,p)=>[...row].forEach((key,i)=>assert.deepEqual(keyboardInput(key.toUpperCase()),{player:p,color:['blue','orange','green','yellow','red'][i]})));
  assert.equal(keyboardInput('Escape'),null);
});
test('HID reports individual mapped physical handset lights',()=>{
  assert.deepEqual([...lightReport(mapping,[0,3])],[0,255,0,0,255,0,0]);
  assert.deepEqual([...lightReport(mapping,[])],[0,0,0,0,0,0,0]);
  const reordered=[...mapping.slice(15),...mapping.slice(0,15)];
  assert.deepEqual([...lightReport(reordered,[0])],[0,0,0,0,255,0,0]);
  assert.deepEqual([...lightReport(mapping.map((x,i)=>({...x,pad:i>9?1:0})),[0])],[0,0,0,0,0,0,0]);
});
test('controller disconnect and reconnect',()=>{
  let pads=[pad(0)];
  const input=new BuzzInput({getGamepads:()=>pads});
  input.setMapping(mapping);
  assert.equal(input.sample().edges.length,1);
  assert.equal(input.connected(mapping[0]),true);
  pads=[];input.sample();assert.equal(input.connected(mapping[0]),false);
  pads=[pad(0)];assert.equal(input.sample().edges.length,1);
});
test('HID connects, serializes writes, clears and handles disconnect',async()=>{
  const reports=[];let disconnect;
  const device={opened:false,async open(){this.opened=true;},async sendReport(id,report){reports.push([id,...report]);}};
  const lights=new BuzzLights({requestDevice:async()=>[device],addEventListener:(name,fn)=>{disconnect=fn;}});
  assert.equal(await lights.connect(),true);
  await Promise.all([lights.set(mapping,[1]),lights.clear()]);
  assert.deepEqual(reports,[[0,0,0,255,0,0,0,0],[0,0,0,0,0,0,0,0]]);
  disconnect({device});assert.equal(lights.device,null);
});
