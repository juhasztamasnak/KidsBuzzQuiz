# KidsBuzzQuiz

Magyar nyelvű, offline PC-s játékgyűjtemény gyerekeknek, PS2 Buzz kontrollerekhez.

## Sprint 4.1 – Magyar narráció

A farm és az erdő minden utasításához használható előre elkészített MP3-felvétel. A lejátszás elsőként a helyi `narration-clips.js` csomagot használja, majd magyar böngészőhangra vált, ha nincs felvétel. A piros Buzz ismétli az instrukciót. Az állathangok megmaradnak, a felolvasás után szólalnak meg.

**Fontos:** a forráskód üres narrációs csomagot tartalmaz; a prémium hangokat külön kell generálni. A játék futtatásához nem kell internet és nem kell API-kulcs.

### Hangok elkészítése (egyszeri művelet)

Node.js 18+ szükséges. A `node generate-narration.js --list` megmutatja a teljes feladatlistát, ez díjmentes. Válassz magyar narrátorhangot az ElevenLabs felületén, majd a Voice ID-t és az API-kulcsot helyi környezeti változóban állítsd be (ne commitold, ne küldd chatbe).

```powershell
$env:ELEVENLABS_VOICE_ID = 'a kiválasztott hang azonosítója'
$env:ELEVENLABS_API_KEY = 'a saját API-kulcsod'
node generate-narration.js --preview
node generate-narration.js --all
Remove-Item Env:ELEVENLABS_API_KEY
```

A `--preview` három próbamondatot, a `--all` az összes hiányzó felolvasást készíti el az Eleven v3 modellel. Mindkét művelet a szolgáltató keretét fogyaszthatja. A generált `narration-clips.js` fájl az offline hangcsomag. Csak azonos hanggal folytasd ugyanazt a csomagot, hangcsere esetén az `--replace` kapcsolóval kérj új, teljes generálást.

## Sprint 4 – Erdei kaland (3–5 évesek)

A narancssárga korosztálykártya megnyitja a színes erdei tisztást. Hét, minden indításkor változó feladat: állatfelismerés, etetés, otthonkeresés, színes gombák, hídformák, számolás és erdőlakók csoportosítása.

Nagy képes válaszok, négy Buzz-szín, animált sikerjelzés, játékosonként hét megszerezhető csillag. Nincs időkorlát vagy pontlevonás; mindenki újrapróbálhatja. A piros Buzz indít, megismétli a feladat magyar felolvasását, majd közös siker után továbblép. A felolvasás telepített magyar böngészőhangot igényel; nélküle a feladat szövege látható, felnőtt felolvashatja. Az erdei grafika helyi CSS-alakzatokat és rendszer-emojikat használ, internet nélkül.


## Sprint 3.1 – Kaland a farmon (2–4 évesek)

A kék korosztálykártya immár egy vidám, animált farmvilágot nyit meg.
A piros Buzz gomb indít, újrajátssza a hangot vagy az instrukciót, illetve sikeres feladat után továbblép.

Hat minijáték egy kalandban: pajtaajtós hangfelismerés, etetés, színes kisvonat, tojásból kikelés, hazatalálás és négy lépéses malacfürdetés. Nincs azonosképes párosítás, időkorlát vagy pontlevonás. Minden játékos próbálkozhat, helyes válaszért csillag jár. Az egér a következő még nem válaszolt játékos nevében működik.

A képek, saját generált farmháttér és valódi állathangok offline elérhetők. A magyar beszéd a böngésző és a telepített magyar beszédhang elérhetőségétől függ. Az állathangok beszédhang nélkül is lejátszhatók. Ha az első hang nem indul, kattints a hangszóró gombra. [Eszközforrások és licencek.](ASSETS.md)

## Sprint 2 – Kalandválasztó

A játék a négy korosztály színes főmenüjére indul:

- Kék (2–4 év): Állatbarátok
- Narancs (3–5 év): Erdei kaland
- Zöld (5–7 év): Állati detektívek
- Sárga (7–9 év): Junior felfedezők

Az 1. játékos színes gombbal választ, majd a piros Buzz gombbal megerősíti a választást. Az 1–5 billentyűk ugyanígy működnek; egérrel is használható. A bemutató után a piros gomb visszavisz a főmenübe. Az Állatbarátok játék már elérhető; az Erdei kaland is elérhető; a két idősebb korosztály játéka az 5–6. sprintben készül el.

