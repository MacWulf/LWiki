# 03 – Szócikk- és dokumentumstandard

Verzió: 1.1 | Módosítás: 2026-12-10 | Hatókör: minden olvasóknak szóló tartalom

## 1. Dokumentumtípus választása

Az oldal elsődleges célját a tartalom létrehozása előtt rögzítsd magadnak: fogalom gyors megismerése (reference), mélyebb megértés (explanation), vezetett készségelsajátítás (tutorial), konkrét feladat megoldása (how-to) vagy tudásellenőrzés. A típus határozza meg a kötelező elemeket. Nem kell minden oldalra azonos fejezetsablont erőltetni. Ha egy fontos összetett fogalom csak hosszú magyarázattal tanulható meg, a fogalmi szócikkből hivatkozz részletes magyarázatra vagy gyakorlatra; a fő gondolat megértéséhez szükséges helyi magyarázatot ekkor is biztosítsd. Az egyes magyarázati elemek kiválasztásához és természetes sorrendjéhez KELL alkalmazni a [13](13_READER_EXPERIENCE.md) követhető út módszerét. A kötelező tartalmi funkciók összevonhatók, nem szükségszerűen külön fejezetek.

## 2. Minden tartalom közös minimuma

- Egyértelmű, kereshető cím; a címet ne ismételd feleslegesen a törzs első H1 címsoraként.
- Rövid, önmagában érthető bevezetés a célról és jelentésről. Idegen nyelvű szakkifejezés és rövidítés feloldása első előforduláskor.
- Célközönséghez és tudásszinthez illeszkedő mélység; a szükséges előfeltételek a [04](04_LEARNING_METHODOLOGY.md) és [08](08_KNOWLEDGE_GRAPH.md) szerint.
- Világos fejezetstruktúra; fogalmi linkek a szöveg megfelelő pontjain, nem csak a végén.
- Pontos jelölések, mértékegységek, feltételek, egyértelmű különbség tény és szemléltető példa között.
- Releváns szakirodalmi vagy hivatalos források a [02](02_RESEARCH_AND_SOURCES.md) szerint; önálló gondolatmenet és példák világosan jelölve.

## 3. Típusonkénti szerkezet

### Fogalmi szócikk

| Elem | Kötelezettség |
|---|---|
| Definíció és elnevezések | KELL; a bevezetésben |
| Jelentőség, viszony más fogalmakhoz | KELL, ha a definícióból nem egyértelmű |
| Működés / tulajdonságok | KELL, ha nem puszta terminológiai fogalom |
| Formális definíció, képlet vagy algoritmus | KELL, ha a fogalom lényegi része; minden szimbólum feloldva |
| Érvényességi feltételek, korlátok | KELL, ha léteznek |
| Konkrét példa / ellenpélda | KELL, ha a megértést segíti vagy megkülönböztetést igényel |
| Ábra | A [05](05_VISUALIZATION.md) döntési szabálya szerint |
| Gyakorló kérdés vagy kapcsolódó feladat | KELL, ha a fogalom önálló tanulási cél; külön feladatra is hivatkozhat |
| Kapcsolódó szócikkek és források | KELL, a közös minimum szerint |

Egyszerű fogalom lehet rövid. Összetett matematikai, algoritmikus vagy rendszerszintű fogalom nem maradhat pusztán néhány mondatos összefoglaló, ha abból az olvasó nem érti meg a működést. A szócikk hosszát a magyarázati igény, nem előírt szószám szabja meg.

### Magyarázó oldal

Ajánlott, témához igazítandó út: azonosítható kérdés vagy tárgy → szükséges előfeltételek és intuitív megértés → összefüggések kifejtése (például mechanizmus, időrend, érvelés, értelmezés) → szakmai mélyítés → indokolt példa, alkalmazás vagy ellenpélda → releváns korlátok, kapcsolódó fogalmak és források. A sorrend és az eszközök a [13](13_READER_EXPERIENCE.md) alapján változhatnak; a matematikai levezetés csak alkalmazható tárgynál szükséges. A magyarázat adjon összefüggést és indoklást, ne csak definíciók egymás mellé helyezését. A történeti kitérő csak akkor szükséges, ha értelmezést segít.

