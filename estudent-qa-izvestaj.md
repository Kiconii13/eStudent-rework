# eStudent (student.etf.bg.ac.rs) — QA pregled funkcionalnosti, dizajna, responzivnosti i pristupačnosti

**Datum pregleda:** 20. 12. 2026.  
**Platforma:** studentski portal Elektrotehničkog fakulteta u Beogradu — `https://student.etf.bg.ac.rs`  
**Obim:** 39 ruta aplikacije + login stranica; desktop, tablet i mobilni prikazi; svetla i tamna tema; srpski (ćirilica) i engleski jezik.  
**Alati:** Playwright (Chromium), axe-core 4.14.1 (WCAG 2.0/2.1 A + AA + best-practice), Chrome Performance API / PerformanceObserver, ručne provere tastature i ARIA atributa.  
**Poverljivost:** u izveštaju nisu navedeni lični podaci, kredencijali, ocene, finansijski podaci ni druge informacije vezane za studentski nalog. Svi primeri su anonimizovani.

> Pregled je rađen neinvazivno, sa studentskim nalogom i isključivo normalnom navigacijom. Nisu pokretane izmene podataka, nisu podnošene prijave ispita, molbe, ankete, izbori predmeta/grupa ni glasanje, i nije rađeno iskorišćavanje bezbednosnih propusta. Nalazi se zasnivaju na DOM/CSS merenjima, mrežnim zapisima i automatizovanim auditima; screenshot-ovi nisu priloženi jer u okruženju za testiranje snimanje ekrana nije verno odražavalo emuliranu širinu viewporta.

---

## 1. Sažetak i najvažnije preporuke

Aplikacija je u dobroj osnovi: vizuelno konzistentna, sa podrškom za svetlu/tamnu temu, korektnim prevodom najvećeg dela interfejsa, jasnom hijerarhijom kartica i vrlo dobrom responzivnom adaptacijom tabela u kartice. Najveći broj problema je „poslednji sloj“: pristupačnost (landmarkovi, H1, kontrast, ARIA stanja), nekoliko rubnih slučajeva na malim ekranima i par konkretnih funkcionalnih bagova.

### TOP 5 — preporučeno za prvi krug

1. **Pretraga na početnoj radi samo na ćirilici.** Unos `ispit` ili `ISPIT` vraća 0 rezultata, dok `испит` vraća 3. (F-01)
2. **Školarine prikazuju serversku grešku na svakom učitavanju:** API vraća `warnings: ["Грешка при учитавању опција странице"]`, a frontend je prikazuje kao baner. (F-02)
3. **Router ne ume da prikaže zabranu pristupa:** za zaštićene/nepostojeće rute u konzoli se loguje `Route /access-denied is not registered`, a nepostojeća ruta prikazuje „Приступ одбијен“ umesto 404. (F-03)
4. **Escape ne zatvara overlaje:** mobilni meni, „Више“ bottom sheet i modal „Нова молба“ ostaju otvoreni na Escape. Uz to, fokus ne prelazi u bottom sheet/meni. (A-01)
5. **Kontrast teksta ne zadovoljava WCAG AA u obe teme:** u tamnoj temi muted tekst `#565f89` na `#24283b` ima 2,35:1; u svetloj temi bela slova na zelenim akcionim dugmadima (`#28a745`) imaju 3,13:1. (A-02)

### Šta radi dobro (zadržati i istaći)

