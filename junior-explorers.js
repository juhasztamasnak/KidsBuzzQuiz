'use strict';
(function(root){
  const colors=['blue','orange','green','yellow'];
  const names={blue:'Kék',orange:'Narancs',green:'Zöld',yellow:'Sárga'};
  const topics={nature:['🌿','Állatok és természet'],science:['🔭','Tudomány és világűr'],logic:['🧩','Logika'],math:['🔢','Matematika'],world:['🌍','A világ körül']};
  // Each record: ID, topic, visual clue (not the answer), question, correct answer, distractors, explanation.
  const bank=[
    ['mammal','nature','🌊','Melyik tengeri állat emlős?','Delfin',['Cápa','Polip','Medúza'],'A delfin levegőt lélegzik és tejjel táplálja a kicsinyeit.'],
    ['insect','nature','🔍','Melyik állat rovar?','🐝 Méh',['🕷️ Pók','🐌 Csiga','🐸 Béka'],'A rovaroknak hat lábuk van.'],
    ['winter','nature','❄️','Melyik állat alszik téli álmot Magyarországon?','🦔 Sün',['🐕 Kutya','🐦 Veréb','🦊 Róka'],'A sün a hideg hónapokban téli álmot alszik.'],
    ['plant','nature','🌱','A növény melyik része szívja fel a vizet a talajból?','Gyökér',['Virág','Termés','Levél'],'A gyökér a talajból vizet és ásványi anyagokat vesz fel.'],
    ['baby','nature','🐸','Miből fejlődik a béka?','Ebihal',['Hernyó','Fióka','Kukac'],'Az ebihal vízben él, majd fokozatosan békává fejlődik.'],
    ['birds','nature','🪶','Melyik madár nem tud repülni?','🐧 Pingvin',['🦉 Bagoly','🦅 Sas','🕊️ Galamb'],'A pingvin szárnyával a vízben úszik.'],
    ['sun','science','🌌','Mi a Nap?','Csillag',['Bolygó','Hold','Üstökös'],'A Nap egy csillag, amely fényt és hőt ad.'],
    ['moon','science','🌙','Mi körül kering a Hold?','Föld',['Mars','Jupiter','Vénusz'],'A Hold a Föld természetes kísérője.'],
    ['ice','science','💧','Mi lesz a vízből, ha megfagy?','Jég',['Homok','Gőz','Kő'],'Fagyáskor a folyékony víz szilárd jéggé válik.'],
    ['magnet','science','🧲','Melyik tárgyat vonzza a közönséges mágnes?','Vasszeg',['Faág','Papírlap','Üveggolyó'],'A vasat vonzza a mágnes.'],
    ['light','science','🌈','Hány színt szoktunk megnevezni a szivárványban?','7',['3','5','10'],'Hagyományosan hét színt különböztetünk meg.'],
    ['redplanet','science','🚀','Melyik bolygót nevezik vörös bolygónak?','Mars',['Szaturnusz','Neptunusz','Merkúr'],'A Mars felszínét vas-oxid színezi vörösesre.'],
    ['pattern','logic','⭐ 🔵 🔵 ⭐ 🔵 🔵 ❔','Melyik jel folytatja a mintát?','⭐',['🔵','🟥','🔺'],'Egy csillagot mindig két kék kör követ.'],
    ['sequence','logic','3 → 6 → 9 → 12 → ?','Melyik szám következik?','15',['13','14','16'],'Minden lépésben hárommal nő a szám.'],
    ['odd','logic','🚗  🚲  🚂  🍎','Melyik nem közlekedési eszköz?','🍎 Alma',['🚗 Autó','🚲 Bicikli','🚂 Vonat'],'Az alma gyümölcs, a többi közlekedési eszköz.'],
    ['height','logic','Anna > Bence > Csilla','Anna magasabb Bencénél, Bence magasabb Csillánál. Ki a legalacsonyabb?','Csilla',['Anna','Bence','Nem tudjuk'],'Csilla Bencénél és Annánál is alacsonyabb.'],
    ['order','logic','⏰ → 🍳 → 🎒','Mi történik legelőször ebben a sorrendben?','Ébredés',['Reggeli','Iskolatáska felvétele','Mind egyszerre'],'A vekker az ébredést jelenti, és ez van az első helyen.'],
    ['shape','logic','🔺 ◼️ 🔺 ◼️ 🔺 ❔','Melyik alakzat következik?','◼️ Négyzet',['🔺 Háromszög','⚫ Kör','🔷 Rombusz'],'A háromszög és a négyzet felváltva követik egymást.'],
    ['sum','math','14 + 8 = ?','Mennyi 14 meg 8?','22',['20','21','24'],'14 + 6 = 20, még 2 = 22.'],
    ['subtract','math','18 − 7 = ?','Mennyi 18-ból 7?','11',['9','12','25'],'18 − 7 = 11.'],
    ['legs','math','🐕 🐕 🐕','Hány lába van összesen három kutyának?','12',['7','8','16'],'Mindegyik kutyának négy lába van: 4 + 4 + 4 = 12.'],
    ['share','math','🍎 🍎 🍎 🍎 🍎 🍎 🍎 🍎','Nyolc almát egyenlően osztunk el két gyerek között. Hány jut egynek?','4',['2','6','8'],'4 + 4 = 8, ezért mindkettő négyet kap.'],
    ['clock','math','🕑','Két óra van. Mennyi lesz az idő egy óra múlva?','3 óra',['1 óra','2 óra','4 óra'],'Kettő után három következik.'],
    ['money','math','100 Ft − 40 Ft = ?','100 forintod van. 40 forintot elköltesz. Mennyi marad?','60 Ft',['40 Ft','50 Ft','70 Ft'],'100 − 40 = 60 forint.'],
    ['capital','world','🇭🇺','Mi Magyarország fővárosa?','Budapest',['Debrecen','Szeged','Pécs'],'Budapest a Duna két partján fekszik.'],
    ['river','world','🌉','Melyik folyó szeli ketté Budapestet?','Duna',['Tisza','Rába','Dráva'],'A Duna választja el Budát és Pestet.'],
    ['week','world','📅','Melyik nap következik szerda után?','Csütörtök',['Kedd','Péntek','Vasárnap'],'A sorrend: hétfő, kedd, szerda, csütörtök.'],
    ['season','world','📅','Melyik évszak következik ősz után?','Tél',['Nyár','Tavasz','Ősz'],'Az évszakok sorrendje: tavasz, nyár, ősz, tél.'],
    ['instrument','world','🎵','Melyik hangszernek vannak billentyűi?','Zongora',['Dob','Hegedű','Trombita'],'A zongorán fehér és fekete billentyűk vannak.'],
    ['letter','world','A B C ...','Melyik a magyar ábécé első betűje?','A',['Á','B','C'],'A magyar ábécé A betűvel kezdődik.']
  ].map(([id,topic,visual,prompt,correct,wrong,explanation])=>({id,topic,visual,prompt,correct,wrong,explanation}));
  function shuffle(items,rng){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function makeRounds(rng=Math.random){
    return shuffle(Object.keys(topics).flatMap(topic=>shuffle(bank.filter(q=>q.topic===topic),rng).slice(0,2)),rng)
      .map(q=>({...q,choices:shuffle([q.correct,...q.wrong],rng)}));
  }
  function newGame(players,rng=Math.random){
    if(!Number.isInteger(players)||players<1||players>4)throw Error('Invalid players');
    return {players,rounds:makeRounds(rng),index:0,phase:'question',solved:Array(players).fill(false),stars:Array(players).fill(0),last:null};
  }
  function answer(state,player,color){
    if(state.phase!=='question'||!Number.isInteger(player)||player<0||player>=state.players||state.solved[player]||!colors.includes(color))return state;
    const r=state.rounds[state.index],hit=r.choices[colors.indexOf(color)]===r.correct;
    if(!hit)return {...state,last:{player,hit}};
    const solved=state.solved.slice(),stars=state.stars.slice();solved[player]=true;stars[player]++;
    return {...state,solved,stars,last:{player,hit},phase:solved.every(Boolean)?'reveal':'question'};
  }
  function next(state){
    if(state.phase!=='reveal')return state;
    if(state.index===state.rounds.length-1)return {...state,phase:'finished'};
    return {...state,index:state.index+1,phase:'question',solved:Array(state.players).fill(false),last:null};
  }
  const api={colors,names,topics,bank,makeRounds,newGame,answer,next};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.JuniorExplorers=api;
})(globalThis);

