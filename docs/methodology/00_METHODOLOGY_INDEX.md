# LWiki – módszertani index és használati rend

Verzió: 1.2 | Módosítás: 2026-12-10 | Összeállítás: 2026-12-09

## Rendeltetés

Ez a dokumentum a projekt referenciafájljainak belépési pontja. A részletes előírások az egyes fájlokban találhatók; az index nem helyettesíti azok elolvasását. A csomag saját LWiki-alkalmazási szabályokat tartalmaz, nem a hivatkozott módszertanok hivatalos fordítása vagy tanúsított implementációja.

## Normatív nyelv és elsőbbség

- **KELL:** kötelező művelet vagy eredmény, ha a feltétele alkalmazható.
- **AJÁNLOTT:** alapértelmezés, amelytől indokolt esetben el lehet térni.
- **LEHET:** választható megoldás.
- **TILOS:** nem megengedett művelet vagy állítás.

A projekt célja és a felhasználó konkrét kérése határozza meg a hatókört; a jelen fájlok a végrehajtást szabályozzák. A témaspecifikus profil konkretizálja a hatókört, nem lazítja az ellenőrizhetőség követelményét. A platformfájl technikai implementációt határoz meg, nem írhatja felül a szakmai vagy pedagógiai elveket. Ütközéskor a bizonyítható tény, a jogszerűség és a ténylegesen ellenőrizhető eredmény élvez elsőbbséget. A lényeges eltérést jelezni kell. Az LWiki egyetlen AI-szerkesztővel működik: nem kell szerepköröket, jóváhagyási állapotokat, pontszámokat vagy állandó auditadminisztrációt létrehozni.

## Referenciaválasztás feladatonként

Minden érdemi feladat előtt olvasd el ezt az indexet, a releváns témaspecifikus profilt és a táblázat szerint szükséges fájlokat. A már aktuális feladatban elolvasott szabályokat nem kell ismét lekérni. Ha a feladat bővül, töltsd be a további releváns fájlokat. Hiányzó referencia esetén ne állítsd, hogy annak megfeleltél.

| Feladat | Kötelező referenciák |
|---|---|
| Új tudományterület, hatókör, szócikkjegyzék | [01](01_KNOWLEDGE_ARCHITECTURE.md), [02](02_RESEARCH_AND_SOURCES.md), [04](04_LEARNING_METHODOLOGY.md), [08](08_KNOWLEDGE_GRAPH.md), [09](09_SELF_VALIDATION.md), [10](10_WORKFLOW.md), [13](13_READER_EXPERIENCE.md) |
| Új vagy módosított szócikk | [01](01_KNOWLEDGE_ARCHITECTURE.md), [02](02_RESEARCH_AND_SOURCES.md), [03](03_ARTICLE_STANDARD.md), [04](04_LEARNING_METHODOLOGY.md), [05](05_VISUALIZATION.md), [06](06_PRACTICAL_EXAMPLES.md), [07](07_KNOWLEDGE_ASSESSMENT.md), [08](08_KNOWLEDGE_GRAPH.md), [09](09_SELF_VALIDATION.md), [10](10_WORKFLOW.md), [11](11_MAINTENANCE.md), [13](13_READER_EXPERIENCE.md) |
| Magyarázat, ábra, példa, kód, feladat készítése | [02](02_RESEARCH_AND_SOURCES.md), [03](03_ARTICLE_STANDARD.md), [04](04_LEARNING_METHODOLOGY.md), a vonatkozó [05](05_VISUALIZATION.md), [06](06_PRACTICAL_EXAMPLES.md), [07](07_KNOWLEDGE_ASSESSMENT.md), [09](09_SELF_VALIDATION.md), [13](13_READER_EXPERIENCE.md) |
| Karbantartás, duplikáció, hibajavítás, audit | [01](01_KNOWLEDGE_ARCHITECTURE.md), [02](02_RESEARCH_AND_SOURCES.md), [03](03_ARTICLE_STANDARD.md), [08](08_KNOWLEDGE_GRAPH.md), [09](09_SELF_VALIDATION.md), [11](11_MAINTENANCE.md), valamint a javítással érintett speciális referencia, [13](13_READER_EXPERIENCE.md) |
| Confluence-olvasás, -írás vagy -ellenőrzés | Az előző sorokon felül [12](12_CONFLUENCE.md) |

