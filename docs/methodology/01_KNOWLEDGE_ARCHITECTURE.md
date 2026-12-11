# 01 – Tudásarchitektúra és lefedettség

Verzió: 1.0 | Hatókör: minden tudásterület

## Cél

A tudásbázis legyen egyszerre közvetlenül kereshető szaklexikon és végigjárható tanulási rendszer. A hierarchia navigációra, a fogalmi gráf jelentésbeli összefüggésekre, a tanulási útvonal előfeltételek szerinti haladásra szolgál. Egyik sem helyettesíti a másikat.

## 1. Hatókör meghatározása

Új témánál először a témaspecifikus profilban rögzíteni KELL a célközönséget, feltételezett előismeretet, mérhető tanulási végcélokat, a témán belüli és kívüli területeket, valamint a szükséges alapműveket. Ha a kérés csak részterületre vonatkozik, ne bővítsd indokolatlanul teljes diszciplínára. A „teljes körű” mindig a deklarált hatókörre vonatkozik.

A lefedettséget legalább két nézőpontból ellenőrizd: elismert tankönyvek vagy tantervek fogalmi szerkezete, valamint a célfeladatok elvégzéséhez szükséges ismeretek. A tartalomjegyzékekből nem szabad automatikusan kész tudásbázist generálni: egyeztesd az átfedéseket, előfeltételeket, eltérő elnevezéseket és modern alkalmazási korlátokat.

## 2. Tartalmi rétegek

| Réteg | Feladata | Kötelező navigáció |
|---|---|---|
| Témakezdőlap | Hatókör, célok, kezdési lehetőség | Tárgymutató, tanulási útvonal, témacsoportok |
| Témacsoport-áttekintő | A csoport fogalmainak szerepe és viszonya | Alapfogalmak, fő szócikkek, továbblépés |
| Fogalmi szócikk (reference) | Egy kanonikus fogalom pontos leírása | Előfeltételek és kapcsolódó szócikkek |
| Magyarázat (explanation) | Miért, hogyan, összefüggések | Fogalmi szócikkek, alternatívák |
| Vezetett tananyag (tutorial) | Ismeret vagy készség elsajátítása | Előfeltétel, lépések, ellenőrzés |
| Feladatmegoldási útmutató (how-to) | Konkrét cél elérése | Körülmények, előfeltétel, eredmény |
| Gyakorlat, teszt, projekt | Felidézés, alkalmazás, átviteli képesség | Tanulási cél, megoldás és szükséges tudás |

A Diátaxis-típusok a dokumentum rendeltetését jelzik. A wiki fogalmi szócikkében rövid szemléltető magyarázat vagy példa helyénvaló; hosszú tutorialt és önálló alkalmazási útmutatót külön oldalra kell tenni, ha az az eredeti célon túlterjeszkedik. Egy oldalt nem kell pusztán a kategóriák miatt mesterségesen négy részre bontani.

## 3. Fogalmi felbontás

Egy szócikk témája egy egyértelmű, önállóan definiálható és hivatkozható fogalom legyen. Önálló szócikket indokol, ha a fogalom külön néven használatos, más fogalmak előfeltétele, saját módszerrel vagy képlettel rendelkezik, vagy önálló tanulási célként értelmezhető. Szinonima ugyanarra az oldalra mutasson; eltérő jelentések kapjanak elkülönített címet. Áttekintő oldalon több fogalom röviden bemutatható, de az áttekintés nem helyettesíti az önálló szócikket.

Példa: az aktivációs függvény áttekintése és a ReLU, sigmoid, tanh önálló fogalmai eltérő szintet képviselnek. A közös definíciót ne másold teljes terjedelmében mindegyik oldalra. A cím legyen természetes magyar megnevezés, szükség szerint az elterjedt angol névvel vagy rövidítéssel; a kereshető alternatív neveket az első bekezdésben rögzítsd.

## 4. Szócikkjegyzék mint lefedettségi alap

A jegyzék tartalmazza a kanonikus fogalom nevét, típusát, fő témacsoportját, szükséges előfeltételeit és a létrejött oldal azonosítóját/hivatkozását. A cél a navigáció és a hiányok felismerése; nem kell külön állapotmező vagy pontszám. A nem létező oldal címét ne tüntesd fel kész szócikként, és ne képezz kitalált URL-t.

Minden új szócikket vissza kell vezetni a tematikus indexbe. Egy fogalomnak csak egy kanonikus oldala legyen, akkor is, ha több témacsoport tárgyalja. A több témához tartozást hivatkozással és szükség esetén címkével kezeld, ne másolással.

## 5. Tanulási útvonal és függőségek

A [04_LEARNING_METHODOLOGY.md](04_LEARNING_METHODOLOGY.md) szerint határozd meg a célokat és gyakorlási pontokat. A [08_KNOWLEDGE_GRAPH.md](08_KNOWLEDGE_GRAPH.md) szerint különítsd el az előfeltétel-, a rész–egész és az egyéb fogalmi kapcsolatok típusait. A kötelező előfeltételek körmentes sorrendjét ellenőrizd. Választható elágazások megengedettek; ne kényszeríts mindenkit lineáris olvasásra.

A kezdőlapról háromféle hozzáférést biztosíts: tanulási útvonal, tematikus böngészés és fogalomkeresés/tárgymutató. Haladó olvasó ugrással megkereshessen egy képletet anélkül, hogy végigolvasná a tananyagot.

## 6. Lefedettség ellenőrzése

- Minden deklarált tanulási célhoz létezik olvasható tananyag és az alkalmazást ellenőrző feladat.
- Minden releváns, önálló fogalomnak tényleges oldala van; az összevont oldalakat szét kell bontani, ha önálló hivatkozás szükséges.
- Nincs hiányzó kötelező előfeltétel vagy elérhetetlen szócikk.
- A feladatok és projektek nem igényelnek hallgatólagosan még nem tanított ismeretet.
- A tematikus index nem számolja a tervezett elemeket elkészültként.

Lényeges hiány esetén ne nevezd a tudásbázist teljes körűnek. Lásd [09_SELF_VALIDATION.md](09_SELF_VALIDATION.md).

## Módszertani források

[Diátaxis: Applying](https://www.diataxis.fr/application/) (D1); [Wikipedia: Article titles](https://en.wikipedia.org/wiki/Wikipedia:Article_titles) (W5); [Google Technical Writing: Documents](https://developers.google.com/tech-writing/one/documents) (T1). A fogalmi gráf és lefedettségi kapu LWiki-kiegészítés.
