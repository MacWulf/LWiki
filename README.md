# LWiki

Az LWiki személyes tudástár és tanulási műhely. A privát Sites kiadásban tudástárat hozhatsz létre, jóváhagyhatod a tervét, majd kereshető és verziózott szócikkekben olvashatod az eredményt. Az olvasó a [design handoff](docs/design/LWiki-v1-design-handoff-v1.1.html) alapján készült.

A tudástár **Asszisztens** nézetében a **Változtatás megtervezése** gombbal kérhetsz új szócikkeket és célzott módosításokat. Meglévő válasz alatt a **Változtatási terv készítése ebből** gombbal indulhatsz. A terv megmutatja a változtatásokat, a jóváhagyás után pedig a **Generálás** nézetben követheted őket. A módosított szócikkek korábbi verziói elérhetők maradnak.

[Privát LWiki](https://lwiki.cosmicgiant128.chatgpt.site/)

## Helyi LWiki Windows alatt

Indítsd el az `LWiki-Inditas.cmd` fájlt a projekt gyökeréből. Az indító a teljes LWiki könyvtárat nyitja meg a `http://127.0.0.1:5524/` címen. Ha a böngésző nem nyílik meg, nyisd meg a parancsablakban kiírt címet a Windows-böngésződben. Hagyd futva az indítót a használat idejére.

Nyiss meg egy tudástárat, és indítsd el az AI-műveletet. A felület bejelentkezést kér a ChatGPT-fiókoddal, majd visszatér az eredeti tudástárhoz és folytatja a várt műveletet. A helyi D1- és R2-adatok a gépen megmaradnak a következő indításhoz. A helyi és a privát Sites kiadás között a tudástár az export/import funkcióval vihető át.

## AI csatlakoztatása a privát Sites kiadásban

A Sites futtatja a felületet, a D1/R2 tárolást és a feladatkezelést. A privát Site szolgáltatáskapcsolatával indított eszköz a háttérben veszi át a feladatot, a gyakorlás és a beszélgetés a megnyitott lapon marad. A Luna az adott eszközön futó adapteren át, a felhasználó meglévő ChatGPT-előfizetésével hívható. A tisztán hosztolt AI-út az alkalmazáshoz elérhető OpenAI-jogosultságot igényel.

1. Windows alatt indítsd el az **Inditas.cmd** fájlt az üzemeltető által beállított AI-eszköz mappájából. Az első indítás Node.js 22.12 vagy újabb verziót és Git klienst igényel.
2. Az indító megnyitja a ChatGPT-bejelentkezést előkészítő lapot az alapértelmezett böngészőben. Az LWiki-t ugyanebben a böngészőprofilban használd. Jelentkezz be a saját ChatGPT-fiókoddal. Ezután az eszköz automatikusan csatlakozik. Ha a Windows nem nyitja meg a böngészőt, az indítóablakban megjelenő címet nyisd meg az LWiki böngészőprofiljában.
3. Az **Asszisztens** panelen a **Küldés** vagy az **Enter** elindítja a kérést. Ha az eszköz még nem fut, a felület az olvasóban jelzi a teendőt és megőrzi a kérést. Sikeres csatlakozáskor a mentett kérés magától folytatódik ugyanabban az olvasólapban.
4. Új tudástárnál futtasd és hagyd jóvá a tervet. A **Generálás** nézetben indítsd el a feldolgozást.

A telepített eszköz első beállításakor az üzemeltető a start-ai.ps1 szkript StoreSiteAccess kapcsolójával adhatja meg a Sites hozzáférést. A szkript az adott Windows-felhasználó által védett helyi állományba menti. Kézi indításnál a LWIKI_SITES_ACCESS vagy a --sites-stdin is használható. A ChatGPT-fiók hozzáférése elkülönül a Sites beállításától és futtatás közben az eszköz memóriájában marad. A böngésző 30 napig megjegyzi a csatlakoztatott eszközt.

A helyi adapter a ChatGPT-hozzáférést az éppen futó folyamat memóriájában tartja. Az adapter bezárásakor a megújító hozzáférést visszavonja. Az LWiki a várakozó feladatokat a Sites-on tárolja. Az adapter leállása vagy az ablak bezárása után az időkorlátot elért feladat újra foglalható. Az olvasás, a keresés, a könyvjelző és az import adapter nélkül is elérhető.

## Fejlesztés

```sh
npm ci
npm run build
npm test
npm run dev
```

A helyi előnézet saját D1- és R2-adatbázist használ. A Sites-kibocsátáshoz a Worker-csomag és a `drizzle/` migrációk szükségesek. Az eredményeket és a fennmaradó próbákat a [mérési jegyzőkönyv](docs/architecture/feasibility-evidence.md) és az [LWIK-48 jegy](https://wolfprojects.atlassian.net/browse/LWIK-48) követi.
