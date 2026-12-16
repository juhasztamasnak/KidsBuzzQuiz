/* KidsBuzzQuiz: independent input layer, based on the BuzzQuiz protocol. */
(function(root) {
  'use strict';
  const colors = ['blue','orange','green','yellow','red'];
  const labels = ['Kék','Narancs','Zöld','Sárga','Piros Buzz'];
  const keyboard = ['12345','qwert','asdfg','zxcvb'];
  const filters = [0x0002,0x1000].map(productId => ({vendorId:0x054c,productId}));
  const keyOf = (pad,button) => pad.index+':'+pad.id+':'+button;
  const validMapping = list => Array.isArray(list) && list.length <= 20 &&
    list.length % 5 === 0 && list.every(x => x && Number.isInteger(x.pad) && x.pad>=0 &&
    typeof x.id==='string' && Number.isInteger(x.button) && x.button>=0) &&
    new Set(list.map(x=>keyOf({index:x.pad,id:x.id},x.button))).size===list.length;
  function pressedEdges(pads,previous) {
    const held=new Set(), edges=[];
    for(const pad of pads.filter(Boolean)) {
      for(const [button,state] of Array.from(pad.buttons).entries()) {
        if(!state.pressed) continue;
        const key=keyOf(pad,button);
        held.add(key);
        if(!previous.has(key)) edges.push({pad:pad.index,id:pad.id,button});
      }
    }
    return {held,edges};
  }
  function lookup(mapping,input) {
    const i=mapping.findIndex(x=>x.pad===input.pad && x.id===input.id && x.button===input.button);
    return i<0?null:{player:Math.floor(i/5),color:colors[i%5]};
  }
  function keyboardInput(key) {
    for(let i=0;i<keyboard.length;i++){
      const n=keyboard[i].indexOf(key.toLowerCase());
      if(n>=0 && key.length===1) return {player:i,color:colors[n]};
    }
    return null;
  }
  function lightReport(mapping,players) {
    const report=new Uint8Array(7);
    // One Sony receiver, four physical handsets, five consecutive inputs per handset.
    if(mapping.length && new Set(mapping.map(x=>x.pad+':'+x.id)).size!==1) return report;
    for(const player of players){
      const red=mapping[player*5+4];
      if(red && red.button<20) report[1+Math.floor(red.button/5)]=255;
    }
    return report;
  }
  class BuzzInput {
    constructor(nav=globalThis.navigator) {
      this.nav=nav; this.held=new Set(); this.pads=[]; this.mapping=[];
    }
    sample() {
      try { this.pads=Array.from(this.nav.getGamepads?.()??[]).filter(Boolean); }
      catch { this.pads=[]; }
      const {held,edges}=pressedEdges(this.pads,this.held);
      const wasHeld=this.held.size>0;
      this.held=held;
      return {edges,wasHeld,held,pads:this.pads};
    }
    connected(entry) {
      return this.pads.some(p=>p.index===entry.pad && p.id===entry.id && entry.button<p.buttons.length);
    }
    setMapping(list) {
      if(!validMapping(list)) throw Error('Invalid mapping');
      this.mapping=list.map(x=>({...x}));
    }
  }
  class BuzzLights {
    constructor(hid,onStatus=()=>{}) {
      this.hid=hid; this.onStatus=onStatus; this.device=null; this.queue=Promise.resolve(); this.connecting=false;
      hid?.addEventListener('disconnect', e=>{
        if(e.device===this.device){ this.device=null;this.onStatus('disconnected'); }
      });
    }
    async connect(){
      if(!this.hid || this.connecting || this.device) return false;
      this.connecting=true;
      try{
        const [device]=await this.hid.requestDevice({filters});
        if(!device) return false;
        if(!device.opened) await device.open();
        this.device=device; this.onStatus('ready'); return true;
      }catch{this.onStatus('error');return false;}
      finally{this.connecting=false;}
    }
    set(mapping,players){
      const device=this.device;
      if(!device) return Promise.resolve();
      const report=lightReport(mapping,players);
      this.queue=this.queue.then(async()=>{
        if(this.device===device) await device.sendReport(0,report);
      }).catch(()=>{
        if(this.device===device){this.device=null;this.onStatus('error');}
      });
      return this.queue;
    }
    clear(){return this.set([],[]);}
  }
  const api={colors,labels,keyboard,filters,validMapping,pressedEdges,lookup,keyboardInput,lightReport,BuzzInput,BuzzLights};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.KidsBuzz=api;
})(globalThis);
