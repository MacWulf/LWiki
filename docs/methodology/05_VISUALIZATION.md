# 05 – Ábrák, grafikonok és vizuális magyarázat

Verzió: 1.0 | Hatókör: minden szemléltető elem

## 1. Mikor kell ábra?

Ábra KELL, ha egy fontos struktúra, térbeli viszony, folyamat, jelváltozás, többdimenziós adat vagy matematikai függvény szöveggel önmagában lényegesen nehezebben érthető meg. Ne használj képet pusztán a szócikk díszítésére. Egy egyszerű definícióhoz nem szükséges kép. A döntés a tanulási célon alapul, nem azon, hogy hány oldalhoz van már illusztráció.

| Megértendő jelenség | Elsődleges forma |
|---|---|
| Szereplők vagy komponensek közötti kapcsolat | Blokkdiagram, hálógráf |
| Lépéssorrend, döntési elágazás | Folyamatábra, állapotdiagram |
| Matematikai függvény | Pontosan számolt függvénygrafikon |
| Mérési trend, eloszlás | Adatgrafikon, megjelölt egység és forrás |
| Összetett térbeli szerkezet | Méretarányos vagy jelölt sematikus ábra |
| Összehasonlítás | Egymás mellé helyezett ábrák vagy táblázat |
| Algoritmus köztes állapota | Többlépéses, számozott szemléltetés |

## 2. Készítés és újrafelhasználás

Először keress a tudásbázisban meglévő megfelelő ábrát. Ha ugyanaz a fogalmi ábra már létezik, hivatkozd vagy használd fel a jogosultságok szerint. Meglévő külső ábra csak akkor használható, ha a szakmai tartalom, eredeti forrás és licenc ellenőrizhető, és a felhasználás a licenccel kompatibilis. Lásd [02_RESEARCH_AND_SOURCES.md](02_RESEARCH_AND_SOURCES.md).

Saját matematikai vagy adatábrához determinisztikus megoldást részesíts előnyben: képletből számolt görbe, programból generált grafikon, deklaratív SVG vagy diagram. Az adatok és kapcsolatok legyenek ellenőrizhetők; tartsd meg a generáló forrást, ha későbbi módosítás várható. Képgenerátor használható illusztratív vagy nehezen rajzolható koncepcióhoz, de pontos értékeket, hálókapcsolatokat, geometriai viszonyt, feliratot vagy bizonyítást nem szabad ellenőrzés nélkül rábízni.

Az ábrát először tartalmilag tervezd meg: mit mutat, milyen entitások és relációk szerepelnek, melyik a szemléltetett változó, mi a mértékegység. Ne sugallj valós mérést hipotetikus grafikon esetén. Sematikus példa legyen így feliratozva; ha nem méretarányos, jelezd, ha ez félreérthető.

## 3. Vizuális követelmények

- Olvasható feliratok és tengelyek, azonos terminológia és jelölés a szövegben és ábrán.
- A nyíl iránya és jelentése egyértelmű; adat-, vezérlés- és időbeli kapcsolatok szükség szerint megkülönböztetve.
- Grafikonnál tengelynév, egység, értéktartomány, jelmagyarázat; eltérő skála vagy logaritmikus tengely jelölve.
- Szín mellett forma, vonalstílus vagy felirat is különböztesse meg a jelentést. Megfelelő kontraszt, átfedésmentes elrendezés.
- Szükségtelen részletek, 3D-effektusok, torzító skálák és vizuális zaj kerülése.
- A nyelv a tudásbázis nyelve. Külső ábra angol felirata megengedhető, ha pontos magyar értelmezés tartozik hozzá, és a fordítás/módosítás licencfeltételei teljesülnek.

## 4. Beillesztés és hozzáférhetőség

Az ábra mellett legyen rövid képaláírás, amely megmondja, mit érdemes megfigyelni, nem csak megismétli a címet. Informatív képnél a szöveges alternatíva közölje a lényegi információt; összetett grafikonnál a teljes releváns adat vagy hosszabb értelmezés legyen elérhető a közelben. Dekoratív elemek nem igényelnek tartalmi alternatívát, de LWiki-ben ilyeneket ne használj indokolatlanul. A képlet és a magyarázat kapcsolódjon közvetlenül az ábrához.

Külső ábránál szerző, cím, forrás, licenc, módosítás ténye. Saját ábránál add meg, ha saját szemléltetés, és a felhasznált adatok vagy képlet eredetét. A stabil, saját kezelésű, jogszerű melléklet előnyösebb a törékeny külső hotlinknél. Platformfüggő feltöltés: [12_CONFLUENCE.md](12_CONFLUENCE.md).

## 5. Kötelező ellenőrzési kapu

1. A képlet, hálógráf, nyíl, skála, darabszám és felirat megfelel a leírt jelenségnek.
2. A grafikon számértékei összevethetők a forrásadatokkal, vagy egyértelműen sematikusak.
3. Az ábrát megnyitva ellenőrizd az olvashatóságot, levágást és átfedést; lehetőleg a végső oldalnézetben is.
4. A publikált oldalon az ábra ténylegesen betöltődik, az alternatív szöveg és attribúció megmaradt.
5. Ha csak a mentett HTML-ben látható a kép URL-je, akkor csak a mentés igazolt, nem a renderelés. A renderelési hibát javítsd, vagy jelöld, hogy nem ellenőrizhető.

A sikertelen feltöltés, üres képhely vagy kitalált kép-URL nem kész ábra. Ha az ábra a megértéshez nélkülözhetetlen, a szócikk nem tekinthető teljesnek, amíg a hiány nincs megoldva.

## Források

[W3C WAI Images Tutorial](https://www.w3.org/WAI/tutorials/images/) és [Complex Images](https://www.w3.org/WAI/tutorials/images/complex/) (V1); [IES/WWC útmutató](https://ies.ed.gov/ncee/WWC/PracticeGuide/1) (E2); [Paas, Sweller (2020)](https://doi.org/10.1177/0963721420922183) (E4); [Creative Commons attribúció](https://creativecommons.org/reusing-cc-licensed-content/) (L1). A determinisztikus ábrakészítési és publikációs kapu saját LWiki-szabály.
