# KidsBuzzQuiz

Magyar nyelvű, offline PC-s játékgyűjtemény gyerekeknek, PS2 Buzz kontrollerekhez.

## Sprint 3 – Állatbarátok (2–4 évesek)

A kék korosztálykártyát választva megnyílik az Állatbarátok játék. Három mód:
- Kék: képpárosítás (keresd meg ugyanazt az állatot).
- Narancs: hangfelismerés (valódi állathangfelvételek).
- Zöld: vegyes.

A piros Buzz gomb indít, a játékban újrajátssza a hangot, helyes válaszok után pedig továbbvisz. 7 véletlenszerű sorrendű feladat, 4 színes válasz, 1–4 játékos. Mindenki külön próbálkozhat, nincs időkorlát és pontlevonás. Egérrel a következő még nem válaszolt játékos választ, billentyűzettel minden játékos külön játszhat. Ha a böngésző blokkolja az automatikus hangot, kattints a hangszóróra, vagy kérj képi segítséget.

A képek és valódi hangfelvételek a helyi `animal-media.js` fájlban vannak, nincs szükség internetre. Források és licencek: [ASSETS.md](ASSETS.md).

## Sprint 2 – Kalandválasztó

A játék a négy korosztály színes főmenüjére indul:

- Kék (2–4 év): Állatbarátok
- Narancs (3–5 év): Erdei kaland
- Zöld (5–7 év): Állati detektívek
- Sárga (7–9 év): Junior felfedezők

Az 1. játékos színes gombbal választ, majd a piros Buzz gombbal megerősíti a választást. Az 1–5 billentyűk ugyanígy működnek; egérrel is használható. A bemutató után a piros gomb visszavisz a főmenübe. Az Állatbarátok játék már elérhető; a többi korosztály játéka a 4–6. sprintben készül el.

A korábbi kalibrálás és gombteszt a **Kontroller beállítása** gomb mögött található. A mentett beállítás megmarad.

## Sprint 1 – technikai alapok

1. Nyisd meg a **KidsBuzzQuiz.html** fájlt asztali Chrome-ban vagy Edge-ben.
2. Nyisd meg a **Kontroller beállítása** képernyőt, csatlakoztass egy USB-s Buzz készletet (1–4 játékos), majd nyomj meg egy gombot.
3. Válaszd ki a játékosok számát, és kattints a **Gombok beállítása** lehetőségre.
4. A képernyőn kért kék, narancs, zöld, sárga, piros gombokat egyenként nyomd le és engedd fel.
5. Ellenőrizd a játékoskártyákon az összes gombot. A beállítás a böngésző helyi tárolójába kerül, nem a BuzzQuiz fájljaiba.
6. Opcionálisan engedélyezd a piros fényeket, és válaszd ki a Sony Buzz eszközt a böngésző engedélykérő ablakában. Egy fizikai piros gombnyomás kb. 0,9 másodpercig kapcsolja be az adott fényt.

A fényvezérlés WebHID-hozzáférést igényel; engedély nélkül is működik a gombteszt. Ha a file:// megnyitásnál nem érhető el az API, indítsd helyben a `node server.js` parancsot, majd nyisd meg a http://localhost:8765 címet. A hálózat nélküli megnyitáshoz elég az öt JS-fájl, a CSS és a HTML ugyanabban a mappában.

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
- `animal-friends.js`: feladatgenerálás, válaszok és jutalmak.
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