- Responzivna transformacija tabela u kartice radi na svim tabelarnim stranicama; na 375 px nema horizontalnog prelivanja ni na jednoj od 39 proverenih ruta.
- Tema (Auto → Light → Dark) i jezik (SR → EN) rade; `html lang` se menja u `en`, a najveći deo UI prevoda je kvalitetan.
- Donja navigacija na mobilnom ima `nav` landmark sa imenom „Брза навигација“, `aria-current="page"` i spacer koji sprečava preklapanje sadržaja.
- Performanse su uglavnom dobre: sa isključenim kešom medijana FCP ≈ 560 ms, medijana LCP ≈ 888 ms (prosek ≈ 1.012 ms), u proseku ≈ 153 KB po stranici, bez long task-ova > 50 ms u uzorku.
- Modal „Нова молба“ ima `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Focus trap (Tab ostaje unutar modala) i ispravne labele polja.
- Sesija nakon isteka vraća korisnika na traženu stranicu preko `returnTo` parametra.
- Login forma ima labele, `autocomplete` atribute (`username`, `current-password`) i pristupačno dugme za prikaz lozinke.
- Striktan CSP (`script-src 'self'`) je pozitivan bezbednosni signal; spoljni linkovi ka WebMail-u, MSDNAA i login-u koriste `target="_blank"` + `rel="noopener noreferrer"`.

---

## 2. Metodologija i obuhvat

| Oblast | Šta je proveravano |
|---|---|
| Funkcionalnost | Navigacija kroz 39 ruta, duboki linkovi i reload, dashboard sortiranje i pretraga, obaveštenja (accordion), korisnički meni, filteri ispitnih rokova, raspored časova, modal za novu molbu, bottom navigation i „Више“ sheet na mobilnom, jezik i tema. |
| Dizajn / UX | Hijerarhija naslova i sadržaja, konzistentnost komponenti, gustina tabele/kartica, prazna stanja, poruke o greškama, brojevi/datumi, desktop i mobilni layout. |
| Responzivnost | Širine: 1440, 1024, 768, 414, 390, 375, 360 i 320 px; provera horizontalnog prelivanja, internih scroll kontejnera, prelamanja toolbar-a, ponašanja tabela i modala. Za 320 px je dodatno simuliran mobilni overlay scrollbar (CDP) da bi se razlikovao stvarni mobilni overflow od posledice klasičnog skrolbara. |
| Pristupačnost | axe-core 4.14.1 na 39 stranica aplikacije + login stranici (WCAG 2.0/2.1 A/AA + best-practice), ručna provera fokusa tastature, ARIA stanja (accordion, filter dugmad, tabovi, menu/sheet/modal), touch target dimenzija, kontrast u svetloj i tamnoj temi. |
| Performanse | 13 ključnih stranica na 1440×900, keš isključen preko CDP-a; TTFB, FCP, LCP, CLS, long tasks, broj zahteva i transfer po tipu sadržaja, spori API pozivi, duplirani pozivi. |
| Bezbednost (pasivno) | Posmatrani su bezbednosni higijenski detalji bez eksploatacije: spoljni linkovi, HTTP linkovi, CSP, pravila sesije, prikaz internih grešaka, uputstva za lozinku. Penetration test, fuzzing i load test nisu rađeni. |

**Ograničenja pregleda:** jedan studentski nalog (jedna uloga); nisu podnošene transakcije koje menjaju podatke; nisu testirani WebMail eksterni tok, AMRES aktivacija, registracija/uklanjanje passkey-eva, preuzimanje PDF-ova, glasanje, podnošenje molbe/prijave teme; nisu korišćeni realni mobilni uređaji niti Firefox/Safari; prevod na engleski je proveren na nekoliko ključnih stranica, ne na svim. Rezultati performansi su iz jednog merenja i zavise od mreže.

---

## 3. Funkcionalni bugovi

Prioriteti: **P1** = visok (funkcionalni bug / blokada), **P2** = srednji (UX / stabilnost / pristupačnost), **P3** = nizak / polish / pitanje za developere.

| ID | P | Nalaz | Dokaz / reprodukcija | Preporuka |
|---|---|---|---|---|
| **F-01** | **P1** | Pretraga servisa na početnoj je osetljiva na pismo i velika/mala slova. | Dashboard, pretraga: `испит` → 3 kartice; `ispit` → 0; `ISPIT` → 0; `резултати` → 1. | Normalizovati upit: lowercase + transliteracija latinica→ćirilica (ili pretraga obe varijante) i ignorisanje dijakritike. Dodati testove za oba pisma i mešovit unos. |
| **F-02** | **P1** | Na stranici Školarine i uplate uvek se prikazuje „Грешка при учитавању опција странице“. | Odgovor `POST /api/estudent/skolarine/read` ima `status: "ok"`, ali `data.warnings: ["Грешка при учитавању опција странице"]`; `data.flags` je `{}`. Baner je moguće zatvoriti, ali se vraća na svako učitavanje. | Istražiti backend za page options / `flags` za ETF; ispraviti uzrok ili ukloniti warning iz odgovora kada nije akciona greška za korisnika. Logovati detalje na serveru, ne prikazivati generičku grešku studentu. |
| **F-03** | **P1** | Router ne prikazuje ispravnu stranicu za zabranjen pristup niti 404. | Rute `/ui/student/biografija` i `/ui/student/datoteke`: prikazuje se „Приступ одбијен“ + konzola: `[ERROR] [Router] Route /access-denied is not registered — cannot render denial page for /biografija`. Nepostojeća ruta `/ui/student/nepostojeca-qa-ruta`: isti tekst „Приступ одбијен“ umesto 404. Greška se beleži i u „Историја рада“ sa sirovim JSON-om. | Registrovati `/access-denied` rutu ili je ukloniti iz fallback logike; za nepoznate rute uvesti zasebnu 404 stranicu („Stranica nije pronađena“) sa linkom na početnu; ne prikazivati interne router greške studentima. |
| **F-04** | **P2** | Kratak timeout sesije bez prethodnog upozorenja. | `/openapi/auth/features`: `session_timeout_seconds: 420` (7 min). Nakon perioda neaktivnosti aplikacija preusmeri na `/ui/auth/?returnTo=...`; nema pre-upozorenja i nema očuvanja nezavršenih formi. `returnTo` nakon prijave radi. | Produžiti timeout za aktivne sesije ili uvesti upozorenje 60 s pre isteka („Ostajete prijavljeni?“) + čuvanje drafta forma (npr. molba) u localStorage/sessionStorage. |
| **F-05** | **P2** | Duplirani API pozivi pri učitavanju. | `fetch` log: `/api/estudent/rezultati/read` pozvan 2× na Rezultatima ispita; `/api/estudent/obavestenja/read` pozvan 2× na Obaveštenjima. | Ukloniti dvostruko pokretanje (npr. dupli `onMount`/effect, parent + child fetch); dodati test koji broji pozive po ruti. |
| **F-06** | **P2** | Polje „Прилог“ u formi molbe je običan `textarea`, nema upload fajla. | Modal „Нова молба“: polja `Тип молбе *` (custom combobox), `Предмет молбе`, `Образложење`, `Прилог` (textarea); dugmad `Сачувај` i `Одустани`. | Potvrditi da li je prilog trebalo da bude upload; ako nije, preimenovati u „Napomena / opis priloga“ ili dodati file upload sa jasnim ograničenjima. Dugme „Сачувај“ preimenovati u „Пошаљи молбу“ ako se odmah podnosi. |
| **F-07** | **P3** | MSDNAA link vodi na `http://` (nešifrovano). | Na stranici MSDNAA link `http://msdnaa.etf.rs` (`target="_blank"`, `rel="noopener noreferrer"`). | Prebaciti na HTTPS ako servis podržava; ako ne, dodati upozorenje ili tražiti održavanje HTTPS-a. |
| **F-08** | **P3** | WebMail link vodi na opšti Outlook link. | „Отвори WebMail“ → `https://outlook.cloud.microsoft/mail/` u novom tabu. | Proveriti da li je to namenjen URL za studentske naloge; dodati kratko uputstvo (koji nalog/email koristiti). |
| **F-09** | **P3** | Nekoliko ruta postoji u klijentskom kodu, ali prikazuje „Није доступно“ / „Приступ одбијен“. | „Није доступно“: `raspored-vezbi`, `raspored-grupa`, `raspored-istorija`, `prisustvo-nastavi`, `razmena-studenata`, `stipendije`, `biblioteka`, `/ui/user/mfa`. „Приступ одбијен“: `biografija`, `datoteke`. Nisu u glavnom meniju. | Potvrditi da li su namerno role/feature-gated. Ako rute ostaju dostupne iz starih bookmark-a, prikazati jasno objašnjenje i put nazad; ukloniti mrtve rute iz klijentskog bundle-a ako se ne koriste. |
| **F-10** | **P3** | Prikaz tehničkih podataka u „Историја рада“. | Tabela prikazuje akcije `pregled`, `error`, ciljeve `router`, `ispitni rokovi`, `skolarine/uplate` i sirove JSON detalje (npr. `{"to":"/obavestenja"}` i cele router poruke grešaka). | Lokalizovati i humanizovati prikaz („Pregledao stranicu: Ispitni rokovi“), sakriti interne error stack/JSON od studenata ili ga prikazati samo u debug režimu; zadržati detalje u server logovima. |

