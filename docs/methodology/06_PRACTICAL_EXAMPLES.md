# 06 – Kidolgozott példák, kód és reprodukálható kísérletek

Verzió: 1.1 | Módosítás: 2026-12-10 | Hatókör: szemléltető és kidolgozott példák minden tudományterületen; számpéldák, algoritmusok, laborok, programozási útmutatók

## 1. Mikor szükséges példa?

A példa KELL, ha a fogalom alkalmazása számítással, eljárással, döntéssel, eszközhasználattal vagy implementációval jár, és a tanulási cél az önálló alkalmazás. Egyszerű terminológiai szócikkhez elég lehet rövid konkrét példa. A hosszú, több fogalmat integráló kísérlet külön tutorial vagy projekt legyen.

### 1.1. Követhető példa minden témához

A [13](13_READER_EXPERIENCE.md) szerinti magyarázati cél alapján válaszd meg a példa típusát: hétköznapi helyzet, valós dokumentált eset, gondolatkísérlet, összehasonlítás, megfigyelés, számítás, eljárás vagy szakmai alkalmazás. Az első példa legyen az adott célközönség számára egyszerűbb, mint a bemutatott fogalom. Ne igényeljen a tárgytól független új szakterületi tudást; ha mégis szükséges háttér, add meg. A példa ne csak illusztrálja a megnevezést: mutassa meg a lényegi kapcsolatot és vezessen vissza a fogalomhoz.

A megértéshez szükséges elemeket a tárgy szerint alkalmazd, nem külön kötelező fejezetekként: (1) helyzet és kérdés; (2) szereplők, tárgyak, bemenetek vagy feltételek jelentése; (3) a döntő megfigyelés, érvelés, művelet vagy esemény; (4) köztes gondolati lépések indoklása; (5) eredmény és jelentése; (6) átvezetés a szakmai fogalomhoz és az általánosítás határa. Nem szükséges számérték, képlet, kód vagy kísérlet olyan témához, amelyet ezek nem tesznek érthetőbbé. A szemléltető hipotetikus esetet, a valós dokumentált eseményt és az empirikus mérést különböztesd meg. A tudományterületi bizonyítási követelményeket a [02](02_RESEARCH_AND_SOURCES.md) szerint tartsd meg.

Ha a tanulási cél indokolja, előbb adj teljesen kidolgozott egyszerű példát, majd a szakmai összetettséget fokozatosan növeld. A helyzethez ne adj dekoratív cselekményt vagy felesleges adatokat. Egy szemléltető példa is elegendő lehet; többféle példa akkor szükséges, ha másként nem derül ki az általánosítható elv vagy az alkalmazási határ. Ellenpéldát akkor adj, ha a fogalmat valószínűleg félre lehet érteni.

Saját, nem matematikai minta: két eltérő korabeli beszámoló ugyanarról az eseményről nem teszi automatikusan egyik szerzőt hazuggá. Először a megfigyelési helyzetet és az információ forrását vizsgáljuk, utána a beszámolók függetlenségét és a lehetséges megerősítést. Az esetből a forráskritika szerepe érthető meg. Ez hipotetikus eset, nem történeti bizonyíték; valós eseménynél ellenőrzött források szükségesek.

## 2. Kidolgozott számpélda

Minden érdemi számpélda tartalmazza a feladatot, a bemeneteket mértékegységgel és feltételekkel, a kiválasztott módszert és annak indokát, a lépésenkénti műveleteket, köztes eredményeket, végeredményt és annak értelmezését. A számolás előtt legyen világos, mit jelentenek a számok és jelölések, és mit szeretnénk megtudni. Ne ugorj át olyan algebrai vagy értelmezési lépést, amely az adott szinten a megértéshez szükséges vagy a tanulási cél része. A megoldás mellett mutass rá a gyakori hibára és a tartománykorlátra, ha ezek lényegesek.

Például egy 3 bemenetű és 2 kimenetű, bias-t használó dense réteg 3×2=6 súlyt és 2 bias-t tartalmaz; összesen 8 tanulható paramétert. FP32 nyers paramétermemória 8×4=32 bájt. Ez nem a modellfájl vagy teljes futtatási memória. A példa az adott fogalom feltételeit és az eredmény korlátját is megtanítja.

A számolást független módszerrel, kalkulációval, teszttel vagy visszahelyettesítéssel ellenőrizd. Ne kerekíts köztes lépésben, ha torzítaná az eredményt. Különböztesd meg az egzakt és közelítő értéket.

