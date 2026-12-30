# KidsBuzzQuiz – ellenőrzés

A gyökérből, Bash alatt, tiszta tesztpéldányban futtasd. Python 3.12 mellett Node 22 szükséges.

```bash
set -e
python3 scripts/verify_release.py
node --test
```

## Kézi átvétel

Kapcsold le a hálózatot. Egy, majd négy játékossal indítsd el a horgászatot. Szünet után folytasd, majd térj vissza a menübe. Ne maradjon zene vagy aktív időzítő. Ellenőrizd a fizikai Buzz gombokat is.

Jegyezd fel a commitot, az eszközt, a várt és a tényleges eredményt. Sikertelen teszt után ne publikálj.