Az olvasóknak szóló tartalom létrehozásakor és érdemi átdolgozásakor a [13_READER_EXPERIENCE.md](13_READER_EXPERIENCE.md) kötelező kiegészítése a [03](03_ARTICLE_STANDARD.md) szócikkstandardnak, a [04](04_LEARNING_METHODOLOGY.md) pedagógiai elveknek, a [10](10_WORKFLOW.md) végrehajtási ciklusnak és a [09](09_SELF_VALIDATION.md) befejezési feltételeinek. A [13](13_READER_EXPERIENCE.md) központi szerkesztési elve a követhető út: az olvasó a megcélzott előismereteitől fokozatosan jusson el az intuitív jelentésen és a szükséges összefüggéseken át a vállalt szakmai mélységig. A magyarázati elemek a témától és szócikktípustól függnek; nem kötelező mindegyikből külön fejezetet készíteni. A [06](06_PRACTICAL_EXAMPLES.md) minden tudományterületre kiterjedő példaszabályaival együtt alkalmazd. A szakmai pontosság, követhetőség, természetes érdeklődés és mély megértés ellenőrzése a [09](09_SELF_VALIDATION.md) szerint kötelező. A mentés, a példák és az ábrák puszta megléte nem igazolja a közérthetőséget. Az olvasói élmény referencia saját forrásjegyzéke R1–R14 azonosítókkal az olvasói élmény kutatási alapját dokumentálja. A kisebb javításoknál az ellenőrzés az érintett részre korlátozható.

## Források és adaptációs döntések

Az alábbi hivatkozások az összeállításkor megkeresett eredeti szabályzatok, hivatalos útmutatók és szakirodalmi források. A W és D jelű források szerkesztési keretek, nem oktatási hatásvizsgálatok. Az oktatási döntéseket az E jelű források támasztják alá. Az egyes fájlok a releváns azonosítókat és közvetlen linkeket is tartalmazzák.