A korábbi kalibrálás és gombteszt a **Kontroller beállítása** gomb mögött található. A mentett beállítás megmarad.

## Sprint 1 – technikai alapok

1. Nyisd meg a **KidsBuzzQuiz.html** fájlt asztali Chrome-ban vagy Edge-ben.
2. Nyisd meg a **Kontroller beállítása** képernyőt, csatlakoztass egy USB-s Buzz készletet (1–4 játékos), majd nyomj meg egy gombot.
3. Válaszd ki a játékosok számát, és kattints a **Gombok beállítása** lehetőségre.
4. A képernyőn kért kék, narancs, zöld, sárga, piros gombokat egyenként nyomd le és engedd fel.
5. Ellenőrizd a játékoskártyákon az összes gombot. A beállítás a böngésző helyi tárolójába kerül, nem a BuzzQuiz fájljaiba.
6. Opcionálisan engedélyezd a piros fényeket, és válaszd ki a Sony Buzz eszközt a böngésző engedélykérő ablakában. Egy fizikai piros gombnyomás kb. 0,9 másodpercig kapcsolja be az adott fényt.

A fényvezérlés WebHID-hozzáférést igényel; engedély nélkül is működik a gombteszt. Ha a file:// megnyitásnál nem érhető el az API, indítsd helyben a `node server.js` parancsot, majd nyisd meg a http://localhost:8765 címet. A hálózat nélküli megnyitáshoz elég az összes JS-fájl, a CSS és a HTML ugyanabban a mappában.

### Billentyűzetes próba

| Játékos | Kék | Narancs | Zöld | Sárga | Piros |
|---|---|---|---|---|---|
| 1 | 1 | 2 | 3 | 4 | 5 |
| 2 | Q | W | E | R | T |
| 3 | A | S | D | F | G |
| 4 | Z | X | C | V | B |

A képernyőn egérrel is megnyomhatók a gombok. A fizikai fényt csak valódi Buzz-gombnyomás teszteli. Az Állatbarátok játékkal a 2–4 éves korosztály már játszhat.

## Szerkezet

- `buzz.js`: Gamepad API, színes gombok hozzárendelése, ismétlésszűrés, billentyűzet, WebHID.
- `app.js`: kalibrálás, tárolás, tesztképernyő és menüvezérlés.
- `menu.js`: a korosztályok és a menü állapotgépe.
- `animal-friends.js`: farmfeladatok, válaszok és jutalmak.
- orest-adventure.js: erdei feladatok és játékállapot.
- orest-ui.js: erdei játékképernyő és vezérlés.
- arm-ui.js: animált farmjelenetek és hangvezérlés.
- `farm-bg-1.js`–`farm-bg-4.js`: saját generált, helyben tárolt farmháttér.
- `animal-media.js`: beágyazott illusztrációk és hangfelvételek.
- `tests/menu.test.js`: menünavigációs tesztek.
- `KidsBuzzQuiz.html`, `style.css`: gyerekbarát, élénk tesztfelület.
- `server.js`: opcionális helyi kiszolgáló, külső függőség nélkül.
- `tests/buzz.test.js`: szimulált bemeneti tesztek, futtatás: `node --test`.

A gombok sorrendje és WebHID jelentésformátuma a saját [BuzzQuiz](https://github.com/juhasztamasnak/BuzzQuiz) projekt tapasztalataira épül. A Sprint 1 egyetlen, négy kézivezérlős vevőt támogat; több vevő fényvezérlése nem része ennek a sprintnek. A böngésző azonosítóinak változásakor újrakalibrálás szükséges lehet.

## Elfogadott sprintterv

| Sprint | Tartalom |
|---|---|
| 1 | Technikai alapok és Buzz integráció |
| 2 | Játékos főmenü és korosztályválasztás |
| 3 | Állatbarátok (2–4): állathangok és képek |
| 4 | Erdei kaland (3–5): felismerés, párosítás, csoportosítás |
| 5 | Állati detektívek (5–7): memória, következtetés, számolás |
| 6 | Junior felfedezők (7–9): műveltség, logika, tudomány |
| 7 | Narráció, zene, hanghatások |
| 8 | Jutalmak és animációk |
| 9 | Szülői beállítások |
| 10 | Tesztelés és kiadás |

A legkisebbeknél nincs olvasás, időnyomás vagy pontlevonás. A feladatokhoz szükséges hangok már a megfelelő játék sprintjében elkészülnek. A végső cél a Buzz kontrollerrel végigjátszható játékgyűjtemény.

