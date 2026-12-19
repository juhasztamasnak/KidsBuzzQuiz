const fs=require('fs'),crypto=require('crypto');
const speech=require('./quiz-narration');
const items=new Set();
function add(r){for(const phase of ['question',...(r.study?['study']:[]),...(r.explanation?['reveal']:[])])for(const x of speech.parts(r,phase))if(x)items.add(x);}
let seed=12345678;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(const file of ['animal-friends','forest-adventure','animal-detectives','junior-explorers']){
 const a=require('./'+file);for(let i=0;i<2500;i++)a.makeRounds(rng).forEach(add);
 if(a.bank)a.bank.forEach(q=>add({...q,choices:[q.correct,...q.wrong]}));
}
const index={};for(const text of [...items].sort()){const id=crypto.createHash('sha256').update(text).digest('hex').slice(0,20);index[text]='quiz-audio/'+id+'.wav';}
fs.writeFileSync('quiz-audio-index.js','globalThis.QuizAudioIndex='+JSON.stringify(index,null,2)+';\n');
fs.writeFileSync(process.env.TEMP+'/kids-quiz-phrases.json',JSON.stringify(Object.entries(index).map(([text,file])=>({text,file}))));
console.log(items.size);

