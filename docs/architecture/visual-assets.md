# LWIK-66 vizuális tartalom és elfogadás

Audit 2026-12-17. [Jira](https://wolfprojects.atlassian.net/browse/LWIK-66) · [PR #1](https://github.com/MacWulf/LWiki/pull/1)

A meglévő szócikkgenerálást, D1/R2 réteget, Markdown-szűrőt és RO-Crate dokumentumformátumot használja. Az eredet és a stabil SHA-256 assetazonosító külön tulajdonság a szócikkhez tartozó alt szövegtől, captiontől és fejezetindextől. Az R2-index tulajdonoshoz kötött. A revízió hordozható snapshotja védi a korábbi tartalmat és az export/import folyamatot. A HTML- és Markdown-export hordozható olvasói export. A teljes verziótörténetet és ábrametaadatokat a RO-Crate export őrzi meg.

A forrásbeszerzés adapterei a Wikimedia Commons és a The Met Open Access. Idézett forrásrekord vagy szűk tárgykeresés, rögzített HTTPS végpont, elutasított átirányítás, méret- és időkorlát, szerző, átdolgozást megengedő licenc vagy közkincsjelzés, a fejezet és a forrásmetaadat tárgyegyezése, majd saját tárolás. PNG-nél az alkalmazás ellenőrzi a méreteket, chunkok hosszát és CRC-jét, JPEG-nél a fejléc, a képkocka, a képadat kezdete és a lezárás jelenlétét. A renderelési próba ténylegesen dekódolja a képeket. A tárgyegyezés előszűrés. Egy idézett adathalmaz forrása visszakereshető, a számok és egy külső ábra minden részletének szakmai egyezéséhez külön ellenőrzés szükséges.

A determinisztikus ábrák megőrzik a képletazonosítót, tartományt, pontokat, tengelyfeliratokat, gráféleket és a renderer verzióját. A hibrid ábra jogtisztán módosítható alapképhez programozott, számozott jelölést és szöveges megfeleltetést ad. A generatív adapter illusztratív rasztert és független ellenőrzést követel meg. Az LWiki jelenlegi konfigurációjában nincs bekötve. A ChatGPT Plusban a ChatGPT felületén elérhető képkészítés. A ténylegesen használt helyi Sign in with ChatGPT útvonal dokumentációja tiltja a Responses API képgeneráló eszközét, az általános Image API külön API-számlázás alá esik. Az LWiki hosztolt hozzáférési kérelme továbbra is nyitott. [SIWC technikai korlátok](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations) · [Plus és API-számlázás](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus) · [LWIK-16](https://wolfprojects.atlassian.net/browse/LWIK-16)

| Jira | Állapot | Bizonyíték és fennmaradó feltétel |
|---|---|---|
| AC1 | PASS | Worker/API regresszióban új és célzottan módosított szócikk automatikus ábrája. Élő előfizetéses Luna-generálás, mentés és ReLU-ábra megnyitása desktop és mobil Chromiumban. |
| AC2 | PASS | Azonos kérés újrafelhasználása hálózati hívás nélkül, determinisztikus specifikációegyezés, tulajdonosonkénti R2-elkülönítés, stabil assetazonosító a RO-Crate körben. |
| AC3 | BLOCKED | PASS a valós Commons és The Met forráskeresésre és letöltésre, attribúcióra, jogi előszűrésre, eltérő tárgy, tiltott host vagy licenc, sérült fájl és hálózati hiba elutasítására. Általános, független szakmai képértékelés és automatikus egyezésvizsgálat minden típusra nyitott. |
| AC4 | PASS | ReLU: a renderelt töréspont és minden poliline-pont összevetve a max(0,x) képlettel az SVG-koordinátákból. Hálózat: Bemenet → Rejtett csomópont → Kimenet, közvetlen Bemenet → Kimenet él nélkül. Mértékegységes pontdiagram, forrásjelölés és táblázatos adatok. |
| AC5 | PASS | A hibrid ábra az utolsó lépcső. A teszt ellenőrzi a sorrendet, a jogtisztán módosítható alapot, a programozott jelöléseket és a hiány jelzését. Az automatikus generatív kép külön számlázása elvetve, a generatív lépcső kívül esik az elfogadási hatókörön. |
| AC6 | PASS | Helyi Workerd D1/R2, hordozható RO-Crate, azonos assetazonosító és specifikáció. Szócikkmódosítás és revízió-visszaállítás után megmaradó kép. Éles Sites R2 nincs ebben a körben tesztelve. |
| AC7 | BLOCKED | PASS a desktop és mobil Chromium renderre, nagyításra, alt szövegre, aktív SVG elutasítására és a külön élő Luna-képbemenettel értékelt ReLU-ábrára. A minden új ábrára automatikusan alkalmazott szakmai, nyelvi és vizuális ellenőrzés nyitott. |
| AC8 | PASS | Hiányzó kötelező ábra látható, érvénytelen csomag importja expliciten elutasított, az érintetlen fejezet módosításkor megőrzi az ábráját, az önálló szócikkek továbbra is feldolgozhatók. |
| AC9 | PASS | Forrás- és generátorhatár a szócikkgeneráláson kívül, renderer a strukturált vizuális rétegben. A helyi böngészős olvasás új szolgáltatás nélkül működik. |

| Kiadási kapu | Állapot | Bizonyíték |
|---|---|---|
| Build és regresszió | PASS | Node 24, Miniflare 5, build, 23 sikeres próba élő külső forrásokkal, 0 audit-találat. Chromium desktop és mobil, korábbi D1-adatbázis megnyitása, R2 újranyitás utáni megőrzés. |
| Helyi Workerd és böngésző, élő külső HTTP | PASS | Chromium hat ábrát dekódolt. Commons PNG 400 × 400, The Met JPEG 599 × 477. 390 px-es mobilnézetben a nagyított ábra 720 px széles, vízszintesen görgethető. |
| Élő Luna, az ellenőrzött ág kódjával | PASS | Helyi Workerd, SIWC és gpt-6-luna. Az élő válasz 25 ellenőrizhető kutatási URL-t szolgáltatott, a szócikk mentése és a két nézet renderelése sikeres volt. A renderelt ábrát egy külön képbemenetes hívás ellenőrizte. A forrás nélküli válaszhoz hozzáadott külön kutatási út helyi regresszióban PASS, élőben a sikeres futásban nem aktiválódott. |
| Éles Sites telepítés | NOT RUN | A változás a feature ágon, a merge előtti ellenőrzéshez készült. |

## Reprodukció

Futtasd a projekt gyökeréből. Az élő próbák a Wikimedia és a The Met nyilvános végpontjait hívják.

~~~
npm ci
npm run build
npm test
~~~

PowerShellből az élő forrásteszt és az opcionális böngészős próba:

~~~powershell
$env:LWIKI_LIVE_VISUALS='1'
npm test
npm install --no-save --package-lock=false playwright-core
npx playwright-core install chromium --only-shell
node test/manual/visual-browser.mjs
~~~

A böngészős próba képei a helyi .wrangler/visual-evidence mappába kerülnek. A tesztadatok között egy számított függvénygrafikon, egy hálózati ábra, egy pontdiagram, két élő külső kép és egy számozott hibrid kép szerepel.

## Hibajegyek

- [LWIK-67](https://wolfprojects.atlassian.net/browse/LWIK-67) – képméret, PNG-validáció, forrásmetaadat, élő elfogadás és irreleváns kép elutasítása.
- [LWIK-68](https://wolfprojects.atlassian.net/browse/LWIK-68) – szerkesztési, visszaállítási és crate roundtrip regresszió.
- [LWIK-69](https://wolfprojects.atlassian.net/browse/LWIK-69) – matematikai és gráfassertionök, Chromium nagyítás és fókusz.
- [LWIK-70](https://wolfprojects.atlassian.net/browse/LWIK-70) – Workerd TypeError az eredeti redirect beállítással. Javítás után valós Commons és The Met képletöltés a Worker normál szócikkfolyamatában.

- [LWIK-72](https://wolfprojects.atlassian.net/browse/LWIK-72) - üres élő kutatási hivatkozások, forrásmetadatok feldolgozása és elkülönített kutatási fallback.