### Vezetett tananyag (tutorial)

Tanulási cél → ellenőrzött előfeltételek és környezet → kis, elérhető végcél → egymásra épülő lépések, köztes elvárt eredményekkel → önálló változat → reflexió és további fogalmak. A tutorial biztosítson olyan mintabemenetet és erőforrásokat, amellyel az olvasó tényleg végig tudja követni. A hosszú elméleti kitérőket linkeld, de a végrehajtáshoz szükséges információt ne rejtsd el.

### Feladatmegoldási útmutató (how-to)

Konkrét eredmény → alkalmazhatósági feltételek → szükséges bemenet/eszköz → lépések és döntési pontok → siker ellenőrzése → gyakori hibák és helyreállítás. Feltételezheti a jelzett előismeretet. Ne ígérjen eredményt más verzióban vagy környezetben, ha nem ellenőrizted.

### Gyakorlat vagy tudásellenőrzés

Célfogalom és elvárt készség → feladat egyértelmű bemenettel, feltételekkel → válaszadási mód → elkülönített megoldás és magyarázat → szükség esetén visszairányítás az előfeltételekhez. A [07](07_KNOWLEDGE_ASSESSMENT.md) szabályai irányadók.

## 4. Írási és szerkesztési szabályok

Írj természetes magyar szaknyelven, következetes terminológiával. A fogalmi pontosság elsőbbséget élvez a rövidítéssel szemben. Egy bekezdés egy fő gondolatot fejtsen ki. A képletet előzze meg a problémája, utána a jelölések és egy értelmezés; a formális levezetés nem helyettesíthető puszta képlethalmozással. Tételnél jelezd a feltevéseket; algoritmusnál különítsd el a bemenetet, állapotot, kimenetet és leállást.

A táblázat összehasonlításhoz vagy strukturált adathoz való; hosszú magyarázó szöveget ne zsúfolj táblázatba. Listát csak valódi felsoroláshoz használj. Ne állítsd, hogy valami „mindig jobb”, ha a mérés vagy elmélet feltételes. Analógiát a megfeleltetés és az eltérések jelzésével alkalmazz. A kód, ábra és számpélda jelölései egyezzenek a szöveggel.

## 5. Szerkesztés előtti minták

Fogalmi szócikk: `Cím → definíció → működés → példa → határok → kapcsolatok → források`. Magyarázat: `Azonosítás → intuitív megértés → összefüggések → szakmai mélyítés`, a témához és célhoz szükséges példával, bizonyítással, kontextussal vagy korlátokkal. Ezek minták, nem kötelező címsorok. Útmutató: `Cél → feltételek → lépések → ellenőrzés → hibaelhárítás`. A szögletes elemek helyére valós tartalom kerül; üres sablonfejezet vagy TODO nem publikálható kész tartalomként.

## 6. Ellenőrzés

A címet és a bevezetést külön olvasva is azonosítható a fogalom? Az oldal az adott típus feladatát tényleg ellátja? A szerkezet nem ismétli ugyanazt a tényt több szakaszban? Minden nem triviális fogalmat értelmez vagy elérhető helyre linkel? A forrás és a példa ténylegesen kapcsolódik a szócikkhez? A bevezetésből az összefüggések és a szakmai részletek megértéséig követhető-e az út? A [13](13_READER_EXPERIENCE.md) szerinti vizsgálat kötelező. Eredmény: [09_SELF_VALIDATION.md](09_SELF_VALIDATION.md).

## Források

[Wikipedia: Manual of Style](https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style) (W1); [Lead section](https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Lead_section) (W6); [Diátaxis: Reference](https://diataxis.fr/reference/), [Explanation](https://diataxis.fr/explanation/), [Tutorials](https://diataxis.fr/tutorials/), [How-to guides](https://diataxis.fr/how-to-guides/) (D2); [Google Technical Writing One](https://developers.google.com/tech-writing/one) (T1). A feltételes LWiki-sablon saját adaptáció.