### Detalji ključnih funkcionalnih nalaza

**F-01 — pretraga (dokaz):** sa 24 kartice servisa na dashboardu, unos `испит` filtrira na „Резултати испита“, „Испитни рокови“, „Испити“; unos `ispit` i `ISPIT` daje prazan spisak. Ovo je realan problem jer veliki deo studenata koristi latinicu pri kucanju. Isti problem se može javiti i za nazive sa dijakriticima (npr. `predmeti`/`предмети`).

**F-02 — Školarine (dokaz):** serverski odgovor je `200 OK` i sadrži ceo objekt računa, ali polje `warnings` sadrži tačno „Грешка при учитавању опција странице“. Uzrok je gotovo sigurno na backend-u (učitavanje page options za instancu ETF), a ne u mreži, jer nema 4xx/5xx odgovora niti `fetch` grešaka.

**F-03 — router (dokaz):** konzola beleži dve poruke za svaki slučaj: `[WARN] [Router] Access denied to route: /datoteke` i `[ERROR] [Router] Route /access-denied is not registered — cannot render denial page for /datoteke`. Kod nepostojeće rute poruka je „Access denied“ umesto „Not found“, što je zbunjujuće i za studenta i za podršku.

**F-04 — sesija:** timeout je konfigurisan na 420 s. Nakon isteka, URL postaje `/ui/auth/?returnTo=%2Fui%2Fstudent%2Fskolarine`; nakon ponovne prijave korisnik se vraća na Školarine. Preporuka je da se pre isteka prikaže dijalog sa odbrojavanjem i produži sesija aktivnošću, jer forma molbe može lako da traje duže od 7 minuta.

---

## 4. Dizajn i UX

### 4.1. Šta je dobro

- **Vizuelni sistem** je uredan i konzistentan: tamna i svetla tema koriste iste tokene, zaobljene ivice, jasnu tipografsku skalu i dosledne ikone.
- **Desktop layout** koristi centriran kontejner do 1296 px sa 4-kolonskom mrežom kartica na dashboardu (kartice ≈ 287 px), što je udobno za pregled na širokim ekranima.
- **Mobilni dashboard** uredno slaže toolbar (sort dugmad iznad pretrage), a servisi su velike kartice sa jasnim naslovom i opisom.
- **Tabele na mobilnom** se transformišu u kartice (`.card-list`) umesto horizontalnog skrolovanja — ovo je najjača responzivna odluka u aplikaciji.
- **Prazna stanja** („Нема обавештења“, „Нема молби“, „Нема дисциплинских мера“) su jasna i konzistentna.
- **Bottom navigation** na mobilnom je korisna prečica i ima dobru semantiku (`nav`, `aria-label`, `aria-current`).

### 4.2. Nalazi

| ID | P | Nalaz | Šta je uočeno / preporuka |
|---|---|---|---|
| **D-01** | **P2** | Mobilne liste kartica su ekstremno dugačke. | `Rezultati ispita`: 74 kartice (29 pregledanih + 45 nepoloženih) → visina stranice **29.070 px** na 375 px. `Ispiti`: 17 kartica × ≈330 px → **6.948 px**. `Biranje predmeta`: 11 kartica → 3.462 px; `Aktivnosti`: 11 kartica → 2.008 px; `ŠV 20`: 3.283 px. **Preporuka:** paginacija ili „Prikaži još“, filteri (položeni/nepoloženi, ispitni rok), kompaktnije kartice sa sažetkom i sekcijama koje se otvaraju (npr. „Prikaži detalje“). |
| **D-02** | **P3** | Nedosledan format decimalnog broja. | `Ispiti`: „Стање на рачуну: **0.00**“ (tačka); `Školarine`: „0,00“ (zarez). **Preporuka:** centralizovati locale formatiranje (sr: zarez, EN: tačka) kroz helper/util. |
| **D-03** | **P3** | Tehnički detalji u korisničkom interfejsu. | Vidi F-10 (istorija rada) i prikaz grešaka. Korisniku treba prikazati razumljiv opis, a ne `error.Router` JSON. |
| **D-04** | **P3** | Naziv „Скривени банери (1)“ nije intuitivan. | Na dashboardu dugme otvara „Питања и одговори (Q&A)“ sa dugmetom „Врати“; nije jasno da su to prethodno sakrivena obaveštenja koja mogu da se vrate. **Preporuka:** preimenovati u „Sakrivena obaveštenja (1)“ ili prikazati preview/opis. |
| **D-05** | **P3** | Verzija aplikacije je stavka menija. | U korisničkom meniju nalazi se `Верзија 5cc2157f` kao `menuitem` dugme. **Preporuka:** prikazati je kao običan tekst na dnu menija/about dijaloga, bez `menuitem` role; proslediti hash za support. |
| **D-06** | **P3** | Jezička konzistentnost u EN režimu. | UI je preveden, ali `document.title` ostaje „Студентски сервис - Електротехнички факултет“; serverske poruke (npr. warning na Školarinama) ostaju na srpskom; nazivi predmeta i nastavnika ostaju u originalu. **Preporuka:** odlučiti šta se prevodi (UI vs podaci) i prevesti bar naslov taba i serverske poruke. |
| **D-07** | **P3** | Nemogućnost samostalne promene zaboravljene lozinke. | `/openapi/auth/features`: `forgot_password: false`, `change_password: false`; stranica „Промена лозинке“ upućuje na `login.etf.bg.ac.rs`, a pomoć kaže da se nalog/lozinka izdaju Lično u Računskom centru. **Preporuka:** ako institucija dozvoli, omogućiti self-service reset; u suprotnom jasno istaći radno vreme i kontakt pre prijave. |
| **D-08** | **P3** | Trenutna stranica nije uvek jasno naznačena. | `aria-current="page"` postoji u bottom nav; potrebno je proveriti da je aktivan link i u drugim navigacijama/breadcrumb-u kroz sve stranice. |
| **D-09** | **P2** | Nizak kontrast u svetloj temi na tabelama. | Videti A-02: akciona dugmad „Пријави“/„Потврди излазак“ na Ispitima (18 čvorova) ne prolaze AA u svetloj temi. |
| **D-10** | **P2** | Mali touch target-i na mobilnom. | Videti A-06: akciona dugmad u karticama su visoka 26 px, theme toggle 36×36, hamburger 44×30, dugme za zatvaranje warning-a na Školarinama je 13×16 px. |

