# 12 – Confluence Cloud implementáció

Verzió: 1.0 | Hatókör: Confluence-ban tárolt LWiki-tudástár

## 1. Platform és tartalmi modell

A Confluence a tudástár publikációs felülete; a szakmai és pedagógiai szabályok platformfüggetlenek. A tudományterületnek legyen azonosított space-e és gyökéroldala. A tényleges célhelyet a témaspecifikus profilból vagy a felhasználó megadott URL-jéből azonosítsd. Ne hozz létre új space-t vagy új gyökéroldalt, ha a meglévő használható. A wiki szócikkeihez klasszikus, publikált oldalt használj, ha a platform és a kérés ezt támogatja.

Ajánlott hierarchia: space kezdőlap → témagyökér → tematikus áttekintő → fogalmi szócikkek; tutorialok, how-to-k, gyakorlatok és megoldások a témához illeszkedő ágon. A tematikus index tartalmazza a tényleges oldalhivatkozásokat. Használható gyermekoldal- vagy tartalomjegyzék-makró, ha a kliens támogatja, de a megjelenését ellenőrizni kell. Az oldalfa nem helyettesíti a szövegközi fogalmi gráfot.

## 2. Végrehajtás előtti ellenőrzés

- Azonosítsd a megfelelő fiókot, site-ot, space-t, parent oldalt és jogosultságot; ne következtess pusztán egy hasonló névből.
- Olvasd el a space és a csatlakoztatott eszköz tényleges szerkesztési útmutatóját, ha elérhető vagy az eszköz megköveteli. A Confluence Cloud felülete, API-ja és csatlakozói eltérő formátumokat és képességeket támogathatnak.
- Keresd meg a meglévő oldalt címmel és szinonimával. Frissítéshez olvasd be a teljes aktuális tartalmat, a formátumot és az eszköz által igényelt verzió/snapshot információt.
- Ne feltételezz elérhető műveletet, jogosultságot, makrót vagy feltöltési lehetőséget. A tényleges eszközsémát alkalmazd.

## 3. Létrehozás és szerkesztés

A cím egyedi, természetes és kereshető legyen a space-en belül. Címsorok szintjei hierarchikusan kövessék egymást; a page title-t nem kell H1-ként ismételni. Használj valódi fejléceket, táblázatot, listát és kódblokkot, a formázás ne puszta szövegjelölésekből álljon. A matematikai jelölést olyan formátumban add meg, amelyet az adott Confluence-felület ténylegesen megjelenít. Ha nincs támogatott képletrenderer, olvasható, egyértelmű lineáris jelölést és indokolt képletábrát használj. Ne illessz be nem támogatott nyers HTML-, XML-, Markdown- vagy makrószintaxist ellenőrzés nélkül.

Módosításkor őrizd meg az érintetlen tartalmat és rich content elemeket. Lehetőség szerint granuláris szerkesztést alkalmazz; teljes törzs cseréjénél előbb olvasd be az aktuális formátumot. Verzióütközés esetén újraolvasás, változtatás újraalkalmazása, nem vak ismétlés. A meglévő oldal-ID-t őrizd meg, és érdemi módosításnál adj rövid verziómegjegyzést, ha az eszköz támogatja.

## 4. Belső linkek és index

A tényleges létrehozási vagy olvasási válaszból származó oldalazonosítót és URL-t használd. Ne állíts össze kitalált azonosítóval linket. A platform natív linkformátuma előnyben; a megjelenített horgonyszöveg legyen a fogalom neve. Fejezethivatkozásnál ellenőrizd, hogy a célhorgony ténylegesen elérhető. Új oldalak ID-it gyűjtsd a visszalinkeléshez és az index frissítéséhez. Az index teljes egyezését a tényleges publikált oldalakkal ellenőrizd. A keresőindex frissülése késhet; bizonytalan esetben közvetlenül olvasd vissza az oldal-ID-t.

## 5. Ábrák, mellékletek és kód

Elsődlegesen jogszerű, tartósan elérhető mellékletet használj. Saját PNG/SVG vagy dokumentált diagram esetén ellenőrizd a platform által támogatott formátumot és a feltöltési jogosultságot. Hozzáférhető alternatív szöveg, képaláírás, licenc és forrás szükséges a [05](05_VISUALIZATION.md) alapján. Külső kép beágyazásakor ellenőrizd, hogy valóban betöltődik, és a licenc megengedi a használatot; a külső kép URL mentése nem egyenértékű saját melléklet feltöltésével. Ha az eszköz csak feltöltési parancsot vagy ideiglenes URL-t ad, a tényleges feltöltést és beillesztést külön végre kell hajtani. Ha nincs erre képes környezet, jelöld a korlátot; ne állítsd, hogy a kép a Confluence-oldalon látható.

Futtatható kódpéldánál legyen elérhető a teljes kód, függőség, futtatási parancs és elvárt kimenet. A hosszú, több fájlos példát csatolt artefaktban vagy stabil forrásrepo-hivatkozással add meg. A kódblokk ne legyen képként beillesztve. A fájlnevek legyenek egyediek és beszédesek; az azonos nevű melléklet frissítésekor ellenőrizd a verzióviselkedést.

## 6. Publikálás és ellenőrzés

1. Ellenőrizd a művelet tényleges sikerét, célhelyet, visszaadott oldalcímet, azonosítót és verziót.
2. Olvasd vissza a publikált változatot, ne csak a draftot. Vizsgáld meg a törzs tartalmát, fejezeteket, hivatkozásokat, ábrákat, mellékleteket és makrókat. A mentés sikerét csak a visszaolvasás igazolja az elvárt tartalomra nézve.
3. Ellenőrizd a linkcélokat, jogosultságot és az index elérhetőségét. Ha csak az ID-k létezése igazolt, ezt így közöld.
4. Vizuálisan ellenőrizd a kritikus megjelenést: matematikai képlet, ábra, táblázat, makró, hosszú kódblokk. Ha nem áll rendelkezésre böngésző vagy renderelt kép, a vizuális ellenőrzés nem teljesült.
5. Kötegelt művelet után a létrejött oldalak és módosítások listáját vesd össze a feladattal. Részleges hiba esetén ne állíts teljes sikert; a sikertelen elemeket javítsd, ha lehetséges.

A jelen fájl nem specifikál örök érvényű API-paramétereket. Az aktuális eszköz dokumentációja a technikai szerződés. Ismeretlen vagy nem támogatott műveletet ne találj ki.

## Források

Atlassian Cloud: [Organize your space](https://support.atlassian.com/confluence-cloud/docs/organize-your-space/), [Customize your space overview](https://support.atlassian.com/confluence-cloud/docs/set-up-your-space-homepage/) (C1); [Insert links and anchors](https://support.atlassian.com/confluence-cloud/docs/insert-links-and-anchors/), [Upload a file](https://support.atlassian.com/confluence-cloud/docs/upload-a-file/), [Display files and images](https://support.atlassian.com/confluence-cloud/docs/display-files-and-images/) (C2). A visszaolvasási, eszközfüggőségi és gráfintegrációs követelmények LWiki-specifikusak.
