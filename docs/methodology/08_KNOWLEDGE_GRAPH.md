# 08 – Fogalmi gráf, előfeltételek és belső hivatkozások

Verzió: 1.0 | Hatókör: szócikkek közötti kapcsolatok

## 1. Kanonikus fogalom és relációk

Egy fogalomnak egy kanonikus azonosítója és oldala legyen. Az azonosító stabil oldal-ID vagy platformfüggetlen kulcs lehet, nem feltétlenül a megjelenített cím. Szinonimákat, eltérő nyelvű neveket és rövidítéseket kereshető módon rögzíts. A dokumentumok hierarchiája navigáció, nem automatikusan előfeltételi kapcsolat.

| Reláció | Jelentés | Példa |
|---|---|---|
| előfeltétele | A → B: A szükséges B megértéséhez | Láncszabály → Backpropagation |
| altípusa | A fogalom B speciális esete | ReLU → Aktivációs függvény |
| része | A B szerkezetének része | Bias → Neuron |
| alkalmazza | A módszer használja B-t | SGD → Gradiens |
| alternatívája | Két módszer összevethető adott célra | MSE ↔ MAE |
| kapcsolódik | Érdemi kapcsolat, amely nem pontosítható más típussal | Kvantálás ↔ Memóriaigény |

Az előfeltétel iránya mindig az alapfogalomtól a rá épülő fogalom felé mutat. A „kapcsolódik” csak tartalmilag indokolt esetben használatos. Nem kell minden relációhoz külön adatbázist vagy gráfábrát létrehozni; a szócikkek, index és témaspecifikus függőségi jegyzék együtt is elegendőek, ha a kapcsolatok ellenőrizhetők.

## 2. Új szócikk integrálási eljárása

1. Keress cím, szinonima, angol név és rövidítés alapján. Vizsgáld meg a témacsoportot és a potenciális összevont szócikkeket.
2. Döntsd el, új önálló fogalom, meglévő oldal bővítése vagy szétbontása szükséges-e. Duplikációt ne hozz létre.
3. Azonosítsd a közvetlen előfeltételeket, a szülő/altípus relációkat, a módszert használó oldalakat és a releváns alternatívákat.
4. Helyezz szövegközi linket az új szócikkbe, elsősorban az adott fogalom első érdemi említésénél. Az olvasó értse, hova jut: a horgonyszöveg legyen a fogalom neve, ne „itt”, „kapcsolódó módszer” vagy általános „további információ”.
5. Keresd meg a meglévő oldalakat, amelyek a fogalmat említik, magyarázzák vagy használják. A szükséges helyeken ezeket is frissítsd: hivatkozás, terminológia, hibás vagy duplikált definíció korrekciója. Ne csak az új oldalról linkelj vissza.
6. Frissítsd a tematikus indexet, a tanulási útvonalat és szükség esetén a feladatok előfeltételeit.
7. Olvasd vissza az új és módosított oldalakat, ellenőrizd a tényleges linkcélokat és a fogalmi relációk helyességét.

A kölcsönös kapcsolatot nem kell minden esetben szimmetrikus linkpárral erőltetni. Előfeltétel-oldalnak lehet sok rá épülő fogalma, ezért tematikus „továbblépés” link vagy index elegendő, ha az összes kapcsolat felsorolása rontaná az olvashatóságot.

## 3. Linkelési minőség

A szövegközi link ott jelenjen meg, ahol az olvasó megértését szolgálja. Egy rövid oldalon ugyanazt a fogalmat ne linkeld minden említésnél; hosszú oldalon egy távoli fejezetben újra indokolt lehet. A fontos kapcsolódó szócikkeket összegyűjtheted a végén is, de ez nem helyettesíti a kontextusban elhelyezett linket. A külső szakirodalmi hivatkozás és a belső fogalmi link eltérő célú.

TILOS nem létező oldal URL-jét működő hivatkozásként feltüntetni. Hiányzó előfeltételt előbb hozz létre, vagy a szócikk hiányát egyértelműen jelöld; ne hagyj észrevétlen, tanulást akadályozó lyukat. Átnevezéskor lehetőleg őrizd meg az oldal-ID-t. Összevonásnál frissítsd a bejövő linkeket, és őrizd meg a tartalom egyedi részleteit.

## 4. Gráfellenőrzés

- A kötelező előfeltételek irányított gráfja nem tartalmaz kört. Ha A-hoz B, B-hez A kell, bontsd szintekre, vagy tegyél eléjük közös alapfogalmat.
- A fogalmi kapcsolatok általában lehetnek ciklikusak; ez önmagában nem hiba.
- Minden publikált szócikk elérhető a kezdőlapról indexen vagy releváns hierarchián keresztül, és nincs valóban árva, bejövő releváns link nélküli oldal.
- A kanonikus cím/azonosító, az index és a linkek célja egyezik.
- A linkcél nem csak létezik, hanem a megnevezett fogalmat tárgyalja, megfelelő jogosultsággal hozzáférhető.

A teljes gráf bejárását nagyobb bővítés vagy átszervezés után végezd el, lehetőleg determinisztikus linkgyűjtéssel és címellenőrzéssel. A szemantikai relevanciát külön ellenőrizd; egy HTTP 200 vagy érvényes oldal-ID önmagában nem elég.

## Források

[Wikipedia: Manual of Style/Linking](https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Linking) (W4); [Article titles](https://en.wikipedia.org/wiki/Wikipedia:Article_titles) (W5); [KCS Reuse is Review](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030/040/020) (K2). A relációtípusok, körmentes előfeltételi gráf és visszafelé végzett hatáselemzés LWiki-kiegészítések.
