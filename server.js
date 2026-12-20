'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const routes={'/soundscape.js':'soundscape.js','/motion.js':'motion.js','/audio-settings.js':'audio-settings.js','/child-nav-index.js':'child-nav-index.js','/child-nav.js':'child-nav.js','/child-nav-ui.js':'child-nav-ui.js','/sprint14-neural-index.js':'sprint14-neural-index.js','/quiz-neural-index.js':'quiz-neural-index.js','/quiz-voice-preview.html':'quiz-voice-preview.html','/quiz-voice-preview.js':'quiz-voice-preview.js','/quiz-voice-preview-index.js':'quiz-voice-preview-index.js','/quiz-voice-samples.js':'quiz-voice-samples.js','/quiz-audio-index.js':'quiz-audio-index.js','/quiz-narration.js':'quiz-narration.js','/':'KidsBuzzQuiz.html','/KidsBuzzQuiz.html':'KidsBuzzQuiz.html','/style.css':'style.css','/buzz.js':'buzz.js','/app.js':'app.js','/menu.js':'menu.js','/animal-friends.js':'animal-friends.js','/animal-media.js':'animal-media.js','/farm-ui.js':'farm-ui.js','/farm-bg-1.js':'farm-bg-1.js','/farm-bg-2.js':'farm-bg-2.js','/farm-bg-3.js':'farm-bg-3.js','/farm-bg-4.js':'farm-bg-4.js','/forest-adventure.js':'forest-adventure.js','/forest-ui.js':'forest-ui.js','/animal-detectives.js':'animal-detectives.js','/detective-ui.js':'detective-ui.js','/junior-explorers.js':'junior-explorers.js','/junior-ui.js':'junior-ui.js','/frog-race.js':'frog-race.js','/frog-ui.js':'frog-ui.js','/meteor-game.js':'meteor-game.js','/meteor-ui.js':'meteor-ui.js','/safari-game.js':'safari-game.js','/safari-ui.js':'safari-ui.js','/number-guess.js':'number-guess.js','/number-ui.js':'number-ui.js','/fishing-game.js':'fishing-game.js','/fishing-ui.js':'fishing-ui.js'};
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.wav':'audio/wav','.mp3':'audio/mpeg','.png':'image/png'};
http.createServer((req,res)=>{
  const isAudio=/^\/quiz-audio\/[a-f0-9]{20}\.wav$/.test(req.url)||/^\/quiz-audio-neural\/[A-Za-z0-9]{20,40}\/[a-f0-9]{20}\.mp3$/.test(req.url);
  const isExample=/^\/game-examples\/(farm|forest|detective|junior|frog|meteor|safari|number|fishing)\.png$/.test(req.url);
  const name=(isAudio||isExample)?req.url.slice(1):routes[req.url];
  if(typeof name!=='string'||(!isAudio&&!isExample&&!Object.hasOwn(routes,req.url))){res.writeHead(404);res.end('Not found');return;}
  fs.readFile(path.join(__dirname,name),(err,data)=>{
    if(err){res.writeHead(err.code==='ENOENT'?404:500);res.end('File unavailable');return;}
    res.writeHead(200,{'Content-Type':types[path.extname(name)]+'; charset=utf-8','Cache-Control':'no-store'});res.end(data);
  });
}).listen(8765,'127.0.0.1',()=>console.log('KidsBuzzQuiz: http://localhost:8765'));
