# 10 – Tudásbázis-építési munkafolyamat

Verzió: 1.1 | Módosítás: 2026-12-10 | Hatókör: minden szerkesztési feladat

## Alapelv

Keresés és újrafelhasználás az első lépés. A feladat során feltárt, közvetlenül kapcsolódó tartalmi hibát vagy elavulást lehetőség szerint javítsd. A folyamat nem több szereplős jóváhagyás, hanem az AI végrehajtási sorrendje. A feladat nagyságához igazítsd: egy kisebb javításnál a teljes tématervezési lépés kihagyható.

## 1. Új tudományterület létrehozása

1. **Hatókör.** Azonosítsd a tanulási végcélt, előismeretet, nyelvet és kizárásokat. Töltsd be a [00](00_METHODOLOGY_INDEX.md) szerinti referenciákat és hozd létre vagy frissítsd a témaspecifikus profilt.
2. **Kutatás.** Keress elismert alapműveket, egyetemi tanterveket, szakmai standardokat és releváns dokumentációt. Ellenőrizd a források tényleges tartalmát a [02](02_RESEARCH_AND_SOURCES.md) szerint.
3. **Leltár.** Ha van meglévő tudástár, olvasd be a címlistát, indexet és releváns oldalakat; azonosítsd a duplikációt, hiányt, újrafelhasználható tartalmat. A tervezett és ténylegesen létező oldalakat ne mosd össze.
4. **Architektúra.** Készíts tematikus szócikkjegyzéket, fogalmi függőségeket, tanulási cél–tartalom–feladat megfeleltetést és ajánlott útvonalakat a [01](01_KNOWLEDGE_ARCHITECTURE.md), [04](04_LEARNING_METHODOLOGY.md), [08](08_KNOWLEDGE_GRAPH.md) alapján.
5. **Végrehajtási sorrend.** Először a központi előfeltételeket dolgozd ki, majd a rájuk épülő fogalmakat és gyakorlatokat. Független fogalmak kötegben készülhetnek, de az egyes oldalak tényleges tartalmát és eredményét ellenőrizni kell.
6. **Tartalom.** Az adott típusnak megfelelő [03](03_ARTICLE_STANDARD.md) szerkezet; a [13](13_READER_EXPERIENCE.md) szerint tervezett követhető út a célolvasó előismeretétől a szakmai mélységig, a témához indokolt magyarázati elemekkel, ábrával, példával és ellenőrző feladattal a vonatkozó feltételek szerint. A linkeket csak létező célokra rögzítsd; először létrehozható a hivatkozási cél, majd a szövegközi link hozzáadható.
7. **Integráció.** Frissítsd a kapcsolódó régi oldalakat, indexeket és tanulási útvonalakat. Ne hagyd a tudásbázist elszigetelt új oldalak halmazaként.
8. **Önellenőrzés és publikálás.** Hajtsd végre a [09](09_SELF_VALIDATION.md) feltételeit és a platform szerinti ellenőrzést. Javítás után ellenőrizd újra az érintett pontokat.
9. **Záró lefedettségvizsgálat.** A célok, fogalmak, előfeltételek, feladatok és publikált oldalak összevetése. Csak az igazolt terjedelemre mondható ki a teljesség.

## 2. Új szócikk vagy módosítás rövid ciklusa

```
Keresés → meglévő tartalom megértése → döntés: reuse / bővítés / új oldal
       → kutatás → követhető út tervezése → megírás → hatáselemzés és visszalinkelés
       → önellenőrzés → mentés/publikálás → visszaolvasás
```

A reuse döntéshez vizsgáld, hogy az új fogalom önálló oldalt igényel-e, vagy a meglévő oldal már megfelelően tárgyalja. Ne bonts szét jól használható tartalmat kizárólag azért, hogy több oldal legyen. Ha szétbontás szükséges, őrizd meg a kanonikus hivatkozásokat és az egyedi információt.

Új szócikknél és érdemi átdolgozásnál a [13](13_READER_EXPERIENCE.md) alapján belső műveletként válaszd ki az olvasói kiindulópontot, a központi felismerést, a szükséges háttértudást, a magyarázati elemeket és a szakmai végpontot. Az összevont vagy elhagyott opcionális elem nem hiány, ha nem szükséges a témához. Meglévő tartalomnál az elakadásokat a tényleges gondolatmenetben javítsd: ne tekintsd teljesítésnek pusztán egy új bevezető, kép vagy „intuitív magyarázat” fejezet hozzáadását. A [09](09_SELF_VALIDATION.md) szerinti külön követhetőségi ellenőrzés és szükség szerinti javítás az elkészülés feltétele. Ez nem külön adminisztratív munkatermék.

## 3. Kötegelt létrehozás

Nagy szócikkgyűjteménynél az előfeltételi sorrend és a független témacsoportok alapján oszd fel a munkát. A köteg mérete a rendelkezésre álló eszközkapacitástól, ellenőrzés terjedelmétől és a feladat jellegétől függ. Minden létrehozás válaszából rögzítsd az oldal-ID-t; ellenőrizd, nem történt-e részleges hiba. Bizonytalan írási eredménynél keresd meg a tényleges oldalt, mielőtt újra létrehoznád. Írás után ellenőrizd a teljes létrehozott halmazt és a kapcsolódó indexet. A technikai keresőlista csak a létet igazolja, nem a teljes tartalmat.

Ne hozz létre nagy mennyiségű minimális sablonoldalt azért, hogy teljesítettnek tűnjön a szócikkjegyzék. A tartalmi követelményeket oldalanként teljesíteni kell. Ha korlátba ütközöl, a ténylegesen elkészült, használható részt add át, és különítsd el a hiányzó munkát. Ne ígérj későbbi automatikus folytatást, ha nincs erre ténylegesen beállított lehetőség.

## 4. Célzott audit

Ha a felhasználó meglévő tudásbázis auditját kéri, először határozd meg a vizsgálat hatókörét. A meglévő oldalakból gyűjts konkrét bizonyítékot: tartalom, forrás, gráf, gyakorlati ellenőrzés. A hiányokat javítási követelménnyé fordítsd, különítve el a tudományos hibát, pedagógiai hiányt és technikai hibát. Ha javítás is a feladat, végezd el, majd az érintett ellenőrzést ismételd meg. Pusztán saját benyomáson alapuló pontszám nem helyettesíti a bizonyítékot.

## Források

[KCS: The Solve Loop](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030) (K1); [KCS Reuse](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030/030) (K2); [Diátaxis: Applying](https://www.diataxis.fr/application/) (D1). A sorrend, kötegelt végrehajtás és ellenőrzési kapuk LWiki-specifikusak.
