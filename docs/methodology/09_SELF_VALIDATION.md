# 09 – Kötelező önellenőrzés és befejezési feltételek

Verzió: 1.1 | Módosítás: 2026-12-10 | Hatókör: minden létrehozás, módosítás, publikálás és audit

## Cél és működési elv

Az egyetlen AI-szerkesztő saját munkáját ellenőrzi a vonatkozó referenciák alapján. Nincs külön review-szerepkör, szócikkstátusz-rendszer, jóváhagyási munkafolyamat, minőségi pontszám vagy kötelező auditjelentés szócikkenként. A minőségbiztosítás az elkészítés és a karbantartás része. Az önellenőrzés nem független szakmai lektorálás, és nem bizonyítja önmagában a tanulás eredményességét.

## 1. Az ellenőrzés terjedelme

Minden módosításnál a változás tartalmát, közvetlenül érintett fogalmakat, linkeket, feladatokat, ábrákat és tanulási útvonalakat vizsgáld. Új tudományterületnél vagy nagy bővítésnél a teljes deklarált hatókör, index és előfeltételi gráf is ellenőrzendő. Egyszerű helyesírási javításnál nem szükséges minden érintetlen képletet újra levezetni.

## 2. Befejezési feltételek

| Terület | Konkrét ellenőrzés | Mi számít bizonyítéknak? |
|---|---|---|
| Hatókör és típus | A lap a saját célját teljesíti; nincs duplikáció | Meglévő oldalak keresése, típus és tartalom összevetése |
| Szakmai pontosság | Fogalom, tétel, képlet, algoritmus, számadat helyes | Forráshely, követhető levezetés, független számítás vagy ellenőrző teszt |
| Bizonyíték | A forrás támogatja az állítást; bizonytalanság jelölve | Releváns forrásszakasz tényleges megnyitása |
| Pedagógiai minőség | Előfeltétel elérhető, magyarázat követhető, megfelelő mélység | Tanulási cél és a feladat végigjárása |
| Követhető út és közérthetőség | A [13](13_READER_EXPERIENCE.md) szerinti adaptív magyarázat a célolvasó előismeretétől a vállalt szakmai mélységig folytonos | Külön olvasói szemszögű visszaolvasás; a fogalmi és gondolati ugrások, példák, átmenetek és feltételes tartalmi elemek tényleges ellenőrzése |
| Számpélda | Bemenet, köztes lépések, eredmény és értelmezés egyezik | Újraszámolás, visszahelyettesítés |
| Program | A közölt környezetben a kód fut; elvárt eredmény teljesül | Tényleges futtatás és kimenet, teszt |
| Ábra | Pontos, olvasható, jogszerű, ténylegesen megjelenik | Renderelt ábra/oldal vizsgálata, attribúció |
| Feladat | Megoldható, célhoz illeszkedik, megoldása helyes | Önálló megoldás, esetleges alternatívák ellenőrzése |
| Fogalmi integráció | Szövegközi linkek, kapcsolódó régi oldalak és index rendben | Linkcél és relevancia ellenőrzése, módosítás utáni visszaolvasás |
| Publikálás | A kívánt helyre mentett teljes tartalom elérhető | Publikált verzió visszaolvasása és szükség szerint vizuális megnyitás |
| Lefedettség | A deklarált célokhoz tartalom és feladat tartozik | Cél–szócikk–feladat megfeleltetés, hiányzó előfeltételek vizsgálata |

A feltételek alkalmazhatóságát a szócikktípus és a változás határozza meg. Például egy egyszerű definícióhoz nem kell kódteszt, de a futtathatónak nevezett kódhoz igen. Az ellenőrzés kihagyását nem lehet azzal indokolni, hogy a szerkesztő ugyanaz az AI, amelyik a tartalmat előállította.

### 2.1. A követhető út kötelező ellenőrzése

Új vagy érdemben átdolgozott olvasói tartalomnál KELL alkalmazni a [13](13_READER_EXPERIENCE.md) 9. szakaszának ellenőrzéseit. Az önellenőrzés második menetében ne abból indulj ki, hogy szerzőként már tudod a helyes választ. Járd végig a főszöveget kizárólag a célolvasó deklarált előismereteivel és az addig megmagyarázott információval. Azonosítsd, hol nem tudná az olvasó megérteni az új fogalmat, a mondatok kapcsolatát, a példa helyzetét, egy művelet indokát vagy a következtetést. Vizsgáld külön, hogy a szakmai mélyítés érthetően kapcsolódik-e az intuitív részhez, és az egyszerűsítés megőrzi-e a feltételeket és a bizonytalanságokat.

