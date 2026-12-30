# KidsBuzzQuiz

[Terv](ROADMAP.md) · [Változások](CHANGELOG.md) · [Felépítés](docs/architecture.md) · [Tesztek](docs/testing.md) · [Kiadás](docs/release.md)

Magyar nyelvű, offline PC-s játékgyűjtemény gyerekeknek, PS2 Buzz kontrollerekhez.

## Tartós projektalapelv

A KidsBuzzQuiz nem pusztán gyerekkvíz, hanem **Buzz kontrollerrel játszható, színes, interaktív minijáték-gyűjtemény**. Minden későbbi sprintnél és gyermekjáték-projektnél ezt a célt részesítsük előnyben: animált, látványos, cselekvésen alapuló játékmechanika; nagy, jól elkülöníthető elemek; életkorhoz igazított kihívás; olvasás nélkül is érthető visszajelzések; többjátékos, Buzz-barát vezérlés.

## Sprint 15 - Tematikus zene, hangok és animációk

- A főmenü és mind a kilenc játék eredeti, helyben szintetizált, ismétlődő dallamot kapott. Első kattintásra vagy billentyűnyomásra indul a zene; Buzz használatakor a böngésző hangengedélye szükséges lehet.
- A Hangerő menüben Mária (40%), játékhangok (100%) és háttérzene (30%) egymástól függetlenül állíthatók és mentődnek. Felolvasás és beágyazott állathang alatt a zene halkul. Játékváltáskor fokozatos átmenet, szünetben és háttérbe tett lapon csend.
- Egyedi szintetizált ugrás, szúnyogfogás, meteor- és csillaghang, fényképezés, motorindítás, kapás, halfogás és drágakő-csilingelés. A meglévő állathangok és Mária offline hangbankja változatlan.
- Finom menüanimáció, sikerjelzés és rövid tematikus ünneplés; nincs új dobogó, gyűjthető trófea, vagy módosított pontozás. A rendszer csökkentett mozgás beállítását tiszteletben tartja.
- Nincs új ElevenLabs API-hívás vagy külső zenei függőség; a szintetizált hangok kipróbálásához nem kell kredit.

## Sprint 14 - Minijátékok narrációja és bátorító visszajelzések

- Az öt minijáték belépéskor automatikusan felolvassa a szabályokat Mária hangján. A hangszóró gombbal ismételhető; induláskor, visszalépéskor és a böngészőlap elrejtésekor a narráció leáll.
- Mind a négy korosztályi kvíz indítása előtt közvetlenül választható 1–4 játékos, a közös játékosszám beállításával szinkronban.
- A négy korosztályi kvíz helytelen válasznál a „Próbáld meg újra!” hangot játssza. A gyors ismételt téves válaszok nem halmoznak fel hangokat. A teljes megoldáskor egy játékosnál „Ügyes vagy!”, több játékosnál „Ügyesek vagytok!” hangzik el. A Junior magyarázat ezután következik.
- A nyolc új kliphez futtasd a `Hangproba.cmd` fájlt, válaszd a **3** opciót és add meg helyben, maszkolva az ElevenLabs API-kulcsot. A hang rögzített: Mária. A 473 korábbi kliphez nem nyúl; csak a hiányzó új fájlokat generálja. A teljes ellenőrzött csomagot külön index aktiválja. A hangok elkészültéig a játék vizuálisan működik tovább, robothang nélkül.
- Az új hangok aktiválása után nyisd meg újra a `KidsBuzzQuiz.html` fájlt. Új API-hívás csak a generáláskor történik.

## Sprint 13 - ElevenLabs hangpróba és offline narráció

A jóváhagyott narrátor: **Mária** (Voice ID: `WNxHBFUm0NC5fojx98kr`). A teljes, 473 elemes offline hangbank elkészült és aktiválva van.

A Windows Szabolcs hang helyett valódi ElevenLabs hangot próbálunk ki. A magyar nyelvet támogató `eleven_flash_v2_5` modellt használjuk, enyhén lassabb, gyerekbarát tempóval. A játék futása továbbra is offline; internet csak a hangfájlok egyszeri előállításához kell.