---

## 5. Responzivnost

### 5.1. Rezultati po širinama

- **1440 / 1024 / 768 px:** nema horizontalnog prelivanja; sadržaj se prilagođava. Na 1440 px kontejner je centriran (max 1296 px, margine ≈64 px), dashboard je 4 kolone.
- **375 px:** nema horizontalnog prelivanja ni na jednoj od 39 proverenih ruta. Tabele se prikazuju kao kartice, toolbar se prelamа, a bottom nav je vidljiv i ne prekriva sadržaj zahvaljujući spaceru (≈56 px). **390 / 414 / 360 px** (spot-provere ključnih stranica): bez prelivanja.
- **320 px:** two edge-case-a (dole). Sa klasičnim skrolbarom (desktop Chrome sužen na 320 px) razlike su veće; sa mobilnim overlay skrolbarom (simulirano CDP-om) ostaju manji, ali realni problemi.

| ID | P | Stranica / element | Nalaz | Preporuka |
|---|---|---|---|---|
| **R-01** | **P2** | `istorija-rada` — `.cache-note` („Ажурира се на 1 сат“) | Na 320 px stranica ima `scrollWidth` 331 px vs `clientWidth` 320 px → **11 px horizontalnog prelivanja** (i sa overlay skrolbarom). Element ne može da se skupi/prelomi u redu filtera. | Dozvoliti wrap u headeru filtera (`flex-wrap: wrap`), smanjiti gap ili prebaciti napomenu u novi red; proveriti i 320 px screenshot testom. |
| **R-02** | **P3** | `uverenja` — `.cards` | Grid ima fiksnu kolonu `grid-template-columns: 288px` u kontejneru širine 239 px (na 320 px sa klasičnim skrolbarom): prelivanje **16 px**; na 320 px sa overlay skrolbarom prelivanje **1 px**. Element je na samoj ivici i lako se klipuje pri zaokruživanju. | Koristiti `grid-template-columns: minmax(0, 1fr)` na mobilnom (ili `repeat(auto-fit, minmax(min(288px, 100%), 1fr))`), i `width: 100%` na `.card`. |
| **R-03** | **P2** | `skolarine` — uplatnica | `.uplatnica-wrapper` ima sadržaj širine **652 px** u vidljivom kontejneru **294 px** na 375 px; horizontalni skrol postoji (`overflow-x: auto`), ali nema vizuelne najave da ima još sadržaja. Deo forme je odsečen na prvi pogled. | Dodati vidljivi scroll hint/fade na ivici, omogućiti zoom-to-fit ili napraviti pojednostavljenu mobilnu verziju uplatnice (npr. kolone u 2 reda). |
| **R-04** | **P3** | `raspored-casova` — tab traka | Na 320 px `.tabs` ima `scrollWidth` 284 px vs `clientWidth` 239 px; tab „Слободна сала“ je odsečen desno, ali traka je horizontalno skrolabilna. Na 375+ se uklapa. | Na najmanjim ekranima omogućiti prelamanje tabova u 2 reda ili dodati jasnu strelicu/indikator skrolovanja. |
| **R-05** | **P3** | Dashboard na mobilnom | 24 servisa u jednoj koloni → visina ≈3.250 px na 390 px. Pretraga i „Najčešće“ pomažu, ali lista je dugačka. | Razmotriti 2-kolonsku mrežu na ≥360 px sa manjim karticama ili grupisanje po kategorijama (Ispiti, Finansije, Podaci, Ostalo). |
| **R-06** | **P2** | `ispiti`, `rezultati-ispita` | Kartice su previsoke (prva kartica Ispita ≈330 px; 17 kartica = 6.948 px; Rezultati 29.070 px). | Vidi D-01. Predlog: kompaktniji red u kartici, sažetak + proširivanje. |

**Pozitivno:** na 375 px čak i najkompleksnije stranice (Rezultati, Ispiti, Upisi, Aktivnosti, Školarine, Raspored) nemaju horizontalni page-level overflow. Na 320 px prelivanje je ograničeno na gore navedene dve stranice.

---

## 6. Pristupačnost

### 6.1. Rezultati axe-core audita (WCAG 2.0/2.1 A + AA + best-practice)

Testirano: **39 ruta aplikacije** (student + user) i **login stranica** u odvojenoj sesiji. Prikazani su zbirni rezultati; broj čvorova za `region` je uzet iz 29 stranica gde je agregiran (indikativno).

| Pravilo (axe rule) | Nivo | Pogođene stranice | Čvorovi | Opis problema |
|---|---|---|---|---|
| `landmark-one-main` | moderate | **39 / 39** (+ login) | 39 (+1) | Nijedna stranica nema `<main>` landmark. |
| `region` | moderate | **39 / 39** (+ login) | 1.095 (na 29 stranica) | Sadržaj nije unutar landmark regiona (header/nav/main/footer). |
| `page-has-heading-one` | moderate | **34 / 39** | 34 | H1 postoji samo na: `promena-grupe`, `aktivnosti`, `izbor-profila`, `molba`, `izbor-delegata`. Ostale stranice počinju sa H3 ili H2. |
| `color-contrast` | serious | 4 stranice (tamna) + 4 testirane u svetloj temi | 8 (tamna) / 27 (svetla, 4 stranice) | Detalji u A-02. |
| `empty-table-header` | minor | **7** (ispiti, rezultati-ispita, ispitni-rokovi, spiskovi, aktivnosti, obaveze, credentials) | 9 | Prazna `th` ćelija u akcionoj koloni (`.actions-col`, `.actions-header`). |
| `label-content-name-mismatch` | serious | **1** (`ispitni-rokovi`) | 8 | Vidljiv tekst „моји“/„сви“ nije deo pristupačnog imena „Прикажи моје испите“ / „Прикажи све испите“. |
| `presentation-role-conflict` | minor | **1** (dashboard) | 24 | Elementi sa `role="presentation"` i ARIA atributima na karticama/ikonama. |
| Login stranica | serious/moderate | 1 | 3 + 1 + 10 | `color-contrast` (3 čvora, npr. 4,44:1 za dugme u zaglavlju), `landmark-one-main`, `region`. |

