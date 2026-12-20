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
      const checkPlayerMenu=()=>{const cards=[...document.querySelectorAll('.child-panel .child-card')];check(cards.length===4,'four player selection cards missing');const first=cards[0].getBoundingClientRect();for(const c of cards){const r=c.getBoundingClientRect();check(Math.abs(r.top-first.top)<2&&Math.abs(r.width-first.width)<2&&Math.abs(r.height-first.height)<2,'player cards not in one equal row');for(const el of c.children){const b=el.getBoundingClientRect();check(b.top>=r.top-2&&b.bottom<=r.bottom+2&&b.left>=r.left-2&&b.right<=r.right+2,'card content overflow');}}for(const c of cards){const r=c.getBoundingClientRect();check(r.top>=0&&r.bottom<=innerHeight+1,'player card outside screen');}check(document.documentElement.scrollHeight<=innerHeight+1,'selection screen needs scrolling');const guide=document.querySelector('section:not([hidden]) .child-game-guide');check(guide&&guide.getBoundingClientRect().width>0,'illustrated instructions missing');const box=guide.getBoundingClientRect();check(box.bottom<=first.top,'rules must be above the player row');const preview=guide.querySelector('.guide-preview img');check(preview&&preview.naturalWidth>0,'gameplay example image missing');check(box.height>first.height*1.5,'rule area should be substantially larger than player cards');const windows=[...guide.querySelectorAll(':scope>.guide-card,:scope>.frog-rules')];check(windows.length===2,'two rule windows missing');const one=windows[0].getBoundingClientRect(),two=windows[1].getBoundingClientRect();check(Math.abs(one.top-two.top)<2&&Math.abs(one.width-two.width)<2,'rule windows not aligned');for(const el of guide.querySelectorAll('h3,p,[aria-hidden="true"],img,.frog-rule-pads,.frog-rule-fly,.number-demo')){const r=el.getBoundingClientRect();check(r.width>0&&r.height>0,'guide content hidden');check(r.top>=box.top-2&&r.bottom<=box.bottom+2&&r.left>=box.left-2&&r.right<=box.right+2,'guide content outside its panel: '+el.textContent);}};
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
          check(visible(screen+'-screen'),screen+' did not open on icon click');checkPlayerMenu();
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
        const child=(color)=>document.querySelector('.child-panel [data-child-color="'+color+'"]').click();
        child('blue');child('blue');check(visible('animals-screen'),'direct quiz menu failed');
        const cards=[...document.querySelectorAll('.child-panel .child-card')];
        check(cards.length===4,'four player selection cards missing');
        for(const c of cards){const r=c.getBoundingClientRect();check(r.top>=0&&r.bottom<=innerHeight+1,'player card outside screen');}
        check(document.documentElement.scrollHeight<=innerHeight+1,'selection screen needs scrolling');
        $('narration-volume').value='25';$('narration-volume').dispatchEvent(new Event('input'));
        $('game-volume').value='70';$('game-volume').dispatchEvent(new Event('input'));
        $('music-volume').value='35';$('music-volume').dispatchEvent(new Event('input'));
        check(KidsAudio.get('narration')===.25&&KidsAudio.get('game')===.7&&KidsAudio.get('music')===.35,'independent slider settings failed');
        $('farm-count').value='1';$('farm-count').dispatchEvent(new Event('change'));
        $('animal-home').click();
        for(const game of ['frog','meteor','safari','number','fishing']){
          $(game+'-launch').click();check(visible(game+'-screen'),game+' did not open');checkPlayerMenu();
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
        child('yellow');child('orange');check(visible('number-screen'),'more menu failed');
        child('green');child('orange');check($('number-count').value==='3','three player selection failed');
        child('blue');check(visible('number-play'),'configured game did not start');
        check($('number-players').children.length===3,'configured player count not applied');
        check($('number-mode').value==='normal','difficulty not applied');
        $('child-pause').click();check(visible('child-pause-overlay'),'pause did not open');
        child('blue');check(!visible('child-pause-overlay'),'continue did not resume');
        $('child-pause').click();child('orange');check(visible('number-play'),'replay did not start');
        $('child-pause').click();child('green');check(visible('home-screen'),'pause home failed');
        child('yellow');child('green');child('yellow');child('green');child('blue');
        check(visible('fishing-play'),'fishing menu path failed');check($('fishing-mode').value==='fast','fishing speed failed');
        check($('fishing-controls').children.length===4,'four-player fishing did not start');
        $('fishing-home').click();
        check(!smokeErrors.length,smokeErrors.join('; '));
        document.body.setAttribute('data-smoke-result','PASS');
      }catch(e){document.body.setAttribute('data-smoke-result','FAIL: '+e.message);}
    });
  </script>`;
  fs.writeFileSync(fixture,html.replace('<head>','<head><base href="'+pathToFileURL(root+path.sep).href+'">'+harness));
  const result=spawnSync(process.env.KIDSBUZZ_BROWSER,[
    '--headless','--window-size='+(process.env.KIDSBUZZ_BROWSER_SIZE||'1280,720'),'--disable-gpu','--no-first-run','--disable-extensions',
    '--user-data-dir='+path.join(tmp,'profile'),'--dump-dom','--virtual-time-budget=5000',
    pathToFileURL(fixture).href
  ],{encoding:'utf8',timeout:45000,maxBuffer:32*1024*1024,windowsHide:true});
  assert.equal(result.error,undefined);
  assert.equal(result.status,0,result.stderr);
  const outcome=result.stdout.match(/<body[^>]*data-smoke-result="([^"]+)"/)?.[1];
  assert.equal(outcome,'PASS',outcome||'Browser smoke test did not complete');
});
