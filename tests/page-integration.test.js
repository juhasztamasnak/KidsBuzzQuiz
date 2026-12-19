'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'KidsBuzzQuiz.html'),'utf8');

test('all menu screens exist as separate section elements with unique IDs',()=>{
  const screens=['home','preview','setup','animals','forest','detectives','junior','frog','arcade','arcade-more','meteor','safari','number','fishing'];
  for(const name of screens){
    const opening=html.match(new RegExp('<section\\b[^>]*\\bid="'+name+'-screen"[^>]*>','g'));
    assert.equal(opening?.length,1,name+'-screen must exist exactly once');
    assert.equal(/\bhidden\b/.test(opening[0]),name!=='home',name+' initial visibility');
  }
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,'duplicate DOM IDs');
  assert.doesNotMatch(html,/<\/section>\s+hidden\s+aria-labelledby=/);
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  for(const [,id] of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(id),'missing DOM element: '+id);
  for(const prefix of ['farm','forest','detective','junior']){
    const select=html.match(new RegExp('<select id="'+prefix+'-count">([\\s\\S]*?)</select>'));
    assert.ok(select,prefix+' player selector missing');
    assert.deepEqual([...select[1].matchAll(/<option value="(\d)">/g)].map(m=>m[1]),['1','2','3','4']);
  }
  const server=fs.readFileSync(path.join(root,'server.js'),'utf8');
  for(const [,src] of html.matchAll(/<script\s+src="([^"]+)"/g)){
    assert.ok(fs.existsSync(path.join(root,src)),src);
    assert.ok(server.includes("'/"+src+"':'"+src+"'"),'missing server route: '+src);
  }
});

// Optional real-browser integration check: set KIDSBUZZ_BROWSER to Chrome or Edge's executable path.
test('complete HTML initializes and all nine games plus setup open in a real browser',
  {skip:!process.env.KIDSBUZZ_BROWSER,timeout:60000},t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kidsbuzz-smoke-'));
  t.after(()=>{
    const resolved=fs.realpathSync(tmp);
    if(path.dirname(resolved)===fs.realpathSync(os.tmpdir())&&path.basename(resolved).startsWith('kidsbuzz-smoke-')){
      try{fs.rmSync(resolved,{recursive:true,force:true,maxRetries:2,retryDelay:100});}catch{}
    }
  });
  const fixture=path.join(tmp,'smoke.html');
  const harness=`<script>
    const smokeErrors=[];
    window.addEventListener('error',e=>smokeErrors.push(e.message||'Resource error'),true);
    window.addEventListener('load',()=>{
      const $=id=>document.getElementById(id);
      const check=(condition,message)=>{if(!condition)throw Error(message);};
      const visible=id=>$(id)&&!$(id).hidden;
      try{
        check($('worlds').children.length===4,'menu not built');
        check(!visible('setup-screen'),'setup visible on home');
        for(const [world,screen,prefix,home] of [
          ['animal-friends','animals','farm','animal-home'],
          ['forest-adventure','forest','forest','forest-home'],
          ['animal-detectives','detectives','detective','detective-home'],
          ['junior-explorers','junior','junior','junior-home']
        ]){
          const card=document.querySelector('[data-world="'+world+'"]');
          card.querySelector('.world-icon').click();
          check(visible(screen+'-screen'),screen+' did not open on icon click');
          $(home).click();
          card.querySelector('.world-age').click();
          check(visible(screen+'-screen'),screen+' did not open on age click');
          const n=prefix==='farm'?2:prefix==='forest'?3:4;
          $(prefix+'-count').value=String(n);$(prefix+'-count').dispatchEvent(new Event('change'));
          check($('count').value===String(n),'global player count not updated');
          $(prefix+'-start').click();
          check($(prefix+'-players').children.length===n,'wrong number of quiz players');
          check(visible(prefix+'-play'),prefix+' did not start');
          $(home).click();check(visible('home-screen'),prefix+' did not return');
        }
        $('home-screen').dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));
        check(visible('home-screen'),'keyboard selection should not open immediately');
        $('home-screen').dispatchEvent(new KeyboardEvent('keydown',{key:'5',bubbles:true}));
        check(visible('animals-screen'),'keyboard selection and confirmation failed');
        $('farm-count').value='1';$('farm-count').dispatchEvent(new Event('change'));
        $('animal-home').click();
        for(const game of ['frog','meteor','safari','number','fishing']){
          $(game+'-launch').click();check(visible(game+'-screen'),game+' did not open');
          $(game+'-start').click();check(visible(game+'-play'),game+' did not start');
          if(game==='number'){
            check($('number-choices').children.length===4,'four choices missing');
            $('number-choices').children[0].click();
            check(visible('number-next'),'guess failed to reveal');
          }
          $(game+'-home').click();check(visible('home-screen'),game+' did not return');
        }
        $('open-setup').click();check(visible('setup-screen'),'setup did not open');
        $('setup-back').click();check(visible('home-screen'),'setup did not return');
        $('confirm-world').click();check(visible('arcade-screen'),'arcade did not open');
        $('arcade-number').click();check(visible('number-screen'),'yellow arcade card failed');
        $('number-home').click();
        $('confirm-world').click();
        $('home-screen').dispatchEvent(new KeyboardEvent('keydown',{key:'5',bubbles:true}));
        check(visible('arcade-more-screen'),'red did not open second arcade page');
        $('home-screen').dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true}));
        check(visible('fishing-screen'),'blue did not open fishing');
        $('fishing-home').click();
        check(!smokeErrors.length,smokeErrors.join('; '));
        document.body.setAttribute('data-smoke-result','PASS');
      }catch(e){document.body.setAttribute('data-smoke-result','FAIL: '+e.message);}
    });
  </script>`;
  fs.writeFileSync(fixture,html.replace('<head>','<head><base href="'+pathToFileURL(root+path.sep).href+'">'+harness));
  const result=spawnSync(process.env.KIDSBUZZ_BROWSER,[
    '--headless','--disable-gpu','--no-first-run','--disable-extensions',
    '--user-data-dir='+path.join(tmp,'profile'),'--dump-dom','--virtual-time-budget=5000',
    pathToFileURL(fixture).href
  ],{encoding:'utf8',timeout:45000,maxBuffer:32*1024*1024,windowsHide:true});
  assert.equal(result.error,undefined);
  assert.equal(result.status,0,result.stderr);
  const outcome=result.stdout.match(/<body[^>]*data-smoke-result="([^"]+)"/)?.[1];
  assert.equal(outcome,'PASS',outcome||'Browser smoke test did not complete');
});