## 3. Programozási példa

Az algoritmus tanulásánál a minimális, átlátható implementáció legyen az első; ipari használathoz a bevált könyvtárat részesítsd előnyben. Két implementáció csak akkor kell, ha eltérő tudást tanítanak (például kézi backpropagation a megértéshez, automatikus differenciálás a gyakorlatban). Ne írj újra létező könyvtárat termelési célra kizárólag a demonstráció kedvéért.

A futtatható példa kötelező elemei:

- Pontos cél, környezet (nyelv, szükséges csomagok és ellenőrzött verziók), bemenet és függőségek.
- Teljes minimális kód vagy a szükséges fájlok, importok, végrehajtási parancs, letöltési hely és jogosultságok.
- Érthető változónevek, az elméleti jelölésekhez illeszkedő magyarázat; kódkomment a miértről, nem a nyilvánvaló szintaxis ismétlése.
- Elvárt kimenet és elfogadási feltétel; numerikus tolerancia ott, ahol a bitazonosság nem követelmény.
- Tipikus hibák, például helytelen shape, típus, bemeneti tartomány vagy verzióeltérés, és diagnosztika.

A pszeudokódot nevezzük pszeudokódnak. Ne nevezz futtathatónak egy hiányos részletet. TILOS kitalált futási naplót, mérési eredményt vagy „PASS” állapotot közölni. Ha nincs megfelelő futtatási környezet, jelöld, hogy a kód nem futott le, és adj reprodukálható ellenőrzési eljárást; a kötelező teszt ettől még nem teljesült.

## 4. Kísérleti protokoll

Egy kísérlet tartalmazza a kutatási/technikai kérdést, hipotézist, baseline-t, változókat és kontrollokat, adatforrást és licencet, splitet, környezetet, seedet, konfigurációt, futtatási parancsot, mérőszámokat, nyers eredményeket és interpretációt. Változtass egyszerre egy tényezőt, ha a hatás elkülönítése a cél; kölcsönhatás esetén tervezett többtényezős vizsgálat szükséges. Zajos kísérletben több független futtatást használj, és közöld a változékonyságot.

A reprodukálható eredmény nem feltétlenül bitazonos. Rögzítsd az eltérést okozó hardver- vagy szoftverfeltételeket. Tanulási kísérletben a tesztadat elkülönítése, a preprocessing és a mérési metrika konzisztenciája kötelező, ha ezek relevánsak. Az egyszerűbb baseline kihagyása nem indokolt pusztán azért, mert a neurális modell a tananyag témája.

## 5. Pedagógiai fokozatosság

Kezdő feladat: teljes kidolgozás. Következő: a megoldás egy részét az olvasó pótolja. Utolsó: új bemenettel, eltérő feltétellel önálló alkalmazás. A haladó projektben az olvasó indokolja a módszert és értékelje a korlátot is. A megoldásokat a [07](07_KNOWLEDGE_ASSESSMENT.md) szerint különítsd el.

## 6. Ellenőrzés

Minden példa esetében ellenőrizd a [13](13_READER_EXPERIENCE.md) szerinti követhetőséget: a helyzet, a fogalmi megfeleltetés, a lépések és az eredmény értelmezése a célolvasó számára elérhető-e a szócikkben. Egy numerikusan helyes, de érthetetlen számpélda nem teljesíti a követelményt. Egy jól elmesélt, de alá nem támasztott valós eset sem teljesíti a forráskövetelményt.

A számpéldát számold újra; a kódot a dokumentált környezetben futtasd, a kimenetet és határesetet vizsgáld. Ellenőrizd, hogy a példa ugyanazt a módszert demonstrálja-e, mint a szócikk, és minden fájl elérhető-e. A szimulált/szemléltető eredményt egyértelműen különítsd el a mért eredménytől. Ha a költséges vagy hardverfüggő kísérlet nem hajtható végre, közöld a határt, ne helyettesítsd más környezetből kitalált eredménnyel.

## Források

[Diátaxis Tutorials](https://diataxis.fr/tutorials/) és [How-to guides](https://diataxis.fr/how-to-guides/) (D2); [IES/WWC útmutató](https://ies.ed.gov/ncee/WWC/PracticeGuide/1) (E2); [Sweller és mtsai. (2019)](https://doi.org/10.1007/s10648-019-09465-5) (E3); [Google Technical Writing](https://developers.google.com/tech-writing) (T1). A futtatási bizonyíték és kísérleti protokoll LWiki-specifikus követelmény.