A példát és az ábrát a hozzájuk tartozó magyarázattal együtt olvasd végig; ne számítsd a puszta meglétüket a megértés bizonyítékának. Az opcionális elemeknél a relevanciát, a feltételesen kötelező elemeknél a kiválasztási feltételt is ellenőrizd. Egy elhagyott, nem alkalmazható fejezet nem hiba; a megértéshez vagy pontossághoz szükséges, de elhagyott tartalom hiba. Nem elegendő egy közérthető bevezetés, ha a szócikk további része követhetetlen. Észlelt elakadásnál javítsd az érintett gondolatmenetet és ellenőrizd újra, nem csak új blokkot illessz be.

A belső saját szavas visszamondás és példavégigjárás szerkesztői hibakeresés, nem igazolt olvasói teljesítmény. Nem kell pontszám, külön szócikkenkénti jelentés vagy tényleges olvasói résztvevő; ha van valós visszajelzés, a konkrét elakadást a [11](11_MAINTENANCE.md) alapján kezeld. Kisebb, helyi javításnál az ellenőrzés az érintett gondolati szakaszra szűkíthető.

## 3. Végrehajtási ciklus

1. Készítsd el vagy módosítsd a szükséges tartalmat.
2. Váltás külön ellenőrzési gondolatmenetre: vizsgáld a tartalmat az elfogadási feltételekkel szemben, ne pusztán ismételd meg a saját állításaidat.
3. A mechanikusan ellenőrizhető lépéseket automatizáld, ha rendelkezésre áll megfelelő eszköz (képletszámítás, tesztfuttatás, URL-/ID-egyezés, duplikáció, előfeltételi ciklus). A szakmai relevancia és pedagógiai megfelelőség külön vizsgálat.
4. Javítsd az észlelt hibát, és ismételd meg az érintett ellenőrzést. A javítás által okozott mellékhatásokat vizsgáld.
5. Publikáld a felhasználó által kért tartalmat. Olvasd vissza a publikált változatot; a mentési válasz önmagában nem elég.
6. Csak azt tekintsd befejezettnek, ami ténylegesen teljesítette a rá vonatkozó feltételeket.

## 4. Blokkolt ellenőrzés

Ha nincs hozzáférés forráshoz, futtatókörnyezethez, jogosultsághoz vagy rendereléshez, először keress biztonságos alternatívát. Például saját, ellenőrizhető ábra licencelt külső kép helyett; kisebb reprodukálható kódpélda; hivatalos forrás másik elérési helye. Ha a követelmény továbbra sem igazolható, közöld konkrétan a hiányt és következményét. A használható részek publikálhatók a kérésnek megfelelően, de a hiányos egységet nem szabad teljes értékűnek nevezni. Ne állítsd, hogy egy teszt, ábra, hivatkozás vagy lektorálás sikeres, ha csak annak elkészítése történt meg.

## 5. Rövid eredményközlés

A felhasználónak az elkészült tartalmat és a ténylegesen ellenőrzött lényeges eredményeket add meg. Számszerű összesítés csak mért adatból: például 12/12 mentett oldal visszaolvasható. A linkcél ellenőrzése nem azonos a böngészőbeli hozzáféréssel; a tudásbázis címlistája nem azonos az oktatási lefedettséggel. Eltérések, nem végrehajtható ellenőrzések és jelentős szerkesztési döntések legyenek láthatók. Külön auditdokumentum csak célzott auditkérés esetén szükséges.

## Források

[Wikipedia: Verifiability](https://en.wikipedia.org/wiki/Wikipedia:Verifiability) (W2); [KCS Reuse is Review](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030/040/020) (K2); [Google Technical Writing: Self-editing](https://developers.google.com/tech-writing/two/editing) (T1). A fenti bizonyíték-alapú, státuszmentes befejezési kapu saját LWiki-alkalmazás.