### 6.2. Nalazi

| ID | P | Nalaz | Dokaz | Preporuka |
|---|---|---|---|---|
| **A-01** | **P1** | Escape ne zatvara preklope i fokus nije uvek ispravan. | Mobilni meni (`menu-mobile.open`) ostaje otvoren posle Escape; bottom sheet „Више“ (`role=dialog`, `aria-modal=true`) ostaje otvoren; modal „Нова молба“ takođe ostaje otvoren (provereno: `stillOpen: true`). Kod bottom sheet-a fokus ostaje na `BODY`; kod menija takođe. Modal „Нова молба“ ima ispravan focus trap (Tab ciklus ostaje unutar dijaloga) i `aria-labelledby`. | Uvesti globalni Escape handler koji zatvara aktivni overlay i vraća fokus na trigger dugme. Za meni i sheet koristiti focus trap + `inert`/`aria-hidden` na pozadini + zaključavanje scroll-a. |
| **A-02** | **P1** | Kontrast teksta ispod WCAG AA (4,5:1 za normalan tekst). | **Tamna tema:** muted tekst `#565f89` na `#24283b` = **2,35:1** („Нема обавештења.“, datumi obaveštenja, „Учитавање...“); aktivni chip „Компактно“ beli tekst na `#7aa2f7` = **2,51:1**; `.label` na Završnom radu = 2,51:1. **Svetla tema:** datum obaveštenja `#9ca3af` na `#fff` = **2,53:1**; footer `#6c757d` na `#f1f3f5` = **4,21:1**; zelena akciona dugmad „Пријави“ / „Потврди излазак“ (bela na `#28a745`) = **3,13:1** (18 čvorova na `ispiti`). | Podići kontrast tokena: muted tekst na ≥4,5:1 u obe teme; tamnija zelena pozadina za success dugmad ili tamni tekst; tamnija pozadina aktivnog chip-a; footer na ≥4,5:1. Proveriti sve parove kroz automated axe/contrast test u CI-ju. |
| **A-03** | **P2** | Dokument nema `<main>` ni H1 na većini stranica; naslov taba se ne menja pri SPA navigaciji. | 39/39 bez `<main>`; 34/39 bez H1; naslov taba je uvek „Студентски сервис - Електротехнички факултет“ i nakon prelaska Dashboard → Obaveštenja (SPA); u EN režimu naslov ostaje na srpskom. | Dodati `<header>`, `<nav>`, `<main id="main">`, `<footer>` oko odgovarajućih delova; jedan H1 po stranici (npr. naslov stranice); postavljati `document.title` po ruti i jeziku (npr. `Obaveštenja — eStudent`). |
| **A-04** | **P2** | Mobilni meni nema ARIA atribucije i nije lokalizovan. | Hamburger ima `aria-label="Menu"` na srpskom interfejsu i nema `aria-expanded`; panel `.menu-mobile` nema `role`, `aria-modal`; pozadina nije zaključana (`body overflow: auto scroll`); postoji i „Close menu“ dugme na engleskom. | `aria-label="Meni"` / „Zatvori meni“, `aria-expanded`, `aria-controls`; panel kao `role="dialog" aria-modal="true"` ili nav drawer sa focus trap-om; blokirati skrol pozadine; prevesti sve labele. |
| **A-05** | **P2** | Filter dugmad „моји/сви“ na Ispitnim rokovima imaju neusklađena pristupačna imena i nemaju stanje selekcije. | 8 dugmadi: vidljivi tekst `моји`/`сви`, `aria-label="Прикажи моје испите"`/„Прикажи све испите“, bez `aria-pressed`. Sva dugmad za isti tip imaju identičan aria-label bez konteksta roka. | Uskladiti vidljivi tekst i pristupačno ime (npr. „Moji ispiti — [naziv roka]“), dodati `aria-pressed` ili radio-group semantiku; grupisati kontrole po roku. |
| **A-06** | **P2** | Mali touch target-i (isпод preporučenih 44×44 px). | „Пријави“ 64×26, „Детаљи“ 61×26, „Преузми PDF“ 93×26, „Бирај предмете“ 106×26, breadcrumb 71×27, theme toggle 36×36, hamburger 44×30, close „✕“ na Školarinama 13×16, select filteri 70×19. | Na mobilnom povećati minimalnu visinu akcionih dugmadi na 40–44 px i proširiti hit area ikonica (naročito „✕“); poštovati WCAG 2.2 SC 2.5.8 (min 24×24) i ciljati 44 px za primarne akcije. |
| **A-07** | **P2** | Prazne `th` u akcionim kolonama. | `empty-table-header` na 7 stranica (Ispiti, Rezultati, Ispitni rokovi, Spiskovi, Aktivnosti, Obaveze, Ključevi). | Dodati `<th class="sr-only">Akcije</th>` (ili `aria-label="Akcije"` na `th`/tabelu) i `scope="col"`. |
| **A-08** | **P2** | Accordion obaveštenja ne prenosi otvoreno/zatvoreno stanje. | Dugmad `.notice-header` nemaju `aria-expanded` ni `aria-controls` (provereno pre i posle klika: `null`). Sadržaj se vizuelno otvara. | Dodati `aria-expanded` (true/false) i `aria-controls` sa `id` sadržaja; po potrebi `region`/`aria-labelledby`. |
| **A-09** | **P2** | Pretraga na dashboardu nema pristupačno ime. | `input.search-input` ima samo `placeholder="Претрага..."`, bez `<label>`, `aria-label` ili `aria-labelledby`. | Dodati `<label class="sr-only" for="...">Pretraga servisa</label>` ili `aria-label`. |
| **A-10** | **P2** | Tabovi i chip-ovi nisu konzistentni. | Na `raspored-casova` dva taba su obična `<button>` bez `role="tab"`/`aria-selected` (dok npr. Molba ima `role="tablist"`/`role="tab"`). Aktivni chip „Компактно“ nema `aria-pressed`. | Ujednačiti komponentu tabova (ARIA tab pattern + strelice tastature) i chip filtere (`aria-pressed`), ili koristiti native radio/segmented control. |
| **A-11** | **P3** | `presentation-role-conflict` na dashboardu. | 24 čvora sa `role="presentation"` i ARIA atributima. | Ukloniti konfliktne role ili ARIA atribute sa dekorativnih elemenata; ikone označiti `aria-hidden="true"`. |
| **A-12** | **P3** | Nema skip-to-content linka; prvi Tab fokus ide na logo link. | Na dashboardu nema linka „Preskoči na sadržaj“; fokus prati DOM red (logo → tema → korisnički meni → sadržaj). | Dodati skip link kao prvi fokusabilni element, usmeren na `#main`. |
| **A-13** | **P3** | Poruke o greškama/statusu nisu `role="status"`/`alert`. | Warning na Školarinama je običan `<p>`/div; poruka „Учитавање...“ nema `aria-live`. | Dinamičke poruke obavestiti kroz `role="status"` (blage) ili `role="alert"` (greške), uz `aria-live="polite"`. |
| **A-14** | **P3** | Dva „Преузми PDF“ dugmeta imaju identično pristupačno ime. | Na Uverenjima dva dugmeta imaju isti accessible name. | Dodati kontekst u `aria-label` („Preuzmi uverenje o studiranju (PDF)“ / „Preuzmi potvrdu za dom (PDF)“). |
| **A-15** | **P3** | Login stranica: blagi kontrast i landmark problemi. | axe: 3 čvora `color-contrast` (npr. 4,44:1 na dugmetu u zaglavlju), `landmark-one-main`, `region`. Inputi imaju labele i `autocomplete` (dobar deo). | Popraviti kontrast, dodati `<main>` oko forme; proveriti poruke o grešci pri neuspešnoj prijavi (nisu testirane). |

