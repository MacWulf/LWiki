# LWiki

Az LWiki személyes tudástár és tanulási műhely. A privát Sites kiadásban tudástárat hozhatsz létre, jóváhagyhatod a tervét, majd kereshető és verziózott szócikkekben olvashatod az eredményt. Az olvasó a [design handoff](docs/design/LWiki-v1-design-handoff-v1.1.html) alapján készült.

[Privát LWiki](https://lwiki.cosmicgiant128.chatgpt.site/)

## AI csatlakoztatása

A Sites futtatja a felületet, a D1/R2 tárolást és a feladatkezelést. A privát Site szolgáltatáskapcsolatával indított eszköz a háttérben veszi át a feladatot, a gyakorlás és a beszélgetés a megnyitott lapon marad. A Luna az adott eszközön futó adapteren át, a felhasználó meglévő ChatGPT-előfizetésével hívható. A tisztán hosztolt AI-út az alkalmazáshoz elérhető OpenAI-jogosultságot igényel.

1. Telepítsd a Node.js 22.12 vagy újabb verzióját és a Git klienst. Klónozd a repót, és válts a `develop` ágra.
2. Az első indítás előtt futtasd a `node device/bootstrap.mjs` parancsot. Ez az OpenAI hozzárögzített SIWC DevKitjét készíti elő.
3. Futtasd a `node device/start.mjs https://lwiki.cosmicgiant128.chatgpt.site` parancsot. Nyisd meg az adapter által jelzett helyi bejelentkezési lapot, majd lépj be a ChatGPT-fiókoddal.
4. Az LWiki felületén válaszd a **Beállítások → Csatlakoztatás** műveletet, és add meg az adapter párosítási kódját. Ha a böngésző engedélyt kér a helyi eszközkapcsolathoz, engedélyezd az LWiki oldalának.
5. Új tudástárnál futtasd és hagyd jóvá a tervet. A **Generálás** nézetben indítsd el a feldolgozást. A kész szócikkek azonnal olvashatók.

Az **Asszisztens** panelen a **Küldés** vagy az **Enter** elindítja a kérést. Ha a böngészőlap még nincs
csatlakoztatva, az LWiki elmenti az üzenetet, és a jobb oldali panelről elérhető párosítás után automatikusan folytatja. A várakozó vagy sikertelen
üzenetnél az állapot és az indítás vagy újrapróbálás is látszik.

A Sites háttérkapcsolatot a privát Site üzemeltetője indításkor állítja be a LWIKI_SITES_ACCESS
környezeti változóval vagy a --sites-stdin kapcsolóval. A szolgáltatás-hozzáférést csak a megfelelő
privát Sites-cím kapja meg. A böngésző kizárólag az eszköz párosítási kódját használja. Az adapter
ChatGPT-jogosultsága helyben marad, és az AI-kérést mindig a csatlakoztatott eszköz végzi.

A helyi adapter a ChatGPT-hozzáférést az éppen futó folyamat memóriájában tartja. Az adapter bezárásakor a megújító hozzáférést visszavonja. Az LWiki a várakozó feladatokat a Sites-on tárolja. Az adapter leállása vagy az ablak bezárása után az időkorlátot elért feladat újra foglalható. Az olvasás, a keresés, a könyvjelző és az import adapter nélkül is elérhető.

## Fejlesztés

```sh
npm ci
npm run build
npm test
npm run dev
```

A helyi előnézet saját D1- és R2-adatbázist használ. A Sites-kibocsátáshoz a Worker-csomag és a `drizzle/` migrációk szükségesek. Az eredményeket és a fennmaradó próbákat a [mérési jegyzőkönyv](docs/architecture/feasibility-evidence.md) és az [LWIK-48 jegy](https://wolfprojects.atlassian.net/browse/LWIK-48) követi.
