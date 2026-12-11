# 11 – Karbantartás, aktualizálás és változáskezelés

Verzió: 1.0 | Hatókör: meglévő tudástár folyamatos gondozása

## Cél

A tudásbázis a használat és a bővítés során váljon jobbá. Az aktuális feladathoz kapcsolódó tudást először keresd meg, és az érintett hibát ne hagyd benne indokolatlanul. Nem kell minden használatkor az összes szócikket újraírni vagy teljes körűen auditálni. A karbantartás tartalmi tevékenység, nem külön státuszadminisztráció.

## 1. Karbantartást kiváltó események

| Esemény | Kötelező intézkedés |
|---|---|
| Új fogalom vagy oldal | Releváns régi oldalak visszalinkelése, index és útvonal frissítése |
| Hibás tény, képlet vagy példa | Forrás és következmény ellenőrzése, javítás, kapcsolódó tartalmak újraellenőrzése |
| Elavult technológia vagy szabály | Verzió, dátum és hatókör pontosítása; régi változat jelölése, ha tanulási értéke van |
| Új tudományos eredmény | Bizonyíték súlyának értékelése, konszenzus és előzetes eredmény elkülönítése |
| Törött külső forrás vagy kép | Eredeti mű azonosítása, jogszerű stabil helyettesítés, link és attribúció ellenőrzése |
| Duplikált vagy túl nagy szócikk | Egyedi információ megőrzése, egyesítés vagy bontás, linkcélok frissítése |
| Tanulási nehézség | Hiányzó előfeltétel, magyarázat, ábra vagy feladat feltárása és pótlása |
| Témabővítés | Hatókör, fogalmi jegyzék, gráf és tanulási célok aktualizálása |

## 2. Hatáselemzés

Módosítás előtt olvasd el a jelenlegi tartalmat és azonosítsd a bejövő/kimenő linkeket, a kapcsolódó definíciókat, a fogalmat használó képleteket és kódokat, az arra épülő feladatokat, ábrákat, indexeket. A javítás terjedelmét a tényleges hatás határozza meg. Egy elírás nem igényli a teljes gráf bejárását; egy hibás alapdefiníció igen, ha sok későbbi oldal használja.

Új szócikk után ne csak a friss oldalról linkelj vissza: keress az új fogalom neve és szinonimái alapján a régi oldalakon. A kanonikus definíció módosításakor egyeztesd a korábbi hivatkozások értelmét. Ha valamelyik hatás csak gyanú, ellenőrizd, mielőtt tömeges változtatást végzel.

## 3. Elavulás és verzió

Stabil matematikai tény nem igényel önkényes időszakos újradátumozást. Gyorsan változó API, benchmark, szabvány vagy jogi állítás esetén ellenőrizd a jelenlegi hivatalos forrást minden érdemi használatkor. A történetileg fontos elavult módszer megtartható, ha egyértelműen megkülönbözteted a mai gyakorlattól. Ne írj át korábbi valós eredményt újabb eredményre annak időbeli kontextusa nélkül.

A platform natív verziótörténetét használd, ha rendelkezésre áll. Érdemi módosításnál rövid, informatív verziómegjegyzés ajánlott. Ne adj új oldalazonosítót puszta címjavítás miatt. A régi szócikk törlése vagy nagyarányú átszervezése előtt őrizd meg az egyedi tartalmat és a bejövő hivatkozások működését; felhasználói tartalmat ne távolíts el a feladat hatókörén túl.

## 4. Helyreállítási eljárás

Ha egy módosítás sikertelen, ne írj rá vakon ugyanarra a régi változatra. Olvasd vissza a tényleges mentett állapotot, ellenőrizd a verziót, és az aktuális tartalomra alkalmazd a javítást. Ha az új oldal duplikáció, válassz kanonikus célt, egyesítsd az egyedi információt, irányítsd át a hivatkozásokat, majd csak megfelelő felhatalmazással távolítsd el a felesleges oldalt. Adatvesztéssel járó tömeges művelethez legyen visszaállítási lehetőség.

## 5. Egész tudástár időszakos vizsgálata

Nagy bővítés, átszervezés vagy kifejezett felhasználói kérés esetén ellenőrizd a tényleges oldaljegyzéket, az árva vagy duplikált oldalakat, belső és külső hivatkozásokat, előfeltételi ciklusokat, ábrák és kódok elérhetőségét, feladatokhoz tartozó megoldásokat, gyorsan változó állításokat és a tanulási célok lefedettségét. Automatizáld a mechanikusan ellenőrizhető részeket; a szemantikai és szakmai ellenőrzést külön végezd. Az ismert hibákat az adott feladat keretében javítsd, az azon kívüli lényeges hiányokat jelezd.

A rendszer nem figyeli önállóan a változásokat két beszélgetés között, hacsak nincs külön létrehozott ütemezett automatizáció. A „folyamatos karbantartás” itt a használat közbeni javításra és az elvégzett célzott ellenőrzésekre vonatkozik.

## Források

[KCS v6 Practices Guide](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide) (K1); [KCS Reuse is Review](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030/040/020) (K2); [Wikipedia Linking](https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Linking) (W4). A hatáselemzés, verziómegőrzés és technikai visszaellenőrzés LWiki-alkalmazási szabályok.