---

## 7. Performanse

Mereno na 1440×900, keš isključen (CDP), jedan prolaz; vrednosti su u ms, transfer u KB (sa kompresijom).

| Stranica | TTFB | FCP | LCP | CLS | Zahtevi | Ukupno KB | JS KB | API pozivi | Napomena |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/ui/student/` | 262 | 700 | 888 | 0,000 | 33 | 144 | 95 | 8 | — |
| `/ui/student/ispiti` | 57 | 564 | 1.244 | 0,030 | 39 | 170 | 114 | 7 | LCP > 1 s |
| `/ui/student/rezultati-ispita` | 250 | 1.120 | 1.664 | **0,277** | 34 | 181 | 101 | 8 | dupli `rezultati/read`; najveći CLS |
| `/ui/student/ispitni-rokovi` | 268 | 1.048 | 1.324 | 0,010 | 43 | 156 | 105 | 7 | `client_activity` pending > 8 s |
| `/ui/student/biranje-predmeta` | 67 | 432 | 752 | 0,000 | 38 | 160 | 108 | 7 | — |
| `/ui/student/skolarine` | 66 | 340 | 792 | 0,014 | 37 | 162 | 109 | 8 | warning u odgovoru |
| `/ui/student/raspored-casova` | 208 | 1.028 | 1.468 | 0,022 | 36 | 161 | 99 | 7 | — |
| `/ui/student/upisi` | 149 | **1.436** | **1.892** | 0,044 | 39 | 149 | 98 | 8 | najsporiji FCP/LCP |
| `/ui/student/istorija-rada` | 94 | 560 | 1.060 | 0,033 | 32 | 145 | 94 | 7 | — |
| `/ui/student/molba` | 57 | 328 | 536 | 0,000 | 43 | 164 | 103 | 10 | — |
| `/ui/student/uverenja` | 51 | 308 | 444 | 0,000 | 28 | 124 | 78 | 7 | — |
| `/ui/user/credentials` | 67 | 300 | 552 | 0,018 | 31 | 127 | 81 | 6 | — |
| `/ui/student/obavestenja` | 59 | 364 | 536 | 0,000 | 33 | 146 | 93 | 8 | dupli `obavestenja/read` |

**Zbirno:** medijana FCP ≈ 560 ms; medijana LCP ≈ 1.060 ms; prosečan transfer ≈ 153 KB po stranici; 0 long task-ova > 50 ms u uzorku; najveći pojedinačni resurs je `global-*.js` (≈44 KB), zatim logo PNG (≈23 KB).

| ID | P | Nalaz | Preporuka |
|---|---|---|---|
| **P-01** | **P2** | Visok CLS na Rezultatima ispita (0,277) i sporiji LCP na Upisima (1.892 ms) i Rezultatima (1.664 ms). | Rezervisati visinu za sadržaj koji se učitava (skeleton sa istom visinom), ne renderovati celu tabelu/kartice odjednom (pagination/virtualizacija), prioritizovati API poziv i smanjiti početni payload (33 KB na Rezultatima). |
| **P-02** | **P2** | Dupli API pozivi (F-05). | Ukloniti duple pozive; smanjuje vreme do sadržaja i opterećenje servera. |
| **P-03** | **P3** | Dugoživeći zahtev `/api/sys/client_activity` stoji otvoren > 8,6 s na Ispitnim rokovima (sprečava `networkidle`). | Proveriti da li je u pitanju namerni heartbeat/long-poll; ako jeste, dokumentovati i ograničiti; ako nije, ispraviti ili preći na `sendBeacon`/kratke intervale. |
| **P-04** | **P3** | Logo PNG je 23 KB; može biti SVG/WebP. | Zameniti logo vektorskim SVG-om (već postoji favicon SVG) ili optimizovanim WebP/PNG-om sa `srcset`; smanjiti početni transfer. |
| **P-05** | **P3** | FCP/LCP variraju između ruta (300 ms–1.892 ms). | Uvesti budžet (npr. LCP < 1,5 s na 4G, CLS < 0,1) i Lighthouse CI/Lab merenje u pipeline-u. |

---

## 8. Bezbednost i privatnost — preporuke (bez eksploatacije)

| ID | P | Nalaz | Preporuka |
|---|---|---|---|
| **S-01** | **P2** | Login stranica prikazuje tačan obrazac inicijalne lozinke („ETF.матични број“) i korisničko ime. `forgot_password` i `change_password` su onemogućeni, `mfa_enabled` je false. | Uputstvo o inicijalnoj lozinci premestiti u sklopivi help (već postoji „Помоћ при пријави“) ili skratiti; uvesti obaveznu promenu lozinke pri prvoj prijavi; razmotriti MFA i bolji UX za passkey-eve („Кључеви“). |
| **S-02** | **P2** | Osetljivi lični podaci (npr. JMBG, adresa, finansije) prikazuju se u celosti bez maskiranja. | Maskirati JMBG/broj računa po defaultu (npr. `2410***015`) uz dugme „Prikaži“; korisno za rad na deljenom ekranu. |
| **S-03** | **P3** | Verzija aplikacije je vidljiva studentima u meniju. | Premestiti u „O aplikaciji“/support sekciju; zadržati hash za dijagnostiku. |
| **S-04** | **P3** | Interni error detalji (router greške, JSON rute) prikazuju se u „Историја рада“. | Sakriti tehničke detalje od krajnjih korisnika; zadržati ih u server logovima (vidi F-10). |

**Pozitivno:** prisutan je striktan CSP (`script-src 'self'`), spoljni linkovi koriste `noopener noreferrer`, a aplikacija ne izlaže stack trace na stranicama grešaka (osim pomenutog JSON-a u istoriji rada).

---

## 9. Inventar rutа i status

| Ruta | Sekcija | Status | Napomena |
|---|---|---|---|
| `/ui/auth/` | Prijava | OK | axe 3 kontrastna čvora; 320 px bez overflow-a; autocomplete OK. |
| `/ui/student/` | Početna | OK | 24 servisa; 4 kolone (1440) / 1 kolona (375); pretraga F-01; hidden banner D-04. |
| `/ui/student/obavestenja` | Obaveštenja | OK | 5 starih obaveštenja; accordion A-08; dupli API F-05. |
| `/ui/student/ispiti` | Ispiti | OK | Tabela→kartice (17); 6.948 px na 375; mali targeti A-06; light contrast A-02. |
| `/ui/student/rezultati-ispita` | Rezultati ispita | OK | 74 kartice → 29.070 px na 375; CLS 0,277; dupli API. |
| `/ui/student/ispitni-rokovi` | Ispitni rokovi | OK | 4 roka; label mismatch A-05; empty th A-07; pending `client_activity`. |
| `/ui/student/biranje-predmeta` | Predmeti | OK | 11 predmeta; 3.462 px na 375. |
| `/ui/student/raspored-casova` | Raspored časova | OK | Tabovi bez ARIA tab semantike A-10; 320 px horizontalni scroll tab trake; dobra dnevna kartica na mobilnom. |
| `/ui/student/promena-grupe` | Promena grupe | OK | „Promena grupe nije u toku“; H1 prisutan. |
| `/ui/student/spiskovi` | Spiskovi | OK | 1 stavka; empty th. |
| `/ui/student/aktivnosti` | Aktivnosti | OK | 11 stavki; 2.008 px na 375; H1. |
| `/ui/student/upisi` | Upisi | OK | NAJSPORIJI FCP/LCP (1.436/1.892 ms); „Атрибути“ prazan. |
| `/ui/student/skolarine` | Školarine i uplate | OK (uz warning) | F-02; uplatnica R-03; ✕ 13×16; „0,00“ format. |
| `/ui/student/obaveze` | Obaveze | OK | empty th; „Пријави“ 64×26. |
| `/ui/student/uverenja` | Uverenja | OK | R-02 overflow na 320; dupli „Преузми PDF“ A-14. |
| `/ui/student/maticni` | Podaci o studentu | OK | Lični podaci (nije prikazano); bez H1; S-02. |
| `/ui/student/sv20` | ŠV 20 | OK | Zaključano; 3.283 px na 375. |
| `/ui/student/zavrsni-rad` | Završni rad | OK | Forma; H3; kontrast `.label` 2,51:1. |
| `/ui/student/izbor-profila` | Izbor profila | OK | Nije u toku; H1. |
| `/ui/student/anketa` | Anketa | OK | Nije u toku; bez H1. |
| `/ui/student/molba` | Molba | OK | Modal: aria OK, focus trap OK, Escape ne zatvara A-01; „Прилог“ textarea F-06; nije poslato. |
| `/ui/student/istorija-rada` | Istorija rada | OK | R-01 overflow na 320 (11 px); sirovi JSON/error logovi F-10. |
| `/ui/student/disciplinske-mere` | Disciplinske mere | OK | Nema mera. |
| `/ui/student/izbor-delegata` | Izbor delegata | OK | Već glasao; H1. |
| `/ui/student/msdnaa` | MSDNAA | OK | HTTP link F-07. |
| `/ui/student/webmail` | WebMail | OK | Link ka `outlook.cloud.microsoft/mail/` F-08. |
| `/ui/student/raspored-vezbi`, `raspored-grupa`, `raspored-istorija`, `prisustvo-nastavi`, `razmena-studenata`, `stipendije`, `biblioteka` | — | „Није доступно“ | Rute u bundle-u, nisu u glavnom meniju; verovatno role/feature gate. |
| `/ui/student/biografija`, `/ui/student/datoteke` | — | „Приступ одбијен“ + router error | F-03. |
| `/ui/student/nepostojeca-qa-ruta` | — | „Приступ одбијен“ + router error | Treba 404 (F-03). |
| `/ui/student/aktiviraj-amres` | — | Nije testirano | Izbegnuto zbog aktivacione akcije. |
| `/ui/user/credentials` | Ključevi | OK | Tabela uređaja; „Додај кључ“; empty th. |
| `/ui/user/mfa` | MFA | „Није доступна“ | `mfa_enabled: false`. |
| `/ui/user/change-password` | Promena lozinke | OK (info) | Upućuje na `login.etf.bg.ac.rs`. |
| `/ui/user/` | — | Prikazuje change-password | Default user ruta. |

---

## 10. Predlog plana za sastanak

### Faza 1 — brzi dobici (1–2 sprinta)

1. F-01 pretraga: transliteracija latinica↔ćirilica + lowercase + testovi.
2. F-02 Školarine: ispraviti page options/warning na backend-u.
3. F-03 router: registrovati `/access-denied`, napraviti 404 view za nepoznate rute, ukloniti console error.
4. A-01 Escape + fokus/skroll lock za menu, sheet i modal.
5. A-02 kontrast tokeni (dark i light), posebno success dugmad i muted tekst.
6. F-05 dupli API pozivi i P-01 CLS skeleton za Rezultate.

### Faza 2 — srednji rok (1–2 meseca)

- A-03 `<main>`, H1 po stranici, `document.title` po ruti/jeziku.
- A-05/A-06/A-07/A-08/A-09: ARIA stanja, veći touch target-i, `th` za akcije, accordion `aria-expanded`, label za pretragu.
- R-01/R-02/R-03: 320 px overflow, uplatnica na mobilnom, tabovi na malim ekranima.
- D-01/R-06: paginacija/kompaktnije kartice za Rezultate i Ispite; filteri položenih/nepoloženih.
- F-04 session timeout UX + draft recovery.
- F-06 molba: odluka o prilogu i jasnija dugmad.
- S-01/S-02: politika lozinke/MFA i maskiranje JMBG-a.

### Faza 3 — kontinuirano (kvalitet)

- Uvesti axe-core/pa11y u CI za sve rute (fail na serious/critical), Playwright E2E za kritične tokove i vizuelne snapshot testove na 320/375/768/1440, Lighthouse CI budžete za FCP/LCP/CLS.
- Definisati design system tokene za kontrast, veličine targeta, tipografsku skalu i ARIA obrasce (tabs, chips, accordion, modal, menu/sheet).
- Redovno proveravati prevode u EN režimu (uključujući `document.title` i serverske poruke).
- Uskladiti prikaz tehničkih grešaka i revidirati „istorija rada“ (F-10, S-04).

### Pitanja za developere / odluke koje treba potvrditi

1. Da li je „Прилог“ u molbi namerno tekstualno polje ili treba da bude upload fajla? Da li „Сачувај“ odmah podnosi molbu ili čuva draft?
2. Koje su rute namerno role/feature-gated (`raspored-grupa`, `raspored-vezbi`, `biografija`, `datoteke`...)? Treba li da postoje u bundle-u i da li im treba 404/403 stranica sa navigacijom?
3. Da li je 420 s timeout poslovna odluka? Može li se dodati upozorenje pre isteka i čuvanje drafta?
4. Zašto `/api/estudent/skolarine/read` vraća `warnings` sa greškom? Koji page options nedostaju za ETF?
5. Da li je `https://outlook.cloud.microsoft/mail/` pravi WebMail URL za studente i kako se prijavljuju (ETF nalog vs Microsoft nalog)?
6. Da li MSDNAA može na HTTPS?
7. Treba li nazivi predmeta, nastavnika i serverske poruke da budu prevedeni u EN režimu ili ostaju u izvornom obliku?
8. Da li je planiran MFA (`mfa_enabled: false`) pored passkey-eva i kako će korisnici birati između „Ključeva“ i MFA?
9. Koji su ciljni breakpointi (da li 320 px ulazi u podržane uređaje)?
10. Da li je maskiranje JMBG-a i finansijskih podataka prihvatljivo sa aspekta propisa i rada službe?