| ID | Eredeti forrás | Átvett elem / tudatos korlátozás |
|---|---|---|
| W1 | [Wikipedia: Manual of Style](https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style) | Szerkesztési konzisztencia; angol nyelvspecifikus szabályok és közösségi eljárások nélkül. |
| W2 | [Wikipedia: Verifiability](https://en.wikipedia.org/wiki/Wikipedia:Verifiability) | Visszakereshető bizonyíték. LWiki saját levezetést és példát is közölhet, ha így jelöli. |
| W3 | [Wikipedia: Reliable sources](https://en.wikipedia.org/wiki/Wikipedia:Reliable_sources) | Állításhoz illeszkedő forrás; nem mechanikus forráshierarchia. |
| W4 | [Wikipedia: Linking](https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Linking) | Érdemi szövegközi linkek; LWiki előfeltétel- és hatáselemzéssel egészíti ki. |
| W5 | [Wikipedia: Article titles](https://en.wikipedia.org/wiki/Wikipedia:Article_titles) | Egyértelmű, felismerhető, következetes címek. |
| W6 | [Wikipedia: Lead section](https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style/Lead_section) | Önállóan érthető bevezetés. |
| D1 | [Diátaxis – Applying Diátaxis](https://www.diataxis.fr/application/) | Négy eltérő olvasói igény; rugalmas adaptáció, nem merev mappakényszer. |
| D2 | [Tutorials](https://diataxis.fr/tutorials/) · [How-to guides](https://diataxis.fr/how-to-guides/) · [Reference](https://diataxis.fr/reference/) · [Explanation](https://diataxis.fr/explanation/) | Eltérő dokumentumcélok és szerkezetek. |
| K1 | [Consortium for Service Innovation: KCS v6 Practices Guide](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide) | Újrafelhasználás, tudás standardizálása; szervezeti szerepek és életciklus-adminisztráció nélkül. |
| K2 | [KCS: Reuse](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030/030) · [Reuse is Review](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030/040/020) | Korai keresés és felhasználás közbeni javítás. |
| E1 | Weinstein, Y., Madan, C. R., Sumeracki, M. A. (2018). Teaching the science of learning. *Cognitive Research: Principles and Implications*, 3, 2. [DOI](https://doi.org/10.1186/s41235-017-0087-y) | Hat tanulási stratégia; nem minden körülményre egyformán hatékony. |
| E2 | Pashler, H. és mtsai. (2007). Organizing Instruction and Study to Improve Student Learning. IES/WWC. [Gyakorlati útmutató](https://ies.ed.gov/ncee/WWC/PracticeGuide/1) | Kidolgozott példák, önálló feladatok, ábra–szöveg integráció, előhívás és ismétlés; a bizonyítékok eltérő erősségűek. |
| E3 | Sweller, J., van Merriënboer, J. J. G., Paas, F. (2019). Cognitive Architecture and Instructional Design: 20 Years Later. *Educational Psychology Review*, 31, 261–292. [DOI](https://doi.org/10.1007/s10648-019-09465-5) | Kognitív terhelés, előismeretfüggő segítség és fokozatos önállósítás. |
| E4 | Paas, F., Sweller, J. (2020). Cognitive-Load Theory: Methods to Manage Working Memory Load in the Learning of Complex Tasks. [DOI](https://doi.org/10.1177/0963721420922183) | Felesleges terhelés csökkentése, összetartozó információk integrációja. |
| T1 | Google for Developers: [Technical Writing One](https://developers.google.com/tech-writing/one) · [Audience](https://developers.google.com/tech-writing/one/audience) · [Documents](https://developers.google.com/tech-writing/one/documents) · [Self-editing](https://developers.google.com/tech-writing/two/editing) | Célközönség, világos szöveg és önszerkesztés; nyelvspecifikus szabályok adaptálása. |
| V1 | W3C WAI: [Images Tutorial](https://www.w3.org/WAI/tutorials/images/) · [Complex Images](https://www.w3.org/WAI/tutorials/images/complex/) | Hozzáférhető képleírás és összetett ábrák szöveges értelmezése. |
| L1 | Creative Commons: [Reusing CC-licensed content](https://creativecommons.org/reusing-cc-licensed-content/) | Licenc és attribúció ellenőrzése. |
| C1 | Atlassian: [Organize your space](https://support.atlassian.com/confluence-cloud/docs/organize-your-space/) · [Customize overview](https://support.atlassian.com/confluence-cloud/docs/set-up-your-space-homepage/) | Hierarchia és belépési oldal. |
| C2 | Atlassian: [Links and anchors](https://support.atlassian.com/confluence-cloud/docs/insert-links-and-anchors/) · [Upload a file](https://support.atlassian.com/confluence-cloud/docs/upload-a-file/) · [Display files and images](https://support.atlassian.com/confluence-cloud/docs/display-files-and-images/) | Platformon támogatott linkek és mellékletek. |

## Saját LWiki-kiegészítések

A fogalmi függőségi gráf, a tanulási célhoz kötött lefedettség, a feltételes tartalmi minimum, a tényleges futtatás és renderelés igazolása, valamint a státuszmentes önellenőrzés projekt-specifikus követelmények. Nem állítjuk, hogy ezeket változatlanul bármelyik eredeti módszertan előírja. A csomag sem a pedagógiai eredményességet, sem a tudományos lektorálást nem igazolja önmagában. Az eredményes tanulást a tanuló tényleges feladatmegoldása igazolhatja.