1. Regisztrálj az [ElevenLabs](https://elevenlabs.io/) oldalán. A Voice Library-ben keress magyar (Hungarian) narrátort, hallgasd meg, majd add hozzá a My Voices listához.
2. A My Voices listában a hárompontos menüben válaszd a **Copy voice ID** lehetőséget. Hozz létre egy API-kulcsot az API Keys oldalon, Text to Speech jogosultsággal, lehetőleg kreditlimittel. A kulcsot ne tedd a GitHubra vagy a chatbe.
3. Nyisd meg a `Hangproba.cmd` fájlt (a beépített Windows PowerShell elegendő, Node.js nem szükséges). Válaszd az **1** opciót, add meg a Voice ID-t (Enter = Mária), majd a maszkolt API-kulcsot. A négy korosztály hangpróbája 24 különböző részletet tartalmaz. A böngészőben megnyílik a `quiz-voice-preview.html`, ahol Mária hangja és egy újonnan generált hang összehasonlítható. Másik Voice ID-val megismételhető a próba.
4. Csak ha a hang tetszik, futtasd újra a `Hangproba.cmd` fájlt, válaszd a **2** opciót, majd add meg az elfogadott Voice ID-t. A 473 részletből csak a hiányzókat generálja a program. A teljes, ellenőrzött csomag elkészülése után vált a játék az új hangra, újratöltéskor.
5. A régi Szabolcs WAV-hangbank és a két elvetett ElevenLabs-próba törölve; csak Mária MP3-hangjai maradnak. A `quiz-audio-index.js` szövegjegyzék a későbbi generáláshoz szükséges, nem lejátszási tartalék. Hiányzó hang esetén a játék vizuális visszajelzéssel működik tovább, nem vált vissza robothangra.

A `node generate-neural-audio.js --estimate` csak a szövegek és karakterek számát írja ki, kreditet nem használ. Jelenleg a teljes bank 8998 karakter, egy próba 228 karakter. A tényleges kredithasználat a szolgáltató aktuális díjazásától függ. A kulcs csak az adott folyamat környezeti változója; a szkript a futás végén törli. A hangbank az offline `quiz-audio-neural/` könyvtárba kerül. Az ingyenes csomag személyes, nem kereskedelmi használatra szolgál, ElevenLabs forrásmegjelöléssel; nyilvános vagy kereskedelmi kiadás előtt ellenőrizd a felhasználási feltételeket.

## Sprint 12 - Kvízexpedíció és magyar narráció

Mind a négy korosztályi játékban a piros Buzz a teljes, a kék a rövid, a zöld a tematikus kalandot indítja. Egérrel is választhatók. A minijátékok változatlanul elérhetők.

| Korosztály | Rövid | Teljes | Tematikus |
|---|---:|---:|---|
| 2–4 | 9 | 13 | Állatbarátok (5) |
| 3–5 | 7 | 11 | Erdei és vízi világ (6) |
| 5–7 | 8 | 12 | Memória és minták (5) |
| 7–9 | 10 | 15 | Matek és logika (12) |

- Új feladatok: állati nyomok, számlálás, méret, hétköznapi tárgyak; időjárás, minta, vízi állatok; szűrt számlálás, számok összehasonlítása, élőhely és háromelemű kód. A Junior bank 60 különböző kérdést tartalmaz öt témában.
- A farmon a kutyaház, malacól és istálló különböző, saját CSS-illusztrációt kapott, és sosem jelennek meg egymás mellett válaszlehetőségként.
- A gombák sorrendje a négy Buzz-gomb sorrendjével egyezik meg: kék, narancs, zöld, sárga.
- A magyar Microsoft Szabolcs Windows OneCore hanggal előállított 473 helyi WAV-részlet a kérdéseket, válaszszíneket, válaszokat, memóriautasításokat és Junior-magyarázatokat fedi le. Az alkalmazás a részleteket sorrendben játssza le. A piros Buzz vagy a hangszóró ismétel, az állathangok is megmaradnak. Nincs szükség internetre vagy telepített magyar hangra a már generált fájlok lejátszásához.
- A Sprint 12 eredeti WAV-fájljait a Sprint 13 jóváhagyása után eltávolítottuk. A szövegjegyzék (`quiz-audio-index.js`) megmaradt az ElevenLabs hanggeneráláshoz; a helyi lejátszás a `quiz-neural-index.js` hozzárendeléseit használja.
- A `node --test` ellenőrzi a játéklogikát, a módokat és a hangfájlok meglétét.

## Sprint 11 - Horgászverseny (4-9 évesek)

- 1-4 játékos saját, animált horgászhelyen, 12 hal kifogásáért versenyez. Minden játékos három-három halat fog ki a négy Buzz-színből, külön véletlen sorrendben.
- A bekeretezett hal színének megnyomásával indul a horgászat. Kapáskor a piros Buzz gombbal fogható ki a hal; hibás vagy túl korai gombnyomásért nincs pontlevonás. Elsőként a 12 halat kifogó játékos nyer, a többiek is végigjátszhatják.
- Nyugodt pecázás: a kapás után korlátlan válaszidő; Tavi bajnok: 1,8 másodperces kapás; Fürge halak: 0,85 másodperces kapás. Ha egy kapás elmarad, ugyanaz a hal újra kap, nincs kiesés.
- A főmenüben közvetlenül kattintható. Buzz kontrollerrel a minijátékok választójában a piros gomb a második lapra visz, ahol a kék gomb indítja a Horgászversenyt, a piros visszavisz a főmenübe. A játékban a piros gomb indít, kifogja a halat és az eredmény után újrajátszást kezdeményez.
- Offline Canvas-játéktér, szín mellett alakzatjelölés, nagyított teljes képernyős nézet, hangjelzés; a háttérbe tett böngészőfülnél megáll. A `fishing-game.js` a játékszabályokat, a `fishing-ui.js` a megjelenítést és vezérlést tartalmazza.

## Sprint 10 - Számkincsvadászat (5-9 évesek)

- 1–4 játékos, nyolc kör, színes drágakövek és négy különböző számból választható titkos tipp. Minden körben eltérő mennyiség és elrendezés jelenik meg; nincs időkorlát.
- Három nehézség: Kis kincsek (1–10), Kincsvadász (11–25), Kincsmester (26–50).
- A pontos tipp 2 csillagot ér. Ha nincs pontos válasz, a legközelebbi tippek 1–1 csillagot kapnak; egyjátékos módban a nehézségtől függően legfeljebb 1, 3 vagy 5 eltérés ér egy csillagot. Nincs pontlevonás, a végén azonos pontszám döntetlen.
- A tippek csak akkor jelennek meg, amikor mindenki választott; ekkor a drágakövek számozott sorokba rendeződnek. Az első játékos piros Buzz gombja léptet és új játékot indít. Egérrel a következő még nem válaszolt játékos választ.
- Indítás a főmenü kincskártyájáról vagy a minijáték-választó sárga gombjával. A `number-guess.js` a játékszabályokat, a `number-ui.js` a felületet és vezérlést tartalmazza; offline működik.
- Egérrel a négy korosztálykártya (az állatfej és a korosztály felirata is) közvetlenül megnyitja a kiválasztott kvízt. Buzz kontrollerrel és billentyűzettel továbbra is színt kell választani, majd a piros gombbal megerősíteni.

## Sprint 9 - Szafari kaland (3–7 évesek)

- 1–4 játékos saját terepjáróval, három másodperces rajttal, önálló állat-, szín- és időzítési sorrenddel. Mindenkinek 15 közönséges (+1 pont) és 3 ritkább (+2 pont) állat jut.
- A megfelelő szín vagy a ritka állatnál a piros Buzz gomb fotót készít. A sikeres fotók megjelennek a saját albumban; nincs pontlevonás vagy kiesés. Azonos pontszám döntetlen.
- Három tempó: Nyugodt szafari (5,1 mp), Felfedező (3,5 mp), Gyors fotós (2,3 mp). Képernyőmérethez igazodó animált Canvas szavanna, nagy állatjelölések, színek és alakzatok, helyben szintetizált állatszerű hangjelzések és sikerhangok.
- Közvetlenül kattintható a főmenüben, vagy a minijáték-választó zöld Buzz gombjával választható. Egérrel és billentyűzettel is játszható, a háttérbe tett böngészőfülnél megáll.
- A `safari-game.js` a játékszabályokat, a `safari-ui.js` az animációt, hangot és vezérlést tartalmazza.

## Sprint 8 – Meteorvadász (4–9 évesek)

- 1–4 játékos saját, animált űrhajóval, közös három másodperces rajttal, majd eltérő színsorrendben és eltolt, enyhén változó időközökben érkező 18 saját célponttal. Mindenki 15 meteort (+1 pont) és három piros Buzz-bónuszcsillagot (+2 pont) kap, azonos válaszidővel; a játék az utolsó játékos utolsó célpontja után ér véget.
- Három sebesség: Nyugodt repülés (3,4 mp/célpont), Űrkaland (2,5 mp), Meteorvihar (1,8 mp). Hibás válasz után rövid újrapróbálkozási várakozás van; kihagyásért nincs pontlevonás vagy kiesés. Azonos pontszám döntetlen.
- Teljes képernyőhöz igazodó Canvas-űrtér, csillagmező, fénycsóvák és helyi szintetizált hangok. Színek mellett különböző alakzatok is jelzik a gombokat. A háttérbe tett böngészőfülnél megáll a játék.
- A főmenü piros Buzz gombja kiválasztott korosztály nélkül most a minijáték-választót nyitja meg: kék = Békaugrás, narancs = Meteorvadász, zöld = Szafari kaland. Mindhárom játék közvetlenül egérrel is indítható. A piros Buzz a játék indítására és újrajátszására is használható.
- A `meteor-game.js` tartalmazza a tesztelhető játéklogikát, a `meteor-ui.js` a megjelenítést és a vezérlést.

## Sprint 7 – Békaugrás (3–7 évesek)

A főmenüben külön zöld békakártya indítja a gyorsasági minijátékot. A Sprint 8-tól a kiválasztott korosztály nélküli piros Buzz gomb a minijáték-választót nyitja meg, ahol a kék gomb választja a Békaugrást. A kiválasztott korosztály színes gombjának ismételt megnyomásával törölhető a választás.

- Egy-négy játékos, közös három másodperces rajt és azonos, véletlen 18 leveles színsor. Három különböző, hullámos pálya (Hullámzó patak, Nádas öböl, Tavi örvény) közül választhatunk, vagy véletlenszerűen kapunk egyet. A teljes útvonal egyszerre látható, a cél a tó túlsó partja.
- A következő levelet világos kör jelöli, a színekhez külön formák is tartoznak. A megfelelő gomb animált ugrást indít, tévesztéskor nincs visszaesés vagy pontlevonás, csak rövid újrapróbálkozási várakozás.
- A 4., 8., 12. és 16. ugrás után feltűnő, világos-piros jelöléssel szúnyog jelenik meg a békától távolabb, a pálya másik oldalán. A piros Buzz elkapja, és külön bónuszcsillagot ad. A bónusz nem befolyásolja a befutási sorrendet, és kihagyható.
- Az első célba érő nyer; a többiek is végigjátszhatják. A 16 ms-on belüli befutások döntetlent érnek. Az eredmény után az első játékos piros Buzz gombjával új verseny indítható.
- Működik egérrel, a megszokott billentyűkiosztással és a meglévő Buzz-integrációval. A Canvas-grafika és a rövid szintetizált hangeffektek teljesen helyiek. A játék szünetel, ha a böngészőfül nem látható.

## Sprint 6 - Junior felfedezők (7–9 évesek)

A sárga korosztálykártyán egy űrexpedíció indul: tíz véletlenszerűen kiválasztott küldetés 30 kérdésből, öt témában (állatok és természet, tudomány és világűr, logika, matematika, a világ körül). Minden témából két kérdés érkezik; a négy válasz színsorrendje változik. Egy–négy játékos önállóan válaszolhat, nincs időkorlát vagy pontlevonás, a helyes válaszért egyszer jár csillag. Mindenki sikeres válasza után rövid magyarázat jelenik meg, majd a piros Buzz gombbal lehet továbblépni. Magyar felolvasóhang esetén a feladat, a válaszok és a magyarázat is meghallgatható. Offline, egérrel, billentyűzettel és Buzz kontrollerrel működik.

## Sprint 5 – Állati detektívek (5–7 évesek)

A zöld korosztálykártyán nyolc változó állatos ügy: sorrendmemória és eltűnt állat, két képi nyom, összeadás, kivonás, két mintafelismerés és kakukktojás. A memóriafeladatoknál a piros Buzz gombbal a játékosok maguk jelzik, hogy készen állnak. Négy színes válasz, egy-egy csillag minden helyes megoldásért; nincs időkorlát vagy pontlevonás. A játék 1–4 fővel, Buzz kontrollerrel, billentyűzettel és egérrel játszható. A magyar felolvasás telepített magyar beszédhangot igényel. A képek helyi, meglévő farmillusztrációk és emojik.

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

Az 1. játékos színes gombbal választ, majd a piros Buzz gombbal megerősíti a választást. Az 1–5 billentyűk ugyanígy működnek; egérrel is használható. A bemutató után a piros gomb visszavisz a főmenübe. Az Állatbarátok játék már elérhető; az Erdei kaland is elérhető; az Állati detektívek is elérhető; a Junior felfedezők is elérhető.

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
- `frog-race.js`: önálló, tesztelhető versenyállapot és rangsor.
- `frog-ui.js`: Canvas-játéktér, animáció, hang és vezérlés.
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
| 7 | Békaugrás (3–7): animált ügyességi verseny |
| 8 | Meteorvadász (4–9): animált űrhajós reflexjáték |
| 9 | Szafari kaland (3–7): animált állatfotózás |
| 10 | Négy számból választós számtippelő játék |
| 11 | Horgászverseny (4-9): színfelismerés és kapásidőzítés |
| 12 | Korosztályos kvízek bővítése és offline magyar narráció |
| 13 | Természetes, gyerekbarát magyar narráció (hangpróbák, jóváhagyás, offline hangfájlok) |
| 14 | Minijátékok felolvasott játékszabályai és bátorító kvíz-visszajelzések Mária hangján |
| 15 | Tematikus zene, játékhangok és animációk (dobogó és új jutalmak nélkül) |
| 16 | Szülői beállítások |
| 17 | Tesztelés és kiadás |

### Sprint 14 - Tervezett narrációs bővítés

- Mind az öt minijáték belépésekor Mária rövid, életkorhoz igazított magyarázatot mond a célról és a Buzz gombokról; a hang megismételhető, indításkor vagy kilépéskor megáll.
- Mind a négy korosztályi kvízben a feladat sikeres megoldásakor egyszer hangzik el a dicséret: egy játékosnál „Ügyes vagy!”, több játékosnál csak akkor „Ügyesek vagytok!”, amikor mindenki helyesen válaszolt.
- Hibás válasznál kedves „Próbáld meg újra!” hangzik el, a többi játékos válaszát és a további próbálkozást nem akadályozva. Ismételt gyors gombnyomásoknál nem torlódnak fel a hangok.
- Az új hangok ugyanazzal a jóváhagyott ElevenLabs-hanggal készülnek el, külön offline csomagként, a meglévő 473 részlet újragenerálása nélkül.

A legkisebbeknél nincs olvasás, időnyomás vagy pontlevonás. A feladatokhoz szükséges hangok már a megfelelő játék sprintjében elkészülnek. A végső cél a Buzz kontrollerrel végigjátszható játékgyűjtemény.


## Mid-sprint – Önálló Buzz-navigáció

Egyszeri szülői beállítás: csatlakoztasd és kalibráld a használni kívánt Buzz kézivezérlőket a Kontroller beállítása menüben. A mentett gombkiosztást követően a gyermeknek nem kell egeret használnia. Az első játékos vezérli a közös menüket.

- A főmenüben a kék gomb a korosztályos kvízekhez, a narancssárga a békaugráshoz, a zöld a meteorvadászhoz, a sárga a többi minijátékhoz vezet. A kvíz korosztályát is szín alapján lehet választani. A főmenüben (ahol nincs hová visszalépni) a piros gomb megismétli Mária útmutatását.
- Minden játékban választható 1–4 játékos, utána a játék saját módja, pályája, sebessége vagy nehézsége. A kék gomb indít, a narancssárga megismétli a szabályokat. A piros visszalép az előző menübe.
- Játék közben a rövid piros gombnyomás megtartja a játékfunkciót (az első játékosnál felengedéskor hajtódik végre). A piros gomb két másodpercig nyomva tartva szüneteltet. A szünetből kék: folytatás, narancs: újrakezdés, zöld: főmenü. Egérrel a fejléc Szünet gombja is működik.
- Eredményhirdetésnél kék: újrajátszás azonos beállításokkal, narancs: másik játék, zöld: beállítások, piros: főmenü.
- Billentyűzettel az 1–5 gomb pontosan ugyanazokat a színeket jelenti; az 5 nyomva tartásával a szünet is kipróbálható. A színes kártyák egérrel is kattinthatók.

### Mária új menühangjai

Futtasd a `Maria-menuhangok.cmd` fájlt. Csak az új 23 hangrészlet készül el (3384 karakter), a jelenlegi kérdés- és visszajelzéshangokat nem generálja újra. Az API-kulcsot helyben, rejtetten kell megadni. Megszakítás után ugyanazt a parancsot futtasd újra: a valid MP3 fájlokat kihagyja, a teljes csomagot egyben aktiválja. Utána nyisd meg újra a `KidsBuzzQuiz.html` fájlt. A menühangok offline működnek; generálás előtt a vizuális navigáció használható, de az új hangutasítások hiányoznak. Ha a böngésző blokkolja az első automatikus lejátszást, a hangszóró gombbal ismételhető a menü.

Tesztelés: `node --test`. A `tests/child-nav.test.js` ellenőrzi mind a kilenc játékhoz a színes menüutat, a beállításokat, a szünetet és a hosszú piros gomb kezelését. A valódi Buzz készüléket és a hanganyagok lejátszását külön érdemes kipróbálni.

A fejléc **Hangerő** gombja alatt a Mária hangja és a Játékhangok külön, 0–100%-os csúszkán állíthatók. Alapértelmezés: Mária 40%, játékhangok 100%. A beállításokat a böngésző megjegyzi; az állathangokat és az effekteket a játékhangok csúszkája vezérli. A gyermekmenük PC-n a rendelkezésre álló képernyőterületet töltik ki, teljes képernyőn és normál ablakban is.