---

## 11. Prilog — detalji tehničkih provera

### 11.1. Pregledi interakcija

- **Dashboard:** 24 kartice; sortovi „Основно/А-Ш/Најчешће“ rade; pretraga `испит` → 3, `ispit`/`ISPIT` → 0; „Скривени банери (1)“ prikazuje „Питања и одговори (Q&A)“ i „Врати“.
- **Korisnički meni:** `Промена лозинке` (link `login.etf.bg.ac.rs`), `Кључеви` (`/ui/user/credentials`), `Одјава`, `Верзија 5cc2157f` (role `menuitem`).
- **Obaveštenja:** accordion se otvara vizuelno; `aria-expanded`/`aria-controls` nisu prisutni.
- **Ispitni rokovi:** 4 roka; 8 filter dugmadi `моји/сви`; `aria-label` ne sadrži vidljivi tekst, nema `aria-pressed`.
- **Raspored časova:** 2 taba kao obična dugmad; 6 radio opcija (13×13 px input, ali klikabilan label); „Компактно“ chip aktivan; „Слободна сала“ menja sadržaj; na 320 px tab traka se horizontalno skroluje.
- **Molba:** modal 320×518 px na 360 px viewportu; fokus startuje na `.modal`; Tab ciklus: `Затвори` → `Изаберите` → 3 textarea → `Сачувај` → `Одустани`; Escape ne zatvara; `Одустани` zatvara.
- **Mobilna navigacija:** hamburger menja `aria-label` na „Menu“/„Close menu“ (na engleskom) bez `aria-expanded`; panel nema `role`/`aria-modal`; body scroll nije zaključan; Escape ne zatvara. Bottom nav ima 4 stavke, `aria-current="page"` na aktivnoj, visina 57 px, spacer 56 px.
- **Tastatura (desktop dashboard):** redosled fokusa logičan; fokus outline je vidljiv (`auto 0.8px`), theme-toggle i search input imaju box-shadow prsten; skip link ne postoji.

### 11.2. Ograničenja i napomene o merenjima

- Širine su merene u Chromium-u sa klasičnim skrolbarom (15 px), što umanjuje `clientWidth` u odnosu na realan mobilni uređaj; za 320 px je dodatno urađena provera sa CDP `Emulation.setScrollbarsHidden` radi simulacije overlay skrolbara. Nalazi R-01 (11 px) i R-02 (1 px sa overlay) su razdvojeni upravo iz tog razloga.
- Responzivne kartice umesto tabela se aktiviraju CSS media query-jem; provere su rađene i nakon promene viewporta i sa svežim učitavanjem na ciljnoj širini.
- Performanse su merene sa isključenim kešom u jednom prolazu; brojke su informativne i mogu varirati u zavisnosti od mreže i opterećenja servera.
- axe-core ne otkriva sve probleme pristupačnosti; ručno su provereni fokus, ARIA stanja i interakcije opisanih komponenti.
- Login stranica je auditovana u odvojenoj sesiji (bez uticaja na prijavljeni nalog); nisu testirani neuspešna prijava, CAPTCHA ni zaključavanje naloga.
